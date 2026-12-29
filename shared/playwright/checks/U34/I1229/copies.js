// U34 claim check, chunk I1229 (incidental of 2026-12-24), OJS, OMP and OPS: who gets a decision letter's copy
// ("Notify All Authors") when an assigned co-author's account is disabled, or when they stand on the Contributors
// list under another address.
// Spec: docs/specs/U34-*.md Side effects "The author's email", Settings "Notify All Authors", register A14.
//
// One scratch journal; every submission is Ada Alpha's (submitter), with these co-authors assigned as Author:
//   Ben Beta     on the list with his account's address; account disabled
//   Cat Gamma    on the list under a second address; account enabled
//   Eve Epsilon  on the list with her account's address; enabled (control)
//   Fay Phi      not on the list; account disabled
// and Nina Noaccount on the list with no account (last: her copy bounds the others').
//   decline   the Section Editor records "Decline Submission" (Ben and Fay disabled before the page opens)
//   review    {OJS OMP} the manager records "Send for Review" / "Send to External Review", the same
//   midway    Ben and Fay enabled, the decision page opened, then both disabled from another browser, then recorded
//   assigned  "Notify All Authors" at the assigned authors only, Ben and Fay disabled: "Decline Submission"
//   only      an Author alone assigned, their account disabled with the page open, recorded twice; the submission after; and
//   onlyoff   the page opened once her account is disabled
// Disabling is "Disable User" on Settings › Users & Roles. Run per app, twice (r1, r2):
//   PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK1 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U34/I1229/copies.js
// Facts in copies-facts-<run>-<app>.json; no assertions. Reads no other script.
const {expect} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag} = require('../../../probe');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');
    const isOPS = app.name === 'ops';
    const t = tag('ik1cpy');
    const name = {mgr: ['Mia', 'Manager'], se: ['Sol', 'Section'], ada: ['Ada', 'Alpha'], ben: ['Ben', 'Beta'], cat: ['Cat', 'Gamma'], eve: ['Eve', 'Epsilon'], fay: ['Fay', 'Phi'], sola: ['Sola', 'Single'], solb: ['Solb', 'Single']};
    const role = {mgr: 'manager', se: 'sectionEditor'};
    const mail = (k) => `${t}${k}@mail.test`;
    const c = await app.api.createContext({
        tag: t, context: {name: 'Copies Review', acronym: 'CR', contactName: 'Mia Manager', contactEmail: `${t}contact@mail.test`},
        users: Object.entries(name).map(([k, [g, f]]) => ({username: `${t}${k}`, roles: [role[k] || 'author'], givenName: g, familyName: f})),
    });
    const J = c.path || t;
    const S = {};
    const seed = async (k, submitter, co) => {
        const list = co ? [
            {givenName: 'Ben', familyName: 'Beta', email: mail('ben')},
            {givenName: 'Cat', familyName: 'Gamma', email: `${t}cat2${k}@mail.test`},
            {givenName: 'Eve', familyName: 'Epsilon', email: mail('eve')},
        ] : [];
        const r = await app.api.createSubmission({
            tag: `${t}${k}`, context: J, submitter: `${t}${submitter}`, title: `Copies ${k} ${t}`,
            participants: [{username: `${t}se`, role: 'sectionEditor'}, ...(co ? ['ben', 'cat', 'eve', 'fay'].map((x) => ({username: `${t}${x}`, role: 'author'})) : [])],
            contributors: [...list, {givenName: 'Nina', familyName: 'Noaccount', email: `${t}nina${k}@mail.test`}],
        });
        S[k] = {id: r.submissionId, title: `Copies ${k} ${t}`, contributors: r.contributors};
    };
    for (const k of ['decline', ...(isOPS ? [] : ['review']), 'midway', 'assigned']) await seed(k, 'ada', true);
    await seed('only', 'sola', false);
    await seed('onlyoff', 'solb', false);
    record('copies-seed', {J, S});

    const M = await launch(app);
    const E = await launch(app);
    const step = async (k, fn, page) => {
        let v;
        try { v = (await fn()) ?? 'done'; } catch (e) {
            v = {FAILED: String(e.message || e).slice(0, 600)};
            if (page) await shot(page, `copies-${k}-failed`, {viewport: true}).catch(() => {});
        }
        record('copies-facts', {[k]: v}, {merge: true});
        console.log(`[${app.name}] ${k}: ${JSON.stringify(v).slice(0, 1100)}`);
        return v;
    };
    const account = async (k, action) => {
        const users = new UsersListPage(M.page, J);
        await users.goto();
        const row = users.row(mail(k));
        await users.chooseAction(row, `${action} User`);
        const win = new DisableUserWindow(M.page, `${action} ${name[k].join(' ')}`);
        await win.expectForm();
        if (action === 'Disable') await win.reason.fill('Left the project');
        await win.ok();
        await expect(users.disabledIcon(row)).toHaveCount(action === 'Disable' ? 1 : 0, {timeout: 30_000});
    };
    const openDecision = async (page, k, label) => {
        await page.goto(app.url(`/index.php/${J}/dashboard/editorial?workflowSubmissionId=${S[k].id}&workflowMenuKey=${isOPS ? 'workflow_5' : 'workflow_1'}`));
        await idle(page);
        const btn = page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: label, exact: true});
        await loc(page, `workflow: the "${label}" decision button`, btn);
        await btn.click();
        await page.waitForURL(/decision\/record/, {timeout: 30_000});
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
        await idle(page);
        await sleep(1000);
        const s = await screen(page);
        record(`copies-${k}-page`, s);
        await shot(page, `copies-${k}-page`, {viewport: true});
        const main = page.locator('main');
        const recipients = main.locator('.composer__recipients').first();
        return {
            heading: flat(await main.getByRole('heading', {level: 1}).first().innerText().catch(() => null)),
            step: flat(await main.innerText(), 400),
            to: (await recipients.count()) ? flat(await recipients.innerText()) : null,
            errors: s.errors, notices: s.notices,
        };
    };
    const send = async (page, k) => {
        const box = page.locator('main').getByRole('textbox', {name: 'Subject:', exact: true}).first();
        const marker = `IK1-${k}-${t}`;
        if (await box.isVisible()) await box.fill(`Letter ${marker}`);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
        for (let i = 0; i < 6 && !(await rec.isVisible().catch(() => false)); i++) {
            await page.getByRole('button', {name: 'Continue', exact: true}).first().click();
            await idle(page);
            await sleep(300);
        }
        const answered = page.waitForResponse((r) => /\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
        await rec.click();
        const res = await answered;
        await page.getByRole('dialog').first().waitFor({state: 'visible', timeout: 20_000}).catch(() => {});
        await sleep(500);
        const s = await screen(page);
        record(`copies-${k}-recorded`, s);
        await shot(page, `copies-${k}-recorded`, {viewport: true});
        return {status: res && res.status(), dialog: flat(s.text.dialog, 400), notices: s.notices, errors: s.errors};
    };
    const received = async (k, people) => {
        const marker = `IK1-${k}-${t}`;
        await app.mail.find({contains: marker, timeoutMs: 20_000}).catch(() => {});
        await sleep(4000);
        const seen = {};
        const full = {};
        for (const [who, address] of Object.entries(people)) {
            const list = ((await app.mail._search({to: address, contains: marker})).messages || []);
            seen[who] = [];
            full[who] = [];
            for (const m of list) {
                const f = await app.mail.fullMessage(m.ID);
                const to = (f.To || []).map((x) => x.Address);
                if (!to.includes(address)) continue;
                const text = flat((f.HTML || f.Text || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), 900);
                const copy = /The following email was sent to/.test(text);
                seen[who].push(copy ? 'copy' : 'letter');
                full[who].push({kind: copy ? 'copy' : 'letter', subject: f.Subject, from: f.From && f.From.Address, to, cc: (f.Cc || []).map((x) => x.Address), text});
            }
        }
        record(`copies-${k}-mail`, full);
        const all = Object.values(full).flat();
        const letter = all.find((x) => x.kind === 'letter');
        const copy = all.find((x) => x.kind === 'copy');
        return {seen, letterTo: letter && letter.to.map((a) => a.replace(t, '')), copySays: copy && copy.text.slice(0, 420)};
    };
    const people = (k) => ({ada: mail('ada'), ben: mail('ben'), cat: mail('cat'), catSecond: `${t}cat2${k}@mail.test`, eve: mail('eve'), fay: mail('fay'), nina: `${t}nina${k}@mail.test`});
    const REVIEW = app.name === 'omp' ? 'Send to External Review' : 'Send for Review';
    const setNotify = async (value) => {
        const page = M.page;
        await page.goto(app.url(`/index.php/${J}/management/settings/workflow`));
        await idle(page);
        const tab = page.getByRole('tab', {name: 'Emails', exact: true});
        await tab.click();
        await page.locator(`input[name="notifyAllAuthors"][value="${value}"]`).check();
        await page.getByRole('tabpanel', {name: 'Emails', exact: true}).getByRole('button', {name: 'Save', exact: true}).first().click();
        await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 15_000});
        await page.reload();
        await idle(page);
        await tab.click();
        return page.locator('input[name="notifyAllAuthors"]').evaluateAll((els) => els.filter((e) => e.checked).map((e) => (document.querySelector(`label[for="${e.id}"]`) || e.closest('label')).innerText.trim()));
    };
    try {
        await signIn(M.page, `${t}mgr`, {contextPath: J});
        await signIn(E.page, `${t}se`, {contextPath: J});
        const ep = E.page;
        await step('midway', async () => {
            const page = await openDecision(ep, 'midway', 'Decline Submission');
            await account('ben', 'Disable');
            await account('fay', 'Disable');
            return {page, recorded: await send(ep, 'midway'), ...(await received('midway', people('midway')))};
        }, ep);
        await step('decline', async () => ({page: await openDecision(ep, 'decline', 'Decline Submission'), recorded: await send(ep, 'decline'), ...(await received('decline', people('decline')))}), ep);
        if (!isOPS) await step('review', async () => ({page: await openDecision(M.page, 'review', REVIEW), recorded: await send(M.page, 'review'), ...(await received('review', people('review')))}), M.page);
        await step('assigned-setting', () => setNotify('false'), M.page);
        await step('assigned', async () => ({page: await openDecision(ep, 'assigned', 'Decline Submission'), recorded: await send(ep, 'assigned'), ...(await received('assigned', people('assigned')))}), ep);
        await step('assigned-restored', () => setNotify('true'), M.page);
        await step('only', async () => {
            const page = await openDecision(ep, 'only', 'Decline Submission');
            await account('sola', 'Disable');
            const recorded = await send(ep, 'only');
            const mails = await received('only', {author: mail('sola'), nina: `${t}ninaonly@mail.test`});
            // the refused page: "OK", "Record Decision" once more, then the submission from a fresh load
            await ep.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click();
            const again = await send(ep, 'only');
            await ep.goto(app.url(`/index.php/${J}/dashboard/editorial?workflowSubmissionId=${S.only.id}&workflowMenuKey=${isOPS ? 'workflow_5' : 'workflow_1'}`));
            await idle(ep);
            await sleep(1000);
            const s = await screen(ep);
            record('copies-only-after', s);
            await shot(ep, 'copies-only-after', {viewport: true});
            return {page, recorded, ...mails, again, after: flat(s.text.dialog, 700)};
        }, ep);
        await step('onlyoff', async () => {
            await account('solb', 'Disable');
            return {page: await openDecision(ep, 'onlyoff', 'Decline Submission'), recorded: await send(ep, 'onlyoff'), ...(await received('onlyoff', {author: mail('solb'), nina: `${t}ninaonlyoff@mail.test`}))};
        }, ep);
    } finally {
        await M.close();
        await E.close();
    }
});
