// U32 on stable-3_5_0, claim check, chunk K2: the notice box over "Draft Files" on the Copyediting stage.
// Spec: lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md: Actors "See the notice box", Rule 3 with 3a to 3d,
// Side effects "On adding or removing a copyedited file", register A3, A6, A7, A11 (footnotes td6, td7).
//
// Parts (PART=a,b,…; each seeds a scratch context of its own and needs no other part):
//   arrive   the ways in, each recorded on screen: "Accept Submission" from a review round (a press: External Review),
//            read by every role; "Accept and Skip Review"; a press's Internal Review; "Back To Copyediting" with and
//            without a discussion and a copyedited file; "Send To Production"; "Cancel Copyediting" and accepting again.
//   assign   "Assign" cancelled, with no message, with "Request Copyedit", with "Discussion (Copyediting)", with a typed
//            message and no template; "Notify"; the discussion deleted with the Copyeditor still assigned.
//   disc     "Add discussion" with no Copyeditor, one of two deleted, the last deleted; the "—" row that "Cancel" leaves
//            (by an Editor and a Section Editor; the page reloaded, or its tab closed); the same on an accept without review.
//   files    a file in "Draft Files", in "Copyedited Files" (uploaded, ticked, by the Copyeditor), one of two and the last
//            deleted, "OK" with nothing changed after that; the Author's My Submissions cell.
//   late     editors assigned through "Assign" at this stage with no message (limited to recommendations or not, Editor
//            level too), before and after a message, a discussion, a removal; an editor removed.
//   back     after "Back To Copyediting": a Copyeditor assigned with no message and with "Request Copyedit"; with a
//            discussion standing, a second one saved and both deleted.
//   gone     editors removed while their box stands, on to Production and back; a file uploaded in the "Copyedited
//            Files" window left by "Close", then "OK"; a submission published from Copyediting.
//   ops      the control: a preprint's workflow (no Copyediting entry, no notice box).
//
// Run, per app, once per run name:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U32-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=arrive \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K2/k2.js
// SECT=U1,U2 keeps to those submissions of a part.
// The answers are in facts-<part>-<run>-<app>.json; every read has its own snapshot beside it.
// Reads the discussions-list helpers of ../../U37-stable-3_5_0/W1/lib.js.
'use strict';

const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag} = require('../../../probe');
const L = require('../../U37-stable-3_5_0/W1/lib.js');

const REPO = path.resolve(__dirname, '../../../../../../..');
const PDF = fs.readFileSync(path.join(REPO, 'apps/ojs/playwright/fixtures/files/article.pdf'));
const PARTS = (process.env.PART || 'arrive,assign,disc,files,late,back,gone,ops').split(',');
const log = (...a) => console.log(...a);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The workflow window as data, read by CSS, so an open or closed legacy window over it changes nothing. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' ');
    const dlgs = [...document.querySelectorAll('[role=dialog]')].filter(vis);
    const root = dlgs.find((d) => d.querySelector('[data-cy="workflow-primary-items"], [data-cy="workflow-action-items"]')) || dlgs[0] || document.body;
    const hs = [...root.querySelectorAll('h1,h2,h3,h4')].filter(vis);
    const boxes = hs.filter((h) => /^(Notification|Status|Round \d+ Status)$/i.test(h.innerText.trim())).map((h) => ({heading: t(h), text: t(h.parentElement).slice(0, 300)}));
    const all = hs.map(t).filter(Boolean);
    const files = {};
    for (const tb of [...root.querySelectorAll('table')].filter(vis)) {
        const id = tb.getAttribute('aria-labelledby');
        const name = (id && document.getElementById(id) && t(document.getElementById(id))) || tb.getAttribute('aria-label');
        if (/^(Draft Files|Copyedited Files)$/.test(name || '')) files[name] = [...tb.querySelectorAll('tbody tr')].filter(vis).map((r) => t(r).slice(0, 120));
    }
    const g = root.querySelector('[id^="component-grid-queries-queriesgrid"]');
    const act = root.querySelector('[data-cy="workflow-action-items"]');
    const sec = root.querySelector('[data-cy="workflow-secondary-items"]');
    return {
        url: location.href.replace(/^.*index\.php/, ''),
        open: dlgs.length,
        notice: boxes.filter((b) => /^Notification$/i.test(b.heading)).map((b) => b.text.replace(/^Notification\s*/i, '')),
        status: boxes.filter((b) => /Status$/i.test(b.heading)).map((b) => b.text),
        noticeAboveDraft: all.includes('Notification') && all.includes('Draft Files') ? all.indexOf('Notification') < all.indexOf('Draft Files') : null,
        headings: all.slice(0, 20),
        files,
        discussions: g ? [...g.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((r) => t(r).slice(0, 160)) : null,
        decisions: act ? [...act.querySelectorAll('button, a')].filter(vis).map(t) : null,
        participants: sec ? t(sec).slice(0, 700) : null,
        text: all.length ? null : t(root).slice(0, 500),
    };
});

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const isOPS = app.name === 'ops';
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    const EXT = isOMP ? 'skipInternalReview' : 'sendExternalReview';
    const ACCEPTED = [EXT, 'accept'];

    async function part(name, fn) {
        if (!PARTS.includes(name) || (isOPS !== (name === 'ops'))) return;
        const facts = {};
        const keep = () => record(`facts-${name}`, facts);
        const P = {name, sessions: new Map()};
        P.fact = (k, v) => { facts[k] = v; log(`[${name}] ${k}:`, JSON.stringify(v).slice(0, 700)); keep(); };
        P.sect = async (k, f) => { if (process.env.SECT && P.name !== 'ops' && !process.env.SECT.split(',').some((x) => k === x || k.startsWith(`${x}-`))) return; try { await f(); } catch (e) { P.fact(`${k}-FAILED`, String(e.stack || e).split('\n').slice(0, 4).join(' | ').slice(0, 900)); for (const [who, s] of P.sessions) await shot(s.page, `${name}-${k}-FAILED-${who}`).catch(() => {}); } };
        P.end = async (who) => { const s = P.sessions.get(who); if (s) { P.sessions.delete(who); await s.close(); } };
        try { await fn(P); } catch (e) { P.fact('PART-FAILED', String(e.stack || e).slice(0, 900)); }
        for (const who of [...P.sessions.keys()]) await P.end(who).catch(() => {});
    }

    const PEOPLE = {
        mgr: ['Mira', 'Manager', ['manager']], ed: ['Eda', 'Assigned', ['editor']], ed2: ['Egon', 'Unassigned', ['editor']],
        pe: ['Petra', 'Producer', ['productionEditor']], pe2: ['Pavel', 'Unassigned', ['productionEditor']],
        se: ['Sid', 'Section', ['sectionEditor']], rse: ['Rory', 'Recommender', ['sectionEditor']],
        nse: ['Nora', 'Newdecider', ['sectionEditor']], nre: ['Ned', 'Newrecommender', ['sectionEditor']], ned: ['Nils', 'Neweditor', ['editor']],
        ce: ['Cora', 'Quiet', ['copyeditor']], ce2: ['Cato', 'Mailed', ['copyeditor']], mk: ['Mark', 'Marketer', ['marketing']],
        du: ['Dua', 'Doublerole', ['editor', 'copyeditor']], au: ['Ava', 'Author', ['author']], tr: ['Tara', 'Translator', ['translator']],
        rv: ['Rowan', 'Reviewer', ['externalReviewer']],
        ...(isOMP ? {ri: ['Ian', 'Internal', ['internalReviewer']]} : {ge: ['Gus', 'Guest', ['guestEditor']]}),
    };
    const full = (k) => PEOPLE[k].slice(0, 2).join(' ');

    /** The part's scratch context and its helpers. */
    async function world(P, keys) {
        const t = tag('u32vk2');
        const u = (k) => (k === 'admin' ? 'admin' : `${t}${k}`);
        const ctx = await app.api.createContext({tag: t, context: {name: `U32 K2 ${t}`, contactName: 'K2 Contact', contactEmail: `${t}contact@mail.test`},
            users: keys.map((k) => ({username: u(k), roles: PEOPLE[k][2], givenName: PEOPLE[k][0], familyName: PEOPLE[k][1]}))});
        const ctxPath = ctx.path || t;
        P.fact('context', ctxPath);
        const W = {t, u, ctxPath, subs: {}};
        const role = (k) => ({rse: {role: 'sectionEditor', recommendOnly: true}, du: {role: 'copyeditor'}}[k] || {role: PEOPLE[k][2][0]});
        W.seed = async (key, people, body = {}) => {
            const r = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: ctxPath, submitter: u('au'), title: `${key} ${t}`,
                participants: people.map((k) => ({username: u(k), ...role(k)})), ...body});
            W.subs[key] = {id: r.submissionId, rounds: r.reviewRounds, stageId: r.stageId};
            log(`[seed ${key}] #${r.submissionId} stage ${r.stageId}`);
            return W.subs[key];
        };
        /** The account's own browser, kept for the part (at most five open). */
        W.as = async (who) => {
            if (!P.sessions.has(who)) {
                while (P.sessions.size >= 5) await P.end([...P.sessions.keys()][0]);
                const s = await launch(app);
                s.asked = [];
                s.page.on('dialog', async (d) => { s.asked.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
                await signIn(s.page, u(who), {contextPath: ctxPath});
                P.sessions.set(who, s);
            } else { const s = P.sessions.get(who); P.sessions.delete(who); P.sessions.set(who, s); }
            return P.sessions.get(who).page;
        };
        W.url = (key, menu, author) => app.url(`/index.php/${ctxPath}/en/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${W.subs[key].id}${menu ? `&workflowMenuKey=${menu}` : ''}`);
        const ready = async (page) => {
            await page.locator('[role="dialog"]:visible').first().waitFor({timeout: 45_000}).catch(() => {});
            await idle(page);
            await L.grid(page).waitFor({timeout: 6_000}).catch(() => {});
            await idle(page); await sleep(500);
        };
        const short = (i) => ({notice: i.notice, ...(i.status.length ? {status: i.status} : {}), discussions: i.discussions, files: i.files, ...(i.text ? {text: i.text} : {}), ...(i.open > 1 ? {windowsOpen: i.open} : {})});
        /** The screen as it stands, no landing. */
        W.now = async (who, label) => {
            const page = await W.as(who);
            await idle(page); await sleep(1200); await idle(page);
            const info = await wfInfo(page);
            const s = await screen(page);
            record(`${P.name}-${label}`, {...s, info});
            await shot(page, `${P.name}-${label}`).catch(() => {});
            P.fact(label, {...short(info), ...(s.notices && s.notices.length ? {toasts: s.notices.map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 160))} : {})});
            return info;
        };
        W.open = async (who, key, label, {menu = 'workflow_4', author = ['au', 'tr'].includes(who)} = {}) => {
            const page = await W.as(who);
            await page.goto(W.url(key, menu, author)); await ready(page);
            return W.now(who, label);
        };
        W.reload = async (who, label) => { const page = await W.as(who); await page.reload(); await ready(page); return W.now(who, label); };

        /** A decision pressed and walked to its end, then "View Submission Summary". */
        W.decide = async (who, key, name, label, menu) => {
            const page = await W.as(who);
            await page.goto(W.url(key, menu)); await ready(page);
            const btn = page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name, exact: true}).first();
            await loc(page, `decision "${name}"`, btn);
            await btn.waitFor({timeout: 20_000}).catch(async () => { P.fact(`${label}-buttons`, (await wfInfo(page)).decisions); });
            await btn.click({timeout: 5_000});
            // below the journal's minimum of reviews, or a choice of round: recorded, never guessed
            await page.waitForURL(/decision\/record/, {timeout: 30_000}).catch(async () => { await W.now(who, `${label}-no-wizard`); });
            const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
            for (let n = 0; n < 6; n++) {
                await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
                await idle(page); await sleep(400);
                if (await rec.isVisible().catch(() => false)) break;
                await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page);
            }
            const heading = flat(await page.locator('h1').first().innerText().catch(() => null), 120);
            await rec.click();
            const done = page.locator('[role="dialog"]:visible').last();
            await done.waitFor({timeout: 45_000}); await idle(page);
            const text = flat(await done.innerText(), 300);
            record(`${P.name}-${label}-recorded`, await screen(page));
            await done.getByRole('link', {name: 'View Submission Summary'}).click();
            await page.waitForURL(/workflowSubmissionId/, {timeout: 45_000}).catch(() => {});
            await ready(page);
            P.fact(`${label}-recorded`, {heading, text});
            return W.now(who, `${label}-landing`);
        };

        /** "Assign" on the Participants panel. */
        W.assign = async (who, person, roleLabel, label, {template, typed, recommendOnly = false, how = 'ok'} = {}) => {
            const page = await W.as(who);
            const panel = new ParticipantsPanel(page, ctxPath);
            const win = await panel.openAssign();
            await win.chooseRole(roleLabel);
            await win.search(PEOPLE[person][0]);
            await win.choosePerson(full(person));
            const box = win.recommendOnlyBox();
            if (recommendOnly) await box.check();
            if (template) await win.chooseTemplate(template);
            if (typed) await win.typeMessage(typed);
            await idle(page);
            record(`${P.name}-${label}-form`, {...(await screen(page)), templates: await win.templateOptions(), message: flat(await win.messageText().catch(() => null), 600), recommendOnly: (await box.count()) ? await box.isChecked().catch(() => null) : null});
            await shot(page, `${P.name}-${label}-form`).catch(() => {});
            if (how === 'ok') await win.ok(); else await win.cancel();
            return W.now(who, `${label}-samepage`);
        };
        W.panel = async (who) => new ParticipantsPanel(await W.as(who), ctxPath);

        /** A discussion row's "Delete" › "OK", or its "Cancel". */
        W.deleteDiscussion = async (who, subject, label) => {
            const page = await W.as(who);
            const {actions, strip} = await L.rowActions(page, subject);
            P.fact(`${label}-row-actions`, actions);
            await strip.getByRole('link', {name: 'Delete', exact: true}).click();
            await sleep(700);
            const c = await L.readConfirm(page);
            P.fact(`${label}-asks`, c && {text: c.text, buttons: c.buttons});
            const answered = page.waitForResponse((r) => /delete-?query/i.test(r.url()), {timeout: 30_000});
            await c.dlg.getByRole('button', {name: 'OK', exact: true}).click();
            const r = await answered;
            P.fact(`${label}-answer`, r.status());
            await sleep(600);
            return W.now(who, `${label}-samepage`);
        };
        W.addDiscussion = async (who, subject, names, label) => {
            const page = await W.as(who);
            const out = await L.addDiscussion(page, {tickNames: names, subject, message: `Message of ${subject}`});
            P.fact(`${label}-saved`, {status: out.status, formStillOpen: out.formStillOpen, notListed: out.notListed});
            return W.now(who, `${label}-samepage`);
        };
        /** "Add discussion" and its window left by "Cancel" (a link) or "Close". */
        W.leaveDiscussionWindow = async (who, how, label, meanwhile) => {
            const page = await W.as(who);
            const form = await L.openAdd(page);
            if (meanwhile) await meanwhile();
            const dlg = page.locator('[role="dialog"]').filter({has: form}).last();
            if (how === 'Cancel') await form.locator('a').filter({hasText: /^\s*Cancel\s*$/}).last().click();
            else await dlg.getByRole('button', {name: 'Close', exact: true}).first().click();
            await sleep(1500);
            P.fact(`${label}-asked`, P.sessions.get(who).asked.splice(0));
            return W.now(who, `${label}-samepage`);
        };

        // -- the file lists
        const top = (page) => page.locator('[role="dialog"]:visible').last();
        const select = async (page, list) => {
            const head = page.locator('h3').filter({hasText: new RegExp(`^\\s*${list}\\s*$`)});
            const wrap = page.locator('div').filter({has: head}).filter({has: page.locator('button', {hasText: 'Upload/Select Files'})}).last();
            await wrap.locator('button', {hasText: 'Upload/Select Files'}).first().click();
            await page.locator('form:has(input[name="showAllStages"], [id*="showAll"]), #manageCopyeditFilesForm, #manageFinalDraftFilesForm').last().waitFor({timeout: 45_000}).catch(() => {});
            await top(page).locator('table').first().waitFor({timeout: 45_000});
            await idle(page); await sleep(500);
        };
        const uploadInWindow = async (page, fname) => {
            await top(page).getByRole('link', {name: /^\s*Upload File\s*$/}).first().click();
            const wiz = page.locator('[role="dialog"]').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
            await wiz.locator('input[type="file"]').waitFor({state: 'attached', timeout: 45_000}); await idle(page);
            const genre = wiz.locator('select[name="genreId"]');
            if (await genre.count()) await genre.selectOption({index: 1});
            await wiz.locator('input[type="file"]').setInputFiles({name: fname, mimeType: 'application/pdf', buffer: PDF});
            await sleep(1500); await idle(page);
            for (const b of ['Continue', 'Continue', 'Complete']) { await wiz.getByRole('button', {name: b, exact: true}).click(); await sleep(1200); await idle(page); }
            await sleep(700);
            await page.locator('[role="dialog"] tr').filter({hasText: fname}).first().waitFor({timeout: 30_000});
            await idle(page);
        };
        const tickRow = async (page, fname) => {
            const cb = top(page).locator('tr').filter({hasText: fname}).locator('input[type="checkbox"]').last();
            if (!(await cb.isChecked())) await cb.check({force: true});
        };
        W.files = async (who, list, label, {upload, tick, showAll, leave = 'OK'} = {}) => {
            const page = await W.as(who);
            await select(page, list);
            if (showAll) { await top(page).getByRole('checkbox', {name: /Show files from all accessible workflow stages/}).check(); await sleep(1000); await idle(page); }
            if (upload) await uploadInWindow(page, upload);
            for (const f of [upload, tick].filter(Boolean)) if (leave === 'OK') await tickRow(page, f);
            record(`${P.name}-${label}-window`, await screen(page));
            await shot(page, `${P.name}-${label}-window`).catch(() => {});
            if (leave === 'OK') await top(page).getByRole('button', {name: 'OK', exact: true}).last().click();
            else if (leave === 'Close') await top(page).getByRole('button', {name: 'Close', exact: true}).first().click();
            else await top(page).locator('a:visible').filter({hasText: /^\s*Cancel\s*$/}).last().click();
            await sleep(1500);
            return W.now(who, `${label}-samepage`);
        };
        W.deleteFile = async (who, list, fname, label) => {
            const page = await W.as(who);
            const table = page.locator('table').filter({hasText: fname}).filter({has: page.locator('tr')});
            const head = page.locator('h3').filter({hasText: new RegExp(`^\\s*${list}\\s*$`)});
            const wrap = page.locator('div').filter({has: head}).filter({has: table}).last();
            await wrap.locator('tr').filter({hasText: fname}).first().locator('button[aria-haspopup="menu"]').click();
            await page.getByRole('menuitem', {name: 'Delete', exact: true}).click();
            const dlg = page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure'}).last();
            await dlg.waitFor({timeout: 20_000});
            await dlg.getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(1500);
            return W.now(who, `${label}-samepage`);
        };
        /** The Author's My Submissions row, as text. */
        W.cell = async (key, label) => {
            const page = await W.as('au');
            await page.goto(app.url(`/index.php/${ctxPath}/en/dashboard/mySubmissions`)); await idle(page); await sleep(800);
            const row = page.locator('main tr').filter({hasText: `${key} ${t}`}).first();
            record(`${P.name}-${label}`, await screen(page));
            P.fact(label, flat(await row.innerText().catch(() => null), 300));
        };
        return W;
    }

    const SE = isOMP ? 'Series editor' : 'Section editor';
    const ED = isOMP ? 'Press editor' : 'Journal editor';
    const CE = 'Copyeditor';

    // ------------------------------------------------------------------------------------------ arrive
    await part('arrive', async (P) => {
        const W = await world(P, Object.keys(PEOPLE).filter((k) => !['nse', 'nre', 'ned', 'ce2'].includes(k)));
        const done = [{username: W.u('rv'), status: 'completed'}];
        const round = (stage, reviewers) => [{...(isOMP ? {stage} : {}), files: [{file: 'notes.md'}], reviewers}];
        const key3 = (s) => `workflow_${s.rounds[s.rounds.length - 1].stageId}_${s.rounds[s.rounds.length - 1].id}`;

        await P.sect('R1', async () => {
            const everyone = ['ed', 'pe', 'se', 'rse', ...(isOMP ? [] : ['ge']), 'ce', 'mk', 'du', 'tr'];
            const s = await W.seed('R1', everyone, {decisions: [EXT], reviewRounds: round('external', done)});
            await W.decide('ed', 'R1', 'Accept Submission', 'R1-ed-accept', key3(s));
            await W.reload('ed', 'R1-ed-reload');
            for (const who of ['se', 'rse', 'pe', ...(isOMP ? [] : ['ge']), 'mgr', 'ed2', 'pe2', 'admin', 'ce', 'mk', 'du', 'au', 'tr']) await P.sect(`R1-${who}`, () => W.open(who, 'R1', `R1-${who}`));
            for (const k of ['pe', 'pe2', 'ge', 'admin', 'mk', 'du', 'tr', 'mgr']) await P.end(k);
        });
        await P.sect('S1', async () => {
            await W.seed('S1', ['ed', 'se', 'rse']);
            await W.decide('ed', 'S1', 'Accept and Skip Review', 'S1-ed-skip', 'workflow_1');
            await W.reload('ed', 'S1-ed-reload');
            await W.open('se', 'S1', 'S1-se'); await W.open('rse', 'S1', 'S1-rse');
        });
        if (isOMP) await P.sect('I1', async () => {
            const s = await W.seed('I1', ['ed', 'se'], {decisions: ['sendInternalReview'], reviewRounds: round('internal', [{username: W.u('ri'), status: 'completed'}])});
            await W.decide('ed', 'I1', 'Accept Submission', 'I1-ed-accept', key3(s));
            await W.reload('ed', 'I1-ed-reload'); await W.open('se', 'I1', 'I1-se');
            await W.assign('ed', 'ce', CE, 'I1-ed-assign-request', {template: 'Request Copyedit'});
            await W.reload('ed', 'I1-ed-assign-request-reload'); await W.open('se', 'I1', 'I1-se-assign-request');
        });
        // on to Production and back: from "Assign a copyeditor…", from "Awaiting Copyedits.", with a copyedited file
        for (const [key, before] of [['B1', null], ['B2', 'disc'], ['B3', 'file']]) await P.sect(key, async () => {
            await W.seed(key, ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', key, `${key}-ed-before`);
            if (before === 'disc') { await W.addDiscussion('ed', `Talk ${key}`, [full('se')], `${key}-ed-disc`); await W.reload('ed', `${key}-ed-disc-reload`); }
            if (before === 'file') { await W.files('ed', 'Copyedited Files', `${key}-ed-file`, {upload: 'polished.pdf'}); }
            await W.decide('ed', key, 'Send To Production', `${key}-ed-send`, 'workflow_4');
            await W.open('ed', key, `${key}-ed-inproduction`); await W.open('se', key, `${key}-se-inproduction`);
            await W.decide('ed', key, 'Back To Copyediting', `${key}-ed-back`, 'workflow_5');
            await W.reload('ed', `${key}-ed-back-reload`); await W.open('se', key, `${key}-se-back`);
        });
        // out by "Cancel Copyediting", and in again
        await P.sect('C1', async () => {
            const s = await W.seed('C1', ['ed', 'se'], {decisions: [EXT, 'accept'], reviewRounds: round('external', done)});
            await W.open('ed', 'C1', 'C1-ed-before');
            await W.decide('ed', 'C1', 'Cancel Copyediting', 'C1-ed-cancel', 'workflow_4');
            await W.open('ed', 'C1', 'C1-ed-copyediting-after-cancel'); await W.open('se', 'C1', 'C1-se-copyediting-after-cancel');
            await W.decide('ed', 'C1', 'Accept Submission', 'C1-ed-accept-again', key3(s));
            await W.reload('ed', 'C1-ed-accept-again-reload'); await W.open('se', 'C1', 'C1-se-accept-again');
        });
    });

    // ------------------------------------------------------------------------------------------ assign
    await part('assign', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'rse', 'ce', 'ce2', 'au']);
        const readers = async (key, label, list) => { for (const who of list) await W.open(who, key, `${label}-${who}`); };
        await P.sect('A1', async () => {
            await W.seed('A1', ['ed', 'se', 'rse'], {decisions: ACCEPTED});
            await W.open('ed', 'A1', 'A1-ed-fresh');
            await W.assign('ed', 'ce', CE, 'A1-ed-cancelled', {template: 'Request Copyedit', how: 'cancel'});
            await W.reload('ed', 'A1-ed-cancelled-reload');
            await W.assign('ed', 'ce', CE, 'A1-ed-nomsg');
            await W.reload('ed', 'A1-ed-nomsg-reload'); await readers('A1', 'A1-nomsg', ['se', 'ce']);
            await W.assign('ed', 'ce2', CE, 'A1-ed-request', {template: 'Request Copyedit'});
            await W.reload('ed', 'A1-ed-request-reload'); await readers('A1', 'A1-request', ['se', 'rse', 'mgr', 'ce2', 'au']);
            const d = await W.open('ed', 'A1', 'A1-ed-before-delete');
            await W.deleteDiscussion('ed', d.discussions[0].split(' ').slice(0, 3).join(' '), 'A1-ed-delete').catch(async () => W.deleteDiscussion('ed', 'copyedit', 'A1-ed-delete2'));
            await W.reload('ed', 'A1-ed-delete-reload'); await readers('A1', 'A1-delete', ['se', 'rse']);
        });
        await P.sect('A2', async () => {
            await W.seed('A2', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('se', 'A2', 'A2-se-fresh');
            await W.assign('se', 'ce', CE, 'A2-se-discussion-template', {template: 'Discussion (Copyediting)'});
            await W.reload('se', 'A2-se-discussion-template-reload'); await readers('A2', 'A2-after', ['ed']);
        });
        await P.sect('A3', async () => {
            await W.seed('A3', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', 'A3', 'A3-ed-fresh');
            await W.assign('ed', 'ce', CE, 'A3-ed-typed', {typed: 'Please copyedit this.'});
            await W.reload('ed', 'A3-ed-typed-reload'); await readers('A3', 'A3-after', ['se']);
        });
        // accepted without review: a Copyeditor with no message, then with "Request Copyedit"
        await P.sect('A4', async () => {
            await W.seed('A4', ['ed', 'se'], {decisions: ['skipExternalReview']});
            await W.open('ed', 'A4', 'A4-ed-fresh');
            await W.assign('ed', 'ce', CE, 'A4-ed-nomsg'); await W.reload('ed', 'A4-ed-nomsg-reload');
            await W.assign('ed', 'ce2', CE, 'A4-ed-request', {template: 'Request Copyedit'});
            await W.reload('ed', 'A4-ed-request-reload'); await readers('A4', 'A4-after', ['se']);
        });
        await P.sect('A5', async () => {
            await W.seed('A5', ['ed', 'se', 'ce'], {decisions: ACCEPTED});
            await W.open('ed', 'A5', 'A5-ed-fresh');
            const win = await (await W.panel('ed')).openNotify(full('ce'));
            await win.typeMessage('A word about the text.'); await win.send();
            await W.now('ed', 'A5-ed-notify-samepage'); await W.reload('ed', 'A5-ed-notify-reload'); await readers('A5', 'A5-after', ['se']);
        });
    });

    // ------------------------------------------------------------------------------------------ disc
    await part('disc', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'rse', 'ce', 'au']);
        for (const [key, body] of [['D1', {decisions: ACCEPTED}], ['D2', {decisions: ['skipExternalReview']}]]) await P.sect(key, async () => {
            await W.seed(key, ['ed', 'se', 'rse'], body);
            await W.open('ed', key, `${key}-ed-fresh`); await W.open('se', key, `${key}-se-fresh`);
            await W.addDiscussion('ed', `First ${key}`, [full('se')], `${key}-ed-add`);
            await W.now('se', `${key}-se-page-left-open`);
            await W.reload('ed', `${key}-ed-add-reload`); await W.reload('se', `${key}-se-add-reload`); await W.open('rse', key, `${key}-rse-add`); await W.open('mgr', key, `${key}-mgr-add`);
            await W.addDiscussion('ed', `Second ${key}`, [full('se')], `${key}-ed-add2`);
            await W.deleteDiscussion('ed', `First ${key}`, `${key}-ed-del1`); await W.reload('ed', `${key}-ed-del1-reload`);
            await W.deleteDiscussion('ed', `Second ${key}`, `${key}-ed-del2`); await W.reload('ed', `${key}-ed-del2-reload`);
            await W.open('se', key, `${key}-se-del2`); await W.open('rse', key, `${key}-rse-del2`); await W.open('mgr', key, `${key}-mgr-del2`);
        });
        // the "—" row, by each level; then the tab closed instead of a reload
        for (const [key, who, body] of [['U1', 'ed', {decisions: ACCEPTED}], ['U2', 'se', {decisions: ACCEPTED}], ['U3', 'ed', {decisions: ['skipExternalReview']}]]) await P.sect(key, async () => {
            await W.seed(key, ['ed', 'se'], body);
            const other = who === 'ed' ? 'se' : 'ed';
            await W.open(who, key, `${key}-${who}-fresh`);
            await W.leaveDiscussionWindow(who, 'Cancel', `${key}-${who}-cancel`);
            await W.open('mgr', key, `${key}-mgr-unsaved-only`);
            await W.reload(who, `${key}-${who}-unsaved-only-reload`);
            await W.open(other, key, `${key}-${other}-unsaved-only`);
            await W.addDiscussion(who, `Real ${key}`, [full(other)], `${key}-${who}-real`);
            const a = await W.open(who, key, `${key}-${who}-real-reopened`);
            if (!a.discussions.some((r) => /^\W*—/.test(r))) await W.leaveDiscussionWindow(who, 'Cancel', `${key}-${who}-cancel2`);
            // a Section Editor is offered no "Delete" on a discussion: the Editor deletes it
            if (who !== 'ed') await W.open('ed', key, `${key}-ed-before-del-real`);
            await W.deleteDiscussion('ed', `Real ${key}`, `${key}-ed-del-real`);
            await W.open('mgr', key, `${key}-mgr-before-reload`);
            const other1 = await W.open(other, key, `${key}-${other}-before-reload`);
            for (let i = 1; i <= 4; i++) { const r = await W.reload(who, `${key}-${who}-reload${i}`); if (!r.discussions.length) break; }
            await W.open('mgr', key, `${key}-mgr-after-reloads`); await W.open(other, key, `${key}-${other}-after-reloads`);
            let left = await W.open('ed', key, `${key}-ed-before-del-unsaved`);
            for (let i = 1; left.discussions.length && i < 5; i++) { await W.deleteDiscussion('ed', '—', `${key}-ed-del-unsaved${i}`); left = await W.reload('ed', `${key}-ed-del-unsaved${i}-reload`); }
            await W.open('se', key, `${key}-se-del-unsaved`);
        });
        // "Close" takes the unsaved row away: what the notice does, on an accept without review
        for (const [key, body] of [['V1', {decisions: ['skipExternalReview']}], ['V2', {decisions: ACCEPTED}]]) await P.sect(key, async () => {
            await W.seed(key, ['ed', 'se'], body);
            await W.open('ed', key, `${key}-ed-fresh`);
            await W.leaveDiscussionWindow('ed', 'Close', `${key}-ed-close`, () => W.open('se', key, `${key}-se-while-window-open`));
            await W.reload('ed', `${key}-ed-close-reload`); await W.open('se', key, `${key}-se-close`);
        });
        await P.sect('T1', async () => {
            await W.seed('T1', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', 'T1', 'T1-ed-fresh');
            await W.addDiscussion('ed', 'Real T1', [full('se')], 'T1-ed-real');
            await W.open('ed', 'T1', 'T1-ed-real-reopened');
            await W.leaveDiscussionWindow('ed', 'Cancel', 'T1-ed-cancel');
            await W.deleteDiscussion('ed', 'Real T1', 'T1-ed-del-real');
            await W.open('se', 'T1', 'T1-se-tab-open');
            const s = P.sessions.get('ed');
            await s.page.close({runBeforeUnload: true}); await sleep(2500); await P.end('ed');
            await W.open('se', 'T1', 'T1-se-tab-closed'); await W.open('ed', 'T1', 'T1-ed-tab-closed'); await W.open('mgr', 'T1', 'T1-mgr-tab-closed');
        });
    });

    // ------------------------------------------------------------------------------------------ files
    await part('files', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'rse', 'ce', 'au']);
        await P.sect('F1', async () => {
            await W.seed('F1', ['ed', 'se', 'rse', 'ce'], {decisions: ACCEPTED, files: [{file: 'article.pdf'}]});
            await W.open('ed', 'F1', 'F1-ed-fresh'); await W.open('se', 'F1', 'F1-se-fresh'); await W.cell('F1', 'F1-cell-fresh');
            await W.files('ed', 'Draft Files', 'F1-ed-draft', {upload: 'draft-one.pdf'}); await W.reload('ed', 'F1-ed-draft-reload');
            await W.files('ed', 'Copyedited Files', 'F1-ed-upload-cancel', {upload: 'polished-one.pdf', leave: 'Cancel'}); await W.reload('ed', 'F1-ed-upload-cancel-reload');
            await W.open('se', 'F1', 'F1-se-upload-cancel');
            const info = await W.open('ed', 'F1', 'F1-ed-before-tick');
            await W.files('ed', 'Copyedited Files', 'F1-ed-tick', {tick: 'draft-one.pdf'}); await W.reload('ed', 'F1-ed-tick-reload');
            await W.open('se', 'F1', 'F1-se-tick'); await W.open('rse', 'F1', 'F1-rse-tick'); await W.cell('F1', 'F1-cell-files');
            const rows = () => W.open('ed', 'F1', 'F1-ed-rows').then((i) => (i.files['Copyedited Files'] || []).filter((r) => /\.pdf/.test(r)));
            let list = await rows(); P.fact('F1-copyedited-rows', list);
            for (let i = 1; list.length && i < 5; i++) {
                await W.deleteFile('ed', 'Copyedited Files', list[0].match(/[\w-]+\.pdf/)[0], `F1-ed-delete${i}`);
                await W.reload('ed', `F1-ed-delete${i}-reload`);
                list = await rows();
            }
            await W.open('se', 'F1', 'F1-se-deleted'); await W.open('rse', 'F1', 'F1-rse-deleted'); await W.cell('F1', 'F1-cell-deleted');
            await W.files('ed', 'Copyedited Files', 'F1-ed-ok-nothing'); await W.reload('ed', 'F1-ed-ok-nothing-reload'); await W.open('se', 'F1', 'F1-se-ok-nothing');
        });
        // the Copyeditor uploads, from "Awaiting Copyedits."; the Section Editor deletes; a discussion, then its deletion, after that
        await P.sect('F2', async () => {
            await W.seed('F2', ['ed', 'se', 'ce'], {decisions: ACCEPTED});
            await W.open('se', 'F2', 'F2-se-fresh');
            await W.addDiscussion('se', 'Talk F2', [full('ce')], 'F2-se-disc'); await W.reload('se', 'F2-se-disc-reload'); await W.open('ed', 'F2', 'F2-ed-disc');
            await W.open('ce', 'F2', 'F2-ce-before');
            await W.files('ce', 'Copyedited Files', 'F2-ce-upload', {upload: 'polished-two.pdf'});
            await W.now('se', 'F2-se-page-left-open'); await W.reload('se', 'F2-se-upload-reload'); await W.open('ed', 'F2', 'F2-ed-upload'); await W.cell('F2', 'F2-cell-upload');
            await W.deleteFile('se', 'Copyedited Files', 'polished-two.pdf', 'F2-se-delete'); await W.reload('se', 'F2-se-delete-reload'); await W.open('ed', 'F2', 'F2-ed-delete'); await W.cell('F2', 'F2-cell-delete');
            await W.addDiscussion('se', 'Later F2', [full('ce')], 'F2-se-disc2'); await W.reload('se', 'F2-se-disc2-reload'); await W.open('ed', 'F2', 'F2-ed-disc2');
        });
        // an accept without review: the first copyedited file and its deletion
        await P.sect('F3', async () => {
            await W.seed('F3', ['ed', 'se'], {decisions: ['skipExternalReview']});
            await W.open('ed', 'F3', 'F3-ed-fresh');
            await W.files('ed', 'Copyedited Files', 'F3-ed-ok-nothing'); await W.reload('ed', 'F3-ed-ok-nothing-reload');
            await W.files('ed', 'Copyedited Files', 'F3-ed-upload', {upload: 'polished-three.pdf'}); await W.reload('ed', 'F3-ed-upload-reload');
            await W.deleteFile('ed', 'Copyedited Files', 'polished-three.pdf', 'F3-ed-delete'); await W.reload('ed', 'F3-ed-delete-reload');
        });
    });

    // ------------------------------------------------------------------------------------------ late
    await part('late', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'nse', 'nre', 'ned', 'ce', 'ce2', 'au']);
        const news = ['nse', 'nre', 'ned'];
        const assignAll = async (key) => {
            await W.open('ed', key, `${key}-ed-fresh`);
            await W.assign('ed', 'nse', SE, `${key}-ed-assign-nse`); await W.reload('ed', `${key}-ed-assign-nse-reload`);
            await W.assign('ed', 'nre', SE, `${key}-ed-assign-nre`, {recommendOnly: true}); await W.reload('ed', `${key}-ed-assign-nre-reload`);
            await W.assign('ed', 'ned', ED, `${key}-ed-assign-ned`); await W.reload('ed', `${key}-ed-assign-ned-reload`);
            for (const who of news) await W.open(who, key, `${key}-${who}-assigned`);
        };
        await P.sect('L1', async () => {
            await W.seed('L1', ['ed', 'se'], {decisions: ACCEPTED}); await assignAll('L1');
            await W.assign('ed', 'ce', CE, 'L1-ed-ce-nomsg'); for (const who of news) await W.open(who, 'L1', `L1-${who}-ce-nomsg`);
            await W.open('ed', 'L1', 'L1-ed-again');
            await W.assign('ed', 'ce2', CE, 'L1-ed-request', {template: 'Request Copyedit'});
            for (const who of ['ed', 'se', ...news]) await W.open(who, 'L1', `L1-${who}-request`);
        });
        await P.sect('L2', async () => {
            await W.seed('L2', ['ed', 'se'], {decisions: ACCEPTED}); await assignAll('L2');
            await W.open('ed', 'L2', 'L2-ed-again');
            await W.addDiscussion('ed', 'Talk L2', [full('se')], 'L2-ed-disc');
            for (const who of ['ed', ...news]) await W.open(who, 'L2', `L2-${who}-disc`);
        });
        // a participant removed: the others' boxes, and the removed editor's own
        await P.sect('L3', async () => {
            await W.seed('L3', ['ed', 'se', 'ce'], {decisions: ACCEPTED}); await assignAll('L3');
            await W.open('mgr', 'L3', 'L3-mgr-before');
            const rm = async (who, label) => { const dlg = await (await W.panel('mgr')).openRemove(full(who)); await dlg.ok(); await W.now('mgr', `${label}-samepage`); await W.reload('mgr', `${label}-reload`); };
            await rm('ce', 'L3-mgr-remove-ce');
            for (const who of ['ed', ...news]) await W.open(who, 'L3', `L3-${who}-ce-removed`);
            await rm('ed', 'L3-mgr-remove-ed');
            await W.open('ed', 'L3', 'L3-ed-removed');
            await W.open('se', 'L3', 'L3-se-ed-removed');
            await W.addDiscussion('se', 'Talk L3', [full('nse')], 'L3-se-disc');
            await W.open('ed', 'L3', 'L3-ed-removed-after-disc'); await W.open('se', 'L3', 'L3-se-after-disc');
        });
        // the accept without review, an editor removed
        await P.sect('L4', async () => {
            await W.seed('L4', ['ed', 'se', 'ce'], {decisions: ['skipExternalReview']});
            await W.open('ed', 'L4', 'L4-ed-fresh');
            await W.assign('ed', 'nse', SE, 'L4-ed-assign-nse'); await W.reload('ed', 'L4-ed-assign-nse-reload'); await W.open('nse', 'L4', 'L4-nse-assigned');
            await W.assign('ed', 'ned', ED, 'L4-ed-assign-ned-request', {template: 'Discussion (Copyediting)'}); await W.reload('ed', 'L4-ed-assign-ned-reload'); await W.open('ned', 'L4', 'L4-ned-assigned');
        });
        await P.sect('L5', async () => {
            await W.seed('L5', ['ed', 'se', 'ce'], {decisions: ['skipExternalReview']});
            await W.open('ed', 'L5', 'L5-ed-fresh');
            const dlg = await (await W.panel('ed')).openRemove(full('ce')); await dlg.ok();
            await W.now('ed', 'L5-ed-remove-ce-samepage'); await W.reload('ed', 'L5-ed-remove-ce-reload'); await W.open('se', 'L5', 'L5-se-remove-ce');
        });
    });

    // ------------------------------------------------------------------------------------------ back
    await part('back', async (P) => {
        const W = await world(P, ['ed', 'se', 'ce', 'ce2', 'au']);
        // back from Production: a Copyeditor with no message, then with "Request Copyedit"
        await P.sect('K1', async () => {
            await W.seed('K1', ['ed', 'se'], {decisions: [...ACCEPTED, 'sendToProduction']});
            await W.decide('ed', 'K1', 'Back To Copyediting', 'K1-ed-back', 'workflow_5');
            await W.assign('ed', 'ce', CE, 'K1-ed-nomsg'); await W.reload('ed', 'K1-ed-nomsg-reload');
            await W.assign('ed', 'ce2', CE, 'K1-ed-request', {template: 'Request Copyedit'}); await W.reload('ed', 'K1-ed-request-reload'); await W.open('se', 'K1', 'K1-se-request');
        });
        // back with a discussion standing: a second one saved, then both deleted
        await P.sect('K2', async () => {
            await W.seed('K2', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', 'K2', 'K2-ed-fresh'); await W.addDiscussion('ed', 'First K2', [full('se')], 'K2-ed-disc');
            await W.decide('ed', 'K2', 'Send To Production', 'K2-ed-send', 'workflow_4');
            await W.decide('ed', 'K2', 'Back To Copyediting', 'K2-ed-back', 'workflow_5');
            await W.addDiscussion('ed', 'Second K2', [full('se')], 'K2-ed-disc2'); await W.reload('ed', 'K2-ed-disc2-reload'); await W.open('se', 'K2', 'K2-se-disc2');
            await W.deleteDiscussion('ed', 'First K2', 'K2-ed-del1'); await W.reload('ed', 'K2-ed-del1-reload');
            await W.deleteDiscussion('ed', 'Second K2', 'K2-ed-del2'); await W.reload('ed', 'K2-ed-del2-reload'); await W.open('se', 'K2', 'K2-se-del2');
        });
    });

    // ------------------------------------------------------------------------------------------ gone
    await part('gone', async (P) => {
        const W = await world(P, ['mgr', 'ed', 'se', 'ce', 'au']);
        const remove = async (who, label) => { const dlg = await (await W.panel('mgr')).openRemove(full(who)); await dlg.ok(); await W.now('mgr', `${label}-samepage`); };
        // an Editor and a Section Editor removed while their box stands; the submission then moves on, and comes back
        await P.sect('G1', async () => {
            await W.seed('G1', ['ed', 'se'], {decisions: ACCEPTED});
            await W.open('ed', 'G1', 'G1-ed-fresh'); await W.open('mgr', 'G1', 'G1-mgr-fresh');
            await remove('ed', 'G1-mgr-remove-ed'); await W.open('ed', 'G1', 'G1-ed-removed');
            await remove('se', 'G1-mgr-remove-se'); await W.open('se', 'G1', 'G1-se-removed');
            await W.decide('mgr', 'G1', 'Send To Production', 'G1-mgr-send', 'workflow_4');
            await W.open('ed', 'G1', 'G1-ed-removed-inproduction'); await W.open('mgr', 'G1', 'G1-mgr-inproduction');
            await W.decide('mgr', 'G1', 'Back To Copyediting', 'G1-mgr-back', 'workflow_5');
            await W.open('ed', 'G1', 'G1-ed-removed-back');
        });
        // a file uploaded in the "Copyedited Files" window and the window left by "Close"; the box, then the Copyeditor's own "OK"
        await P.sect('G2', async () => {
            await W.seed('G2', ['ed', 'se', 'ce'], {decisions: ACCEPTED});
            await W.open('ce', 'G2', 'G2-ce-fresh');
            await W.files('ce', 'Copyedited Files', 'G2-ce-upload-close', {upload: 'polished-four.pdf', leave: 'Close'});
            P.fact('G2-ce-asked', P.sessions.get('ce').asked.splice(0));
            await W.open('ed', 'G2', 'G2-ed-upload-close'); await W.open('se', 'G2', 'G2-se-upload-close'); await W.cell('G2', 'G2-cell-upload-close');
            await W.reload('ce', 'G2-ce-reload'); await W.files('ce', 'Copyedited Files', 'G2-ce-ok');
            await W.open('ed', 'G2', 'G2-ed-ok'); await W.open('se', 'G2', 'G2-se-ok');
        });
        // published while it sits at Copyediting: the box still stands
        await P.sect('G3', async () => {
            await W.seed('G3', ['ed', 'se'], {decisions: ACCEPTED, published: true});
            await W.open('ed', 'G3', 'G3-ed-published'); await W.open('se', 'G3', 'G3-se-published');
        });
    });

    // ------------------------------------------------------------------------------------------ ops
    await part('ops', async (P) => {
        const t = tag('u32vk2');
        await app.api.createContext({tag: t, users: [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}se`, roles: ['sectionEditor']}, {username: `${t}au`, roles: ['author']}]});
        const s = await app.api.createSubmission({tag: `${t}p`, context: t, submitter: `${t}au`, participants: [{username: `${t}se`, role: 'sectionEditor'}]});
        for (const who of ['mgr', 'se']) await P.sect(who, async () => {
            const {page, close} = await launch(app);
            await signIn(page, `${t}${who}`, {contextPath: t});
            for (const menu of ['workflow_5', 'workflow_4']) {
                await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${s.submissionId}&workflowMenuKey=${menu}`));
                await page.locator('[role="dialog"]:visible').first().waitFor({timeout: 45_000}).catch(() => {});
                await idle(page); await sleep(800);
                const info = await wfInfo(page);
                record(`ops-${who}-${menu}`, {...(await screen(page)), info}); await shot(page, `ops-${who}-${menu}`).catch(() => {});
                P.fact(`${who}-${menu}`, {url: info.url, notice: info.notice, headings: info.headings, menu: await page.locator('[role="dialog"]:visible nav a').allInnerTexts().then((a) => a.map((x) => flat(x, 40)))});
            }
            await close();
        });
    });
});
