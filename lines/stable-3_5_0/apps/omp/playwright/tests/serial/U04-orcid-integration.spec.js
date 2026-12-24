// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/serial/U04-orcid-integration.spec.js
 *
 * ORCID integration — the scenarios of the OMP suite of stable-3_5_0 that
 * read a mailbox: S4 (with what each emailed link answers on its return), S8
 * (the accepting decision), S11 as the absence it is on a press (it is
 * {OJS OPS}: a press deposits nothing, OMP1, so no re-authorization request
 * leaves it) and S12 (an Assistant's and a Section Editor's reach).
 * Every ORCID mailable is queued mail and the fleets run no job runner, so
 * nothing reaches Mailpit until runJobs() drains the SHARED queue, which
 * must never happen while parallel tests seed: hence the serial project
 * (patterns.md parallel lesson 7). S4 asserts "nothing yet" between two
 * drains, so it is `@solo`.
 * Spec: lines/stable-3_5_0/docs/specs/U04-orcid-integration.md
 *
 * Not covered, by register ID (the parallel suite's header and the spec's
 * Coverage section are the record of everything else left out): A5, A6, A14,
 * A24.
 *
 * Mailpit is shared across fleets and workers: every read is scoped by a
 * unique throwaway recipient (its address carries app, scenario and run),
 * and every silence rides on a positive control delivered by the same drain.
 */
const {test, expect} = require('../../support/fixtures.js');
const {
    AboutOrcidPage,
    OrcidSettingsTab,
    OrcidVerifyPage,
    ACCESS_GIVEN,
    deleteOrcid,
    hollowOrcidIcon,
    openContributors,
    openContributorEditor,
    orcidField,
    orcidIdLink,
    returnAddress,
    orcidEmailLinks,
    orcidEmailText,
    requestVerification,
    resendVerification,
    solidOrcidIcon,
    REQUEST_ON_CREATE,
    REQUEST_QUESTION,
    REQUESTED_TEXT,
    RESEND_LINK_TEXT,
    UNVERIFIED_NOTE,
    DENIAL,
} = require('../../pages/OrcidPages.js');
const {ContributorsScreen} = require('../../pages/ContributorPages.js');
const {
    DECISIONS,
    decisionButton,
    openEditorial,
    walkDecisionWizard,
} = require('../../pages/ReviewStagePages.js');
const {PublishScreen} = require('../../pages/PublishSchedulePages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** The Rule 14 subject lines: public API, member API. */
const SUBJECT_PUBLIC = 'Submission ORCID';
const SUBJECT_MEMBER = 'Requesting ORCID record access';
/** Rule 11's re-authorization request (journals and preprint servers; OMP1). */
const SUBJECT_REAUTHORIZE = 'Requesting updated ORCID record access';

/** The Member API's deposit sentence on the What-is-ORCID page (Rule 10). */
const DEPOSIT_SENTENCE = 'publication metadata will automatically be pushed to your ORCID record';

/** The "ORCID Authorization" page's answers to a "Deny" and to a stale link (Rule 9). */
const DENIED_TEXT = 'You denied access to your ORCID record.';
const STALE_TEXT = 'Your ORCID iD could not be verified. The link is no longer valid.';

/** Unique per-run tag: single alphanumeric token, carries app + scenario. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The principal contact fn-s seeds on scenario 4's presses. */
function principalContact(tag) {
    return {contactName: `ORCID Contact ${tag}`, contactEmail: `contact-${tag}@mail.test`};
}

test.describe('ORCID integration (queued email)', () => {
    test('S4: "Request verification" emails the contributor a link, and only the newest one works @solo', async ({asUser, browser, baseURL, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const tagMember = makeTag('s4m', testInfo);
        // Two presses: the public-API one and the Member Sandbox one, each
        // with a principal contact of its own (the request email's From).
        const seedFor = async (contextTag, orcid) => {
            await ompApi.createContext({
                tag: contextTag,
                context: principalContact(contextTag),
                users: [
                    {username: `mgr${contextTag}`, roles: ['manager']},
                    {username: `aut${contextTag}`, roles: ['author']},
                ],
                orcid,
            });
            const {submissionId} = await ompApi.createSubmission({
                tag: contextTag,
                context: contextTag,
                submitter: `aut${contextTag}`,
                title: `Orcid Book ${contextTag}`,
            });
            return submissionId;
        };
        const submissionId = await seedFor(tag, {}); // Public Sandbox → "Submission ORCID" (Rule 14)
        const memberSubmissionId = await seedFor(tagMember, {apiType: 'memberSandbox'});
        const author = `aut${tag}`;
        const recipient = `${author}@mail.test`; // seeded contributor address
        const memberAuthor = `aut${tagMember}`;
        const memberRecipient = `${memberAuthor}@mail.test`;
        const novaRecipient = `nova-${tag}@mail.test`;

        const managerPage = await (await asUser(`mgr${tag}`)).newPage();
        await openEditorial(managerPage, tag, submissionId);
        await openContributors(managerPage);
        let modal = await openContributorEditor(managerPage, author);

        // No iD → "Request verification"; the confirm dialog carries the
        // Rule 8 question; confirming flips the field to the requested state.
        const field = orcidField(modal);
        const dialogText = await requestVerification(managerPage, field);
        expect(dialogText).toContain(REQUEST_QUESTION);
        expect(dialogText).not.toContain(REQUEST_ON_CREATE);
        await expect(field).toContainText(REQUESTED_TEXT);
        await expect(field.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
        await expect(field.getByText(RESEND_LINK_TEXT)).toBeVisible();

        // Save; the requested state persists on reopen. (The seeded
        // auto-author carries no country and the form requires one — filling
        // it is form furniture, not the behavior under test.)
        await modal.locator('#contributor-country-control').selectOption({label: 'Canada'});
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(modal).toHaveCount(0);
        modal = await openContributorEditor(managerPage, author);
        await expect(orcidField(modal)).toContainText(REQUESTED_TEXT);
        await expect(orcidField(modal).getByText(RESEND_LINK_TEXT)).toBeVisible();

        // The saved contributor's email leaves at once (Rule 8): on the
        // fleets the drain sends it, one "Submission ORCID" in the mailbox.
        runJobs();
        const firstSummary = await pkpMail.find({to: recipient, subject: SUBJECT_PUBLIC});
        expect(await pkpMail.count({to: recipient, subject: SUBJECT_PUBLIC})).toBe(1);
        const firstEmail = await pkpMail.fullMessage(firstSummary.ID);

        // "Resend Verification Email" on the reopened contributor, the first
        // email in the mailbox (A24), asks the same question; confirming
        // sends the request again, read below as a second "Submission ORCID"
        // (Rule 8).
        const resendText = await resendVerification(managerPage, orcidField(modal));
        expect(resendText).toContain(REQUEST_QUESTION);
        expect(resendText).not.toContain(REQUEST_ON_CREATE);
        await expect(orcidField(modal)).toContainText(REQUESTED_TEXT);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // The member-API press, the form closed without "Save": "Kowalska"
        // typed in "Family Name", the request made, "Close" asks nothing; the
        // contributor opened again keeps the request, and "Family Name" is
        // what it was (Rule 8).
        const memberManagerPage = await (await asUser(`mgr${tagMember}`)).newPage();
        await openEditorial(memberManagerPage, tagMember, memberSubmissionId);
        await openContributors(memberManagerPage);
        const memberList = new ContributorsScreen(memberManagerPage);
        const memberForm = await openContributorEditor(memberManagerPage, memberAuthor);
        await expect(memberList.givenNameBox(memberForm)).toHaveValue(memberAuthor);
        const memberFamily = await memberList.familyNameBox(memberForm).inputValue();
        expect(memberFamily).not.toBe('Kowalska');
        await memberList.familyNameBox(memberForm).fill('Kowalska');
        await requestVerification(memberManagerPage, orcidField(memberForm));
        await expect(orcidField(memberForm)).toContainText(REQUESTED_TEXT);
        const memberAgain = await memberList.closeUnsavedAndReopen(memberForm, memberAuthor);
        await expect(orcidField(memberAgain)).toContainText(REQUESTED_TEXT);
        await expect(memberList.familyNameBox(memberAgain)).toHaveValue(memberFamily);
        await memberList.closePanel(memberAgain);

        // A contributor being added, back on the first press's list: the
        // dialog adds that the email waits for the save (Rule 8). The step is
        // the scenario's last; it is taken here so that the drain that finds
        // nothing for Nova is the one that delivers the two requests above.
        const contributors = new ContributorsScreen(managerPage);
        const addDialog = await contributors.openAdd();
        await contributors.fillPersonFields(addDialog, {
            given: 'Nova',
            email: novaRecipient,
            country: 'Canada',
        });
        const addField = orcidField(addDialog);
        const addDialogText = await requestVerification(managerPage, addField, {saved: false});
        expect(addDialogText).toContain(REQUEST_QUESTION);
        expect(addDialogText).toContain(REQUEST_ON_CREATE);
        await expect(addField).toContainText(REQUESTED_TEXT);

        // One drain delivers the resend and the member press's request;
        // Nova's is still only remembered. The newest of the two "Submission
        // ORCID" emails is the resend (Rule 8).
        runJobs();
        await expect
            .poll(() => pkpMail.count({to: recipient, subject: SUBJECT_PUBLIC}), {timeout: 20_000})
            .toBe(2);
        const summary = await pkpMail.find({to: recipient, subject: SUBJECT_PUBLIC});
        expect(summary.ID).not.toBe(firstSummary.ID);
        expect(summary.From.Address).toBe(`contact-${tag}@mail.test`);
        expect(summary.From.Name).toBe(`ORCID Contact ${tag}`);
        const full = await pkpMail.fullMessage(summary.ID);
        const links = orcidEmailLinks(full.HTML);
        expect(links.authorization).toContain('sandbox.orcid.org'); // leads to ORCID's (sandbox) site
        expect(links.about).toContain(`/${tag}/orcid/about`);
        // Recorded, never followed: OAuth cannot complete from this install.
        // The wording (Rule 14a): greeted by name, the title in quotes, the
        // press's default email signature at the close.
        const pressName = `Scratch context ${tag}`;
        const text = orcidEmailText(full.HTML);
        expect(text).toMatch(new RegExp(`^Dear ${author},`));
        expect(text).toContain(
            `You have been listed as an author on a manuscript submission "Orcid Book ${tag}" to ${pressName}.`
        );
        expect(text).toMatch(new RegExp(`This is an automated message from ${pressName}\\.$`));

        // The member-API press's contributor: "Requesting ORCID record
        // access", the same two links, From that press's contact (Rule 14).
        const memberSummary = await pkpMail.find({to: memberRecipient, subject: SUBJECT_MEMBER});
        expect(memberSummary.From.Address).toBe(`contact-${tagMember}@mail.test`);
        expect(memberSummary.From.Name).toBe(`ORCID Contact ${tagMember}`);
        const memberFull = await pkpMail.fullMessage(memberSummary.ID);
        const memberLinks = orcidEmailLinks(memberFull.HTML);
        expect(memberLinks.authorization).toContain('sandbox.orcid.org');
        expect(memberLinks.about).toContain(`/${tagMember}/orcid/about`);
        const memberPressName = `Scratch context ${tagMember}`;
        const memberText = orcidEmailText(memberFull.HTML);
        expect(memberText).toMatch(new RegExp(`^Dear ${memberAuthor},`));
        expect(memberText).toContain(
            `You have been listed as an author on the manuscript submission "Orcid Book ${tagMember}" to ${memberPressName}.`
        );
        expect(memberText).toMatch(new RegExp(`This is an automated message from ${memberPressName}\\.$`));
        expect(await pkpMail.count({to: recipient, subject: SUBJECT_MEMBER})).toBe(0);
        expect(await pkpMail.count({to: memberRecipient, subject: SUBJECT_PUBLIC})).toBe(0);

        // Nova's mailbox holds nothing yet: the request waits for the save
        // (the silence is bounded by the two requests the same drain
        // delivered).
        await pkpMail.expectNone({
            to: novaRecipient,
            afterControl: {to: recipient, subject: SUBJECT_PUBLIC},
        });
        await pkpMail.expectNone({
            to: novaRecipient,
            afterControl: {to: memberRecipient, subject: SUBJECT_MEMBER},
        });

        // The What-is-ORCID link in each email: each press's page renders,
        // and the member-API press's "How and why" section differs (Rule 10).
        // Read in a page of its own: the add form stays open behind.
        const about = new AboutOrcidPage(await managerPage.context().newPage());
        await about.goto(links.about);
        const publicHowAndWhy = await about.howAndWhyText();
        await about.goto(memberLinks.about);
        const memberHowAndWhy = await about.howAndWhyText();
        expect(publicHowAndWhy.length).toBeGreaterThan(0);
        expect(memberHowAndWhy.length).toBeGreaterThan(0);
        expect(memberHowAndWhy).toContain(DEPOSIT_SENTENCE);
        expect(publicHowAndWhy).not.toContain(DEPOSIT_SENTENCE);

        // Control: save the new contributor; the next drain delivers Nova's
        // request email (Rule 8).
        await contributors.savePanel(addDialog);
        await expect(contributors.row('Nova')).toBeVisible();
        runJobs();
        const novaSummary = await pkpMail.find({to: novaRecipient, subject: SUBJECT_PUBLIC});
        expect(novaSummary.From.Address).toBe(`contact-${tag}@mail.test`);
        const novaFull = await pkpMail.fullMessage(novaSummary.ID);
        expect(orcidEmailLinks(novaFull.HTML).authorization).toContain('sandbox.orcid.org');

        // What the emailed links answer on their return. ORCID's own consent
        // screen is never driven (footnote s): the address it returns the
        // browser to is the link's redirect_uri with its answer added, opened
        // signed out in a browser of the contributor's own, on this worker's
        // server.
        const openReturn = async (orcidPage, address, answer, not) => {
            expect(await orcidPage.goto(address)).toBe(200);
            await expect(orcidPage.message).toContainText(answer);
            await expect(orcidPage.message).not.toContainText(not);
        };
        const signedOut = async () => {
            const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
            return new OrcidVerifyPage(await context.newPage());
        };

        // The member-API contributor, "Deny": the denial is acknowledged, and
        // voids the link, so the same address opened again answers as a stale
        // one (Rules 2a, 6b, 9).
        const memberReturn = returnAddress(memberLinks.authorization, tagMember);
        const memberVisitor = await signedOut();
        await openReturn(memberVisitor, `${memberReturn.address}${DENIAL}`, DENIED_TEXT, STALE_TEXT);
        await openReturn(memberVisitor, `${memberReturn.address}${DENIAL}`, STALE_TEXT, DENIED_TEXT);

        // The first of the first contributor's two emails, told apart by its
        // token: only the newest email's link works (Rules 8, 9).
        const firstReturn = returnAddress(orcidEmailLinks(firstEmail.HTML).authorization, tag);
        const secondReturn = returnAddress(links.authorization, tag);
        expect(firstReturn.token).not.toBe(secondReturn.token);
        const visitor = await signedOut();
        await openReturn(visitor, `${firstReturn.address}${DENIAL}`, STALE_TEXT, DENIED_TEXT);

        // The second email with ORCID turned off on the "ORCID" tab: access
        // given at ORCID answers "no longer valid" (Rule 9).
        const settings = new OrcidSettingsTab(await managerPage.context().newPage(), tag);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.chosenApi()).toHaveText('Public Sandbox');
        const clientId = await settings.clientIdInput.inputValue();
        expect(clientId).not.toBe('');
        await settings.enableCheckbox.uncheck();
        await settings.save();
        await settings.goto();
        await expect(settings.enableCheckbox).not.toBeChecked();
        await openReturn(visitor, `${secondReturn.address}${ACCESS_GIVEN}`, STALE_TEXT, DENIED_TEXT);

        // ORCID on again: the box ticked and saved with the API and the
        // credentials saved before (Rule 1); the second email's "Deny" is
        // acknowledged, the positive control for the two refusals above
        // (Rule 9).
        await settings.enableCheckbox.check();
        await expect(settings.chosenApi()).toHaveText('Public Sandbox');
        await expect(settings.clientIdInput).toHaveValue(clientId);
        await settings.save();
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await openReturn(visitor, `${secondReturn.address}${DENIAL}`, DENIED_TEXT, STALE_TEXT);
        await memberVisitor.page.context().close();
        await visitor.page.context().close();
    });

    test('S8: accepting a submission emails contributors only while the toggle is on', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tagOn = makeTag('s8n', testInfo);
        const tagOff = makeTag('s8f', testInfo);
        const verified = `ver${tagOn}`; // the second submission's submitter, iD verified (seeded)
        const seedFor = async (tag, sendMail) => {
            await ompApi.createContext({
                tag,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                    ...(tag === tagOn ? [{username: verified, roles: ['author']}] : []),
                ],
                orcid: {sendMailToAuthorsOnPublication: sendMail},
            });
            // Into External Review via the press's skip-internal entry
            // (Rule 13's trigger is the review-stage Accept).
            const {submissionId} = await ompApi.createSubmission({
                tag,
                context: tag,
                submitter: `aut${tag}`,
                decisions: ['skipInternalReview'],
                reviewRounds: [{stage: 'external', reviewers: []}],
            });
            return submissionId;
        };
        const subOn = await seedFor(tagOn, true);
        const subOff = await seedFor(tagOff, false);
        // The toggle-on press's second submission: its submitter's
        // contributor record holds a verified iD with the live access token
        // the OAuth flow stores (the seed's `author` key, 2026-09-13).
        const {submissionId: subVerified} = await ompApi.createSubmission({
            tag: `${tagOn}v`,
            context: tagOn,
            submitter: verified,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: []}],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });

        // Record Accept on the three monographs in review (Rule 13's trigger).
        const accept = async (tag, submissionId) => {
            const managerPage = await (await asUser(`mgr${tag}`)).newPage();
            const modal = await openEditorial(managerPage, tag, submissionId);
            await decisionButton(modal, DECISIONS.accept).click();
            await expect(
                managerPage.getByRole('heading', {level: 1, name: /Accept Submission/})
            ).toBeVisible({timeout: 15_000});
            await walkDecisionWizard(managerPage);
        };
        await accept(tagOn, subOn);
        await accept(tagOn, subVerified);
        await accept(tagOff, subOff);

        // One queue drain delivers everything the three accepts enqueued.
        runJobs();

        // Toggle on: the contributor without a verified iD receives the
        // Rule 14 request email ("Submission ORCID" under the public API),
        // carrying the personal authorization link.
        const onRecipient = `aut${tagOn}@mail.test`;
        const summary = await pkpMail.find({to: onRecipient, subject: SUBJECT_PUBLIC});
        const full = await pkpMail.fullMessage(summary.ID);
        expect(orcidEmailLinks(full.HTML).authorization).toContain('sandbox.orcid.org');

        // A contributor already verified: nothing arrives for the verified
        // submitter's address (Rule 13) — the first submission's email from
        // the SAME drain is the positive control, and the decision's own
        // notify-authors mail the same-recipient one.
        const verifiedRecipient = `${verified}@mail.test`;
        await pkpMail.find({to: verifiedRecipient, contains: 'accepted'});
        await pkpMail.expectNone({
            to: verifiedRecipient,
            subject: SUBJECT_PUBLIC,
            afterControl: {to: onRecipient, subject: SUBJECT_PUBLIC},
        });

        // Toggle off (control): the same accept sends no request email — the
        // silence is bounded by the toggle-on request mail from the SAME
        // drain, and the off-press contributor still got the decision's own
        // notify-authors mail (same-recipient positive control).
        const offRecipient = `aut${tagOff}@mail.test`;
        await pkpMail.find({to: offRecipient, contains: 'accepted'});
        await pkpMail.expectNone({
            to: offRecipient,
            subject: SUBJECT_PUBLIC,
            afterControl: {to: onRecipient, subject: SUBJECT_PUBLIC},
        });
    });

    test('S11 (absence): a press publishing for a contributor and a reviewer verified under the public API asks neither to re-authorize', async ({asUser, ompApi, pkpMail, appContext}, testInfo) => {
        test.slow();
        // Scenario 11 is {OJS OPS}: a press deposits nothing (OMP1), so the
        // re-authorization request it ends on never leaves a press. The same
        // Given and steps as the spec's (footnote s), on a press; the
        // positive control is a request the same drain delivers from the
        // same press after its switch, "Requesting ORCID record access",
        // which also shows the switch to the member API took.
        const tag = makeTag('s11', testInfo);
        const manager = `mgr${tag}`;
        const first = `aut${tag}`;
        const second = `bau${tag}`;
        const reviewer = `rev${tag}`;
        await ompApi.createContext({
            tag,
            context: principalContact(tag),
            users: [
                {username: manager, roles: ['manager']},
                {username: first, roles: ['author']},
                {username: second, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer'], orcid: TEST_ORCID, orcidIsVerified: true},
            ],
            orcid: {}, // Public Sandbox
        });
        // Two monographs not yet published, each by its own contributor
        // whose iD was verified under the public API (the seed stores the
        // public scope on a Public Sandbox press); the first with the
        // completed review of a reviewer verified the same way.
        const published = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: first,
            title: `Orcid Book ${tag}`,
            decisions: ['skipInternalReview', 'accept', 'sendToProduction'],
            reviewRounds: [{stage: 'external', reviewers: [{username: reviewer, status: 'completed'}]}],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });
        const {submissionId: unpublishedId} = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: second,
            title: `Orcid Book ${tag}b`,
            decisions: ['skipExternalReview', 'sendToProduction'],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });
        const firstRecipient = `${first}@mail.test`;
        const secondRecipient = `${second}@mail.test`;
        const reviewerRecipient = `${reviewer}@mail.test`;
        const novaRecipient = `nova-${tag}@mail.test`;

        // The "ORCID" tab: "Member Sandbox" under "ORCID API", saved.
        const managerPage = await (await asUser(manager)).newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.apiSelect).toHaveValue('publicSandbox');
        await settings.apiSelect.selectOption({label: 'Member Sandbox'});
        await settings.save();
        await settings.goto();
        await expect(settings.apiSelect).toHaveValue('memberSandbox');

        // The control's request: a contributor added to the unpublished
        // monograph, its verification requested on the add form and sent
        // with the save (Rule 8), under the member API now (Rule 14).
        await openEditorial(managerPage, tag, unpublishedId);
        await openContributors(managerPage);
        const contributors = new ContributorsScreen(managerPage);
        const addDialog = await contributors.openAdd();
        await contributors.fillPersonFields(addDialog, {given: 'Nova', email: novaRecipient, country: 'Canada'});
        await requestVerification(managerPage, orcidField(addDialog), {saved: false});
        await contributors.savePanel(addDialog);
        await expect(contributors.row('Nova')).toBeVisible();

        // Publishing the first monograph on its publication's screen.
        const screen = new PublishScreen(managerPage, tag, {appContext});
        await screen.gotoEditorial(published.submissionId);
        await screen.selectPage('Title & Abstract');
        await screen.publish();

        // One drain runs whatever the publish and the request queued.
        runJobs();

        // Control: the added contributor's request arrived, the member-API
        // subject line, from the press's principal contact.
        const control = await pkpMail.find({to: novaRecipient, subject: SUBJECT_MEMBER});
        expect(control.From.Address).toBe(`contact-${tag}@mail.test`);

        // The published monograph's contributor and reviewer: no
        // re-authorization request (OMP1), nor any other ORCID request; the
        // unpublished one's contributor: none either.
        for (const silent of [firstRecipient, reviewerRecipient, secondRecipient]) {
            for (const subject of [SUBJECT_REAUTHORIZE, SUBJECT_MEMBER, SUBJECT_PUBLIC]) {
                await pkpMail.expectNone({
                    to: silent,
                    subject,
                    afterControl: {to: novaRecipient, subject: SUBJECT_MEMBER},
                });
            }
        }
    });

    test('S12: an Assistant with the Permissions box requests and deletes a contributor\'s iD; an Assistant and a Section Editor without it get "Preview" alone', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const author = `aut${tag}`; // the submitter: the contributor with the unauthenticated iD
        const first = `cea${tag}`; // the Assistant whose assignment has the "Permissions" box
        const second = `ceb${tag}`; // the Assistant whose assignment has not
        const sectionEditor = `sed${tag}`; // the press's Series Editor, without the box either
        const manager = `mgr${tag}`; // adds the second contributor, before the others sign in
        const plainFamily = `Plain${tag}`; // the contributor without an iD
        const plainRecipient = `plain-${tag}@mail.test`;
        await ompApi.createContext({
            tag,
            users: [
                {username: author, roles: ['author']},
                {username: first, roles: ['copyeditor']},
                {username: second, roles: ['copyeditor']},
                {username: sectionEditor, roles: ['sectionEditor']},
                {username: manager, roles: ['manager']},
            ],
            orcid: {}, // Public Sandbox → "Submission ORCID" (Rule 14)
        });
        // The press's Assistant is a Copyeditor, assigned on the Copyediting
        // stage (the monograph walked there by skipping external review):
        // the stage where this group reaches Publication › Contributors, as
        // the Copyeditor of note f-a5's walk did (footnote s).
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Orcid Book ${tag}`,
            decisions: ['skipExternalReview'],
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
            participants: [
                {username: first, role: 'copyeditor', canChangeMetadata: true},
                {username: second, role: 'copyeditor', canChangeMetadata: false},
                {username: sectionEditor, role: 'sectionEditor', canChangeMetadata: false},
            ],
        });
        // The contributor without an iD, added on the list's own form (the
        // seed key `contributors[]` answers 400 on this version).
        const managerPage = await (await asUser(manager)).newPage();
        await openEditorial(managerPage, tag, submissionId);
        await openContributors(managerPage);
        await new ContributorsScreen(managerPage).addContributor({
            given: 'Nora', family: plainFamily, email: plainRecipient,
        });

        // The first Assistant, the contributor without an iD: "Request
        // verification", its question, "Yes" (Actors row 5). The field's
        // own text after the press is not read (A5): the mailbox is.
        const firstPage = await (await asUser(first)).newPage();
        await openEditorial(firstPage, tag, submissionId);
        const firstList = new ContributorsScreen(firstPage);
        await firstList.openFromWorkflow();
        await expect(firstList.row(plainFamily).getByRole('button', {name: 'Edit', exact: true})).toBeVisible();
        await expect(firstList.row(author).getByRole('button', {name: 'Edit', exact: true})).toBeVisible();
        let modal = await openContributorEditor(firstPage, plainFamily);
        const plainField = orcidField(modal);
        await expect(plainField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        const dialogText = await requestVerification(firstPage, plainField);
        expect(dialogText).toContain(REQUEST_QUESTION);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // That contributor's mailbox: the request email under the public
        // API, with the personal authorization link (Rules 8, 14).
        runJobs();
        const summary = await pkpMail.find({to: plainRecipient, subject: SUBJECT_PUBLIC});
        const full = await pkpMail.fullMessage(summary.ID);
        expect(orcidEmailLinks(full.HTML).authorization).toContain('sandbox.orcid.org');

        // The first Assistant, the contributor with the unauthenticated iD:
        // the hollow-icon iD link, the note and "Delete" (Actors row 6).
        modal = await openContributorEditor(firstPage, author);
        const authorField = orcidField(modal);
        await expect(orcidIdLink(authorField, TEST_ORCID)).toBeVisible();
        await expect(orcidIdLink(authorField, TEST_ORCID)).toHaveText(/\(unauthenticated\)\s*$/);
        await expect(hollowOrcidIcon(authorField)).toBeVisible();
        await expect(solidOrcidIcon(authorField)).toHaveCount(0);
        await expect(authorField).toContainText(UNVERIFIED_NOTE);
        await deleteOrcid(firstPage, authorField);
        // Closed without saving; the workflow loaded afresh, so the reopened
        // form reads the saved state, not the one the browser held (A5).
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);
        await openEditorial(firstPage, tag, submissionId);
        await firstList.openFromWorkflow();
        modal = await openContributorEditor(firstPage, author);
        const reopened = orcidField(modal);
        await expect(reopened.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(orcidIdLink(reopened, TEST_ORCID)).toHaveCount(0);
        await expect(reopened).not.toContainText('(unauthenticated)');
        await expect(hollowOrcidIcon(reopened)).toHaveCount(0);

        // The Section Editor, then (Control) the second Assistant, neither
        // with the box, on the same list: both contributors listed, "Preview"
        // the only button, so no "Edit" and no ORCID iD field (Actors rows 5
        // and 6). The first Assistant's "Edit" on both, above, is the
        // positive control.
        for (const username of [sectionEditor, second]) {
            const page = await (await asUser(username)).newPage();
            await openEditorial(page, tag, submissionId);
            const list = new ContributorsScreen(page);
            await list.openFromWorkflow();
            await list.expectPreviewAlone([plainFamily, author]);
        }
    });
});
