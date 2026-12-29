// U32 on stable-3_5_0, claim check, chunk K5: "Assign" and its messages on Copyediting, the Copyeditor's email and tasks, the
// roles' stage boxes, the email templates, and what a preprint server has.
// Spec: lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md: Purpose (the preprint paragraph), Actors "Assign a participant",
// Rule 7, Side effects "On assigning a Copyeditor…", Settings, register A4, A10, OPS1 (footnotes td4, td19 to td22).
//
// Parts (PART=a,b,…; each seeds a scratch context of its own and needs no other part):
//   form     td4: the "Assign" window as every role that has the button: title, roles, the predefined messages; its ways out
//            ("Cancel", "Close", with a person chosen, with a message) and who is assigned after each
//   msg      td19: "Request Copyedit", "Discussion (Copyediting)" and an empty message: the discussion before and after a reload,
//            the emails, the Tasks panel; the task after its link, a copyedited file, "Send To Production", "Back To Copyediting", "Delete"
//   later    the task after "Cancel Copyediting", the person's removal, the discussion's deletion, a reply; "Notify" with
//            "Request Copyedit"; the message emptied; "Request Copyedit" sent to people who are not Copyeditors
//   prod     register A4's comparison: the layout (and a press's index) request on Production and their completion emails
//   stages   td20: Settings › Users & Roles › Roles: every row's boxes and "Edit"; the Copyeditor's last stage by the row and by the
//            "Edit" form; the stage opened as the changed role, and the "Assign" form's roles after each change
//   mails    td21: Manage Emails: the four templates, edited; the decision pages, the "Assign" form, the discussion, the email;
//            "Request Copyedit" removed, and "Reset All"
//   created  the Roles list, the "Assign" lists' templates and the emails on a context made on "Create Journal" / "Create Press" /
//            "Create Server" (the three apps)
//   ops      OPS alone, td22: the preprint's workflow, "Assign", its two messages sent, Roles, Manage Emails
//
// Run, per app, once per run name:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U32-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=msg \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K5/k5.js
// The answers are in facts-<part>-<run>-<app>.json; every read has its own snapshot beside it. No assertions: a step that stopped
// has a "…-FAILED" key in its facts. Reads the discussions-list helpers of ../../U37-stable-3_5_0/W1/lib.js.
'use strict';

const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag} = require('../../../probe');
const L = require('../../U37-stable-3_5_0/W1/lib.js');

const LINE = path.resolve(__dirname, '../../../../..');
const MD = path.join(LINE, '../../apps/ojs/playwright/fixtures/files/notes.md');
const ALL = ['form', 'msg', 'later', 'prod', 'stages', 'mails', 'created', 'ops'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The workflow window as data, read by CSS, so a closed legacy window's shell changes nothing. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const dlgs = [...document.querySelectorAll('[role=dialog]')].filter(vis);
    const root = dlgs.find((d) => d.querySelector('[data-cy="workflow-primary-items"], [data-cy="sidemodal-header"]')) || dlgs[0] || document.querySelector('main') || document.body;
    const hs = [...root.querySelectorAll('h1,h2,h3,h4')].filter(vis);
    const q = (c) => root.querySelector(`[data-cy="${c}"]`);
    const act = q('workflow-action-items'), sec = q('workflow-secondary-items'), prim = q('workflow-primary-items');
    return {
        url: location.href.replace(/^.*index\.php/, ''), windows: dlgs.length, headings: hs.map(t).filter(Boolean).slice(0, 20),
        menu: [...root.querySelectorAll('nav a')].filter(vis).map(t).filter(Boolean),
        notice: hs.filter((h) => /^Notification$/i.test(h.innerText.trim())).map((h) => t(h.parentElement).replace(/^Notification\s*/i, '').slice(0, 200)),
        primary: prim ? t(prim).slice(0, 500) : null,
        buttons: act ? [...act.querySelectorAll('button, a')].filter(vis).map(t) : null,
        rightButtons: sec ? [...sec.querySelectorAll('button')].filter(vis).map((b) => t(b) || b.getAttribute('aria-label')).filter((b) => !/More Actions/.test(b)) : null,
        participants: sec ? [...sec.querySelectorAll('li')].filter(vis).map((li) => t(li).replace(/\s*\S* ?\S* More Actions$/, '').slice(0, 120)) : null,
        text: prim ? null : t(root).slice(0, 500),
    };
});

forEachApp(async (app) => {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {ParticipantsPanel, AssignParticipantWindow} = require(`${LINE}/shared/playwright/pages/StageParticipantsPages.js`);
    const {TasksPanel} = require(`${LINE}/shared/playwright/pages/NotificationsPages.js`);
    const {RolesTab} = require(`${LINE}/shared/playwright/pages/RolesConfigurationPages.js`);
    const {WorkflowEmailsSettingsPage, ManageEmailsPage} = require(`${LINE}/shared/playwright/pages/EmailsPages.js`);
    const {HostedJournalsPage} = require(`${LINE}/shared/playwright/pages/HostedJournalsPages.js`);
    const {uploadViaWizard} = isOPS ? {} : require(`${LINE}/apps/ojs/playwright/pages/ReviewStagePages.js`);
    const genre = isOMP ? 'Book Manuscript' : 'Article Text';
    const STAGES = isOPS ? ['Production'] : isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
    const EXT = isOMP ? 'skipInternalReview' : 'sendExternalReview';
    const ACCEPTED = [EXT, 'accept'];
    const SE = isOMP ? 'Series editor' : 'Section editor', ED = isOMP ? 'Press editor' : 'Journal editor', CE = 'Copyeditor', LE = 'Layout Editor';
    const REQ = 'Request Copyedit', DISC = 'Discussion (Copyediting)';
    const FOUR = ['Sent to Production', 'Submission Sent Back from Copyediting', DISC, REQ];

    const PEOPLE = {
        mgr: ['Mira', 'Manager', ['manager']], ed: ['Eda', 'Editor', ['editor']], pe: ['Petra', 'Producer', ['productionEditor']],
        se: ['Sid', 'Section', ['sectionEditor']], nse: ['Nora', 'Newsection', ['sectionEditor']],
        ...Object.fromEntries([['Cora', 'Copyone'], ['Cato', 'Copytwo'], ['Cleo', 'Copythree'], ['Cyra', 'Copyfour'], ['Cody', 'Copyfive'], ['Ciro', 'Copysix'], ['Cela', 'Copyseven']].map(([g, f], i) => [`c${i + 1}`, [g, f, ['copyeditor']]])),
        mk: ['Mark', 'Marketer', ['marketing']], le: ['Leo', 'Layout', ['layoutEditor']], ix: ['Ina', 'Indexer', ['indexer']],
        au: ['Ava', 'Author', ['author']], tr: ['Tara', 'Translator', ['translator']], ge: ['Gus', 'Guest', ['guestEditor']],
        mo: ['Milo', 'Moderator', ['sectionEditor']], mo2: ['Maja', 'Modnew', ['sectionEditor']], mo3: ['Mats', 'Modthird', ['sectionEditor']],
    };
    const full = (k) => PEOPLE[k].slice(0, 2).join(' ');

    async function part(name, fn) {
        if (!PARTS.includes(name) || (isOPS ? !['created', 'ops'].includes(name) : name === 'ops')) return;
        const facts = {};
        const P = {name, sessions: new Map()};
        P.fact = (k, v) => { facts[k] = v; console.log(`[${app.name} ${name}] ${k}:`, JSON.stringify(v).slice(0, 700)); record(`facts-${name}`, facts); };
        P.step = async (k, f) => { try { await f(); } catch (e) { P.fact(`${k}-FAILED`, String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 1000)); for (const [who, s] of P.sessions) await shot(s.page, `${name}-${k}-FAILED-${who}`).catch(() => {}); } };
        P.end = async (who) => { const s = P.sessions.get(who); if (s) { P.sessions.delete(who); await s.close(); } };
        try { await fn(P); } catch (e) { P.fact('PART-FAILED', String(e.stack || e).slice(0, 1000)); }
        for (const who of [...P.sessions.keys()]) await P.end(who).catch(() => {});
    }

    /** The part's scratch context and its helpers. */
    async function world(P, keys) {
        const t = tag('u32vk5');
        const u = (k) => (k === 'admin' ? 'admin' : `${t}${k}`);
        const ctxName = `U32 K5 ${t}`;
        const ctx = await app.api.createContext({tag: t, context: {name: ctxName, acronym: 'U32K5', contactName: 'K5 Contact', contactEmail: `${t}contact@mail.test`},
            users: keys.map((k) => ({username: u(k), roles: PEOPLE[k][2], givenName: PEOPLE[k][0], familyName: PEOPLE[k][1]})), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        const cp = ctx.path || t;
        P.fact('context', {path: cp, name: ctxName});
        const W = {t, u, cp, subs: {}, mailOf: (k) => `${u(k)}@mail.test`};
        W.seed = async (key, people, body = {}) => {
            const title = `${key} title ${t}`;
            const r = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: cp, submitter: u('au'), title,
                participants: people.map((k) => ({username: u(k), role: PEOPLE[k][2][0]})), ...body});
            W.subs[key] = {id: r.submissionId, title, rounds: r.reviewRounds, stageId: r.stageId};
            P.fact(`${key}-seed`, W.subs[key]);
            return W.subs[key];
        };
        /** The account's own browser, kept for the part (at most four open). */
        W.as = async (who) => {
            if (!P.sessions.has(who)) {
                while (P.sessions.size >= 4) await P.end([...P.sessions.keys()].find((k) => k !== P.pinned)); // the pinned account's page is held by a page object
                const s = await launch(app); s.asked = [];
                s.page.on('dialog', async (d) => { s.asked.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
                await signIn(s.page, u(who), {contextPath: cp});
                P.sessions.set(who, s);
            } else { const s = P.sessions.get(who); P.sessions.delete(who); P.sessions.set(who, s); }
            return P.sessions.get(who).page;
        };
        W.asked = (who) => P.sessions.get(who).asked.splice(0);
        W.url = (key, menu, author) => app.url(`/index.php/${cp}/en/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${W.subs[key].id}${menu ? `&workflowMenuKey=${menu}` : ''}`);
        const ready = async (page) => {
            await page.locator('[role="dialog"]:visible').first().waitFor({timeout: 45_000}).catch(() => {});
            await idle(page); await L.grid(page).waitFor({timeout: 6_000}).catch(() => {}); await idle(page); await sleep(500);
        };
        W.ready = ready;
        /** The screen as it stands, no landing. */
        W.now = async (who, label, {keep = ['headings', 'notice', 'participants']} = {}) => {
            const page = await W.as(who);
            await idle(page); await sleep(1000); await idle(page);
            const info = await wfInfo(page), g = await L.readGrid(page).catch(() => ({present: false}));
            const s = await screen(page);
            record(`${P.name}-${label}`, {...s, info, discussions: g}); await shot(page, `${P.name}-${label}`).catch(() => {});
            const out = Object.fromEntries(keep.map((k) => [k, info[k]]));
            P.fact(label, {...out, discussions: g.present ? {columns: g.columns, rows: g.rows.map((r) => r.cells.map((c) => flat(c.replace(/\$\(function[\s\S]*$/, ''), 90))), empty: g.emptyLine} : null, ...(info.text ? {text: info.text} : {}),
                ...(s.notices && s.notices.length ? {toasts: s.notices.map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 160))} : {})});
            return {...info, grid: g, toasts: s.notices};
        };
        W.open = async (who, key, label, {menu = 'workflow_4', author = ['au', 'tr'].includes(who), ...o} = {}) => {
            const page = await W.as(who); await page.goto(W.url(key, menu, author)); await ready(page);
            return W.now(who, label, o);
        };
        W.reload = async (who, label, o) => { const page = await W.as(who); await page.reload(); await ready(page); return W.now(who, label, o); };

        /** An open "Assign" (or "Notify") window as data. */
        W.readWin = async (page, win, label) => {
            await win.root.locator('textarea[name="message"]').waitFor({state: 'attached', timeout: 30_000}); await idle(page);
            const data = await win.root.evaluate((r) => {
                const t = (e) => (e ? (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ') : null);
                const opts = (s) => (s ? [...s.options].map((o) => o.text.trim() + (o.selected ? ' *' : '')) : null);
                const tpl = r.querySelector('select[name="template"]'), sect = tpl && tpl.closest('.section');
                return {title: t(r.querySelector('h1, h2')), roles: opts(r.querySelector('select[name="filterUserGroupId"]')), templates: opts(tpl), templateLabel: sect ? t(sect).slice(0, 200) : null, text: t(r).slice(0, 1800)};
            });
            data.message = flat(await win.messageText().catch(() => null), 1200);
            data.fields = {label: await win.root.getByText('Choose a predefined message to use, or fill out the form below.', {exact: true}).count()};
            const s = await screen(page); record(`${P.name}-${label}`, {...s, data}); await shot(page, `${P.name}-${label}`).catch(() => {});
            return data;
        };
        W.openAssign = async (who) => { const page = await W.as(who); const win = await new ParticipantsPanel(page, cp).openAssign(); return {page, win}; };
        /** "Assign" with a person, an optional template or typed text, left by "OK", "Cancel" or "Close". */
        W.assign = async (who, person, role, label, {template, typed, clear, leave = 'OK'} = {}) => {
            const {page, win} = await W.openAssign(who);
            await win.chooseRole(role); await win.search(PEOPLE[person][0]); await win.choosePerson(full(person));
            if (template) await win.chooseTemplate(template);
            if (typed || clear) await win.typeMessage(clear ? '' : typed);
            await idle(page);
            const d = await W.readWin(page, win, `${label}-form`);
            P.fact(`${label}-form`, {templates: d.templates, message: d.message});
            const since = new Date(Date.now() - 1000);
            if (leave === 'OK') await win.ok(); else if (leave === 'Cancel') await win.cancel(); else { await win.closeControl().click(); await sleep(1500); }
            const asked = W.asked(who);
            P.fact(`${label}-left`, {by: leave, asked, windowStillOpen: await page.locator('select[name="filterUserGroupId"]:visible').count()});
            await W.now(who, `${label}-samepage`);
            return {since, form: d};
        };
        /** Every email the person got since `since`, oldest first. */
        W.mails = async (k, label, {since, expect = 1} = {}) => {
            let ms = [];
            for (let i = 0; i < 24; i++) { ms = ((await app.mail._search({to: W.mailOf(k), since})).messages || []).slice().reverse(); if (ms.length >= expect) break; await sleep(500); }
            const out = [];
            for (const m of ms) { const f = await app.mail.fullMessage(m.ID); out.push({from: `${f.From.Name} <${f.From.Address}>`, replyTo: (f.ReplyTo || []).map((r) => `${r.Name} <${r.Address}>`), subject: f.Subject, text: flat(f.Text, 2600), links: [...String(f.HTML || '').matchAll(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((x) => `${flat(x[2].replace(/<[^>]+>/g, ''), 100)} -> ${x[1].replace(/^.*index\.php/, '').slice(0, 110)}`)}); }
            record(`${P.name}-${label}`, out); P.fact(label, out);
            return out;
        };
        const taskRows = (tp) => tp.rows().evaluateAll((trs) => trs.map((tr) => ({unread: !!tr.querySelector('.task.unread'), sentence: ((tr.querySelector('.message') || {}).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 330), title: ((tr.querySelector('.submission') || {}).innerText || '').trim()})));
        /** The header's Tasks panel: its rows; with `press`, the first row holding the text followed; with `del`, that row ticked and "Delete" pressed. */
        W.tasks = async (who, label, {press, del, land = true} = {}) => {
            const page = await W.as(who);
            if (land) { await page.goto(app.url(`/index.php/${cp}/en/dashboard/${['au', 'tr'].includes(who) ? 'mySubmissions' : 'editorial'}`)); await idle(page); }
            const tp = new TasksPanel(page);
            const count = await tp.count().catch((e) => String(e.message).slice(0, 120));
            await tp.open(); await tp.expectSettled(); await idle(page);
            const rows = await taskRows(tp);
            const s = await screen(page); record(`${P.name}-${label}`, {...s, rows}); await shot(page, `${P.name}-${label}`).catch(() => {});
            const out = {bell: count, rows};
            if (press) { await tp.openTask(tp.row(press).first()); await page.waitForLoadState('domcontentloaded'); await ready(page); const i = await wfInfo(page); out.landed = {url: i.url, headings: i.headings.slice(0, 8)}; await shot(page, `${P.name}-${label}-landed`).catch(() => {}); }
            else if (del) {
                await tp.box(tp.row(del).first()).check(); await loc(page, 'Tasks panel "Delete"', tp.actionLink('Delete')); await tp.act('Delete'); await sleep(700);
                out.afterDelete = await taskRows(tp); out.asked = W.asked(who); record(`${P.name}-${label}-deleted`, await screen(page));
                await tp.close().catch(() => {});
            } else await tp.close().catch(() => {});
            P.fact(label, out);
            return out;
        };

        /** A decision pressed; its first page read (what "Notify Authors" prefills); then recorded, or left there. */
        W.decide = async (who, key, name, label, {menu = 'workflow_4', stop = false} = {}) => {
            const page = await W.as(who);
            await page.goto(W.url(key, menu)); await ready(page);
            await page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name, exact: true}).first().click();
            await page.waitForURL(/decision\/record/, {timeout: 45_000});
            const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
            for (let n = 0; n < 6; n++) {
                await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
                await idle(page); await sleep(500);
                if (n === 0) {
                    const p = await page.evaluate(() => ({heading: (document.querySelector('h1') || {}).innerText, subject: (document.querySelector('main input[id*="subject"], main input[name="subject"]') || {}).value, body: window.tinymce ? window.tinymce.get().map((e) => e.getContent({format: 'text'}).replace(/\s+/g, ' ').trim()).filter(Boolean).map((x) => x.slice(0, 500)) : null}));
                    record(`${P.name}-${label}-page1`, {...(await screen(page)), p}); await shot(page, `${P.name}-${label}-page1`).catch(() => {}); P.fact(`${label}-page1`, p);
                    if (stop) return p;
                }
                if (await rec.isVisible().catch(() => false)) break;
                await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page);
            }
            await rec.click();
            const done = page.locator('[role="dialog"]:visible').filter({hasText: 'View Submission Summary'}).last(); await done.waitFor({timeout: 45_000}); await idle(page);
            P.fact(`${label}-recorded`, flat(await done.innerText(), 260));
            await done.getByText('View Submission Summary').click(); await page.waitForURL(/workflowSubmissionId/, {timeout: 45_000}).catch(() => {}); await ready(page);
        };
        /** "Copyedited Files" › "Upload/Select Files" › "Upload File", then "OK". */
        W.upload = async (who, key, label) => {
            const page = await W.as(who); await page.goto(W.url(key, 'workflow_4')); await ready(page);
            await page.locator('[data-cy="workflow-primary-items"]').locator('button').filter({hasText: 'Upload/Select Files'}).nth(1).click();
            const top = page.locator('[role="dialog"]:visible').last(); await top.locator('table').first().waitFor({timeout: 45_000}); await idle(page); await sleep(500);
            await top.getByRole('link', {name: /^\s*Upload File\s*$/}).first().click();
            await uploadViaWizard(page, {genre, file: MD});
            const row = page.locator('[role="dialog"]:visible tr').filter({hasText: 'notes.md'}).last(); await row.waitFor({timeout: 30_000}); await idle(page);
            const box = row.locator('input[type="checkbox"]').last(); if (!(await box.isChecked())) await box.check({force: true});
            await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).last().click(); await sleep(1500);
            await page.reload(); await ready(page);
            const files = await page.locator('table').filter({hasText: 'notes.md'}).count();
            await W.now(who, label); P.fact(`${label}-filelisted`, files);
        };
        return W;
    }

    // ------------------------------------------------------------------------------------------ form (td4)
    await part('form', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'pe', 'se', 'nse', 'c1', 'c2', 'mk', 'le', 'au', 'tr', ...(isOMP ? [] : ['ge'])]);
        await W.seed('F1', ['ed', 'pe', 'se', ...(isOMP ? [] : ['ge'])], {decisions: ACCEPTED});
        for (const who of ['ed', 'mgr', 'pe', 'se', ...(isOMP ? [] : ['ge'])]) await P.step(`F1-${who}`, async () => {
            await W.open(who, 'F1', `F1-${who}-stage`);
            const {page, win} = await W.openAssign(who);
            await loc(page, 'the "Assign Participant" window\'s roles', win.roleSelect()); await loc(page, 'its predefined messages', win.templateSelect());
            const d = await W.readWin(page, win, `F1-${who}-form`);
            P.fact(`F1-${who}-form`, {title: d.title, roles: d.roles, templates: d.templates, templateLabel: d.templateLabel, labelCount: d.fields.label, message: d.message});
            if (who === 'ed') {
                const people = {};
                for (const r of await win.roleOptions()) { await win.chooseRole(r); await win.search(''); people[r] = await win.peopleNames(); }
                P.fact('F1-people-by-role', people); P.fact('F1-manager-listed', Object.values(people).flat().includes(full('mgr')));
            }
            await win.cancel(); P.fact(`F1-${who}-cancel-asked`, W.asked(who));
        });
        const outs = [['person-cancel', {leave: 'Cancel'}], ['request-cancel', {template: REQ, leave: 'Cancel'}], ['typed-cancel', {typed: 'A word before leaving.', leave: 'Cancel'}], ['person-close', {leave: 'Close'}], ['request-close', {template: REQ, leave: 'Close'}], ['typed-close', {typed: 'A word before leaving.', leave: 'Close'}]];
        const since = new Date(Date.now() - 1000);
        for (const [n, o] of outs) await P.step(`F1-${n}`, async () => { await W.open('ed', 'F1', `F1-${n}-before`); await W.assign('ed', 'c1', CE, `F1-${n}`, o); await W.reload('ed', `F1-${n}-reload`); });
        await P.step('F1-control', async () => { await W.open('ed', 'F1', 'F1-control-before'); await W.assign('ed', 'c2', CE, 'F1-control', {template: REQ}); await W.reload('ed', 'F1-control-reload'); });
        await P.step('F1-mails', async () => { await W.mails('c2', 'F1-control-mails', {since}); await W.mails('c1', 'F1-c1-mails', {since, expect: 0}); await W.tasks('c1', 'F1-c1-tasks'); });
    });

    // ------------------------------------------------------------------------------------------ msg (td19)
    await part('msg', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'c1', 'c2', 'c3', 'au']);
        const since = new Date(Date.now() - 1000);
        await P.step('N1', async () => {
            await W.seed('N1', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', 'N1', 'N1-ed-before'); await W.assign('ed', 'c3', CE, 'N1-nomsg'); await W.reload('ed', 'N1-nomsg-reload');
        });
        await P.step('M1', async () => {
            await W.seed('M1', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', 'M1', 'M1-ed-before'); await W.assign('ed', 'c1', CE, 'M1-request', {template: REQ}); await W.reload('ed', 'M1-request-reload');
            for (const w of ['se', 'mgr', 'c1', 'au']) await P.step(`M1-${w}`, async () => { await W.open(w, 'M1', `M1-${w}-list`); });
            await W.mails('c1', 'M1-c1-mails', {since}); await W.tasks('c1', 'M1-c1-tasks');
            await W.mails('ed', 'M1-ed-mails', {since, expect: 0}); await W.tasks('ed', 'M1-ed-tasks');
        });
        await P.step('M2', async () => {
            await W.seed('M2', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('se', 'M2', 'M2-se-before'); await W.assign('se', 'c2', CE, 'M2-discussion', {template: DISC}); await W.reload('se', 'M2-discussion-reload');
            await W.mails('c2', 'M2-c2-mails', {since}); await W.tasks('c2', 'M2-c2-tasks');
        });
        await P.step('N1-after', async () => { await W.mails('c3', 'N1-c3-mails', {since, expect: 0}); await W.tasks('c3', 'N1-c3-tasks'); });
        await P.step('M1-life', async () => {
            await W.tasks('c1', 'M1-c1-task-pressed', {press: 'You have been asked to review copyedits'}); await W.tasks('c1', 'M1-c1-tasks-after-press');
            await W.tasks('c1', 'M1-c1-discussion-pressed', {press: 'started a discussion'}); await W.tasks('c1', 'M1-c1-tasks-after-press2');
            await W.upload('c1', 'M1', 'M1-c1-upload'); await W.tasks('c1', 'M1-c1-tasks-after-file');
            await W.decide('ed', 'M1', 'Send To Production', 'M1-ed-send'); await W.now('ed', 'M1-ed-landed'); await W.tasks('c1', 'M1-c1-tasks-after-send');
            await W.decide('ed', 'M1', 'Back To Copyediting', 'M1-ed-back', {menu: 'workflow_5'}); await W.tasks('c1', 'M1-c1-tasks-after-back');
            await W.tasks('c1', 'M1-c1-tasks-delete', {del: 'You have been asked to review copyedits'}); await W.tasks('c1', 'M1-c1-tasks-after-delete');
        });
    });

    // ------------------------------------------------------------------------------------------ later
    await part('later', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'nse', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'mk', 'tr', 'au']);
        const since = new Date(Date.now() - 1000);
        const req = async (key, person, role = CE, o = {template: REQ}) => { await W.seed(key, ['ed', 'se'], {decisions: ACCEPTED}); await W.open('ed', key, `${key}-ed-before`); await W.assign('ed', person, role, `${key}-assign`, o); await W.reload('ed', `${key}-assign-reload`); };
        await P.step('L1', async () => { await req('L1', 'c1'); await W.tasks('c1', 'L1-tasks-before'); await W.decide('ed', 'L1', 'Cancel Copyediting', 'L1-cancel'); await W.tasks('c1', 'L1-tasks-after-cancel', {press: 'You have been asked to review copyedits'}); });
        await P.step('L2', async () => {
            await req('L2', 'c2');
            const d = await new ParticipantsPanel(await W.as('ed'), W.cp).openRemove(full('c2')); await d.root.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500);
            await W.reload('ed', 'L2-removed-reload'); await W.tasks('c2', 'L2-tasks-after-removal', {press: 'You have been asked to review copyedits'});
        });
        await P.step('L3', async () => {
            await req('L3', 'c3'); const page = await W.as('ed');
            const {actions, strip} = await L.rowActions(page, 'ready to be copyedited'); P.fact('L3-row-actions', actions);
            await strip.getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(700);
            const c = await L.readConfirm(page); await c.dlg.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500);
            await W.reload('ed', 'L3-deleted-reload'); await W.tasks('c3', 'L3-tasks-after-discussion-deleted');
        });
        await P.step('L4', async () => {
            await req('L4', 'c4'); const page = await W.as('c4'); await W.open('c4', 'L4', 'L4-c4-stage');
            const dlg = await L.openDiscussion(page, 'ready to be copyedited'); P.fact('L4-discussion', await L.readDiscussion(page, dlg)); await shot(page, 'later-L4-discussion').catch(() => {});
            const f = await L.openReply(page, dlg); await L.typeMessage(page, f, 'The copyedits are done.'); P.fact('L4-reply', await L.pressReplyOk(page, f)); await W.tasks('c4', 'L4-tasks-after-reply');
            await W.open('ed', 'L4', 'L4-ed-before-notify');
            const win = await new ParticipantsPanel(await W.as('ed'), W.cp).openNotify(full('c4')); const p = await W.as('ed');
            const d = await W.readWin(p, win, 'L4-notify-form'); P.fact('L4-notify-form', {title: d.title, templates: d.templates, message: d.message});
            await win.chooseTemplate(REQ); await win.send(); await W.now('ed', 'L4-notify-samepage'); await W.reload('ed', 'L4-notify-reload'); await W.tasks('c4', 'L4-tasks-after-second-request');
        });
        await P.step('L5', async () => { await req('L5', 'c5', CE, {template: REQ, clear: true}); });
        await P.step('L6', async () => { // assigned with nothing, asked later through "Notify"
            await req('L6', 'c6', CE, {}); const win = await new ParticipantsPanel(await W.as('ed'), W.cp).openNotify(full('c6'));
            await win.chooseTemplate(REQ); await win.send(); await W.reload('ed', 'L6-notify-reload'); await W.tasks('c6', 'L6-tasks-after-notify'); await W.mails('c6', 'L6-c6-mails', {since});
        });
        await P.step('L5-after', async () => { await W.mails('c5', 'L5-c5-mails', {since, expect: 0}); await W.tasks('c5', 'L5-c5-tasks'); });
        for (const [key, k, role] of [['L7', 'mk', 'Marketing and sales coordinator'], ['L8', 'nse', SE], ['L9', 'tr', 'Translator']]) await P.step(key, async () => { await req(key, k, role); await W.tasks(k, `${key}-${k}-tasks`); await W.mails(k, `${key}-${k}-mails`, {since}); });
    });

    // ------------------------------------------------------------------------------------------ prod (A4's comparison)
    await part('prod', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'le', 'ix', 'au']);
        await W.seed('Q1', ['ed'], {decisions: [...ACCEPTED, 'sendToProduction']});
        const pairs = [['le', LE, 'Ready for Production', 'Galleys Complete'], ...(isOMP ? [['ix', 'Indexer', 'Index Requested', 'Index Completed']] : [])];
        await P.step('Q1-form', async () => { await W.open('ed', 'Q1', 'Q1-ed-production', {menu: 'workflow_5'}); const {page, win} = await W.openAssign('ed'); const d = await W.readWin(page, win, 'Q1-form'); P.fact('Q1-form', {roles: d.roles, templates: d.templates}); await win.cancel(); });
        for (const [k, role, ask, done] of pairs) await P.step(`Q1-${k}`, async () => {
            await W.open('ed', 'Q1', `Q1-${k}-before`, {menu: 'workflow_5'}); await W.assign('ed', k, role, `Q1-${k}-request`, {template: ask}); await W.tasks(k, `Q1-${k}-tasks-requested`);
            // the person's own way to say so: their Production entry, and the list of messages its windows offer
            const i = await W.open(k, 'Q1', `Q1-${k}-stage`, {menu: 'workflow_5'}); P.fact(`Q1-${k}-own-buttons`, i.rightButtons);
            await P.step(`Q1-${k}-add`, async () => { const p = await W.as(k); const f = await L.openAdd(p); const r = await L.readForm(p, f); P.fact(`Q1-${k}-add-discussion-form`, {title: r.title, templates: r.templates, boxes: r.boxes}); });
            // the completion message sent by the person to the Editor, through their own "Add discussion"
            await P.step(`Q1-${k}-complete-by-self`, async () => {
                await W.open(k, 'Q1', `Q1-${k}-stage-again`, {menu: 'workflow_5'}); const p = await W.as(k); const f = await L.openAdd(p);
                await f.locator('select[name="template"]').selectOption({label: done}); await sleep(1500); await idle(p);
                if (!(await f.locator('input[name="subject"]').inputValue())) await f.locator('input[name="subject"]').fill(done);
                await L.tick(p, full('ed')); if (!(await L.readMessage(p, f))) await L.typeMessage(p, f, 'All done.');
                const r = await L.readForm(p, f); P.fact(`Q1-${k}-complete-by-self-form`, {subject: r.subject, message: r.message, boxes: r.boxes});
                P.fact(`Q1-${k}-complete-by-self-saved`, await L.pressOk(p, f)); await W.tasks(k, `Q1-${k}-tasks-after-complete-by-self`);
            });
            // the completion message, sent by the Editor to the person and to themselves
            for (const to of [k, 'ed']) await P.step(`Q1-${k}-complete-to-${to}`, async () => {
                await W.open('ed', 'Q1', `Q1-${k}-before-complete-${to}`, {menu: 'workflow_5'});
                const win = await new ParticipantsPanel(await W.as('ed'), W.cp).openNotify(full(to)); await win.chooseTemplate(done); await W.readWin(await W.as('ed'), win, `Q1-${k}-complete-${to}-form`); await win.send();
                await W.now('ed', `Q1-${k}-complete-${to}-samepage`); await W.tasks(k, `Q1-${k}-tasks-after-complete-to-${to}`);
            });
        });
    });

    // ------------------------------------------------------------------------------------------ stages (td20)
    const rolesTab = async (W, who) => new RolesTab(await W.as(who), W.cp, {stages: STAGES});
    /** Every row: its level, its boxes (x ticked, g greyed) and what its arrow offers. */
    async function rolesRead(P, tab, label, {edit = false} = {}) {
        const out = {columns: await tab.columns()};
        for (const n of await tab.rowNames()) {
            const st = await tab.boxStates(n);
            out[n] = {level: flat(await tab.level(n).innerText().catch(() => null)), boxes: Object.entries(st).map(([s, v]) => `${s} ${v ? (v.checked ? '[x]' : '[ ]') + (v.disabled ? ' greyed' : '') : 'none'}`).join(', ')};
            if (edit) out[n].actions = await tab.rowActionLabels(n).catch((e) => String(e.message).slice(0, 80));
        }
        const s = await screen(tab.page); record(`${P.name}-${label}`, {...s, out}); await shot(tab.page, `${P.name}-${label}`).catch(() => {});
        P.fact(label, out);
        return out;
    }
    const winBoxes = (win) => win.stageBoxes().evaluateAll((bs) => bs.map((b) => `${((b.closest('li') || b.parentElement).innerText || '').trim()} ${b.checked ? '[x]' : '[ ]'}${b.disabled ? ' greyed' : ''}${b.getClientRects().length ? '' : ' hidden'}`));
    await part('stages', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'nse', 'c1', 'c2', 'le', 'mk', 'au']);
        await W.seed('R1', ['ed', 'se', 'c1', 'le'], {decisions: ACCEPTED});
        P.pinned = 'mgr'; const tab = await rolesTab(W, 'mgr'); await tab.goto();
        await P.step('table', async () => { await rolesRead(P, tab, 'roles-installed', {edit: true}); });
        for (const n of [isOMP ? 'Press manager' : 'Journal manager', ED, 'Production editor', CE, LE, 'Reviewer', 'Reader', 'Author']) await P.step(`editform-${n}`, async () => {
            const real = (await tab.rowNames()).find((x) => x.toLowerCase() === n.toLowerCase()) || (await tab.rowNames()).find((x) => x.toLowerCase().includes(n.toLowerCase())); await tab.reload();
            const win = await tab.openEdit(real); const s = await screen(tab.page); record(`stages-editform-${real.replace(/\W+/g, '-')}`, s);
            P.fact(`editform-${real}`, {title: flat(await win.title.innerText()), level: await win.levelLabel(), heading: /Stage Assignment/.test(await win.form.innerText()), boxes: await winBoxes(win)}); await win.cancel();
        });
        const boxOf = async (role, stage = 'Copyediting') => { const s = (await tab.boxStates(role))[stage]; return s ? s.checked : null; };
        const press = async (role, label, stage = 'Copyediting') => {
            await tab.reload(); await screen(tab.page); const before = await boxOf(role, stage); const a = await tab.pressStageBox(role, stage); await sleep(700); const s = await screen(tab.page);
            record(`stages-${label}`, s); await shot(tab.page, `stages-${label}`).catch(() => {}); const same = await boxOf(role, stage); await tab.reload();
            P.fact(label, {role, stage, before, status: a.status(), toasts: (s.notices || []).map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 160)), samePage: same, reloaded: await tab.boxStates(role).then((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v && v.checked])))});
        };
        const editSave = async (role, changes, label) => {
            await tab.reload(); await screen(tab.page); const win = await tab.openEdit(role); const before = await winBoxes(win);
            for (const [stage, on] of Object.entries(changes)) await win.stageBox(stage).setChecked(on);
            const filled = await winBoxes(win); await win.save(); await sleep(500); const s = await screen(tab.page); record(`stages-${label}-saved`, s); await shot(tab.page, `stages-${label}-saved`).catch(() => {});
            await tab.reload(); const row = await tab.boxStates(role); const again = await tab.openEdit(role); const reopened = await winBoxes(again); record(`stages-${label}-reopened`, await screen(tab.page)); await again.cancel();
            P.fact(label, {role, before, filled, toasts: (s.notices || []).map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 160)), rowAfterReload: Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v && v.checked])), reopened});
        };
        const look = async (who, label) => { await W.open(who, 'R1', label, {keep: ['headings', 'primary', 'rightButtons']}); };
        const offered = async (label) => { await W.open('ed', 'R1', `${label}-stage`); const {page, win} = await W.openAssign('ed'); const d = await W.readWin(page, win, label); P.fact(label, d.roles); await win.cancel(); };
        await P.step('installed', async () => { await look('c1', 'c1-installed'); await look('le', 'le-installed'); await offered('assign-installed'); });
        await P.step('row-off', async () => { await press(CE, 'copyeditor-row-off'); await look('c1', 'c1-row-off'); await offered('assign-row-off'); });
        await P.step('row-on', async () => { await press(CE, 'copyeditor-row-on'); await look('c1', 'c1-row-on'); await offered('assign-row-on'); });
        await P.step('form-only', async () => { await editSave(CE, {Copyediting: false}, 'copyeditor-form-clear-only'); await look('c1', 'c1-form-clear-only'); });
        await P.step('form-swap', async () => { await editSave(CE, {Copyediting: false, Production: true}, 'copyeditor-form-swap'); await look('c1', 'c1-form-swap'); await offered('assign-form-swap'); });
        await P.step('row-last-other', async () => { await press(CE, 'copyeditor-row-production-off', 'Production'); });
        await P.step('form-from-none', async () => { await editSave(CE, {Copyediting: true}, 'copyeditor-form-tick-from-none'); await look('c1', 'c1-form-from-none'); });
        await P.step('le-on', async () => { await press(LE, 'layout-row-on'); await look('le', 'le-row-on'); await offered('assign-layout-on'); await press(LE, 'layout-row-off'); await look('le', 'le-row-off'); });
        // the other levels: a Section Editor and an Author, on Copyediting while they are on the submission
        await P.step('se-off', async () => { await press(SE, 'section-row-off'); await look('se', 'se-row-off'); await press(SE, 'section-row-on'); await look('se', 'se-row-on'); });
        await P.step('au-off', async () => { await press('Author', 'author-row-off'); await look('au', 'au-row-off'); await press('Author', 'author-row-on'); await look('au', 'au-row-on'); });
        // an Author-level or Section-level role's only stage left in the form: the same answer?
        await P.step('mk-form-only', async () => { await editSave('Marketing and sales coordinator', {Copyediting: false}, 'marketing-form-clear-only'); });
        await P.step('se-form-all', async () => { await editSave(SE, Object.fromEntries(STAGES.map((s) => [s, false])), 'section-form-clear-all'); });
        await P.step('editor-greyed', async () => { await tab.reload(); const b = tab.stageBox(ED, 'Copyediting'); P.fact('editor-box', {disabled: await b.isDisabled(), checked: await b.isChecked(), title: await b.getAttribute('title')}); });
        // out of the "Edit" form with a box changed
        for (const how of ['Cancel', 'Close']) await P.step(`form-leave-${how}`, async () => {
            await tab.reload(); const win = await tab.openEdit(CE); await win.stageBox('Production').setChecked(!(await win.stageBox('Production').isChecked()));
            if (how === 'Cancel') await win.cancelLink.click(); else await win.closeButton.first().click(); await sleep(1500);
            P.fact(`form-leave-${how}`, {asked: W.asked('mgr'), open: await tab.page.locator('form#userGroupForm:visible').count()}); await tab.reload(); P.fact(`form-leave-${how}-row`, await tab.boxStates(CE));
        });
        await P.step('table-end', async () => { await rolesRead(P, tab, 'roles-end'); });
    });

    // ------------------------------------------------------------------------------------------ mails (td21)
    /** Settings › Workflow › Emails › its Manage Emails link; each name searched, and the window its "Edit" opens. */
    async function emailsRead(P, page, cp, names, label) {
        const out = {};
        const tabPage = new WorkflowEmailsSettingsPage(page, cp); await tabPage.goto(); await idle(page); record(`${P.name}-${label}-tab`, await screen(page));
        out.link = flat(await tabPage.manageEmailsLink().innerText().catch(() => null));
        const m = await tabPage.openManageEmails(); out.url = page.url().replace(/^.*index\.php/, '');
        const all = await m.rowNames(); out.count = all.length; out.copyeditingOrProduction = all.filter((n) => /Copyedit|Production/i.test(n));
        for (const n of names) {
            await m.search(n); await sleep(500); await idle(page);
            const found = await m.rowNames(); out[n] = {listed: found.includes(n), found: found.slice(0, 6), noItems: await m.noItems().count()};
            record(`${P.name}-${label}-${n.replace(/\W+/g, '-')}`, await screen(page));
            if (found.includes(n)) { const {kind, window: win} = await m.openEmail(n); out[n].window = kind; if (kind === 'several') { out[n].paragraphs = await m.windowParagraphs(win); out[n].templates = await m.templateRowsRead(win); record(`${P.name}-${label}-${n.replace(/\W+/g, '-')}-window`, await screen(page)); await shot(page, `${P.name}-${label}-${n.replace(/\W+/g, '-')}-window`).catch(() => {}); } await m.closeWindow(win); }
        }
        P.fact(label, out);
        return m;
    }
    await part('mails', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'c1', 'c2', 'c3', 'c4', 'au']);
        for (const k of ['E1', 'E2', 'E3', 'E4']) await W.seed(k, ['ed'], {decisions: ACCEPTED});
        P.pinned = 'mgr'; const page = await W.as('mgr'); let m;
        await P.step('list', async () => { m = await emailsRead(P, page, W.cp, FOUR, 'emails-installed'); });
        await P.step('before', async () => { await W.decide('ed', 'E3', 'Send To Production', 'E3-installed-send', {stop: true}); await W.decide('ed', 'E3', 'Cancel Copyediting', 'E3-installed-cancel', {stop: true}); });
        const edit = async (mailable, tpl, {name, subject, body}, label) => {
            m = m || new ManageEmailsPage(page, W.cp); await m.goto(); const {window: win} = await m.openEmail(mailable); await m.openTemplate(win, tpl);
            const before = {name: await m.nameBox().inputValue(), subject: await m.subjectBox().inputValue(), body: flat((await m.bodyHtml()).replace(/<[^>]+>/g, ' '), 200)};
            if (name) await m.nameBox().fill(name); if (subject) await m.subjectBox().fill(subject); if (body) await m.typeBody(body);
            const {status, sawSaved} = await m.pressTemplateSave(); const saved = await sawSaved(); await m.templateWindow().waitFor({state: 'hidden', timeout: 30_000}).catch(() => {}); await m.pastSideModalCloseWindow();
            const rows = await m.templateRowsRead(win); record(`mails-${label}-saved`, await screen(page));
            await m.closeWindow(win); await m.reload(); P.fact(label, {before, status, saved, rows});
        };
        await P.step('edit-stp', () => edit('Sent to Production', 'Sent to Production', {subject: 'K5 production subject', body: 'K5 production body.'}, 'edit-send'));
        await P.step('edit-sbc', () => edit(FOUR[1], FOUR[1], {subject: 'K5 sent back subject', body: 'K5 sent back body.'}, 'edit-back'));
        await P.step('after', async () => { await W.decide('ed', 'E3', 'Send To Production', 'E3-edited-send', {stop: true}); await W.decide('ed', 'E3', 'Cancel Copyediting', 'E3-edited-cancel', {stop: true}); });
        const since = new Date(Date.now() - 1000);
        const send = async (key, person, template, label) => { await W.open('ed', key, `${label}-before`); await W.assign('ed', person, CE, label, {template}); await W.reload('ed', `${label}-reload`); await W.mails(person, `${label}-mails`, {since}); await W.tasks(person, `${label}-tasks`); };
        // subject and body alone first, then the name too
        await P.step('edit-req-text', () => edit(DISC, REQ, {subject: 'K5 copyedit subject', body: 'K5 copyedit body.'}, 'edit-request-text'));
        await P.step('E1', () => send('E1', 'c1', REQ, 'E1-request-edited'));
        await P.step('edit-req-name', () => edit(DISC, REQ, {name: 'K5 copyedit name'}, 'edit-request-name'));
        await P.step('edit-disc', () => edit(DISC, DISC, {name: 'K5 discussion name', subject: 'K5 discussion subject', body: 'K5 discussion body.'}, 'edit-discussion'));
        await P.step('E2', () => send('E2', 'c2', 'K5 copyedit name', 'E2-request-renamed'));
        await P.step('E3', () => send('E3', 'c3', 'K5 discussion name', 'E3-discussion-renamed'));
        await P.step('add', async () => { await m.goto(); const names = (await m.rowNames()).filter((n) => /Copyediting\)|K5/.test(n)); P.fact('mailable-name-after-rename', names); const {window: win} = await m.openEmail(DISC); await m.addTemplate(win, {name: 'K5 added name', subject: 'K5 added subject', bodyHtml: '<p>K5 added body.</p>'}); P.fact('added-rows', await m.templateRowsRead(win)); await m.closeWindow(win); });
        await P.step('E4', () => send('E4', 'c4', 'K5 added name', 'E4-added'));
        // out of "Edit Template" with the subject changed
        await P.step('leave', async () => {
            await m.goto(); const {window: win} = await m.openEmail(DISC); await m.openTemplate(win, 'K5 copyedit name'); await m.subjectBox().fill('K5 never saved'); W.asked('mgr');
            await m.closeButton(m.templateWindow()).click(); await sleep(1500); const s = await screen(page); record('mails-leave', s);
            P.fact('leave-edit-template', {asked: W.asked('mgr'), dialog: flat(s.text.dialog, 300)});
            const again = page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^(Yes|OK)$/}); if (await again.count()) { await again.first().click(); await sleep(1000); }
            await page.reload(); await m.waitForList(); const w2 = (await m.openEmail(DISC)).window; await m.openTemplate(w2, 'K5 copyedit name'); P.fact('leave-subject-after', await m.subjectBox().inputValue());
        });
        // the installed "Request Copyedit" carries "Remove": the drop-down after it, and after "Reset All"
        const lines = async (label) => { await W.open('ed', 'E3', `${label}-stage`); const r = await W.openAssign('ed'); const d = await W.readWin(r.page, r.win, label); P.fact(label, d.templates); await r.win.cancel(); };
        await P.step('remove', async () => {
            await m.goto(); const {window: win} = await m.openEmail(DISC); await screen(page); await m.rowButton(m.templateRow(win, 'K5 copyedit name'), 'Remove').click(); await sleep(800);
            const c = await L.readConfirm(page).catch(() => null); const s = await screen(page); record('mails-remove-asks', s); await shot(page, 'mails-remove-asks').catch(() => {});
            const dlg = page.locator('[role="dialog"]:visible').last(); P.fact('remove-asks', {text: c ? c.text : flat(s.text.dialog, 300), buttons: (await dlg.locator('button:visible').allInnerTexts()).map((x) => x.trim())});
            await dlg.getByRole('button', {name: /^(Yes|OK|Remove|Remove Template)$/}).last().click(); await sleep(2000); await idle(page); P.fact('remove-rows', await m.templateRowsRead(win)); record('mails-removed', await screen(page));
            await lines('assign-after-remove');
        });
        await P.step('resetall', async () => { await m.goto(); await m.resetAllButton().click(); await sleep(800); P.fact('resetall-asks', flat((await screen(page)).text.dialog, 400)); await m.confirmResetAll(); await sleep(2000); await idle(page); await m.reload(); const {window: win} = await m.openEmail(DISC); P.fact('resetall-rows', await m.templateRowsRead(win)); await lines('assign-after-resetall'); });
    });

    // ------------------------------------------------------------------------------------------ created (three apps)
    await part('created', async (P) => {
        const N = isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : isOPS ? {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'} : {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'};
        const s = await launch(app); P.sessions.set('admin', s); const page = s.page; await signIn(page, 'admin');
        const p = tag('u32vk5c');
        const h = new HostedJournalsPage(page, N); await h.goto(); const w = await h.openCreate();
        await w.type(w.title(), `U32 created ${p}`); await w.type(w.initials(), 'UC'); await w.type(w.contactName, 'Cleo Contact'); await w.type(w.contactEmail, `${p}@mail.test`); await w.type(w.path, p);
        await w.country.selectOption('CA'); if (!(await w.languageBox('en').isChecked())) await w.languageBox('en').check(); await w.primaryChoice('en').check();
        const a = await w.pressSave(); P.fact('created', {path: p, status: a.status()}); await idle(page); await sleep(1500);
        await P.step('roles', async () => { const tab = new RolesTab(page, p, {stages: STAGES}); await tab.goto(); await rolesRead(P, tab, 'created-roles', {edit: true}); });
        await P.step('emails', async () => { await emailsRead(P, page, p, FOUR, 'created-emails'); });
    });

    // ------------------------------------------------------------------------------------------ ops (td22)
    await part('ops', async (P) => {
        const W = await world(P, ['mgr', 'mo', 'mo2', 'mo3', 'au']);
        await W.seed('P1', ['mo']); await W.seed('P2', ['mo'], {published: true});
        const keep = ['menu', 'headings', 'buttons', 'rightButtons', 'notice', 'participants', 'url'];
        for (const who of ['mgr', 'mo', 'au']) for (const key of ['P1', 'P2']) for (const menu of [null, 'workflow_4', 'workflow_5']) await P.step(`${key}-${who}-${menu}`, async () => { await W.open(who, key, `${key}-${who}-${menu || 'landing'}`, {menu, keep}); });
        const since = new Date(Date.now() - 1000);
        for (const who of ['mgr', 'mo']) await P.step(`assign-${who}`, async () => { await W.open(who, 'P1', `assign-${who}-before`, {menu: 'workflow_5'}); const {page, win} = await W.openAssign(who); const d = await W.readWin(page, win, `assign-${who}-form`); P.fact(`assign-${who}-form`, {title: d.title, roles: d.roles, templates: d.templates, label: d.fields.label, message: d.message}); await win.cancel(); });
        for (const [k, tpl] of [['mo2', 'Editor Assigned'], ['mo3', 'Discussion (Production)']]) await P.step(`send-${k}`, async () => { await W.open('mgr', 'P1', `send-${k}-before`, {menu: 'workflow_5'}); await W.assign('mgr', k, 'Moderator', `send-${k}`, {template: tpl}); await W.reload('mgr', `send-${k}-reload`); await W.mails(k, `send-${k}-mails`, {since}); await W.tasks(k, `send-${k}-tasks`); });
        await P.step('roles', async () => { const tab = await rolesTab(W, 'mgr'); await tab.goto(); await rolesRead(P, tab, 'ops-roles', {edit: true}); });
        await P.step('emails', async () => { await emailsRead(P, await W.as('mgr'), W.cp, [...FOUR, 'Discussion (Production)', 'Copyedit'], 'ops-emails'); });
        await P.step('filters', async () => { const page = await W.as('mgr'); await page.goto(app.url(`/index.php/${W.cp}/en/dashboard/editorial`)); await idle(page); const s = await screen(page); record('ops-dashboard', s); P.fact('dashboard-copyedit-words', (JSON.stringify(s.text).match(/[^"\\]{0,40}copyedit[^"\\]{0,40}/gi) || [])); });
    });
});
