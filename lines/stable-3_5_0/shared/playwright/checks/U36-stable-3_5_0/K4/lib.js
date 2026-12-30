// Helpers of k4.js (U36 on stable-3_5_0, claim check K4). Requiring this file runs nothing; kit(app) returns ../K1/lib.js'
// kit (recorder, workflow reader, uploads, the "Upload/Select Files" window) with, added here: browser questions answered as
// asked, files that carry a mark so a download says whose bytes it holds, "Information Center" read tab by tab, the rows of
// the "Upload/Select Files" window with their strips, and the older file lists with their "Search".
const fs = require('fs');
const {idle, sql} = require('../../../probe');
const base = require('../K1/lib.js');

module.exports = function kit(app) {
    const K = base(app); const {flat, whole, snap, settle} = K;
    const pagesOf = K.pagesOf = (f) => require(`${K.LINE}/shared/playwright/pages/${f}`);

    // ---- files with a mark: the last line names the file as it was uploaded (or K.mark)
    const plain = K.payload; K.mark = null;
    K.payload = (name) => { const p = plain(name); const m = K.mark || name; return {...p, buffer: Buffer.concat([p.buffer, Buffer.from(/\.html$/.test(name) ? `\n<!--U36K4:${m}:END-->` : `\n%U36K4:${m}:END\n`)])}; };
    const markOf = (p) => { const m = [...fs.readFileSync(p).toString('latin1').matchAll(/U36K4:(.*?):END/g)].pop(); return m ? m[1] : 'the seeded file'; };

    // ---- a page's bookkeeping: questions answered as page.reply says, script errors, the older windows' answers
    K.mind = (page) => {
        page.reply = 'dismiss'; page.said = []; page.errs = []; page.sent = [];
        // first in line, so that this answer counts; K1's listener still keeps the words for K.asks()
        page.prependListener('dialog', (d) => { const yes = d.type() === 'beforeunload' ? page.stay !== true : page.reply === 'accept'; page.said.push(`${d.type()}: ${d.message()} [${yes ? 'OK' : 'Cancel'}]`); (yes ? d.accept() : d.dismiss()).catch(() => {}); });
        page.on('pageerror', (e) => page.errs.push(flat(e.message, 140)));
        page.on('response', async (r) => {
            const m = r.url().match(/\$\$\$call\$\$\$\/(?:.*\/)?([\w-]+)\/([\w-]+)(?:\?|$)/); if (!m || !/history|note|fetch-grid|delete-file|edit-metadata|save-metadata|download-file|view-/.test(m[2])) return;
            const e = {op: `${m[1]}/${m[2]}`, http: r.status(), stage: (r.url().match(/stageId=(\d)/) || [])[1], post: r.request().method() === 'POST' ? flat((r.request().postData() || '').replace(/csrfToken=\w+&?/, ''), 160) : undefined}; page.sent.push(e);
            if (!/download-file/.test(m[2])) try { const j = await r.json(); e.status = j.status; if (!j.status) e.says = flat(typeof j.content === 'string' ? j.content : JSON.stringify(j.content), 140); } catch (x) { /* not JSON */ }
        });
    };
    K.taken = (page) => { const s = {said: page.said.splice(0), errs: page.errs.splice(0), sent: page.sent.splice(0).map((e) => `${e.op} ${e.http}${e.stage ? ` stage ${e.stage}` : ''}${e.post ? ` {${e.post}}` : ''} ${e.status === undefined ? '' : e.status}${e.says ? ` "${e.says}"` : ''}`.trim())}; return s; };
    const part = K.part; K.part = (name, fn) => part(name, async (page) => { K.mind(page); await fn(page); });

    /** Press something that downloads: the name it saves under, whose bytes it holds, or the page it opens instead. */
    K.fetched = async (page, press, wait = 48) => {
        const got = [], tabs = [], answers = []; const ctx = page.context(), from = page.url();
        const onD = (d) => got.push(d), onP = (p) => { tabs.push(p); p.on('download', onD); }, onR = (r) => { if (/download/.test(r.url())) answers.push(r.status()); };
        page.on('download', onD); ctx.on('page', onP); ctx.on('response', onR);
        try {
            await press(); for (let i = 0; i < wait && !got.length; i++) { await page.waitForTimeout(250); if (page.url() !== from && i > 6) break; }
            if (got.length) return {savedAs: got[0].suggestedFilename(), holds: markOf(await got[0].path()), sameTab: !tabs.length, http: answers.pop()};
            const at = page.url() !== from ? page : tabs[0]; if (!at) return {nothing: true, http: answers.pop() || null};
            return {opens: flat(await at.locator('body').innerText().catch(() => ''), 250), sameTab: at === page, address: at.url().replace(/^.*index.php/, ''), http: answers.pop() || null};
        } finally { page.off('download', onD); ctx.off('page', onP); ctx.off('response', onR); for (const t of tabs) await t.close().catch(() => {}); }
    };

    // ---- "More Information"
    K.infoWin = (page) => page.locator('[role="dialog"]:visible').filter({hasText: 'Information Center'}).last();
    /** The window as it stands: title, tabs, what the selected tab holds. */
    K.infoRead = (page) => K.infoWin(page).evaluate((d) => {
        const f = (s, n = 400) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n); const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const panel = [...d.querySelectorAll('[role=tabpanel]')].find(vis); const box = d.querySelector('input[name="allEvents"]');
        const out = {title: f((d.querySelector('h1') || {}).innerText), tabs: [...d.querySelectorAll('[role=tab]')].map((t) => f(t.innerText) + (t.getAttribute('aria-selected') === 'true' ? '*' : '')), loading: /Loading/.test(panel ? panel.innerText : '')};
        if (panel && panel.querySelector('tr.gridRow, tbody.empty, form#eventLogFilterForm')) {
            out.columns = [...panel.querySelectorAll('thead th')].filter(vis).map((t) => f(t.innerText));
            out.rows = [...panel.querySelectorAll('tr.gridRow')].filter(vis).map((r) => { const a = r.querySelector('a.show_extras, a.hide_extras'); return [...r.querySelectorAll('td')].map((c) => f(c.innerText)).join(' | ') + (a ? ` [arrow "${f(a.innerText || a.textContent)}"${a.className.includes('hide') ? ' open' : ''}]` : ''); });
            const s = panel.querySelector('a.pkp_linkaction_search'); const r = box && box.closest('form').getBoundingClientRect(); const wrap = box && box.closest('.pkp_grid_filter, form').parentElement;
            out.search = s && vis(s) ? `${s.tagName.toLowerCase()} "${f(s.innerText)}"` : null; out.box = box ? {label: f((box.closest('label') || box.parentElement).innerText || (d.querySelector(`label[for="${box.id}"]`) || {}).textContent), ticked: box.checked, shown: vis(box) && r.height > 3 && wrap.getBoundingClientRect().height > 3} : null;
        }
        const n = panel && panel.querySelector('#informationCenterNotes, .pkp_notes_list');
        if (n) {
            const read = (l) => [...l.querySelectorAll('.note')].map((x) => ({by: f((x.querySelector('.user') || {}).innerText), at: f((x.querySelector('.date') || {}).innerText), text: f((x.querySelector('.message') || {}).innerText, 220), del: [...x.querySelectorAll('button')].filter(vis).map((b) => f(b.innerText)).join(',')}));
            const lists = [...panel.querySelectorAll('.pkp_notes_list')]; const past = panel.querySelector('#showPastNotesLink'); const own = lists.find((l) => !past || !past.contains(l));
            out.notes = own ? read(own) : null; out.none = own && own.querySelector('.no_notes') ? f(own.querySelector('.no_notes').innerText) : null;
            if (past) { const l = lists.find((x) => past.contains(x)); const c = past.querySelector('.extrasContainer'); out.earlier = {link: f((past.querySelector('a.toggleExtras') || past).innerText, 60), open: !!c && c.getBoundingClientRect().height > 3, height: c && Math.round(c.getBoundingClientRect().height), text: l ? f(l.innerText, 300) : null, buttons: l ? [...l.querySelectorAll('button')].filter(vis).map((b) => f(b.innerText)) : []}; }
            out.box2 = (panel.querySelector('textarea') || {}).value; out.order = f(panel.innerText, 500);
        }
        return out;
    });
    /** Row menu › "More Information", from the list as it stands; waits for "History", at most ten seconds. */
    K.infoOpen = async (page, list, name, label) => { const items = await K.menu(page, K.row(page, list, name), 'More Information'); return {items, ...(await K.infoIn(page, label))}; };
    K.infoIn = async (page, label) => { await K.infoWin(page).locator('[role=tab]').first().waitFor({timeout: 30000}); await K.infoWin(page).locator('tr.gridRow').first().waitFor({timeout: 10000}).catch(() => {}); await settle(page, 500); if (label) await snap(page, label); return K.infoRead(page); };
    K.tab = async (page, name) => { await K.infoWin(page).locator('[role=tab]').filter({hasText: name}).click(); await page.waitForTimeout(400); await settle(page, 700); return K.infoRead(page); };
    K.addNote = async (page, text) => { const d = K.infoWin(page); if (text) await d.locator('textarea:visible').first().fill(text); await d.getByRole('button', {name: 'Add Note', exact: true}).click(); await page.waitForTimeout(700); const n = await K.notices(page); await settle(page, 700); return {notices: n, ...(await K.infoRead(page))}; };
    K.shut = async (page, way = 'Close') => { const d = K.infoWin(page); if (way === 'Escape') await page.keyboard.press('Escape'); else if (way === 'Beside') await page.mouse.click(5, 450); else await d.getByRole('button', {name: way, exact: true}).first().click(); await page.waitForTimeout(900); await settle(page, 300); return await K.infoWin(page).count() ? 'the window stays' : 'the window is gone'; };
    /** The "History" rows, each arrow's "Download" pressed: what it saves and holds. Three seconds after each, the list redraws. */
    K.historyFiles = async (page) => {
        const n = await K.infoWin(page).locator('tr.gridRow').count(); const out = [];
        for (let i = 0; i < n; i++) {
            const r = K.infoWin(page).locator('tr.gridRow').nth(i); const t = flat(await r.locator('td').last().innerText()); if (!await r.locator('a.show_extras').count()) { out.push(`${t} => no arrow`); continue; }
            await r.locator('a.show_extras').click(); await page.waitForTimeout(500); const s = r.locator('xpath=following-sibling::tr[1]'); const links = (await s.locator('a:visible').allInnerTexts()).map((x) => flat(x)); const f = await K.fetched(page, () => s.locator('a:visible').filter({hasText: 'Download'}).first().click()); out.push(`${t} => ${links.join(', ')}: ${JSON.stringify(f)}`); await page.waitForTimeout(3000); await settle(page, 300);
        }
        return out;
    };

    // ---- the "Upload/Select Files" window
    /** Stage headings and file rows in screen order. */
    K.winRead = (page) => K.win(page).evaluate((d) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0; return {title: f((d.querySelector('h1') || {}).innerText), all: d.querySelector('input[name="allStages"]').checked, links: [...d.querySelectorAll('.header a, .pkp_linkaction_addFile, a.cancelButton, button.submitFormButton, [type=submit]')].filter(vis).map((a) => f(a.innerText)).filter(Boolean), rows: [...d.querySelectorAll('tbody tr')].filter(vis).filter((r) => !r.classList.contains('row_controls')).map((r) => { const b = r.querySelector('input[type=checkbox]'); return (b ? `${b.checked ? '[x]' : '[ ]'} ` : '# ') + [...r.querySelectorAll('td, th')].filter((c) => !c.querySelector('input[type=checkbox]') || c.innerText.trim()).map((c) => f(c.innerText)).filter(Boolean).join(' | '); }).filter((x) => x !== '# ')}; });
    K.allStages = async (page) => { await K.win(page).locator('input[name="allStages"]').check({force: true}); await page.waitForTimeout(500); await settle(page, 900); return K.winRead(page); };
    /** A file row under the heading `stage`, by its name. */
    K.winRow = async (page, stage, name) => { const at = await K.win(page).locator('tbody tr').evaluateAll((rs, [st, n]) => { let cur = null; const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); for (let i = 0; i < rs.length; i++) { const r = rs[i]; if (r.classList.contains('row_controls') || !r.getClientRects().length) continue; const t = f(r.innerText); if (!r.querySelector('input[type=checkbox]')) { if (t && !/^No (Items|Files)/.test(t)) cur = t; continue; } if ((!st || cur === st) && [...r.querySelectorAll('a')].some((a) => f(a.innerText) === n)) return i; } return -1; }, [stage, name]); if (at < 0) throw new Error(`no row "${name}" under "${stage}": ${JSON.stringify((await K.winRead(page)).rows)}`); return K.win(page).locator('tbody tr').nth(at); };
    /** The row's strip: its links; `press` one. */
    K.strip = async (page, row, press) => { if (await row.locator('a.show_extras').count()) await row.locator('a.show_extras').first().click(); await page.waitForTimeout(500); const s = row.locator('xpath=following-sibling::tr[1]'); const links = (await s.locator('a:visible').allInnerTexts()).map((x) => flat(x)); if (press) { await s.locator('a:visible').filter({hasText: whole(press)}).first().click(); await page.waitForTimeout(900); await settle(page, 600); } return links; };
    K.leaveWin = async (page, by) => { const w = K.win(page); if (by === 'Escape') await page.keyboard.press('Escape'); else if (by === 'Cancel') await w.locator('a:visible').filter({hasText: whole('Cancel')}).last().click(); else await w.getByRole('button', {name: by, exact: true}).first().click(); await page.waitForTimeout(1200); await settle(page, 600); return await K.win(page).count() ? 'the window stays' : 'the window is gone'; };

    // ---- the older file lists
    /** Every file row, the headings and whether they can be seen, the links above. */
    K.grid = (g) => g.evaluate((d) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; const small = (e) => { let x = e; while (x && x !== d) { const r = x.getBoundingClientRect(), c = getComputedStyle(x); if (r.width <= 1 || r.height <= 1 || c.clip === 'rect(0px, 0px, 0px, 0px)' || /inset\(50%/.test(c.clipPath) || r.right < 0) return true; x = x.parentElement; } return false; };
        const input = d.querySelector('input[name="search"]'); return {heading: f((d.querySelector('h1,h2,h3,h4') || {}).innerText), above: [...d.querySelectorAll('.header a')].filter(vis).map((a) => f(a.innerText)).filter(Boolean), columns: [...d.querySelectorAll('thead th')].map((t) => `${f(t.textContent)}${!vis(t) || small(t) ? ' (not in view)' : ''}`), rows: [...d.querySelectorAll('tr.gridRow')].filter(vis).map((r) => [...r.querySelectorAll('td')].map((c) => f(c.innerText) || (c.querySelector('input') ? (c.querySelector('input').checked ? '[x]' : '[ ]') : '-')).join(' | ')), links: [...d.querySelectorAll('tr.gridRow td a')].filter(vis).filter((a) => !/extras/.test(a.className)).map((a) => f(a.innerText)), empty: [...d.querySelectorAll('tbody.empty')].filter(vis).map((e) => f(e.innerText)).join(), box: input ? {shown: vis(input) && !small(input), value: input.value} : null}; });
    /** "Search" opened when folded, the text typed, its own "Search" pressed. */
    K.search = async (page, g, text) => {
        const box = () => g().locator('input[name="search"]').first(); const link = () => g().locator('a.pkp_linkaction_search').first();
        const open = async () => (await K.grid(g())).box.shown; if (!await open()) { await link().click(); await page.waitForTimeout(700); }
        const o = await open(); if (!o) return {box: 'stays hidden'}; const sel = await g().locator('select[name="column"] option').allInnerTexts(); await box().fill(text); K.taken(page);
        await g().locator('form.filter button, form button').filter({hasText: /Search/}).first().click(); await page.waitForTimeout(900); await settle(page, 700); const r = await K.grid(g());
        return {typed: text, in: sel.map((x) => flat(x)).join(), rows: r.rows, empty: r.empty, foldedAfter: !(r.box && r.box.shown), sent: K.taken(page).sent};
    };
    K.searches = async (page, g, texts, label) => { const out = []; for (const t of texts) { out.push(await K.search(page, g, t).catch((e) => ({typed: t, FAILED: flat(e.message, 200)}))); if (label && t === 'zzzz') await snap(page, `${label}-zzzz`); } return out; };
    K.byName = async (page, g, name) => K.fetched(page, () => g().locator('tr.gridRow a').filter({hasText: whole(name)}).first().click());

    // ---- a galley's or a file's "Dependent Files"
    K.dep = (page) => page.locator('[role="dialog"]:visible').locator('[id^="component-grid-files-dependent"]').first();
    K.depUpload = async (page, name, opts) => { await K.dep(page).getByRole('link', {name: /Upload/}).first().click(); const w = await K.wizard(page, name, opts); await settle(page, 900); return w; };
    K.galleys = async (page, s, label) => { await page.goto(K.ed(s.id, null, s.path)); await idle(page); await K.landed(page, 'Galleys'); await K.panel(page).locator('[data-cy="galley-manager"] tbody tr').first().waitFor({timeout: 20000}); await settle(page, 600); if (label) await K.menu(page, K.panel(page).locator('[data-cy="galley-manager"] tbody tr').filter({hasText: label}).first(), 'Edit'); if (label) { await K.dep(page).waitFor({timeout: 20000}); await settle(page, 900); } };
    /** "Edit a file" of a list's HTML file, its "Dependent Files" loaded. */
    K.depOf = async (page, s, list, name) => { await K.open(page, K.ed(s.id, s.key || 'workflow_1', s.path)); await K.menu(page, K.row(page, list, name), 'Edit'); await K.dep(page).waitFor({timeout: 20000}); await settle(page, 900); };
    K.depRow = (page, name) => K.dep(page).locator('tr.gridRow').filter({hasText: name}).first();

    K.filesOf = (id, a = app) => sql(a, `select f.submission_file_id, f.file_stage, (select setting_value from submission_file_settings s where s.submission_file_id=f.submission_file_id and setting_name='name' limit 1), f.source_submission_file_id from submission_files f where submission_id=${Number(id)} order by 1`).split('\n').filter(Boolean);
    K.stamp = (fileId, {uploaded, changed}) => sql(app, `update submission_files set ${[uploaded && `created_at='${uploaded}'`, changed && `updated_at='${changed}'`].filter(Boolean).join(', ')} where submission_file_id=${Number(fileId)}`);
    return K;
};
