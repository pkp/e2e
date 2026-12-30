// Helpers of walk.js (issue report docs/issues/pkp-lib-7136-name-required-in-journal-language.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses.
const {idle, screen, record, shot, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app: the screen words, an author whose name is stored in English only, a submission in review. */
const WORDS = {
    ojs: {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', settings: 'Journal Settings', journal: 'Journal', author: 'ccorino', given: 'Carlo', control: 'cmontgomerie', renamer: 'ckwantes', sub: 12},
    omp: {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', settings: 'Setup', journal: 'Press', author: 'aclark', given: 'Arthur', control: 'afinkel', renamer: 'bbeaty', sub: 2},
    ops: {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server', settings: 'Server Settings', journal: 'Server', author: 'ccorino', given: 'Carlo', control: 'cmontgomerie', renamer: 'ckwantes', sub: null},
};

/** The boxes of a multilingual text field in a legacy form, first box first: language, required, shown, value, message. */
async function boxes(form, field) {
    return form.locator(`input[name^="${field}["]`).evaluateAll((els) =>
        els.map((e) => {
            const err = e.id && document.querySelector(`label.error[for="${e.id}"]`);
            return {
                locale: (e.name.match(/\[(.+)\]/) || [])[1],
                placeholder: e.placeholder,
                required: e.required,
                shown: !!e.getClientRects().length,
                value: e.value,
                error: err && err.getClientRects().length ? err.innerText.trim() : null,
            };
        })
    );
}

/** Type into a field's box of one language, opening the pop-up of the other languages first when it sits there. */
async function typeName(form, field, locale, value) {
    const box = form.locator(`input[name="${field}[${locale}]"]`);
    if (!(await box.isVisible())) await form.locator(`input[name^="${field}["]`).first().focus();
    await box.waitFor({state: 'visible', timeout: T});
    await box.fill(value);
}

/** Collect the POSTs whose address matches, with a short answer body. `take()` returns and empties the list. */
function watchPosts(page, pattern) {
    let seen = [];
    page.on('response', async (r) => {
        if (r.request().method() !== 'POST' || !pattern.test(r.url())) return;
        const e = {url: r.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*/, ''), status: r.status()};
        seen.push(e);
        const body = await r.text().catch(() => '');
        e.refusal = flat((body.match(/[^">]*given name is required[^"<]*/i) || [])[0], 200) || null;
    });
    return {take: () => { const out = seen; seen = []; return out; }};
}

/** Press a form's button and read what follows: the POSTs, the name boxes, whether the form is still there, the notices. */
async function pressAndRead(page, form, button, posts, name) {
    await screen(page); // drop the notices shown before
    posts.take();
    await form.getByRole('button', {name: button, exact: true}).last().click();
    await sleep(1500);
    await idle(page);
    const s = await screen(page);
    record(name, s);
    await shot(page, name).catch(() => {});
    const open = (await form.count()) > 0 && (await form.isVisible());
    return {
        posts: posts.take(),
        open,
        givenName: open ? await boxes(form, 'givenName') : null,
        messages: open ? await form.locator('.pkp_form_error, .pkp_notification, .notifyFormError').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)) : null,
        notices: s.notices,
    };
}

/** The stored names of a user, by language. */
function names(app, username) {
    return sql(app, `select s.locale, s.setting_name, s.setting_value from users u join user_settings s using (user_id) where u.username = '${username}' and s.setting_name in ('givenName', 'familyName', 'preferredPublicName') order by 1, 2`).split('\n').filter(Boolean);
}

/** The journal's Register page with the interface in English, signed out, filled and sent. */
async function register(page, app, who) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/register`));
    const form = page.locator('form#register');
    await form.waitFor({timeout: T});
    await idle(page);
    for (const f of ['givenName', 'familyName', 'email', 'username']) await form.locator(`input[name="${f}"]`).fill(who[f]);
    await form.locator('input[name="affiliation"]').fill('Test University');
    await form.locator('select[name="country"]').selectOption({label: 'Canada'});
    for (const f of ['password', 'password2']) await form.locator(`input[name="${f}"]`).fill(who.username + who.username);
    const consent = form.locator('input[name="privacyConsent"]');
    if (await consent.count()) await consent.check({force: true});
    await Promise.all([page.waitForResponse((r) => r.request().method() === 'POST' && /user\/register/.test(r.url()), {timeout: T}), form.locator('button.submit').click()]);
    await page.waitForLoadState('load').catch(() => {});
    await idle(page);
}

/** The editor's workflow of the submission, on the round it opens on. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: T});
    await idle(page);
}

/** "Reviewers" › "Add Reviewer" › "Create New Reviewer": that form's window. */
async function openCreateReviewer(page) {
    const {ReviewerRequestWindow} = require('../../../pages/ReviewerSuggestionPages.js');
    await page.getByRole('button', {name: 'Add Reviewer', exact: true}).first().click();
    const win = new ReviewerRequestWindow(page);
    await win.dialog().waitFor({timeout: T});
    await idle(page);
    const link = win.dialog().locator('a, button').filter({hasText: /^\s*Create New Reviewer\s*$/}).first();
    await link.waitFor({timeout: T});
    await link.click();
    await win.createHeading().waitFor({timeout: T});
    await win.expectOpen();
    return win;
}

module.exports = {T, sleep, flat, WORDS, boxes, typeName, watchPosts, pressAndRead, names, register, openWorkflow, openCreateReviewer};
