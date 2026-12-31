// Helpers of walk.js here (the report for pkp/pkp-lib#13770). Requiring this file runs nothing.
// openTitleAbstract and post are copied from ../preprint-posted-acknowledgement/lib.js.
const {expect} = require('@playwright/test');
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 2000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset: the email, who receives it, and who makes the app send it on which submission. */
const CASES = {
    ojs: {email: 'Review Confirm', to: 'dbarnes@mailinator.com', a: {id: 12, user: 'jjanssen'}, b: {id: 12, user: 'phudson'}},
    omp: {email: 'Review Confirm', to: 'rvaca@mailinator.com', a: {id: 2, user: 'alzacharia'}, b: {id: 2, user: 'gfavio'}},
    // On main a first post sends the later versions' email (docs/issues/U49-OPS4-first-post-thanked-for-new-version.md).
    ops: {email: process.env.PKP_E2E_LINE === 'stable-3_5_0' ? 'Posted Acknowledgement' : 'New Version Posted', to: 'ccorino@mailinator.com', a: {id: 1, user: 'dbarnes'}},
};

const emails = (page, app) => new (require('../../../pages/EmailsPages.js').ManageEmailsPage)(page, app.contextPath);

/** "Manage Emails" › the email's "Edit" › its default template's "Edit" (an email with one template opens it at once). */
async function openTemplate(page, app, name) {
    const manage = emails(page, app);
    await manage.goto();
    const {kind, window} = await manage.openEmail(name);
    if (kind === 'several') {
        await manage.pastSideModalCloseWindow();
        await window.locator('.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click();
        await expect(manage.templateWindow().locator('input[name^="subject"]').first()).toBeVisible({timeout: T});
    }
    await manage.bodyHtml();
    await expect.poll(async () => (await manage.bodyFrame().innerText()).trim().length, {timeout: T}).toBeGreaterThan(0);
    await idle(page);
    return manage;
}

/** The English body as it stands in the box: the placeholders shown as tags, those left as plain text (each with the character before it), the links' addresses, and the HTML the box would save. */
async function readBody(manage) {
    const seen = await manage.bodyFrame().evaluate((body) => {
        const doc = body.ownerDocument;
        const copy = (el) => el.closest('.mce-offscreen-selection'); // the editor's own copy of a selected tag
        const tags = [...body.querySelectorAll('.pkpTag')].filter((t) => !copy(t)).map((t) => {
            const before = t.previousSibling;
            return {text: t.textContent, before: before ? (before.textContent || '').slice(-1) : '', editable: t.getAttribute('contenteditable')};
        });
        const plain = [];
        const walk = doc.createTreeWalker(body, 4 /* text */);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            if (n.parentElement.closest('.pkpTag') || copy(n.parentElement)) continue;
            for (const m of n.data.matchAll(/\{\$\w+\}/g)) plain.push({text: m[0], before: n.data.slice(Math.max(0, m.index - 1), m.index)});
        }
        return {tags, plain, links: [...body.querySelectorAll('a')].map((a) => a.getAttribute('href'))};
    });
    return {...seen, html: await manage.bodyHtml()};
}

/** The reviewer's page: "Accept Review, Continue to Step #2". */
async function acceptReview(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/reviewer/submission/${id}`));
    const accept = page.getByRole('button', {name: /Accept Review, Continue to Step #2/}).filter({visible: true});
    await accept.waitFor({timeout: T});
    await idle(page);
    const consent = page.locator('input[name="privacyConsent"]').filter({visible: true});
    if (await consent.count()) await consent.check();
    await accept.click();
    await page.getByRole('button', {name: 'Continue to Step #3'}).filter({visible: true}).waitFor({timeout: T});
}

/** The submission's "Title & Abstract" page in the editorial workflow (3.5 opens a Production submission on its files). */
async function openTitleAbstract(page, app, sid) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const frame = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}});
    await frame.gotoEditorial(sid);
    await frame.expectVersionLoaded().catch(() => {});
    await idle(page);
    const link = frame.menuLink('Title & Abstract');
    if (!(await link.last().isVisible().catch(() => false))) {
        if (app.line !== 'stable-3_5_0' && (await frame.latestVersionNode().isVisible().catch(() => false))) await frame.latestVersionNode().click();
        else await frame.publicationGroup().click().catch(() => {});
    }
    await expect(link.last()).toBeVisible({timeout: T});
    await link.last().click();
    await idle(page);
}

/** The header's "Post", then the window's own "Post". */
async function post(page) {
    await page.getByRole('button', {name: 'Post', exact: true}).first().click();
    const w = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Post', exact: true})}).last();
    await expect(w).toBeVisible({timeout: T});
    const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await w.getByRole('button', {name: 'Post', exact: true}).last().click();
    const status = (await answered).status();
    await idle(page);
    return status;
}

/** The emails to `to` since `since` whose text holds `marker`: subject, recipients, the marked line, and every placeholder left in it. */
async function mailsWith(app, to, marker, since) {
    const deadline = Date.now() + 60_000;
    for (;;) {
        const found = await app.mail._search({to, since});
        const out = [];
        for (const m of found.messages || []) {
            const full = await app.mail.fullMessage(m.ID);
            const text = flat((full.HTML || '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' '), 6000);
            if (!text.includes(marker)) continue;
            out.push({subject: full.Subject, to: (full.To || []).map((t) => t.Address), marked: text.slice(text.indexOf(marker), text.indexOf(marker) + 220), text, raw: [...new Set(`${full.Subject} ${full.HTML || ''}`.match(/\{\$\w*\}?/g) || [])]});
        }
        if (out.length || Date.now() > deadline) return out;
        await sleep(1000);
    }
}

module.exports = {T, flat, CASES, openTemplate, readBody, acceptReview, openTitleAbstract, post, mailsWith};
