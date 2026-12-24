// @ts-check
/**
 * @file playwright/tests/U04-orcid-integration.spec.js
 *
 * ORCID integration — OJS suite, one test per canonical scenario the spec
 * runs on OJS. Parallel-safe scenarios live here (S1–S3, S5–S7, S9, S10); the
 * four scenarios that assert on queued-job ORCID email (S4, S8, S11, S12) live in
 * tests/serial/U04-orcid-integration.spec.js — ORCID mail only reaches Mailpit
 * after an explicit queue-worker run, which must never happen while parallel
 * agents seed (patterns.md parallel lesson 7).
 * Spec: docs/specs/U04-orcid-integration.md
 *
 * Deliberately NOT covered (register IDs): A1, A3, A4, A5, A6, A8, A11, A13,
 * A14, A15, A16, A17, A18, A19, A20, A21, A22, A24, A25, A28, A29, A31, A32,
 * A33, A34, A35, A36, A37, A38, OJS1, OJS3.
 *
 * Every test seeds its own scratch journal via the scenario endpoints
 * (publicknowledge and the seeded roster stay untouched); ORCID enablement
 * and iD fixture states use the U4 scenario passthroughs (context `orcid`,
 * users[] `orcid`/`orcidIsVerified`, submission `author`).
 */
const {test, expect} = require('../support/fixtures.js');
const {
    AboutOrcidPage,
    OrcidSettingsTab,
    ProfileIdentityPage,
    articleOrcidLinks,
    contributorsPanel,
    deleteOrcid,
    orcidFieldIcon,
    orcidIconKind,
    openContributors,
    openContributorEditor,
    orcidField,
    requestVerification,
    reviewerItemOrcidLink,
    REQUEST_QUESTION,
    REQUESTED_TEXT,
} = require('../pages/OrcidPages.js');
const {
    WorkflowPage,
    closeSideWindow,
    openAddReviewerModal,
    performReview,
    searchReviewerList,
} = require('../pages/ReviewStagePages.js');
const {ContributorsPanel} = require('../pages/ContributorPages.js');
const {RegisterPage, RegistrationCompletePage, siteHeader} = require('../pages/RegistrationPages.js');
const {SubmissionWizardPage} = require('../pages/SubmissionWizardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {closeMenu} = require('../../../../shared/playwright/support/menus.js');

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

const UNVERIFIED_NOTE =
    'This ORCID has not been verified. Please remove this unverified ORCID and request verification from the user/author directly.';

/** Unique per-run tag: single alphanumeric token, carries app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

// Re-enabled 2026-08-26 (maintainer): the dead-port proxy + sandbox-only dummy
// credentials stand — no real ORCID traffic is possible from these tests
// (see header); S2's popup asserts the sandbox URL only, without driving it,
// and its browser-side requests to ORCID are stubbed (support/orcid.js).
test.describe('ORCID integration', () => {
    test('S1: turning ORCID on adds the profile block; off removes it', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const manager = `mgr${tag}`;
        // No orcid passthrough here — the settings tab itself is under test.
        await ojsApi.createContext({tag, users: [{username: manager, roles: ['manager']}]});

        const managerContext = await asUser(manager);
        const managerPage = await managerContext.newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        // The profile's Identity tab, in another browser tab of the same
        // session.
        const profile = new ProfileIdentityPage(await managerContext.newPage(), tag);

        // The "ORCID" tab, credentials empty: off by default; ticking the
        // box brings the API fields; "Save" with Client ID and Client Secret
        // both empty is refused in the browser (both required) and sends
        // nothing (Fields "Client ID" / "Client Secret").
        await expect(settings.enableCheckbox).not.toBeChecked();
        await expect(settings.apiSelect).toHaveCount(0);
        await settings.enableCheckbox.check();
        await expect(settings.apiSelect).toBeVisible();
        await expect(settings.clientIdInput).toHaveValue('');
        await expect(settings.clientSecretInput).toHaveValue('');
        const sent = await settings.saveRefused();
        expect(sent).toEqual([]);
        await expect(settings.errorSummary).toContainText('Please correct 2 errors.');
        await expect(settings.requiredErrors).toHaveCount(2);

        // Nothing was saved: the Identity tab in the other browser tab
        // still shows no ORCID field at all (Rules 1, 4), read once the
        // form's own name box is on screen.
        await profile.goto();
        await expect(profile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(profile.orcidContainer).toHaveCount(0);

        // The "ORCID" tab, credentials filled: "Public Sandbox", the
        // placeholder pair APP-TEST / test-secret; the save is not checked
        // against ORCID.
        await settings.apiSelect.selectOption({label: 'Public Sandbox'});
        await settings.clientIdInput.fill('APP-TEST');
        await settings.clientSecretInput.fill('test-secret');
        await settings.save();
        await expect(settings.errorSummary).toHaveCount(0);

        // The profile's Identity tab now offers the connect block (Rule 5).
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();
        await expect(profile.connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(profile.aboutLink).toBeVisible();

        // A City left unsaved: typed, not saved, it survives a trip to the
        // "Roles" tab of Users & Roles and back (Rule 1).
        await settings.goto();
        await expect(settings.cityInput).toHaveValue('');
        await settings.cityInput.fill('Vancouver');
        await settings.openTab('Roles');
        await expect(settings.cityInput).toBeHidden();
        await settings.openTab('ORCID');
        await expect(settings.cityInput).toHaveValue('Vancouver');

        // Leaving Users & Roles for Settings › Journal asks no question:
        // every browser dialog the page raises is recorded (and answered),
        // and the list is read once Settings › Journal has loaded.
        const dialogs = [];
        const onDialog = async (dialog) => {
            dialogs.push(`${dialog.type()}: ${dialog.message()}`);
            await dialog.accept();
        };
        managerPage.on('dialog', onDialog);
        await managerPage.goto(`/index.php/${tag}/management/settings/context`);
        await expect(
            managerPage.getByRole('tab', {name: 'Masthead', exact: true})
        ).toBeVisible({timeout: 30_000});
        managerPage.off('dialog', onDialog);
        expect(dialogs).toEqual([]);

        // Back on the "ORCID" tab, "City" is empty (Rule 1), while what was
        // saved stands (the positive control for the dropped City).
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.clientIdInput).toHaveValue('APP-TEST');
        await expect(settings.cityInput).toHaveValue('');

        // Settings › Website › Plugins, "Installed Plugins": the list has no
        // ORCID row; a row it does show (Web Feed Plugin) is the positive
        // control, in the full list and in a search for each (Rule 16).
        const plugins = new WebsitePluginsPage(managerPage, tag);
        await plugins.goto();
        await expect(
            plugins.innerTabs.filter({hasText: 'Installed Plugins'})
        ).toHaveAttribute('aria-selected', 'true');
        const names = (await plugins.list.outline()).flatMap((c) => c.names);
        expect(names).toContain('Web Feed Plugin');
        expect(names.filter((name) => /orcid/i.test(name || ''))).toEqual([]);
        await plugins.list.search({text: 'Web Feed'});
        await expect(plugins.list.row('webfeedplugin')).toBeVisible();
        await plugins.list.search({text: 'ORCID'});
        await expect(plugins.list.pluginRows).toHaveCount(0);
        await expect(plugins.list.title).toBeVisible();

        // The box unticked and saved: the tab keeps the text under the box
        // and shows no other field. Ticked again and not saved, it brings
        // back the API and the Client ID saved before (Rule 1).
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await settings.enableCheckbox.uncheck();
        await settings.save();
        await expect(settings.savedStatus).toContainText('Saved');
        await expect(settings.description).toBeVisible();
        await expect(settings.controls).toHaveCount(1);
        await expect(settings.enableCheckbox).not.toBeChecked();
        await settings.enableCheckbox.check();
        await expect(settings.apiSelect.locator('option:checked')).toHaveText('Public Sandbox');
        await expect(settings.clientIdInput).toHaveValue('APP-TEST');
        expect(await settings.controls.count()).toBeGreaterThan(1);

        // Control: that last tick was not saved, so ORCID is off and the
        // Identity tab shows no ORCID field at all (Rule 4).

        await profile.goto();
        await expect(profile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(profile.orcidContainer).toHaveCount(0);
    });

    test('S2: the connect button opens the ORCID sign-in popup', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const author = `aut${tag}`;
        await ojsApi.createContext({
            tag,
            users: [{username: author, roles: ['author']}],
            orcid: {},
        });

        const userPage = await (await asUser(author)).newPage();
        const profile = new ProfileIdentityPage(userPage, tag);
        await profile.goto();

        // Pressing the button opens a small popup on an ORCID sandbox sign-in
        // address (Public Sandbox config) while the profile stays put. The
        // test never drives past its address: ORCID's site is answered
        // locally (pressConnect), so the popup does not wait on ORCID.
        const popup = await profile.pressConnect();
        await expect
            .poll(() => popup.url(), {timeout: 15_000})
            .toMatch(/sandbox\.orcid\.org\/[^?]*\?.*client_id=/);
        expect(popup.url()).toContain('authorizeOrcid');
        expect(userPage.url()).toContain('/user/profile');
        await popup.close();
        // The "What is ORCID?" link beside the button is register finding A4
        // (its click opens this same popup) — not asserted here; the page it
        // names is covered by URL in S6.
    });

    test('S3: a verified iD is removed from the profile via Delete', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s3', testInfo);
        const holder = `usr${tag}`;
        const unauth = `una${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: holder, roles: ['author'], orcid: TEST_ORCID, orcidIsVerified: true},
                {username: unauth, roles: ['author'], orcid: TEST_ORCID, orcidIsVerified: false},
            ],
            orcid: {},
        });

        const userPage = await (await asUser(holder)).newPage();
        const profile = new ProfileIdentityPage(userPage, tag);
        await profile.goto();

        // Verified state: the bare-iD link plus Delete; the connect button
        // and the "What is ORCID?" link beside it are gone (Rule 5). The
        // absences are read once the verified link is on screen.
        await expect(profile.orcidLink).toBeVisible();
        await expect(profile.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(profile.orcidLink).not.toContainText('(unauthenticated)');
        // The solid ORCID icon on the verified iD's link.
        await expect(profile.orcidLink.locator('svg')).toHaveCount(1);
        expect(await orcidIconKind(profile.orcidLink.locator('svg'))).toBe('solid');
        await expect(profile.deleteButton).toBeVisible();
        await expect(profile.connectButton).toHaveCount(0);
        await expect(profile.aboutLink).toHaveCount(0);
        await expect(profile.orcidContainer.getByText('What is ORCID?')).toHaveCount(0);

        // The second user's Identity tab, unauthenticated iD: the iD as a
        // hollow-icon link suffixed "(unauthenticated)" and the "Authorize
        // and Connect your ORCID iD" button (Rule 5) — the positive control
        // for the first tab's missing button and link.
        const unauthPage = await (await asUser(unauth)).newPage();
        const unauthProfile = new ProfileIdentityPage(unauthPage, tag);
        await unauthProfile.goto();
        await expect(unauthProfile.unauthenticatedLink).toBeVisible();
        await expect(unauthProfile.unauthenticatedLink).toHaveAttribute('href', TEST_ORCID);
        await expect(unauthProfile.unauthenticatedLink).toContainText('(unauthenticated)');
        await expect(unauthProfile.unauthenticatedLink.locator('svg')).toHaveCount(1);
        // The hollow icon, told apart from the first tab's solid one.
        expect(await orcidIconKind(unauthProfile.unauthenticatedLink.locator('svg'))).toBe('hollow');
        await expect(unauthProfile.orcidLink).toHaveCount(0);
        await expect(unauthProfile.connectButton).toBeVisible();
        await expect(unauthProfile.connectButton).toContainText('Authorize and Connect your ORCID iD');
        await expect(unauthProfile.aboutLink).toBeVisible();
        await expect(unauthProfile.deleteButton).toHaveCount(0);

        // "Delete" while "Given Name" stands empty: "OK" is refused with
        // "This field is required." and the iD stays, on this tab and on
        // the same tab loaded in another page (Rule 6c). The name is then
        // typed back.
        const givenName = await profile.givenNameInput.inputValue();
        expect(givenName).not.toBe('');
        await expect(profile.requiredError).toHaveCount(0);
        await profile.givenNameInput.fill('');
        await profile.deleteButton.click();
        await expect(profile.deleteWindow).toBeVisible();
        await profile.deleteWindow.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(profile.deleteWindow).toHaveCount(0);
        await expect(profile.requiredError).toBeVisible();
        await expect(profile.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(profile.deleteButton).toBeVisible();
        const stored = new ProfileIdentityPage(await userPage.context().newPage(), tag);
        await stored.goto();
        await expect(stored.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(stored.givenNameInput).toHaveValue(givenName);
        await profile.givenNameInput.fill(givenName);

        // Delete opens a window titled "Confirm" asking the question, with
        // "OK" and "Cancel"; "OK" removes the iD at once — no separate save
        // (Rule 6c).
        await profile.deleteButton.click();
        const dialog = profile.deleteWindow;
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('heading', {name: 'Confirm', exact: true})).toBeVisible();
        await expect(dialog.getByRole('button')).toHaveText(['OK', 'Cancel']);
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();

        await expect(profile.connectButton).toBeVisible();
        await expect(profile.orcidLink).toHaveCount(0);

        // Persisted: a fresh load still shows the connect state.
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();
        await expect(profile.connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(profile.deleteButton).toHaveCount(0);
    });

    test('S5: a contributor\'s unauthenticated iD is removed via Delete', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            orcid: {},
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        await openContributors(managerPage);
        // The dialogs open before the contributor form (the workflow
        // window): the count "Close" must return to with no question asked.
        const contributors = new ContributorsPanel(managerPage);
        await expect(contributors.row(author)).toHaveCount(1);
        const dialogsBeforeForm = await managerPage.getByRole('dialog').count();
        const modal = await openContributorEditor(managerPage, author);

        // Unauthenticated state: the suffixed iD link, the not-verified
        // warning, and Delete (Fields table; Rule 8a).
        const field = orcidField(modal);
        const idLink = field.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        await expect(idLink).toBeVisible();
        await expect(field).toContainText('(unauthenticated)');
        await expect(field).toContainText(UNVERIFIED_NOTE);
        // The hollow ORCID icon before the iD link (Fields, the
        // contributor's ORCID iD field).
        await expect(orcidFieldIcon(field)).toHaveCount(1);
        expect(await orcidIconKind(orcidFieldIcon(field))).toBe('hollow');

        const deleteButton = field.getByRole('button', {name: 'Delete', exact: true});
        await expect(deleteButton).toBeVisible();

        // "Delete": Kowalska is typed in "Family Name" and not saved;
        // "Delete" and its "Yes" remove the iD at once, without "Save"
        // (Rule 8a).
        const familyName = contributors.familyNameInput(modal);
        const familyBefore = await familyName.inputValue();
        expect(familyBefore).not.toBe('Kowalska');
        await familyName.fill('Kowalska');
        const deleted = await deleteOrcid(managerPage, field);
        expect(deleted.ok()).toBe(true);
        await expect(idLink).toHaveCount(0);
        await expect(familyName).toHaveValue('Kowalska');

        // "Close" without "Save" asks no question. The contributor opened
        // again from the list: the iD is still gone and "Family Name" is
        // what it was (Rules 8, 8a).
        await contributors.closePanelUnasked(modal, dialogsBeforeForm);
        await expect(contributors.row('Kowalska')).toHaveCount(0);
        const reopened = await openContributorEditor(managerPage, author);
        await expect(contributors.familyNameInput(reopened)).toHaveValue(familyBefore);

        // Control: the field offers "Request verification" again.
        const reopenedField = orcidField(reopened);
        await expect(reopenedField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(reopenedField.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())})).toHaveCount(0);
        await expect(reopenedField.getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
        await expect(reopenedField).not.toContainText('(unauthenticated)');
    });

    test('S6: the public ORCID pages render by URL', async ({page, asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        await ojsApi.createContext({tag, orcid: {}});
        // The second journal: "Member Sandbox" saved, then its Journal
        // Manager unticks "Enable ORCID functionality" on the "ORCID" tab
        // and presses the tab's own "Save" (the save keeps the stored API;
        // spec note s).
        const tagOff = makeTag('s6f', testInfo);
        const managerOff = `mgr${tagOff}`;
        await ojsApi.createContext({
            tag: tagOff,
            users: [{username: managerOff, roles: ['manager']}],
            orcid: {apiType: 'memberSandbox'},
        });
        const managerPage = await (await asUser(managerOff)).newPage();
        const offSettings = new OrcidSettingsTab(managerPage, tagOff);
        await offSettings.goto();
        await expect(offSettings.enableCheckbox).toBeChecked();
        await expect(offSettings.apiSelect).toHaveValue('memberSandbox');
        await offSettings.enableCheckbox.uncheck();
        await expect(offSettings.apiSelect).toHaveCount(0);
        await offSettings.save();
        await expect(offSettings.savedStatus).toContainText('Saved');
        // ORCID is off there now: the tab, opened again, reads unticked.
        await offSettings.goto();
        await expect(offSettings.enableCheckbox).not.toBeChecked();

        // Signed-out visitor (the default page carries no session), addresses
        // typed directly. The "What is ORCID?" page renders inside the
        // journal's own header (its name) and footer (the footer's link
        // under the journal's own address) (Rule 10).
        const about = new AboutOrcidPage(page, tag);
        await about.goto();
        await expect(about.header.getByText(`Scratch context ${tag}`).first()).toBeVisible();
        // The browser tab's missing page name is register A15, not asserted.
        await expect(about.footer).toBeVisible();
        await expect(about.footerBrandLink).toHaveAttribute(
            'href',
            new RegExp(`/index\\.php/${tag}/about/aboutThisPublishingSystem$`)
        );
        await expect(about.howAndWhyHeading).toBeVisible();
        const publicHowAndWhy = await about.howAndWhyText();

        // The "ORCID Authorization" page answers the "no longer valid"
        // explanation and the contact line, never an error page (Rule 9);
        // the "What is ORCID?" page above, typed the same way, is the
        // control.
        await page.goto(`/index.php/${tag}/orcid/verify`);
        const expectNoLongerValid = async () => {
            await expect(page.getByRole('heading', {name: 'ORCID Authorization'})).toBeVisible();
            await expect(
                page.getByText('Your ORCID iD could not be verified. The link is no longer valid.')
            ).toBeVisible();
            await expect(
                page.getByText(
                    'Please contact the journal manager with your name, ORCID iD, and details of your submission.'
                )
            ).toBeVisible();
            await expect(about.footer).toBeVisible();
        };
        await expectNoLongerValid();

        // The second journal's "What is ORCID?" page, typed the same way by
        // the same signed-out visitor: it renders, and its "How and why"
        // section says the member-API sentence, the API last saved, though
        // ORCID is off there (Rule 10a). The first journal's section, read
        // the same way on "Public Sandbox", is the control: no such
        // sentence there.
        const aboutOff = new AboutOrcidPage(page, tagOff);
        await aboutOff.goto();
        await expect(aboutOff.header.getByText(`Scratch context ${tagOff}`).first()).toBeVisible();
        const offHowAndWhy = await aboutOff.howAndWhyText();
        expect(offHowAndWhy).toContain('publication metadata will automatically be pushed to your ORCID record');
        expect(publicHowAndWhy).not.toContain('publication metadata will automatically be pushed');

        // The second journal's "ORCID Authorization" page opens too, with
        // ORCID off, and answers with the same two sentences (Rules 4, 9).
        await page.goto(`/index.php/${tagOff}/orcid/verify`);
        await expect(aboutOff.header.getByText(`Scratch context ${tagOff}`).first()).toBeVisible();
        await expectNoLongerValid();
    });

    test('S7: a journal with ORCID off collects no iD and keeps those it holds', async ({page, asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tagOff = makeTag('s7f', testInfo);
        const tagOn = makeTag('s7n', testInfo);
        // A reviewer of the off journal holds a verified iD and is assigned
        // to nothing.
        const spareReviewer = `rvw${tagOff}`;
        const verified = {orcid: TEST_ORCID, orcidIsVerified: true};
        const seedFor = (tag, {users = [], ...keys} = {}) =>
            ojsApi.createContext({
                tag,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                    ...users,
                ],
                ...keys,
            });
        await seedFor(tagOff, {
            users: [{username: spareReviewer, roles: ['externalReviewer'], ...verified}],
        });
        await seedFor(tagOn, {orcid: {}});
        // The off journal's submission in review and its published article,
        // each with a contributor holding a verified iD (seeded).
        const {submissionId: subOff} = await ojsApi.createSubmission({
            tag: tagOff, context: tagOff, submitter: `aut${tagOff}`,
            author: verified,
            decisions: ['sendExternalReview'],
        });
        const {submissionId: articleOff} = await ojsApi.createSubmission({
            tag: `${tagOff}p`, context: tagOff, submitter: `aut${tagOff}`,
            author: verified,
            published: true,
        });
        const {submissionId: subOn} = await ojsApi.createSubmission({
            tag: tagOn, context: tagOn, submitter: `aut${tagOn}`,
        });

        // Registration page (signed out): no ORCID block on the off journal;
        // the enabled journal shows it (positive control).
        await page.goto(`/index.php/${tagOff}/user/register`);
        await expect(page.getByRole('button', {name: 'Register', exact: true})).toBeVisible();
        await expect(page.locator('#connect-orcid-button')).toHaveCount(0);
        await page.goto(`/index.php/${tagOn}/user/register`);
        await expect(page.locator('#connect-orcid-button')).toBeVisible();

        // The site-level Register page (the site's own index/user/register,
        // present because the install hosts more than one journal): no ORCID
        // block either (Actors row 3), while the enabled journal's Register
        // page offers "Create or Connect your ORCID iD" at the top of its
        // form — the button precedes the form's first box in DOM order.
        const siteRegister = new RegisterPage(page, null);
        await siteRegister.goto();
        await siteRegister.expectForm();
        await expect(siteRegister.contextsLegend).toBeVisible();
        await expect(siteRegister.form.locator('#connect-orcid-button')).toHaveCount(0);
        await expect(page.locator('#connect-orcid-button')).toHaveCount(0);
        const onRegister = new RegisterPage(page, tagOn);
        await onRegister.goto();
        await onRegister.expectForm();
        const onConnect = onRegister.form.locator('#connect-orcid-button');
        await expect(onConnect).toBeVisible();
        await expect(onConnect).toContainText('Create or Connect your ORCID iD');
        await expect(
            onRegister.form.locator('#connect-orcid-button, input[name="givenName"]').first()
        ).toHaveAttribute('id', 'connect-orcid-button');

        // Registering without connecting: the form filled with a throwaway
        // username and address (the form's own fields are U02's), "Register"
        // pressed and the button never touched: the registration completes
        // as any registration does and the header signs the new user in
        // (Rule 7).
        const registrant = `u04s7-${tagOn}`;
        await onRegister.fillProfile();
        await onRegister.fillLogin({
            email: `${registrant}@mail.test`,
            username: registrant,
            password: `Pass${tagOn}`,
        });
        await onRegister.privacyConsent.check();
        await expect(onConnect).toBeVisible();
        await onRegister.submitButton.click();
        const complete = new RegistrationCompletePage(page);
        await complete.expectOpen();
        await expect(siteHeader(page)).toContainText(registrant);

        // Profile Identity tab: no ORCID field at all on the off journal;
        // the connect block on the enabled one (Rules 4–5).
        const offProfile = new ProfileIdentityPage(
            await (await asUser(`aut${tagOff}`)).newPage(), tagOff
        );
        await offProfile.goto();
        await expect(offProfile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(offProfile.orcidContainer).toHaveCount(0);
        const onProfile = new ProfileIdentityPage(
            await (await asUser(`aut${tagOn}`)).newPage(), tagOn
        );
        await onProfile.goto();
        await expect(onProfile.connectButton).toBeVisible();

        // Contributor form: no ORCID iD field on the off journal; the field
        // with its request control on the enabled one (Rule 8).
        const offManagerPage = await (await asUser(`mgr${tagOff}`)).newPage();
        const offWorkflow = new WorkflowPage(offManagerPage, tagOff);
        await offWorkflow.gotoEditorial(subOff);
        await openContributors(offManagerPage);
        const offModal = await openContributorEditor(offManagerPage, `aut${tagOff}`);
        await expect(offModal.locator('#contributor-email-control')).toBeVisible();
        await expect(offModal.getByText('ORCID iD')).toHaveCount(0);

        // A contributor saved with ORCID off: Kowalska in "Family Name" and
        // "Save": the form saves. (The seeded contributor carries no country
        // and the form requires one, note s.)
        const offContributors = new ContributorsPanel(offManagerPage);
        await offContributors.fillPerson(offModal, {family: 'Kowalska', country: 'Canada'});
        await offContributors.savePanel(offModal);
        await expect(offContributors.row('Kowalska')).toHaveCount(1);

        // The published article's page, for the visitor: it still shows its
        // contributor's iD (Rule 4).
        const visitorContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        const visitorPage = await visitorContext.newPage();
        await visitorPage.goto(`/index.php/${tagOff}/article/view/${articleOff}`);
        await expect(
            visitorPage.getByRole('heading', {name: `Submission ${tagOff}p`, level: 1})
        ).toBeVisible();
        await expect(articleOrcidLinks(visitorPage)).toHaveCount(1);
        await expect(articleOrcidLinks(visitorPage)).toBeVisible();
        await expect(articleOrcidLinks(visitorPage)).toHaveAttribute('href', TEST_ORCID);
        await visitorContext.close();

        // The "Add Reviewer" list {OJS OMP}, opened from the Reviewers table
        // of the submission in review: the unassigned reviewer's iD with the
        // solid ORCID icon (Rules 4, 15); closed without adding anyone.
        await offWorkflow.gotoEditorial(subOff);
        await offWorkflow.expectPageTitle('Review (Round 1)');
        const addReviewer = await openAddReviewerModal(offManagerPage);
        const spareId = reviewerItemOrcidLink(
            await searchReviewerList(offManagerPage, addReviewer, spareReviewer)
        );
        await expect(spareId).toBeVisible();
        await expect(spareId).toHaveAttribute('href', TEST_ORCID);
        await expect(spareId).not.toContainText('(unauthenticated)');
        expect(await orcidIconKind(spareId.locator('svg'))).toBe('solid');
        await closeSideWindow(addReviewer);
        await expect(offWorkflow.panel('Reviewers')).toBeVisible();
        await expect(offWorkflow.panelRow('Reviewers', spareReviewer)).toHaveCount(0);

        const onManagerPage = await (await asUser(`mgr${tagOn}`)).newPage();
        const onWorkflow = new WorkflowPage(onManagerPage, tagOn);
        await onWorkflow.gotoEditorial(subOn);
        await openContributors(onManagerPage);
        const onModal = await openContributorEditor(onManagerPage, `aut${tagOn}`);
        await expect(orcidField(onModal).getByRole('button', {name: 'Request verification'})).toBeVisible();

        // ORCID on again {OJS}: on the off journal, the Journal Manager
        // ticks "Enable ORCID functionality" on Settings → Users & Roles,
        // tab "ORCID", picks "Public Sandbox", types scenario 1's
        // placeholders and saves: the tab shows "Saved".
        const offSettings = new OrcidSettingsTab(offManagerPage, tagOff);
        await offSettings.goto();
        await expect(offSettings.enableCheckbox).not.toBeChecked();
        await offSettings.enableCheckbox.check();
        await offSettings.apiSelect.selectOption({label: 'Public Sandbox'});
        await offSettings.clientIdInput.fill('APP-TEST');
        await offSettings.clientSecretInput.fill('test-secret');
        await offSettings.save();
        await expect(offSettings.savedStatus).toContainText('Saved');

        // The same contributor: "Family Name" reads Kowalska, and the ORCID
        // iD field shows the iD as a link with the solid icon and "Delete":
        // the "Save" made while ORCID was off kept the iD (Rule 4).
        await offWorkflow.gotoEditorial(subOff);
        await openContributors(offManagerPage);
        const reopened = await openContributorEditor(offManagerPage, `aut${tagOff}`);
        await expect(offContributors.familyNameInput(reopened)).toHaveValue('Kowalska');
        const reopenedField = orcidField(reopened);
        const reopenedLink = reopenedField.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        await expect(reopenedLink).toHaveAttribute('href', TEST_ORCID);
        await expect(reopenedField).not.toContainText('(unauthenticated)');
        expect(await orcidIconKind(orcidFieldIcon(reopenedField))).toBe('solid');
        await expect(reopenedField.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        await expect(reopenedField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
    });

    test('S9: a completed review is sent to ORCID from the reviewer row', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        const reviewerWithId = `rvo${tag}`;
        const reviewerNoId = `rvn${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewerWithId, roles: ['externalReviewer'], orcid: TEST_ORCID, orcidIsVerified: true},
                {username: reviewerNoId, roles: ['externalReviewer']},
            ],
            // Deposits are member-API territory (Rule 12); the sandbox keeps
            // every ORCID link on the test service.
            orcid: {apiType: 'memberSandbox'},
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            decisions: ['sendExternalReview'],
            reviewRounds: [
                {
                    reviewers: [
                        {username: reviewerWithId, status: 'accepted'},
                        {username: reviewerNoId, status: 'accepted'},
                    ],
                },
            ],
        });

        // The verified-iD reviewer completes the review.
        const reviewerPage = await (await asUser(reviewerWithId)).newPage();
        await performReview(reviewerPage, tag, submissionId, {
            recommendation: 'Accept Submission',
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await expect(workflow.panelRow('Reviewers', reviewerWithId)).toContainText('Review Submitted');

        // Negative control: the no-iD reviewer's row menu has no ORCID entry.
        await workflow
            .panelRow('Reviewers', reviewerNoId)
            .getByRole('button', {name: 'More Actions'})
            .click();
        await expect(managerPage.getByRole('menuitem', {name: 'Review Details'})).toBeVisible();
        await expect(
            managerPage.getByRole('menuitem', {name: 'Send Review To ORCID'})
        ).toHaveCount(0);
        await closeMenu(managerPage);

        // The verified-iD row offers the action; confirming closes the dialog
        // with no on-screen message either way — the deposit runs in the
        // background (Rule 12).
        await workflow
            .panelRow('Reviewers', reviewerWithId)
            .getByRole('button', {name: 'More Actions'})
            .click();
        await managerPage.getByRole('menuitem', {name: 'Send Review To ORCID'}).click();
        const dialog = managerPage
            .getByRole('dialog')
            .filter({hasText: "Send this review to the reviewer's ORCID?"});
        await expect(dialog).toContainText('Send Review To ORCID');
        const sent = managerPage.waitForResponse(
            (response) => response.url().includes('/sendToOrcid') && response.ok()
        );
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
        await sent;
        await expect(dialog).toHaveCount(0);
        // Silence, bounded by the settled request: no alert, no non-empty
        // status message anywhere on the screen.
        await expect(managerPage.getByRole('alert')).toHaveCount(0);
        await expect(
            managerPage.locator('[role="status"]').filter({hasText: /\S/})
        ).toHaveCount(0);
    });

    test('S10: the Author\'s contributor list is read-only; the wizard\'s step requests', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            orcid: {},
        });
        const {submissionId: submitted} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Submitted ${tag}`,
            submitted: true,
        });
        // The second submission, its Author's assignment with the
        // "Permissions" box ticked (a journal starts it unticked).
        const {submissionId: permitted} = await ojsApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: author,
            title: `Permitted ${tag}`,
            submitted: true,
            participants: [{username: author, role: 'author', canChangeMetadata: true}],
        });
        const {submissionId: draft} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Draft ${tag}`,
            submitted: false,
        });

        // The submitted submission's Contributors list, opened from the
        // author's dashboard: read-only — the row is listed, nothing on it
        // opens the contributor for editing, so no ORCID iD field and no
        // "Request verification" is reached (Actors row 5). The absences are
        // read once the row itself is on screen.
        const authorPage = await (await asUser(author)).newPage();
        const authorWorkflow = new WorkflowPage(authorPage, tag);
        await authorWorkflow.gotoAuthor(submitted);
        await openContributors(authorPage, {editable: false});
        const authorPanel = contributorsPanel(authorPage);
        const authorRow = authorPanel.locator('li.listPanel__item').filter({hasText: author});
        await expect(authorRow).toBeVisible();
        await expect(authorRow.getByRole('button', {name: 'Edit', exact: true})).toHaveCount(0);
        await expect(authorPanel.getByRole('button', {name: 'Edit', exact: true})).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Add Contributor'})).toHaveCount(0);
        await expect(authorPage.getByText('ORCID iD')).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // The second submission's list, the "Permissions" box ticked: the
        // author's own row offers "Edit", and the ORCID iD field offers
        // "Request verification"; the form is closed without pressing it
        // (Actors row 5).
        await authorWorkflow.gotoAuthor(permitted);
        await openContributors(authorPage);
        const permittedModal = await openContributorEditor(authorPage, author);
        await expect(
            orcidField(permittedModal).getByRole('button', {name: 'Request verification'})
        ).toBeVisible();
        await new ContributorsPanel(authorPage).closePanel(permittedModal);

        // The wizard's Contributors step: the draft, opened from the
        // dashboard's "Complete submission", opens the wizard on Details;
        // Continue on to Contributors and edit the Author's own
        // contributor: the ORCID iD field shows "Request verification";
        // pressing it asks the Rule 8 question, and confirming flips the
        // field to "ORCID Verification has been requested!" (the email is
        // queued mail this parallel suite never drains — the field alone is
        // read).
        const mySubmissions = new MySubmissionsPage(authorPage, tag);
        await mySubmissions.goto();
        await mySubmissions.openView('Incomplete submissions');
        const draftRow = mySubmissions.row(`Draft ${tag}`);
        await expect(draftRow).toBeVisible({timeout: 30_000});
        await mySubmissions.completeSubmissionButton(draftRow).click();
        const wizard = new SubmissionWizardPage(authorPage, tag);
        await authorPage.waitForURL(new RegExp(`[?&]id=${draft}(&|$)`), {waitUntil: 'commit'});
        await wizard.expectLoaded();
        await wizard.expectStep('Details');
        await wizard.continueTo('Upload Files');
        await wizard.continueTo('Contributors');
        const wizardModal = await wizard.openContributorEdit(author);
        const wizardField = orcidField(wizardModal);
        await expect(wizard.contributorRequestVerificationButton(wizardModal)).toBeVisible();
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(authorPage.getByRole('dialog').filter({hasText: REQUEST_QUESTION})).toHaveCount(0);
        await requestVerification(authorPage, wizardField);
        await expect(wizardField).toContainText(REQUESTED_TEXT);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // Control: the Journal Manager, in a browser of their own, opens the
        // submitted submission's Contributors list and edits the same
        // contributor: the ORCID iD field offers "Request verification"
        // (Rule 8) — the positive control for the author's missing field.
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submitted);
        await openContributors(managerPage);
        const managerModal = await openContributorEditor(managerPage, author);
        await expect(orcidField(managerModal).getByRole('button', {name: 'Request verification'})).toBeVisible();
    });
});
