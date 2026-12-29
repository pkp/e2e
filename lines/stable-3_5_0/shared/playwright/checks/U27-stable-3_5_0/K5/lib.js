// U27 "Reviewer assignment & management" on stable-3_5_0, claim check K5: helpers of k5.js (the entry script, which says
// how to run it). On top of ../K4/lib.js (the "Read Review" / "Review Details" window as data, "Confirm", "Reviewer
// Files", "Revert Decision", "History", the reviewer's wizard) and ../K3/lib.js ("Edit", "Send Reminder", "Resend Review
// Request"): the four "Download Review Form" entries, the dates a request stores, a draft saved on the wizard, and what
// the reviewer sees of their request. Nothing here asserts.
const fs = require('fs');
const path = require('path');
const makeK3 = require('../K3/lib');
const makeK4 = require('../K4/lib');

const ENTRIES = {authorPdf: 'Author-Only Sections Displayed (PDF)', authorXml: 'Author-Only Sections Displayed (XML)', editorPdf: 'Editor Form Shows All Review Sections (PDF)', editorXml: 'Editor Form Shows All Review Sections (XML)'};

module.exports = (app) => {
    const K = makeK4(app);
    const D = makeK3(app);
    const {T, flat, sleep, idle, kit, snap, isOMP, row, both, open, read, leave, confirm, RW, item, mails, brief, mail, tasksOf, history, menu} = K;
    const part = (name, fn) => { D.state.part = name; return K.part(name, async () => { try { await fn(); } finally { await D.closeAll(); } }); };

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u27vk5${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles, ...(more || {})}; });
        const {context: cx, ...rest} = extra;
        const r = await app.api.createContext({tag: J, context: {name: `K5 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        const c = {J, id: r.contextId, u: {...u, admin: 'admin'}, name}; K.fact(`context-${prefix}`, {J, id: r.contextId}); return c;
    }
    /** What the request stores: its dates and marks, as text. */
    function dates(s, uname) {
        const cols = ['date_assigned', 'date_notified', 'date_reminded', 'date_confirmed', 'date_completed', 'date_considered', 'date_response_due', 'date_due', 'declined', 'request_resent', 'considered', 'step', 'quality', ...(isOMP ? [] : ['recommendation'])];
        const r = K.db(`select ${cols.map((x) => `ra.${x}`).join(', ')} from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${s.id} and u.username='${uname}'`).split('\n')[0].split('|');
        return Object.fromEntries(cols.map((x, i) => [x, r[i] || null]));
    }
    /** The dated line of the open window and what else it shows, without the fixed parts. */
    const brief5 = (r) => ({title: r.title, dated: r.lines.filter((x) => /^(Notified|Reminded|Confirmed|Completed|Assigned): /.test(x)), headings: r.headings, lines: r.lines, files: r.files, rec: r.rec && {picked: r.rec.picked, options: r.rec.options}, stars: r.stars, answers: r.answers.length, controls: r.controls});
    async function look5(a, name, label) { await open(a, name, 'menu'); const o = brief5(await read(a)); o.snap = (await snap(a, label)).name; o.left = await leave(a, 'cancel'); return o; }

    // ---- "Download Review Form" ----------------------------------------------------------
    let reader = null;
    async function pdfText(file) {
        try {
            if (!reader) { reader = await kit.launch(app, {record: false}); await reader.page.goto(app.url('/plugins/generic/pdfJsViewer/pdf.js/LICENSE')); }
            return await reader.page.evaluate(async (b64) => {
                const lib = await import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.mjs').catch(() => import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.js')); const P = lib.getDocument ? lib : window.pdfjsLib;
                P.GlobalWorkerOptions.workerSrc = `/plugins/generic/pdfJsViewer/pdf.js/build/pdf.worker.${lib.getDocument ? 'mjs' : 'js'}`;
                const doc = await P.getDocument({data: Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))}).promise; const out = [];
                for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(' '));
                return out.join(' ').replace(/\s+/g, ' ').trim();
            }, fs.readFileSync(file).toString('base64'));
        } catch (e) { return `unread: ${flat(e.message, 200)}`; }
    }
    const errorWindow = (a) => a.page.getByRole('dialog', {name: 'Error', exact: true});
    /** Press one entry in the open review window: the answer, the file and its content, or what opened instead. */
    async function dl(a, entry, keep) {
        const o = {entry}, t0 = Date.now(); const slog = kit.serverLog(app), from = slog.mark();
        await RW(a).getByRole('button', {name: /Download Review Form/}).click(); await a.page.getByRole('menuitem').first().waitFor({timeout: 10000});
        const items = (await a.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 80)); if (JSON.stringify(items) !== JSON.stringify(Object.values(ENTRIES))) o.items = items;
        const answer = a.page.waitForResponse((r) => /\/export-(pdf|xml)/.test(r.url()), {timeout: 60000}).catch(() => null);
        const arrived = a.page.waitForEvent('download', {timeout: 60000}).catch(() => null); const away = a.page.waitForURL(/\/exports\/\d+/, {timeout: 60000}).then(() => 'page').catch(() => new Promise(() => {})); // a download aborts the navigation: `arrived` settles that
        await a.page.getByRole('menuitem', {name: ENTRIES[entry], exact: true}).click();
        const r = await answer; o.answer = r && r.status(); if (r && !r.ok()) o.body = flat(await r.text().catch(() => null), 200);
        const f = r && r.ok() ? await Promise.race([arrived, away]) : await Promise.race([arrived, sleep(4000).then(() => null)]); await sleep(700); await idle(a.page).catch(() => {});
        if (f && f !== 'page') {
            o.file = f.suggestedFilename(); const p = await f.path(); const k = kit.outFile(`dl-${keep}-${entry}${path.extname(o.file)}`); fs.copyFileSync(p, k);
            if (/xml$/i.test(o.file)) { const x = fs.readFileSync(p, 'utf8'); o.anonymous = /<anonymous\s*\/>/.test(x); o.role = (x.match(/<role[^>]*>([^<]*)/) || [])[1]; o.date = (x.match(/iso-8601-date="([^"]*)"/) || [])[1]; o.day = ['day', 'month', 'year'].map((t) => (x.match(new RegExp(`<${t}>([^<]*)`)) || [])[1]).join('-'); o.meta = [...x.matchAll(/<custom-meta>\s*<meta-name>([^<]*)<\/meta-name>\s*(?:<meta-value>([^<]*)<\/meta-value>|<meta-value\s*\/>)/g)].map((m) => `${m[1]} = ${flat(m[2] || '', 300)}`); } else o.text = flat(await pdfText(p), 1800);
        } else {
            o.noFile = true; const s = await snap(a, `dl-${keep}-${entry}`); o.snap = s.name; o.notices = s.notices; o.url = a.page.url().replace(/^https?:\/\/[^/]+/, ''); o.page = f === 'page' ? flat(await a.page.locator('body').innerText().catch(() => null), 200) : undefined;
            const e = errorWindow(a); if (await e.count()) { o.error = flat(await e.last().innerText(), 300); o.errorButtons = await e.last().getByRole('button').allInnerTexts(); await e.last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(900); o.afterOk = {errorGone: !(await e.count()), windowOpen: await K.isOpenR(a)}; }
        }
        o.exports = a.since(t0).net.filter((x) => /export/.test(x.u)).map((x) => `${x.m} ${x.s} ${x.u.replace(/^.*\/api\/v1/, '')}`); const bad = slog.since(from, {only: `/${a.ctx}/`}).map((x) => flat(x, 260)).filter((x) => !/GET .*\/exports?\//.test(x)).slice(0, 5); if (bad.length) o.server = bad;
        await sleep(400); return o;
    }
    async function four(a, s, name, keep, {how = 'menu', order = Object.keys(ENTRIES)} = {}) {
        const o = {}; await K.openWf(a, s); await open(a, name, how);
        for (const e of order) { if (!(await K.isOpenR(a))) { await K.openWf(a, s); await open(a, name, how); } o[e] = await dl(a, e, keep); }
        return o;
    }
    const closeReader = async () => { if (reader) await reader.close().catch(() => {}); reader = null; };

    // ---- the reviewer ---------------------------------------------------------------------
    /** The wizard filled as far as step 3 and left with "Save for Later". */
    async function draft(c, k, s, {interests = null, author = null, priv = null, rec = null, file = null, fill = null} = {}) {
        const a = await K.wizard(c, k, s), w = a.w, o = {}; await sleep(500);
        if (interests) { await w.hasCompetingInterestsRadio.check(); await w.typeInto(w.competingInterestsBody, interests); } else if (await w.noCompetingInterestsRadio.count()) await w.noCompetingInterestsRadio.check();
        await w.accept(); await w.continueToStep3(); if (file) { await w.expectReviewerFilesSettled(); await w.uploadReviewerFile(file); }
        if (author) await w.typeComments(author); if (priv) await w.typePrivateComments(priv); if (fill) await fill(w); if (!isOMP && rec) await w.chooseRecommendation(rec);
        await w.saveForLater(); o.snap = (await snap(a, `draft-${k}`)).name; await a.page.reload(); await idle(a.page); await sleep(1500); const x = await snap(a, `draft-${k}-reloaded`); o.kept = x.name; if (!isOMP) o.rec = await a.page.locator('select#recommendation').evaluate((e) => (e.options[e.selectedIndex] || {}).text).catch(() => null);
        await a.close(); return o;
    }
    /** The list's line under each view and the request's own page, as the reviewer. */
    async function sees(c, k, s, label) {
        const a = await K.actor(c.u[k], c.J); const o = {list: {}};
        for (const v of ['reviewer-action-required', 'reviewer-assignments-completed', 'reviewer-assignments-declined']) { await a.page.goto('about:blank'); await a.page.goto(`/index.php/${c.J}/dashboard/reviewAssignments?currentViewId=${v}`); await idle(a.page); await sleep(700); o.list[v.replace(/^reviewer-(assignments-)?/, '')] = (await a.page.locator('main table tbody tr').filter({hasText: s.title}).allInnerTexts()).map((x) => flat(x, 240)); }
        await a.page.goto(`/index.php/${c.J}/reviewer/submission/${s.id}`); await idle(a.page); await sleep(1500); const x = await snap(a, `${label}-reviewer`); o.snap = x.name; o.page = flat(x.s.text && x.s.text.main, 900);
        o.tabs = await a.page.getByRole('tab').evaluateAll((e) => e.map((t) => `${t.getAttribute('aria-selected') === 'true' ? '*' : ''}${t.textContent.trim()}${t.getAttribute('aria-disabled') === 'true' ? ' [off]' : ''}`));
        o.buttons = await a.page.locator('main').getByRole('button').evaluateAll((e) => e.filter((b) => b.offsetParent && b.textContent.trim()).map((b) => `${b.textContent.trim().replace(/\s+/g, ' ')}${b.disabled || b.getAttribute('aria-disabled') === 'true' ? ' [off]' : ''}`)); o.decline = await a.page.getByRole('link', {name: 'Decline Review Request'}).count();
        await a.close(); return o;
    }
    const tasks = async (c, k, label) => { const t = await tasksOf(c.u[k], c.J, label); await t.a.close(); return t.rows; };
    /** Every mail of these accounts since a moment. */
    async function mailed(c, keys, since, wait = 4000) { await sleep(wait); const o = {}; for (const k of keys) o[k] = brief(await mails(mail(c.u[k]), since, {wait: 1000})).map((m) => m.subject); return o; }
    return {...K, D, part5: part, context5: context, ENTRIES, dates, brief5, look5, dl, four, closeReader, draft, sees, tasks, mailed, errorWindow, item};
};
