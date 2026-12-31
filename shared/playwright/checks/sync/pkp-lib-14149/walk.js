// Kept walk for the PR review of pkp/pkp-lib#12807 (PRs pkp-lib#14149 on main, #13272 on 3.5):
// a reviewer's one-click link opened by the wrong account, by the right one, by a disabled one and
// after "Unassign Reviewer". On PKP's default test dataset (a dataset fleet), journal and press:
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js <ojs|omp> \
//     shared/playwright/checks/sync/pkp-lib-14149/walk.js
// (PKP_E2E_LINE=stable-3_5_0 in front for 3.5). It leaves the reviewer enabled and unassigned.
const {forEachApp, launch, signIn, record, note, idle} = require('../../../probe');
const A9 = require('../../issues/reviewer-link-dead-after-second-request/lib.js');
const L = require('../../issues/reviewer-link-blank-page-signed-in-as-another/lib.js');
const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');
const {clickRowAction} = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');

const AUTHOR = {ojs: 'dsokoloff', omp: 'afinkel'};
const REASON = 'Left the reviewer pool';

forEachApp(async (app) => {
    const c = A9.CASES[app.name];
    if (!c) return; // a preprint server has no review
    const r = c.reviewer;
    const facts = {app: app.name, line: app.line || 'main'};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: L.flat(e.message, 400)};
            note(`${app.name}: ${key} failed: ${L.flat(e.message, 200)}`);
        }
        return facts[key];
    };
    /** A fresh browser signed in as `who` opens the link, and presses "Sign out and continue" when offered. */
    const as = async (key, who, link) => {
        const b = await launch(app);
        await signIn(b.page, who);
        await step(key, () => L.openSignedIn(b.page, app, key, link));
        await step(`${key}-still`, () => L.whoAmI(b.page, app));
        await step(`${key}-continue`, () => L.signOutAndContinue(b.page, app, `${key}-continue`, link));
        await b.close();
    };
    const setDisabled = async (page, action) => {
        const list = new UsersListPage(page, app.contextPath);
        await list.goto();
        await list.searchBox.fill(r.username);
        const row = list.row(A9.mailOf(r.username));
        await row.waitFor({timeout: A9.T});
        await idle(page);
        await list.chooseAction(row, `${action} User`).catch(() => list.chooseAction(row, action));
        const heading = page.getByRole('dialog').getByRole('heading', {name: new RegExp(`^${action}`)}).last();
        await heading.waitFor({timeout: A9.T});
        const win = new DisableUserWindow(page, (await heading.innerText()).trim());
        if (action === 'Disable') {
            await win.expectForm();
            await win.reason.fill(REASON);
        }
        await win.ok();
        await idle(page);
        return {disabled: A9.accessInvitations(app, r.username)};
    };

    const ed = await launch(app);
    const page = ed.page;
    await signIn(page, 'dbarnes');
    await step('setting', () => A9.enableOneClick(page, app));
    const since = new Date();
    await step('add', async () => A9.addReviewer(page, await A9.openWorkflow(page, app, c.a), r.name));
    const mail = await step('mail', () => A9.waitMail(app, A9.mailOf(r.username), since, A9.REQUEST));
    const link = mail.link;
    if (link) {
        await as('1-author', AUTHOR[app.name], link);
        await as('2-own', r.username, link);
        await step('3-signed-out', () => A9.openSignedOut(app, '3-signed-out', link));
        await step('4-disable', () => setDisabled(page, 'Disable'));
        await step('4-disabled-signed-out', () => A9.openSignedOut(app, '4-disabled-signed-out', link));
        await as('4-disabled-author', AUTHOR[app.name], link);
        await step('5-enable', () => setDisabled(page, 'Enable'));
        await step('5-enabled-signed-out', () => A9.openSignedOut(app, '5-enabled-signed-out', link));
        await step('6-unassign', async () => {
            const modal = await A9.openWorkflow(page, app, c.a);
            await clickRowAction(page, A9.reviewerRow(modal, r.name), 'Unassign Reviewer');
            const win = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Unassign Reviewer', exact: true})}).last();
            await win.locator('.tox-tinymce').first().waitFor({timeout: A9.T}).catch(() => {});
            await idle(page);
            await win.getByRole('button', {name: 'Unassign Reviewer', exact: true}).click();
            await A9.reviewerRow(modal, r.name).waitFor({state: 'hidden', timeout: A9.T});
            return {gone: true};
        });
        await step('6-unassigned-signed-out', () => A9.openSignedOut(app, '6-unassigned-signed-out', link));
        await as('6-unassigned-author', AUTHOR[app.name], link);
        facts.mail = {subject: mail.subject, link: A9.masked(link)};
    }
    facts.invitations = A9.accessInvitations(app, r.username);
    record('summary', facts);
    await ed.close();
});
