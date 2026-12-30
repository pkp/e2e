// Helpers of k1.js (U36 on stable-3_5_0, claim check K1). Requiring this file runs nothing; kit(app) returns the
// recorder, the workflow reader and the presses the parts share.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {launch, signIn, screen, shot, record, idle, outFile} = require('../../../probe');

const LINE = path.resolve(__dirname, '../../../../..');
const FIX = (app, n) => path.join(LINE, `../../apps/${app}/playwright/fixtures/files`, n);
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const whole = (s) => new RegExp(`^\\s*${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
const MIME = {pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', md: 'text/markdown', html: 'text/html', png: 'image/png'};

module.exports = function kit(app) {
    const isOPS = app.name === 'ops';
    const K = {LINE, flat, whole};
    const src = {pdf: isOPS ? ['ops', 'preprint.pdf'] : ['ojs', 'article.pdf'], docx: ['ojs', 'article.docx'], md: ['ojs', 'notes.md'], html: isOPS ? ['ops', 'preprint.html'] : ['ojs', 'article.html'], png: ['ojs', 'profile-image-400.png']};
    /** A fixture's bytes under any name. */
    K.payload = (name) => { const e = name.split('.').pop(); return {name, mimeType: MIME[e], buffer: fs.readFileSync(FIX(...src[e]))}; };
    const {UploadWizard, WIZARD_STEPS, zipEntryNames} = require(`${LINE}/shared/playwright/pages/SubmissionFilesPages.js`);

    let facts = {}, partName = '', errors = 0;
    K.fact = (k, v) => { facts[k] = v; record(`facts-${partName}`, facts); console.log(`[${app.name} ${partName}] ${k}: ${JSON.stringify(v).slice(0, 700)}`); };
    K.step = async (name, fn) => { try { await fn(); } catch (e) { errors += 1; K.fact(`FAILED ${name}`, String(e.stack || e).slice(0, 900)); if (K.page) await K.snap(K.page, `${partName}-FAILED-${name.replace(/\W+/g, '-')}`).catch(() => {}); } };
    K.part = async (name, fn) => {
        partName = name; facts = {}; const t0 = Date.now();
        const b = await launch(app); listen(b.page); K.page = b.page;
        try { await fn(b.page); } catch (e) { K.fact('FAILED part', String(e.stack || e).slice(0, 900)); } finally { await b.close(); K.page = null; }
        console.log(`[${app.name} ${name}] part took ${Math.round((Date.now() - t0) / 1000)} s`);
    };
    // Every browser question, kept; answered "Cancel", a page-leave one let through.
    let asked = [];
    const listen = K.listen = (page) => page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    K.asks = () => { const a = asked; asked = []; return a; };
    K.snap = async (page, label) => { const s = await screen(page); record(label, s); await shot(page, label).catch(() => {}); return s; };
    K.settle = async (page, ms = 500) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    K.S = null;
    K.url = (p, cp) => app.url(`/index.php/${cp || K.S.path}${p}`);
    K.ed = (id, key, cp) => K.url(`/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`, cp);
    K.mine = (id, key, cp) => K.url(`/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`, cp);
    K.as = async (page, k, cp) => { const who = `${cp || K.S.path}/${k}`; if (page.signedAs === who) return; await signIn(page, k === 'admin' ? 'admin' : K.S.users[k] || k, {contextPath: cp || K.S.path}); await idle(page); page.signedAs = who; K.asks(); };
    K.panel = (page) => page.locator('[role="dialog"]').filter({has: page.locator('[data-cy="sidemodal-header"]')}).first();
    K.top = (page) => page.locator('[role="dialog"]:visible').last();
    K.notices = (page) => page.locator('.app__notifications .pkpNotification:visible').allInnerTexts().then((a) => a.map((x) => flat(x)));

    /** The open workflow as data (CSS alone: an open or closing window hides the tables from role queries). */
    K.read = (page) => page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
        const prim = [...document.querySelectorAll('[data-cy="workflow-primary-items"]')].filter(vis)[0];
        const root = prim ? prim.closest('[role=dialog]') : null;
        const out = {url: location.pathname.replace(/^.*index.php/, '') + location.search, stage: root ? t([...root.querySelectorAll('h2')].filter(vis).find((h) => /:/.test(h.innerText))) : null, headings: [], text: {}, lists: {}};
        for (const c of prim ? [...prim.children].filter(vis) : []) {
            const h = t([...c.querySelectorAll('h2,h3,h4')].filter(vis)[0]);
            if (!h) { if (t(c)) out.text[`(no heading ${Object.keys(out.text).length})`] = t(c).slice(0, 300); continue; }
            out.headings.push(h);
            const table = c.querySelector('table');
            if (!table) { out.text[h] = t(c).slice(0, 300); continue; }
            const rows = [...table.querySelectorAll('tbody tr')].filter(vis);
            const ctl = [...c.querySelectorAll('button, a')].filter(vis).filter((b) => !table.contains(b));
            const side = (b) => table.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
            out.lists[h] = {
                level: [...c.querySelectorAll('h2,h3,h4')].filter(vis)[0].tagName, line: t([...c.querySelectorAll('p')].filter(vis)[0]),
                columns: [...table.querySelectorAll('thead th')].map((x) => x.textContent.trim().replace(/\s+/g, ' ') + (x.querySelector('.sr-only') ? ' (screen reader)' : '')),
                above: ctl.filter((b) => !side(b)).map((b) => t(b) || b.getAttribute('aria-label')), below: ctl.filter(side).map((b) => t(b) || b.getAttribute('aria-label')),
                rows: rows.map((r) => [...r.children].map(t).filter(Boolean).join(' | ')),
                buttons: rows.map((r) => [...r.querySelectorAll('button')].filter(vis).map((b) => b.getAttribute('aria-label') || t(b)).join(',')),
                icons: rows.map((r) => !!(r.children[0] && r.children[0].querySelector('svg, [class*=icon]'))),
                targets: [...new Set([...table.querySelectorAll('tbody a')].filter(vis).map((a) => a.getAttribute('target')))],
            };
        }
        const act = document.querySelector('[data-cy="workflow-action-items"]');
        out.actions = act ? [...act.querySelectorAll('button')].filter(vis).map(t) : [];
        const nav = root && root.querySelector('nav');
        out.menu = nav ? nav.innerText.split('\n').map((l) => l.trim()).filter(Boolean).join(' > ') : null;
        out.dialogs = [...document.querySelectorAll('[role=dialog]')].filter(vis).filter((d) => d !== root).map((d) => t(d).slice(0, 400));
        if (!root) out.page = t(document.querySelector('main') || document.body).slice(0, 400);
        return out;
    });
    K.landed = async (page, press) => {
        await page.locator('[data-cy="workflow-primary-items"], [role="dialog"] button:has-text("OK"), main h1').first().waitFor({timeout: 20000}).catch(() => {});
        await K.settle(page);
        if (press) { const e = K.panel(page).locator('nav a').filter({hasText: whole(press)}).first(); if (await e.isVisible().catch(() => false)) { await e.click(); await K.settle(page); } }
        // a list still loading has neither a row nor "No Items"
        await page.waitForFunction(() => [...document.querySelectorAll('[data-cy="workflow-primary-items"] table')].every((t) => t.querySelector('tbody tr')), null, {timeout: 10000}).catch(() => {});
    };
    K.open = async (page, address, {press, label} = {}) => { await page.goto(address); await idle(page); await K.landed(page, press); if (label) await K.snap(page, label); return K.read(page); };
    K.rowsOf = (r, list) => (r.lists[list] ? r.lists[list].rows : null);
    /** The same page, then a reload. */
    K.both = async (page, list, label) => { await K.settle(page); const now = await K.read(page); if (label) await K.snap(page, label); await page.reload(); await K.landed(page); const re = await K.read(page); return {samePage: now.lists[list] && {rows: now.lists[list].rows, below: now.lists[list].below}, reloaded: re.lists[list] && {rows: re.lists[list].rows, below: re.lists[list].below}}; };

    K.wrap = (page, list) => K.panel(page).locator('div').filter({has: page.locator('h3').filter({hasText: whole(list)})}).filter({has: page.locator('table')}).last();
    K.row = (page, list, name) => K.wrap(page, list).locator('tbody tr').filter({has: page.locator('th, td').filter({hasText: whole(name)})}).first();
    /** A row's menu: its entries, then `press` one or close it. */
    K.menu = async (page, row, press) => {
        await row.locator('button').last().click();
        await page.locator('[role="menuitem"]:visible').first().waitFor({timeout: 15000});
        const items = (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => flat(x));
        if (press) await page.locator('[role="menuitem"]:visible').filter({hasText: whole(press)}).click();
        else await page.locator('[role="menu"]:visible').press('Escape');
        await page.waitForTimeout(250); if (press) await idle(page);
        return items;
    };
    /** Every row's menu on every file list of the screen. */
    K.menus = async (page, r) => {
        const out = {};
        for (const [list, l] of Object.entries(r.lists)) {
            if (/Discussions/.test(list)) continue;
            out[list] = {};
            const rows = K.wrap(page, list).locator('tbody tr');
            for (let i = 0; i < l.rows.length; i++) out[list][l.rows[i]] = l.buttons[i] ? `${l.buttons[i]}: ${(await K.menu(page, rows.nth(i))).join(', ')}` : 'no button';
        }
        return out;
    };
    /** Press `target`: what downloads, under which name, in a new tab or not, with a zip's entries. */
    K.download = async (page, target, {zip} = {}) => {
        const got = [], tabs = [], heads = [];
        const onD = (d) => got.push(d), onP = (p) => { tabs.push(p); p.on('download', onD); }, onR = (r) => { const h = r.headers()['content-disposition']; if (h) heads.push(h); };
        page.on('download', onD); page.context().on('page', onP); page.context().on('response', onR);
        try {
            await target.click();
            for (let i = 0; i < 60 && !got.length; i++) await page.waitForTimeout(250);
            const out = {savedAs: got[0] ? got[0].suggestedFilename() : null, newTab: tabs.length > 0, header: heads.pop() || null};
            if (!got.length && tabs[0]) out.tab = flat(await tabs[0].locator('body').innerText().catch(() => ''), 300);
            if (got[0]) { out.bytes = fs.statSync(await got[0].path()).size; if (zip) out.entries = await zipEntryNames(got[0]).catch(async (e) => `${e.message}; unzip says ${execFileSync('unzip', ['-Z1', await got[0].path()]).toString()}`); }
            return out;
        } finally { page.off('download', onD); page.context().off('page', onP); page.context().off('response', onR); for (const t of tabs) await t.close().catch(() => {}); }
    };
    K.pressName = (page, list, name) => K.download(page, K.row(page, list, name).locator('a').first());
    K.below = (page, list) => K.wrap(page, list).locator('button, a').filter({hasText: 'Download All Files'});

    // ---- the upload wizard, whatever its title
    K.wizardTitle = async (page) => { const w = page.locator('[role="dialog"]:visible').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); await w.waitFor({timeout: 30000}); return flat(await w.locator('h1').first().innerText()); };
    K.wizard = async (page, name, {revise, rename, stopAt, label} = {}) => {
        const title = await K.wizardTitle(page); const w = new UploadWizard(page, title); await w.expectOpen();
        const out = {title, steps: (await w.steps().allInnerTexts()).map((x) => flat(x)), step1: flat(await w.dialog().innerText(), 500)};
        if (await w.reviseSelect().count()) out.reviseList = await w.optionTexts(w.reviseSelect());
        if (await w.componentSelect().count()) out.components = await w.optionTexts(w.componentSelect());
        if (label) await K.snap(page, `${label}-step1`);
        if (revise) await w.chooseRevision(out.reviseList.find((o) => o.includes(revise)));
        else if (out.components) await w.chooseComponent(out.components[1]);
        if (stopAt === 0) return out;
        await w.attach(K.payload(name), name); if (stopAt === 1) return out;
        await w.continueTo(WIZARD_STEPS[1]); out.step2 = flat(await w.dialog().innerText(), 700); if (label) await K.snap(page, `${label}-step2`);
        if (stopAt === 2) return out;
        if (rename) await w.nameBox().fill(rename);
        await w.continueTo(WIZARD_STEPS[2]); out.step3 = flat(await w.dialog().innerText(), 300); if (label) await K.snap(page, `${label}-step3`);
        await w.complete(); await K.settle(page, 700);
        return out;
    };
    /** "Upload" above a list, walked to its end. */
    K.upload = async (page, list, name, opts) => { await K.wrap(page, list).locator('button').filter({hasText: whole('Upload')}).click(); return K.wizard(page, name, opts); };

    // ---- the "Upload/Select Files" window
    K.win = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="allStages"]')}).last();
    K.openWin = async (page, list) => { await K.wrap(page, list).locator('button').filter({hasText: 'Upload/Select Files'}).click(); await K.win(page).locator('input[name="allStages"]').waitFor({timeout: 30000}); await K.settle(page); return {title: flat(await K.win(page).locator('h1').first().innerText()), text: flat(await K.win(page).innerText(), 500)}; };
    K.okWin = async (page) => { await K.win(page).getByRole('button', {name: 'OK', exact: true}).click(); await page.locator('[role="dialog"]:visible input[name="allStages"]').first().waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await K.settle(page, 700); };
    /** A new file through the window: its upload link, the wizard, "OK". */
    K.put = async (page, list, name) => { await K.openWin(page, list); await K.win(page).locator('a').filter({hasText: /^\s*Upload/}).first().click(); const w = await K.wizard(page, name); await K.okWin(page); return w; };
    /** Another list's file copied in: "Show files from all…", the box ticked, "OK". */
    K.copyInto = async (page, list, name) => {
        await K.openWin(page, list); await K.win(page).locator('input[name="allStages"]').check({force: true}); await K.settle(page, 1000);
        await K.win(page).locator('tr').filter({hasText: name}).filter({has: page.locator('td input[type="checkbox"]')}).first().locator('input[type="checkbox"]').first().check({force: true}); await idle(page);
        await K.okWin(page); return K.rowsOf(await K.read(page), list);
    };
    /** Row menu › "Delete" › `answer`; what the dialog said, the request's answer, the notices. */
    K.del = async (page, list, name, answer = 'OK', label) => {
        await K.menu(page, K.row(page, list, name), 'Delete');
        const d = page.getByRole('dialog', {name: 'Delete', exact: true}); await d.waitFor({timeout: 15000});
        if (label) await K.snap(page, label);
        const out = {title: flat(await d.locator('h1,h2').first().innerText().catch(() => null)), text: flat(await d.innerText()), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x))};
        const answered = answer === 'OK' ? page.waitForResponse((r) => /delete-file/.test(r.url()), {timeout: 15000}).catch(() => null) : null;
        if (answer === 'Escape') await page.keyboard.press('Escape'); else await d.getByRole('button', {name: answer, exact: true}).click();
        if (answered) { const r = await answered; out.answer = r && {status: r.status(), body: flat(await r.text().catch(() => ''), 250)}; }
        await page.waitForTimeout(700); out.notices = await K.notices(page); await K.settle(page, 500);
        out.dialogStays = await d.count() > 0; out.otherDialogs = (await K.read(page)).dialogs; return out;
    };
    /** Row menu › "Edit": the window's title, text, boxes and controls. */
    K.edit = async (page, list, name, label) => {
        K.asks(); await K.menu(page, K.row(page, list, name), 'Edit'); await page.waitForTimeout(800); await K.settle(page, 700);
        const d = K.top(page); const box = d.locator('input[id^="name"]:visible, input[name^="name"]:visible').first();
        const out = {title: flat(await d.locator('h1').first().innerText().catch(() => null)), text: flat(await d.innerText(), 500), nameBox: await box.count() ? await box.inputValue() : null, controls: (await d.locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x)).filter(Boolean).slice(0, 14), asked: K.asks()};
        if (label) await K.snap(page, label); return {out, d, box};
    };
    /** The open window left by its own "Close" / "Cancel". */
    K.leave = async (page, d, by = 'Close') => { K.asks(); await d.locator('a:visible, button:visible').filter({hasText: whole(by)}).last().click(); await K.settle(page, 900); return {by, asked: K.asks(), staysOpen: await page.locator('[role="dialog"]:visible h1').filter({hasText: /Edit a file|Information Center/}).count() > 0}; };
    /** Row menu › "More Information": the browser's alerts, the title, "History" after ten seconds, "Notes"; `note` adds one. */
    K.info = async (page, list, name, {note, label, deleteOne} = {}) => {
        K.asks(); await K.menu(page, K.row(page, list, name), 'More Information'); await page.waitForTimeout(1500); await K.settle(page, 500);
        const d = K.top(page); await page.waitForFunction(() => { const x = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).pop(); return x && x.querySelector('[role=tab]') && !/Loading/.test(x.innerText); }, null, {timeout: 10000}).catch(() => {});
        const out = {title: flat(await d.locator('h1').first().innerText()), tabs: (await d.locator('[role=tab]').evaluateAll((e) => e.map((x) => `${x.innerText.trim()}${x.getAttribute('aria-selected') === 'true' ? '*' : ''}`))), asked: K.asks(), history: flat(await d.innerText(), 260)};
        if (label) await K.snap(page, `${label}-history`);
        await d.locator('[role=tab]').filter({hasText: 'Notes'}).click(); await K.settle(page, 900);
        const dels = () => d.locator('.pkp_notes_list a:visible, .pkp_notes_list button:visible').filter({hasText: /^\s*Delete\s*$/});
        if (note) { await d.locator('textarea').first().fill(note); await d.getByRole('button', {name: 'Add Note', exact: true}).click(); await page.waitForTimeout(700); out.noteNotices = await K.notices(page); await K.settle(page, 700); }
        out.notes = (await d.locator('.pkp_notes_list .note').allInnerTexts()).map((x) => flat(x, 160)); out.noteDeletes = await dels().count(); out.askedInNotes = K.asks();
        if (label) await K.snap(page, `${label}-notes`);
        if (deleteOne && out.noteDeletes) {
            const n = d.locator('.pkp_notes_list .note').filter({hasText: deleteOne}).first(); await n.locator('a:visible, button:visible').filter({hasText: /^\s*Delete\s*$/}).first().click(); await K.settle(page, 700);
            const q = K.top(page); out.noteQuestion = flat(await q.innerText(), 200); await q.getByRole('button', {name: 'OK', exact: true}).click(); await K.settle(page, 1200); out.notesAfterDelete = (await d.locator('.pkp_notes_list .note').allInnerTexts()).map((x) => flat(x, 120));
        }
        out.left = await K.leave(page, d, 'Close').catch((e) => String(e.message).slice(0, 200));
        return out;
    };
    /** The Activity Log's lines that match. */
    K.log = async (page, match, label) => { await K.panel(page).getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await K.settle(page, 2000); const d = K.top(page); const rows = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 220)).filter((x) => match.test(x)); if (label) await K.snap(page, label); return rows; };
    K.roundKey = (s, n = -1, stage = 3) => { const r = s.rounds.filter((x) => x.stageId === stage).slice(n)[0]; return `workflow_${stage}_${r.id}`; };
    return K;
};
