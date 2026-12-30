// U36 "Submission files" on stable-3_5_0: claim check chunk K5, the submission wizard's "Files" panel, the settings that
// change what this feature offers, the REST API, and the pointers to other features.
// Spec: lines/stable-3_5_0/docs/specs/U36-submission-files.md: Actors' "Files" panel row; the "Edit {file name}" panel's
// field; Rules 10b, 10c, 17, 18; "Settings that modify behavior"; "Cross-feature interactions"; register A11, A21, A25,
// A28, A29; notes v13, v14, v16.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U36-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U36-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 [PART=panel,gate] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K5/k5.js
//   then PROBE_RUN=s2 (an independent run: `seed` makes its own scratch contexts; `publicknowledge` is not touched).
//
// PART (comma list, default all but `limit` and `keys`, in this order; each part after `seed` reads outFile('state-<app>.json')):
//   seed     the scratch contexts (T defaults, C changed components, O one component), accounts, drafts, submissions
//   create   a journal, press or server made on "Create Journal": components, guidance, the anonymizing box, languages
//   panel    {OJS OMP} the empty panel, both ways to the file picker, a drop on the list and on the header, a stored row,
//            its component links, "Other", "Edit", "Save" with none chosen, "Remove" and its ways out, each read after a reload
//   roles    who may open a draft's wizard, one account per level: add, choose, change, remove; the address after "Submit"
//   leave    {OJS OMP} another address, another step and "Save for Later" while a file uploads
//   gate     {OJS OMP} a file without a component; the required component missing; "Submit"; the editor's list after it
//   comps    the changed components: the panel's links and radios, the badge, the upload lists, step 2's fields, the gate
//   one      {OJS OMP} a context with one component: a new file's component
//   guide    the guidance beside the panel, default and custom, on a wide and a narrow window
//   api      Rules 10b and 10c: PUT with fileStage, assocType, both, {}, a component, a file; GET …/download as each role and
//            with the Editor's API token; the answer's "url" with the token alone; "History" and the Activity Log
//   kept     A25 to its end: a file cancelled after it was sent, "Review" and "Submit" without a reload, the editor's list
//   keys     how often Enter and Space on "Add File" and "Upload File" open the picker (the harness misses some; not in the default)
//   limit    on servers of the script's own with other PHP limits (upload and request 8M, errors hidden and shown; request 4M):
//            files at, under and over the limit in the panel and in the website settings' "Logo" box. Not part of the default:
//            PART=limit PROBE_RUN=s1 in a call without the lock, after `seed`.
// Other scripts this chunk rests on, same env, same folder of output:
//   ./i09.js (PHASES=stale,status,signedout): cancelled and refused uploads and rows.
//   shared/playwright/checks/U36/K4/k4.js PHASES=seed,settings,guidance,ensure,stage,lang (OMP also meta; OPS seed,settings,guidance)
//   shared/playwright/checks/U36/K5/k5.js PHASES=seed,wizard,stages,decision,review,log (OPS without review)
//   ../K4/k4.js PART=seed,zone: the site's time zone; ../K1/k1.js PART=seed,galley: a galley's menu and windows.
// Facts: facts-<part>-<run>-<app>.json; screens <label>-<run>-<app>.json and .png. No assertions: the reader judges.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, tag, idle, sql, outFile, apiAs, ownServer, serverLog, record, shot, note} = require('../../../probe');
const kit = require('./lib.js');

const ALL = ['seed', 'create', 'panel', 'roles', 'leave', 'gate', 'kept', 'comps', 'one', 'guide', 'api'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const on = (p) => PARTS.includes(p) && !(isOPS && ['panel', 'leave', 'gate', 'one', 'kept', 'keys'].includes(p));
    const K = kit(app); const {flat, fact, step, snap, settle, W} = K;
    const MAIN = isOMP ? 'Book Manuscript' : isOPS ? 'Preprint Text' : 'Article Text';
    // the components C changes: one made main-work, one made dependent, one removed, one made required, one added
    const CM = isOMP ? {main: 'Glossary', dep: 'Index', removed: 'Table', req: 'Appendix', added: 'K5 Extra'} : {main: 'Research Instrument', dep: 'Research Materials', removed: 'Data Set', req: 'Research Results', added: 'K5 Extra'};
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const stateFile = outFile(`state-${app.name}.json`);

    if (on('seed')) {
        const S = {T: null, C: null, O: null, sub: {}};
        const people = (t, list) => list.map(([k, r]) => ({username: `${t}${k}`, roles: [r], givenName: {mgr: 'Mira', ed: 'Edda', pe: 'Petra', se: 'Sid', su: 'Una', ce: 'Cleo', fc: 'Fay', au: 'Ava', a2: 'Axel', rd: 'Rosa'}[k], familyName: 'Walker'}));
        const base = [['mgr', 'manager'], ['se', 'sectionEditor'], ['su', 'sectionEditor'], ['au', 'author'], ['a2', 'author'], ['rd', 'reader']];
        const full = isOPS ? base : [...base, ['ed', 'editor'], ['pe', 'productionEditor'], ['ce', 'copyeditor'], ['fc', 'funding']];
        const mk = async (key, list, extra = {}) => {
            const t = tag(`u36vk5${key.toLowerCase()}`);
            const c = await app.api.createContext({tag: t, context: {name: `U36 K5 ${key} ${t}`, acronym: 'U36K5', contactName: 'K5 Contact', contactEmail: `${t}contact@mail.test`}, users: people(t, list), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...extra});
            S[key] = {path: c.path || t, users: Object.fromEntries(list.map(([k]) => [k, `${t}${k}`])), id: c.contextId};
        };
        await mk('T', full);
        await mk('C', [['mgr', 'manager'], ['au', 'author']], {components: {[CM.main]: {supplementary: false}, [CM.dep]: {dependent: true}, [CM.removed]: false, [CM.req]: {required: true}, [CM.added]: {metadata: 'document'}}});
        if (!isOPS) {
            const names = isOMP ? ['Appendix', 'Bibliography', 'Chapter Manuscript', 'Glossary', 'Index', 'Preface', 'Prospectus', 'Table', 'Figure', 'Photo', 'Illustration', 'Image', 'HTML Stylesheet', 'Other'] : ['Research Instrument', 'Research Materials', 'Research Results', 'Transcripts', 'Data Analysis', 'Data Set', 'Source Texts', 'Multimedia', 'Image', 'HTML Stylesheet', 'Other'];
            await mk('O', [['mgr', 'manager'], ['au', 'author']], {components: Object.fromEntries(names.map((n) => [n, false]))});
        }
        const sub = async (key, k, spec) => {
            const r = await app.api.createSubmission({tag: `${S[key].path}${k}`.slice(0, 32), context: S[key].path, submitter: S[key].users.au, title: `K5 ${k}`, ...spec}).catch((e) => ({error: flat(e.message, 500)}));
            S.sub[k] = r.error ? r : {id: r.submissionId, publicationId: r.publicationId, ctx: key, files: r.files, galleys: r.galleys};
            if (r.error) console.log(`[seed ${k} FAILED]`, r.error);
        };
        const own = [{file: 'article.pdf'}], draft = {submitted: false};
        if (isOPS) {
            await sub('T', 'roles', {...draft, participants: [{username: S.T.users.se, role: 'sectionEditor'}]}); await sub('T', 'guide', draft); await sub('C', 'c1', draft); await sub('C', 'cg', {});
            await sub('T', 'api', {galleys: [{label: 'PDF', file: 'preprint.pdf'}, {label: 'PDF2', file: 'preprint.pdf'}]});
            await sub('T', 'step', {});
        } else {
            for (const k of ['panel', 'leave', 'g1', 'g2', 'guide']) await sub('T', k, draft);
            await sub('T', 'roles', {...draft, participants: [{username: S.T.users.se, role: 'sectionEditor'}]});
            await sub('T', 'api', {files: [{file: 'article.pdf'}, {file: 'notes.md', genre: 'Other'}]});
            await sub('T', 'step', {files: [{file: 'article.html'}]});
            for (const k of ['c1', 'c2']) await sub('C', k, draft);
            await sub('C', 'c3', {files: [{file: 'article.html', genre: MAIN}, {file: 'notes.md', genre: CM.main}]});
            await sub('O', 'o1', draft);
        }
        // the drafts of the part `limit`
        if (!isOPS) for (const k of ['lim1', 'lim2', 'lim3']) await sub('T', k, draft);
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 1)); record('seed', S); console.log(`[${app.name} seed]`, JSON.stringify(S).slice(0, 1500));
    }
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    if (!S) { console.log('no state: run PART=seed first under this PROBE_RUN'); return; }
    const sub = S.sub; const use = (key) => { K.S = S[key]; };
    use('T');

    // ================================================================================================ create
    if (on('create')) await K.part('create', async (page) => {
        const c = `${tag('u36vk5')}n`;
        await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await settle(page, 800);
        await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
        await page.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await settle(page);
        const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
        for (const [k, v] of [['name', `K5 made ${c}`], ['acronym', 'KFM'], ['urlPath', c], ['contactName', 'Cora Create'], ['contactEmail', `${c}@mail.test`]]) await f.locator(`[id^="context-${k}-control"]`).first().fill(v);
        await f.locator('select[id^="context-country-control"]').selectOption('CA');
        await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
        const saved = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000});
        await f.getByRole('button', {name: 'Save', exact: true}).click(); fact('saved', {path: c, status: (await saved).status()}); await page.waitForTimeout(2500); await settle(page);
        await step('settings', async () => { fact('settings', await K.settings(page, c, {forms: true, label: 'create'})); });
    });

    // ================================================================================================ panel
    if (on('panel')) await K.part('panel', async (page) => {
        use('T'); const d = sub.panel; const md = K.payload('notes.md'), pdf = K.payload('article.pdf');
        await K.as(page, 'au'); K.watch(page);
        await step('empty', async () => {
            await W.open(page, d.id); fact('empty', await W.state(page)); fact('empty, the layout', await W.layout(page)); await snap(page, 'panel-01-empty');
        });
        await step('file pickers', async () => {
            const got = {};
            for (const name of ['Add File', 'Upload File']) { const b = W.panel(page).getByRole('button', {name, exact: true}); const [c] = await Promise.all([page.waitForEvent('filechooser', {timeout: 15000}), b.click()]); got[name] = {opens: true, multiple: c.isMultiple(), role: await b.evaluate((e) => e.tagName)}; }
            // Each key press on a freshly opened step: a picker left open by the press before can swallow the next one.
            for (const name of ['Add File', 'Upload File']) for (const key of ['Enter', 'Space']) {
                await W.reload(page); const b = W.panel(page).getByRole('button', {name, exact: true}); await b.focus(); const focused = await b.evaluate((e) => e === document.activeElement);
                const [c] = await Promise.all([page.waitForEvent('filechooser', {timeout: 8000}).catch(() => null), page.keyboard.press(key)]); got[`${name}, ${key}`] = {opens: !!c, focused, focusAfter: await page.evaluate(() => (document.activeElement.innerText || document.activeElement.tagName).trim().slice(0, 40))};
            }
            await W.reload(page); await W.panel(page).getByRole('button', {name: 'Add File', exact: true}).focus(); await page.keyboard.press('Tab'); got.tabAfterAddFile = await page.evaluate(() => (document.activeElement.innerText || document.activeElement.tagName).trim().slice(0, 40));
            got.afterAPickerLeft = (await W.state(page)).rows; fact('file pickers', got);
        });
        await step('stored at once', async () => {
            await W.pick(page, 'Upload File', pdf); await W.stored(page, 'article.pdf'); fact('a stored file', {...await W.state(page), ...K.saw(page)}); await snap(page, 'panel-02-stored');
            await W.reload(page); fact('a stored file, after a reload', await W.state(page));
            fact('the name pressed', await K.download(page, W.row(page, 'article.pdf').locator('a').first())); fact('the page after the download', {url: page.url(), rows: (await W.state(page)).rows.map((r) => r.text)});
        });
        await step('dropped', async () => {
            for (const [where, name] of [['the list', 'dropped-list.md'], ['the header', 'dropped-header.md'], ['the text beside the panel', 'dropped-beside.md']]) {
                const at = where === 'the list' ? W.panel(page).locator('ul, .listPanel__body').first() : where === 'the header' ? W.panel(page).locator('.pkpHeader').first() : page.locator('.panelSection__header').filter({visible: true}).first();
                const out = await W.drop(page, at, name, where === 'the list' ? 'panel-03-dragged-over' : null); await page.waitForTimeout(2500); await settle(page);
                fact(`dropped on ${where}`, {...out, rows: (await W.state(page)).rows.map((r) => r.text), url: page.url().replace(/^.*index.php/, ''), ...K.saw(page)});
            }
        });
        await step('component link', async () => {
            await W.pick(page, 'Add File', md); await W.stored(page, 'notes.md'); fact('a new row', (await W.state(page)).rows.find((r) => /notes/.test(r.text)));
            fact('a component pressed', await W.choose(page, 'notes.md', MAIN)); await snap(page, 'panel-04-component-chosen'); await W.reload(page); fact('a component pressed, after a reload', (await W.state(page)).rows);
        });
        await step('Save with none chosen', async () => {
            const log = serverLog(app), from = log.mark();
            await W.row(page, 'article.pdf').getByRole('button', {name: 'Other', exact: true}).click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page);
            fact('"Other" opens', await W.editState(page)); await snap(page, 'panel-05-other');
            K.saw(page); await W.edit(page).getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(1500); const s = await snap(page, 'panel-06-save-none');
            fact('"Save" with none chosen', {...K.saw(page), notices: s.notices, panel: await W.editState(page), server: log.since(from, {only: `/${S.T.path}/`}).slice(0, 3).map((l) => flat(typeof l === 'string' ? l : JSON.stringify(l), 400))});
            fact('its "Close"', await W.closeEdit(page)); fact('the row after "Close"', (await W.state(page)).rows.find((r) => /article/.test(r.text)));
            await W.reload(page); fact('the row after a reload', (await W.state(page)).rows.find((r) => /article/.test(r.text)));
        });
        await step('Save with one chosen', async () => {
            const other = isOMP ? 'Prospectus' : 'Research Instrument';
            await W.row(page, 'article.pdf').getByRole('button', {name: 'Other', exact: true}).click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page); K.saw(page);
            await W.edit(page).getByRole('radio', {name: other, exact: true}).check(); await W.edit(page).getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(1500); await settle(page);
            fact('"Save" with one chosen', {...K.saw(page), open: await W.edit(page).count(), row: (await W.state(page)).rows.find((r) => /article/.test(r.text)), focus: await page.evaluate(() => (document.activeElement.innerText || document.activeElement.tagName).slice(0, 40))}); await snap(page, 'panel-07-supplementary-badge');
            await W.reload(page); fact('the same after a reload', (await W.state(page)).rows.find((r) => /article/.test(r.text)));
        });
        await step('Edit, left changed', async () => {
            const ways = {};
            for (const way of ['Close', 'Escape', 'beside']) {
                await W.row(page, 'article.pdf').getByRole('button', {name: 'Edit', exact: true}).click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page);
                if (way === 'Close') { fact('"Edit" opens', await W.editState(page)); await snap(page, 'panel-08-edit'); }
                await W.edit(page).getByRole('radio', {name: MAIN, exact: true}).check(); K.asks(); K.saw(page);
                if (way === 'Close') await W.closeEdit(page); else if (way === 'Escape') { await page.keyboard.press('Escape'); await page.waitForTimeout(900); } else { await page.mouse.click(8, 450); await page.waitForTimeout(900); }
                const stays = await W.edit(page).isVisible().catch(() => false); ways[way] = {stays, asked: K.asks(), windows: await K.windows(page), row: (await W.state(page)).rows.find((r) => /article/.test(r.text)), sent: K.saw(page).sent};
                if (stays) await W.closeEdit(page); await settle(page, 700);
            }
            fact('"Edit" with another component picked, left', ways);
            await W.row(page, 'article.pdf').getByRole('button', {name: 'Edit', exact: true}).click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page); await W.edit(page).getByRole('radio', {name: MAIN, exact: true}).check(); K.asks();
            await W.reload(page); fact('"Edit" with another component picked, the page reloaded', {asked: K.asks(), row: (await W.state(page)).rows.find((r) => /article/.test(r.text))});
        });
        await step('Remove', async () => {
            const ask = W.removeAsk(page); const press = async () => { await W.row(page, 'notes.md').getByRole('button', {name: 'Remove', exact: true}).click(); await ask.waitFor({timeout: 15000}); await page.waitForTimeout(400); };
            await press(); fact('"Remove" asks', await K.windows(page)); await snap(page, 'panel-09-remove'); const names = async () => (await W.state(page)).rows.map((r) => r.text);
            const o = {}; await ask.getByRole('button', {name: 'No', exact: true}).click(); await page.waitForTimeout(800); o.No = {open: await ask.count(), rows: await names()};
            await press(); await page.keyboard.press('Escape'); await page.waitForTimeout(800); o.Escape = {open: await ask.count(), rows: await names()};
            await press(); K.saw(page); await ask.getByRole('button', {name: 'Yes', exact: true}).click(); await page.waitForTimeout(1500); await settle(page); o.Yes = {open: await ask.count(), rows: await names(), ...K.saw(page), focus: await page.evaluate(() => (document.activeElement.innerText || document.activeElement.tagName).slice(0, 40))};
            fact('"Remove", its answers', o); await W.reload(page); fact('after "Yes" and a reload', await names());
        });
        await step('two at once', async () => { await W.pick(page, 'Add File', [K.payload('one.pdf'), K.payload('two.pdf')]).catch((e) => fact('two files picked', flat(e.message, 200))); await page.waitForTimeout(3000); await settle(page); fact('two files picked, the rows', {rows: (await W.state(page)).rows.map((r) => r.text), ...K.saw(page)}); });
        await step('a name twice', async () => { await W.pick(page, 'Add File', K.payload('one.pdf')); await page.waitForTimeout(3000); await settle(page); fact('the same name again', (await W.state(page)).rows.map((r) => r.text)); });
        await step('other kinds', async () => {
            const o = {};
            for (const [name, buffer] of [['empty.pdf', Buffer.alloc(0)], ['no-extension', Buffer.from('plain text')], ['a space & sign.pdf', pdf.buffer]]) { K.saw(page); await W.pick(page, 'Add File', {name, mimeType: 'application/octet-stream', buffer}); await page.waitForTimeout(2500); await settle(page); o[name] = {row: (await W.state(page)).rows.find((r) => r.text.includes(name.slice(0, 7))) || null, ...K.saw(page)}; }
            fact('an empty file, one with no extension, one with a space', o); await snap(page, 'panel-10-other-kinds'); await W.reload(page); fact('the same after a reload', (await W.state(page)).rows.map((r) => r.text));
        });
    });

    // ================================================================================================ roles
    if (on('roles')) {
        for (const who of ['au', 'mgr', 'admin', ...(isOPS ? [] : ['ed', 'pe']), 'se', 'su', 'a2', ...(isOPS ? [] : ['ce', 'fc']), 'rd']) await K.part(`roles-${who}`, async (page) => {
            use('T'); await K.as(page, who); K.watch(page);
            await step('open', async () => {
                await page.goto(W.url(sub.roles.id)); await settle(page, 900); const at = await W.reached(page); await snap(page, `roles-${who}`);
                if (!at.wizard) { fact('the draft\'s address', at); return; }
                await W.toFiles(page); fact('the "Upload Files" step', isOPS ? {...at, text: flat(await page.locator('.submissionWizard').innerText(), 700), panels: await W.panel(page).count()} : await W.state(page));
                if (isOPS) { await snap(page, `roles-${who}-files`); return; }
                const name = `by-${who}.pdf`; const p = {...K.payload('article.pdf'), name}; K.saw(page);
                await W.pick(page, 'Add File', p); await W.stored(page, name); const o = {added: (await W.state(page)).rows.map((r) => r.text)};
                o.chosen = await W.choose(page, name, MAIN);
                await W.row(page, name).getByRole('button', {name: 'Edit', exact: true}).click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page); await W.edit(page).getByRole('radio', {name: 'Other', exact: true}).check(); await W.edit(page).getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(1500); await settle(page);
                o.changed = (await W.state(page)).rows.map((r) => `${r.text}`);
                await W.row(page, name).getByRole('button', {name: 'Remove', exact: true}).click(); await W.removeAsk(page).getByRole('button', {name: 'Yes', exact: true}).click(); await page.waitForTimeout(1500); await settle(page); o.removed = (await W.state(page)).rows.map((r) => r.text);
                fact('add, choose, change, remove', {...o, ...K.saw(page)});
            });
        });
        await K.part('roles-submitted', async (page) => {
            use('T'); for (const who of ['au', 'mgr']) await step(who, async () => { await K.as(page, who); await page.goto(W.url(sub.api.id)); await settle(page, 900); fact(`${who}, the wizard's address once submitted`, await W.reached(page)); await snap(page, `roles-submitted-${who}`); });
        });
    }

    // ================================================================================================ leave
    if (on('leave')) await K.part('leave', async (page) => {
        use('T'); await K.as(page, 'au'); K.watch(page); const file = {...K.payload('article.pdf'), buffer: Buffer.concat([K.payload('article.pdf').buffer, Buffer.alloc(60000, 0x20)])};
        const start = async (name) => { await W.open(page, sub.leave.id); K.saw(page); K.asks(); const s = await K.throttle(page, {up: 2000}); await W.pick(page, 'Add File', {...file, name}); await W.row(page, name).waitFor({timeout: 20000}); await page.waitForTimeout(1200); return s; };
        await step('another address', async () => {
            const s = await start('mid-address.pdf'); fact('while it uploads', (await W.state(page)).rows); await shot(page, 'leave-01-uploading');
            await page.goto(app.url(`/index.php/${S.T.path}/dashboard/mySubmissions`)).catch((e) => fact('goto', flat(e.message, 200))); fact('another address', {asked: K.asks(), url: page.url().replace(/^.*index.php/, ''), ...K.saw(page)}); await K.throttle(page, {}, s); await settle(page); await page.waitForTimeout(1500);
            await W.open(page, sub.leave.id); fact('the draft opened again', (await W.state(page)).rows);
        });
        await step('another step', async () => {
            const s = await start('mid-step.pdf'); await W.next(page); fact('"Continue" while it uploads', {step: await W.current(page), asked: K.asks(), windows: await K.windows(page), ...K.saw(page)}); await shot(page, 'leave-02-continue-mid-upload');
            await W.toFiles(page); fact('back on the step, still uploading', (await W.state(page)).rows); await K.throttle(page, {}, s); await page.waitForTimeout(4000); await settle(page); fact('back on the step, the upload let go', (await W.state(page)).rows); await W.reload(page); fact('after a reload', (await W.state(page)).rows.map((r) => r.text));
        });
        await step('Save for Later', async () => {
            const s = await start('mid-save.pdf'); await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Save for Later', exact: true}).click(); await page.waitForTimeout(3000); fact('"Save for Later" while it uploads', {asked: K.asks(), windows: await K.windows(page), url: page.url().replace(/^.*index.php/, ''), ...K.saw(page)}); await K.throttle(page, {}, s); await page.waitForTimeout(2500);
            await snap(page, 'leave-03-save-for-later'); await W.open(page, sub.leave.id); fact('the draft opened after it', (await W.state(page)).rows.map((r) => r.text));
        });
        await step('Edit window, another address', async () => { /* a radio picked and the browser sent elsewhere */
            await W.open(page, sub.leave.id); if (!(await W.state(page)).rows.length) { await W.pick(page, 'Add File', K.payload('notes.md')); await W.stored(page, 'notes.md'); }
            await W.panel(page).getByRole('button', {name: 'Edit', exact: true}).first().click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page); await W.edit(page).getByRole('radio').first().check(); K.asks();
            await page.goto(app.url(`/index.php/${S.T.path}/dashboard/mySubmissions`)); fact('"Edit" changed, another address', {asked: K.asks()});
        });
    });

    // ================================================================================================ gate
    if (on('gate')) await K.part('gate', async (page) => {
        use('T'); await K.as(page, 'au'); K.watch(page); const supp = isOMP ? 'Prospectus' : 'Research Instrument';
        await step('no main work', async () => {
            await W.open(page, sub.g2.id); await W.toReview(page); fact('"Review" with no file', await W.review(page)); await snap(page, 'gate-01-no-file');
            await W.open(page, sub.g2.id); await W.pick(page, 'Add File', K.payload('notes.md')); await W.stored(page, 'notes.md'); await W.toReview(page); fact('"Review" with a file without a component alone', await W.review(page)); await snap(page, 'gate-02-unset-alone');
            await W.back(page); fact('back on "Upload Files"', (await W.state(page)).rows);
            await W.setBy(page, 'notes.md', supp); await W.toReview(page); fact(`"Review" with "${supp}" alone`, await W.review(page)); await snap(page, 'gate-03-supplementary-alone');
        });
        await step('main work and an unset file', async () => {
            await W.open(page, sub.g1.id); await W.pick(page, 'Add File', K.payload('article.pdf')); await W.stored(page, 'article.pdf'); await W.choose(page, 'article.pdf', MAIN); await W.pick(page, 'Add File', K.payload('notes.md')); await W.stored(page, 'notes.md');
            await W.toReview(page); fact('"Review" with both', await W.review(page)); await snap(page, 'gate-04-both'); fact('"Submit"', await W.submit(page)); await snap(page, 'gate-05-submitted');
            await K.as(page, 'mgr'); const r = await K.open(page, K.ed(sub.g1.id, 'workflow_1'), {label: 'gate-06-editor-list'}); fact('the editor\'s "Submission Files"', r.lists['Submission Files']);
            await K.as(page, 'au'); fact('the author\'s "Submission Files"', (await K.open(page, K.mine(sub.g1.id, 'workflow_1'))).lists['Submission Files']);
        });
    });

    // ================================================================================================ comps
    if (on('comps')) await K.part('comps', async (page) => {
        use('C'); await K.as(page, 'mgr', S.C.path); K.watch(page);
        await step('the tab', async () => { fact('the "Components" tab', (await K.settings(page, S.C.path, {only: 'components', label: 'comps'})).components); });
        if (!isOPS) {
            await step('the author\'s panel', async () => {
                await K.as(page, 'au', S.C.path); await W.open(page, sub.c1.id); await W.pick(page, 'Add File', K.payload('notes.md')); await W.stored(page, 'notes.md'); fact('a new row', (await W.state(page)).rows);
                await W.row(page, 'notes.md').getByRole('button', {name: 'Other', exact: true}).click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page); fact('"Other"', await W.editState(page)); await snap(page, 'comps-01-other'); await W.closeEdit(page);
                fact(`"${CM.main}" pressed`, await W.choose(page, 'notes.md', CM.main)); await W.pick(page, 'Add File', K.payload('article.pdf')); await W.stored(page, 'article.pdf'); await W.setBy(page, 'article.pdf', 'Other'); fact('the badges', (await W.state(page)).rows); await snap(page, 'comps-02-badges');
            });
            await step('the gate', async () => {
                await W.open(page, sub.c2.id); await W.toReview(page); fact('"Review", two required components missing', await W.review(page));
                await W.open(page, sub.c2.id); await W.pick(page, 'Add File', K.payload('article.pdf')); await W.stored(page, 'article.pdf'); await W.choose(page, 'article.pdf', MAIN); await W.toReview(page); fact(`"Review", "${CM.req}" missing`, await W.review(page)); await snap(page, 'comps-03-required');
            });
            await step('the editor\'s list and wizards', async () => {
                await K.as(page, 'mgr', S.C.path); await K.open(page, K.ed(sub.c3.id, 'workflow_1', S.C.path), {label: 'comps-04-list'}); fact('badges in "Submission Files"', await K.badges(page));
                const w = await K.upload(page, 'Submission Files', 'x.pdf', {stopAt: 0, label: 'comps-05-upload'}); fact('the upload wizard offers', w.components); await K.quit(page);
                await K.open(page, K.ed(sub.c3.id, 'workflow_1', S.C.path)); fact('the dependent wizard offers', await K.dependent(page, 'article.html', {label: 'comps-06-dependent'})); await K.quit(page);
            });
        } else {
            await step('a galley\'s wizard', async () => { await K.as(page, 'mgr', S.C.path); const w = await K.galleyWizard(page, sub.cg.id, S.C.path, {label: 'comps-05-galley'}); fact('the upload wizard offers', w.components); });
            await step('the author\'s step', async () => { await K.as(page, 'au', S.C.path); await W.open(page, sub.c1.id); await W.toReview(page); fact('"Review" with no galley', await W.review(page)); });
        }
        await step('step 2\'s fields', async () => {
            use('T'); await K.as(page, 'mgr', S.T.path); const o = {};
            if (isOPS) { for (const g of ['Preprint Text', 'Research Instrument', 'Other']) o[g] = (await K.galleyWizard(page, sub.step.id, S.T.path, {component: g, label: `comps-step2-${g}`})).fields; }
            else {
                for (const g of isOMP ? ['Chapter Manuscript', 'Table', 'Photo', 'Illustration', 'Other', 'Bibliography'] : ['Article Text', 'Research Instrument', 'Source Texts', 'Other']) { await K.open(page, K.ed(sub.step.id, 'workflow_1')); await K.upload(page, 'Submission Files', 'x.pdf', {stopAt: 0}); o[g] = await K.toStep2(page, g, `comps-step2-${g}`); await K.quit(page); }
                for (const g of isOMP ? ['Image', 'HTML Stylesheet'] : ['Multimedia', 'Image', 'HTML Stylesheet']) { await K.open(page, K.ed(sub.step.id, 'workflow_1')); o[`the list, ${g}`] = await K.dependent(page, 'article.html'); o[`dependent ${g}`] = await K.toStep2(page, g, `comps-step2-dep-${g}`, g === 'Image' ? 'pic.png' : 'x.pdf'); await K.quit(page); }
            }
            fact('step 2\'s fields by component', o);
        });
    });

    // ================================================================================================ one
    if (on('one')) await K.part('one', async (page) => {
        use('O'); await K.as(page, 'au', S.O.path); K.watch(page);
        await step('a new file', async () => { await W.open(page, sub.o1.id); await W.pick(page, 'Add File', K.payload('article.pdf')); await W.stored(page, 'article.pdf'); fact('a new row', (await W.state(page)).rows); await snap(page, 'one-01-row'); await W.panel(page).getByRole('button', {name: 'Edit', exact: true}).first().click(); await W.edit(page).waitFor({timeout: 15000}); await settle(page); fact('"Edit"', await W.editState(page)); await W.closeEdit(page); await W.reload(page); fact('after a reload', (await W.state(page)).rows); });
    });

    // ================================================================================================ guide
    if (on('guide')) await K.part('guide', async (page) => {
        use('T'); await K.as(page, 'au'); K.watch(page);
        await step('default', async () => { await W.open(page, sub.guide.id); fact('the step', await W.layout(page)); await snap(page, 'guide-01-default'); await page.setViewportSize({width: 700, height: 900}); await page.waitForTimeout(600); fact('the step in a 700 px window', await W.layout(page)); await shot(page, 'guide-02-narrow'); await page.setViewportSize({width: 1280, height: 900}); });
        await step('custom', async () => {
            const text = `K5 guidance ${S.C.path}`; use('C'); await K.as(page, 'mgr', S.C.path); fact('saved', await K.guidance(page, S.C.path, text)); await K.as(page, 'au', S.C.path); await W.open(page, sub.c1.id); fact('the step, a custom text', await W.layout(page)); await snap(page, 'guide-03-custom');
        });
    });

    // ================================================================================================ api
    if (on('api')) {
        const EDITOR = isOPS ? 'mgr' : 'ed'; const [own, stage, move] = isOPS ? [null, 5, 2] : [null, 1, 10]; void own;
        const files = sql(app, `select submission_file_id||'|'||file_stage from submission_files where submission_id=${sub.api.id} order by submission_file_id`).split('\n').filter(Boolean).map((l) => l.split('|').map(Number));
        const [f1, f2] = files.map((x) => x[0]); const cols = (id) => sql(app, `select file_stage, assoc_type, assoc_id, genre_id, file_id, viewable from submission_files where submission_file_id=${id}`);
        const nm = (id) => sql(app, `select setting_value from submission_file_settings where submission_file_id=${id} and setting_name='name' and locale='en'`);
        const logRows = () => Number(sql(app, `select count(*) from event_log where (assoc_type=1048585 and assoc_id=${sub.api.id}) or (assoc_type=515 and assoc_id in (${f1},${f2}))`));
        await K.part('api-put', async (page) => {
            use('T'); await K.as(page, EDITOR); K.watch(page); const base = `submissions/${sub.api.id}/files`;
            await K.open(page, K.ed(sub.api.id, isOPS ? 'workflow_5' : 'workflow_1'), {label: 'api-01-before'});
            const put = async (label, id, body, method = 'PUT') => {
                const before = {row: cols(id), name: nm(id), log: logRows()}; const r = await apiAs(page, method, `${base}/${id}?stageId=${stage}`, body); const j = await r.json().catch(() => null);
                fact(label, {sent: body, status: r.status(), answer: j && (j.fileStage === undefined ? flat(JSON.stringify(j), 300) : {name: j.name, fileStage: j.fileStage, assocType: j.assocType, assocId: j.assocId, genreId: j.genreId, fileId: j.fileId}), before, after: {row: cols(id), name: nm(id), log: logRows()}});
            };
            await step('put', async () => {
                await put('fileStage and a name', f1, {fileStage: move, name: {en: 'API rename 1'}}); await put('assocType, assocId and a name', f1, {assocType: isOPS ? 515 : 521, assocId: 1, name: {en: 'API rename 2'}}); await put('both and a name', f1, {fileStage: move, assocType: 520, assocId: 1, name: {en: 'API rename 3'}});
                await put('fileStage alone', f1, {fileStage: move}); await put('assocType and assocId alone', f1, {assocType: 520, assocId: 1}); await put('an empty body', f1, {}); await put('no body', f1, undefined);
                await put('an empty name', f1, {name: {en: ''}}); const g = sql(app, `select genre_id from genres where context_id=${S.T.id} and enabled=1 and genre_id<>${cols(f1).split('|')[3]} order by seq limit 1`); if (g) await put('another component', f1, {genreId: Number(g)});
            });
            await step('a file in it', async () => {
                const before = {row: cols(f2), name: nm(f2)}; const at = await page.evaluate(() => ({base: window.pkp.context.apiBaseUrl, csrf: window.pkp.currentUser.csrfToken})); const p = K.payload(PDF);
                const r = await page.request.post(`${at.base.replace(/\/$/, '')}/${base}/${f2}?stageId=${stage}`, {headers: {'X-Csrf-Token': at.csrf, 'X-Http-Method-Override': 'PUT'}, multipart: {file: {...p, name: 'by-api.pdf', buffer: Buffer.concat([p.buffer, Buffer.from('\n%by the API\n')])}}, failOnStatusCode: false});
                fact('a file sent with it', {status: r.status(), before, after: {row: cols(f2), name: nm(f2)}, answer: flat(await r.text(), 300)});
            });
            await step('without the token', async () => { const r = await page.request.put(app.url(`/index.php/${S.T.path}/api/v1/${base}/${f1}?stageId=${stage}`), {data: {name: {en: 'no token'}}, failOnStatusCode: false}); fact('without the CSRF token', {status: r.status(), text: flat(await r.text(), 250), name: nm(f1)}); });
            await step('the screens after it', async () => {
                const r = await K.open(page, K.ed(sub.api.id, isOPS ? 'workflow_5' : 'workflow_1'), {label: 'api-02-after'}); fact('the stage\'s lists', Object.fromEntries(Object.entries(r.lists).map(([k, v]) => [k, v.rows])));
                if (!isOPS) { fact('"Copyedited Files" or "Draft Files" on Copyediting', Object.fromEntries(Object.entries((await K.open(page, K.ed(sub.api.id, 'workflow_4'))).lists).map(([k, v]) => [k, v.rows]))); await K.open(page, K.ed(sub.api.id, 'workflow_1')); const n = nm(f1); await K.menu(page, K.row(page, 'Submission Files', n), 'More Information'); await page.waitForTimeout(2500); await settle(page); fact('"History"', (await K.top(page).locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 200))); await snap(page, 'api-03-history'); await K.open(page, K.ed(sub.api.id, 'workflow_1')); }
                fact('the Activity Log', await K.log(page, /metadata for file|Revision|uploaded|edited/, 'api-04-activity-log'));
            });
        });
        for (const who of ['admin', 'mgr', ...(isOPS ? [] : ['ed', 'pe', 'fc', 'ce']), 'se', 'su', 'au', 'a2', 'rd']) await K.part(`api-download-${who}`, async (page) => {
            use('T'); await K.as(page, who); const at = (f, tail = '') => app.url(`/index.php/${S.T.path}/api/v1/submissions/${sub.api.id}/files/${f}${tail}?stageId=${stage}`);
            const ask = async (u) => { const r = await page.request.get(u, {failOnStatusCode: false}); return {status: r.status(), type: r.headers()['content-type'], text: flat(await r.text(), 200)}; };
            const o = {download: await ask(at(f1, '/download'))};
            if (['mgr', 'ed'].includes(who)) { await page.goto(at(f1, '/download')); o.typed = flat(await page.locator('body').innerText(), 200); await snap(page, `api-05-download-${who}`); }
            fact('…/download', o);
        });
        await K.part('api-token', async (page) => {
            use('T'); await K.as(page, EDITOR);
            const {ProfilePage} = require(`${K.LINE}/shared/playwright/pages/ProfilePage.js`); const p = new ProfilePage(page, S.T.path);
            await p.goto('apiKey'); await settle(page, 800); await p.createApiKey(); await settle(page); const key = await K.apiKey(page); fact('an API key made on Profile › "API Key"', {length: (key || '').length});
            // a request that carries the token alone: a browser context with no cookies
            const {page: bare, close} = await launch(app); try {
                const h = {Authorization: `Bearer ${key}`}; const b = app.url(`/index.php/${S.T.path}/api/v1/submissions/${sub.api.id}/files/${f1}`);
                const get = async (u, headers = h) => { const r = await bare.request.get(u, {headers, failOnStatusCode: false, maxRedirects: 0}); const body = await r.body().catch(() => Buffer.alloc(0)); return {status: r.status(), type: r.headers()['content-type'], disposition: r.headers()['content-disposition'] || null, location: r.headers().location || null, starts: flat(body.toString('latin1').slice(0, 220), 220), body}; };
                const strip = ({body, ...x}) => x; // eslint-disable-line no-unused-vars
                fact('…/download with the token', strip(await get(`${b}/download?stageId=${stage}`))); const one = await get(`${b}?stageId=${stage}`); const j = JSON.parse(one.body.toString() || '{}'); fact('the file\'s details with the token', {status: one.status, keys: Object.keys(j), url: j.url});
                if (j.url) { fact('its "url" with the token alone', strip(await get(j.url))); fact('its "url" with nothing', strip(await get(j.url, {}))); const r = await page.request.get(j.url, {failOnStatusCode: false}); fact('its "url" signed in', {status: r.status(), disposition: r.headers()['content-disposition'] || null}); }
            } finally { await close(); }
        });
    }

    // ================================================================================================ kept
    if (on('kept')) await K.part('kept', async (page) => {
        // A25 to its end: "Cancel upload" once the whole file has left the browser and before the answer, then "Review" and "Submit" with no reload, then the editor's list
        use('T'); await K.as(page, 'au'); K.watch(page);
        await step('cancelled after it was sent', async () => {
            await W.open(page, sub.g2.id);
            if (!(await W.state(page)).rows.some((r) => r.badge && r.badge.text === MAIN)) { await W.pick(page, 'Add File', K.payload('article.pdf')); await W.stored(page, 'article.pdf'); await W.choose(page, 'article.pdf', MAIN); }
            fact('the panel before', (await W.state(page)).rows.map((r) => r.text)); K.saw(page);
            const cdp = await K.throttle(page, {down: 60, up: -1}); await W.pick(page, 'Add File', {name: 'kept.pdf', mimeType: 'application/pdf', buffer: K.payload('article.pdf').buffer});
            const c = W.row(page, 'kept.pdf').getByRole('button', {name: 'Cancel upload'}); await c.waitFor({timeout: 15000}); await page.waitForTimeout(900);
            const at = (await W.state(page)).rows.find((r) => /kept/.test(r.text)); await c.click(); await page.waitForTimeout(500); fact('pressed', {row: at, after: (await W.state(page)).rows.map((r) => r.text)});
            await K.throttle(page, {}, cdp); await page.waitForTimeout(1500); await settle(page); fact('a moment later', {rows: (await W.state(page)).rows.map((r) => r.text), notices: await K.notices(page), ...K.saw(page)});
            await W.toReview(page); fact('"Review", no reload', await W.review(page)); await snap(page, 'kept-01-review'); fact('"Submit"', await W.submit(page));
        });
        await step('the lists', async () => {
            await K.as(page, 'mgr'); fact('the editor\'s "Submission Files"', (await K.open(page, K.ed(sub.g2.id, 'workflow_1'), {label: 'kept-02-editor-list'})).lists['Submission Files']);
        });
    });

    // ================================================================================================ keys
    if (on('keys')) await K.part('keys', async (page) => {
        use('T'); await K.as(page, 'au');
        // 12 presses of each key on each button, every one on a freshly opened step: the click the button got, the click the hidden file input got, the picker
        await step('repeated', async () => {
            const out = {};
            await W.open(page, sub.guide.id);
            for (const name of ['Add File', 'Upload File']) for (const key of ['Enter', 'Space']) {
                const rows = [];
                for (let i = 0; i < 12; i++) {
                    await W.reload(page); const wait = [0, 400, 1500][i % 3]; await page.waitForTimeout(wait);
                    await page.evaluate(() => { window.__k = []; const t0 = performance.now(); for (const ev of ['keydown', 'click']) document.addEventListener(ev, (e) => window.__k.push(`${Math.round(performance.now() - t0)} ${ev} ${(e.target.innerText || e.target.type || e.target.tagName).trim().slice(0, 20)}${navigator.userActivation && navigator.userActivation.isActive ? '' : ' (no activation)'}`), true); });
                    const b = W.panel(page).getByRole('button', {name, exact: true}); await b.focus();
                    const [c] = await Promise.all([page.waitForEvent('filechooser', {timeout: 4000}).catch(() => null), page.keyboard.press(key)]);
                    rows.push({wait, picker: !!c, saw: await page.evaluate(() => window.__k)});
                }
                out[`${name}, ${key}`] = {opened: rows.filter((r) => r.picker).length, of: rows.length, rows}; fact(`${name}, ${key}`, {opened: out[`${name}, ${key}`].opened, of: rows.length, missed: rows.filter((r) => !r.picker), one: rows.find((r) => r.picker)});
            }
        });
    });

    // ================================================================================================ limit
    if (on('limit')) {
        const M = 1024 * 1024; const servers = [['8M/8M, errors hidden', ['upload_max_filesize=8M', 'post_max_size=8M', 'display_errors=Off', 'display_startup_errors=Off'], 'lim1'], ['8M/8M, errors shown', ['upload_max_filesize=8M', 'post_max_size=8M', 'display_errors=On', 'display_startup_errors=On'], 'lim2'], ['8M per file, 4M per request', ['upload_max_filesize=8M', 'post_max_size=4M', 'display_errors=Off', 'display_startup_errors=Off'], 'lim3']];
        // the fleet's own limits first: 2M per file, 8M per request
        if (!isOPS) await K.part('limit-fleet', async (page) => {
            use('T'); await K.as(page, 'au'); K.watch(page); await W.open(page, sub.lim1.id);
            for (const [n, b] of [['exact', 2 * M], ['one-over', 2 * M + 1], ['three', 3 * M]]) await step(n, async () => { fact(`2M per file, 8M per request: ${n} (${b} bytes)`, await W.big(page, n, b)); await snap(page, `limit-fleet-${n}`); await W.clear(page, n); });
            await W.reload(page); fact('after a reload', (await W.state(page)).rows.map((r) => r.text));
        });
        for (const [i, [name, ini, draft]] of servers.entries()) {
            const dir = outFile(`php-ini-${i}.d`); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'zz-limits.ini'), `${ini.join('\n')}\n`);
            const was = process.env.PHP_INI_SCAN_DIR; process.env.PHP_INI_SCAN_DIR = `:${dir}`; let own;
            try { own = await ownServer(app, {config: []}); } finally { if (was === undefined) delete process.env.PHP_INI_SCAN_DIR; else process.env.PHP_INI_SCAN_DIR = was; }
            try {
                const Q = kit(own.app); const V = Q.W; Q.S = S.T; const log = () => fs.statSync(own.logFile).size;
                await Q.part(`limit-${i}`, async (page) => {
                    Q.fact('server', {name, ini}); Q.watch(page);
                    if (!isOPS) await Q.step('panel', async () => {
                        await Q.as(page, 'au'); await V.open(page, sub[draft].id);
                        for (const [n, b] of i < 2 ? [['under', 8 * M - 200000], ['near', 8 * M - 200], ['exact', 8 * M], ['over', 9 * M]] : [['three', 3 * M], ['five', 5 * M], ['exact', 8 * M], ['over', 9 * M]]) {
                            const from = log(); const r = await V.big(page, n, b); Q.fact(`${n} (${b} bytes)`, {...r, log: fs.readFileSync(own.logFile, 'utf8').slice(from).split('\n').filter((l) => /PHP (Warning|Fatal)|too large|Content-Length|\[5\d\d\]/.test(l)).slice(0, 4).map((l) => flat(l, 260))}); await Q.snap(page, `limit-${i}-${n}`); await V.clear(page, n);
                        }
                        await V.reload(page); Q.fact('after a reload', (await V.state(page)).rows.map((r) => r.text));
                    });
                    await Q.step('logo', async () => { await Q.as(page, 'mgr'); Q.fact('"Logo" with a picture of exactly 8 MiB', await Q.logo(page, S.T.path, 8 * M)); await Q.snap(page, `limit-${i}-logo`); });
                });
            } finally { own.close(); }
        }
    }
});
