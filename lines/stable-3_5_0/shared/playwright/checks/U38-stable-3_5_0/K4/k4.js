// U38 "Submission activity log & notes" on stable-3_5_0, claim check chunk K4: the file lines of "Activity Log" (Rule 6),
// their "Download" (6a), a revision's two lines (6b), a cancelled revision (6c, register A6), the publication formats'
// lines {OMP} (Rule 11, retired OMP1); notes j, k, o, v6, v7, v8, v12, v13.
// Spec: lines/stable-3_5_0/docs/specs/U38-submission-activity-log-and-notes.md.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U38-stable-3_5_0), each app twice,
// PROBE_RUN=s1 then s2; PART picks the parts (comma list, default all), each seeds its own scratch context (tag prefix
// u38k4), so any can run alone and side by side through bin/par.sh:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U38-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=wording \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U38-stable-3_5_0/K4/k4.js
// No assertions: the script records, the reader judges. <part>-facts-<run>-<app>.json holds one key per step (a step that
// stopped has FAILED) and the snapshots each names. "adds" is what the act added to "Activity Log" › "History", newest
// first, "{User} | {Event}", "[>]" for a line with an arrow; "own" the same for the file's own "History". Every read of
// the log follows a fresh load of the workflow. A download is compared byte for byte with the fixtures ("is"). Steps of
// the upload wizard are a second apart, so that lines a person would see in order are not written in one second.
// Other scripts it needs: ../../U27-stable-3_5_0/K2 … K6/lib.js (bookkeeping) and the version's page objects.
//
//   wording  {OJS OMP} v6: a file uploaded with a new name on step 2, renamed, revised, revised with a new name, deleted;
//            the same upload and deletion by an assigned Section Editor and the file lines of the Author's own upload
//   download {OJS OMP} v7: a file revised twice, "Download" on every line here and in the file's "History", by the manager
//            and the Section Editor; the name in the list; a renamed file's; then the deletion
//   cancel   {OJS OMP} v8, A6: "Cancel" at steps 1, 2, 3, after a new name on step 2, after a second pick; the control
//   cancel2  {OJS OMP} A6: the Author's file (unrenamed, then renamed), a new upload cancelled, the Section Editor's and
//            the Author's own "Cancel"
//   galley   {OJS OPS} v6, v7, v8 on a galley: added with a new name, "Change File" twice, cancelled at each step, deleted
//   copy     v12: "Upload/Select Files" and the source deleted {OJS OMP}, "Select Files" of the send-to-review decision
//            {OJS OMP}, "Create New Version", a discussion with an uploaded and a picked file, then deleted
//   tick     "OK" in the two file windows on a file already listed: a discussion's "Select Files" with nothing touched, with a
//            picked file alone; "Upload/Select Files" with a file uploaded in it, then unticked and ticked {OJS OMP}
//   other    a dependent file {OJS OMP}; a format's file, its terms and approval {OMP}
//   formats  {OMP} v13: a format created, edited, approved, made available, and back, deleted; manager and Series Editor
const fs = require('fs');
const path = require('path');
const makeK6 = require('../../U27-stable-3_5_0/K6/lib');
const {forEachApp, loc} = require('../../../probe');

const ALL = ['wording', 'download', 'cancel', 'cancel2', 'galley', 'copy', 'tick', 'other', 'formats'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const L = makeK6(app);
    const {T, LINE, sleep, flat, idle, fact, sect, snap} = L;
    const pages = (f) => require(`${LINE}/shared/playwright/pages/${f}.js`);
    const own = (f) => require(`${LINE}/apps/${app.name}/playwright/pages/${f}.js`);
    const DIR = path.join(LINE, 'apps', app.name, 'playwright/fixtures/files');
    const fx = (f) => path.join(DIR, f);
    const FIX = Object.fromEntries(fs.readdirSync(DIR).map((f) => [f, fs.readFileSync(fx(f))]));
    const F = pages('SubmissionFilesPages');
    const {WorkflowPage} = pages('WorkflowPage');
    const [A, B, C] = isOPS ? ['preprint.pdf', 'not-an-image.txt', 'figure.png'] : ['article.pdf', 'notes.md', 'figure.png'];
    const KEY = isOPS ? 'workflow_5' : 'workflow_1';
    const HEAD = isOPS ? 'Discussions' : 'Pre-Review Discussions';
    const SUBMISSION = 'Submission Files', UPLOAD = 'Upload Submission File', GALLEY = 'Upload a File Ready for Publication';
    const part = async (name, fn) => { if (PARTS.includes(name)) await L.part(name, fn); };

    // ---- seeds ----------------------------------------------------------------------------------------------------
    const PEOPLE = {
        mg: ['Mona', 'Manager', ['manager']], se: ['Sean', 'Section', ['sectionEditor']], au: ['Ava', 'Author', ['author']],
        ...(isOPS ? {} : {rA: ['Rhea', 'Reviewer', ['externalReviewer']]}),
    };
    async function ctx(prefix, extra = {}) {
        const J = L.kit.tag(`u38k4${prefix}`), u = {}, name = {};
        const users = Object.entries(PEOPLE).map(([k, [g, f, roles]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles}; });
        const r = await app.api.createContext({tag: J, context: {name: `K4 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`}, users,
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...extra});
        fact(`context-${prefix}`, {J, id: r.contextId}); return {J, id: r.contextId, u, name};
    }
    const SE = (c) => [{username: c.u.se, role: 'sectionEditor'}];
    async function sub(c, key, spec = {}) {
        const r = await app.api.createSubmission({tag: `${c.J}${key}`, context: c.J, submitter: c.u.au, title: `Study ${key} ${c.J}`, participants: SE(c), ...spec});
        const s = {id: r.submissionId, rounds: r.reviewRounds || [], ctx: c.J}; fact(`seed-${key}`, s); return s;
    }

    // ---- the workflow, the log --------------------------------------------------------------------------------------
    const header = (a) => a.page.locator('[data-cy="sidemodal-header"]').first();
    const wf = (a) => a.page.getByRole('dialog').filter({has: a.page.locator('[data-cy="sidemodal-header"]')}).first();
    const top = (a) => a.page.locator('[role="dialog"]:visible').last();
    async function openWf(a, s, key = KEY, view = 'editorial') {
        await a.page.goto('about:blank');
        await a.page.goto(`/index.php/${s.ctx}/en/dashboard/${view}?workflowSubmissionId=${s.id}&workflowMenuKey=${key}`);
        await header(a).waitFor({timeout: T}); await idle(a.page); await sleep(500); await idle(a.page);
    }
    // CSS, not a role query: an open window above puts this one out of reach of roles.
    const logWin = (a) => a.page.locator('[role="dialog"]').filter({has: a.page.locator('.pkp_controllers_informationCenter')}).last();
    const readRows = (a) => logWin(a).locator('tr.gridRow').evaluateAll((trs) => trs.map((tr, i) => {
        const f = (td) => { if (!td) return ''; const c = td.cloneNode(true); c.querySelectorAll('script, a.show_extras, a.hide_extras').forEach((e) => e.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); };
        const td = [...tr.querySelectorAll(':scope > td')];
        return {i, date: f(td[0]), user: f(td[1]), event: f(td[2]), arrow: !!tr.querySelector('a.show_extras, a.hide_extras')};
    }));
    /** The window with its lines; a slow answer (the probe server takes one request at a time) gets a second opening. */
    async function openLog(a, s, key) {
        for (let k = 0; ; k++) {
            await openWf(a, s, key); await header(a).getByRole('button', {name: 'Activity Log', exact: true}).click();
            const ok = await logWin(a).locator('tr.gridRow').first().waitFor({timeout: 2 * T}).then(() => true).catch(() => false);
            if (ok) break; fact(`log-empty-${Date.now()}`, (await snap(a, 'log-empty')).name); if (k) throw new Error('"History" stayed empty twice');
        }
        await idle(a.page);
    }
    const line = (r) => `${r.user || '(empty)'} | ${r.event}${r.arrow ? ' [>]' : ''}`;
    const seen = {};
    /** The rows `now` holds that `id`'s last read did not, and the lines that lost their arrow. */
    function fresh(id, now) {
        const before = seen[id] || [], left = before.map((x) => `${x.user}|${x.event}`);
        const rows = [...now].reverse().filter((x) => { const at = left.indexOf(`${x.user}|${x.event}`); if (at < 0) return true; left.splice(at, 1); return false; }).reverse(); // from the oldest up: of two lines with one text the newer is the new one
        const count = (list, x) => list.filter((y) => y.event === x.event && y.user === x.user && y.arrow).length;
        const lost = [...new Set(before.filter((x) => x.arrow && count(now, x) < count(before, x)).map((x) => x.event))];
        seen[id] = now; return {rows, gone: left, lost};
    }
    /** What the log holds that it did not hold at the last read of this submission. */
    async function adds(a, s, label, {key} = {}) {
        await openLog(a, s, key); const f = fresh(s.id, await readRows(a));
        return {adds: f.rows.map(line), rows: f.rows, gone: f.gone, lostArrow: f.lost, snap: (await snap(a, label)).name};
    }
    const brief = (o) => { const {rows, ...x} = o; return x; };

    // ---- a download ---------------------------------------------------------------------------------------------------
    const same = (buf) => Object.keys(FIX).filter((k) => FIX[k].equals(buf)).join(' / ') || `none of the fixtures (${buf.length} bytes)`;
    /** Press `link` alone: the file that comes, or the page the browser lands on. */
    async function press(a, link, label) {
        const got = [], answers = [], onD = (d) => got.push(d), onP = (p) => p.on('download', onD), from = a.page.url();
        const onR = (r) => { if (/download-file|\/(view|download)\//.test(r.url())) answers.push(`${r.status()} ${r.url().replace(/^.*index\.php/, '').slice(0, 260)}`); };
        a.page.on('download', onD); a.page.context().on('page', onP); a.page.context().on('response', onR);
        await link.click();
        for (let k = 0; k < 48 && !got.length && a.page.url() === from; k++) await sleep(250);
        await sleep(600);
        a.page.off('download', onD); a.page.context().off('page', onP); a.page.context().off('response', onR);
        const o = {answers};
        if (got.length) { const d = got[0]; o.name = d.suggestedFilename(); o.is = same(fs.readFileSync(await d.path())); }
        if (a.page.url() !== from) { await idle(a.page); const x = await snap(a, `${label}-landed`); o.landed = {address: a.page.url().replace(/^.*index\.php/, ''), title: await a.page.title(), text: flat(await a.page.locator('body').innerText(), 300), snap: x.name}; }
        const others = a.page.context().pages().filter((p) => p !== a.page); if (others.length) { o.otherTabs = others.map((p) => p.url().replace(/^.*index\.php/, '').slice(0, 200)); for (const p of others) await p.close().catch(() => {}); }
        return o;
    }
    /** "Download" on the line at `i` of the window `open()` opens: opened afresh for each. */
    async function download(a, open, i, label) {
        await open(); const tr = logWin(a).locator('tr.gridRow').nth(i), t = tr.locator('a.show_extras').first();
        if (!(await t.count())) return 'no arrow';
        await t.click(); await sleep(400); const under = tr.locator('xpath=following-sibling::tr[1]'), links = (await under.locator('a:visible').allInnerTexts()).map((x) => flat(x, 40));
        const link = under.getByRole('link', {name: /Download/}).first(); await loc(a.page, 'a "History" file line\'s "Download"', link);
        return {links, ...(await press(a, link, label))};
    }
    /** "Download" on every line whose event matches `re`, in the open window's order. */
    async function downloads(a, open, re, label) {
        await open(); const rows = (await readRows(a)).filter((r) => re.test(r.event)), o = [];
        for (const r of rows) o.push({event: r.event, download: r.arrow ? await download(a, open, r.i, `${label}-${r.i}`) : 'no arrow'});
        return o;
    }

    // ---- files --------------------------------------------------------------------------------------------------------
    const frame = (a, s) => new WorkflowPage(a.page, s.ctx, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {});
    const list = (a, s, title = SUBMISSION) => new F.FileList(a.page, frame(a, s), title);
    const wizard = (a, title) => new F.UploadWizard(a.page, title);
    const pace = () => sleep(1300);
    /** Step 1 (a new file, or a revision of `revise`), then on to step `to`; `name` typed on step 2, `swap` a second pick. */
    async function walk(a, w, {revise, file, to = 3, name, swap} = {}) {
        await w.expectOpen();
        if (revise) await w.chooseRevision(revise); else if (await w.componentSelect().count() && await w.componentSelect().isEnabled()) await w.componentSelect().selectOption({index: 1});
        await w.attach(fx(file), file); await pace();
        if (swap) { const [ch] = await Promise.all([a.page.waitForEvent('filechooser', {timeout: 8000}).catch(() => null), w.changeFileButton().click()]); if (ch) await ch.setFiles(fx(swap)); else await w.fileInput().setInputFiles(fx(swap)); await w.uploadBox().getByText(swap).first().waitFor({timeout: T}); await idle(a.page); await pace(); }
        if (to >= 2) { await w.continueTo(F.WIZARD_STEPS[1]); if (name) await w.nameBox().fill(name); await pace(); }
        if (to >= 3) { await w.continueTo(F.WIZARD_STEPS[2]); await pace(); }
    }
    async function upload(a, s, opt, {key = KEY, title = SUBMISSION, win = UPLOAD} = {}) {
        await openWf(a, s, key); await list(a, s, title).uploadButton().click(); const w = wizard(a, win); await walk(a, w, opt); await w.complete(); await sleep(900);
    }
    /** "Cancel" alone: the server's answer, whether the window went, a second press when it stayed. */
    async function cancel(a, w, label) {
        const o = {}, t0 = Date.now(); const answer = a.page.waitForResponse((r) => r.url().includes('cancel-file-upload'), {timeout: 10000}).catch(() => null);
        o.links = (await w.dialog().locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
        await loc(a.page, 'the upload wizard\'s "Cancel"', w.cancelLink()); await w.cancelLink().click(); const r = await answer; o.answer = r ? `${r.status()} ${flat(await r.text().catch(() => ''), 160)}` : 'no request';
        await w.dialog().waitFor({state: 'detached', timeout: 5000}).catch(() => {}); o.open = await w.dialog().count() > 0; const x = await snap(a, `${label}-cancelled`); o.notices = x.notices; o.snap = x.name; o.asked = a.since(t0).dialogs;
        if (o.open) { await w.cancelLink().click(); await sleep(2500); o.openAfterSecond = await w.dialog().count() > 0; o.snapSecond = (await snap(a, `${label}-cancelled-twice`)).name; }
        await sleep(900); return o;
    }
    /** The file's own "History": opened from the list's row. */
    const openOwn = (a, s, name, {key = KEY, title = SUBMISSION} = {}) => async () => {
        await openWf(a, s, key); const l = list(a, s, title); await l.choose(l.row(name), 'More Information'); const i = new F.InformationCenter(a.page, name); await i.expectOpen(); await i.expectHistoryLoaded();
    };
    async function ownAdds(a, s, name, label, opt) {
        await openOwn(a, s, name, opt)(); const f = fresh(`${s.id}-own`, await readRows(a)); return {own: f.rows.map(line), snap: (await snap(a, label)).name};
    }
    const names = async (a, s, key = KEY, title = SUBMISSION) => { await openWf(a, s, key); await list(a, s, title).table().waitFor({timeout: T}); return list(a, s, title).names(); };
    async function edit(a, s, name, to) { await openWf(a, s); const l = list(a, s); await l.choose(l.row(name), 'Edit'); const e = new F.EditFileWindow(a.page); await e.expectOpen(); await e.nameBox().fill(to); await e.save(); await sleep(900); }
    async function remove(a, s, name, {key = KEY, title = SUBMISSION} = {}) { await openWf(a, s, key); const l = list(a, s, title); await l.choose(l.row(name), 'Delete'); const r = await new F.DeleteFileDialog(a.page).confirm(); await sleep(900); return r.status(); }

    // =================================================================================================================
    if (!isOPS) await part('wording', async () => {
        const c = await ctx('w'), s = await sub(c, 'word', {files: [{file: 'not-an-image.txt'}]}), m = await L.actor(c.u.mg, c.J), se = await L.actor(c.u.se, c.J);
        const log = async (o, label) => Object.assign(o, brief(await adds(m, s, label)));
        await sect('before', async (o) => { await log(o, 'log-before'); o.names = await names(m, s); });
        await sect('uploaded', async (o) => { await upload(m, s, {file: A, name: 'First name'}); await log(o, 'log-uploaded'); o.names = await names(m, s); o.own = await ownAdds(m, s, 'First name', 'own-uploaded'); });
        await sect('renamed', async (o) => { await edit(m, s, 'First name', 'Second name'); await log(o, 'log-renamed'); o.names = await names(m, s); o.own = await ownAdds(m, s, 'Second name', 'own-renamed'); });
        await sect('saved-unchanged', async (o) => { await openWf(m, s); const l = list(m, s); await l.choose(l.row('Second name'), 'Edit'); const e = new F.EditFileWindow(m.page); await e.expectOpen(); await e.save(); await sleep(900); await log(o, 'log-saved-unchanged'); });
        await sect('revised', async (o) => { await upload(m, s, {revise: 'Second name', file: B}); await log(o, 'log-revised'); o.names = await names(m, s); o.own = await ownAdds(m, s, B, 'own-revised'); });
        await sect('revised-named', async (o) => { await upload(m, s, {revise: B, file: C, name: 'Third name'}); await log(o, 'log-revised-named'); o.names = await names(m, s); });
        await sect('downloads', async (o) => { o.lines = await downloads(m, () => openLog(m, s), /First name|Second name|Third name|article\.pdf|notes\.md|figure\.png/, 'dl'); });
        await sect('deleted', async (o) => { o.status = await remove(m, s, 'Third name'); await log(o, 'log-deleted'); o.names = await names(m, s); });
        await sect('section-editor', async (o) => { await upload(se, s, {file: C}); await log(o, 'log-se-uploaded'); o.removed = await remove(se, s, C); o.after = brief(await adds(m, s, 'log-se-deleted')); });
    });

    // =================================================================================================================
    if (!isOPS) await part('download', async () => {
        const c = await ctx('d'), s = await sub(c, 'down'), m = await L.actor(c.u.mg, c.J), se = await L.actor(c.u.se, c.J), RE = /article\.pdf|notes\.md|figure\.png/;
        await adds(m, s, 'log-before');
        await sect('uploaded', async (o) => { await upload(m, s, {file: A}); Object.assign(o, brief(await adds(m, s, 'log-uploaded'))); o.own = await ownAdds(m, s, A, 'own-uploaded'); });
        await sect('revised', async (o) => { await upload(m, s, {revise: A, file: B}); Object.assign(o, brief(await adds(m, s, 'log-revised'))); o.own = await ownAdds(m, s, B, 'own-revised'); });
        await sect('downloads-after-one', async (o) => { o.log = await downloads(m, () => openLog(m, s), RE, 'dl1'); });
        await sect('revised-again', async (o) => { await upload(m, s, {revise: B, file: C}); Object.assign(o, brief(await adds(m, s, 'log-revised-again'))); o.own = await ownAdds(m, s, C, 'own-revised-again'); });
        await sect('downloads', async (o) => { o.log = await downloads(m, () => openLog(m, s), RE, 'dl2'); o.own = await downloads(m, openOwn(m, s, C), RE, 'dl2-own'); });
        await sect('list-name', async (o) => { await openWf(m, s); const l = list(m, s); o.download = await press(m, l.nameLink(l.row(C)), 'list-name'); });
        await sect('section-editor', async (o) => { o.log = await downloads(se, () => openLog(se, s), RE, 'dl-se'); });
        await sect('one-after-another', async (o) => { // several "Download"s in one open window, at a person's pace
            const errs = []; m.page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160))); await openLog(m, s); const rows = (await readRows(m)).filter((r) => r.arrow && RE.test(r.event)); o.presses = [];
            for (const r of rows) { const tr = logWin(m).locator('tr.gridRow').filter({hasText: r.event}).first(), before = errs.length; await tr.locator('a.show_extras').first().click(); await sleep(800); const d = m.page.waitForEvent('download', {timeout: 8000}).catch(() => null); await tr.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: /Download/}).first().click(); const x = await d; await sleep(2600); o.presses.push({event: r.event, file: x && x.suggestedFilename(), errors: errs.slice(before), rowsNow: await logWin(m).locator('tr.gridRow').count()}); }
            o.snap = (await snap(m, 'one-after-another')).name;
        });
        await sect('deleted', async (o) => { o.status = await remove(m, s, C); Object.assign(o, brief(await adds(m, s, 'log-deleted'))); o.lines = seen[s.id].filter((r) => RE.test(r.event)).map(line); });
    });

    // =================================================================================================================
    /** One cancelled revision on a workflow list: the window, the list twice, both logs, every new line's "Download". */
    async function cancelled(m, a, s, o, name, opt, label, {ownToo = true} = {}) {
        await openWf(a, s); await list(a, s).uploadButton().click(); const w = wizard(a, UPLOAD); await walk(a, w, {revise: name, ...opt}); o.cancel = await cancel(a, w, label);
        o.namesSamePage = await list(a, s).names().catch(() => null); o.namesReloaded = await names(a, s);
        const x = await adds(m, s, `log-${label}`); Object.assign(o, brief(x)); o.downloads = [];
        for (const r of x.rows) o.downloads.push({event: r.event, download: r.arrow ? await download(m, () => openLog(m, s), r.i, `${label}-dl-${r.i}`) : 'no arrow'});
        if (ownToo) { const at = o.namesReloaded.includes(name) ? name : o.namesReloaded[0]; o.own = await ownAdds(m, s, at, `own-${label}`); }
        await openWf(m, s); const l = list(m, s); if (await l.row(name).count()) o.listDownload = await press(m, l.nameLink(l.row(name)), `${label}-list`);
    }
    if (!isOPS) await part('cancel', async () => {
        const c = await ctx('c'), s = await sub(c, 'cancel'), m = await L.actor(c.u.mg, c.J);
        await sect('uploaded', async (o) => { await upload(m, s, {file: A}); await adds(m, s, 'log-uploaded'); o.own = await ownAdds(m, s, A, 'own-uploaded'); });
        await sect('step1', async (o) => { await cancelled(m, m, s, o, A, {file: B, to: 1}, 'step1'); });
        await sect('step2', async (o) => { await cancelled(m, m, s, o, A, {file: B, to: 2}, 'step2'); });
        await sect('step3', async (o) => { await cancelled(m, m, s, o, A, {file: B, to: 3}, 'step3'); });
        await sect('step3-named', async (o) => { await cancelled(m, m, s, o, A, {file: C, to: 3, name: 'Typed name'}, 'step3-named'); });
        await sect('second-pick', async (o) => { await cancelled(m, m, s, o, A, {file: B, swap: C, to: 1}, 'second-pick'); });
        await sect('own-history-downloads', async (o) => { o.lines = await downloads(m, openOwn(m, s, A), /./, 'own-dl'); });
        await sect('control', async (o) => { await upload(m, s, {revise: A, file: B}); const x = await adds(m, s, 'log-control'); Object.assign(o, brief(x)); const r = x.rows.find((y) => y.arrow); if (r) o.download = await download(m, () => openLog(m, s), r.i, 'control-dl'); o.names = await names(m, s); });
    });
    if (!isOPS) await part('cancel2', async () => {
        const c = await ctx('k'), m = await L.actor(c.u.mg, c.J), se = await L.actor(c.u.se, c.J);
        const s = await sub(c, 'auth', {files: [{file: A}]}); await adds(m, s, 'log-before');
        await sect('authors-file', async (o) => { await ownAdds(m, s, A, 'own-before'); await cancelled(m, m, s, o, A, {file: B, to: 2}, 'authors-file'); });
        await sect('section-editor', async (o) => { await cancelled(m, se, s, o, A, {file: B, to: 3}, 'section-editor'); });
        await sect('renamed', async (o) => { await edit(m, s, A, 'New name'); o.edited = brief(await adds(m, s, 'log-edited')); await cancelled(m, m, s, o, 'New name', {file: B, to: 2}, 'renamed'); });
        for (const to of [1, 3]) await sect(`new-upload-${to}`, async (o) => {
            const n = await sub(c, `new${to}`); await adds(m, n, `log-new${to}-before`); o.before = await names(m, n); await openWf(m, n); await list(m, n).uploadButton().click(); const w = wizard(m, UPLOAD); await walk(m, w, {file: A, to}); o.cancel = await cancel(m, w, `new-${to}`);
            o.names = await names(m, n); Object.assign(o, brief(await adds(m, n, `log-new${to}`)));
        });
        await sect('author', async (o) => { // the Author cancels a revision of their own upload in a review round
            const r = await sub(c, 'round', {decisions: L.SEND, reviewRounds: [{reviewers: [{username: c.u.rA, status: 'completed'}]}]}), round = r.rounds[0], key = `workflow_${round.stageId}_${round.id}`; await adds(m, r, 'log-round-before', {key});
            const a = await L.actor(c.u.se, c.J), D = own('DecisionWizardPages'); void D; await openWf(a, r, key); await wf(a).getByRole('button', {name: 'Request Revisions', exact: true}).first().click(); await sleep(1200); await idle(a.page);
            const w0 = top(a); await w0.locator('input[type=radio]').first().check({force: true}); await w0.getByRole('button', {name: 'Next', exact: true}).first().click(); await a.page.waitForURL(/decision\/record/, {timeout: T}); const rec = a.page.getByRole('button', {name: 'Record Decision', exact: true}).first();
            for (let i = 0; i < 6; i++) { await a.page.locator('main h1').first().waitFor({timeout: T}); await idle(a.page); await sleep(900); if (await rec.isVisible().catch(() => false)) break; await a.page.getByRole('button', {name: 'Continue', exact: true}).first().click(); } await rec.click(); await a.page.getByRole('link', {name: /View (Submission|All)/}).first().waitFor({timeout: 60000}); await adds(m, r, 'log-round-revisions', {key});
            const u = await L.actor(c.u.au, c.J); const start = async () => { await openWf(u, r, key, 'mySubmissions'); await sleep(900); o.authorView = (await snap(u, 'author-round')).name; await u.page.getByRole('button', {name: /^Upload( File| revisions)?$/i}).first().click(); const d = u.page.getByRole('dialog').filter({has: u.page.locator('div[id^="fileUploadWizard"]')}).last(); await d.locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T}); await idle(u.page); return wizard(u, flat(await d.locator('h1').first().innerText(), 80)); };
            let w = await start(); o.title = w.title; await walk(u, w, {file: A}); await w.complete(); await sleep(900); o.uploaded = brief(await adds(m, r, 'log-round-uploaded', {key}));
            w = await start(); await walk(u, w, {revise: A, file: B, to: 3}); o.cancel = await cancel(u, w, 'author'); const x = await adds(m, r, 'log-round-cancelled', {key}); Object.assign(o, brief(x)); o.downloads = [];
            for (const y of x.rows) o.downloads.push({event: y.event, download: y.arrow ? await download(m, () => openLog(m, r, key), y.i, `author-dl-${y.i}`) : 'no arrow'}); await openWf(u, r, key, 'mySubmissions'); o.after = (await snap(u, 'author-round-after')).name;
        });
    });

    // =================================================================================================================
    if (!isOMP) await part('galley', async () => {
        const c = await ctx('g'), s = await sub(c, 'galley', isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}), {GalleyManager} = pages('GalleysPages'), m = await L.actor(c.u.mg, c.J), P5 = {key: 'workflow_5'};
        const gm = (a) => new GalleyManager(a.page, frame(a, s));
        const go = async (a) => { await openWf(a, s, 'workflow_5'); await frame(a, s).selectPage('Galleys'); await gm(a).table().waitFor({timeout: T}); await sleep(900); await idle(a.page); };
        const change = async (a, opt) => { await go(a); await gm(a).choose('PDF', 'Change File'); const w = wizard(a, GALLEY); await walk(a, w, opt); return w; };
        const add = async (a, label, opt) => { await a.page.locator('[data-cy="galley-manager"]').getByRole('button', {name: 'Add galley', exact: true}).click(); const f = a.page.locator('form[id$="GalleyForm"]').last(); await f.locator('[name="label"]').waitFor({timeout: T}); await idle(a.page); await sleep(500); await f.locator('[name="label"]').fill(label); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const w = wizard(a, GALLEY); await walk(a, w, opt); await w.complete(); await sleep(900); };
        await sect('before', async (o) => { Object.assign(o, brief(await adds(m, s, 'log-before', P5))); });
        await sect('added', async (o) => { await go(m); o.page = (await snap(m, 'galleys-empty')).name; await add(m, 'PDF', {file: A, name: 'First name'}); Object.assign(o, brief(await adds(m, s, 'log-added', P5))); await go(m); await gm(m).row('PDF').locator('button').filter({visible: true}).last().click(); await sleep(400); o.menu = (await m.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40)); o.menuSnap = (await snap(m, 'galley-menu')).name; });
        await sect('label-edited', async (o) => { await go(m); await gm(m).choose('PDF', 'Edit'); await sleep(1500); await idle(m.page); const f = m.page.locator('form[id$="GalleyForm"]').last(); await f.locator('[name="label"]').waitFor({timeout: T}); o.window = flat(await top(m).innerText(), 300); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await sleep(1800); await idle(m.page); Object.assign(o, brief(await adds(m, s, 'log-label-edited', P5))); });
        await sect('changed', async (o) => { const w = await change(m, {file: B}); await w.complete(); await sleep(900); Object.assign(o, brief(await adds(m, s, 'log-changed', P5))); });
        await sect('changed-again', async (o) => { const w = await change(m, {file: C}); await w.complete(); await sleep(900); Object.assign(o, brief(await adds(m, s, 'log-changed-again', P5))); });
        const RE = /First name|preprint\.pdf|article\.pdf|not-an-image\.txt|notes\.md|figure\.png|replacement\.pdf/;
        const link = async (label) => { await go(m); const l = gm(m).row('PDF').locator('a').first(); return (await l.count()) ? {text: flat(await l.innerText(), 60), href: flat(await l.getAttribute('href'), 200), ...(await press(m, l, label))} : 'no link'; };
        await sect('downloads', async (o) => { o.lines = await downloads(m, () => openLog(m, s, 'workflow_5'), RE, 'dl'); o.listLink = await link('galley-link'); });
        for (const [k, opt] of [['step1', {to: 1}], ['step2', {to: 2}], ['step3', {to: 3}], ['step3-named', {to: 3, name: 'Typed name'}]]) await sect(k, async (o) => {
            const w = await change(m, {file: 'replacement.pdf', ...opt}); o.cancel = await cancel(m, w, k); const x = await adds(m, s, `log-${k}`, P5); Object.assign(o, brief(x)); o.downloads = []; for (const r of x.rows) o.downloads.push({event: r.event, download: r.arrow ? await download(m, () => openLog(m, s, 'workflow_5'), r.i, `${k}-dl-${r.i}`) : 'no arrow'}); o.listLink = await link(`${k}-link`);
        });
        await sect('section-editor', async (o) => { const se = await L.actor(c.u.se, c.J); const w = await change(se, {file: B, to: 2}); o.cancel = await cancel(se, w, 'section-editor'); Object.assign(o, brief(await adds(m, s, 'log-section-editor', P5))); o.listLink = await link('se-link'); });
        if (isOPS) await sect('author', async (o) => { // the Author's own galley, added, then "Change File" cancelled
            const t = await sub(c, 'authgalley'), u = await L.actor(c.u.au, c.J), g = new GalleyManager(u.page, frame(u, t)); await adds(m, t, 'log-author-before', P5);
            const goA = async () => { await openWf(u, t, 'workflow_5', 'mySubmissions'); await frame(u, t).selectPage('Galleys'); await g.table().waitFor({timeout: T}); await sleep(900); await idle(u.page); };
            await goA(); o.page = (await snap(u, 'author-galleys')).name; await add(u, 'PDF', {file: A}); o.added = brief(await adds(m, t, 'log-author-added', P5)); await goA(); await g.choose('PDF', 'Change File'); const w = wizard(u, GALLEY); await walk(u, w, {file: B, to: 3}); o.cancel = await cancel(u, w, 'author'); const x = await adds(m, t, 'log-author-cancelled', P5); Object.assign(o, brief(x)); o.downloads = []; for (const r of x.rows) o.downloads.push({event: r.event, download: r.arrow ? await download(m, () => openLog(m, t, 'workflow_5'), r.i, `author-dl-${r.i}`) : 'no arrow'});
        });
        await sect('deleted', async (o) => { await go(m); await gm(m).deleteGalley('PDF'); await sleep(900); Object.assign(o, brief(await adds(m, s, 'log-deleted', P5))); o.lines = seen[s.id].filter((r) => RE.test(r.event)).map(line); });
    });

    // =================================================================================================================
    await part('copy', async () => {
        const c = await ctx('y', isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), m = await L.actor(c.u.mg, c.J), two = {files: [{file: A}, {file: B}, {file: C}]};
        if (!isOPS) {
            await sect('select-files', async (o) => {
                const s = await sub(c, 'sel', {...two, decisions: ['skipExternalReview']}), K = {key: 'workflow_4'}; await adds(m, s, 'log-sel-before', K); await openWf(m, s, 'workflow_4'); const w = await new F.SelectFilesWindow(m.page).openFrom(list(m, s, 'Draft Files')); await w.showAllStages(); o.window = (await snap(m, 'sel-window')).name; await w.tick(A, 'Submission'); await w.tick(B, 'Submission'); await w.ok(); await sleep(900);
                const x = await adds(m, s, 'log-sel', K); Object.assign(o, brief(x)); o.names = await names(m, s, 'workflow_4', 'Draft Files'); o.downloads = await downloads(m, () => openLog(m, s, 'workflow_4'), /article\.pdf|notes\.md/, 'sel-dl');
                o.sourceDeleted = {status: await remove(m, s, A), ...brief(await adds(m, s, 'log-sel-source-deleted', K))}; o.draftsAfter = await names(m, s, 'workflow_4', 'Draft Files'); o.lines = seen[s.id].filter((r) => /article\.pdf/.test(r.event)).map(line);
            });
            for (const button of isOJS ? ['Send for Review'] : ['Send to Internal Review', 'Send to External Review']) await sect(`decision ${button}`, async (o) => {
                const s = await sub(c, `dec${button.replace(/\W/g, '').toLowerCase()}`, two); await adds(m, s, 'log-dec-before'); await openWf(m, s); await wf(m).getByRole('button', {name: button, exact: true}).first().click(); await m.page.waitForURL(/decision\/record/, {timeout: T}); const rec = m.page.getByRole('button', {name: 'Record Decision', exact: true}).first(); o.pages = [];
                for (let i = 0; i < 6; i++) {
                    await m.page.locator('main h1').first().waitFor({timeout: T}); await idle(m.page); await sleep(900); const items = m.page.locator('.selectSubmissionFileListItem:visible'); if (await items.count()) { o.arrive = await items.evaluateAll((e) => e.map((x) => `${x.querySelector('input').checked ? '[x]' : '[ ]'} ${x.innerText.replace(/\s+/g, ' ').trim()}`)); for (const f of [A, B]) await items.filter({hasText: f}).locator('input').first().check({force: true}); await items.filter({hasText: C}).locator('input').first().uncheck({force: true}); o.left = await items.evaluateAll((e) => e.map((x) => `${x.querySelector('input').checked ? '[x]' : '[ ]'} ${x.innerText.replace(/\s+/g, ' ').trim()}`)); }
                    o.pages.push((await snap(m, `dec-page${i + 1}`)).name); if (await rec.isVisible().catch(() => false)) break; await m.page.getByRole('button', {name: 'Continue', exact: true}).first().click();
                }
                await rec.click(); await m.page.getByRole('link', {name: /View (Submission|All)/}).first().waitFor({timeout: 60000}); await sleep(900); Object.assign(o, brief(await adds(m, s, 'log-dec')));
            });
        }
        await sect('version', async (o) => {
            const s = await sub(c, 'ver', {published: true, ...(isOMP ? {publicationFormats: [{name: 'PDF', file: A}]} : {galleys: [{label: 'PDF', file: A}]})}), K = {key: 'workflow_5'}, f = frame(m, s); o.before = brief(await adds(m, s, 'log-ver-before', K)); await openWf(m, s, 'workflow_5'); await f.selectPage('Title & Abstract'); await f.createNewVersion(); await sleep(1500); const x = await adds(m, s, 'log-ver', K); Object.assign(o, brief(x));
            o.downloads = []; for (const r of x.rows.filter((y) => y.arrow)) o.downloads.push({event: r.event, download: await download(m, () => openLog(m, s, 'workflow_5'), r.i, `ver-dl-${r.i}`)});
        });
        await sect('discussion', async (o) => {
            const s = await sub(c, 'disc', isOPS ? {galleys: [{label: 'PDF', file: A}]} : {files: [{file: A}]}), d = new (pages('TasksDiscussionsPages').DiscussionList)(m.page, c.J, {heading: HEAD}), W = 'Read these files'; await adds(m, s, 'log-disc-before');
            await d.gotoEditorial(s.id, KEY); const f = await d.openAdd(); await f.subject().fill(W); await f.message.type('Please read the attached files.'); await f.tick(c.name.au); await f.files.upload(fx(C), C); await sleep(1300);
            await f.files.offer('Select Files').click(); const q = m.page.getByRole('dialog').filter({has: m.page.locator('form#manageQueryNoteFilesForm')}).last(); await q.locator('form#manageQueryNoteFilesForm').waitFor({timeout: T}); await sleep(1500); await idle(m.page); const rows = q.locator('tr.gridRow').filter({has: m.page.locator('input[type="checkbox"]')}); o.offered = (await rows.allInnerTexts()).map((x) => flat(x, 80)); const all = q.getByRole('checkbox', {name: /all accessible workflow stages/}); o.allStages = await all.count(); if (o.allStages) { await all.check(); await sleep(1500); await idle(m.page); o.offeredAll = (await rows.allInnerTexts()).map((x) => flat(x, 80)); } o.window = (await snap(m, 'disc-select')).name;
            const box = rows.filter({hasText: A}).locator('input[type="checkbox"]').first(); if (await box.count()) await box.check({force: true}); await q.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(m.page); o.attached = (await f.files.rows().allInnerTexts()).map((x) => flat(x, 80)); o.filled = (await snap(m, 'disc-filled')).name; await f.okExpectSaved(); await sleep(900);
            const x = await adds(m, s, 'log-disc'); Object.assign(o, brief(x)); o.downloads = []; for (const r of x.rows.filter((y) => y.arrow && /uploaded/.test(y.event))) o.downloads.push({event: r.event, download: await download(m, () => openLog(m, s), r.i, `disc-dl-${r.i}`)});
            await d.gotoEditorial(s.id, KEY); const del = await d.pressDelete(W); await del.ok('delete-query'); await sleep(900); o.deleted = brief(await adds(m, s, 'log-disc-deleted')); o.linesAfter = seen[s.id].filter((r) => /uploaded for file/.test(r.event)).map(line);
        });
    });

    // =================================================================================================================
    await part('tick', async () => {
        const c = await ctx('t'), m = await L.actor(c.u.mg, c.J);
        const boxes = (w) => w.locator('tr.gridRow').filter({has: m.page.locator('input[type="checkbox"]')}).evaluateAll((e) => e.map((r) => `${r.querySelector('input[type=checkbox]').checked ? '[x]' : '[ ]'} ${r.innerText.replace(/\s+/g, ' ').trim()}`));
        const pick = () => m.page.getByRole('dialog').filter({has: m.page.locator('form#manageQueryNoteFilesForm')}).last();
        for (const how of isOPS ? ['plain', 'opened'] : ['plain', 'opened', 'picked']) await sect(`discussion ${how}`, async (o) => {
            const s = await sub(c, how, isOPS ? {} : {files: [{file: A}]}), d = new (pages('TasksDiscussionsPages').DiscussionList)(m.page, c.J, {heading: HEAD}); await adds(m, s, `log-${how}-before`);
            await d.gotoEditorial(s.id, KEY); const f = await d.openAdd(); await f.subject().fill('Files'); await f.message.type('See the file.'); await f.tick(c.name.au); if (how !== 'picked') { await f.files.upload(fx(C), C); await sleep(1300); }
            if (how !== 'plain') { await f.files.offer('Select Files').click(); await pick().locator('form#manageQueryNoteFilesForm').waitFor({timeout: T}); await sleep(1500); await idle(m.page); o.arrive = await boxes(pick()); if (how === 'picked') await pick().locator('tr.gridRow').filter({hasText: A}).locator('input[type="checkbox"]').first().check({force: true}); o.left = await boxes(pick()); o.window = (await snap(m, `${how}-select`)).name; await pick().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(m.page); }
            o.attached = (await f.files.rows().allInnerTexts()).map((x) => flat(x, 80)); await f.okExpectSaved(); await sleep(900); Object.assign(o, brief(await adds(m, s, `log-${how}`)));
        });
        if (!isOPS) {
            const s = await sub(c, 'list', {decisions: ['skipExternalReview']}), K = {key: 'workflow_4'}, w = new F.SelectFilesWindow(m.page); await adds(m, s, 'log-list-before', K);
            const step = (k, fn) => sect(`list ${k}`, async (o) => { await openWf(m, s, 'workflow_4'); await w.openFrom(list(m, s, 'Draft Files')); await sleep(900); o.arrive = await boxes(w.dialog()); await fn(o); await sleep(900); o.left = await boxes(w.dialog()); o.window = (await snap(m, `list-${k}`)).name; await w.ok(); await sleep(900); o.names = await names(m, s, 'workflow_4', 'Draft Files'); Object.assign(o, brief(await adds(m, s, `log-list-${k}`, K))); });
            const box = () => w.dialog().locator('tr.gridRow').filter({hasText: C}).locator('input[type="checkbox"]').first();
            await step('uploaded', async (o) => { await w.dialog().locator('a:visible').filter({hasText: /^\s*Upload File\s*$/}).first().click(); const d = m.page.getByRole('dialog').filter({has: m.page.locator('div[id^="fileUploadWizard"]')}).last(); await d.locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T}); await idle(m.page); o.title = flat(await d.locator('h1').first().innerText(), 80); const z = wizard(m, o.title); await walk(m, z, {file: C}); await z.complete(); await sleep(1500); await idle(m.page); });
            await step('untouched', async () => {});
            await step('unticked', async () => { await box().uncheck({force: true}); });
            await step('ticked', async () => { await box().check({force: true}); });
        }
    });

    // =================================================================================================================
    if (!isOPS) await part('other', async () => {
        const c = await ctx('o'), m = await L.actor(c.u.mg, c.J);
        await sect('dependent', async (o) => {
            const s = await sub(c, 'dep', {files: [{file: 'article.html'}]}); await adds(m, s, 'log-dep-before'); await openWf(m, s); const l = list(m, s); await l.choose(l.row('article.html'), 'Edit'); const e = new F.EditFileWindow(m.page); await e.expectOpen(); await e.dependentUploadLink().click(); const w = wizard(m, 'Upload a Dependent File'); await walk(m, w, {file: C}); await w.complete(); await sleep(900); o.window = (await snap(m, 'dep-window')).name;
            const x = await adds(m, s, 'log-dep'); Object.assign(o, brief(x)); o.downloads = []; for (const r of x.rows.filter((y) => y.arrow)) o.downloads.push({event: r.event, download: await download(m, () => openLog(m, s), r.i, `dep-dl-${r.i}`)});
            o.parentDeleted = {status: await remove(m, s, 'article.html'), ...brief(await adds(m, s, 'log-dep-parent-deleted'))};
        });
        if (isOMP) {
            const X = own('PublicationFormatPages'), s = await sub(c, 'fmt', {decisions: ['skipExternalReview', 'sendToProduction'], publicationFormats: [{name: 'EPUB'}]}), f = new X.PublicationFormatsPage(m.page, c.J), K = {key: 'workflow_5'}, go = async () => { await openWf(m, s, 'workflow_5'); await f.frame.selectPage('Publication Formats'); await sleep(1500); await idle(m.page); }; await adds(m, s, 'log-fmt-before', K);
            const step = (k, fn) => sect(`format-file ${k}`, async (o) => { await go(); await fn(o); await sleep(1200); await idle(m.page); Object.assign(o, brief(await adds(m, s, `log-fmt-${k}`, K))); });
            await step('uploaded', async () => { await f.uploadWithChangeFile('EPUB', fx(A)); });
            await step('terms', async (o) => { const t = await f.openTerms('EPUB', A); o.window = (await snap(m, 'fmt-terms')).name; await t.radio('openAccess').check(); await t.saveButton().click(); await t.dialog().waitFor({state: 'detached', timeout: T}); });
            const ok = (link) => async (o) => { await f.fileRow('EPUB', A).locator('a').filter({hasText: new RegExp(`^\\s*${link}\\s*$`)}).first().click(); const d = top(m); await d.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await idle(m.page); o.asks = flat(await d.innerText(), 240); await d.getByRole('button', {name: 'OK', exact: true}).click(); };
            await step('approved', ok('Awaiting Approval')); await step('unapproved', ok('Approved'));
            await step('format-deleted', async () => { const d = await f.openDelete('EPUB'); await d.ok(); }); await sect('format-file lines', async (o) => { o.lines = seen[s.id].filter((r) => /article\.pdf|EPUB/.test(r.event)).map(line); });
        }
    });

    // =================================================================================================================
    if (isOMP) await part('formats', async () => {
        const c = await ctx('f'), X = own('PublicationFormatPages'), m = await L.actor(c.u.mg, c.J), K = {key: 'workflow_5'};
        for (const who of ['mg', 'se']) {
            const s = await sub(c, who, {decisions: ['skipExternalReview', 'sendToProduction']}), a = await L.actor(c.u[who], c.J), f = new X.PublicationFormatsPage(a.page, c.J), N = 'Paperback'; await adds(m, s, `${who}-before`, K);
            const go = async () => { await openWf(a, s, 'workflow_5'); await f.frame.selectPage('Publication Formats'); await sleep(1500); await idle(a.page); };
            const step = (k, fn) => sect(`${who} ${k}`, async (o) => { await go(); o.row = await f.formatRow(N).count() ? flat(await f.formatRow(N).innerText(), 200) : null; await fn(o); await sleep(1500); await idle(a.page); const x = await snap(a, `${who}-${k}`); o.screen = x.name; o.notices = x.notices; Object.assign(o, brief(await adds(m, s, `${who}-log-${k}`, K))); });
            await step('created', async () => { const w = await f.openAdd(); await w.typeName(N); await w.ok(); });
            await step('edit-saved', async () => { const w = await f.openEdit(N); await w.ok(); });
            for (const [k, link] of [['approved', 'Awaiting Approval'], ['available', 'Not Available'], ['unavailable', 'Available'], ['unapproved', 'Approved']]) await step(k, async (o) => { const l = f.formatRow(N).locator('a').filter({hasText: new RegExp(`^\\s*${link}\\s*$`)}).first(); await loc(a.page, `a format's "${link}"`, l); await l.click(); const d = top(a); await d.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await idle(a.page); o.asks = flat(await d.innerText(), 260); await d.getByRole('button', {name: 'OK', exact: true}).click(); });
            await step('deleted', async () => { const d = await f.openDelete(N); await d.ok(); });
            await sect(`${who} lines`, async (o) => { o.lines = seen[s.id].filter((r) => /publication format/i.test(r.event)).map(line); });
        }
    });
});
