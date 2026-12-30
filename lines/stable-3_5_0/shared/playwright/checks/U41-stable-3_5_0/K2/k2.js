// U41 "Contributors & affiliations" on stable-3_5_0, claim check K2: the add/edit form, its refusals and ways out, a program's edits.
// Spec: lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md, Fields & validation (all but "Affiliations" and "Volume
// Editor"), Rules 4 and 4a, Settings (competing interests, a "Forms" language, ORCID, "Nothing gates the rest"); register A16, A19, A32,
// retired A4, A14, A17, A18, A20, A29; notes v2, v3, v5, v10 and v8's last question. Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U41-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U41-stable-3_5_0/K2/k2.js
// then again with PROBE_RUN=s2. No bin/app-lock.sh in front: the script takes the app's shared lock itself and lets it go between
// screens (lib.js, HOLD). Every part seeds its own scratch context (tag u41k2…), so parts run side by side (bin/par.sh).
// PART= a comma list, default all:
//   form     the fields, the empty save, the foot, the server's refusals, odd values, Enter and a double press; workflow and wizard
//   levels   the form and its empty save as every level that has it
//   langs    two submission languages: an English and a French submission, the workflow and the wizard, the screens in French
//   forms    a "Forms" language that is no "Metadata" language, ticked on screen; a journal made on "Create Journal"
//   names    v3: the Preferred Public Name by the page's language, on every screen that prints a name
//   ways     Rule 4: "Save", "Close", Escape and the other ways out; a contributor somebody else has removed or changed
//   api      Rule 4a, A32: a program's reads and edits with an API key; what the form's own "Save" sends
//   ci       Competing Interests: the setting on, off and on again; the form, the wizard, a program's edit
//   role     v5, A14: "Contributor's role" and "Publication Lists" on a new context; one role, two, one again
//   country  A16: the country of an invited, a self-registered, an imported user's and the administrator's own contributor
//   gates    "Nothing gates the rest": the settings pages searched for a control
//   credit   OJS, OPS: the bundled CRediT Plugin ticked on "Plugins": the field it adds to the form, its save, the landing page
//   label    A19: the email label on a copy of the checkout whose language files are listed in the other order (own server; run it alone)
// Outputs in .reports/U41-stable-3_5_0/ccK2/: <part>-facts-<run>-<app>.json (one key per read; "… FAILED" a step that stopped),
// <part>-NN-<name>-<run>-<app>.{json,png}, the kit's run record (crashes). lib.js beside this file holds the helpers. Never in CI.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, loc, sql, apiAs, idle, tag, ownServer, outFile, users: roster} = require('../../../probe');
const {make, locked, sleep, flat, rel, LINE, ROOT, T} = require('./lib.js');

const ALL = ['form', 'levels', 'langs', 'forms', 'names', 'ways', 'api', 'ci', 'role', 'country', 'gates', 'credit'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const parts = {};
const GOOD = (c, k = 'x') => ({given: 'Tomas', family: 'Varga', email: `${c.t}${k}@mail.test`, country: 'CA'});

/** What is under the caret, and which field's label is in the panel's view, after a jump. */
const where = (S) => S.form().evaluate((root) => {
    const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const a = document.activeElement;
    const box = root.closest('.pkp-modal-scroll-container') || root.querySelector('.pkp-modal-scroll-container') || [...document.querySelectorAll('.pkp-modal-scroll-container')].at(-1);
    const top = [...root.querySelectorAll('.pkpFormField')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().top >= -5).map((x) => f((x.querySelector('.pkpFormFieldLabel, legend') || {}).innerText))[0];
    return {active: `${a.tagName} ${a.id || a.name || f(a.innerText).slice(0, 40)}`, firstFieldInView: top, scroll: box ? Math.round(box.scrollTop) : null};
});
const jump = async (S) => { await S.form().locator('.pkpFormErrors__goTo').click(); await sleep(1000); return where(S); };

/** The empty save and the way back to a good one, on an open "Add Contributor". */
async function emptySave(K, S, c, name, good) {
    const o = {}; const d = await S.add(); o.fields = await S.read(d); await S.snap(`${name}-open`);
    o.empty = await S.save(`${name}-empty-save`); o.jump = await jump(S);
    await d.locator('.pkpFormErrors ul button').filter({hasText: 'Country'}).first().focus(); await S.page.keyboard.press('Enter'); await sleep(1000); o.goToCountry = await where(S);
    await S.box(d, 'givenName').pressSequentially('T'); await sleep(300); o.afterGiven = await S.foot();
    await S.box(d, 'givenName').fill(''); await sleep(300); o.givenEmptiedAgain = await S.foot();
    await S.box(d, 'givenName').fill(good.given); await d.locator('input[name="email"]').fill('not-an-email'); await sleep(300); o.afterBadEmail = await S.foot(); o.jumpLast = await jump(S);
    await d.locator('select[name="country"]').selectOption('CA'); await sleep(300); o.allFilled = await S.foot();
    await d.locator('input[name="url"]').fill('example'); o.refused = await S.save(`${name}-server-refusal`); o.jumpServer = await jump(S);
    await d.locator('input[name="email"]').fill(good.email); await sleep(300); o.emailFixed = await S.foot();
    await d.locator('input[name="url"]').fill('https://example.org/tomas'); await sleep(300); o.bothFixed = await S.foot();
    await S.box(d, 'familyName').fill(good.family); o.saved = await S.save(); o.rows = await S.rows(); return o;
}

// ================================================================ form
parts.form = async (app) => {
    const K = make(app, 'form'), {fact, step} = K; const c = await K.context('fo'); const X = await K.sub(c, 'x'), D = await K.sub(c, 'd', {submitted: false}), Y = await K.sub(c, 'y');
    fact('seed', {t: c.t, X: X.id, D: D.id, Y: Y.id}); const M = await K.session(`${c.t}m`, c), A = await K.session(`${c.t}a`, c); const {page} = M;
    try {
        await step('workflow-add', async () => { await M.list(X); return emptySave(K, M, c, 'workflow', GOOD(c)); });
        await step('locators', async () => { const d = await M.edit('Tomas'); await loc(page, 'contributor form: the panel', d); await loc(page, 'contributor form: the foot\'s errors', d.locator('.pkpFormErrors')); await loc(page, 'contributor form: "Save"', M.saveButton()); await loc(page, 'contributor form: Country', d.locator('select[name="country"]')); await loc(page, 'contributor form: Bio Statement', d.locator('#contributor-biography-control-en_ifr')); await M.shut(); });
        await step('workflow-edit', async () => {
            const o = {}; let d = await M.edit('Tomas'); o.fields = await M.read(d); o.aria = flat(await d.ariaSnapshot(), 6000); await M.snap('edit-open');
            await d.locator('input[name="email"]').fill(''); o.oneEmpty = await M.save('edit-one-error'); o.jump = await jump(M); await d.locator('input[name="email"]').fill(GOOD(c).email); await sleep(300); o.fixed = await M.foot();
            await M.box(d, 'givenName').fill(''); await d.locator('input[name="email"]').fill(''); o.twoEmpty = await M.save('edit-two-errors'); await M.shut(); d = await M.edit('Tomas'); o.reopened = {values: await M.values(d), foot: await M.foot()}; await M.shut(); return o;
        });
        await step('own-no-country', async () => {
            const o = {stored: K.stored(X.pub)}; let d = await M.edit('Quilla'); o.values = await M.values(d); o.unchanged = await M.save('own-unchanged'); await M.shut();
            if (!K.isOPS) { d = await M.edit('Quilla'); await M.fill(d, {role: 'Translator'}); o.role = await M.save('own-role'); await M.shut(); }
            d = await M.edit('Quilla'); await M.affiliation(d, 'Alpha Univ'); o.affiliation = await M.save('own-affiliation'); await d.locator('select[name="country"]').selectOption('CA'); o.withCountry = await M.save(); await M.list(X); o.rows = await M.rows(); d = await M.edit('Quilla'); o.after = await M.values(d); await M.shut(); return o;
        });
        // odd values, each on a panel of its own
        await step('odd', async () => {
            const o = {}; const long = `${'a'.repeat(40)}@${'b'.repeat(45)}.example`; // 94 characters: past the column's 90
            const cases = {spacesOnly: {given: '   '}, longGiven: {given: 'G'.repeat(300)}, longEmail: {email: long}, emailLocalhost: {email: 'tomas@localhost'}, emailPadded: {email: `  ${c.t}pad@mail.test `}, emailTwo: {email: 'a@mail.test, b@mail.test'}, urlNoScheme: {url: 'www.example.org'}, urlHttp: {url: 'http://localhost'}, urlFtp: {url: 'ftp://example.org/x'}, urlScript: {url: 'example.org:80'}, sameEmail: {email: `${c.t}a@mail.test`}, familyOnlySpaces: {family: '  '}, markup: {given: 'Ann <b>Bold</b> & Co'}};
            for (const [k, v] of Object.entries(cases)) { await M.list(Y); const d = await M.add(); await M.fill(d, {...GOOD(c, k.toLowerCase()), given: `Odd${k}`, ...v}); const e = M.errors.length; o[k] = await M.save(`odd-${k}`); delete o[k].body; if (M.errors.length > e) o[k].errors = M.errors.slice(e); if (o[k].open) { o[k].dialogs = (await page.getByRole('dialog').allInnerTexts()).map((x) => flat(x, 160)).slice(-1); const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.last().click(); await sleep(600); } await M.shut(); } }
            await M.list(Y); o.rows = await M.rows(); await M.snap('odd-list'); o.stored = K.stored(Y.pub); return o;
        });
        await step('keys', async () => {
            const o = {}; await M.list(X); let d = await M.add(); await M.fill(d, {...GOOD(c, 'en'), given: 'Enter', family: 'Key'}); let n = M.writes.length; await M.box(d, 'familyName').press('Enter'); await M.settle(1500); o.enter = {open: await M.isOpen(), writes: M.writes.slice(n).map((x) => x.op)}; await M.shut();
            d = await M.add(); await M.fill(d, {...GOOD(c, 'do'), given: 'Double', family: 'Press'}); n = M.writes.length; await M.saveButton().dblclick(); await M.settle(2500); o.double = {open: await M.isOpen(), writes: M.writes.slice(n).map((x) => `${x.op} ${x.status}`)}; await M.shut();
            await M.list(X); o.rows = await M.rows(); return o;
        });
        // the foot's two ways to a field, from the bottom of the form: by mouse, by Enter, by Space; and with nothing after the key goes down
        await step('jump-by-key', async () => {
            const o = {}; await M.list(X); const d = await M.add(); await M.fill(d, {given: 'Tomas', email: 'x@mail.test'}); await M.save(); const go = d.locator('.pkpFormErrors__goTo'), item = d.locator('.pkpFormErrors ul button').first();
            const bottom = () => page.evaluate(() => { const b = [...document.querySelectorAll('.pkp-modal-scroll-container')].at(-1); b.scrollTop = b.scrollHeight; return Math.round(b.scrollTop); }); const seen = async () => { await sleep(1300); return {...(await where(M)), countryInView: await d.locator('select[name="country"]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })}; };
            o.bottom = await bottom(); await go.click(); o.jumpMouse = await seen();
            for (const [n, b] of [['jump', go], ['goTo', item]]) for (const key of ['Enter', 'Space']) { await bottom(); await b.focus(); await page.keyboard.press(key); o[`${n}${key}`] = await seen(); await bottom(); await b.focus(); await page.keyboard.down(key); await sleep(900); await page.keyboard.up(key); o[`${n}${key}Held`] = await seen(); }
            await bottom(); await item.evaluate((e) => e.click()); o.goToClick = await seen(); await M.shut(); return o;
        });
        await step('bio', async () => {
            const o = {}; await M.list(X); let d = await M.edit('Tomas'); await M.fill(d, {bio: 'Professor of tides.'}); await page.locator('#contributor-biography-control-en_ifr').waitFor(); o.toolbar = (await d.locator('.pkpFormField').filter({has: page.locator('#contributor-biography-control-en_ifr')}).last().locator('.tox-tbtn').evaluateAll((e) => e.map((x) => x.getAttribute('title') || x.getAttribute('aria-label')))); o.save = await M.save(); await M.list(X); d = await M.edit('Tomas'); o.kept = await M.richText('biography'); await M.fill(d, {bio: ''}); o.emptied = await M.save(); d = await M.edit('Tomas'); o.after = await M.richText('biography'); await M.shut(); return o;
        });
        // the submission wizard, as the Author
        await step('wizard-add', async () => { await A.wizard(D); return emptySave(K, A, c, 'wizard', GOOD(c, 'w')); });
        await step('wizard-edit', async () => { const o = {}; let d = await A.edit('Tomas'); o.fields = await A.read(d); await A.shut(); d = await A.edit('Quilla'); o.own = await A.values(d); o.ownUnchanged = await A.save('wizard-own-unchanged'); await d.locator('select[name="country"]').selectOption('IS'); o.ownSaved = await A.save(); await A.wizard(D); d = await A.edit('Quilla'); o.after = await A.values(d); await A.shut(); return o; });
    } finally { K.errors({M, A}); await M.close(); await A.close(); }
};

// ================================================================ levels
parts.levels = async (app) => {
    const K = make(app, 'levels'), {isOPS, fact, step} = K; const c = await K.context('le', {users: isOPS ? ['m', 's', 'a'] : ['m', 'e', 'p', 's', 'c', 'a', 'b']});
    const staff = isOPS ? [{username: `${c.t}s`, role: 'sectionEditor'}] : [{username: `${c.t}s`, role: 'sectionEditor'}, {username: `${c.t}c`, role: 'copyeditor', canChangeMetadata: true}];
    const X = await K.sub(c, 'x', {participants: staff, ...(isOPS ? {} : {decisions: ['skipExternalReview']})});
    const B = isOPS ? null : await K.sub(c, 'b', {submitter: `${c.t}b`, participants: [{username: `${c.t}b`, role: 'author', canChangeMetadata: true}]});
    fact('seed', {t: c.t, X: X.id, B: B && B.id});
    const who = [['admin', 'admin', X, 'editorial'], ['manager', `${c.t}m`, X, 'editorial'], ['sectionEditor', `${c.t}s`, X, 'editorial'], ...(isOPS ? [['author', `${c.t}a`, X, 'mySubmissions']] : [['editor', `${c.t}e`, X, 'editorial'], ['productionEditor', `${c.t}p`, X, 'editorial'], ['copyeditor', `${c.t}c`, X, 'editorial'], ['author-permitted', `${c.t}b`, B, 'mySubmissions']])];
    for (const [k, u, sub, view] of who) await step(k, async () => {
        const S = await K.session(u, k === 'admin' ? null : c); const o = {};
        try {
            await S.list(sub, {view}); let d = await S.add(); await S.snap(`${k}-add`); o.add = (await S.read(d)).fields.map((x) => `${x.label} :: ${x.controls.join(' ; ')}`); o.empty = await S.save(`${k}-empty`);
            await S.fill(d, {given: 'Lev', family: k, email: 'bad', country: 'CA'}); o.refused = await S.save(); await d.locator('input[name="email"]').fill(`${c.t}${k.slice(0, 5)}@mail.test`); o.saved = await S.save(); delete o.saved.body; delete o.refused.body;
            d = await S.edit(`Lev ${k}`); o.edit = (await S.read(d)).fields.map((x) => `${x.label} :: ${x.controls.join(' ; ')}`); await S.box(d, 'familyName').fill(`${k} changed`); await S.page.keyboard.press('Escape'); await sleep(1200); o.escape = {open: await S.isOpen(), asked: S.asked.slice(), rows: await S.rows()};
            await S.list(sub, {view}); o.reload = await S.rows(); o.errors = S.errors; return o;
        } finally { await S.close(); }
    });
};

// ================================================================ langs
parts.langs = async (app) => {
    const K = make(app, 'langs'), {fact, step} = K; const c = await K.context('la', {context: K.TWO});
    const X = await K.sub(c, 'x'), F = await K.sub(c, 'f', {locale: 'fr_CA', title: {fr_CA: 'Article en français'}, abstract: {fr_CA: 'Un résumé.'}}), D = await K.sub(c, 'd', {submitted: false});
    fact('seed', {t: c.t, X: X.id, F: F.id, D: D.id}); const M = await K.session(`${c.t}m`, c), A = await K.session(`${c.t}a`, c);
    const english = async (S, name) => {
        const o = {}; let d = await S.add(); o.opens = await S.read(d); await S.snap(`${name}-opens`); await S.french(d); o.both = await S.read(d); await S.snap(`${name}-both`);
        await S.french(d); o.folded = (await S.read(d)).fields.map((x) => x.label); o.empty = await S.save(`${name}-empty`);
        await S.french(d); await S.box(d, 'givenName', 'fr_CA').fill('Thomas'); await sleep(300); o.frenchTyped = await S.foot(); await S.box(d, 'givenName').fill('Tomas'); await sleep(300); o.englishTyped = await S.foot();
        await S.box(d, 'givenName', 'fr_CA').fill(''); await d.locator('input[name="email"]').fill(`${c.t}${name}@mail.test`); await d.locator('select[name="country"]').selectOption('CA'); o.savedWithoutFrench = await S.save(); o.rows = await S.rows(); d = await S.edit('Tomas'); o.edit = await S.read(d); await S.shut(); return o;
    };
    try {
        await step('english-submission', async () => { await M.list(X); return english(M, 'english'); });
        await step('english-wizard', async () => { await A.wizard(D); return english(A, 'wizard'); });
        await step('french-submission', async () => {
            const o = {}; await M.list(F); let d = await M.add(); o.opens = await M.read(d); await M.snap('french-opens'); const other = d.locator('.pkpFormLocales button').first(); o.button = flat(await other.innerText()); await other.click(); await sleep(500); await M.box(d, 'givenName', 'en').fill('Basil'); await d.locator('input[name="email"]').fill(`${c.t}fr@mail.test`); await d.locator('select[name="country"]').selectOption('CA');
            o.englishOnly = await M.save('french-english-only'); await other.click(); await sleep(400); o.englishHidden = (await M.read(d)).fields.slice(0, 3).map((x) => x.label); await M.box(d, 'givenName', 'fr_CA').fill('Basile'); o.saved = await M.save(); o.rows = await M.rows(); return o;
        });
        // the screens in French
        await step('french-screen', async () => { const o = {}; await M.list(X, {l: 'fr_CA'}); const d = await M.add(); o.fields = await M.read(d); o.empty = await M.save('french-screen-empty'); await M.fill(d, {given: 'Zoé', email: 'x', country: 'CA'}); o.refused = await M.save('french-screen-refused'); await M.shut(); return o; });
    } finally { K.errors({M, A}); await M.close(); await A.close(); }
};

// ================================================================ forms
parts.forms = async (app) => {
    const K = make(app, 'forms'), {isOJS, isOMP, fact, step} = K; const {JournalLanguagesTab} = require('../../../../../../../shared/playwright/pages/LanguagesPages.js');
    const c = await K.context('lf', {context: {supportedLocales: ['en', 'fr_CA']}}); const X = await K.sub(c, 'x'), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t, X: X.id, D: D.id});
    const M = await K.session(`${c.t}m`, c), A = await K.session(`${c.t}a`, c), R = await K.session('admin');
    const grid = async (S, ctx, name) => {
        const tab = new JournalLanguagesTab(S.page, ctx.t, {locale: 'en'}); await tab.goto(); const s = await S.snap(name); const o = {file: s.file};
        for (const [k, g] of [['Website Languages', tab.website], ['Submission Languages', tab.submission]]) { o[k] = {columns: await g.columns(), rows: {}}; for (const code of await g.codes()) o[k].rows[code] = await g.row(code).locator('input').evaluateAll((e) => e.map((x) => `${x.id.replace(/^select-cell-\w+?-(?=[a-z]+[A-Z]|enable)/, '')} ${x.checked ? '(x)' : '( )'}`)); }
        return [tab, o];
    };
    const formSave = async (S, name, k) => { const o = {}; let d = await S.add(); o.fields = await S.read(d); await S.snap(`${name}-form`); o.empty = (await S.save()).foot; await S.fill(d, {...GOOD(c, k), given: 'Tomas'}); o.saved = await S.save(); d = await S.edit('Tomas'); await S.box(d, 'familyName').fill('Vargas'); o.edited = await S.save(); o.rows = await S.rows(); return o; };
    const press = async (tab, S, which, col, name) => { const {response, alerts} = await tab[which]('fr_CA', col); await S.settle(900); return {status: response && response.status(), alerts, said: (await S.snap(name)).said}; };
    try {
        await step('default-ticks', async () => (await grid(M, c, 'languages-default'))[1]);
        await step('forms-ticked', async () => { const [tab] = await grid(M, c, 'languages-before'); const o = {press: await press(tab, M, 'pressWebsite', 'formLocale', 'languages-forms-ticked')}; o.grid = (await grid(M, c, 'languages-after'))[1]; return o; });
        await step('forms-workflow', async () => { await M.list(X); return formSave(M, 'forms-workflow', 'f1'); });
        await step('forms-wizard', async () => { await A.wizard(D); return formSave(A, 'forms-wizard', 'f2'); });
        await step('metadata-ticked', async () => { const [tab] = await grid(M, c, 'languages-before-metadata'); const {win, ...o} = {}; if (!(await tab.submission.codes()).includes('fr_CA')) { const w = await tab.openAddRemove(); await w.box('fr_CA').check(); await w.save(); await tab.goto(); } if (!(await tab.submission.cell('fr_CA', 'submissionMetadataLocale').isChecked())) o.press = await press(tab, M, 'pressSubmission', 'submissionMetadataLocale', 'languages-metadata-ticked'); o.grid = (await grid(M, c, 'languages-metadata'))[1]; await M.list(X); const d = await M.add(); o.fields = await M.read(d); await M.snap('metadata-form'); await M.shut(); return o; });
        // a journal, press or server made on the "Create …" screen
        const n = {t: tag('u41k2ma')};
        await step('made', async () => {
            const {HostedJournalsPage} = require(path.join(LINE, 'shared/playwright/pages/HostedJournalsPages.js')); const p = R.page; const o = {t: n.t};
            const h = new HostedJournalsPage(p, isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'}); await h.goto(); const w = await h.openCreate();
            await w.type(w.title('en'), `Made ${n.t}`); await w.type(w.initials('en'), 'MOS'); if (await w.abbreviation('en').count()) await w.type(w.abbreviation('en'), 'MOS'); if (await w.contactName.count()) { await w.type(w.contactName, 'Con Tact'); await w.type(w.contactEmail, `${n.t}@mail.test`); } if (await w.country.count()) await w.country.selectOption('CA'); await w.type(w.path, n.t);
            for (const l of ['en', 'fr_CA']) await w.setBox(w.languageBox(l), true); await w.primaryChoice('en').check(); if (await w.enableBox.count()) await w.setBox(w.enableBox, true); o.save = (await w.pressSave()).status(); await sleep(2000); await idle(p);
            const [tab, g] = await grid(R, n, 'made-languages'); o.grid = g; o.press = await press(tab, R, 'pressWebsite', 'formLocale', 'made-forms-ticked'); return o;
        });
        await step('made-form', async () => { const s = await app.api.createSubmission({tag: `${n.t}x`, context: n.t, submitter: 'admin', title: 'Made item', abstract: 'An abstract.'}); await R.list({c: n, id: s.submissionId}); const o = {before: await R.rows()}; return {...o, ...(await formSave(R, 'made', 'f3'))}; });
    } finally { K.errors({M, A, R}); await M.close(); await A.close(); await R.close(); }
};

// ================================================================ names
parts.names = async (app) => {
    const K = make(app, 'names'), {isOJS, isOMP, isOPS, fact, step} = K; const c = await K.context('na', {users: isOPS ? ['m', 's', 'a'] : ['m', 's', 'c', 'a'], context: K.TWO});
    const staff = {participants: [{username: `${c.t}s`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${c.t}c`, role: 'copyeditor'}])]}; const pub = {published: true, ...(isOMP ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}), ...staff};
    const X = await K.sub(c, 'x', {title: {en: 'Tides', fr_CA: 'Marées'}, ...pub}), F = await K.sub(c, 'f', {locale: 'fr_CA', title: {fr_CA: 'Vents'}, abstract: {fr_CA: 'Un résumé.'}, ...pub}), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t, X: X.id, F: F.id, D: D.id});
    const M = await K.session(`${c.t}m`, c), R = await K.session(); const mail = (k) => `${c.t}${k}@mail.test`;
    const btn = (S, re) => S.panel().getByRole('button', {name: re});
    const read = async (S, sub, l, name, {deep = true, view = 'editorial'} = {}) => {
        const o = {}; await S.list(sub, {l, view}); o.rows = await S.rows(); if (name) await S.snap(name); o.preview = await S.preview(name && `${name}-preview`); if (!deep) return o;
        o.deletes = []; for (let i = 0; i < o.rows.length; i++) { await S.panel().locator('.listPanel__item').nth(i).getByRole('button', {name: /^(Delete|Supprimer|Effacer)/}).click(); const d = S.page.getByRole('dialog').filter({has: S.page.getByRole('button', {name: /^(Cancel|Annuler)$/})}).last(); await d.waitFor({timeout: T}); await sleep(300); o.deletes.push(flat(await d.innerText())); await d.getByRole('button', {name: /^(Cancel|Annuler)$/}).click(); await sleep(800); }
        await btn(S, /^(Order|Classer)$/).first().click(); await sleep(600); o.arrows = await S.panel().locator('.listPanel__item').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => (b.getAttribute('aria-label') || b.textContent).replace(/\s+/g, ' ').trim()).join(' / '))); if (name) await S.snap(`${name}-order`); await btn(S, /^(Cancel|Annuler)$/).first().click(); await sleep(900); return o;
    };
    const LINE_SEL = '.obj_article_summary .authors, .obj_monograph_summary .author, .obj_preprint_summary .authors';
    const reader = async (sub, l, name) => { const o = {}; o.status = await R.go(K.url(c, `/${K.LANDING}/${sub.id}`, l)); await R.snap(`${name}-landing`); o.landing = await R.page.locator('.item.authors .name, .item.authors .label').allInnerTexts(); o.bios = await R.page.locator('.author_bios .label').allInnerTexts(); await R.go(K.url(c, isOJS ? '/issue/current' : isOMP ? '/catalog' : '/preprints', l)); await R.snap(`${name}-listing`, false); o.listing = (await R.page.locator(LINE_SEL).allInnerTexts()).map((x) => flat(x)); await R.go(K.url(c, '/index', l)); o.home = (await R.page.locator(LINE_SEL).allInnerTexts()).map((x) => flat(x)); return o; };
    const both = async (sub, name, opts) => { const o = {}; for (const l of ['en', 'fr_CA']) o[l] = {workflow: await read(M, sub, l, `${name}-${l}`, opts), reader: await reader(sub, l, `${name}-${l}`)}; return o; };
    try {
        await step('people', async () => {
            const o = {}; await M.list(X); await M.put('Quilla', {preferred: 'Dr. Ilse Moravec', country: 'CA', bio: 'Reads the tides.'}); const P = (k) => ({email: mail(k), country: 'CA'});
            await M.put(null, {given: 'Tomas', family: 'Varga', preferred: 'Prof. Tomas Xavier', ...P('to'), fr: {given: 'Thomas', family: 'Vargas'}}); await M.put(null, {given: 'Nadia', family: 'Okoro', ...P('na'), fr: {preferred: 'Mme Nadine Okoro-Lys'}}); await M.put(null, {given: 'Lior', family: 'Halden', preferred: 'Dr. Lior Hale', ...P('li'), fr: {preferred: 'Docteur Lior Halde'}});
            await M.put(null, {given: 'Hugh', family: 'Lacey', ...P('hu'), fr: {given: 'Hugues'}}); await M.put(null, {given: 'Ines', family: 'Costa', ...P('in'), fr: {family: 'Côte'}});
            o.samePage = await M.rows(); await M.list(F); let d = await M.edit('Quilla'); o.frenchOwn = (await M.read(d)).fields.slice(0, 3); await M.shut(); d = await M.add(); await M.fill(d, {l: 'fr_CA', given: 'Basile', family: 'Fournier', preferred: 'Dr Basile Roy', ...P('ba')}); o.french = await M.save(); o.stored = {X: K.stored(X.pub), F: K.stored(F.pub)}; return o;
        });
        await step('english-item', () => both(X, 'x'));
        await step('french-item', () => both(F, 'f'));
        // a Copyeditor has no "Publication" part once the item is in Production (part "gates"), so they read one at Copyediting
        const Z = isOPS ? null : await K.sub(c, 'z', {decisions: ['skipExternalReview'], participants: [{username: `${c.t}c`, role: 'copyeditor'}]});
        if (Z) await step('copyediting-item', async () => { await M.list(Z); const P = (k) => ({email: mail(k), country: 'CA'}); await M.put('Quilla', {preferred: 'Dr. Ilse Moravec', country: 'CA'}); await M.put(null, {given: 'Tomas', family: 'Varga', preferred: 'Prof. Tomas Xavier', ...P('zt'), fr: {given: 'Thomas', family: 'Vargas'}}); await M.put(null, {given: 'Nadia', family: 'Okoro', ...P('zn'), fr: {preferred: 'Mme Nadine Okoro-Lys'}}); return M.rows(); });
        for (const u of isOPS ? ['s', 'a'] : ['s', 'c', 'a']) await step(`as-${u}`, async () => { const S = await K.session(`${c.t}${u}`, c); try { const view = u === 'a' ? 'mySubmissions' : 'editorial'; const I = u === 'c' ? Z : X; return {en: await read(S, I, 'en', `as-${u}-en`, {deep: false, view}), fr: await read(S, I, 'fr_CA', `as-${u}-fr`, {deep: false, view})}; } catch (e) { await S.snap(`as-${u}-stopped`); throw e; } finally { await S.close(); } });
        await step('edit-window', async () => { const o = {}; for (const l of ['en', 'fr_CA']) { await M.list(X, {l}); const d = await M.edit(l === 'en' ? 'Dr. Ilse Moravec' : 'Mme Nadine'); o[l] = (await M.read(d)).fields.slice(0, 3).map((x) => `${x.label} :: ${x.controls} :: ${x.help || ''}`); await M.snap(`edit-window-${l}`); await M.shut(); } return o; });
        await step('moved-to-french', async () => { const o = {}; await M.list(X); await M.put('Dr. Ilse Moravec', {preferred: '', fr: {preferred: 'Dr. Ilse Moravec'}}); o.samePage = await M.rows(); return {...o, ...(await both(X, 'moved', {deep: false}))}; });
        await step('emptied', async () => { const o = {}; await M.list(X); await M.put('Prof. Tomas Xavier', {preferred: ''}); o.samePage = await M.rows(); const r = await both(X, 'emptied', {deep: false}); return {...o, ...r}; });
        await step('wizard', async () => { const A = await K.session(`${c.t}a`, c); try { const o = {}; await A.wizard(D); await A.put('Quilla', {preferred: 'Dr. Ilse Moravec', country: 'CA'}); o.samePage = await A.rows(); await A.wizard(D, {l: 'fr_CA'}); o.fr = await A.rows(); await A.snap('wizard-fr'); await A.wizard(D); o.en = await A.rows(); return o; } finally { await A.close(); } });
    } finally { K.errors({M, R}); await M.close(); await R.close(); }
};

// ================================================================ ways
parts.ways = async (app) => {
    const K = make(app, 'ways'), {isOPS, fact, step} = K; const c = await K.context('wa'); const X = await K.sub(c, 'x'), G = await K.sub(c, 'g'), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t, X: X.id, G: G.id, D: D.id});
    const M = await K.session(`${c.t}m`, c), N = await K.session('admin'), A = await K.session(`${c.t}a`, c), A2 = await K.session(`${c.t}a`, c); const {page} = M; const mail = (k) => `${c.t}${k}@mail.test`;
    const out = async (S, name, act) => { const w = S.writes.length, a = S.asked.length; await act(); await sleep(1500); await S.settle(300); const s = await S.snap(name); return {open: await S.isOpen(), asked: S.asked.slice(a), writes: S.writes.slice(w).map((x) => `${x.op} ${x.url}`), said: s.said, dialogs: (await S.page.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x, 60)), url: rel(S.page.url()).slice(0, 160)}; };
    const close = (S) => S.form().getByRole('button', {name: 'Close', exact: true}).first().click();
    try {
        await step('save-edit', async () => {
            const o = {}; await M.list(X); await M.put(null, {given: 'Tomas', family: 'Varga', email: mail('to'), country: 'CA'}); await M.put(null, {given: 'Nadia', family: 'Okoro', email: mail('na'), country: 'CA'}); o.before = await M.rows();
            const d = await M.edit('Tomas'); o.prefilled = await M.values(d); await M.fill(d, {given: 'Tomaso', family: 'Vargas', url: 'https://example.org/t'}); if (!isOPS) await M.fill(d, {role: 'Translator'}); o.save = await M.save('edit-saved'); o.samePage = await M.rows(); o.preview = await M.preview('edit-saved-preview'); o.header = flat(await page.getByRole('dialog').first().innerText(), 200); await M.list(X); o.reload = await M.rows(); const e = await M.edit('Tomaso'); o.reopened = await M.values(e); await M.shut(); return o;
        });
        for (const kind of ['add', 'edit']) await step(`leave-${kind}`, async () => {
            const o = {}; await M.list(X); const before = await M.rows(); o.before = before;
            const start = async () => { if (await M.isOpen()) await M.shut(); if (!(await M.panel().isVisible().catch(() => false))) await M.list(X); const d = kind === 'add' ? await M.add() : await M.edit('Nadia'); await M.box(d, 'givenName').fill('Unsaved'); return d; };
            await start(); o.closeCaretIn = await out(M, `${kind}-close`, () => close(M)); o.rowsAfterClose = await M.rows();
            await start(); await M.form().locator('h1, h2').first().click(); o.closeCaretOut = await out(M, `${kind}-close-out`, () => close(M));
            await start(); o.escapeCaretIn = await out(M, `${kind}-escape`, () => page.keyboard.press('Escape'));
            await start(); await M.form().locator('h1, h2').first().click(); o.escapeCaretOut = await out(M, `${kind}-escape-out`, () => page.keyboard.press('Escape'));
            let d = await start(); await d.locator('select[name="country"]').selectOption('IS'); await d.locator('select[name="country"]').focus(); o.escapeCountry = await out(M, `${kind}-escape-country`, () => page.keyboard.press('Escape'));
            d = await start(); await M.rich('biography', 'Half a sentence'); o.escapeBio = await out(M, `${kind}-escape-bio`, () => page.keyboard.press('Escape')); o.bioCaret = await page.evaluate(() => document.activeElement.id); o.escapeBioAgain = await out(M, `${kind}-escape-bio-again`, () => page.keyboard.press('Escape')); if (!(await M.isOpen())) { await start(); await M.rich('biography', 'Half a sentence'); }  if (await M.isOpen()) o.closeBio = await out(M, `${kind}-close-bio`, () => close(M));
            if (!isOPS) { d = await start(); await M.fill(d, {role: 'Translator'}); o.escapeRole = await out(M, `${kind}-escape-role`, () => page.keyboard.press('Escape')); }
            await start(); o.overlay = await out(M, `${kind}-overlay`, () => page.mouse.click(8, 450));
            d = await start(); await d.locator('input[name="email"]').fill(''); await M.save(); o.closeRefused = await out(M, `${kind}-close-refused`, () => close(M)); d = kind === 'add' ? await M.add() : await M.edit('Nadia'); o.reopenedAfterRefusal = {values: await M.values(d), foot: await M.foot()}; await M.shut();
            o.rowsSamePage = await M.rows(); await M.list(X); o.rowsReloaded = await M.rows();
            await start(); o.reload = await out(M, `${kind}-reload`, () => page.reload()); await M.list(X); o.rowsAfterReload = await M.rows();
            await M.go(K.url(c, '/dashboard/editorial')); await page.goto(K.url(c, `/dashboard/editorial?workflowSubmissionId=${X.id}&workflowMenuKey=publication_contributors`)); await M.panel().waitFor({timeout: T}); await M.settle(); await start(); o.back = await out(M, `${kind}-back`, () => page.goBack()); await M.list(X); o.rowsAfterBack = await M.rows(); return o;
        });
        await step('leave-wizard', async () => {
            const o = {}; await A.wizard(D); o.before = await A.rows(); const start = async (kind) => { const d = kind === 'add' ? await A.add() : await A.edit('Quilla'); await A.box(d, 'givenName').fill('Unsaved'); return d; };
            for (const kind of ['add', 'edit']) { await start(kind); o[`${kind}-close`] = await out(A, `wizard-${kind}-close`, () => close(A)); await start(kind); o[`${kind}-escape`] = await out(A, `wizard-${kind}-escape`, () => A.page.keyboard.press('Escape')); }
            o.samePage = await A.rows(); await start('edit'); o.reload = await out(A, 'wizard-reload', () => A.page.reload()); await A.wizard(D); o.reloaded = await A.rows(); return o;
        });
        // somebody else has removed, or changed, the contributor whose "Edit" is open
        const remove = async (S, who) => { await S.row(who).getByRole('button', {name: 'Delete', exact: true}).click(); const d = S.page.getByRole('dialog').filter({hasText: 'Are you sure you want to remove'}).last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: 'Delete Contributor', exact: true}).click(); await S.settle(900); return S.rows(); };
        const gone = async (S, O, open, name) => {
            const o = {}; await open(S); await S.put(null, {given: 'Gone', family: 'Soon', email: mail(`g${name}`), country: 'CA'}); await S.put(null, {given: 'Stays', family: 'On', email: mail(`s${name}`), country: 'CA'}); const d = await S.edit('Gone'); await S.box(d, 'familyName').fill('Typed Meanwhile'); await S.rich('biography', 'Typed too.');
            await open(O); o.other = await remove(O, 'Gone'); o.save = await S.save(`${name}-gone-save`); o.kept = await S.values(S.form()); o.again = await S.save(); await S.shut(); o.rowsAfterClose = await S.rows(); await S.snap(`${name}-gone-list`); await open(S); o.rowsReloaded = await S.rows(); return o;
        };
        await step('gone-workflow', () => gone(M, N, (S) => S.list(G), 'workflow'));
        await step('gone-wizard', () => gone(A, A2, (S) => S.wizard(D), 'wizard'));
        await step('changed-meanwhile', async () => { const o = {}; await M.list(G); let d = await M.edit('Stays'); await N.list(G); await N.put('Stays', {family: 'Elsewhere', url: 'https://example.org/else'}); o.other = await N.rows(); await M.box(d, 'givenName').fill('Stayed'); o.save = await M.save('changed-meanwhile'); o.rows = await M.rows(); await M.list(G); o.reload = await M.rows(); d = await M.edit('Stay'); o.values = await M.values(d); await M.shut(); return o; });
    } finally { K.errors({M, N, A, A2}); for (const S of [M, N, A, A2]) await S.close(); }
};

// ================================================================ api
parts.api = async (app) => {
    const K = make(app, 'api'), {isOMP, isOPS, fact, step} = K; const {ProfilePage} = require(path.join(LINE, 'shared/playwright/pages/ProfilePage.js'));
    const c = await K.context('ap', {users: ['m', 's', 'a'], orcid: {}}); const ORCID = 'https://orcid.org/0000-0002-1825-0097';
    const X = await K.sub(c, 'x', {participants: [{username: `${c.t}s`, role: 'sectionEditor'}], author: {orcid: ORCID, orcidIsVerified: false}}); const V = isOMP ? await K.sub(c, 'v', {submitted: false, workType: 'editedVolume'}) : null; fact('seed', {t: c.t, X: X.id, V: V && V.id});
    const M = await K.session(`${c.t}m`, c); const keys = {};
    const mk = async (u) => { const S = u === 'm' ? M : await K.session(`${c.t}${u}`, c); const p = new ProfilePage(S.page, c.t); await p.goto('apiKey'); await S.settle(600); if (await p.createApiKeyButton().count()) await p.createApiKey(); await S.settle(600); keys[u] = await p.apiKeyBox().inputValue(); if (u === 'm') { await S.page.locator('input[name="apiKey"]').evaluate((e) => { e.value = 'hidden'; }); await S.snap('key-made'); } else await S.close(); return (keys[u] || '').length; };
    const call = async (u, method, id, body, sub = X) => { const r = await fetch(app.url(`/index.php/${c.t}/api/v1/submissions/${sub.id}/publications/${sub.pub}/contributors/${id}`), {method, headers: {Authorization: `Bearer ${keys[u]}`, 'Content-Type': 'application/json'}, ...(body === undefined ? {} : {body: JSON.stringify(body)})}); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = flat(t, 300); } return {status: r.status, body: j}; };
    const idOf = (mailbox, sub = X) => Number(sql(app, `select max(author_id) from authors where publication_id=${Number(sub.pub)} and email like '${mailbox}'`));
    const inEdit = async (who) => { await M.list(X); const d = await M.edit(who); const v = await M.values(d); await M.shut(); return v; };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    /** One edit: the answer, and whether the stored record moved. */
    const tried = async (u, id, body, sub = X) => { const s0 = K.stored(sub.pub); const r = await call(u, 'PUT', id, body, sub); const s1 = K.stored(sub.pub); return {status: r.status, answer: r.status >= 400 ? r.body : 'record', nothingChanged: same(s0, s1), ...(same(s0, s1) ? {} : {before: s0.filter((x) => !s1.includes(x)), after: s1.filter((x) => !s0.includes(x))})}; };
    let id = null, own = null, full = null;
    try {
        await step('keys', async () => ({m: await mk('m'), s: await mk('s'), ...(isOPS ? {a: await mk('a')} : {})}));
        await step('person', async () => { await M.list(X); const o = {}; const d = await M.add(); await M.fill(d, {given: 'Tomas', family: 'Varga', preferred: 'Dr. T. Varga', email: `${c.t}to@mail.test`, country: 'CA', url: 'https://example.org/t', bio: 'Reads tides.', affiliation: 'Alpha Univ'}); await M.affiliation(d, 'Beta Univ'); if (!isOPS) await M.fill(d, {role: 'Translator'}); await d.getByRole('checkbox', {name: /Include this contributor/}).uncheck(); o.add = await M.save('person'); id = idOf(`${c.t}to%`); own = idOf(`${c.t}a@%`); o.ids = {id, own}; o.stored = K.stored(X.pub); return o; });
        await step('form-save', async () => {
            const o = {}; const s0 = K.stored(X.pub); await M.list(X); let d = await M.edit('Dr. T. Varga'); o.unchanged = await M.save(); o.unchangedStored = same(s0, K.stored(X.pub)); d = await M.edit('Dr. T. Varga'); await M.removeAffiliation(d, 'Beta Univ'); o.oneRemoved = await M.save(); o.afterOne = (await inEdit('Dr. T. Varga')).affiliations; d = await M.edit('Dr. T. Varga'); await M.removeAffiliation(d, 'Alpha Univ'); o.lastRemoved = await M.save(); o.afterLast = (await inEdit('Dr. T. Varga')).affiliations; d = await M.edit('Dr. T. Varga'); await M.affiliation(d, 'Alpha Univ'); await M.affiliation(d, 'Beta Univ'); o.back = (await M.save()).open; return o;
        });
        await step('read', async () => { const r = await call('m', 'GET', id); full = r.body; return r; });
        await step('given-only', async () => { const o = {before: await inEdit('Dr. T. Varga')}; o.edit = await tried('m', id, {givenName: {en: 'Dana'}}); o.after = await inEdit('Dr. T. Varga'); return o; });
        await step('given-only-others', async () => { const o = {sectionEditor: await tried('s', id, {givenName: {en: 'Dora'}})}; if (isOPS) o.author = await tried('a', id, {givenName: {en: 'Dina'}}); return o; });
        await step('affiliations', async () => { const o = {}; const r = await call('m', 'GET', id); o.asRead = await tried('m', id, {affiliations: r.body.affiliations}); o.stored = K.stored(X.pub); o.oneOfTwo = await tried('m', id, {affiliations: r.body.affiliations.slice(0, 1)}); o.empty = await tried('m', id, {affiliations: []}); o.inEdit = await inEdit('Dr. T. Varga'); await M.list(X); const d = await M.edit('Dr. T. Varga'); await M.affiliation(d, 'Alpha Univ'); await M.affiliation(d, 'Beta Univ'); await M.save(); return o; });
        await step('email-empty', async () => ({empty: await tried('m', id, {email: ''}), withName: await tried('m', id, {email: '', givenName: {en: 'Never'}}), nul: await tried('m', id, {email: null, givenName: {en: 'Never'}}), givenEmpty: await tried('m', id, {givenName: {en: ''}}), inEdit: await inEdit('Dr. T. Varga')}));
        await step('roles', async () => {
            const o = {}; const g = sql(app, `select g.user_group_id, g.role_id, s.setting_value from user_groups g join user_group_settings s on s.user_group_id=g.user_group_id and s.setting_name='name' and s.locale='en' where g.context_id=${Number(c.id)} order by 1`).split('\n').map((x) => x.split('|')); o.groups = g.map((x) => x.join(' ')); const n = (name) => Number((g.find((x) => x[2] === name) || [])[0]);
            const other = isOPS ? 'Moderator' : 'Copyeditor'; o[other] = await tried('m', id, {userGroupId: n(other), givenName: {en: 'Never'}}); o.reader = await tried('m', id, {userGroupId: n('Reader')}); o.unknown = await tried('m', id, {userGroupId: 99999999, givenName: {en: 'Never'}}); o.zero = await tried('m', id, {userGroupId: 0}); if (!isOPS) { o.author = await tried('m', id, {userGroupId: n('Author')}); o.back = await tried('m', id, {userGroupId: n('Translator')}); } o.inEdit = await inEdit('Dr. T. Varga'); return o;
        });
        const without = (r, ks) => Object.fromEntries(Object.entries(r).filter(([k]) => !ks.includes(k))); const nulls = (r) => Object.keys(r).filter((k) => r[k] === null);
        const flags = ['orcidVerificationRequested', 'isVolumeEditor'].concat(isOMP ? [] : []);
        const asRead = async (who, sub = X) => { const o = {}; const r = await call('m', 'GET', who, undefined, sub); o.emptyFields = nulls(r.body); o.flags = Object.fromEntries(flags.map((k) => [k, r.body[k] === undefined ? '(absent)' : r.body[k]])); o.orcid = r.body.orcid; o.unchanged = await tried('m', who, r.body, sub); o.oneChanged = await tried('m', who, {...r.body, familyName: {...r.body.familyName, en: 'Reread'}}, sub); const cut = without(r.body, flags.filter((k) => r.body[k] === null)); o.withoutEmptyFlags = await tried('m', who, cut, sub); if (r.body.orcid) o.withoutFlagsAndOrcid = await tried('m', who, without(cut, ['orcid']), sub); const again = await call('m', 'GET', who, undefined, sub); o.recordSame = Object.keys(r.body).filter((k) => !same(r.body[k], again.body[k])); return o; };
        await step('as-read', () => asRead(id)); await step('as-read-in-edit', () => inEdit('Dr. T. Varga'));
        await step('as-read-with-orcid', () => asRead(own));
        await step('as-read-verification-requested', async () => { await M.list(X); const d = await M.edit('Dr. T. Varga'); const f = d.locator('.pkpFormField').filter({hasText: 'ORCID iD'}).last(); await f.getByRole('button', {name: 'Request verification', exact: true}).click(); const q = M.page.getByRole('dialog').filter({hasText: 'Would you like to send an email'}).last(); await q.waitFor({timeout: 15_000}); await q.getByRole('button', {name: 'Yes', exact: true}).click(); await M.settle(1200); await M.shut(); return asRead(id); });
        if (isOMP) await step('as-read-volume-editor', async () => { const A = await K.session(`${c.t}a`, c); try { await A.wizard(V); const o = {}; await A.put(null, {given: 'Vera', family: 'Volume', email: `${c.t}ve@mail.test`, country: 'CA'}); let d = await A.add(); await A.fill(d, {given: 'Una', family: 'Ticked', email: `${c.t}un@mail.test`, country: 'CA'}); await d.locator('input[name="isVolumeEditor"]').check(); o.ticked = (await A.save()).open; o.unticked = await asRead(idOf(`${c.t}ve%`, V), V); o.tick = await asRead(idOf(`${c.t}un%`, V), V); o.own = await asRead(idOf(`${c.t}a@%`, V), V); return o; } finally { await A.close(); } });
        // the ORCID field: present with ORCID on, and its place
        await step('orcid-on', async () => { await M.list(X); let d = await M.add(); const o = {add: await M.labels(d)}; await M.snap('orcid-on-add'); await M.shut(); d = await M.edit('Quilla'); o.edit = await M.labels(d); await M.shut(); return o; });
    } finally { K.errors({M}); await M.close(); }
};

// ================================================================ ci
parts.ci = async (app) => {
    const K = make(app, 'ci'), {isOPS, fact, step} = K; const c = await K.context('ci', {users: isOPS ? ['m', 'a'] : ['m', 'e', 'a'], context: K.TWO}); const X = await K.sub(c, 'x'), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t, X: X.id, D: D.id});
    const M = await K.session(`${c.t}m`, c), A = await K.session(`${c.t}a`, c), E = await K.session(isOPS ? 'admin' : `${c.t}e`, isOPS ? null : c);
    const setting = async (S, on, name) => {
        const {page} = S; await page.goto('about:blank'); await S.go(K.url(c, '/management/settings/workflow#submission/metadata')); await page.locator('#submission-button').click(); await page.locator('#metadata-button').click(); await S.settle(600); const box = page.getByRole('checkbox', {name: /Require submitting Authors to file a Competing Interest/}); await box.waitFor({timeout: T});
        const o = {was: await box.isChecked(), section: flat(await box.locator('xpath=ancestor::*[contains(@class,"pkpFormField")][last()]').innerText(), 400)}; if (on === null) { await S.snap(name); return o; }
        await box.setChecked(on); await box.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click(); await page.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => { o.saved = 'no "Saved"'; }); await S.snap(name); return o;
    };
    const field = async (S, d) => { const f = (await S.read(d)).fields; return {place: f.map((x) => x.label), ci: f.filter((x) => /Competing/.test(x.label))}; };
    const typed = async (S) => ({en: await S.richText('competingInterests'), fr: await S.richText('competingInterests', 'fr_CA')});
    try {
        await step('off-at-first', async () => { const o = {setting: await setting(M, null, 'setting-before')}; await M.list(X); let d = await M.add(); o.add = await field(M, d); await M.shut(); d = await M.edit('Quilla'); o.edit = await field(M, d); await M.shut(); await M.put(null, {given: 'Early', family: 'Bird', email: `${c.t}ea@mail.test`, country: 'CA'}); return o; });
        await step('on', () => setting(M, true, 'setting-on'));
        await step('on-edit', async () => {
            const o = {}; await M.list(X); let d = await M.edit('Quilla'); o.field = await field(M, d); await M.snap('on-edit'); await d.locator('select[name="country"]').selectOption('CA'); o.empty = await M.save('on-edit-empty'); o.jump = await jump(M);
            await M.french(d); await M.rich('competingInterests', 'Aucun.', 'fr_CA'); o.frenchTyped = await M.foot(); await M.rich('competingInterests', 'None known.'); await M.rich('competingInterests', ''); o.typedAndEmptied = {foot: await M.foot(), value: await typed(M)}; o.emptiedSave = await M.save('on-edit-emptied');
            if (await M.isOpen()) { await M.rich('competingInterests', 'None known.'); o.filled = await M.foot(); o.saved = await M.save(); } await M.list(X); d = await M.edit('Quilla'); o.kept = await typed(M); await M.shut(); return o;
        });
        await step('on-add', async () => { const o = {}; await M.list(X); const d = await M.add(); o.field = await field(M, d); o.empty = await M.save('on-add-empty'); await M.fill(d, {...GOOD(c, 'ad'), ci: 'Owns a boat.'}); o.saved = await M.save(); o.rows = await M.rows(); return o; });
        await step('on-early', async () => { const o = {}; await M.list(X); const d = await M.edit('Early'); o.unchanged = await M.save('on-early-unchanged'); await M.shut(); return o; });
        await step('on-wizard', async () => { const o = {}; await A.wizard(D); let d = await A.add(); o.add = await field(A, d); o.empty = await A.save('on-wizard-add'); await A.fill(d, {...GOOD(c, 'wi'), ci: 'None.'}); o.saved = await A.save(); d = await A.edit('Quilla'); await d.locator('select[name="country"]').selectOption('CA'); o.own = await A.save('on-wizard-own'); await A.shut(); return o; });
        const put = async (name, body, who = 'to') => { const s0 = K.stored(X.pub); const id = sql(app, `select max(author_id) from authors where publication_id=${Number(X.pub)} and email like '${c.t}${who}%'`); const r = await apiAs(M.page, 'PUT', `submissions/${X.id}/publications/${X.pub}/contributors/${id}`, body); const s1 = K.stored(X.pub); return {status: r.status(), answer: r.ok() ? 'record' : await r.json(), nothingChanged: JSON.stringify(s0) === JSON.stringify(s1)}; };
        await step('program', async () => { const o = {}; await M.list(X); o.givenOnly = await put('given', {givenName: {en: 'Never'}}, 'ad'); o.frenchOnly = await put('fr', {givenName: {en: 'Never'}, competingInterests: {fr_CA: 'Aucun.'}}, 'ad'); o.empty = await put('empty', {givenName: {en: 'Never'}, competingInterests: {en: ''}}, 'ad'); o.withStatement = await put('with', {givenName: {en: 'Tomaso'}, competingInterests: {en: 'Owns a boat.'}}, 'ad'); o.stored = K.stored(X.pub); return o; });
        await step('off', async () => { const o = {setting: await setting(M, false, 'setting-off')}; await M.list(X); let d = await M.edit('Quilla'); o.edit = await field(M, d); await M.shut(); d = await M.add(); o.add = (await field(M, d)).ci; await M.shut(); o.stored = K.stored(X.pub); d = await M.edit('Tomaso'); await M.box(d, 'familyName').fill('While Off'); o.savedWhileOff = await M.save(); o.storedAfter = K.stored(X.pub); await A.wizard(D); d = await A.edit('Tomas'); o.wizard = (await field(A, d)).ci; await A.shut(); return o; });
        await step('on-again', async () => { const o = {setting: await setting(E, true, 'setting-on-again')}; await M.list(X); let d = await M.edit('Quilla'); o.quilla = {field: (await field(M, d)).ci.length, ...(await typed(M))}; await M.snap('on-again'); o.save = await M.save(); d = await M.edit('Tomaso'); o.tomaso = await typed(M); await M.shut(); await A.wizard(D); d = await A.edit('Tomas'); o.wizard = await typed(A); await A.shut(); return o; });
    } finally { K.errors({M, A, E}); await M.close(); await A.close(); await E.close(); }
};

// ================================================================ role
parts.role = async (app) => {
    const K = make(app, 'role'), {isOPS, fact, step} = K; const {RolesTab} = require(path.join(LINE, 'shared/playwright/pages/RolesConfigurationPages.js'));
    const c = await K.context('ro'); const X = await K.sub(c, 'x'), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t, X: X.id, D: D.id}); const M = await K.session(`${c.t}m`, c), A = await K.session(`${c.t}a`, c); const {page} = M;
    const choice = async (S, d) => (await S.read(d)).fields.filter((x) => /role|Publication Lists/i.test(x.label)).map((x) => ({label: x.label, help: x.help, controls: x.controls}));
    const roles = async () => { await M.go(K.url(c, '/management/settings/access')); await page.locator('#roles-button').click(); await page.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: T}); await M.settle(500); return new RolesTab(page, c.t, {stages: []}); };
    const cycle = async (S, open, k) => { const o = {}; await open(); let d = await S.add(); await S.snap(`${k}-add`); o.add = await choice(S, d); await S.fill(d, {...GOOD(c, k), given: 'Tomas', family: k}); o.saved = await S.save(); d = await S.edit(`Tomas ${k}`); o.edit = await choice(S, d); o.editSaved = await S.save(); o.rows = await S.rows(); await open(); o.reload = await S.rows(); return o; };
    try {
        await step('as-created', () => cycle(M, () => M.list(X), 'new'));
        await step('as-created-wizard', () => cycle(A, () => A.wizard(D), 'wiz'));
        if (!isOPS) await step('one-at-a-time', async () => { const o = {}; await M.list(X); let d = await M.add(); const r = d.locator('input[type=radio]'); for (let i = 0; i < await r.count(); i++) await r.nth(i).check(); o.after = await choice(M, d); await M.fill(d, {role: 'Author'}); o.back = await choice(M, d); await M.shut(); d = await M.edit('Tomas new'); await M.fill(d, {role: 'Translator'}); o.save = await M.save(); o.rows = await M.rows(); o.stored = K.stored(X.pub); return o; });
        await step('second-role', async () => { const tab = await roles(); const w = await tab.openCreate(); await w.chooseLevel('Author'); await w.nameBox('en').fill('Curator'); await page.locator('form#userGroupForm [name="abbrev[en]"]').fill('CUR'); await w.pressOk(); await M.settle(1200); const s = await M.snap('role-created'); return {said: s.said, ...(await cycle(M, () => M.list(X), 'two'))}; });
        await step('second-role-removed', async () => { const tab = await roles(); const w = await tab.openRemove('Curator'); const o = {text: await w.text()}; await w.ok(); await M.settle(900); o.said = (await M.snap('role-removed')).said; return {...o, ...(await cycle(M, () => M.list(X), 'one'))}; });
    } finally { K.errors({M, A}); await M.close(); await A.close(); }
};

// ================================================================ country
parts.country = async (app) => {
    const K = make(app, 'country'), {isOPS, isOMP, fact, step} = K; const c = await K.context('co'); fact('seed', {t: c.t}); const M = await K.session(`${c.t}m`, c);
    const today = new Date().toISOString().slice(0, 10); const last = async (p) => { await p.locator('main button').last().click(); await sleep(900); await idle(p); };
    /** A submission begun on screen; the first contributor's "Edit" on the wizard's step, and what its unchanged "Save" gets. */
    const own = async (S, name) => {
        const p = S.page, o = {}; await S.go(K.url(c, '/submission')); const f = p.locator('iframe.tox-edit-area__iframe').first(); await f.waitFor({timeout: T}); await p.waitForFunction(() => window.tinymce?.get()?.some((e) => e.initialized), null, {timeout: T}); await sleep(500); await f.contentFrame().locator('body').click(); await p.keyboard.type(`Begun by ${name}`);
        const mono = p.getByRole('radio', {name: /^Monograph/}); if (await mono.count()) await mono.first().check(); for (const b of await p.locator('main input[type=checkbox]:visible').all()) await b.check(); const as = p.locator('main').getByRole('radio', {name: 'Author', exact: true}); if (await as.count()) { await as.first().check(); o.submitAs = 'Author'; } for (const g of await p.locator('main fieldset').filter({has: p.locator('input[type=radio]')}).all()) if (!(await g.locator('input[type=radio]:checked').count())) await g.locator('input[type=radio]').first().check(); await S.snap(`${name}-start`);
        await p.getByRole('button', {name: 'Begin Submission'}).click(); await p.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000}); const id = Number(p.url().match(/[?&]id=(\d+)/)[1]); const sub = {c, id}; await S.wizard(sub); o.rows = await S.rows(); if (!o.rows.length) return o; await S.panel().getByRole('button', {name: /^Edit/}).first().click(); await S.form().locator('input[name^="givenName"]').first().waitFor({timeout: T}); await S.settle(900);
        o.values = (await S.values(S.form())).fields; o.unchanged = await S.save(`${name}-unchanged`); delete o.unchanged.body; await S.shut(); return o;
    };
    try {
        await step('invited', async () => {
            const p = M.page, o = {}; const to = `${c.t}inv@mail.test`; const since = new Date(); await M.go(K.url(c, '/invitation/create/userRoleAssignment')); await p.locator('input[name="search"]').fill(to); await last(p); await p.locator('select[name="userGroupId"]').first().waitFor({timeout: T}); await M.settle(500); o.managerFields = (await p.locator('main .pkpFormFieldLabel:visible, main legend:visible').allInnerTexts()).map((x) => flat(x)); await M.snap('invite-details');
            await p.locator('input[name="givenName-en"]').fill('Ivo'); await p.locator('select[name="userGroupId"]').first().selectOption({label: 'Author'}); await p.locator('input[name="dateStart"]').first().fill(today); const mh = p.locator('select[name="masthead"]'); if (await mh.count()) await mh.first().selectOption({index: 1}); await last(p); await p.waitForFunction(() => document.querySelector('input[name="subject"]')?.value && window.tinymce?.get()?.some((e) => e.initialized && e.getContent()), null, {timeout: T}); await p.getByRole('button', {name: 'Invite user to the role'}).click(); await M.settle(1500);
            const m = await app.mail.fullMessage((await app.mail.find({to, since, contains: 'invitation/accept', timeoutMs: T})).ID); const link = m.HTML.match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i)[1].replace(/&amp;/g, '&'); const V = await K.session(); const v = V.page;
            try {
                await v.goto(link); await v.locator('input[name="username"]').waitFor({timeout: T}); await V.settle(1500); await v.locator('input[name="username"]').fill(`${c.t}inv`); await v.locator('input[name="password"]').fill(roster.getPassword(`${c.t}inv`)); await v.locator('main input[type="checkbox"]').first().check(); await last(v); await v.locator('select[name="userCountry"]').waitFor({timeout: T}); await V.settle(500);
                o.accept = (await v.locator('main .pkpFormFieldLabel:visible').allInnerTexts()).map((x) => flat(x)); await last(v); const s = await V.snap('invite-no-country'); o.noCountry = {messages: (await v.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x)), said: s.said, stillThere: await v.locator('select[name="userCountry"]').isVisible()};
                await v.locator('select[name="userCountry"]').selectOption('IS'); await last(v); await V.snap('invite-review'); await v.getByRole('button', {name: /^Accept And Continue/}).click(); await V.settle(2000); o.account = sql(app, `select username, country from users where email='${to}'`);
            } finally { await V.close(); }
            const S = await K.session(`${c.t}inv`, c); try { o.contributor = await own(S, 'invited'); } finally { await S.close(); } return o;
        });
        await step('registered', async () => {
            const V = await K.session(); const v = V.page, o = {}; const u = `${c.t}reg`;
            try {
                await V.go(K.url(c, '/user/register')); const f = v.locator('form#register'); o.country = await f.locator('select[name="country"]').evaluate((e) => ({required: e.required, first: e.options[0].text}));
                for (const [n, x] of [['givenName', 'Rae'], ['familyName', 'Gister'], ['affiliation', 'Beta Univ'], ['email', `${u}@mail.test`], ['username', u]]) await f.locator(`input[name="${n}"]`).fill(x); for (const n of ['password', 'password2']) await f.locator(`input[name="${n}"]`).evaluate((e) => e.removeAttribute('maxlength')).then(() => f.locator(`input[name="${n}"]`).fill(roster.getPassword(u))); await f.locator('input[name="privacyConsent"]').check().catch(() => {});
                await f.locator('button.submit').click(); await V.settle(800); o.noCountry = {url: rel(v.url()), valid: await v.locator('form#register select[name="country"]').evaluate((e) => e.validationMessage).catch(() => null)}; await v.locator('form#register select[name="country"]').selectOption('NZ'); await v.locator('form#register button.submit').click(); await V.settle(1500); o.landed = rel(v.url()); o.account = sql(app, `select username, country from users where username='${u}'`);
            } finally { await V.close(); }
            const S = await K.session(u, c); try { o.contributor = await own(S, 'registered'); } finally { await S.close(); } return o;
        });
        await step('administrator', async () => { const S = await K.session('admin'); try { return {account: sql(app, 'select username, country from users where username=\'admin\''), contributor: await own(S, 'administrator')}; } finally { await S.close(); } });
        // the administrator, an account with no country, invited as an Author: is a country asked before the role is given?
        await step('administrator-invited', async () => {
            const p = M.page, o = {}; const to = sql(app, 'select email from users where username=\'admin\''); const since = new Date(); await M.go(K.url(c, '/invitation/create/userRoleAssignment')); await p.locator('input[name="search"]').fill('admin'); await last(p); await M.settle(1500); await M.snap('invite-admin-details'); if (!(await p.locator('select[name="userGroupId"]').count())) await p.getByRole('button', {name: /Add Another Role/i}).click(); await p.locator('select[name="userGroupId"]').last().selectOption({label: 'Author'});
            await p.locator('input[name="dateStart"]').last().fill(today); const mh = p.locator('select[name="masthead"]'); if (await mh.count()) await mh.last().selectOption({index: 1}); await last(p); await p.waitForFunction(() => document.querySelector('input[name="subject"]')?.value && window.tinymce?.get()?.some((e) => e.initialized && e.getContent()), null, {timeout: T}); await p.getByRole('button', {name: 'Invite user to the role'}).click(); await M.settle(1500);
            const m = await app.mail.fullMessage((await app.mail.find({to, since, contains: `${c.t}/invitation/accept`, timeoutMs: T})).ID); const link = m.HTML.match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i)[1].replace(/&amp;/g, '&'); const S = await K.session('admin');
            try { const v = S.page; await v.goto(link); await v.locator('main button').last().waitFor({timeout: T}); await S.settle(1500); o.steps = []; for (let i = 0; i < 4 && /invitation/.test(v.url()); i++) { const s = await S.snap(`invite-admin-accept-${i}`); o.steps.push({text: flat(s.text.main, 700), country: await v.locator('select[name="userCountry"]').count(), country_filled: await v.locator('select[name="userCountry"]').inputValue({timeout: 500}).catch(() => null)}); await last(v); await sleep(1500); if (await v.getByRole('dialog').count()) { o.dialog = flat(await v.getByRole('dialog').last().innerText(), 300); break; } } o.account = sql(app, 'select username, country from users where username=\'admin\''); o.roles = sql(app, `select s.setting_value from user_user_groups u join user_groups g on g.user_group_id=u.user_group_id join user_group_settings s on s.user_group_id=g.user_group_id and s.setting_name='name' and s.locale='en' join users x on x.user_id=u.user_id where x.username='admin' and g.context_id=${Number(c.id)}`); o.contributor = await own(S, 'administrator-author'); return o; } finally { await S.close(); }
        });
        if (!isOPS) await step('imported', async () => {
            const {ToolPage} = require(path.join(LINE, 'shared/playwright/pages/ImportExportPages.js')); const o = {}; const u = `${c.t}imp`; const x = new ToolPage(M.page, c.t, 'UserImportExportPlugin', 'Users XML Plugin'); await x.goto(); await M.snap('users-xml');
            const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<PKPUsers xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca pkp-users.xsd"><user_groups><user_group><role_id>65536</role_id><context_id>1</context_id><is_default>true</is_default><show_title>false</show_title><permit_self_registration>true</permit_self_registration><permit_metadata_edit>false</permit_metadata_edit><name locale="en">Author</name><abbrev locale="en">AU</abbrev><stage_assignments>1:3:4:5</stage_assignments><masthead>false</masthead></user_group></user_groups><users><user><givenname locale="en">Ima</givenname><familyname locale="en">Ported</familyname><email>${u}@mail.test</email><username>${u}</username><password is_disabled="false" must_change="false"><value>${roster.getPassword(u)}</value></password><date_registered>2026-01-02 03:04:05</date_registered><user_user_group><user_group_ref>Author</user_group_ref><masthead>false</masthead></user_user_group></user></users></PKPUsers>`;
            await x.upload({name: 'users.xml', mimeType: 'text/xml', buffer: Buffer.from(xml)}); await M.page.locator('#importXmlForm button[type=submit], #importXmlForm .submitFormButton').first().click(); await M.settle(3000); o.said = flat((await M.snap('users-xml-imported')).text.main, 500); o.account = sql(app, `select username, country from users where username='${u}'`);
            const S = await K.session(u, c); try { o.contributor = await own(S, 'imported'); } finally { await S.close(); } return o;
        });
        // is there any other way for a manager or the administrator to make an account?
        await step('other-ways', async () => { const o = {}; await M.go(K.url(c, '/management/settings/access')); const s = await M.snap('users'); o.managerButtons = (await M.page.locator('main').getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean).slice(0, 12); o.addUser = /Add User/.test(`${s.text.main} ${await M.page.content()}`); const S = await K.session('admin'); try { await S.go(app.url('/index.php/index/en/admin')); await S.snap('admin'); o.admin = (await S.page.locator('main a').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean); } finally { await S.close(); } return o; });
    } finally { K.errors({M}); await M.close(); }
};

// ================================================================ gates
parts.gates = async (app) => {
    const K = make(app, 'gates'), {fact, step} = K; const c = await K.context('ga', {users: K.isOPS ? ['m', 'a'] : ['m', 'c', 'a']}); const X = await K.sub(c, 'x'), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t}); const R = await K.session('admin'), {page} = R;
    const WORDS = /.{0,70}(contributor|affiliation|\bROR\b|ror\.org|research organi[sz]ation|registry).{0,90}/gi;
    /** The words in everything the page carries, the forms of its closed tabs included. */
    const search = async () => { const html = await page.content(); const found = new Set(); for (const m of html.replace(/\\u[0-9a-f]{4}|\\["/nrt]/gi, ' ').matchAll(WORDS)) found.add(flat(m[0], 170)); return [...found]; };
    try {
        for (const [k, u] of [['context', K.url(c, '/management/settings/context')], ['website', K.url(c, '/management/settings/website')], ['workflow', K.url(c, '/management/settings/workflow')], ['distribution', K.url(c, '/management/settings/distribution')], ['access', K.url(c, '/management/settings/access')], ['site', app.url('/index.php/index/en/admin/settings')]]) await step(k, async () => { const status = await R.go(u); const tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)); await R.snap(k); return {status, tabs, found: await search()}; });
        await step('plugins', async () => { await R.go(K.url(c, '/management/settings/website')); await page.locator('#plugins-button').click(); await page.locator('#installedPlugins-button').click().catch(() => {}); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await R.settle(1200); await R.snap('plugins'); const l = (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 220)); return {count: l.length, found: l.filter((x) => /contribut|affiliat|\bROR\b|organi[sz]ation regis/i.test(x)), names: l.map((x) => x.slice(0, 45))}; });
        // the "Contributors" entry for an assigned Copyeditor, with the permission box, stage by stage
        if (!K.isOPS) await step('copyeditor-stages', async () => {
            const o = {}; for (const [k, d] of [['copyediting', ['skipExternalReview']], ['production', ['skipExternalReview', 'sendToProduction']]]) { const s = await K.sub(c, k, {decisions: d, participants: [{username: `${c.t}c`, role: 'copyeditor', canChangeMetadata: true}]}); const S = await K.session(`${c.t}c`, c); try { await S.go(K.url(c, `/dashboard/editorial?workflowSubmissionId=${s.id}`)); await S.settle(1500); await S.snap(`copyeditor-${k}`); o[k] = flat(await S.page.getByRole('dialog').first().locator('nav').innerText(), 500); } finally { await S.close(); } } return o;
        });
        await step('there', async () => { const o = {}; await R.list(X); o.menu = flat(await page.getByRole('dialog').first().locator('nav').innerText(), 600); const d = await R.add(); o.fields = await R.labels(d); const hits = []; page.on('request', (r) => { if (/api\.ror\.org/.test(r.url())) hits.push(r.url()); }); const b = d.locator('#contributor-affiliations input.pkpAutosuggest__input'); await b.click(); await b.pressSequentially('Nort', {delay: 30}); await sleep(1500); o.asked = hits; await R.shut(); return o; });
    } finally { K.errors({R}); await R.close(); }
};

// ================================================================ credit
parts.credit = async (app) => {
    const K = make(app, 'credit'), {isOMP, fact, step} = K; if (isOMP) return fact('none', 'the press bundles no CRediT plugin (gates.plugins)'); const c = await K.context('cr', {context: K.TWO}); const X = await K.sub(c, 'x', {published: true}), D = await K.sub(c, 'd', {submitted: false}); fact('seed', {t: c.t, X: X.id, D: D.id}); const M = await K.session(`${c.t}m`, c), A = await K.session(`${c.t}a`, c), R = await K.session(), {page} = M;
    const grid = async () => { await page.goto('about:blank'); await M.go(K.url(c, '/management/settings/website')); await page.locator('#plugins-button').click(); const row = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'CRediT Plugin'}); await row.waitFor({timeout: T}); await M.settle(800); return row; };
    const credit = async (S, d) => (await S.read(d)).fields.filter((x) => /CRediT/.test(x.label)); const order = async (S, d) => (await S.read(d)).fields.map((x) => x.label);
    const landing = async (l, name) => { const status = await R.go(K.url(c, `/${K.LANDING}/${X.id}`, l)); await R.snap(name); return {status, authors: flat(await R.page.locator('ul.authors, .authors').first().innerText(), 700)}; };
    const turn = async (on) => { const row = await grid(); const box = row.locator('input[type=checkbox]'); const o = {was: await box.isChecked()}; await box.click(); await sleep(800); const d = page.getByRole('dialog').filter({hasText: /disable this plugin/i}); if (await d.count()) await d.last().getByRole('button', {name: 'OK', exact: true}).click(); await M.settle(1500); o.said = (await M.snap(`plugin-${on ? 'on' : 'off'}`)).said; return o; };
    try {
        await step('off-at-first', async () => { const row = await grid(); const o = {ticked: await row.locator('input[type=checkbox]').isChecked()}; await M.snap('plugin-before'); await M.list(X); const d = await M.add(); o.fields = await order(M, d); await M.shut(); return o; });
        await step('on', async () => { const o = await turn(true); await M.list(X); const d = await M.add(); o.fields = await order(M, d); o.credit = await credit(M, d); await M.snap('credit-form'); await M.fill(d, {...GOOD(c, 'cr')}); await d.getByRole('checkbox', {name: 'Conceptualization', exact: true}).check(); await d.getByRole('checkbox', {name: 'Software', exact: true}).check(); o.saved = await M.save(); await M.list(X); o.rows = await M.rows(); const e = await M.edit('Tomas'); o.edit = (await credit(M, e))[0]; await M.shut(); o.landing = await landing('en', 'landing-setting-off'); return o; });
        await step('wizard', async () => { await A.wizard(D); const d = await A.add(); const o = {credit: (await credit(A, d)).length, fields: await order(A, d)}; await A.shut(); return o; });
        await step('shown', async () => { const row = await grid(); const o = {}; await row.locator('a.show_extras').click(); await sleep(500); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}).click(); const f = page.locator('form').filter({hasText: 'Show CRediT roles'}).last(); await f.waitFor({timeout: T}); o.form = flat(await f.innerText(), 500); await f.getByRole('checkbox').first().check(); await M.snap('credit-settings'); await f.getByRole('button', {name: /^(OK|Save)$/}).click(); await M.settle(1500); o.en = await landing('en', 'landing-setting-on'); o.fr = await landing('fr_CA', 'landing-setting-on-fr'); return o; });
        await step('off-again', async () => { const o = await turn(false); await M.list(X); let d = await M.edit('Tomas'); o.fields = await order(M, d); o.save = await M.save(); o.back = await turn(true); await M.list(X); d = await M.edit('Tomas'); o.edit = (await credit(M, d))[0]; await M.shut(); return o; });
    } finally { K.errors({M, A, R}); await M.close(); await A.close(); await R.close(); }
};

// ================================================================ label
// The label comes from two language files that both define it; the one PHP reads last wins, and PHP reads them in the order the disk
// lists them. A copy of the checkout (hard links, its writable folders apart) gets a language folder on /dev/shm, which lists the
// files last made first; made in one order and in the other, the form is read on a server of the script's own.
parts.label = async (app) => {
    const K = make(app, 'label'), {fact, step} = K; const c = await K.context('lb'); const X = await K.sub(c, 'x'); fact('seed', {t: c.t, X: X.id});
    const read = async (bag, name) => { const S = await K.session(`${c.t}m`, c, bag); try { const L = make(bag, 'label'); await S.page.goto(L.url(c, `/dashboard/editorial?workflowSubmissionId=${X.id}&workflowMenuKey=publication_contributors`)); await S.panel().waitFor({timeout: 45_000}); await S.settle(); const d = await S.add(); const o = {label: (await S.labels(d)).filter((x) => /mail/i.test(x))}; await S.fill(d, {given: 'Tomas', email: 'bad', country: 'CA'}); const r = await S.save(name); return {...o, list: r.foot && r.foot.list, messages: r.foot && r.foot.messages}; } finally { await S.close(); } };
    const dir = 'lib/pkp/locale/en', order = (d) => { const l = execFileSync('ls', ['-U', d]).toString().split('\n'); return l.indexOf('common.po') < l.indexOf('user.po') ? 'common.po, user.po' : 'user.po, common.po'; };
    await step('fleet', async () => ({order: order(path.join(app.root, dir)), ...(await read(app, 'fleet'))}));
    for (const lastMade of ['user.po', 'common.po']) await step(`copy-${lastMade.replace('.po', '')}-first`, async () => {
        const root = outFile(`copy-${lastMade.replace('.po', '')}.d`), shm = `/dev/shm/${path.basename(root)}`; const wipe = () => { fs.rmSync(root, {recursive: true, force: true}); fs.rmSync(shm, {recursive: true, force: true}); }; wipe();
        try {
            execFileSync('bash', ['-c', 'mkdir -p "$1" && cd "$0" && find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .git ! -name cache ! -name "files*" ! -name "public*" -exec cp -al {} "$1"/ \\; && for d in cache public; do [ -e "$d" ] && cp -r "$d" "$1"/; done; true', path.resolve(app.root), root]);
            const from = path.join(app.root, dir); const files = fs.readdirSync(from).sort((a, b) => (a === lastMade) - (b === lastMade)); fs.mkdirSync(shm); for (const f of files) fs.copyFileSync(path.join(from, f), path.join(shm, f)); fs.rmSync(path.join(root, dir), {recursive: true}); fs.symlinkSync(shm, path.join(root, dir));
            const own = await ownServer({...app, root}); try { return {order: order(shm), ...(await read(own.app, `copy-${lastMade.replace('.po', '')}-first`))}; } finally { own.close(); }
        } finally { wipe(); }
    });
};

forEachApp(async (app) => {
    for (const p of PARTS) {
        if (!parts[p]) throw new Error(`no part "${p}"`);
        await locked(app, async () => { try { await parts[p](app); } catch (e) { console.log(`[k2 ${app.name}] PART ${p} STOPPED: ${flat(e.stack || e.message, 900)}`); process.exitCode = 1; } });
    }
});
