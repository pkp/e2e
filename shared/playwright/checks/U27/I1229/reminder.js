// U27 claim check, chunk I1229 (incidental of 2026-12-25), OJS and OMP (OPS has no review): the subject of the email
// "Send Reminder" sends when another template is chosen in the "Review Reminder" window.
// Spec: docs/specs/U27-*.md "Send Review Reminder window" (Fields), Rule 13, Side effects, register A26.
//
// One scratch journal; the manager adds a second template with its own subject to "Review Reminder" (Settings ›
// Workflow › Emails) and reads it back. One submission in review with four reviewers whose response is overdue:
//   default    sent as the window opens                     (Section Editor)
//   chosen     the second template chosen, then sent        (Section Editor)
//   manager    the same                                     (Journal Manager)
//   back       the second chosen, then the default again    (Section Editor)
//   edited     the default template's subject edited on the Emails screen, then the second template chosen and sent,
//   plain      and, to the "default" reviewer again, the window sent as it opens
//   PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK1 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U27/I1229/reminder.js
// (then omp, then both with PROBE_RUN=r2). Facts in reminder-facts-<run>-<app>.json; no assertions. Uses makeResponseOverdue,
// chooseTemplate, letterReady and waitMail of ../../issues/reminder-url-tag-sent-as-placeholder/lib.js.
const {forEachApp, launch, signIn, screen, shot, record, idle, tag} = require('../../../probe');
const L = require('../../issues/reminder-url-tag-sent-as-placeholder/lib');
const flat = L.flat;

forEachApp(async (app) => {
    if (app.name === 'ops') return;
    const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
    const t = tag('ik1rem');
    const RV = {default: 'Dina', chosen: 'Cleo', manager: 'Max', back: 'Bea', edited: 'Edda'};
    const c = await app.api.createContext({
        tag: t, context: {name: 'Reminder Review', acronym: 'RR', contactName: 'Mia Manager', contactEmail: `${t}contact@mail.test`},
        users: [
            {username: `${t}mgr`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
            {username: `${t}se`, roles: ['sectionEditor'], givenName: 'Sol', familyName: 'Section'},
            {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'},
            ...Object.entries(RV).map(([k, g]) => ({username: `${t}${k}`, roles: ['externalReviewer'], givenName: g, familyName: 'Reader'})),
        ],
    });
    const J = c.path || t;
    const sub = await app.api.createSubmission({
        tag: `${t}s`, context: J, submitter: `${t}au`, title: 'Reminded paper', decisions: ['sendExternalReview'],
        participants: [{username: `${t}se`, role: 'sectionEditor'}],
        reviewRounds: [{reviewers: Object.keys(RV).map((k) => ({username: `${t}${k}`}))}],
    });
    record('reminder-seed', {J, sub});
    const A = Object.create(app, {contextPath: {value: J, enumerable: true}});
    const M = await launch(app);
    const E = await launch(app);
    const step = async (k, fn, page) => {
        let v;
        try { v = (await fn()) ?? 'done'; } catch (e) {
            v = {FAILED: String(e.message || e).slice(0, 600)};
            await shot(page, `reminder-${k}-failed`, {viewport: true}).catch(() => {});
        }
        record('reminder-facts', {[k]: v}, {merge: true});
        console.log(`[${app.name}] ${k}: ${JSON.stringify(v).slice(0, 1200)}`);
    };
    const ALT = {name: 'Second reminder', subject: 'Our own second reminder', text: 'Second reminder letter.'};
    const emails = new ManageEmailsPage(M.page, J);
    const templates = async (k) => {
        await emails.goto();
        const win = await emails.openMailable('Review Reminder');
        const rows = await emails.templateRowsRead(win);
        const out = {rows};
        for (const r of rows) {
            const form = await emails.openTemplate(win, r.name);
            out[r.name] = await form.locator('input[name^="subject"]').first().inputValue();
            record(`reminder-${k}-${r.name.replace(/\W+/g, '')}`, await screen(M.page));
            await emails.goto();
            await emails.openMailable('Review Reminder');
        }
        return out;
    };
    const send = async (page, who, choose) => {
        const g = `${RV[who]} Reader`;
        const modal = await L.openWorkflow(page, A, sub.submissionId);
        const row = L.reviewerRow(modal, g);
        const out = {row: flat(await row.first().innerText(), 200)};
        const since = new Date(Date.now() - 1000);
        const win = await L.R().openSendReminder(page, row);
        await L.letterReady(page, win);
        const list = win.locator('select#template, select[id^="template"]').first();
        out.offered = (await list.count()) ? await list.locator('option').allInnerTexts() : null;
        for (const [name, text] of choose) out[`chose ${name}`] = await L.chooseTemplate(page, win, name, text);
        out.selected = (await list.count()) ? await list.locator('option:checked').innerText() : null;
        out.letter = flat(await L.letter(win).innerText(), 160);
        out.subjectShown = await win.locator('input[name*="subject" i]:visible').count();
        record(`reminder-${who}-window`, await screen(page));
        await shot(page, `reminder-${who}-window`, {viewport: true});
        await L.R().submitSendReminder(page, win);
        await idle(page);
        const s = await screen(page);
        out.notices = s.notices;
        const m = await L.waitMail(app, `${t}${who}@mail.test`, since, () => true);
        out.mail = {subject: m.subject, text: m.text.slice(0, 160)};
        return out;
    };
    try {
        await signIn(M.page, `${t}mgr`, {contextPath: J});
        await signIn(E.page, `${t}se`, {contextPath: J});
        await step('add-template', async () => {
            await emails.goto();
            const win = await emails.openMailable('Review Reminder');
            const form = await emails.openAddTemplate(win);
            await emails.nameBox().fill(ALT.name);
            await emails.subjectBox().fill(ALT.subject);
            await emails.typeBody(ALT.text);
            await emails.save(form);
            return templates('stored');
        }, M.page);
        await step('overdue', async () => { // each row's "Edit": yesterday as "Response Due Date"
            const rows = [];
            for (const k of Object.keys(RV)) rows.push((await L.makeResponseOverdue(M.page, A, sub.submissionId, `${RV[k]} Reader`)).row);
            return rows;
        }, M.page);
        await step('default', () => send(E.page, 'default', []), E.page);
        await step('chosen', () => send(E.page, 'chosen', [[ALT.name, ALT.text]]), E.page);
        await step('manager', () => send(M.page, 'manager', [[ALT.name, ALT.text]]), M.page);
        await step('back', () => send(E.page, 'back', [[ALT.name, ALT.text], ['Review Reminder', 'Just a gentle reminder']]), E.page);
        await step('edit-default-subject', async () => {
            await emails.goto();
            const win = await emails.openMailable('Review Reminder');
            const form = await emails.openTemplate(win, 'Review Reminder');
            await form.locator('input[name^="subject"]').first().fill('Edited default reminder subject');
            await emails.save(form);
            return templates('edited');
        }, M.page);
        await step('edited', () => send(E.page, 'edited', [[ALT.name, ALT.text]]), E.page);
        await step('plain', () => send(E.page, 'default', []), E.page);
    } finally {
        await M.close();
        await E.close();
    }
});
