// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/serial/U45-dois.spec.js
 *
 * DOIs: the two OJS scenarios that run the site's background jobs, S13
 * (Crossref) and S16 (DataCite). Both read "Submitted" after a deposit and
 * "Error" after their own `runJobs()` (Rule 33, footnote sc). Another
 * serial test's run would turn the first into the second under the read,
 * so both are `@solo` and run alone in `ojs-solo`.
 * Spec: lines/stable-3_5_0/docs/specs/U45-dois.md
 *
 * What is not covered is declared in the parallel suite's header
 * (`tests/U45-dois.spec.js`). "Failed Jobs" lists every job of the fleet:
 * S13 runs the jobs once before it seeds, so what an earlier run left
 * queued has failed or gone before the list is noted.
 *
 * Seeding: scenario endpoints only, scratch journals with a throwaway
 * Journal Manager and the Authors "Ada Lovelace" and "Mary Anning"
 * (footnote sc): the prefix, the agency plugins with Crossref's depositor,
 * "Publisher" and the ISSN are context keys. S16 chooses DataCite, ticks
 * the kinds and types the second journal's prefix on screen, as its
 * scenario asks. S13's Site Administrator is the installer's `admin`.
 */
const {test, expect} = require('../../support/fixtures.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');
const {FailedJobsPage} = require('../../../../../shared/playwright/pages/AdminPages.js');
const {
    DOIS_TEXT: TEXT,
    DoiSettings,
    DoisPage,
    recordNotices,
    defaultDoiPattern,
} = require('../../../../../shared/playwright/pages/DoisPages.js');

const PREFIX = '10.1234';
const MADE = defaultDoiPattern(PREFIX);
const ARTICLE = 'Article';
const PDF = 'PDF';
const AXOLOTL = 'Axolotl limb memory';
const TARDIGRADE = 'Tardigrade desiccation';
const CORAL = 'Coral spawning';
const MOSS = 'Moss regrowth';
const GALLEYS = 'Article galleys, such as a published PDF';
const KINDS = ['Articles', 'Issues', GALLEYS];
const CROSSREF_CURL = 'cURL error 7: Failed to connect to api.crossref.org port 443';
const DATACITE_TEST_CURL = 'cURL error 7: Failed to connect to mds.test.datacite.org port 443';
const DEPOSITOR = {depositorName: 'Public Knowledge Project', depositorEmail: 'doi@mail.test'};

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u45${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** Seed a scratch journal with a throwaway Journal Manager and the Authors "Ada Lovelace" and "Mary Anning". */
async function seedJournal(ojsApi, tag, keys) {
    const user = (key, givenName, familyName, role) => ({
        username: `${tag}${key}`,
        givenName,
        familyName,
        email: mailOf(`${tag}${key}`),
        roles: [role],
    });
    const users = [
        user('mg', 'Mona', 'Manager', 'manager'),
        user('al', 'Ada', 'Lovelace', 'author'),
        user('ma', 'Mary', 'Anning', 'author'),
    ];
    await ojsApi.createContext({tag, users, ...keys});
    return {manager: `${tag}mg`, ada: `${tag}al`, mary: `${tag}ma`};
}

/** Seed a work on the scratch journal `tag`; returns its number. */
async function seedWork(ojsApi, tag, key, submitter, title, rest) {
    return (await ojsApi.createSubmission({tag: `${tag}${key}`, context: tag, submitter, title, ...rest})).submissionId;
}

/** A page as `username`, every browser dialog accepted, its notices recorded. */
async function pageAs(asUser, username) {
    const page = await (await asUser(username)).newPage();
    page.on('dialog', (dialog) => {
        dialog.accept().catch(() => {});
    });
    await recordNotices(page);
    return page;
}

/**
 * The Authors' silence, bounded by a positive control: a password reset for
 * the journal's own manager, asked on "Forgot your password?" after the
 * actions (A8), whose message the manager's inbox holds alone.
 */
async function expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, others) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    const visitor = await context.newPage();
    await visitor.goto(`/index.php/${tag}/login/lostPassword`);
    await visitor.locator('form#lostPasswordForm input#email').fill(mailOf(manager));
    await visitor.locator('form#lostPasswordForm').getByRole('button', {name: 'Reset Password'}).click();
    await pkpMail.find({to: mailOf(manager), subject: 'Password Reset Confirmation'});
    expect(await pkpMail.count({to: mailOf(manager)}), 'the manager received the control alone').toBe(1);
    for (const other of others) {
        expect(await pkpMail.count({to: mailOf(other)}), `no mail to ${other}`).toBe(0);
    }
    await context.close();
}

/** Run a bulk action the server accepts, and see its notice. */
async function runAccepted(dois, label, ids, notice) {
    const response = await dois.runBulk(label, ids);
    expect(response.status(), `${label} answers 200`).toBe(200);
    await dois.expectNotice(notice);
}

/** Press "Deposit All"; returns its window, open. */
async function openDepositAll(dois) {
    await dois.depositAllButton().click();
    const window = dois.dialog(TEXT.depositAllTitle);
    await expect(window).toBeVisible({timeout: 30_000});
    return window;
}

/** Press the open window's "Deposit all DOIs": answered 200, the list read again, the notice shown. */
async function confirmDepositAll(dois, window) {
    const response = await dois.confirmAction(window, TEXT.depositAllTitle);
    expect(response.status(), 'Deposit All answers 200').toBe(200);
    await dois.expectNotice(TEXT.depositQueued);
}

/** Whether the DOIs page offers what a configured agency adds: "Deposit All", "Export DOIs" and "Deposit DOIs" (Rule 36). */
async function expectAgencyOffered(dois, offered) {
    await expect(dois.bulkActionsButton()).toBeVisible();
    await expect(dois.depositAllButton()).toHaveCount(offered ? 1 : 0);
    await dois.openBulkActions();
    await expect(dois.bulkItem('Mark DOIs Registered')).toBeVisible();
    await expect(dois.bulkItem('Export DOIs')).toHaveCount(offered ? 1 : 0);
    await expect(dois.bulkItem('Deposit DOIs')).toHaveCount(offered ? 1 : 0);
    await dois.closeBulkActions();
}

/** Every job the "Failed Jobs" page lists, all its pages, by "ID"; the total under the title counts the same number. */
async function failedJobIds(failed) {
    const rows = await failed.allRows();
    await expect(await failed.totalBold()).toHaveText(String(rows.length));
    return rows.map((row) => String(row.id)).sort();
}

test.describe('DOIs (background deposits)', () => {
    test('S13: deposit DOIs with Crossref @solo', async ({browser, baseURL, asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(360_000);
        runJobs();
        const tag = makeTag('s13', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            plugins: {crossrefplugin: {enabled: true, settings: DEPOSITOR}},
            registrationAgency: 'crossrefplugin',
            publisherInstitution: 'Public Knowledge Project',
            onlineIssn: '1234-5679',
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {published: true});
        const coral = await seedWork(ojsApi, tag, 'co', mary, CORAL, {published: true});
        const moss = await seedWork(ojsApi, tag, 'mo', ada, MOSS, {decisions: ['skipExternalReview', 'sendToProduction']});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const axRow = dois.row(axolotl);
        const taRow = dois.row(tardigrade);
        const coRow = dois.row(coral);
        const moRow = dois.row(moss);

        // What the page offers (Rules 24, 36).
        await dois.goto();
        await expect(dois.depositAllButton()).toBeVisible();
        expect((await dois.bulkLabels()).filter((label) => /DOI/.test(label))).toEqual([
            'Export DOIs',
            'Mark DOIs Registered',
            'Mark DOIs Unregistered',
            'Mark DOIs Needs Sync',
            'Assign DOIs',
            'Deposit DOIs',
        ]);
        await dois.closeBulkActions();
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowBadge(row)).toHaveText('Unregistered');

        // The agency panel (Rule 30).
        await dois.expand(moRow, moss);
        await expect(dois.agencyName(moRow)).toHaveText('Crossref');
        await expect(dois.agencySentence(moRow)).toHaveText(TEXT.notPublished);
        await expect(dois.agencyButtons(moRow)).toHaveCount(0);
        await dois.expand(axRow, axolotl);
        await expect(dois.agencySentence(axRow)).toHaveText(TEXT.notSubmitted('Crossref'));
        await expect(dois.agencyButtons(axRow)).toHaveText(['Deposit DOI(s)']);

        // Registered by hand: "manually registered", no button (Rule 30).
        await runAccepted(dois, 'Mark DOIs Registered', [tardigrade], TEXT.markedRegistered);
        await dois.expand(taRow, tardigrade);
        await expect(dois.agencySentence(taRow)).toHaveText(TEXT.manuallyRegistered);
        await expect(dois.agencyButtons(taRow)).toHaveCount(0);

        // Refused, each with its question, its "Error" window and nothing
        // downloaded (Rule 29): "Export DOIs" and "Deposit DOIs" with an
        // unpublished work, then "Export DOIs" of the published work alone,
        // whose format the install cannot fetch.
        /** @type {string[]} */
        const downloads = [];
        page.on('download', (d) => downloads.push(d.suggestedFilename()));
        const refusals = [
            {action: 'Export DOIs', ids: [axolotl, moss], question: TEXT.exportQuestion(2, 'Crossref'), reason: TEXT.invalidObjects},
            {action: 'Deposit DOIs', ids: [axolotl, moss], question: TEXT.depositQuestion(2, 'Crossref'), reason: TEXT.invalidObjects},
            {action: 'Export DOIs', ids: [axolotl], question: TEXT.exportQuestion(1, 'Crossref'), reason: TEXT.exportNotChecked},
        ];
        for (const {action, ids, question, reason} of refusals) {
            await dois.goto();
            await dois.tick(ids);
            const window = await dois.chooseBulkAction(action);
            await expect(window).toContainText(question);
            const answer = await dois.confirmAction(window, action);
            expect(answer.status(), `${action} of ${ids.length} is refused`).toBe(400);
            await expect(dois.errorDialog()).toContainText(reason);
            await dois.closeErrorDialog();
            await dois.goto();
            await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
            await expect(dois.rowBadge(moRow)).toHaveText('Unpublished');
        }
        expect(downloads).toEqual([]);

        // "Deposit DOIs": "Submitted" at once, "Edit" greyed (Rules 19, 29,
        // 31, 32; A4 walked).
        await runAccepted(dois, 'Deposit DOIs', [axolotl], TEXT.depositQueued);
        await expect(dois.rowBadge(axRow)).toHaveText('Submitted');
        await dois.expand(axRow, axolotl);
        await expect(dois.editButton(axRow)).toBeDisabled();

        // "Deposit All" (Rules 29, 29a).
        await expect(dois.rowBadge(coRow)).toHaveText('Unregistered');
        const all = await openDepositAll(dois);
        await expect(all).toContainText(TEXT.depositAllQuestion('Crossref'));
        await expect(all.getByRole('button', {name: TEXT.depositAllTitle, exact: true})).toBeVisible();
        await expect(all.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await confirmDepositAll(dois, all);
        await expect(dois.rowBadge(coRow)).toHaveText('Submitted');

        // Control: "Registered" and "Unpublished" untouched (Rules 16, 29a).
        await expect(dois.rowBadge(taRow)).toHaveText('Registered');
        await expect(dois.rowBadge(moRow)).toHaveText('Unpublished');

        // No mail about the deposits (Side effects).
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, [ada, mary]);

        // The background deposits run: "Failed Jobs" noted first (Rule 33).
        const failed = new FailedJobsPage(await (await asUser('admin')).newPage());
        await failed.goto();
        const failedBefore = await failedJobIds(failed);
        runJobs();

        // "Error" after the run; the Crossref box with "Deposit DOI(s)" and
        // "View Error", whose window holds the connection error (Rules 30,
        // 31, 33, 33a).
        await dois.reload();
        await expect(dois.rowBadge(axRow)).toHaveText('Error');
        await expect(dois.rowBadge(coRow)).toHaveText('Error');
        await dois.expand(axRow, axolotl);
        await expect(dois.agencyName(axRow)).toHaveText('Crossref');
        await expect(dois.agencySentence(axRow)).toHaveText(TEXT.notSubmitted('Crossref'));
        await expect(dois.agencyButtons(axRow)).toHaveText(['Deposit DOI(s)', TEXT.viewError]);
        const message = await dois.openErrorMessage(dois.agencyViewError(axRow));
        await expect(message).toContainText(TEXT.depositFailed('Crossref'));
        await expect(message).toContainText(CROSSREF_CURL);
        await dois.closeErrorMessage();

        // "Has Error": the two deposited works and no other; lifted, all four
        // (Rules 22, 33).
        await dois.pressFilter(TEXT.hasErrorFilter);
        await dois.expectListed([AXOLOTL, CORAL]);
        await dois.pressFilter(TEXT.hasErrorFilter);
        await dois.expectListed([AXOLOTL, TARDIGRADE, CORAL, MOSS]);

        // "Failed Jobs": no job it did not list before the run (Rule 33).
        await failed.reload();
        const failedAfter = await failedJobIds(failed);
        expect(failedAfter.filter((id) => !failedBefore.includes(id)), 'failed jobs added by the run').toEqual([]);
    });

    test('S16: DataCite @solo', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s16', testInfo);
        const plugins = {dataciteplugin: {enabled: true}};
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX, plugins});
        // The second journal, without a prefix, of the same manager.
        const bare = `${tag}b`;
        await ojsApi.createContext({tag: bare, users: [{username: manager, roles: ['manager']}], plugins});
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {published: true, galleys: [{label: PDF, file: 'article.pdf'}]});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const axRow = dois.row(axolotl);
        const taRow = dois.row(tardigrade);

        // Control: before DataCite is chosen, no "Deposit All" (Rule 36).
        await dois.goto();
        await expectAgencyOffered(dois, false);

        // DataCite chosen: its block (Fields, the DataCite block).
        await settings.goto('Registration');
        await settings.chooseAgency('DataCite');
        await expect(settings.registrationText('DataCite Settings')).toBeVisible();
        await expect(settings.registration).toContainText(TEXT.dataciteIntro);
        for (const label of ['Username (symbol)', 'Password', 'Test Username', 'Test Password', 'Test DOI Prefix']) {
            await expect(settings.registration.getByLabel(label, {exact: true}), label).toBeVisible();
        }
        const testing = settings.registration.getByRole('group', {name: /^Testing/}).getByRole('checkbox');

        // "Testing" without a test prefix refused; then saved (Fields; A5
        // walked).
        await testing.check();
        await settings.saveRefused(settings.registration, settings.field('testDOIPrefix'), TEXT.testDoiPrefixRequired);
        await settings.field('testDOIPrefix').fill('10.5072');
        await settings.save(settings.registration);

        // The "Setup" tab: DataCite's kinds (Rule 35).
        await settings.goto('Setup');
        expect((await settings.kinds()).map((k) => k.label)).toEqual(KINDS);

        // The DOIs page: "Deposit All", the agency's actions and box (Rules
        // 30, 36).
        await dois.goto();
        await expectAgencyOffered(dois, true);
        await dois.expand(axRow, axolotl);
        await expect(dois.agencyName(axRow)).toHaveText('DataCite');
        await expect(dois.agencySentence(axRow)).toHaveText(TEXT.notSubmitted('DataCite'));
        await expect(dois.agencyButtons(axRow)).toHaveText(['Deposit DOI(s)']);

        // "Deposit DOI(s)": the window for this item; "Submitted" (Rules 29,
        // 30, 31).
        await dois.agencyButtons(axRow).click();
        const deposit = dois.dialog('Deposit DOIs');
        await expect(deposit).toBeVisible();
        await expect(deposit).toContainText(TEXT.depositQuestion(1, 'DataCite'));
        expect((await dois.confirmAction(deposit, 'Deposit DOIs')).status()).toBe(200);
        await dois.expectNotice(TEXT.depositQueued);
        await expect(dois.rowBadge(axRow)).toHaveText('Submitted');

        // The background deposit run: "Error", and "View Error"'s window
        // with the connection error to DataCite's test system (Rules 30, 31,
        // 33, 33a).
        runJobs();
        await dois.reload();
        await expect(dois.rowBadge(axRow)).toHaveText('Error');
        await dois.expand(axRow, axolotl);
        await expect(dois.agencyName(axRow)).toHaveText('DataCite');
        await expect(dois.agencySentence(axRow)).toHaveText(TEXT.notSubmitted('DataCite'));
        await expect(dois.agencyButtons(axRow)).toHaveText(['Deposit DOI(s)', TEXT.viewError]);
        const message = await dois.openErrorMessage(dois.agencyViewError(axRow));
        await expect(message).toContainText(TEXT.depositFailed('DataCite'));
        await expect(message).toContainText(DATACITE_TEST_CURL);
        await dois.closeErrorMessage();

        // An article registered before galley DOIs: the galley box ticked,
        // "Assign DOIs" fills the "PDF" row, and the badge still reads
        // "Registered" (Rules 4, 25, 26, 31).
        await runAccepted(dois, 'Mark DOIs Registered', [tardigrade], TEXT.markedRegistered);
        await expect(dois.rowBadge(taRow)).toHaveText('Registered');
        await settings.goto('Setup');
        await settings.kindBox(GALLEYS).check();
        await settings.save(settings.setup);
        await dois.goto();
        await runAccepted(dois, 'Assign DOIs', [tardigrade], TEXT.assigned);
        await dois.expand(taRow, tardigrade);
        expect(await dois.doiTypes(taRow)).toEqual([ARTICLE, PDF]);
        await expect(dois.doiBox(taRow, PDF)).toHaveValue(MADE);
        await expect(dois.rowBadge(taRow)).toHaveText('Registered');

        // Under two filters: "Registered", and "Unregistered" for its
        // galley's DOI; the work reading "Error" is under neither (Rule 22).
        for (const filter of ['Registered', 'Unregistered']) {
            await dois.pressFilter(filter);
            await expect(dois.clearFilterButton(filter)).toBeVisible();
            await dois.expectListed([TARDIGRADE]);
            await dois.pressFilter(filter);
            await dois.expectListed([AXOLOTL, TARDIGRADE]);
        }

        // "Deposit All" takes an article's and its galley's DOI: the badge,
        // then, "Articles" unticked, the galley's own (Rules 27, 29a, 31).
        await runAccepted(dois, 'Mark DOIs Unregistered', [tardigrade], TEXT.markedUnregistered);
        await expect(dois.rowBadge(taRow)).toHaveText('Unregistered');
        await confirmDepositAll(dois, await openDepositAll(dois));
        await expect(dois.rowBadge(taRow)).toHaveText('Submitted');
        await settings.goto('Setup');
        await settings.kindBox('Articles').uncheck();
        await settings.save(settings.setup);
        await dois.goto();
        await dois.expand(taRow, tardigrade);
        expect(await dois.doiTypes(taRow)).toEqual([PDF]);
        await expect(dois.rowBadge(taRow)).toHaveText('Submitted');

        // A journal without a prefix: DataCite saved, nothing offered; the
        // prefix saved, all three (Rule 36).
        const bareDois = new DoisPage(page, bare);
        const bareSettings = new DoiSettings(page, bare);
        await bareSettings.goto('Registration');
        await bareSettings.chooseAgency('DataCite');
        await bareSettings.save(bareSettings.registration);
        await bareDois.goto();
        await expectAgencyOffered(bareDois, false);
        await bareSettings.goto('Setup');
        await bareSettings.prefixBox().fill(PREFIX);
        await bareSettings.save(bareSettings.setup);
        await bareDois.goto();
        await expectAgencyOffered(bareDois, true);
    });
});
