// Kept walk for docs/issues/pkp-lib-10045-reminder-url-tag-sent-as-placeholder.md (pkp/pkp-lib#10045).
// On PKP's default test dataset, journal and press: dbarnes makes a reviewer's response overdue, opens
// the row's "Send Reminder" window, puts the "Insert Tag" menu's only entry in the letter and sends it;
// the reviewer's email is read. Run:
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp \
//     shared/playwright/checks/issues/reminder-url-tag-sent-as-placeholder/walk.js [template|neighbour]
// template (main only): rvaca first adds a second template to "Review Reminder" and to "Reviewer
//   Unassign" on Settings > Workflow > Emails; each is chosen in its window before the tag is inserted.
// neighbour: the other reviewer's reminder is sent as the window opens, with no tag.
const {forEachApp, launch, signIn, signOut, idle, record, screen, note} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.argv.slice(2).find((a) => /^(template|neighbour)$/.test(a)) || process.env.WALK_MODE || 'steps';

forEachApp(async (app) => {
    const c = L.CASES[app.name];
    if (!c) return; // a preprint server has no review
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const step = async (key, fn) => {
        try {
            facts[key] = (await fn()) ?? 'done';
        } catch (e) {
            facts[key] = {error: L.flat(e.message, 500)};
            note(`10045 walk (${app.name}, ${MODE}): step ${key} failed: ${L.flat(e.message, 200)}`);
        }
        console.log(app.name, key, JSON.stringify(facts[key]));
        return facts[key];
    };
    const {page, close} = await launch(app);
    try {
        const ALT = {
            remind: {name: `Second reminder lt25i ${app.name}`, subject: `Second reminder lt25i ${app.name}`, text: 'Second reminder letter lt25i.'},
            unassign: {name: `Second unassign lt25i ${app.name}`, subject: `Second unassign lt25i ${app.name}`, text: 'Second unassign letter lt25i.'},
        };
        if (MODE === 'template') {
            const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
            await signIn(page, 'rvaca', {contextPath: app.contextPath});
            for (const [key, mailable] of [['remind', 'Review Reminder'], ['unassign', 'Reviewer Unassign']]) {
                await step(`t0-add-${key}`, async () => {
                    const emails = new ManageEmailsPage(page, app.contextPath);
                    await emails.goto();
                    const win = await emails.openMailable(mailable);
                    // not addTemplate(): its box locators match two languages' boxes on the bilingual dataset
                    const form = await emails.openAddTemplate(win);
                    await emails.nameBox().fill(ALT[key].name);
                    await emails.subjectBox().fill(ALT[key].subject);
                    await emails.typeBody(ALT[key].text);
                    await emails.save(form);
                    return {rows: (await emails.templateRowsRead(win)).map((r) => r.name)};
                });
            }
            await signOut(page);
        }
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        const since = new Date();
        const who = MODE === 'neighbour' ? c.b : c.a;
        await step('s2-overdue', async () => (await L.makeResponseOverdue(page, app, c.id, who.name)).row);
        let win;
        await step('s3-window', async () => {
            win = await L.R().openSendReminder(page, L.reviewerRow(await L.openWorkflow(page, app, c.id), who.name));
            await L.letterReady(page, win);
            record('s3-window', await screen(page));
            return {letter: L.flat(await L.letter(win).innerText())};
        });
        if (MODE === 'template') await step('s3-template', () => L.chooseTemplate(page, win, ALT.remind.name, ALT.remind.text));
        if (MODE !== 'neighbour') await step('s4-tag', () => L.insertTag(page, win, 's4-tag'));
        await step('s5-send', async () => {
            await L.R().submitSendReminder(page, win);
            await idle(page);
            const after = await screen(page);
            record('s5-sent', after);
            return {notices: after.notices};
        });
        const mail = await step('s6-mail', () => L.waitMail(app, L.mailOf(who.username), since, (m) => L.REMINDER.test(m.subject) || (MODE === 'template' && m.html.includes(ALT.remind.text))));
        if (mail.lostPassword) {
            await step('s7-link', async () => {
                const b = await launch(app);
                try {
                    const resp = await b.page.goto(mail.lostPassword);
                    return {status: resp.status(), url: b.page.url().replace(/^https?:\/\/[^/]+/, ''), headings: (await b.page.getByRole('heading').allInnerTexts()).map((h) => L.flat(h, 80)).slice(0, 5)};
                } finally {
                    await b.close();
                }
            });
        }
        if (MODE === 'template') {
            // The "Unassign Reviewer" window takes its tag list from the same answer once a template is chosen
            await step('u1-window', async () => {
                await L.R().clickRowAction(page, L.reviewerRow(await L.openWorkflow(page, app, c.id), c.b.name), 'Unassign Reviewer');
                win = page.getByRole('dialog').filter({has: page.locator('form:has(textarea[id^="personalMessage"])')}).last();
                await L.letterReady(page, win);
                return {forms: await win.locator('form').evaluateAll((f) => f.map((x) => x.id))};
            });
            await step('u2-template', () => L.chooseTemplate(page, win, ALT.unassign.name, ALT.unassign.text));
            await step('u3-tag', () => L.insertTag(page, win, 'u3-tag'));
            await step('u4-send', async () => {
                const buttons = (await win.getByRole('button').allInnerTexts()).map((b) => L.flat(b, 40)).filter(Boolean);
                const saved = page.waitForResponse((r) => r.request().method() === 'POST' && /update-(unassign|cancel|clear)|unassign/i.test(r.url()), {timeout: L.T}).catch(() => null);
                await win.locator('form').getByRole('button', {name: /^(Unassign Reviewer|OK|Unassign)$/}).first().click();
                return {buttons, status: (await saved)?.status() ?? null};
            });
            await step('u5-mail', () => L.waitMail(app, L.mailOf(c.b.username), since, (m) => m.html.includes(ALT.unassign.text)));
        }
    } finally {
        record(`summary-${MODE}`, facts);
        await close();
    }
});
