// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U04-orcid-integration.spec.js
 *
 * ORCID integration — the OMP suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a press, in press vocabulary (press, monograph,
 * Press Manager). S1 to S3, S5 to S7 and S10 are here; S4, S8, S11 (as the
 * absence it is on a press) and S12 read the mailbox and live in
 * serial/U04-orcid-integration.spec.js: ORCID mail is queued, and draining
 * the queue must never happen while parallel tests seed (patterns.md
 * parallel lesson 7). Scenario 9 is a journal's.
 * Spec: lines/stable-3_5_0/docs/specs/U04-orcid-integration.md
 *
 * Not covered, by register ID (PRINCIPLES M3; the spec's Coverage section is
 * the record of everything else left out): A1, A3, A4, A5, A6, A8, A13, A15,
 * A18, A19, A20.
 *
 * Every test seeds its own scratch press through the scenario endpoints
 * (publicknowledge and the seeded roster stay untouched). ORCID and the iDs a
 * scenario starts from are seeded; S6's second press is turned off on its
 * own tab, as the spec's Given says. ORCID's own sign-in is never completed:
 * S2 stops at the popup's address, its requests to ORCID answered locally
 * (support/orcid.js). S10's request email is queued mail this suite never
 * drains, so the field alone is read there.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    AboutOrcidPage,
    OrcidSettingsTab,
    ProfileIdentityPage,
    hollowOrcidIcon,
    openContributors,
    openContributorEditor,
    orcidField,
    orcidIdLink,
    deleteOrcid,
    OrcidVerifyPage,
    requestVerification,
    solidOrcidIcon,
    REQUEST_QUESTION,
    REQUESTED_TEXT,
    UNVERIFIED_NOTE,
} = require('../pages/OrcidPages.js');
const {openEditorial} = require('../pages/ReviewStagePages.js');
const {
    openAddReviewer,
    reviewerRow,
    reviewerListEntry,
} = require('../pages/ReviewerAssignmentPages.js');
const {ReaderBook} = require('../pages/PublishSchedulePages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {RegisterPage, RegistrationCompletePage} = require('../pages/RegistrationPages.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {
    STEPS,
    expectWizardOpen,
    expectStep,
    continueUntil,
    openContributorEdit,
} = require('../pages/SubmissionWizardPages.js');

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** The member-API sentence of the "How and why" section (Rule 10a). */
const DEPOSIT_SENTENCE = 'publication metadata will automatically be pushed to your ORCID record';

/** The "ORCID Authorization" page's answer to a link that is no good (Rule 9). */
const STALE_TEXT = 'Your ORCID iD could not be verified. The link is no longer valid.';

/**
 * That page's closing line. Who it says to contact is register A8's (it
 * names a journal manager on a press), so the pattern leaves it open.
 */
const CONTACT_LINE = /Please contact the .+ with your name, ORCID iD, and details of your submission\./;

/** Unique per-run tag: single alphanumeric token, carries app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

test.describe('ORCID integration', () => {
    test('S1: turning ORCID on adds the profile block; unticking keeps the values and removes it', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const manager = `mgr${tag}`;
        // No orcid passthrough here — the settings tab itself is under test.
        await ompApi.createContext({tag, users: [{username: manager, roles: ['manager']}]});

        const managerSession = await asUser(manager);
        const managerPage = await managerSession.newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        // The profile's Identity tab, in another browser tab of the same
        // session (footnote s).
        const profile = new ProfileIdentityPage(await managerSession.newPage(), tag);

        // Credentials empty: off by default; the API/credential fields only
        // appear once ticked; "Save" with both credentials empty is refused
        // in the browser and sends nothing (Fields "Client ID" / "Client
        // Secret"), so the Identity tab still shows no ORCID field (Rules 1, 4).
        await expect(settings.enableCheckbox).not.toBeChecked();
        await expect(settings.apiSelect).toHaveCount(0);
        await settings.enableCheckbox.check();
        await expect(settings.apiSelect).toBeVisible();
        await expect(settings.clientIdInput).toHaveValue('');
        await expect(settings.clientSecretInput).toHaveValue('');
        const refusedSave = await settings.pressRefusedSave();
        await expect(settings.requiredErrors).toHaveCount(2);
        await expect(settings.panel).toContainText('Please correct 2 errors.');
        expect(refusedSave).toEqual([]);
        await profile.goto();
        await expect(profile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(profile.orcidContainer).toHaveCount(0);

        // Credentials filled: Public Sandbox and the placeholder pair; the
        // save does not check them against ORCID.
        await settings.apiSelect.selectOption({label: 'Public Sandbox'});
        await settings.clientIdInput.fill('APP-TEST');
        await settings.clientSecretInput.fill('test-secret');
        await settings.save();

        // The profile's Identity tab, in the other browser tab, now offers
        // the connect block (Rule 5).
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();
        await expect(profile.connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(profile.aboutLink).toBeVisible();

        // A City left unsaved: it survives a trip to the "Roles" tab and
        // back, and is dropped without a question once the manager leaves
        // Users & Roles for Settings › Press (Rule 1).
        await expect(settings.cityInput).toHaveValue('');
        await settings.cityInput.fill('Vancouver');
        await settings.visitTabAndBack('Roles');
        await expect(settings.cityInput).toHaveValue('Vancouver');
        const questions = [];
        managerPage.on('dialog', (dialog) => {
            questions.push(`${dialog.type()}: ${dialog.message()}`);
            dialog.accept().catch(() => {});
        });
        await managerPage.goto(settings.contextUrl(tag, '/management/settings/context'));
        await expect(managerPage).toHaveURL(/\/management\/settings\/context/);
        await expect(managerPage.getByRole('heading', {level: 1})).toBeVisible();
        expect(questions).toEqual([]);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.cityInput).toHaveValue('');

        // Settings › Website › Plugins, "Installed Plugins": no ORCID row
        // (Rule 16); a row the list does show, searched the same way, is the
        // positive control.
        const plugins = new WebsitePluginsPage(managerPage, tag);
        await plugins.goto();
        await plugins.list.search({text: 'Dublin Core'});
        await expect(plugins.list.pluginRows.filter({hasText: 'Dublin Core 1.1 metadata'})).toHaveCount(1);
        await plugins.list.search({text: 'ORCID'});
        await expect(plugins.list.pluginRows).toHaveCount(0);
        await expect(plugins.list.grid.getByText(/ORCID/i)).toHaveCount(0);

        // The box unticked and saved: the tab shows no other field, before
        // and after a fresh load. Ticked again and not saved, the values
        // saved before come back (Rule 1).
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await settings.enableCheckbox.uncheck();
        await settings.save();
        await settings.expectBoxAlone();
        await settings.goto();
        await settings.expectBoxAlone();
        await settings.enableCheckbox.check();
        await expect(settings.chosenApi()).toHaveText('Public Sandbox');
        await expect(settings.clientIdInput).toHaveValue('APP-TEST');

        // Control: that tick was never saved, so ORCID is off and the
        // Identity tab shows no ORCID field at all (Rule 4).
        await profile.goto();
        await expect(profile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(profile.orcidContainer).toHaveCount(0);
    });

    test('S2: the connect button opens the ORCID sign-in popup', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const author = `aut${tag}`;
        await ompApi.createContext({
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

    test('S3: a verified iD is removed from the profile via Delete', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s3', testInfo);
        const holder = `usr${tag}`;
        const unauthenticated = `una${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: holder, roles: ['author'], orcid: TEST_ORCID, orcidIsVerified: true},
                {username: unauthenticated, roles: ['author'], orcid: TEST_ORCID, orcidIsVerified: false},
            ],
            orcid: {},
        });

        const userPage = await (await asUser(holder)).newPage();
        const profile = new ProfileIdentityPage(userPage, tag);
        await profile.goto();

        // Verified state: the bare-iD link with the solid icon, plus Delete;
        // the connect button and the About link are gone (Rule 5).
        await expect(profile.orcidLink).toBeVisible();
        await expect(profile.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(profile.orcidLink).not.toContainText('(unauthenticated)');
        await expect(solidOrcidIcon(profile.orcidLink)).toBeVisible();
        await expect(hollowOrcidIcon(profile.orcidLink)).toHaveCount(0);
        await expect(profile.deleteButton).toBeVisible();
        await expect(profile.connectButton).toHaveCount(0);
        await expect(profile.aboutLink).toHaveCount(0);

        // The second user's Identity tab, in a browser of their own:
        // the unauthenticated iD as a hollow-icon link suffixed
        // "(unauthenticated)" and the "Authorize and Connect" button (Rule 5).
        const secondProfile = new ProfileIdentityPage(
            await (await asUser(unauthenticated)).newPage(), tag
        );
        await secondProfile.goto();
        await expect(secondProfile.unauthenticatedLink).toBeVisible();
        await expect(secondProfile.unauthenticatedLink).toHaveAttribute('href', TEST_ORCID);
        await expect(secondProfile.unauthenticatedLink).toContainText(
            `${TEST_ORCID} (unauthenticated)`
        );
        await expect(hollowOrcidIcon(secondProfile.unauthenticatedLink)).toBeVisible();
        await expect(solidOrcidIcon(secondProfile.unauthenticatedLink)).toHaveCount(0);
        await expect(secondProfile.connectButton).toBeVisible();
        await expect(secondProfile.connectButton).toContainText('Authorize and Connect your ORCID iD');
        // The "What is ORCID?" link beside it (Rules 5, 6a), the one the
        // verified tab above no longer shows; where it leads is A4's.
        await expect(secondProfile.aboutLink).toBeVisible();
        await expect(secondProfile.orcidLink).toHaveCount(0);
        await expect(secondProfile.deleteButton).toHaveCount(0);

        // "Delete" while "Given Name" stands empty: "OK" is answered with
        // "This field is required." and the iD stays, on the tab and stored
        // (a second page of the same session reads it afresh) (Rule 6c).
        const givenName = profile.form.locator('input[name="givenName[en]"]');
        const seededName = await givenName.inputValue();
        expect(seededName).not.toBe('');
        const required = profile.form.getByText('This field is required.', {exact: true});
        await expect(required).toHaveCount(0);
        await givenName.fill('');
        await profile.deleteButton.click();
        const dialog = userPage.getByRole('dialog', {name: 'Confirm', exact: true});
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(required).toBeVisible();
        await expect(dialog).toHaveCount(0);
        await expect(profile.orcidLink).toBeVisible();
        await expect(profile.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(profile.deleteButton).toBeVisible();
        const stored = new ProfileIdentityPage(await userPage.context().newPage(), tag);
        await stored.goto();
        await expect(stored.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await givenName.fill(seededName);

        // "Delete" opens a window titled "Confirm" with the question, "OK"
        // and "Cancel"; "OK" removes the iD at once, with no separate save
        // (Rule 6c).
        await profile.deleteButton.click();
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText('Are you sure you want to remove this ORCID?');
        await expect(dialog.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();

        await expect(profile.connectButton).toBeVisible();
        await expect(profile.orcidLink).toHaveCount(0);

        // Persisted: a fresh load still shows the connect state.
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();
        await expect(profile.connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(profile.deleteButton).toHaveCount(0);
    });

    test('S5: a contributor\'s unauthenticated iD is removed via Delete, without Save', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            orcid: {},
        });
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
        });

        const managerPage = await (await asUser(manager)).newPage();
        await openEditorial(managerPage, tag, submissionId);
        await openContributors(managerPage);
        const contributors = new ContributorsScreen(managerPage);
        const form = await openContributorEditor(managerPage, author);

        // The field: the hollow icon, the iD as a link that ends
        // "(unauthenticated)", the note, and "Delete" (Fields).
        const field = orcidField(form);
        await expect(orcidIdLink(field, TEST_ORCID)).toBeVisible();
        await expect(orcidIdLink(field, TEST_ORCID)).toHaveText(/\(unauthenticated\)\s*$/);
        await expect(hollowOrcidIcon(field)).toBeVisible();
        await expect(solidOrcidIcon(field)).toHaveCount(0);
        await expect(field).toContainText(UNVERIFIED_NOTE);
        await expect(field.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();

        // "Delete" and its "Yes" with "Kowalska" typed and not saved: the iD
        // is gone at once (Rule 8a).
        await expect(contributors.givenNameBox(form)).toHaveValue(author);
        const familyName = await contributors.familyNameBox(form).inputValue();
        expect(familyName).not.toBe('Kowalska');
        await contributors.familyNameBox(form).fill('Kowalska');
        await deleteOrcid(managerPage, field);
        await expect(orcidIdLink(field, TEST_ORCID)).toHaveCount(0);
        await expect(field).not.toContainText('(unauthenticated)');
        await expect(hollowOrcidIcon(field)).toHaveCount(0);

        // "Close" without "Save" asks nothing; the contributor opened again
        // has no iD, and "Family Name" is what it was (Rules 8, 8a). Control:
        // the field offers "Request verification" again.
        const reopened = await contributors.closeUnsavedAndReopen(form, author);
        await expect(orcidField(reopened).getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(orcidIdLink(orcidField(reopened), TEST_ORCID)).toHaveCount(0);
        await expect(orcidField(reopened)).not.toContainText('(unauthenticated)');
        await expect(contributors.familyNameBox(reopened)).toHaveValue(familyName);
    });

    test('S6: the public ORCID pages render by URL', async ({page, asUser, ompApi}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        const tagOff = makeTag('s6f', testInfo);
        const manager = `mgr${tagOff}`;
        await ompApi.createContext({tag, orcid: {}}); // Public Sandbox
        // The second press: Member Sandbox saved, then ORCID turned off on
        // its own tab by its Press Manager (footnote s; the tab's save keeps
        // the stored API, note f).
        await ompApi.createContext({
            tag: tagOff,
            users: [{username: manager, roles: ['manager']}],
            orcid: {apiType: 'memberSandbox'},
        });
        const managerSession = await asUser(manager);
        const settings = new OrcidSettingsTab(await managerSession.newPage(), tagOff);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.apiSelect).toHaveValue('memberSandbox');
        await settings.enableCheckbox.uncheck();
        await settings.save();
        await settings.goto();
        await expect(settings.enableCheckbox).not.toBeChecked();

        // Signed-out visitor (the default page carries no session), addresses
        // typed directly — both render inside the press chrome (Rule 10;
        // Rule 9's failure landing).
        const about = new AboutOrcidPage(page);
        await about.goto(tag);
        await expect(about.header).toBeVisible();
        await expect(about.header).toContainText(`Scratch context ${tag}`);
        // What the browser tab reads is register A15's, not asserted.
        await expect(about.footer).toBeVisible();
        // The page sits between the press's own header and footer.
        const [headerBox, headingBox, footerBox] = await Promise.all([
            about.header.boundingBox(),
            about.heading.boundingBox(),
            about.footer.boundingBox(),
        ]);
        expect(headerBox.y).toBeLessThan(headingBox.y);
        expect(headingBox.y).toBeLessThan(footerBox.y);

        // "ORCID Authorization": an explanation, never an error page.
        const verify = new OrcidVerifyPage(page);
        expect(await verify.goto(`/index.php/${tag}/orcid/verify`)).toBe(200);
        await expect(verify.message).toContainText(STALE_TEXT);
        await expect(verify.message).toContainText(CONTACT_LINE);

        // The page of a press that turned ORCID off, typed by the same
        // signed-out visitor: it renders, and its "How and why" section still
        // carries the member-API sentence (the section follows the API last
        // saved, Rule 10a); the first press's page, on Public Sandbox, is the
        // control read the same way and has no such sentence.
        const offAbout = new AboutOrcidPage(page);
        await offAbout.goto(tagOff);
        await expect(offAbout.header).toContainText(`Scratch context ${tagOff}`);
        await expect(offAbout.footer).toBeVisible();
        const offHowAndWhy = await offAbout.howAndWhyText();
        await about.goto(tag);
        const publicHowAndWhy = await about.howAndWhyText();
        expect(offHowAndWhy.length).toBeGreaterThan(0);
        expect(publicHowAndWhy.length).toBeGreaterThan(0);
        expect(offHowAndWhy).toContain(DEPOSIT_SENTENCE);
        expect(publicHowAndWhy).not.toContain(DEPOSIT_SENTENCE);

        // The "ORCID Authorization" page of the press that turned ORCID off
        // opens too, with the same two sentences (Rules 4, 9).
        expect(await verify.goto(`/index.php/${tagOff}/orcid/verify`)).toBe(200);
        await expect(verify.message).toContainText(STALE_TEXT);
        await expect(verify.message).toContainText(CONTACT_LINE);
    });

    test('S7: a press with ORCID off collects no iD and keeps those it holds', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tagOff = makeTag('s7f', testInfo);
        const tagOn = makeTag('s7n', testInfo);
        const reviewer = `rev${tagOff}`;
        const spare = `spa${tagOff}`;
        const verified = {orcid: TEST_ORCID, orcidIsVerified: true};
        const seedFor = (tag, extra) =>
            ompApi.createContext({
                tag,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                    ...(extra.reviewers || []),
                ],
                ...(extra.orcid ? {orcid: extra.orcid} : {}),
            });
        await seedFor(tagOff, {
            reviewers: [reviewer, spare].map((username) => ({username, roles: ['externalReviewer'], ...verified})),
        });
        await seedFor(tagOn, {orcid: {}});
        // The off press holds a monograph in the External Review, one
        // reviewer on it, and a published one, both by the contributor whose
        // iD is verified (seeded); the second reviewer is on neither.
        const {submissionId: subOff} = await ompApi.createSubmission({
            tag: tagOff,
            context: tagOff,
            submitter: `aut${tagOff}`,
            author: verified,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [{username: reviewer, status: 'accepted'}]}],
        });
        const publishedTitle = `Orcid Book ${tagOff}`;
        const {submissionId: publishedOff} = await ompApi.createSubmission({
            tag: `${tagOff}p`,
            context: tagOff,
            submitter: `aut${tagOff}`,
            title: publishedTitle,
            author: verified,
            published: true,
        });
        const {submissionId: subOn} = await ompApi.createSubmission({
            tag: tagOn, context: tagOn, submitter: `aut${tagOn}`,
        });

        // Registration page (signed out): no ORCID block on the off press;
        // the enabled press shows it (positive control).
        const register = new RegisterPage(page);
        await page.goto(RegisterPage.contextUrl(tagOff));
        await expect(register.submitButton).toBeVisible();
        await expect(page.locator('#connect-orcid-button')).toHaveCount(0);
        await page.goto(RegisterPage.contextUrl(tagOn));
        await expect(page.locator('#connect-orcid-button')).toBeVisible();

        // The site-level Register page (the site hosts more than one press
        // once a scratch press exists): no ORCID block either, while the
        // enabled press's Register page offers "Create or Connect your ORCID
        // iD" at the top of its form (Actors row 3).
        await page.goto(RegisterPage.siteUrl());
        await expect(register.heading).toBeVisible();
        await expect(register.submitButton).toBeVisible();
        await expect(page.locator('#connect-orcid-button')).toHaveCount(0);
        await page.goto(RegisterPage.contextUrl(tagOn));
        const connectButton = register.form.locator('#connect-orcid-button');
        await expect(connectButton).toBeVisible();
        await expect(connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(register.givenName).toBeVisible();
        const [buttonBox, firstFieldBox] = await Promise.all([
            connectButton.boundingBox(),
            register.givenName.boundingBox(),
        ]);
        expect(buttonBox.y).toBeLessThan(firstFieldBox.y);

        // Registering without connecting (Rule 7): the form is U02's; only
        // the completion is asserted, the connect button never pressed and
        // the form's hidden iD left empty.
        const username = `u04s7-${tagOn}`;
        await register.fillIdentity({
            givenName: 'Seven',
            email: `${username}@mail.test`,
            username,
            password: `${username}${username}`,
        });
        if (await register.privacyConsent.count()) {
            await register.privacyConsent.check();
        }
        await expect(register.form.locator('input[name="orcid"]')).toHaveValue('');
        let popupOpened = false;
        page.once('popup', () => {
            popupOpened = true;
        });
        await register.submit();
        await expect(new RegistrationCompletePage(page).heading).toBeVisible();
        expect(popupOpened).toBe(false);

        // Profile Identity tab: no ORCID field at all on the off press;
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

        // A contributor form: no ORCID iD field on the off press, the
        // contributor's own boxes there (Rule 4). "Kowalska" typed and
        // "Save" pressed: the form saves (a seeded contributor has no
        // country, and the form wants one).
        const offManagerPage = await (await asUser(`mgr${tagOff}`)).newPage();
        const offWorkflow = await openEditorial(offManagerPage, tagOff, subOff);
        await openContributors(offManagerPage);
        const offContributors = new ContributorsScreen(offManagerPage);
        const offForm = await openContributorEditor(offManagerPage, `aut${tagOff}`);
        await expect(offForm.locator('#contributor-email-control')).toBeVisible();
        await expect(offForm.getByText('ORCID iD')).toHaveCount(0);
        await offContributors.fillPersonFields(offForm, {family: 'Kowalska', country: 'Canada'});
        await offContributors.savePanel(offForm);
        await expect(offContributors.row('Kowalska')).toHaveCount(1);

        // The published book's page, opened by the visitor, still shows its
        // contributor's iD, with the solid icon (Rule 4).
        const book = new ReaderBook(page, tagOff);
        await book.expectLive(book.url(publishedOff), publishedTitle);
        const bookOrcid = page.locator('.authors .orcid');
        await expect(bookOrcid).toHaveCount(1);
        await expect(bookOrcid.getByRole('link')).toHaveAttribute('href', TEST_ORCID);
        await expect(solidOrcidIcon(bookOrcid)).toBeVisible();

        // The External Review: the reviewer's row stands in the Reviewers
        // table (its "Send Review To ORCID" on a press is register A1's, not
        // asserted). The "Add Reviewer" list still shows the second
        // reviewer's iD with the solid icon (Rules 4, 15); the window is
        // closed without adding anyone.
        await openEditorial(offManagerPage, tagOff, subOff);
        await expect(reviewerRow(offWorkflow, reviewer)).toBeVisible({timeout: 30_000});
        const addReviewerWindow = await openAddReviewer(offManagerPage, offWorkflow);
        const spareEntry = reviewerListEntry(addReviewerWindow, spare);
        await expect(orcidIdLink(spareEntry, TEST_ORCID)).toBeVisible();
        await expect(orcidIdLink(spareEntry, TEST_ORCID)).toHaveAttribute('href', TEST_ORCID);
        await expect(solidOrcidIcon(spareEntry)).toBeVisible();
        await expect(hollowOrcidIcon(spareEntry)).toHaveCount(0);
        await expect(spareEntry).not.toContainText('(unauthenticated)');
        await addReviewerWindow.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(offManagerPage.getByRole('heading', {name: 'Locate a Reviewer'})).toHaveCount(0);
        await expect(reviewerRow(offWorkflow, reviewer)).toBeVisible();
        await expect(reviewerRow(offWorkflow, spare)).toHaveCount(0);

        // Control: the enabled press's Press Manager is offered "Request
        // verification" on its contributor (Rule 8).
        const onManagerPage = await (await asUser(`mgr${tagOn}`)).newPage();
        await openEditorial(onManagerPage, tagOn, subOn);
        await openContributors(onManagerPage);
        const onForm = await openContributorEditor(onManagerPage, `aut${tagOn}`);
        await expect(orcidField(onForm).getByRole('button', {name: 'Request verification'})).toBeVisible();

        // ORCID on again: on the off press, the Press Manager ticks "Enable
        // ORCID functionality" on Settings › Users & Roles, tab "ORCID",
        // picks "Public Sandbox", types scenario 1's placeholders and saves:
        // the tab shows "Saved".
        const offSettings = new OrcidSettingsTab(offManagerPage, tagOff);
        await offSettings.goto();
        await expect(offSettings.enableCheckbox).not.toBeChecked();
        await offSettings.enableCheckbox.check();
        await offSettings.apiSelect.selectOption({label: 'Public Sandbox'});
        await offSettings.clientIdInput.fill('APP-TEST');
        await offSettings.clientSecretInput.fill('test-secret');
        await offSettings.save();
        await expect(offSettings.savedStatus).toContainText('Saved');

        // The same contributor: "Kowalska" was saved, and the iD, a link with
        // the solid icon and "Delete", outlived that "Save" (Rule 4).
        await openEditorial(offManagerPage, tagOff, subOff);
        await openContributors(offManagerPage);
        const again = await openContributorEditor(offManagerPage, 'Kowalska');
        await expect(offContributors.familyNameBox(again)).toHaveValue('Kowalska');
        const againField = orcidField(again);
        await expect(orcidIdLink(againField, TEST_ORCID)).toBeVisible();
        await expect(solidOrcidIcon(againField)).toBeVisible();
        await expect(hollowOrcidIcon(againField)).toHaveCount(0);
        await expect(againField.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        await expect(againField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
    });

    test('S10: the Author reaches the request in the wizard, and on the workflow only with the Permissions box', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            orcid: {},
        });
        const submittedTitle = `subm${tag}`;
        const grantedTitle = `gran${tag}`;
        const draftTitle = `draft${tag}`;
        const {submissionId} = await ompApi.createSubmission({
            tag, context: tag, submitter: author, title: submittedTitle, submitted: true,
        });
        // The second: the "Permissions" box of the Author's assignment ticked.
        await ompApi.createSubmission({
            tag: `${tag}g`, context: tag, submitter: author, title: grantedTitle, submitted: true,
            participants: [{username: author, role: 'author', canChangeMetadata: true}],
        });
        const draft = await ompApi.createSubmission({
            tag: `${tag}d`, context: tag, submitter: author, title: draftTitle, submitted: false,
        });

        // The submitted submission, opened from the author's dashboard: its
        // Contributors list is read-only — the contributor is listed, no Edit
        // opens it, no Add Contributor, so no ORCID iD field and no "Request
        // verification" is reached (Actors row 5).
        const authorPage = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(authorPage, tag);
        await mySub.goto();
        const row = await mySub.findRowByTag(submittedTitle);
        await mySub.viewButton(row).click();
        await mySub.expectWorkflowOpen();
        const contributors = new ContributorsScreen(authorPage);
        await contributors.openFromWorkflow();
        await contributors.expectPreviewAlone([author]);
        await expect(authorPage.getByText('ORCID iD', {exact: true})).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // Back to the dashboard by address (the workflow panel's own "Close"
        // is not this scenario's). The second submission, its "Permissions"
        // box ticked: the author's own row offers "Edit", and the ORCID iD
        // field "Request verification"; the form is closed without pressing
        // it (Actors row 5).
        await mySub.goto();
        const grantedRow = await mySub.findRowByTag(grantedTitle);
        await mySub.viewButton(grantedRow).click();
        await mySub.expectWorkflowOpen();
        await contributors.openFromWorkflow();
        const grantedForm = await contributors.openRowEdit(author);
        await expect(orcidField(grantedForm).getByRole('button', {name: 'Request verification'})).toBeVisible();
        await contributors.closePanel(grantedForm);
        await mySub.goto();

        // The draft, opened from the dashboard, reopens the wizard on
        // Details; "Continue" twice reaches Contributors, whose own
        // contributor opens for editing: the ORCID iD field offers "Request
        // verification"; confirming the dialog flips the field (Rule 8;
        // Actors row 5). The email is queued mail this suite never drains.
        const draftRow = await mySub.findRowByTag(draftTitle);
        await mySub.completeSubmissionButton(draftRow).click();
        await expectWizardOpen(authorPage);
        expect(authorPage.url()).toContain(`id=${draft.submissionId}`);
        await expectStep(authorPage, STEPS.details);
        await continueUntil(authorPage, STEPS.contributors);
        const wizardModal = await openContributorEdit(authorPage, author);
        const wizardField = orcidField(wizardModal);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        const wizardQuestion = await requestVerification(authorPage, wizardField);
        expect(wizardQuestion).toContain(REQUEST_QUESTION);
        await expect(wizardField).toContainText(REQUESTED_TEXT);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // Control: the Press Manager, in a browser of their own, edits the
        // same contributor on the submitted submission: "Request verification"
        // is offered (Rule 8).
        const managerPage = await (await asUser(manager)).newPage();
        await openEditorial(managerPage, tag, submissionId);
        await openContributors(managerPage);
        const modal = await openContributorEditor(managerPage, author);
        await expect(orcidField(modal).getByRole('button', {name: 'Request verification'})).toBeVisible();
    });
});
