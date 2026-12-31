// Helpers of walk.js here (issue report
// docs/issues/U41-removed-author-role-deletes-contributors-stable-3_5_0.md). Requiring this file
// runs nothing. The contributor form's helpers follow those of
// lines/stable-3_5_0/shared/playwright/checks/U41-stable-3_5_0/K5/lib.js.
const {idle, screen, shot, record, sql} = require('../../../probe');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const ROLE = {name: 'ir1231a Photographer', abbrev: 'PHO', level: 'Author'};

/**
 * Per app, on PKP's default test dataset: `only` a published item with one contributor, `several`
 * an item with more (OJS 1 opens on its unpublished latest version), the public page, the public list.
 */
const CASES = {
    ojs: {only: {id: 17, name: 'Karbasizaed'}, several: {id: 1, name: 'Mansour'}, landing: 'article/view', list: 'issue/view/1'},
    omp: {only: {id: 5, name: 'Allan'}, several: {id: 14, name: 'Dupuis'}, landing: 'catalog/book', list: 'catalog'},
    ops: {only: {id: 17, name: 'Karbasizaed'}, several: {id: 2, name: null}, landing: 'preprint/view', list: 'preprints'},
};

/** Settings > Users & Roles > "Roles", opened. */
async function openRoles(page, app) {
    const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');
    const tab = new RolesTab(page, app.contextPath, {stages: []});
    await tab.goto();
    return tab;
}

/** "Create New Role" with a level, a name and an abbreviation, "OK". */
async function createRole(page, app, role) {
    const {RoleWindow} = require('../../../pages/RolesConfigurationPages.js');
    const tab = await openRoles(page, app);
    // Not tab.openCreate(): it waits for the masthead box, which a site upgraded from 3.3 lacks.
    await tab.createLink.click();
    const win = new RoleWindow(page);
    await win.nameBox().waitFor({timeout: 30_000});
    await idle(page);
    await win.chooseLevel(role.level);
    await win.nameBox().fill(role.name);
    await win.abbrevBox().fill(role.abbrev);
    const status = (await win.save()).status();
    await idle(page);
    return {status, notices: (await screen(page)).notices, listed: await tab.row(role.name).count()};
}

/** The Author-level row without a name: "Edit", the name and abbreviation typed again, "OK". */
async function renameNameless(page, app, role) {
    const {RoleWindow} = require('../../../pages/RolesConfigurationPages.js');
    const tab = await openRoles(page, app);
    const texts = (await tab.rows().allInnerTexts()).map((x) => flat(x));
    const at = texts.findIndex((x) => x === 'Settings Author');
    if (at < 0) {
        return {nameless: false, texts};
    }
    const row = tab.rows().nth(at);
    const id = (await row.getAttribute('id')).replace(/^.*-row-/, '');
    await row.locator('a.show_extras').click();
    await page.locator(`#roleGridContainer a[id*="-row-${id}-editUserGroup"]`).filter({visible: true}).first().click();
    const win = new RoleWindow(page);
    await win.nameBox().waitFor({timeout: 30_000});
    await idle(page);
    const shown = {name: await win.nameBox().inputValue(), level: await win.levelLabel()};
    await shot(page, 'rename-window');
    await win.nameBox().fill(role.name);
    await win.abbrevBox().fill(role.abbrev);
    const status = (await win.save()).status();
    await idle(page);
    const notices = (await screen(page)).notices;
    await openRoles(page, app);
    return {shown, status, notices, rows: (await tab.rows().allInnerTexts()).map((x) => flat(x)).filter((x) => /Author$/.test(x))};
}

const list = (page) => page.locator('.contributorsListPanel, .listPanel--contributor').first();
const rows = (page) => list(page).locator('.listPanel__item').evaluateAll((els) => els.map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()));

/** The item's Contributors page in the workflow. */
async function openContributors(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_contributors`));
    await idle(page);
    if (!(await list(page).isVisible())) {
        // `main` numbers the menu's keys by version and opens on "Title & Abstract".
        await page.locator('[data-cy="active-modal"] nav').getByText('Contributors', {exact: true}).filter({visible: true}).first().click();
    }
    await list(page).waitFor({timeout: 60_000});
    await idle(page);
    await sleep(600);
    return rows(page);
}

/**
 * "Edit" on a contributor (the last one when none has the name); choose the role when the form offers it
 * and "Save", otherwise "Close". Returns the choices offered and the save's answer.
 */
async function giveRole(page, app, item, role) {
    const before = await openContributors(page, app, item.id);
    const all = list(page).locator('.listPanel__item');
    // The 3.3 dataset's OJS submission 1 lacks the contributor named: the last one then.
    const named = item.name ? all.filter({hasText: item.name}) : all;
    const row = item.name && (await named.count()) ? named.first() : all.last();
    await row.getByRole('button', {name: /^Edit/}).first().click();
    const form = page.locator('[data-cy="active-modal"]').filter({has: page.locator('input[name^="givenName"]')}).last();
    await form.locator('input[name^="givenName"]').first().waitFor({timeout: 30_000});
    await idle(page);
    await sleep(700);
    const field = form.locator('.pkpFormField--options').filter({hasText: /Contributor.s role|Contributor Roles/i}).first();
    const offered = (await field.locator('label').allInnerTexts()).map((x) => flat(x));
    const box = field.locator('label').filter({hasText: new RegExp(`^\\s*${role}\\s*$`)}).locator('input');
    if (!(await box.count())) {
        await form.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(800);
        return {before, offered, given: false};
    }
    await box.check();
    const answer = page.waitForResponse((r) => /\/contributors\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const status = (await answer).status();
    await form.locator('input[name^="givenName"]').first().waitFor({state: 'detached', timeout: 15_000});
    await idle(page);
    await sleep(600);
    return {before, offered, given: true, status, after: await rows(page)};
}

/** The row's "Settings" > "Remove", the question, "OK": the answer, the notices, what is left on screen. */
async function removeRole(page, app, name, shotName) {
    const tab = await openRoles(page, app);
    await screen(page); // drop earlier notices
    const dialog = await tab.openRemove(name);
    const out = {role: name, question: await dialog.text(), buttons: await dialog.buttonLabels()};
    await shot(page, `${shotName}-question`);
    const answer = page.waitForResponse((r) => r.url().includes('remove-user-group'), {timeout: 30_000});
    await dialog.okButton.click();
    out.status = (await answer).status();
    await idle(page);
    await sleep(1500);
    const after = await screen(page);
    record(`${shotName}-after`, after);
    await shot(page, `${shotName}-after`);
    out.notices = after.notices;
    out.questionStillOpen = (await dialog.dialog.count()) > 0;
    await openRoles(page, app);
    out.listedAfterReload = await tab.row(name).count();
    out.authorLevelRows = (await tab.rows().allInnerTexts()).map((x) => flat(x)).filter((x) => /\bAuthor$/.test(x));
    await shot(page, `${shotName}-reloaded`);
    return out;
}

/** As a visitor: the item's public page (its authors block) and its line in the public list. */
async function publicPages(visitor, app, id, name) {
    const c = CASES[app.name];
    const out = {};
    const go = async (path) => (await visitor.goto(app.url(`/index.php/${app.contextPath}/en/${path}`))).status();
    out.status = await go(`${c.landing}/${id}`);
    await idle(visitor);
    out.title = flat(await visitor.locator('h1').first().innerText());
    out.authorsBlock = await visitor.locator('.item.authors').allInnerTexts();
    out.howToCite = flat((await visitor.locator('.citation_display .value, .item.citation .value').allInnerTexts())[0], 300);
    await shot(visitor, `${name}-page`);
    out.listStatus = await go(c.list);
    await idle(visitor);
    out.listLine = await visitor.locator('.obj_article_summary, .obj_monograph_summary, .obj_preprint_summary')
        .filter({has: visitor.locator(`a[href$="/${id}"]`)}).evaluateAll((els) => els.map((e) => e.innerText.trim()));
    await shot(visitor, `${name}-list`);
    return out;
}

/** What the database holds (read only): each version's contributors with their role, and its primary contact. */
function stored(app, id) {
    const role = app.line === 'main' || !app.line ? '0' : 'a.user_group_id';
    return sql(app, `select p.publication_id, p.status, coalesce(p.primary_contact_id::text, '-'), a.author_id, ${role}, a.email from publications p left join authors a on a.publication_id = p.publication_id where p.submission_id = ${Number(id)} order by 1, a.seq, 4`).split('\n');
}

/** Whether the database deletes the contributors with the role ("ON DELETE CASCADE" on authors.user_group_id). */
const roleKey = (app) => sql(app, `select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'authors'::regclass and conname like '%user_group%'`);

module.exports = {ROLE, CASES, flat, openRoles, createRole, renameNameless, openContributors, giveRole, removeRole, publicPages, stored, roleKey};
