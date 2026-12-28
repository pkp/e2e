// @ts-check
/**
 * @file playwright/tests/U04-orcid-integration.spec.js
 *
 * ORCID integration — OMP suite, one test per canonical scenario the spec
 * runs on a press, in press vocabulary (glossary substitution: press,
 * monograph, Press Manager). Parallel-safe scenarios live here (S1–S3,
 * S5–S7, S10); the scenarios that assert on queued-job ORCID email
 * (S4, S8, S12, and S11's absence on a press) live in
 * tests/serial/U04-orcid-integration.spec.js — ORCID mail only reaches
 * Mailpit after an explicit queue-worker run, which must never happen
 * while parallel agents seed (patterns.md parallel lesson 7). The spec's
 * scenario 9 is {OJS}-only (review deposits) and does not run on the press.
 * Spec: docs/specs/U04-orcid-integration.md
 *
 * Not covered, by register ID (the spec's Coverage section is the record
 * of everything else left out): A1, A3, A4, A5, A6, A7, A8, A11, A13, A14,
 * A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25, A26, A27, A28,
 * A29, A30, A31, A32, A33, A34, A35, A36, A37, OMP2.
 *
 * Every test seeds its own scratch press via the scenario endpoints
 * (publicknowledge and the seeded roster stay untouched); ORCID enablement
 * and iD fixture states use the U4 scenario passthroughs (context `orcid`,
 * users[] `orcid`/`orcidIsVerified`, submission `author`); S6's second
 * press is then turned off on its own tab, as the spec's given says. ORCID's own
 * sign-in never completes on the fleets (dead-port proxy, dummy
 * credentials), so every scenario stops at the popup; verified and
 * unauthenticated iDs are seeded (a second contributor's through the
 * submission's `contributors[]`: S7, S10). S10's request email is queued
 * mail this parallel suite never drains, so the field alone is read there.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    AboutOrcidPage,
    OrcidSettingsTab,
    OrcidVerifyPage,
    ProfileIdentityPage,
    deleteOrcid,
    hollowOrcidIcon,
    openContributors,
    openContributorEditor,
    orcidField,
    orcidIdLink,
    requestVerification,
    solidOrcidIcon,
    REQUEST_QUESTION,
    REQUESTED_TEXT,
} = require('../pages/OrcidPages.js');
const {openEditorial} = require('../pages/ReviewStagePages.js');
const {
    closeLegacyWindow,
    openAddReviewer,
    reviewerListEntry,
    reviewerRow,
} = require('../pages/ReviewerAssignmentPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {RegisterPage, RegistrationCompletePage} = require('../pages/RegistrationPages.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {
    STEPS,
    expectWizardOpen,
    expectStep,
    continueTo,
    openContributorEdit,
} = require('../pages/SubmissionWizardPages.js');

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** Another of ORCID's example iDs, for a second person. */
const OTHER_ORCID = 'https://sandbox.orcid.org/0000-0001-5109-3700';

/** The "ORCID Authorization" page's answer to a stale or bare address (Rule 9). */
const STALE_TEXT = 'Your ORCID iD could not be verified. The link is no longer valid.';

/** The member-API sentence of the "How and why" section (Rule 10a). */
const DEPOSIT_SENTENCE = 'publication metadata will automatically be pushed to your ORCID record';

const UNVERIFIED_NOTE =
    'This ORCID has not been verified. Please remove this unverified ORCID and request verification from the user/author directly.';

/** Rule 8c's refusal under "Contributor Type", and the page notice beside it. */
const TYPE_REFUSAL =
    'This contributor has an ORCID iD. Remove the ORCID iD before changing the contributor type.';
const FORM_NOT_SAVED =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';

/** Unique per-run tag: single alphanumeric token, carries app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

// Re-enabled 2026-08-26 (maintainer): the dead-port proxy + sandbox-only dummy
// credentials stand — no real ORCID traffic is possible from these tests
// (see header); S2's popup asserts the sandbox URL only, without driving it,
// and its browser-side requests to ORCID are stubbed (support/orcid.js).
test.describe('ORCID integration', () => {
    test('S1: turning ORCID on adds the profile block; off removes it', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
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

        // The box unticked, then ticked again (Rule 1): a City saved, the
        // box unticked and saved leaves the box alone on the tab; ticked
        // again, every value is back before any "Save" ("Client Secret" a
        // filled password box); "Save" turns ORCID on again.
        await settings.goto();
        await settings.cityInput.fill('Burnaby');
        await settings.save();
        await expect(settings.shownControls).not.toHaveCount(1);
        await settings.enableCheckbox.uncheck();
        await settings.save();
        await expect(settings.enableCheckbox).not.toBeChecked();
        await expect(settings.shownControls).toHaveCount(1);
        await settings.enableCheckbox.check();
        await expect(settings.apiSelect).toBeVisible();
        await expect(settings.apiSelect.locator('option:checked')).toHaveText('Public Sandbox');
        await expect(settings.clientIdInput).toHaveValue('APP-TEST');
        await expect(settings.clientSecretInput).toHaveAttribute('type', 'password');
        await expect(settings.clientSecretInput).not.toHaveValue('');
        await expect(settings.cityInput).toHaveValue('Burnaby');
        await settings.save();
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();

        // Untick and save (control): the tab kept the saved state, and the
        // Identity tab shows no ORCID field at all (Rule 4).
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await settings.enableCheckbox.uncheck();
        await settings.save();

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

        // "Delete" with "Given Name" empty: "OK" is refused in the browser,
        // "This field is required." under "Given Name", and the iD and its
        // "Delete" stay (Rule 6c); the name typed back clears the way.
        await expect(profile.givenNameInput).toHaveValue(holder);
        await expect(profile.givenNameError).toHaveCount(0);
        await profile.givenNameInput.fill('');
        await profile.confirmDelete(await profile.pressDelete());
        await expect(profile.givenNameError).toHaveText('This field is required.');
        await expect(profile.orcidLink).toBeVisible();
        await expect(profile.deleteButton).toBeVisible();
        await expect(profile.connectButton).toHaveCount(0);
        await profile.givenNameInput.fill(holder);

        // Delete opens a window titled "Confirm" with the question, "OK" and
        // "Cancel"; "OK" removes the iD at once — no separate save (Rule 6c).
        const dialog = await profile.pressDelete();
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

    test('S5: a contributor\'s unauthenticated iD is removed via Delete', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, familyName: 'Original', roles: ['author']},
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
        const modal = await openContributorEditor(managerPage, author);

        // Unauthenticated state: the suffixed iD link, the not-verified
        // warning, and Delete (Fields table; Rule 8c).
        const field = orcidField(modal);
        const idLink = field.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        await expect(idLink).toBeVisible();
        await expect(field).toContainText('(unauthenticated)');
        await expect(hollowOrcidIcon(field)).toBeVisible();
        await expect(solidOrcidIcon(field)).toHaveCount(0);
        await expect(field).toContainText(UNVERIFIED_NOTE);

        // Another type while the iD is held: "Anonymous" chosen and "Save"
        // pressed is refused (the contributors API answers 400) with the
        // message under "Contributor Type", alone, and the page notice; the
        // form stays open on "Anonymous" (Rule 8c). The "Anonymous" form has
        // no given-name box, so the side panel is read by its own name
        // ("Edit") from here, and the ORCID iD field only once "Person" is
        // chosen again (the refusal's own words name the iD).
        const contributors = new ContributorsScreen(managerPage);
        const editDialog = contributors.editDialog();
        const typeErrors = contributors.field(editDialog, /^Contributor Type/).locator('.pkpFieldError');
        const notSaved = managerPage
            .locator('.app__notifications .pkpNotification')
            .filter({hasText: FORM_NOT_SAVED});
        const idLinkIn = (scope) =>
            scope.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        const saveRefusedAsAnonymous = async () => {
            await contributors.typeRadio(editDialog, 'Anonymous').check();
            await expect(contributors.field(editDialog, /^Given Name/)).toHaveCount(0);
            const answer = managerPage.waitForResponse(
                (response) =>
                    response.url().includes('/contributors/') && response.request().method() === 'POST'
            );
            await contributors.saveButton(editDialog).click();
            expect((await answer).status()).toBe(400);
            await expect(typeErrors).toHaveText([TYPE_REFUSAL], {useInnerText: true});
            await expect(editDialog).toBeVisible();
            await expect(contributors.typeRadio(editDialog, 'Anonymous')).toBeChecked();
        };
        await expect(notSaved).toHaveCount(0);
        await saveRefusedAsAnonymous();
        await expect(notSaved).toHaveCount(1);

        // "Person" chosen again: the iD and "Delete" are back (Rule 8c), and
        // the message under "Contributor Type" goes with the change.
        await contributors.typeRadio(editDialog, 'Person').check();
        await expect(idLinkIn(orcidField(editDialog))).toBeVisible();
        await expect(orcidField(editDialog).getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        await expect(orcidField(editDialog)).toContainText('(unauthenticated)');
        await expect(typeErrors).toHaveCount(0);

        // "Close" after the refusal: "Anonymous" and "Save" again, the same
        // refusal; "Close" shuts the form with no question (no window of the
        // page's own over the list, whose rows read by role again, and no
        // browser dialog) and no write; the contributor edited again is still
        // a Person, with the iD and "Delete" (Rule 8c).
        await saveRefusedAsAnonymous();
        const browserDialogs = [];
        const onBrowserDialog = (browserDialog) => {
            browserDialogs.push(browserDialog.message());
            browserDialog.dismiss().catch(() => {});
        };
        const writes = [];
        const onWrite = (request) => {
            if (request.url().includes('/contributors') && request.method() !== 'GET') {
                writes.push(`${request.method()} ${request.url()}`);
            }
        };
        managerPage.on('dialog', onBrowserDialog);
        managerPage.on('request', onWrite);
        await contributors.closePanel(editDialog);
        await expect(contributors.row(author)).toBeVisible();
        // The one window left is the workflow's own, holding the
        // Contributors list (aria-hidden while the form was open over it):
        // a question would be a second.
        await expect(managerPage.getByRole('dialog')).toHaveCount(1);
        await expect(
            managerPage.getByRole('dialog').getByRole('heading', {name: 'Contributors', exact: true})
        ).toBeVisible();
        const reopened = await contributors.openRowEdit(author);
        managerPage.off('dialog', onBrowserDialog);
        managerPage.off('request', onWrite);
        expect(browserDialogs, 'browser dialogs raised by "Close"').toEqual([]);
        expect(writes, 'contributor writes sent by "Close"').toEqual([]);
        await expect(contributors.typeRadio(reopened, 'Person')).toBeChecked();
        await expect(contributors.field(reopened, /^Given Name/)).toBeVisible();
        const reopenedField = orcidField(reopened);
        await expect(idLinkIn(reopenedField)).toBeVisible();
        await expect(reopenedField).toContainText('(unauthenticated)');
        await expect(reopenedField.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        await expect(typeErrors).toHaveCount(0);

        // "Delete" and its "Yes" (Rule 8a).
        await reopenedField.getByRole('button', {name: 'Delete', exact: true}).click();
        const dialog = managerPage
            .getByRole('dialog')
            .filter({hasText: 'Are you sure you want to remove this ORCID?'});
        await expect(dialog).toContainText('Delete ORCID');
        const deleted = managerPage.waitForResponse(
            (response) => response.url().includes('/orcid/deleteForAuthor/') && response.ok()
        );
        await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
        await deleted;

        const expectNoIdHeld = async (scope) => {
            await expect(scope.getByRole('button', {name: 'Request verification'})).toBeVisible();
            await expect(idLinkIn(scope)).toHaveCount(0);
            await expect(scope).not.toContainText('(unauthenticated)');
            await expect(hollowOrcidIcon(scope)).toHaveCount(0);
        };
        await expectNoIdHeld(reopenedField);

        // The form closed without "Save": the removal counted, the typed
        // "Family Name" did not (Rules 8, 8a).
        const familyName = (scope) => scope.locator('input[name^="familyName"]').first();
        await expect(familyName(reopened)).toHaveValue('Original');
        await contributors.fillPersonFields(reopened, {family: 'Changed'});
        await contributors.closePanel(reopened);
        const afterClose = await contributors.openRowEdit(author);
        await expect(familyName(afterClose)).toHaveValue('Original');

        // Control: the field offers a fresh request.
        await expectNoIdHeld(orcidField(afterClose));

        // With the iD gone, "Anonymous" chosen and "Save" pressed now saves:
        // the contributors API answers OK, the form closes with no message
        // under "Contributor Type", and the list's row reads "Anonymous"
        // (Rule 8c).
        await contributors.typeRadio(afterClose, 'Anonymous').check();
        await expect(orcidField(afterClose)).toHaveCount(0);
        await contributors.savePanel(afterClose);
        await expect(contributors.row('Anonymous')).toHaveCount(1);
        await expect(contributors.row(author)).toHaveCount(0);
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
        // The browser tab names the page before the press (pkp/pkp-lib#13656;
        // the "ORCID Authorization" page still does not: register A15).
        await expect(page).toHaveTitle(`What is ORCID? | Scratch context ${tag}`);
        await expect(about.footer).toBeVisible();
        // The page sits between the press's own header and footer.
        const [headerBox, headingBox, footerBox] = await Promise.all([
            about.header.boundingBox(),
            about.heading.boundingBox(),
            about.footer.boundingBox(),
        ]);
        expect(headerBox.y).toBeLessThan(headingBox.y);
        expect(headingBox.y).toBeLessThan(footerBox.y);

        await page.goto(`/index.php/${tag}/orcid/verify`);
        await expect(page.getByRole('heading', {name: 'ORCID Authorization'})).toBeVisible();
        await expect(page.getByText(STALE_TEXT)).toBeVisible();
        // The page's closing contact sentence is register finding A8 (it says
        // "journal manager" on a press) — deliberately not asserted.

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

        // The "ORCID Authorization" page of the same press opens too, though
        // ORCID is off there (Rule 4).
        const offVerify = new OrcidVerifyPage(page);
        expect(await offVerify.goto(`/index.php/${tagOff}/orcid/verify`)).toBe(200);
        await expect(offAbout.header).toContainText(`Scratch context ${tagOff}`);
        await expect(offVerify.message).toContainText(STALE_TEXT);
    });

    test('S7: a press with ORCID off collects no iD', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tagOff = makeTag('s7f', testInfo);
        const tagOn = makeTag('s7n', testInfo);
        const seedFor = (tag, extra) =>
            ompApi.createContext({
                tag,
                ...extra,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                    ...(extra.users || []),
                ],
            });
        // The off press's three reviewers: the one the submission is seeded
        // with, and two not assigned, one verified and one unauthenticated.
        const reviewer = (key, givenName, orcid, orcidIsVerified) => ({
            username: `${key}${tagOff}`, givenName, familyName: 'Referee',
            roles: ['externalReviewer'], orcid, orcidIsVerified,
        });
        await seedFor(tagOff, {
            users: [
                reviewer('rva', 'Rhona', TEST_ORCID, true),
                reviewer('rvb', 'Vera', TEST_ORCID, true),
                reviewer('rvc', 'Uma', OTHER_ORCID, false),
            ],
        });
        await seedFor(tagOn, {orcid: {}});
        // The off press's submission, in review: its two contributors are
        // Persons, each holding a verified iD (seeded).
        const {submissionId: subOff} = await ompApi.createSubmission({
            tag: tagOff, context: tagOff, submitter: `aut${tagOff}`,
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
            contributors: [{
                givenName: 'Sage', familyName: 'Second', email: `sage-${tagOff}@mail.test`,
                orcid: OTHER_ORCID, orcidIsVerified: true,
            }],
            decisions: ['skipInternalReview'],
            reviewRounds: [
                {stage: 'external', reviewers: [{username: `rva${tagOff}`, status: 'accepted'}]},
            ],
        });
        const publishedTitle = `Orcid Book ${tagOff}`;
        const {submissionId: publishedOff} = await ompApi.createSubmission({
            tag: `${tagOff}p`, context: tagOff, submitter: `aut${tagOff}`,
            title: publishedTitle, published: true,
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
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

        // The published book's page still shows its contributor's iD, as a
        // link (Rule 4).
        await page.goto(`/index.php/${tagOff}/catalog/book/${publishedOff}`);
        await expect(page.getByRole('heading', {level: 1, name: publishedTitle})).toBeVisible();
        const bookOrcid = orcidIdLink(page.getByRole('main'), TEST_ORCID);
        await expect(bookOrcid).toHaveCount(1);
        await expect(bookOrcid).toBeVisible();
        await expect(bookOrcid).toContainText(TEST_ORCID);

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

        // Contributor form: no ORCID iD field on the off press; the field
        // with its request control on the enabled one (Rule 8).
        const offManagerPage = await (await asUser(`mgr${tagOff}`)).newPage();
        const offWorkflow = await openEditorial(offManagerPage, tagOff, subOff);

        // "Add Reviewer" and the Reviewers table (Rules 4, 15): the assigned
        // reviewer's row shows no iD; the window's list shows it for that
        // same reviewer (the control), the verified reviewer's iD, and the
        // other's followed by "(unauthenticated)". The row's menu is left
        // unread (A1). The window is closed without choosing anyone.
        const assignedRow = reviewerRow(offWorkflow, 'Rhona Referee');
        await expect(assignedRow).toBeVisible();
        await expect(assignedRow.locator('a[href*="orcid"]')).toHaveCount(0);
        await expect(assignedRow).not.toContainText(/orcid/i);
        const addReviewer = await openAddReviewer(offManagerPage, offWorkflow);
        await expect(
            orcidIdLink(reviewerListEntry(addReviewer, 'Rhona Referee'), TEST_ORCID)
        ).toBeVisible();
        const verifiedEntry = reviewerListEntry(addReviewer, 'Vera Referee');
        await expect(orcidIdLink(verifiedEntry, TEST_ORCID)).toBeVisible();
        await expect(verifiedEntry).toContainText(TEST_ORCID);
        await expect(verifiedEntry).not.toContainText('(unauthenticated)');
        const unauthenticatedEntry = reviewerListEntry(addReviewer, 'Uma Referee');
        await expect(orcidIdLink(unauthenticatedEntry, OTHER_ORCID)).toBeVisible();
        await expect(unauthenticatedEntry).toContainText(`${OTHER_ORCID} (unauthenticated)`);
        await closeLegacyWindow(offManagerPage, addReviewer);

        // The contributor form.
        await openContributors(offManagerPage);
        const offModal = await openContributorEditor(offManagerPage, `aut${tagOff}`);
        await expect(offModal.locator('#contributor-email-control')).toBeVisible();
        await expect(offModal.getByText('ORCID iD')).toHaveCount(0);

        // Another type with ORCID off: on the same form, "Anonymous" chosen
        // and "Save" pressed saves: the contributors API answers OK, the
        // form closes with no message under "Contributor Type", and the
        // list's row reads "Anonymous" (Rule 8d). The "Anonymous" form has
        // no given-name box, so the side panel is read by its own name.
        const offContributors = new ContributorsScreen(offManagerPage);
        const offDialog = offContributors.editDialog();
        await offContributors.typeRadio(offDialog, 'Anonymous').check();
        await expect(offContributors.typeRadio(offDialog, 'Anonymous')).toBeChecked();
        await expect(offContributors.field(offDialog, /^Given Name/)).toHaveCount(0);
        await offContributors.savePanel(offDialog);
        await expect(offContributors.row('Anonymous')).toHaveCount(1);
        await expect(offContributors.row(`aut${tagOff}`)).toHaveCount(0);

        // A contributor saved with ORCID off: the second one, "Savedoff"
        // typed in "Family Name", saves.
        const secondDialog = await offContributors.openRowEdit('Sage Second');
        await expect(offContributors.field(secondDialog, /^Given Name/)).toBeVisible();
        await expect(orcidField(secondDialog)).toHaveCount(0);
        await offContributors.fillPersonFields(secondDialog, {family: 'Savedoff'});
        await offContributors.savePanel(secondDialog);
        await expect(offContributors.row('Sage Savedoff')).toHaveCount(1);

        const onManagerPage = await (await asUser(`mgr${tagOn}`)).newPage();
        await openEditorial(onManagerPage, tagOn, subOn);
        await openContributors(onManagerPage);
        const onModal = await openContributorEditor(onManagerPage, `aut${tagOn}`);
        await expect(orcidField(onModal).getByRole('button', {name: 'Request verification'})).toBeVisible();

        // ORCID on again: on the off press, the Press Manager ticks "Enable
        // ORCID functionality" on Settings → Users & Roles, tab "ORCID",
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

        // The same contributor, "Person" chosen without saving: the ORCID iD
        // field offers "Request verification", the iD gone with the type
        // change (Rule 8d); the form is closed unsaved.
        await openEditorial(offManagerPage, tagOff, subOff);
        await openContributors(offManagerPage);
        const reopened = await offContributors.openRowEdit('Anonymous');
        await expect(offContributors.typeRadio(reopened, 'Anonymous')).toBeChecked();
        await expect(offContributors.field(reopened, /^Email/)).toBeVisible();
        await expect(orcidField(reopened)).toHaveCount(0);
        await offContributors.typeRadio(reopened, 'Person').check();
        await expect(offContributors.field(reopened, /^Given Name/)).toBeVisible();
        const reopenedField = orcidField(reopened);
        await expect(reopenedField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(
            reopenedField.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())})
        ).toHaveCount(0);
        await expect(reopenedField).not.toContainText(TEST_ORCID.split('/').pop());
        await offContributors.closePanel(reopened);

        // The second contributor, ORCID on again: "Savedoff" was saved, and
        // the iD the save was made over is there, verified, with "Delete"
        // (Rule 4).
        const secondReopened = await offContributors.openRowEdit('Sage Savedoff');
        await expect(secondReopened.locator('input[name^="familyName"]').first()).toHaveValue('Savedoff');
        const secondField = orcidField(secondReopened);
        await expect(orcidIdLink(secondField, OTHER_ORCID)).toBeVisible();
        await expect(solidOrcidIcon(secondField)).toBeVisible();
        await expect(secondField).not.toContainText('(unauthenticated)');
        await expect(secondField.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        await expect(secondField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
    });

    test('S10: the Author\'s contributor list is read-only; the wizard offers the request', async ({asUser, ompApi}, testInfo) => {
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
        const draftTitle = `draft${tag}`;
        const {submissionId} = await ompApi.createSubmission({
            tag, context: tag, submitter: author, title: submittedTitle, submitted: true,
        });
        const draft = await ompApi.createSubmission({
            tag: `${tag}d`, context: tag, submitter: author, title: draftTitle, submitted: false,
        });

        // A third, submitted, with the "Permissions" box ticked on the
        // Author's own assignment; beside them a contributor with an
        // unauthenticated iD.
        const grantedTitle = `granted${tag}`;
        await ompApi.createSubmission({
            tag: `${tag}g`, context: tag, submitter: author, title: grantedTitle, submitted: true,
            participants: [{username: author, role: 'author', canChangeMetadata: true}],
            contributors: [{
                givenName: 'Uma', familyName: 'Unproven', email: `uma-${tag}@mail.test`,
                orcid: TEST_ORCID, orcidIsVerified: false,
            }],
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
        await expect(contributors.row(author)).toBeVisible();
        await expect(contributors.previewButton()).toBeVisible();
        await expect(contributors.row(author).getByRole('button', {name: 'Edit', exact: true})).toHaveCount(0);
        await expect(contributors.addContributorButton()).toHaveCount(0);
        await expect(authorPage.getByText('ORCID iD', {exact: true})).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // Back to the dashboard by address (the workflow panel's own Close is
        // U22's; a fresh load is the settled way to leave it here).
        await mySub.goto();

        // The draft, opened from the dashboard, reopens the wizard on Upload
        // Files; "Continue" twice reaches Contributors, whose own contributor
        // opens for editing: the ORCID iD field offers "Request verification";
        // confirming the dialog flips the field (Rule 8; Actors row 5). The
        // email is queued mail this parallel suite never drains.
        const draftRow = await mySub.findRowByTag(draftTitle);
        await mySub.completeSubmissionButton(draftRow).click();
        await expectWizardOpen(authorPage);
        expect(authorPage.url()).toContain(`id=${draft.submissionId}`);
        await expectStep(authorPage, STEPS.files);
        await continueTo(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.contributors);
        const wizardModal = await openContributorEdit(authorPage, author);
        const wizardField = orcidField(wizardModal);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        const wizardQuestion = await requestVerification(authorPage, wizardField);
        expect(wizardQuestion).toContain(REQUEST_QUESTION);
        await expect(wizardField).toContainText(REQUESTED_TEXT);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // The "Permissions" box ticked: the third submission's list offers
        // "Edit" on both contributors. The Author's own: "Request
        // verification" confirmed, the form closed; the other: "Delete"
        // beside the iD confirmed. Both read after a reload, where a refused
        // press would show its old state (A5; Actors rows 5–6, Rules 8, 8a).
        await mySub.goto();
        await mySub.viewButton(await mySub.findRowByTag(grantedTitle)).click();
        await mySub.expectWorkflowOpen();
        await contributors.openFromWorkflow();
        await expect(contributors.rows()).toHaveCount(2);
        for (const name of [author, 'Uma Unproven']) {
            await expect(contributors.row(name).getByRole('button', {name: 'Edit', exact: true})).toBeVisible();
        }
        const own = await contributors.openRowEdit(author);
        expect(await requestVerification(authorPage, orcidField(own))).toContain(REQUEST_QUESTION);
        await contributors.closePanel(own);
        const other = await contributors.openRowEdit('Uma Unproven');
        await expect(orcidIdLink(orcidField(other), TEST_ORCID)).toBeVisible();
        await expect(orcidField(other)).toContainText('(unauthenticated)');
        await deleteOrcid(authorPage, orcidField(other));
        await contributors.closePanel(other);
        await contributors.reload();
        const ownAgain = await contributors.openRowEdit(author);
        await expect(orcidField(ownAgain)).toContainText(REQUESTED_TEXT);
        await contributors.closePanel(ownAgain);
        const otherAgain = await contributors.openRowEdit('Uma Unproven');
        await expect(
            orcidField(otherAgain).getByRole('button', {name: 'Request verification'})
        ).toBeVisible();
        await expect(orcidIdLink(orcidField(otherAgain), TEST_ORCID)).toHaveCount(0);
        await contributors.closePanel(otherAgain);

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
