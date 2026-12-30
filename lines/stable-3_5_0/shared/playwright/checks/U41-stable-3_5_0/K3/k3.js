// U41 on stable-3_5_0, claim check chunk K3 (build-out 2026-12-30): affiliations, typed and from the registry.
// Spec lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md: Fields "Affiliations"; Rule 16; Side effects (the
// registry copy, the change of language); Settings "A language unticked"; register A5, A7, A8, A10, A11, A24, A28; note v4.
//
// PART= (one or more, comma separated; default: all but connected and limit). Run each twice, PROBE_RUN=s1 then s2:
//   typed      manager, a context with English and French (Canada) and one with English alone: the search from the first
//              letter, the real registry once, the pick, "Add", the row, its menu, its boxes and their names, a second entry.
//   refused    the submission language's name emptied, then "Save" in "Edit" (both contexts) and in "Add Contributor".
//   french     the same field on a French submission, and an English submission read in the French interface.
//   wizard     the author's draft: a typed entry, a refused "Add Contributor" left by "Close", a registry pick.
//   leave      text typed, picked or added but not saved: "Save", "Close", Escape, reload.
//   rorerr     the registry's answers 429, 500, 503, 410, then 400, 404 and no connection: dialog, search afterwards.
//   registry   a pick the copy holds and one it lacks: "Add", "Save", reopened, published page; then the copy gains it.
//   order      four entries, then sixteen unchanged saves from "Edit": the order in the form and on the reader's page.
//   nolang     submission languages with no two-letter code (Central Kurdish, Kabyle, Dari).
//   untick     "Metadata" unticked for a language an institution is named in; the ways out; three controls.
//   kept       the same untick, then a fresh entry on submissions with and without text in that language.
//   lang       the submission language changed in the workflow.
//   roles      Section Editor, Copyeditor (OJS, OMP), the Site Administrator and the submitter on the same field; the
//              two reads of the registry copy no screen calls.
//   keys       the search box by the keyboard: Enter, then Tab.
//   program    an edit through the API with the affiliations left out (Rule 4a, as line 86 says it).
//   rolename   retired A13: the workflow settings' tabs, and a role's window saved with its French name empty.
//   connected  ownServer() with [proxy] emptied, so the server reaches the real registry: "Add" fetches the record.
//   limit      ownServer(): more than 20 lacking picks in a minute, then more than 40 in five.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U41-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=typed \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>
// Every part seeds its own scratch contexts (tag u41k3…) and its own registry records under fresh ids (the copy is
// site-wide; its records stay). lib.js holds the helpers; the root's LanguagesPages.js presses the Languages grid.
// Facts facts-<part>-<run>-<app>.json; screens <part>-NN-<name>-<run>-<app>.json/.png. The script records, the reader judges.
const {forEachApp, ownServer, sql, apiAs} = require('../../../probe');
const {T, RUN, sleep, flat, org, kit} = require('./lib');

const PARTS = (process.env.PART || 'typed,refused,french,wizard,leave,rorerr,registry,order,nolang,untick,kept,lang,roles,keys,program,rolename').split(',');
const EN = {locales: ['en']}, TWO = {locales: ['en', 'fr_CA']};

forEachApp(async (app) => {
    const K = kit(app);
    const {fact} = K;
    const parts = {};
    let S = null;
    /** One question; a throw is a fact, never the end. */
    const step = async (k, fn) => {
        const from = S ? S.dialogs.length : 0;
        try { const v = await fn(); if (v !== undefined) fact(k, v); } catch (e) {
            fact(`FAILED ${k}`, flat(e.stack || e.message, 700));
            if (S) { await S.snap(`FAILED-${k}`); for (let i = 0; i < 3 && await S.form().count(); i++) { await S.dismiss().catch(() => {}); await S.closeForm(S.form().first()); } }
        }
        if (S && S.dialogs.length > from) fact(`${k} browser dialogs`, S.asks());
    };

    // ================================================================== typed
    parts.typed = async () => {
        const B = await K.context('b', TWO), E = await K.context('e', EN);
        const subs = {two: [B, await K.sub(B, 's', K.published)], one: [E, await K.sub(E, 's', K.published)]};
        const bi = await K.sub(B, 'bi', {title: {en: `K3 bi ${B.t}`, fr_CA: `K3 bi fr ${B.t}`}, abstract: {en: 'Abstract.', fr_CA: 'Résumé.'}});
        const NF = org([['en', 'Northfield University', 'ror_display', 'label'], ['fr', 'Université de Northfield', 'label'], [null, 'NFU', 'acronym']]);
        await K.seedRor(NF);
        fact('seed', {B, E, NF: NF.id});
        S = await K.open(); S.ror.orgs = [NF];
        for (const [key, [C, sub]] of Object.entries(subs)) {
            await S.as(C.mg, C.path); await S.list(sub);
            await step(`${key}-search`, async () => {
                const d = await S.edit(); const o = {};
                o.field = flat(await S.aff(d).innerText(), 900); o.empty = await S.read(d); o.searchAx = await S.ax(S.box(d)); await S.snap(`${key}-empty`);
                let t0 = Date.now(); o.typing = [];
                await S.box(d).click();
                for (const ch of 'Nort') { await S.box(d).pressSequentially(ch); await sleep(1300); const r = await S.read(d); o.typing.push({value: r.search.value, options: r.options.map((x) => x.text), queries: S.hitsSince(t0).map((h) => h.query), buttons: r.search.buttons.map((b) => b.name)}); }
                await S.snap(`${key}-four-letters`);
                o.suggestions = (await S.read(d)).options;
                t0 = Date.now(); await S.box(d).fill(''); await S.box(d).pressSequentially('Probe Institute', {delay: 60}); await sleep(1500); // typed through: one query or several
                o.typedThrough = S.hitsSince(t0); o.beforePick = await S.read(d);
                await S.pickTyped(d, 'Probe Institute'); o.picked = await S.read(d); await S.snap(`${key}-picked`);
                o.pickedAx = await S.ax(S.nameBoxes(d));
                o.typingWhilePicked = await S.box(d).click({timeout: 2000}).then(async () => { await S.page.keyboard.type('zzz'); return (await S.read(d)).search.value; }).catch((e) => `no press possible: ${flat(e.message, 90)}`);
                await S.aff(d).getByRole('button', {name: /^Remove Probe/}).click(); await sleep(400); o.pickRemoved = await S.read(d);
                return o;
            });
            await step(`${key}-add`, async () => {
                const d = S.form().first(); const o = {};
                if (!(await S.box(d).inputValue())) await S.type(d, 'Probe Institute'); else { await S.box(d).fill(''); await S.type(d, 'Probe Institute'); }
                await S.pickTyped(d, 'Probe Institute'); await S.addButton(d).click(); await sleep(500);
                o.added = await S.read(d); await S.snap(`${key}-added`);
                o.menu = await S.menu(d, 'Probe Institute', 'Edit institution name');
                o.editing = await S.read(d); await S.snap(`${key}-name-boxes`);
                o.ax = await S.ax(S.nameBoxes(d));
                const labels = S.aff(d).locator('tbody .pkpFormField--text label:visible'); o.labelPresses = [];
                for (let i = 0; i < await labels.count(); i++) {
                    await d.locator('input[name="email"]').focus();
                    await labels.nth(i).click({position: {x: 6, y: 6}}); await sleep(250);
                    o.labelPresses.push({label: flat(await labels.nth(i).innerText()), caretInBox: await S.nameBoxes(d).evaluateAll((bs) => bs.indexOf(document.activeElement))});
                }
                if (await S.nameBoxes(d).count() > 1) { await S.nameBoxes(d).nth(1).fill('Institut Sonde'); await sleep(400); o.bothFilled = (await S.read(d)).entries[0]; await S.nameBoxes(d).nth(1).fill(''); await sleep(300); o.secondEmptiedAgain = (await S.read(d)).entries[0]; }
                const status = S.entry(d, 'Probe Institute').locator('a.pkpButton');
                o.status = await status.evaluate((a) => ({tag: a.tagName, href: a.getAttribute('href'), role: a.getAttribute('role'), takesFocus: (a.focus(), document.activeElement === a)}));
                await status.click(); await sleep(400); o.statusPressed = (await S.read(d)).entries[0];
                await status.click(); await sleep(400); o.statusPressedAgain = (await S.read(d)).entries[0]; await status.click(); await sleep(300);
                return o;
            });
            await step(`${key}-order`, async () => {
                const d = S.form().first(); const o = {};
                o.org = await S.addOrg(d, NF, {label: `${key}-registry-added`});
                o.afterOrg = await S.read(d);
                o.orgMenu = await S.menu(d, 'Northfield University');
                await S.type(d, 'Northfield'); o.sameSearchedAgain = (await S.read(d)).options; await S.box(d).fill('');
                await S.addTyped(d, 'Alpha College'); o.three = (await S.read(d)).entries; await S.snap(`${key}-three`);
                o.save = await S.save(d, `${key}-saved`); o.rows = await S.rows();
                let e = await S.edit(); o.samePage = (await S.read(e)).entries.map((x) => x.text); await S.closeForm(e);
                await S.list(sub); e = await S.edit(); o.reloaded = (await S.read(e)).entries.map((x) => ({text: x.text, buttons: x.buttons})); o.stored = K.stored(sub.pub);
                await S.addTyped(e, 'Aaa Later College'); o.saveLater = await S.save(e); o.reader = await S.readerPage(sub, `${key}-order-reader`); await S.list(sub);
                return o;
            });
            await step(`${key}-remove`, async () => {
                const d = await S.edit(); const o = {entries: (await S.read(d)).entries.map((x) => x.cells[0])};
                for (const [who, answer] of [['Alpha College', 'No'], ['Alpha College', 'Yes'], ['Northfield University', 'Yes']]) {
                    await S.menu(d, who, 'Remove institution'); const c = await S.confirmText(); await S.snap(`${key}-remove-${answer}`);
                    const w = S.page.locator('[role="dialog"]:visible').filter({hasText: 'will be deleted'}).last(); await w.getByRole('button', {name: answer, exact: true}).click(); await sleep(600);
                    o[`${who} ${answer}`] = {...c, after: (await S.read(d)).entries.map((x) => x.cells[0])};
                }
                o.save = await S.save(d); await S.list(sub); const e = await S.edit(); o.reloaded = (await S.read(e)).entries.map((x) => x.cells[0]); await S.closeForm(e);
                return o;
            });
        }
        await step('titled-in-both', async () => {
            await S.as(B.mg, B.path); await S.list(bi); const d = await S.edit(); await S.addTyped(d, 'Count Institute');
            const o = {added: (await S.read(d)).entries}; await S.addTyped(d, 'Count Institute'); o.sameNameTwice = (await S.read(d)).entries.map((x) => x.cells[0]);
            await S.page.keyboard.press('Tab'); await S.closeForm(d); return o;
        });
        await step('enter-key', async () => { // the pick and "Add" from the keyboard
            await S.list(bi); const d = await S.edit(); await S.type(d, 'Keyboard College'); const o = {};
            await S.page.keyboard.press('Enter'); await sleep(500); o.enterAtOnce = {search: (await S.read(d)).search, formOpen: await S.form().count()};
            if (!o.enterAtOnce.search.picked.length) { await S.page.keyboard.press('ArrowDown'); await S.page.keyboard.press('Enter'); await sleep(500); o.arrowEnter = (await S.read(d)).search; }
            o.focus = await S.page.evaluate(() => `${document.activeElement.tagName} ${(document.activeElement.innerText || document.activeElement.name || '').slice(0, 40)}`);
            await S.snap('enter-key'); await S.closeForm(d); return o;
        });
        await step('real-registry', async () => { // the browser's own query, unstubbed
            await S.list(bi); const d = await S.edit(); S.ror.mode = 'pass'; const t0 = Date.now();
            await S.type(d, 'Simon Fraser University', {wait: 3500}); const o = {queries: S.hitsSince(t0), options: (await S.read(d)).options.slice(0, 5)};
            await S.snap('real-registry'); S.ror.mode = 'stub'; await S.closeForm(d); return o;
        });
        for (const [key, [, sub]] of Object.entries(subs)) await step(`${key}-reader`, () => S.readerPage(sub, `${key}-reader`));
        fact('GET rors sent by any screen', S.rorReads);
        await S.close(); S = null;
    };

    // ================================================================== refused
    parts.refused = async () => {
        const B = await K.context('r', TWO), E = await K.context('s', EN);
        S = await K.open();
        for (const [key, C] of [['two', B], ['one', E]]) {
            const sub = await K.sub(C, 's'), sub2 = await K.sub(C, 'a');
            await S.as(C.mg, C.path); await S.list(sub);
            await step(`${key}-edit`, async () => {
                const o = {}; let d = await S.edit(); await S.addTyped(d, 'Probe Institute'); o.first = await S.save(d); await S.list(sub);
                d = await S.edit(); await S.menu(d, 'Probe Institute', 'Edit institution name'); await S.nameBoxes(d).first().fill(''); await sleep(400);
                o.emptied = (await S.read(d)).entries; await d.locator('input[name^="givenName"]:visible').first().fill('Adaline');
                o.refused = await S.save(d, `${key}-edit-refused`); o.field = await S.read(d);
                o.jump = await d.getByRole('button', {name: 'Jump to next error'}).first().click({timeout: 4000}).then(async () => { await sleep(900); return S.page.evaluate(() => { const f = document.querySelector('#contributor-affiliations'); const r = f.getBoundingClientRect(); return {focusIn: f.contains(document.activeElement), fieldTop: Math.round(r.top), tag: document.activeElement.tagName}; }); }).catch((e) => flat(e.message, 120));
                o.close = await S.closeForm(d); o.rowsSamePage = await S.rows(); await S.list(sub); o.rowsReloaded = await S.rows();
                d = await S.edit('Ada'); o.reloaded = (await S.read(d)).entries; o.stored = K.stored(sub.pub);
                await S.menu(d, 'Probe Institute', 'Edit institution name'); await S.nameBoxes(d).first().fill(''); await sleep(300); await S.save(d);
                await S.nameBoxes(d).first().fill('Probe Institute Again'); await sleep(400); o.typedBack = await S.refusal(d); o.savedAfter = await S.save(d); o.storedAfter = K.stored(sub.pub);
                return o;
            });
            if (key === 'two') await step('two-only-french', async () => { // the French box alone filled
                await S.list(sub); const d = await S.edit('Ada'); await S.menu(d, 'Probe Institute', 'Edit institution name'); await S.nameBoxes(d).nth(1).fill('Institut Sonde'); await S.nameBoxes(d).first().fill(''); await sleep(400);
                const o = {entries: (await S.read(d)).entries, refused: await S.save(d, 'two-only-french')}; await S.closeForm(d); return o;
            });
            await step(`${key}-other-field`, async () => { // what the foot's list says of another field beside it
                await S.list(sub); const d = await S.edit('Ada'); await d.locator('input[name^="givenName"]:visible').first().fill(''); const o = {refused: await S.save(d, `${key}-given-name-refused`)}; await S.closeForm(d); return o;
            });
            await step(`${key}-add`, async () => {
                await S.list(sub2); const o = {before: {rows: await S.rows(), stored: K.stored(sub2.pub)}};
                const d = await S.add('Lea', 'Refused'); await S.addTyped(d, 'Probe Institute'); await S.menu(d, 'Probe Institute', 'Edit institution name'); await S.nameBoxes(d).first().fill(''); await sleep(400);
                o.refused = await S.save(d, `${key}-add-refused`); o.field = await S.read(d); o.rowsBehind = await S.rows(); o.storedAfterRefusal = K.stored(sub2.pub);
                await S.nameBoxes(d).first().fill('Probe Institute'); await sleep(400); o.again = await S.save(d, `${key}-add-corrected`); o.rowsSamePage = await S.rows(); await S.list(sub2); o.rowsReloaded = await S.rows(); await S.snap(`${key}-add-list`); o.stored = K.stored(sub2.pub);
                o.edits = []; for (const i of [0, 1]) { const e = await S.edit('Lea Refused', i); o.edits.push((await S.read(e)).entries.map((x) => x.text)); await S.closeForm(e); }
                return o;
            });
            await step(`${key}-add-closed`, async () => {
                await S.list(sub2); const d = await S.add('Cleo', 'Closed'); await S.addTyped(d, 'Closed Institute'); await S.menu(d, 'Closed Institute', 'Edit institution name'); await S.nameBoxes(d).first().fill(''); await sleep(300);
                const o = {refused: await S.save(d)}; o.close = await S.closeForm(d); o.rowsSamePage = await S.rows(); await S.list(sub2); o.rowsReloaded = await S.rows(); const e = await S.edit('Cleo Closed'); o.entries = (await S.read(e)).entries; await S.closeForm(e); return o;
            });
        }
        await S.close(); S = null;
    };

    // ================================================================== french
    parts.french = async () => {
        const C = await K.context('f', TWO); const en = await K.sub(C, 'en');
        const fr = await K.sub(C, 'fr', {locale: 'fr_CA', title: {fr_CA: `K3 fr ${C.t}`, en: `K3 fr ${C.t}`}, abstract: {fr_CA: 'Résumé.'}});
        const NF = org([['en', 'Northfield University', 'ror_display', 'label'], ['fr', 'Université de Northfield', 'label']]), EA = org([['en', 'Eastlake Institute', 'ror_display', 'label']]);
        await K.seedRor(NF, EA);
        S = await K.open(); S.ror.orgs = [NF, EA]; await S.as(C.mg, C.path);
        await step('french-submission', async () => {
            await S.list(fr); const d = await S.edit(); const o = {search: (await S.read(d)).search}; await S.type(d, 'Institut Sonde'); await S.pickTyped(d, 'Institut Sonde'); o.picked = (await S.read(d)).search; await S.addButton(d).click(); await sleep(400);
            o.orgs = [await S.addOrg(d, NF), await S.addOrg(d, EA)]; o.added = (await S.read(d)).entries; await S.snap('french-added'); o.save = await S.save(d); await S.list(fr); const e = await S.edit(); o.reloaded = (await S.read(e)).entries; await S.snap('french-reloaded');
            await S.menu(e, 'Institut Sonde', 'Edit institution name'); o.boxes = (await S.read(e)).entries[0]; await S.nameBoxes(e).first().fill(''); await sleep(300); o.refused = await S.save(e, 'french-refused'); await S.closeForm(e); return o;
        });
        await step('french-interface', async () => { // an English submission, the interface in French
            await S.list(en, {loc: 'fr_CA'}); const row = S.panel().locator('.listPanel__item').first(); const o = {buttons: await row.getByRole('button').allInnerTexts()};
            await row.getByRole('button', {name: /^(Modifier|Éditer|Edit)$/}).click(); const d = S.page.locator('[role="dialog"]').filter({has: S.page.locator('#contributor-affiliations')}).last(); await S.aff(d).waitFor({timeout: T}); await S.settle(800);
            o.search = (await S.read(d)).search; await S.type(d, 'Probe Institute'); await S.pickTyped(d, 'Probe Institute'); o.picked = (await S.read(d)).search; await S.snap('interface-picked');
            await S.aff(d).locator('tbody tr').last().locator('td button:not(.pkpAutosuggest__deselect)').last().click(); await sleep(500); o.added = (await S.read(d)).entries; await S.snap('interface-added'); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== wizard
    parts.wizard = async () => {
        const C = await K.context('w', {...TWO, forms: ['en', 'fr_CA']}); const sub = await K.sub(C, 'd', {submitted: false});
        const NF = org([['en', 'Northfield University', 'ror_display', 'label']]), LK = org([['en', 'Westmoor College', 'ror_display', 'label']]);
        await K.seedRor(NF); S = await K.open(); S.ror.orgs = [NF, LK]; await S.as(C.au, C.path);
        await step('typed', async () => {
            await S.wizard(sub); const o = {}; let d = await S.edit(); o.empty = (await S.read(d)).search; await S.addTyped(d, 'Probe Institute'); o.added = (await S.read(d)).entries; await S.snap('typed');
            o.menu = await S.menu(d, 'Probe Institute', 'Edit institution name'); o.ax = await S.ax(S.nameBoxes(d)); o.save = await S.save(d); await S.wizard(sub); d = await S.edit(); o.reloaded = (await S.read(d)).entries; await S.closeForm(d); return o;
        });
        await step('refused-edit', async () => {
            await S.wizard(sub); const d = await S.edit(); await S.menu(d, 'Probe Institute', 'Edit institution name'); await S.nameBoxes(d).first().fill(''); await sleep(300); const o = {refused: await S.save(d, 'refused-edit')}; o.close = await S.closeForm(d); await S.wizard(sub); const e = await S.edit(); o.reloaded = (await S.read(e)).entries.map((x) => x.text); await S.closeForm(e); return o;
        });
        await step('refused-add', async () => {
            await S.wizard(sub); const d = await S.add('Lea', 'Refused'); await S.addTyped(d, 'Refused Institute'); await S.menu(d, 'Refused Institute', 'Edit institution name'); await S.nameBoxes(d).first().fill(''); await sleep(300);
            const o = {refused: await S.save(d, 'refused-add')}; o.rowsBehind = await S.rows(); o.stored = K.stored(sub.pub); o.close = await S.closeForm(d); o.rowsSamePage = await S.rows(); await S.wizard(sub); o.rowsReloaded = await S.rows(); const e = await S.edit('Lea Refused'); o.entries = (await S.read(e)).entries; await S.closeForm(e); return o;
        });
        await step('registry', async () => {
            await S.wizard(sub); const d = await S.edit(); const o = {held: await S.addOrg(d, NF), lacking: await S.addOrg(d, LK, {label: 'lacking'})}; o.entries = (await S.read(d)).entries; o.save = await S.save(d); await S.wizard(sub); const e = await S.edit(); o.reloaded = (await S.read(e)).entries; await S.snap('registry-reloaded'); await S.closeForm(e); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== leave
    parts.leave = async () => {
        const C = await K.context('l', TWO); const sub = await K.sub(C, 's');
        S = await K.open(); await S.as(C.mg, C.path);
        const reopened = async () => { await S.list(sub); const e = await S.edit(); const r = (await S.read(e)).entries.map((x) => x.text); await S.closeForm(e); return r; };
        await S.list(sub); { const d = await S.edit(); await S.save(d); } // the country stored once, so later saves change nothing else
        await step('save-typed-not-picked', async () => { await S.list(sub); const d = await S.edit(); await S.type(d, 'Dropped Institute'); await S.snap('typed-not-picked'); await d.locator('input[name="email"]').click(); await sleep(400); const o = {field: (await S.read(d)).search, save: await S.save(d, 'typed-not-picked-saved')}; const e = await S.edit(); o.samePage = (await S.read(e)); await S.closeForm(e); o.reloaded = await reopened(); o.stored = K.stored(sub.pub); return o; });
        await step('save-picked-not-added', async () => { await S.list(sub); const d = await S.edit(); await S.type(d, 'Picked Institute'); await S.pickTyped(d, 'Picked Institute'); const o = {field: (await S.read(d)).search, save: await S.save(d, 'picked-not-added-saved')}; o.reloaded = await reopened(); o.stored = K.stored(sub.pub); return o; });
        const E = await K.context('m', EN); const one = await K.sub(E, 's');
        /** "Save" pressed the way a hand does, the caret still in the search box; then a second press. */
        const caretSave = async (d, label) => {
            const box = d.getByRole('button', {name: 'Save', exact: true}); await box.scrollIntoViewIfNeeded(); await S.box(d).focus(); await S.page.keyboard.type('Caret Institute', {delay: 20}); await sleep(1500); await idleScroll(box);
            const y = async () => Math.round((await box.boundingBox()).y); const o = {saveAt: await y()}; let t0 = Date.now(); await box.click({delay: 120}); await sleep(2500); o.firstPress = {sent: S.since(t0), formOpen: await S.form().count()};
            if (o.firstPress.formOpen) { o.saveNowAt = await y(); o.field = (await S.read(d)).search; await S.snap(`${label}-first-press`); t0 = Date.now(); await box.click({delay: 120}); await sleep(2500); o.secondPress = {sent: S.since(t0), formOpen: await S.form().count()}; }
            return o;
        };
        const idleScroll = async (box) => { await box.scrollIntoViewIfNeeded(); await sleep(400); };
        await step('save-caret-in-the-box', async () => { await S.list(sub); const o = await caretSave(await S.edit(), 'caret-edit'); o.reloaded = await reopened(); return o; });
        await step('add-save-caret-in-the-box', async () => { await S.list(sub); const o = await caretSave(await S.add('Cara', 'Caret'), 'caret-add'); await S.list(sub); o.rows = await S.rows(); return o; });
        await step('leaving-the-box', async () => { // what the caret's leaving does to the text
            const o = {}; S.ror.orgs = [org([['en', 'Northfield University', 'ror_display', 'label']])];
            for (const [k, text, go] of [['tab', 'Tabbed College', () => S.page.keyboard.press('Tab')], ['click on another box', 'Clicked College', () => S.form().locator('input[name="email"]').click()], ['tab, registry suggestions open', 'Northfield', () => S.page.keyboard.press('Tab')], ['click elsewhere, registry suggestions open', 'Northfield', () => S.form().locator('input[name="email"]').click()], ['tab, three letters', 'Nor', () => S.page.keyboard.press('Tab')]]) {
                await S.list(sub); const d = await S.edit(); await S.type(d, text, {wait: 1500}); const options = (await S.read(d)).options.map((x) => x.text); await go(); await sleep(500); const r = (await S.read(d)).search; o[k] = {options, value: r.value, picked: r.picked, buttons: r.buttons.map((b) => b.name)}; if (k === 'tab') await S.snap('tabbed-out'); await S.closeForm(d);
            }
            return o;
        });
        await step('add-typed-not-picked', async () => { await S.list(sub); const d = await S.add('Nia', 'Unpicked'); await S.type(d, 'Dropped Too'); await d.locator('input[name="email"]').click(); await sleep(500); const o = {field: (await S.read(d)).search, save: await S.save(d, 'add-typed-not-picked')}; await S.list(sub); o.rows = await S.rows(); const e = await S.edit('Nia Unpicked'); o.entries = (await S.read(e)).entries; await S.closeForm(e); return o; });
        const ways = {
            'close, caret in the search box': async (d) => { await S.type(d, 'Left Institute'); return S.closeForm(d); },
            'escape, caret in the search box': async (d) => { await S.type(d, 'Left Institute'); await S.page.keyboard.press('Escape'); await sleep(900); const o = {afterFirst: await S.windows(), field: await S.form().count() ? (await S.read(d)).search : null}; if (await S.form().count()) { await S.page.keyboard.press('Escape'); await sleep(900); o.afterSecond = await S.windows(); } o.asked = S.asks(); return o; },
            'close, an entry added': async (d) => { await S.addTyped(d, 'Left Institute'); return S.closeForm(d); },
            'escape, an entry added, caret out': async (d) => { await S.addTyped(d, 'Left Institute'); await d.locator('input[name="email"]').click(); await S.page.keyboard.press('Escape'); await sleep(900); return {asked: S.asks(), windows: await S.windows()}; },
            'reload, an entry added': async (d) => { await S.addTyped(d, 'Left Institute'); await S.page.reload(); await S.settle(1500); return {asked: S.asks(), windows: await S.windows()}; },
        };
        await step('one-language-save-caret-in-the-box', async () => { await S.as(E.mg, E.path); await S.list(one); await S.save(await S.edit()); await S.list(one); const o = await caretSave(await S.edit(), 'caret-one'); await S.list(one); const e = await S.edit(); o.reloaded = (await S.read(e)).entries.map((x) => x.text); await S.closeForm(e); await S.as(C.mg, C.path); return o; });
        for (const [k, fn] of Object.entries(ways)) await step(k, async () => { await S.list(sub); S.asks(); const d = await S.edit(); const t0 = Date.now(); const o = await fn(d); await S.snap(`after-${k.replace(/\W+/g, '-')}`); o.sent = S.since(t0); o.reloaded = await reopened(); return o; });
        await S.close(); S = null;
    };

    // ================================================================== rorerr
    parts.rorerr = async () => {
        const C = await K.context('k', TWO); const sub = await K.sub(C, 's'); const NF = org([['en', 'Northfield University', 'ror_display', 'label']]);
        await K.seedRor(NF); S = await K.open(); S.ror.orgs = [NF]; await S.as(C.mg, C.path); await S.list(sub);
        for (const mode of [429, 500, 503, 410, 400, 404, 'abort']) await step(`answer-${mode}`, async () => {
            const o = {}; let d = await S.edit(); S.ror.mode = mode; let t0 = Date.now(); const text = `Errq${mode} College`;
            await S.type(d, text, {wait: 3500}); o.queries = S.hitsSince(t0).map((h) => h.query); await S.snap(`${mode}-dialog`); o.windows = await S.windows();
            o.dialog = await S.dismiss(); o.second = await S.dismiss(); o.after = (await S.read(d)); await S.snap(`${mode}-after-ok`);
            S.ror.mode = 'stub';
            const remove = S.aff(d).getByRole('button', {name: `Remove ${text}`}); o.pickLeft = await remove.count(); if (o.pickLeft) { await remove.click(); await sleep(500); }
            o.afterRemove = (await S.read(d)).search;
            t0 = Date.now(); await S.box(d).fill(''); await S.type(d, 'Northfield', {wait: 2500}); o.retry = {queries: S.hitsSince(t0).map((h) => h.query), options: (await S.read(d)).options};
            await sleep(5000); t0 = Date.now(); await S.box(d).fill(''); await S.type(d, 'Northfield U', {wait: 2500}); o.waited = {queries: S.hitsSince(t0).map((h) => h.query), options: (await S.read(d)).options};
            if (o.waited.options.length) { await S.options(d).first().click(); await sleep(400); if (await S.addButton(d).count()) { await S.addButton(d).click(); await sleep(900); } o.typedStillWorks = (await S.read(d)).entries.map((x) => x.text); o.typedDialog = await S.dismiss(); }
            await S.closeForm(d); d = await S.edit(); t0 = Date.now(); await S.type(d, 'Northfield', {wait: 2500}); o.reopened = {queries: S.hitsSince(t0).map((h) => h.query), options: (await S.read(d)).options}; await S.closeForm(d);
            return o;
        });
        await step('picked-text-added-after-the-dialog', async () => { // the text left picked, straight to "Add" and "Save"
            const d = await S.edit(); S.ror.mode = 503; await S.type(d, 'Kept College', {wait: 3500}); await S.dismiss(); S.ror.mode = 'stub'; const o = {search: (await S.read(d)).search}; await S.addButton(d).click(); await sleep(500); o.entries = (await S.read(d)).entries; o.save = await S.save(d); await S.list(sub); const e = await S.edit(); o.reloaded = (await S.read(e)).entries.map((x) => x.text); await S.closeForm(e); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== registry
    parts.registry = async () => {
        const C = await K.context('g', TWO); const sub = await K.sub(C, 'p', K.published), sub2 = await K.sub(C, 'q', K.published);
        const NF = org([['en', 'Northfield University', 'ror_display', 'label'], ['fr', 'Université de Northfield', 'label']]);
        const LK = org([['en', 'Westmoor College', 'ror_display', 'label'], ['fr', 'Collège Westmoor', 'label']]);
        await K.seedRor(NF); S = await K.open(); S.ror.orgs = [NF, LK]; await S.as(C.mg, C.path);
        await step('held', async () => {
            await S.list(sub); let d = await S.edit(); const o = {}; await S.type(d, 'Northfield University'); o.options = (await S.read(d)).options; await S.pickOrg(d, NF); o.picked = (await S.read(d)).search; await S.snap('held-picked'); await S.aff(d).getByRole('button', {name: /^Remove Northfield/}).click(); await S.box(d).fill('');
            o.add = await S.addOrg(d, NF, {label: 'held-added'}); o.entries = (await S.read(d)).entries; o.menu = await S.menu(d, 'Northfield University'); o.save = await S.save(d); await S.list(sub); d = await S.edit(); o.reloaded = (await S.read(d)).entries; o.unchanged = await S.save(d); o.stored = K.stored(sub.pub); return o;
        });
        const lacking = async (key, s, open) => {
            const o = {copyBefore: K.copyHas(LK.id)}; const d = await open(); o.add = await S.addOrg(d, LK, {label: `${key}-lacking-dialog`}); o.entries = (await S.read(d)).entries; await S.snap(`${key}-lacking-added`); o.save = await S.save(d, `${key}-lacking-saved`); o.stored = K.stored(s.pub); await S.list(s); return o;
        };
        await step('lacking', async () => {
            await S.list(sub); const o = await lacking('edit', sub, () => S.edit()); let d = await S.edit(); o.reloaded = (await S.read(d)).entries; await S.snap('lacking-reloaded'); const i = o.reloaded.findIndex((e) => e.links.some((l) => l.includes(LK.id))); o.menu = await S.menu(d, i);
            await d.locator('input[name^="familyName"]:visible').first().fill('Author II'); o.laterSave = await S.save(d); o.reader = await S.readerPage(sub, 'lacking-reader'); o.readerFr = await S.readerPage(sub, 'lacking-reader-fr', 'fr_CA'); return o;
        });
        await step('lacking-added-contributor', async () => { await S.list(sub2); const o = await lacking('add', sub2, () => S.add('Nora', 'Nameless')); const d = await S.edit('Nora Nameless'); o.reloaded = (await S.read(d)).entries; await S.snap('added-reloaded'); await S.closeForm(d); o.reader = await S.readerPage(sub2, 'added-reader'); o.readerFr = await S.readerPage(sub2, 'added-reader-fr', 'fr_CA'); return o; });
        await step('added-contributor-then-edited', async () => { await S.list(sub2); let d = await S.edit('Nora Nameless'); const o = {unchangedSave: await S.save(d)}; o.stored = K.stored(sub2.pub); await S.list(sub2); d = await S.edit('Nora Nameless'); o.reloaded = (await S.read(d)).entries; await S.snap('added-then-edited'); await S.closeForm(d); o.reader = await S.readerPage(sub2, 'added-then-edited-reader'); return o; });
        await step('remove-nameless', async () => { await S.list(sub2); const d = await S.edit('Nora Nameless'); await S.menu(d, 0, 'Remove institution'); const o = await S.confirmText(); await S.snap('remove-nameless'); await S.page.locator('[role="dialog"]:visible').filter({hasText: 'will be deleted'}).last().getByRole('button', {name: 'No', exact: true}).click(); await sleep(500); await S.closeForm(d); return o; });
        await step('way-round', async () => { await S.list(sub2); const d = await S.edit('Nora Nameless'); await S.menu(d, 0, 'Remove institution'); await S.page.locator('[role="dialog"]:visible').filter({hasText: 'will be deleted'}).last().getByRole('button', {name: 'Yes', exact: true}).click(); await sleep(500); await S.addTyped(d, 'Westmoor College'); const o = {save: await S.save(d)}; o.reader = await S.readerPage(sub2, 'way-round-reader'); return o; });
        await step('copy-gains-it', async () => { await K.seedRor(LK); const o = {copy: K.copyHas(LK.id)}; o.reader = await S.readerPage(sub, 'gained-reader'); o.readerFr = await S.readerPage(sub, 'gained-reader-fr', 'fr_CA'); await S.list(sub); const d = await S.edit('Ada'); o.entries = (await S.read(d)).entries; await S.snap('gained-edit'); await S.closeForm(d); return o; });
        fact('GET rors sent by any screen', S.rorReads);
        await S.close(); S = null;
    };

    // ================================================================== order
    parts.order = async () => {
        const C = await K.context('q', TWO); const sub = await K.sub(C, 'p', K.published); const NF = org([['en', 'Beta University', 'ror_display', 'label']]); await K.seedRor(NF);
        S = await K.open(); S.ror.orgs = [NF]; await S.as(C.mg, C.path); const names = async (d) => (await S.read(d)).entries.map((e) => e.cells[0]);
        await step('added', async () => { await S.list(sub); const d = await S.edit(); await S.addTyped(d, 'Alpha College'); await S.addOrg(d, NF); await S.addTyped(d, 'Gamma Institute'); await S.addTyped(d, 'Delta Academy'); const o = {form: await names(d), save: await S.save(d)}; o.reader = (await S.readerPage(sub)).affiliations; return o; });
        await step('unchanged-saves', async () => { // nothing changed, "Save" pressed, reopened, sixteen times
            const seen = []; let last = '';
            for (let i = 0; i <= 16; i++) { await S.list(sub); const d = await S.edit(); const form = (await names(d)).join(' | '); const e = {savesBefore: i, form}; if (form !== last && i) { await S.snap(`order-after-${i}`); } const r = i < 16 ? await S.save(d) : (await S.closeForm(d), null); if (r) e.save = r.sent.map((x) => x.status).join(); if (form !== last) { await S.readerPage(sub, `order-reader-after-${i}`).then((x) => { e.reader = x.affiliations.map((a) => a.text); }); last = form; } seen.push(e); }
            return seen;
        });
        await S.close(); S = null;
    };

    // ================================================================== nolang
    parts.nolang = async () => {
        const {JournalLanguagesTab} = require('../../../../../../../shared/playwright/pages/LanguagesPages.js');
        const C = await K.context('n', EN); const NF = org([['it', 'Università di Campo Nord', 'ror_display', 'label'], ['en', 'Northfield University', 'label']]); const NL = org([[null, 'Eastlake Institute', 'ror_display', 'label']]);
        await K.seedRor(NF, NL); S = await K.open(); S.ror.orgs = [NF, NL]; await S.as(C.mg, C.path);
        await step('languages', async () => { // "Add/Remove Languages", then "Metadata" and "Submissions" ticked
            const tab = new JournalLanguagesTab(S.page, C.path); await tab.goto(); const win = await tab.openAddRemove(); for (const c of ['ckb', 'kab', 'prs']) await win.box(c).check(); await win.save(); await tab.goto(); const o = {};
            for (const c of ['ckb', 'kab', 'prs']) { for (const col of ['submissionMetadataLocale', 'submissionLocale']) if (!(await tab.submission.cell(c, col).isChecked())) { const {response, alerts} = await tab.pressSubmission(c, col); o[`${c} ${col}`] = {status: response && response.status(), alerts}; } o[c] = await tab.submission.cellTexts(c); }
            await S.snap('languages'); return o;
        });
        for (const loc of ['en', 'ckb', 'kab', 'prs']) await step(`submission-${loc}`, async () => {
            const sub = await K.sub(C, loc, {...K.published, ...(loc === 'en' ? {} : {locale: loc, title: {[loc]: `K3 ${loc} ${C.t}`, en: `K3 ${loc} ${C.t}`}, abstract: {[loc]: 'Abstract.', en: 'Abstract.'}})});
            await S.list(sub); let d = await S.edit(); const o = {search: (await S.read(d)).search.label, add: await S.addOrg(d, NF, {search: 'Northfield'}), addNoCode: await S.addOrg(d, NL)}; o.added = (await S.read(d)).entries; o.save = await S.save(d, `${loc}-saved`);
            if (o.save.staysOpen) await S.closeForm(d);
            await S.list(sub); d = await S.edit(); o.reloaded = (await S.read(d)).entries; await S.snap(`${loc}-reloaded`); o.unchanged = await S.save(d); o.stored = K.stored(sub.pub); if (o.unchanged.staysOpen) await S.closeForm(d);
            await S.list(sub); d = await S.edit(); await S.addTyped(d, 'Typed College'); await S.menu(d, 'Typed College', 'Edit institution name'); o.typed = (await S.read(d)).entries.pop(); o.ax = await S.ax(S.nameBoxes(d)); await S.closeForm(d);
            o.reader = await S.readerPage(sub, `${loc}-reader`); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== untick
    parts.untick = async () => {
        const {JournalLanguagesTab} = require('../../../../../../../shared/playwright/pages/LanguagesPages.js');
        const C = await K.context('u', TWO); const NF = org([['en', 'Northfield University', 'ror_display', 'label'], ['fr', 'Université de Northfield', 'label']]); await K.seedRor(NF);
        const sub = {plain: await K.sub(C, 'p'), out: await K.sub(C, 'o'), title: await K.sub(C, 't', {title: {en: `K3 t ${C.t}`, fr_CA: `K3 t fr ${C.t}`}, abstract: {en: 'Abstract.', fr_CA: 'Résumé.'}}), person: await K.sub(C, 'n'), english: await K.sub(C, 'e'), registry: await K.sub(C, 'r'), draft: await K.sub(C, 'd', {submitted: false})};
        S = await K.open(); S.ror.orgs = [NF]; await S.as(C.mg, C.path);
        const named = async (french = true) => { const d = await S.edit(); await S.addTyped(d, 'Probe Institute'); await S.menu(d, 'Probe Institute', 'Edit institution name'); if (french) { await S.nameBoxes(d).nth(1).fill('Institut Sonde'); await sleep(300); } return d; };
        await step('named', async () => {
            const o = {};
            for (const k of ['plain', 'out', 'title', 'person']) { await S.list(sub[k]); const d = await named(); o[k] = await S.save(d); }
            await S.list(sub.english); o.english = await S.save(await named(false));
            await S.list(sub.registry); { const d = await S.edit(); await S.addOrg(d, NF); o.registry = await S.save(d); }
            await S.list(sub.person); { const d = await S.edit(); await d.getByRole('button', {name: /^French/}).first().click(); await d.locator('input[name="givenName-fr_CA"]').fill('Adèle'); o.personFrench = await S.save(d); }
            o.stored = Object.fromEntries(Object.entries(sub).map(([k, s]) => [k, K.stored(s.pub)])); return o;
        });
        await step('named-draft', async () => { await S.as(C.au, C.path); await S.wizard(sub.draft); const o = await S.save(await named()); await S.as(C.mg, C.path); return o; });
        const tab = new JournalLanguagesTab(S.page, C.path, {locale: 'en'});
        const row = async () => { const r = {}; for (const c of ['submissionLocale', 'submissionMetadataLocale']) r[c] = await tab.submission.cell('fr_CA', c).isChecked(); return r; };
        const press = async (col) => { const {response, alerts} = await tab.pressSubmission('fr_CA', col); await S.settle(800); return {status: response && response.status(), alerts, row: await row(), notices: (await S.snap(`languages-${col}`)).notices}; };
        await step('submissions-alone-unticked', async () => { await tab.goto(); const o = {before: await row(), submissions: await press('submissionLocale')}; await S.list(sub.plain); const d = await S.edit(); await S.menu(d, 'Probe Institute', 'Edit institution name'); o.entries = (await S.read(d)).entries; o.save = await S.save(d); return o; });
        await step('metadata-unticked', async () => { await tab.goto(); const o = {before: await row(), metadata: await press('submissionMetadataLocale')}; await tab.goto(); o.reloaded = await row(); return o; });
        const refused = async (key, open) => { await open(); let d = await S.edit(); const o = {entry: (await S.read(d)).entries}; await S.menu(d, 'Probe Institute', 'Edit institution name'); o.boxes = (await S.read(d)).entries[0]; await S.closeForm(d); await open(); d = await S.edit(); o.save = await S.save(d, `${key}-refused`); o.languageButtons = await d.locator('.pkpFormLocales button, .pkpFormLocales__locale').allInnerTexts().catch(() => []); if (o.save.staysOpen) o.close = await S.closeForm(d); return o; };
        for (const k of ['plain', 'title', 'person', 'english']) await step(`edit-${k}`, async () => { const o = await refused(k, () => S.list(sub[k])); o.stored = K.stored(sub[k].pub); return o; });
        await step('edit-registry', async () => { await S.list(sub.registry); const d = await S.edit(); const o = {entries: (await S.read(d)).entries, save: await S.save(d)}; return o; });
        await step('plain-name-changed', async () => { await S.list(sub.plain); const d = await S.edit(); await d.locator('input[name^="familyName"]:visible').first().fill('Changed'); const o = {save: await S.save(d)}; await S.closeForm(d); await S.list(sub.plain); o.rows = await S.rows(); return o; });
        await step('wizard-draft', async () => { await S.as(C.au, C.path); const o = await refused('draft', () => S.wizard(sub.draft)); await S.as(C.mg, C.path); return o; });
        await step('way-round-remove-and-add', async () => { await S.list(sub.out); const d = await S.edit(); await S.menu(d, 'Probe Institute', 'Remove institution'); await S.page.locator('[role="dialog"]:visible').filter({hasText: 'will be deleted'}).last().getByRole('button', {name: 'Yes', exact: true}).click(); await sleep(500); await S.addTyped(d, 'Probe Institute'); const o = {save: await S.save(d, 'removed-and-added')}; o.stored = K.stored(sub.out.pub); return o; });
        await step('way-round-ticked-again', async () => { await tab.goto(); const o = {metadata: await press('submissionMetadataLocale')}; await S.list(sub.plain); const d = await S.edit(); await S.menu(d, 'Probe Institute', 'Edit institution name'); o.entries = (await S.read(d)).entries; o.save = await S.save(d); o.stored = K.stored(sub.plain.pub); return o; });
        await step('both-ticked-metadata-pressed', async () => { await tab.goto(); const o = {before: await row()}; if (!o.before.submissionLocale) o.submissions = await press('submissionLocale'); o.metadata = await press('submissionMetadataLocale'); await tab.goto(); o.reloaded = await row(); return o; });
        await S.close(); S = null;
    };

    // ================================================================== kept
    parts.kept = async () => {
        const {JournalLanguagesTab} = require('../../../../../../../shared/playwright/pages/LanguagesPages.js');
        const C = await K.context('k', TWO); const subs = {plain: await K.sub(C, 'p'), title: await K.sub(C, 't', {title: {en: `K3 t ${C.t}`, fr_CA: `K3 t fr ${C.t}`}, abstract: {en: 'Abstract.', fr_CA: 'Résumé.'}}), french: await K.sub(C, 'f', {locale: 'fr_CA', title: {fr_CA: `K3 f ${C.t}`}, abstract: {fr_CA: 'Résumé.'}})};
        S = await K.open(); await S.as(C.mg, C.path); const tab = new JournalLanguagesTab(S.page, C.path, {locale: 'en'});
        await step('metadata-unticked', async () => { await tab.goto(); const {response} = await tab.pressSubmission('fr_CA', 'submissionMetadataLocale'); await S.settle(800); return {status: response && response.status(), notices: (await S.snap('languages')).notices}; });
        for (const [k, sub] of Object.entries(subs)) await step(k, async () => { await S.list(sub); const d = await S.edit(); const o = {search: (await S.read(d)).search.label}; await S.addTyped(d, 'Fresh Institute'); o.fresh = (await S.read(d)).entries[0].text; await S.menu(d, 'Fresh Institute', 'Edit institution name'); o.boxes = (await S.read(d)).entries[0].boxes.map((b) => b.label); await S.snap(`${k}-boxes`); o.save = await S.save(d); return o; });
        await S.close(); S = null;
    };

    // ================================================================== lang
    parts.lang = async () => {
        const C = await K.context('c', TWO); const NF = org([['en', 'Northfield University', 'ror_display', 'label'], ['fr', 'Université de Northfield', 'label']]); await K.seedRor(NF); const sub = await K.sub(C, 's');
        S = await K.open(); S.ror.orgs = [NF]; const {page} = S; await S.as(C.mg, C.path);
        await step('before', async () => {
            await S.list(sub); const d = await S.edit(); const o = {}; await S.addTyped(d, 'English Institute'); await S.addOrg(d, NF); await S.addTyped(d, 'Both Institute'); await S.menu(d, 'Both Institute', 'Edit institution name'); await S.nameBoxes(d).nth(1).fill('Institut Double'); await sleep(300);
            const pref = d.locator('input[name^="preferredPublicName"]:visible').first(); if (await pref.count()) await pref.fill('Ada P. Author'); o.save = await S.save(d); o.stored = K.stored(sub.pub); return o;
        });
        await step('change', async () => {
            await page.goto('about:blank'); await page.goto(S.url(C.path, `/dashboard/editorial?workflowSubmissionId=${sub.id}&workflowMenuKey=publication_titleAbstract`)); await S.settle(1200); const o = {};
            await page.getByRole('button', {name: 'Change', exact: true}).last().click(); await S.settle(1800); const d = page.getByRole('dialog', {name: /Change Submission Language/i}); await d.waitFor({timeout: T}); o.window = flat(await d.innerText(), 700);
            await d.getByRole('radio', {name: /French|Fran/}).check(); await sleep(1500); await S.snap('change-window');
            for (let i = 0; i < 3; i++) for (const f of await d.locator('iframe').all()) { const body = f.contentFrame().locator('body'); if (await f.isVisible() && !flat(await body.innerText())) { await sleep(900); await body.click(); await page.keyboard.type('Texte'); await sleep(300); } }
            const input = d.locator('input[type="text"]:visible'); for (let i = 0; i < await input.count(); i++) if (!(await input.nth(i).inputValue())) await input.nth(i).fill('Texte');
            const t0 = Date.now(); await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await S.settle(3000); const s = await S.snap('changed'); o.sent = S.since(t0); o.notices = s.notices; o.windowStays = await d.count(); o.locale = sql(app, `select locale from submissions where submission_id = ${sub.id}`); return o;
        });
        await step('after', async () => {
            await S.list(sub); const o = {rows: await S.rows(), stored: K.stored(sub.pub)}; const d = await S.edit('Ada'); o.search = (await S.read(d)).search.label; o.entries = (await S.read(d)).entries; await S.snap('after-edit'); o.names = await d.locator('input[name^="givenName"], input[name^="familyName"], input[name^="preferredPublicName"]').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`));
            await S.menu(d, 'English Institute', 'Edit institution name'); o.boxes = (await S.read(d)).entries[0]; o.unchangedSave = await S.save(d, 'after-saved'); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== roles
    parts.roles = async () => {
        const users = ['mg', 'se', ...(K.isOPS ? [] : ['as']), 'au', 'rd']; const C = await K.context('o', {...TWO, users});
        const NF = org([['en', 'Northfield University', 'ror_display', 'label']]); await K.seedRor(NF);
        const participants = [{username: C.se, role: 'sectionEditor', canChangeMetadata: true}, ...(K.isOPS ? [] : [{username: C.as, role: 'copyeditor', canChangeMetadata: true}]), {username: C.au, role: 'author', canChangeMetadata: true}];
        const sub = await K.sub(C, 's', {participants, ...(K.isOPS ? {} : {decisions: ['skipExternalReview']})});
        S = await K.open(); S.ror.orgs = [NF];
        for (const [k, user] of [['se', C.se], ...(K.isOPS ? [] : [['as', C.as]]), ['admin', 'admin'], ['au', C.au]]) await step(k, async () => {
            await S.as(user, C.path); await S.list(sub, {mine: k === 'au'}); const o = {rows: await S.rows()};
            if (!(await S.panel().getByRole('button', {name: 'Edit', exact: true}).count())) { await S.snap(`${k}-read-only`); return {...o, edit: 'no "Edit"'}; }
            const d = await S.edit(); await S.addTyped(d, `Typed by ${k}`); o.menu = await S.menu(d, `Typed by ${k}`); if (!(await S.read(d)).entries.some((e) => /Northfield/.test(e.text))) o.add = await S.addOrg(d, NF); o.save = await S.save(d); await S.list(sub, {mine: k === 'au'}); const e = await S.edit(); o.entries = (await S.read(e)).entries.map((x) => ({text: x.text, buttons: x.buttons})); await S.snap(`${k}-edit`);
            await S.menu(e, 'Northfield', 'Remove institution'); await S.page.locator('[role="dialog"]:visible').filter({hasText: 'will be deleted'}).last().getByRole('button', {name: 'Yes', exact: true}).click(); await sleep(400); o.removed = await S.save(e); return o;
        });
        await step('registry-copy-reads', async () => { // no screen sends these two
            const o = {}; const id = K.copyHas(NF.id) && sql(app, `select ror_id from rors where ror = '${NF.id}'`);
            for (const [k, user] of [['mg', C.mg], ['se', C.se], ...(K.isOPS ? [] : [['as', C.as]]), ['au', C.au], ['rd', C.rd]]) { await S.as(user, C.path); const g = async (p) => { const r = await S.page.request.get(app.url(`/index.php/${C.path}/api/v1/${p}`)); return {status: r.status(), body: flat(await r.text(), 300)}; }; o[k] = {many: await g('rors?searchPhrase=Northfield&count=2'), one: await g(`rors/${id}`)}; }
            return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== keys
    parts.keys = async () => { // the field by the keyboard alone
        const C = await K.context('y', TWO); const sub = await K.sub(C, 's'); S = await K.open(); const {page} = S; await S.as(C.mg, C.path);
        const where = () => page.evaluate(() => { const e = document.activeElement, f = (x) => (x || '').replace(/\s+/g, ' ').trim().slice(0, 80); return {tag: e.tagName, text: e === document.body ? 'the page itself' : f(e.getAttribute('aria-label') || e.innerText || e.name), inDialog: !!e.closest('[role="dialog"]'), inField: !!e.closest('#contributor-affiliations')}; });
        await step('enter-then-tab', async () => {
            await S.list(sub); const d = await S.edit(); await S.type(d, 'Keyboard College'); await page.keyboard.press('Enter'); await S.settle(700); const o = {afterEnter: await where(), tabs: []}; await S.snap('after-enter');
            for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); await sleep(250); o.tabs.push(await where()); }
            o.formOpen = await S.form().count(); return o;
        });
        await step('leaving-by-tab', async () => { await S.list(sub); const d = await S.edit(); await S.type(d, 'Tabbed College'); await page.keyboard.press('Tab'); await S.settle(700); const o = {afterTab: await where()}; await S.snap('after-tab'); return o; });
        await S.close(); S = null;
    };

    // ================================================================== program
    parts.program = async () => { // Rule 4a, for "Affiliations" alone: an edit no screen sends, with the list left out
        const C = await K.context('m', TWO); const sub = await K.sub(C, 's'); const NF = org([['en', 'Northfield University', 'ror_display', 'label']]); await K.seedRor(NF);
        S = await K.open(); S.ror.orgs = [NF]; await S.as(C.mg, C.path);
        await step('left-out', async () => {
            await S.list(sub); let d = await S.edit(); await S.addTyped(d, 'Probe Institute'); await S.addOrg(d, NF); const o = {save: await S.save(d), before: K.stored(sub.pub)};
            const id = o.before[0].split('|')[0]; const r = await apiAs(S.page, 'PUT', `submissions/${sub.id}/publications/${sub.pub}/contributors/${id}`, {givenName: {en: 'Zoe'}}); o.status = r.status(); o.stored = K.stored(sub.pub);
            await S.list(sub); o.rows = await S.rows(); d = await S.edit('Zoe'); o.entries = (await S.read(d)).entries.map((e) => e.text); await S.snap('left-out'); await S.closeForm(d); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== rolename
    parts.rolename = async () => {
        const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');
        const C = await K.context('w', {...TWO, forms: ['en', 'fr_CA']}); S = await K.open(); const {page} = S; await S.as(C.mg, C.path); const main = async () => flat(await page.locator('main').first().innerText(), 600);
        await step('workflow-settings-tabs', async () => { await page.goto(S.url(C.path, '/management/settings/workflow')); await S.settle(900); await S.snap('workflow-settings'); return {tabs: await page.getByRole('tab').allInnerTexts(), side: await page.locator('.pkpTabs--side button, .pkpTabs__button').allInnerTexts(), contributorRoles: await page.getByText('Contributor Roles').count(), main: await main()}; });
        const tab = new RolesTab(page, C.path, {stages: []});
        for (const [k, open] of [['create', async () => { const w = await tab.openCreate(); await w.chooseLevel('Author'); await w.nameBox('en').click(); await sleep(600); fact('name-focused', await w.form.locator('input[name^="name["]').evaluateAll((e) => e.map((x) => ({name: x.name, placeholder: x.placeholder, drawn: x.getClientRects().length > 0})))); await S.snap('role-name-focused'); await w.nameBox('en').fill('Curator'); await w.abbrevBox('en').fill('CUR'); return w; }]]) await step(`${k}-french-empty`, async () => {
            await tab.goto(); const w = await open(); await S.snap(`role-${k}`); const o = {window: flat(await w.dialog.innerText(), 900)}; await w.pressOk(); await S.settle(1200); const s = await S.snap(`role-${k}-ok`); o.notices = s.notices; o.staysOpen = await w.form.isVisible().catch(() => false); o.errors = o.staysOpen ? await w.form.locator('label.error:visible').allInnerTexts() : [];
            const [table, key] = {ojs: ['journals', 'journal_id'], omp: ['presses', 'press_id'], ops: ['servers', 'server_id']}[app.name];
            o.stored = sql(app, `select g.user_group_id || ' ' || string_agg(s.locale || '=' || s.setting_value, ';' order by s.locale) from user_groups g join ${table} c on c.${key} = g.context_id join user_group_settings s on s.user_group_id = g.user_group_id and s.setting_name = 'name' where c.path = '${C.path}' and g.role_id = 65536 group by g.user_group_id order by g.user_group_id`).split('\n'); return o;
        });
        await S.close(); S = null;
    };

    // ================================================================== connected, limit (servers of the script's own)
    const own = async (config, fn) => { const o = await ownServer(app, {config}); try { S = await K.open(o.app); await fn(o.app); await S.close(); } finally { S = null; o.close(); } };
    parts.connected = async () => {
        const C = await K.context('i', TWO); const sub = await K.sub(C, 'p', K.published);
        await own([['proxy', 'http_proxy', '""'], ['proxy', 'https_proxy', '""']], async (bag) => {
            S.ror.mode = 'pass'; await S.as(C.mg, C.path);
            for (const [k, name, id] of [['padua', 'University of Padua', 'https://ror.org/00240q980'], ['montreal', 'Université de Montréal', 'https://ror.org/0161xgx34'], ['sfu', 'Simon Fraser University', 'https://ror.org/0213rcc28']]) await step(k, async () => {
                await S.list(sub); let d = await S.edit(); const o = {copyBefore: K.copyHas(id, bag)}; o.add = await S.addOrg(d, {id, names: [{value: name}]}, {label: `${k}-added`}); o.entries = (await S.read(d)).entries; o.copyAfter = K.copyHas(id, bag); o.save = await S.save(d); await S.list(sub); d = await S.edit(); o.reloaded = (await S.read(d)).entries; o.unchanged = await S.save(d); o.stored = K.stored(sub.pub, bag);
                const rec = await (await fetch(`https://api.ror.org/v2/organizations/${id.split('/').pop()}`)).json(); o.registryNames = rec.names.map((x) => `${x.lang} ${x.types.join('+')} ${x.value}`); return o;
            });
            await step('reader', async () => ({en: await S.readerPage(sub, 'reader'), fr: await S.readerPage(sub, 'reader-fr', 'fr_CA')}));
        });
    };
    parts.limit = async () => {
        const C = await K.context('j', EN); const sub = await K.sub(C, 's'); const orgs = Array.from({length: 44}, (_, i) => org([['en', `Lacking${String(i).padStart(2, '0')} College`, 'ror_display', 'label']]));
        await own([], async () => {
            S.ror.orgs = orgs; await S.as(C.mg, C.path); await S.list(sub); const d = await S.edit(); const seen = []; const t0 = Date.now(); const {page} = S;
            await step('picks', async () => {
                for (const o of orgs) {
                    await S.box(d).click(); await S.box(d).fill(o.names[0].value); await S.options(d).filter({has: page.locator(`a[href="${o.id}"]`)}).first().click({timeout: 10_000});
                    const a = page.waitForResponse((r) => /\/api\/v1\/rors/.test(r.url()), {timeout: 15_000}); await S.addButton(d).click(); const r = await a; const ok = page.getByRole('button', {name: 'OK', exact: true}).last(); await ok.waitFor({timeout: 8000}); const w = page.locator('[role="dialog"]:visible').filter({has: ok}).last();
                    const e = {n: seen.length + 1, s: Math.round((Date.now() - t0) / 1000), status: r.status()}; if (r.status() !== 404) { e.body = flat(await r.text(), 300); e.dialog = flat(await w.innerText(), 200); if (!seen.some((x) => x.status === e.status)) await S.snap('limit-dialog'); } seen.push(e); await ok.click(); await ok.waitFor({state: 'detached', timeout: 5000}).catch(() => {});
                }
                return seen;
            });
            fact('summary', {statuses: seen.map((x) => `${x.n}:${x.status}@${x.s}s`).join(' '), other: seen.filter((x) => x.status !== 404).slice(0, 3), entries: (await S.read(d)).entries.length});
        });
    };

    for (const p of PARTS) {
        if (!parts[p]) throw new Error(`no part ${p}`);
        K.begin(p); const t0 = Date.now();
        try { await parts[p](); } catch (e) { fact('FAILED part', flat(e.stack || e.message, 900)); if (S) { await S.snap('FAILED-part').catch(() => {}); await S.close().catch(() => {}); S = null; } }
        console.log(`[k3 ${RUN} ${app.name} ${p}] took ${Math.round((Date.now() - t0) / 1000)} s`);
    }
});
