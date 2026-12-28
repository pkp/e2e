// Helpers of walk.js here (issue report docs/issues/U04-A36-orcid-waiting-email-undoes-contributor-correction.md).
// Requiring this file runs nothing. ORCID on, the Contributors list, the contributor's form and its ORCID iD field:
// after ../orcid-request-kept-after-type-change/lib.js, each wait on the screen's own state instead of a pause.
const fs = require('fs');
const {spawnSync} = require('child_process');
const {idle, sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const lines = (s) => String(s || '').split('\n').filter(Boolean);
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

/**
 * Per app, on PKP's default test dataset (docs/process/dataset.md): the contributor corrected and the one removed, on submissions
 * whose contributors can be changed. OPS's two-contributor preprints are all posted, so its second contributor is added on screen.
 */
const CASES = {
    ojs: {
        correct: {id: 4, given: 'Mark', family: 'Irvine', email: 'mirvine@mailinator.com', newFamily: 'Irving', newEmail: 'mirving.ir1228f@mailinator.com'},
        remove: {id: 8, given: 'Frank', family: 'van Laerhoven', email: 'fvanlaerhoven@mailinator.com'},
    },
    omp: {
        correct: {id: 7, given: 'Terry', family: 'Anderson', email: 'tanderson@mailinator.com', newFamily: 'Andersen', newEmail: 'tandersen.ir1228f@mailinator.com'},
        remove: {id: 7, given: 'Paul', family: 'Gorsky', email: 'pgorsky@mailinator.com'},
    },
    ops: {
        correct: {id: 1, given: 'Carlo', family: 'Corino', email: 'ccorino@mailinator.com', newFamily: 'Corini', newEmail: 'ccorini.ir1228f@mailinator.com'},
        remove: {id: 1, given: 'Rhea', family: 'Removed', email: 'rhea.ir1228f@mailinator.com', add: true},
    },
};

/** `job_runner` in the install's config.inc.php, as the team sets it. */
function setJobRunner(app, value) {
    const text = fs.readFileSync(app.configFile, 'utf8');
    const next = text.replace(/^\s*;?\s*job_runner\s*=.*$/m, `job_runner = ${value}`);
    if (!/^job_runner = /m.test(next)) throw new Error('no job_runner line in the config');
    fs.writeFileSync(app.configFile, next);
    return flat(next.match(/^job_runner = .*$/m)[0]);
}

/** Settings › Users & Roles › "ORCID": enable, "Public Sandbox", dummy credentials, "Save". */
async function setOrcidOn(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/access`));
    await idle(page);
    await page.getByRole('tab', {name: 'ORCID', exact: true}).click();
    const box = page.getByRole('checkbox', {name: 'Enable ORCID functionality'});
    await box.waitFor({state: 'visible', timeout: T});
    if (!(await box.isChecked())) await box.check();
    const api = page.locator('select[name="orcidApiType"]');
    await api.waitFor({state: 'visible', timeout: T});
    await api.selectOption('publicSandbox');
    await page.locator('input[name="orcidClientId"]').fill('APP-0000000000000000');
    await page.locator('input[name="orcidClientSecret"]').fill('00000000-0000-0000-0000-000000000000');
    const saved = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await page.locator('[id="orcidSettings"]').getByRole('button', {name: 'Save', exact: true}).click();
    return {save: (await saved).status(), api: flat(await api.locator('option:checked').innerText(), 40)};
}

const rows = (page) => page.locator('.listPanel--contributor li.listPanel__item');
const rowOf = (page, who) => rows(page).filter({hasText: `${who.given} ${who.family}`}).first();
const names = async (page) => (await rows(page).allInnerTexts()).map((t) => flat(t, 60));

/** The submission's workflow opened afresh, Publication › "Contributors": the rows. */
async function openContributors(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page);
    await page.getByRole('link', {name: 'Contributors', exact: true}).first().click();
    await rows(page).first().waitFor({timeout: T});
    await idle(page);
    return names(page);
}

const formOf = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="givenName-en"]')}).last();
const orcidField = (form) => form.locator('.pkpFormField').filter({hasText: 'ORCID iD'}).first();

async function openEdit(page, who) {
    await rowOf(page, who).getByRole('button', {name: 'Edit', exact: true}).click();
    const form = formOf(page);
    await form.locator('input[name="email"]').waitFor({timeout: T});
    await idle(page);
    return form;
}

async function closeForm(page, form) {
    await form.getByRole('button', {name: 'Close', exact: true}).first().click();
    await form.waitFor({state: 'hidden', timeout: T});
}

const readForm = async (form) => ({
    given: await form.locator('input[name="givenName-en"]').inputValue(),
    family: await form.locator('input[name="familyName-en"]').inputValue(),
    email: await form.locator('input[name="email"]').inputValue(),
    orcid: (await orcidField(form).getByRole('button').allInnerTexts()).map((t) => flat(t, 80)),
});

/** The open form's "Request verification", its question answered "Yes"; with a saved contributor the request leaves at once. */
async function request(page, form, {saved = true} = {}) {
    await orcidField(form).getByRole('button', {name: 'Request verification', exact: true}).click();
    const question = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'Yes', exact: true})}).last();
    await question.waitFor({timeout: T});
    const asked = flat(await question.innerText(), 300);
    const answered = saved ? page.waitForResponse((r) => /\/orcid\/requestAuthorVerification\//.test(r.url()), {timeout: T}) : null;
    await question.getByRole('button', {name: 'Yes', exact: true}).click();
    const status = answered ? (await answered).status() : null;
    await orcidField(form).getByText('ORCID Verification has been requested!').waitFor({timeout: T});
    return {asked, status, field: (await orcidField(form).getByRole('button').allInnerTexts()).map((t) => flat(t, 80))};
}

/** The same press on a contributor asked before, whose button reads "Resend Verification Email". */
async function request0(page, form) {
    const again = orcidField(form).getByRole('button', {name: 'Resend Verification Email', exact: true});
    if (!(await again.count())) return request(page, form);
    const answered = page.waitForResponse((r) => /\/orcid\/requestAuthorVerification\//.test(r.url()), {timeout: T});
    await again.click();
    const yes = page.locator('[role="dialog"]:visible').getByRole('button', {name: 'Yes', exact: true}).last();
    await yes.waitFor({timeout: T});
    await yes.click();
    return {status: (await answered).status()};
}

/** With `job_runner = On`: pages requested until they have worked the queue off. */
async function emptied(page, app) {
    for (let i = 0; i < 20 && queued(app).length; i++) await page.request.get(app.url(`/index.php/${app.contextPath}/en/about`));
    return queued(app);
}

/** "Edit", "Request verification" › "Yes", "Close": what a person does on a saved contributor. */
async function ask(page, who) {
    const form = await openEdit(page, who);
    const out = await request(page, form);
    await closeForm(page, form);
    return out;
}

async function save(page, form) {
    const answered = page.waitForResponse((r) => /\/contributors(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).last().click();
    const status = (await answered).status();
    if (status < 400) await form.waitFor({state: 'hidden', timeout: T});
    await idle(page);
    return {status, rows: await names(page)};
}

/** "Edit", the family name and email changed (and the "Preferred Public Name" when given), "Save". */
async function correct(page, who, {publicName} = {}) {
    const form = await openEdit(page, who);
    await form.locator('input[name="familyName-en"]').fill(who.newFamily);
    await form.locator('input[name="email"]').fill(who.newEmail);
    if (publicName) await form.locator('input[name="preferredPublicName-en"]').fill(publicName);
    return save(page, form);
}

/** "Add Contributor": a person with the names, email, country and role; `verify` presses "Request verification" first. */
async function add(page, who, {verify = false} = {}) {
    await page.getByRole('button', {name: 'Add Contributor', exact: true}).click();
    const form = formOf(page);
    await form.locator('input[name="email"]').waitFor({timeout: T});
    await idle(page);
    await form.locator('input[name="givenName-en"]').fill(who.given);
    await form.locator('input[name="familyName-en"]').fill(who.family);
    await form.locator('input[name="email"]').fill(who.email);
    await form.locator('select[name="country"]').selectOption({label: 'Canada'});
    const author = form.getByRole('checkbox', {name: 'Author', exact: true});
    if ((await author.count()) && !(await author.first().isChecked())) await author.first().check();
    const asked = verify ? await request(page, form, {saved: false}) : null;
    return {asked, ...(await save(page, form))};
}

/** The row's "Delete", answered "Delete Contributor". */
async function remove(page, who) {
    await rowOf(page, who).getByRole('button', {name: 'Delete', exact: true}).click();
    const w = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'Delete Contributor', exact: true})}).last();
    await w.waitFor({timeout: T});
    const asked = flat(await w.innerText(), 220);
    const answered = page.waitForResponse((r) => /\/contributors\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await w.getByRole('button', {name: 'Delete Contributor', exact: true}).last().click();
    const status = (await answered).status();
    await rowOf(page, who).waitFor({state: 'detached', timeout: T});
    return {asked, status, rows: await names(page)};
}

/** Administration › "View Failed Jobs": the rows. */
async function failedJobs(page, app) {
    await page.goto(app.url('/index.php/index/en/admin'));
    await idle(page);
    await page.getByRole('link', {name: 'View Failed Jobs', exact: true}).first().click();
    await page.getByRole('heading', {name: 'Failed Jobs'}).first().waitFor({timeout: T});
    await idle(page);
    return (await page.locator('table tbody tr').allInnerTexts()).map((r) => flat(r, 200));
}

// ---------------------------------------------------------------- the queue, the mail, the stored contributor
const NAME = `regexp_replace(substring(payload from '"displayName":"([^"]+)"'), '^.*\\\\', '')`;
const queued = (app) => lines(sql(app, `select ${NAME} from jobs order by id`));
const failed = (app) => lines(sql(app, `select ${NAME} || ' | ' || left(regexp_replace(exception, '\\s+', ' ', 'g'), 420) from failed_jobs order by id`));

/** `php lib/pkp/tools/jobs.php work --stop-when-empty` as a scheduled run does it, again once a job put back for another try is due. */
async function work(app) {
    let runs = 0;
    const deadline = Date.now() + 120_000;
    while (queued(app).length && Date.now() < deadline) {
        const due = Number(sql(app, `select count(*) from jobs where available_at <= extract(epoch from now()) and reserved_at is null`));
        if (!due) {
            await new Promise((r) => setTimeout(r, 500)); // polls the due time of the next try
            continue;
        }
        spawnSync('php', ['lib/pkp/tools/jobs.php', 'work', '--stop-when-empty=1'], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}, encoding: 'utf8', timeout: 120_000});
        runs += 1;
    }
    return {runs, left: queued(app), failed: failed(app)};
}

/** The mail to one address since `since`, oldest first: subject, greeting, the token in the ORCID link. */
async function mailTo(app, to, since) {
    const found = await app.mail._search({to, since});
    const out = [];
    for (const m of (found.messages || []).slice().reverse()) {
        if (!(m.To || []).some((x) => x.Address.toLowerCase() === to.toLowerCase())) continue;
        const full = await app.mail.fullMessage(m.ID);
        const link = [...String(full.HTML || '').matchAll(/href=(["'])([^"']*)\1/g)].map((h) => h[2].replace(/&amp;/g, '&')).find((h) => /oauth\/authorize/.test(h));
        const token = link && decodeURIComponent(link).match(/token=([0-9a-f]{32})/);
        out.push({subject: m.Subject, to: m.To.map((x) => `${x.Name} <${x.Address}>`).join(', '), greeting: flat((full.Text || '').match(/Dear [^\n]*/), 80), token: token ? token[1] : null});
    }
    return out;
}

const authorId = (app, who, email = who.email) => sql(app, `select max(a.author_id) from authors a join submissions s on s.current_publication_id = a.publication_id where s.submission_id = ${who.id} and a.email = ${lit(email)}`).trim();

/** What is stored of one contributor: the columns, every setting, the affiliations and the roles, one line each; [] when gone. */
function stored(app, id) {
    const has = (t) => sql(app, `select count(*) from information_schema.tables where table_name = '${t}'`).trim() !== '0';
    return [
        ...lines(sql(app, `select 'row email=' || email || ' seq=' || seq || ' browse=' || include_in_browse from authors where author_id = ${id}`)),
        ...lines(sql(app, `select 'setting ' || setting_name || '[' || locale || ']=' || left(coalesce(setting_value, '<null>'), 80) from author_settings where author_id = ${id} order by setting_name, locale`)),
        ...lines(sql(app, `select 'affiliation ' || coalesce(ror, '-') || ' ' || coalesce((select string_agg(locale || ':' || setting_value, ',' order by locale) from author_affiliation_settings x where x.author_affiliation_id = f.author_affiliation_id), '') from author_affiliations f where author_id = ${id} order by 1`)),
        ...(has('credit_contributor_roles') ? lines(sql(app, `select 'role ' || coalesce(contributor_role_id::text, '-') || ' credit ' || coalesce(credit_role_id::text, '-') || ' ' || coalesce(credit_degree::text, '') from credit_contributor_roles where contributor_id = ${id} order by 1`)) : []),
    ];
}
const tokenOf = (rowsStored) => ((rowsStored.find((x) => /^setting orcidEmailToken/.test(x)) || '').split('=')[1] || null);
const withoutToken = (rowsStored) => rowsStored.filter((x) => !/^setting orcidEmailToken/.test(x));

module.exports = {T, flat, CASES, setJobRunner, setOrcidOn, openContributors, openEdit, closeForm, readForm, request, request0, emptied, ask, save, correct, add, remove, failedJobs, queued, failed, work, mailTo, authorId, stored, tokenOf, withoutToken};
