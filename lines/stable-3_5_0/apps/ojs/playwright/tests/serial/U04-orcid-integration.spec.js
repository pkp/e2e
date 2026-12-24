// @ts-check
/**
 * @file playwright/tests/serial/U04-orcid-integration.spec.js
 *
 * ORCID integration — the four OJS canonical scenarios that assert on ORCID
 * EMAIL (spec scenarios 4, 8, 11 and 12). Every ORCID mailable is queued-job
 * mail and the fleets run with `[queues] job_runner = Off`, so nothing
 * reaches Mailpit until `php lib/pkp/tools/jobs.php run` drains the queue —
 * and that drain pops the SHARED queue, so it must never run while parallel
 * agents seed. Hence the serial project (patterns.md parallel lesson 7).
 * Spec: docs/specs/U04-orcid-integration.md
 *
 * Deliberately NOT covered (register IDs): the parallel suite's header
 * (playwright/tests/U04-orcid-integration.spec.js) lists them. An
 * emailed authorization link is read, never followed: what ORCID would answer
 * is appended to the return address the link names (note s).
 *
 * Mailpit is shared across fleets and workers: every assertion is scoped by
 * a unique throwaway recipient (the seeded contributor's address carries
 * app + scenario + run), and every silence claim (S4's contributor still
 * being added, S8's verified submitter and toggle-off journal) rides on a
 * positive control delivered by the same queue drain (S11's unpublished
 * submission included).
 */
const {test, expect} = require('../../support/fixtures.js');
const {
    AboutOrcidPage,
    OrcidSettingsTab,
    OrcidVerifyPage,
    ProfileIdentityPage,
    ORCID_DENY_ANSWER,
    ORCID_GRANT_ANSWER,
    confirmSendReview,
    openContributors,
    openContributorEditor,
    orcidField,
    contributorsPanel,
    deleteOrcid,
    orcidFieldIcon,
    orcidIconKind,
    requestVerification,
    resendVerification,
    REQUEST_QUESTION,
    REQUEST_WAITS_FOR_SAVE,
    REQUESTED_TEXT,
} = require('../../pages/OrcidPages.js');
const {PublishScreen} = require('../../pages/PublishSchedulePages.js');
const {ContributorsPanel} = require('../../pages/ContributorPages.js');
const {WorkflowPage, DecisionPage, clickRowAction, openRowMenu} = require('../../pages/ReviewStagePages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

/** Rule 14's subject lines: the public-API request and the member-API one. */
const PUBLIC_SUBJECT = 'Submission ORCID';
const MEMBER_SUBJECT = 'Requesting ORCID record access';
/** Rule 14's re-authorization mail (Rule 11). */
const REAUTH_SUBJECT = 'Requesting updated ORCID record access';

/**
 * The two links both templates carry. The labels differ in wording between
 * the templates ("Register or connect your ORCID iD" / "Register or Connect
 * your ORCID iD"; "More information about ORCID" / "More about ORCID at
 * {journal}"), so the matchers accept either.
 */
const AUTH_LINK = /Register or connect your ORCID iD/i;
const ABOUT_LINK = /More (information )?about ORCID/;

/** The contributor field's note beside an unauthenticated iD (Actors row 6). */
const UNVERIFIED_NOTE =
    'This ORCID has not been verified. Please remove this unverified ORCID and request verification from the user/author directly.';

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** Unique per-run tag: single alphanumeric token, carries app + scenario. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * A message's HTML as the reader sees it: tags dropped, the common entities
 * decoded, white space folded to single spaces.
 */
function flatText(message) {
    return (message.HTML || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .replace(/ ([.,])/g, '$1')
        .trim();
}

/** The "ORCID Authorization" page's answers (Rule 9). */
const DENIED = 'You denied access to your ORCID record.';
const NO_LONGER_VALID = 'Your ORCID iD could not be verified. The link is no longer valid.';
const CONTACT_LINE =
    'Please contact the journal manager with your name, ORCID iD, and details of your submission.';

/** The journal's principal contact as fn-s seeds it. */
function contactFor(tag) {
    return {contactName: `ORCID Contact ${tag}`, contactEmail: `contact-${tag}@mail.test`};
}

// Re-enabled 2026-08-26 (maintainer): the dead-port proxy + sandbox-only dummy
// credentials stand — no real ORCID traffic is possible from these tests
// (see header); S2's popup asserts the sandbox URL only, without driving it.
test.describe('ORCID integration (queued email)', () => {
    test('S4: "Request verification" emails the contributor an authorization link @solo', async ({asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        // Two journals: the public-API one (the "Submission ORCID" template)
        // and a Member Sandbox one (the "Requesting ORCID record access"
        // template), each with a principal contact of its own (Rule 14).
        const tag = makeTag('s4', testInfo);
        const tagMember = makeTag('s4m', testInfo);
        const seedFor = async (journal, orcid) => {
            await ojsApi.createContext({
                tag: journal,
                context: contactFor(journal),
                users: [
                    {username: `mgr${journal}`, roles: ['manager']},
                    {username: `aut${journal}`, roles: ['author']},
                ],
                orcid,
            });
            const {submissionId} = await ojsApi.createSubmission({
                tag: journal,
                context: journal,
                submitter: `aut${journal}`,
            });
            return submissionId;
        };
        const submissionId = await seedFor(tag, {});
        const memberSubmissionId = await seedFor(tagMember, {apiType: 'memberSandbox'});
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        const recipient = `${author}@mail.test`; // seeded contributor address
        const memberRecipient = `aut${tagMember}@mail.test`;
        const novaRecipient = `nova-${tag}@mail.test`; // the contributor being added
        // The seeded wording: the contributor's name is the account's given
        // name (its username), the submission's title "Submission {tag}",
        // the journal's name "Scratch context {tag}" (scenarios.md).
        const wordingFor = (journal, article) => ({
            greeting: `Dear aut${journal},`,
            listed: `${article} manuscript submission "Submission ${journal}" to Scratch context ${journal}.`,
            signature: `This is an automated message from Scratch context ${journal}.`,
        });

        const managerContext = await asUser(manager);
        const managerPage = await managerContext.newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        await openContributors(managerPage);
        let modal = await openContributorEditor(managerPage, author);

        // No iD → "Request verification"; the confirm dialog carries the
        // Rule 8 question; confirming flips the field to the requested state
        // on the open form, with the "Resend Verification Email" link beside
        // it.
        let field = orcidField(modal);
        await requestVerification(managerPage, field);
        await expect(field).toContainText(REQUESTED_TEXT);
        await expect(field.getByText('Resend Verification Email')).toBeVisible();
        await expect(field.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // Save; the requested state persists on reopen. (The seeded
        // auto-author carries no country and the form requires one — filling
        // it is form furniture, not the behavior under test.)
        await modal.locator('#contributor-country-control').selectOption({label: 'Canada'});
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(modal).toHaveCount(0);
        modal = await openContributorEditor(managerPage, author);
        field = orcidField(modal);
        await expect(field).toContainText(REQUESTED_TEXT);
        await expect(field.getByText('Resend Verification Email')).toBeVisible();

        // A saved contributor's email leaves at once: one drain delivers it.
        runJobs();

        // The contributor's mailbox: "Submission ORCID" on the public-API
        // journal, from the journal's principal contact, with the personal
        // authorization link (leading to ORCID's site) and the What-is-ORCID
        // link (Rule 14); it greets the contributor by name, names the
        // submission by its title in quotes and closes with the journal's
        // default email signature (Rule 14a).
        const summary = await pkpMail.find({to: recipient, subject: PUBLIC_SUBJECT});
        expect(summary.From.Address).toBe(`contact-${tag}@mail.test`);
        expect(summary.From.Name).toBe(`ORCID Contact ${tag}`);
        const full = await pkpMail.fullMessage(summary.ID);
        const authLink = pkpMail.extractLink(full.HTML, AUTH_LINK);
        expect(authLink).toContain('sandbox.orcid.org'); // leads to ORCID's (sandbox) site
        const aboutLink = pkpMail.extractLink(full.HTML, ABOUT_LINK);
        expect(aboutLink).toContain(`/${tag}/orcid/about`);
        // Recorded, never followed: OAuth cannot complete from this install.
        const publicWording = wordingFor(tag, 'You have been listed as an author on a');
        const publicText = flatText(full);
        expect(publicText.startsWith(publicWording.greeting)).toBe(true);
        expect(publicText).toContain(publicWording.listed);
        expect(publicText).toContain(publicWording.signature);
        expect(await pkpMail.count({to: recipient, subject: PUBLIC_SUBJECT})).toBe(1);

        // "Resend Verification Email" on the reopened contributor asks the
        // same question (no "will be sent once…" line: the contributor is
        // saved); confirming sends a second "Submission ORCID" (Rule 8).
        const resendText = await resendVerification(managerPage, field);
        expect(resendText).toContain(REQUEST_QUESTION);
        expect(resendText).not.toContain(REQUEST_WAITS_FOR_SAVE);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);
        runJobs();
        await expect
            .poll(() => pkpMail.count({to: recipient, subject: PUBLIC_SUBJECT}), {timeout: 20_000})
            .toBe(2);

        // A contributor being added: Given Name Nova, a throwaway address,
        // Country Canada. "Request verification" on the new form adds "The
        // email will be sent once the author has been created." to the
        // dialog; confirming is remembered and nothing is posted until the
        // save. The form is opened here and stays open and unsaved in this
        // browser tab through the steps below, so the drain that delivers
        // the member journal's request also bounds this address's silence.
        const panel = new ContributorsPanel(managerPage);
        const addDialog = await panel.openAdd();
        await panel.fillPerson(addDialog, {given: 'Nova', email: novaRecipient, country: 'Canada'});
        const novaField = orcidField(addDialog);
        await requestVerification(managerPage, novaField, {saved: false});
        await expect(novaField).toContainText(REQUESTED_TEXT);

        // The member-API journal: the same request on the second journal's
        // contributor, as its own Journal Manager.
        const memberPage = await (await asUser(`mgr${tagMember}`)).newPage();
        const memberWorkflow = new WorkflowPage(memberPage, tagMember);
        await memberWorkflow.gotoEditorial(memberSubmissionId);
        await openContributors(memberPage);
        // Kowalska typed in "Family Name" before the request, and the form
        // closed without "Save": no question is asked. The contributor opened
        // again from the list still reads "ORCID Verification has been
        // requested!", and "Family Name" is what it was (Rule 8).
        const memberPanel = new ContributorsPanel(memberPage);
        await expect(memberPanel.row(`aut${tagMember}`)).toHaveCount(1);
        const memberDialogs = await memberPage.getByRole('dialog').count();
        let memberModal = await openContributorEditor(memberPage, `aut${tagMember}`);
        const familyBefore = await memberPanel.familyNameInput(memberModal).inputValue();
        expect(familyBefore).not.toBe('Kowalska');
        await memberPanel.familyNameInput(memberModal).fill('Kowalska');
        await requestVerification(memberPage, orcidField(memberModal));
        await memberPanel.closePanelUnasked(memberModal, memberDialogs);
        memberModal = await openContributorEditor(memberPage, `aut${tagMember}`);
        await expect(orcidField(memberModal)).toContainText(REQUESTED_TEXT);
        await expect(memberPanel.familyNameInput(memberModal)).toHaveValue(familyBefore);

        // One drain delivers the member journal's request. Nova's form is
        // still open and unsaved, so the same drain carries nothing for the
        // new address.
        runJobs();

        // The member-API journal's contributor: "Requesting ORCID record
        // access" instead, the same two links, from that journal's contact,
        // the same greeting, the title in quotes and the same signature
        // (Rules 14, 14a).
        const memberSummary = await pkpMail.find({to: memberRecipient, subject: MEMBER_SUBJECT});
        expect(memberSummary.From.Address).toBe(`contact-${tagMember}@mail.test`);
        expect(memberSummary.From.Name).toBe(`ORCID Contact ${tagMember}`);
        const memberFull = await pkpMail.fullMessage(memberSummary.ID);
        const memberAuthLink = pkpMail.extractLink(memberFull.HTML, AUTH_LINK);
        expect(memberAuthLink).toContain('sandbox.orcid.org');
        const memberAboutLink = pkpMail.extractLink(memberFull.HTML, ABOUT_LINK);
        expect(memberAboutLink).toContain(`/${tagMember}/orcid/about`);
        const memberWording = wordingFor(tagMember, 'You have been listed as an author on the');
        const memberText = flatText(memberFull);
        expect(memberText.startsWith(memberWording.greeting)).toBe(true);
        expect(memberText).toContain(memberWording.listed);
        expect(memberText).toContain(memberWording.signature);
        expect(await pkpMail.count({to: memberRecipient, subject: PUBLIC_SUBJECT})).toBe(0);
        expect(await pkpMail.count({to: recipient, subject: MEMBER_SUBJECT})).toBe(0);

        // The member-API contributor, "Deny" at ORCID: signed out, in a
        // browser of their own, the contributor opens the address ORCID
        // returns to on "Deny" for this email's link (its redirect_uri with
        // ORCID's answer added, note s). The journal's "ORCID Authorization"
        // page reads the denial; opened a second time, the same address
        // answers "no longer valid": the denial voided the link (Rules 6b, 9).
        const visitorContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        const verify = new OrcidVerifyPage(await visitorContext.newPage());
        await verify.gotoReturn(memberAuthLink, ORCID_DENY_ANSWER);
        await expect(verify.body.getByText(DENIED, {exact: true})).toBeVisible();
        await expect(verify.body.getByText(CONTACT_LINE)).toBeVisible();
        await expect(verify.body.getByText(NO_LONGER_VALID)).toHaveCount(0);
        await verify.gotoReturn(memberAuthLink, ORCID_DENY_ANSWER);
        await expect(verify.body.getByText(NO_LONGER_VALID)).toBeVisible();
        await expect(verify.body.getByText(CONTACT_LINE)).toBeVisible();
        await expect(verify.body.getByText(DENIED, {exact: true})).toHaveCount(0);

        // The first of two emails: the first journal's contributor, sent a
        // second email by "Resend Verification Email", opens the "Deny"
        // address of the first email's link, signed out: "no longer valid",
        // only the newest email's link works (Rules 8, 9).
        const newest = (await pkpMail.inboxFor(recipient)).filter(
            (message) => message.Subject === PUBLIC_SUBJECT && message.ID !== summary.ID
        );
        expect(newest).toHaveLength(1);
        const secondFull = await pkpMail.fullMessage(newest[0].ID);
        const secondAuthLink = pkpMail.extractLink(secondFull.HTML, AUTH_LINK);
        const tokenOf = (link) =>
            new URL(new URL(link).searchParams.get('redirect_uri')).searchParams.get('token');
        expect(tokenOf(secondAuthLink)).toBeTruthy();
        expect(tokenOf(secondAuthLink)).not.toBe(tokenOf(authLink));
        const expectNoLongerValid = async () => {
            await expect(verify.body.getByText(NO_LONGER_VALID)).toBeVisible();
            await expect(verify.body.getByText(CONTACT_LINE)).toBeVisible();
            await expect(verify.body.getByText(DENIED, {exact: true})).toHaveCount(0);
        };
        await verify.gotoReturn(authLink, ORCID_DENY_ANSWER);
        await expectNoLongerValid();

        // The second email, with ORCID turned off by the first journal's
        // Journal Manager: the address ORCID returns to when access is given
        // answers "no longer valid" (Rule 9).
        const settings = new OrcidSettingsTab(await managerContext.newPage(), tag);
        await settings.switchAndSave(false);
        await verify.gotoReturn(secondAuthLink, ORCID_GRANT_ANSWER);
        await expectNoLongerValid();

        // ORCID on again, the API and the credentials those saved before
        // (Rule 1): the second email's "Deny" address reads the denial, the
        // positive control for the two refusals above.
        await settings.switchAndSave(true);
        await expect(settings.apiSelect.locator('option:checked')).toHaveText('Public Sandbox');
        await verify.gotoReturn(secondAuthLink, ORCID_DENY_ANSWER);
        await expect(verify.body.getByText(DENIED, {exact: true})).toBeVisible();
        await expect(verify.body.getByText(NO_LONGER_VALID)).toHaveCount(0);
        await visitorContext.close();

        // The new address's mailbox holds nothing: the silence is bounded by
        // the request email the same drain delivered.
        await pkpMail.expectNone({
            to: novaRecipient,
            afterControl: {to: memberRecipient, subject: MEMBER_SUBJECT},
        });
        expect(await pkpMail.count({to: novaRecipient})).toBe(0);

        // The What-is-ORCID link in each email: each journal's page renders,
        // and only the member-API journal's "How and why" section carries
        // the deposit sentence (Rule 10).
        const aboutPage = new AboutOrcidPage(await managerContext.newPage(), tag);
        await aboutPage.gotoLink(aboutLink);
        await expect(aboutPage.page.getByText(`Scratch context ${tag}`).first()).toBeVisible();
        const publicHowAndWhy = await aboutPage.howAndWhyText();
        const memberAboutPage = new AboutOrcidPage(aboutPage.page, tagMember);
        await memberAboutPage.gotoLink(memberAboutLink);
        await expect(aboutPage.page.getByText(`Scratch context ${tagMember}`).first()).toBeVisible();
        const memberHowAndWhy = await memberAboutPage.howAndWhyText();
        expect(memberHowAndWhy).not.toBe(publicHowAndWhy);
        expect(memberHowAndWhy).toContain('publication metadata will automatically be pushed to your ORCID record');
        expect(publicHowAndWhy).not.toContain('publication metadata will automatically be pushed');

        // Control: save the new contributor; the request that waited for the
        // save leaves now, and after a drain the address's mailbox holds it.
        await panel.savePanel(addDialog);
        await expect(panel.row('Nova')).toBeVisible({timeout: 30_000});
        runJobs();
        const novaSummary = await pkpMail.find({to: novaRecipient, subject: PUBLIC_SUBJECT});
        expect(await pkpMail.count({to: novaRecipient})).toBe(1);
        expect(novaSummary.From.Address).toBe(`contact-${tag}@mail.test`);
        const novaFull = await pkpMail.fullMessage(novaSummary.ID);
        expect(pkpMail.extractLink(novaFull.HTML, AUTH_LINK)).toContain(
            'sandbox.orcid.org'
        );
    });

    test('S8: accepting a submission emails contributors only while the toggle is on', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tagOn = makeTag('s8n', testInfo);
        const tagOff = makeTag('s8f', testInfo);
        const verified = `ver${tagOn}`; // the second submission's submitter, iD verified (seeded)
        const seedFor = async (tag, sendMail) => {
            await ojsApi.createContext({
                tag,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                    ...(tag === tagOn ? [{username: verified, roles: ['author']}] : []),
                ],
                orcid: {sendMailToAuthorsOnPublication: sendMail},
            });
            const {submissionId} = await ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: `aut${tag}`,
                decisions: ['sendExternalReview'],
            });
            return submissionId;
        };
        const subOn = await seedFor(tagOn, true);
        const subOff = await seedFor(tagOff, false);
        // The toggle-on journal's second submission: its submitter's
        // contributor record holds a verified iD with the live access token
        // the OAuth flow stores (the seed's `author` key, 2026-09-13).
        const {submissionId: subVerified} = await ojsApi.createSubmission({
            tag: `${tagOn}v`,
            context: tagOn,
            submitter: verified,
            decisions: ['sendExternalReview'],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });

        // Record Accept on the three submissions in review (Rule 13's trigger).
        const accept = async (tag, submissionId) => {
            const managerPage = await (await asUser(`mgr${tag}`)).newPage();
            const workflow = new WorkflowPage(managerPage, tag);
            await workflow.gotoEditorial(submissionId);
            await workflow.decisionButton('Accept Submission').click();
            const decision = new DecisionPage(managerPage);
            await decision.expectOpen('Accept Submission');
            await decision.completeAll();
        };
        await accept(tagOn, subOn);
        await accept(tagOn, subVerified);
        await accept(tagOff, subOff);

        // One queue drain delivers everything the three accepts enqueued.
        runJobs();

        // Toggle on: the contributor without a verified iD receives
        // the Rule 14 request email ("Submission ORCID" under the public API),
        // carrying the personal authorization link.
        const onRecipient = `aut${tagOn}@mail.test`;
        const summary = await pkpMail.find({to: onRecipient, subject: PUBLIC_SUBJECT});
        const full = await pkpMail.fullMessage(summary.ID);
        expect(pkpMail.extractLink(full.HTML, AUTH_LINK)).toContain(
            'sandbox.orcid.org'
        );

        // A contributor already verified: nothing arrives for the verified
        // submitter's address (Rule 13) — the first submission's email from
        // the SAME drain is the positive control, and the decision's own
        // notify-authors mail the same-recipient one.
        const verifiedRecipient = `${verified}@mail.test`;
        await pkpMail.find({to: verifiedRecipient, contains: 'accepted'});
        await pkpMail.expectNone({
            to: verifiedRecipient,
            subject: PUBLIC_SUBJECT,
            afterControl: {to: onRecipient, subject: PUBLIC_SUBJECT},
        });

        // Toggle off (control): the same accept sends no request email — the
        // silence is bounded by the toggle-on request mail from the SAME
        // drain, and the off-journal contributor still got the decision's own
        // notify-authors mail (same-recipient positive control).
        const offRecipient = `aut${tagOff}@mail.test`;
        await pkpMail.find({to: offRecipient, contains: 'accepted'});
        await pkpMail.expectNone({
            to: offRecipient,
            subject: PUBLIC_SUBJECT,
            afterControl: {to: onRecipient, subject: PUBLIC_SUBJECT},
        });
    });
    test('S11: a contributor or a reviewer verified under the public API is asked to re-authorize', async ({asUser, browser, baseURL, appContext, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        // A Public Sandbox journal with a principal contact of its own, one
        // issue to publish into and what a review deposit needs (City, the
        // journal's country, its "Online ISSN"); two submissions in
        // Production, each by its own submitter whose contributor iD was
        // verified under the public API (the seed stores the public scope,
        // scenarios.md), and a third in review, whose reviewer holds an iD
        // verified the same way and has submitted their review.
        const tag = makeTag('s11', testInfo);
        const manager = `mgr${tag}`;
        const first = `aua${tag}`;
        const second = `aub${tag}`;
        const third = `auc${tag}`;
        const reviewer = `rvr${tag}`;
        await ojsApi.createContext({
            tag,
            context: {...contactFor(tag), country: 'CA'},
            onlineIssn: '2049-3630',
            users: [
                {username: manager, roles: ['manager']},
                {username: first, roles: ['author']},
                {username: second, roles: ['author']},
                {username: third, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer'], orcid: TEST_ORCID, orcidIsVerified: true},
            ],
            issues: [{volume: 1, number: 1, year: 2026, published: true}],
            orcid: {city: 'Vancouver'},
        });
        const seedFor = async (submitter) => {
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${submitter}s`,
                context: tag,
                submitter,
                decisions: ['skipExternalReview', 'sendToProduction'],
                author: {orcid: TEST_ORCID, orcidIsVerified: true},
            });
            return submissionId;
        };
        const firstSubmission = await seedFor(first);
        await seedFor(second);
        const {submissionId: inReview} = await ojsApi.createSubmission({
            tag: `${third}s`,
            context: tag,
            submitter: third,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: reviewer, status: 'completed'}]}],
        });
        const firstRecipient = `${first}@mail.test`;
        const secondRecipient = `${second}@mail.test`;

        // The "ORCID" tab: "Member Sandbox" under "ORCID API", saved: the
        // journal now deposits published articles (Rule 11).
        const managerPage = await (await asUser(manager)).newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await settings.apiSelect.selectOption({label: 'Member Sandbox'});
        await settings.save();
        await settings.goto();
        await expect(settings.apiSelect.locator('option:checked')).toHaveText('Member Sandbox');

        // Publishing: the first submission, into the journal's issue (the
        // publish steps are U49's).
        const publication = new PublishScreen(managerPage, tag, {appContext});
        await publication.gotoEditorial(firstSubmission);
        await publication.selectPage('Title & Abstract');
        await publication.pressPublishAndPickIssue('Vol. 1 No. 1 (2026)');
        await publication.confirmPublishing('Publish');
        await publication.expectPublicationStatus('Published');

        // The drain runs the deposit, which pauses on the public-scope iD
        // and queues the re-authorization mail, and then the mail.
        runJobs();

        // The first contributor's mailbox: "Requesting updated ORCID record
        // access", with the personal authorization link (to ORCID's site)
        // and the What-is-ORCID link, from the journal's principal contact
        // (Rules 11, 14). The links are read, never followed (A14).
        const readReauthorization = async (to) => {
            const summary = await pkpMail.find({to, subject: REAUTH_SUBJECT});
            expect(summary.Subject).toBe(REAUTH_SUBJECT);
            expect(summary.From.Address).toBe(`contact-${tag}@mail.test`);
            expect(summary.From.Name).toBe(`ORCID Contact ${tag}`);
            const full = await pkpMail.fullMessage(summary.ID);
            const link = pkpMail.extractLink(full.HTML, AUTH_LINK);
            expect(link).toContain('sandbox.orcid.org');
            expect(pkpMail.extractLink(full.HTML, ABOUT_LINK)).toContain(`/${tag}/orcid/about`);
            return link;
        };
        await readReauthorization(firstRecipient);

        // The third submission, the review sent to ORCID {OJS}: "Send Review
        // To ORCID" on the reviewer's row, its question answered "OK"
        // (Rule 12). The reviewer had no request email until then.
        const reviewerRecipient = `${reviewer}@mail.test`;
        expect(await pkpMail.count({to: reviewerRecipient, subject: REAUTH_SUBJECT})).toBe(0);
        const review = new WorkflowPage(managerPage, tag);
        const reviewerRow = review.panelRow('Reviewers', reviewer);
        await review.gotoEditorial(inReview);
        await review.expectPageTitle('Review (Round 1)');
        await expect(reviewerRow).toContainText('Review Submitted');
        await clickRowAction(managerPage, reviewerRow, 'Send Review To ORCID');
        await confirmSendReview(managerPage);
        runJobs();

        // The reviewer's mailbox {OJS}: the same request with the same two
        // links (Rules 14, 14b).
        const reviewerLink = await readReauthorization(reviewerRecipient);

        // The reviewer, "Deny" at ORCID {OJS}: signed out, in a browser of
        // their own, the return address of this email's link with ORCID's
        // answer for "Deny" (note s): the "ORCID Authorization" page
        // includes the denial (Rule 14b).
        const visitorContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        const verify = new OrcidVerifyPage(await visitorContext.newPage());
        await verify.gotoReturn(reviewerLink, ORCID_DENY_ANSWER, {op: 'updateScope'});
        await expect(verify.body).toContainText(DENIED);
        await visitorContext.close();

        // Signed in, their Identity tab shows the iD as a link with the solid
        // icon and "Delete": the iD is kept, still verified (Rules 5, 14b).
        const profile = new ProfileIdentityPage(await (await asUser(reviewer)).newPage(), tag);
        await profile.goto();
        await expect(profile.orcidLink).toBeVisible();
        await expect(profile.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(profile.orcidLink).not.toContainText('(unauthenticated)');
        expect(await orcidIconKind(profile.orcidLink.locator('svg'))).toBe('solid');
        await expect(profile.deleteButton).toBeVisible();
        await expect(profile.connectButton).toHaveCount(0);

        // The reviewer's row after "Deny" {OJS}: the review reloaded, the row
        // menu still offers "Send Review To ORCID" (Rule 14b).
        await review.gotoEditorial(inReview);
        await expect(reviewerRow).toContainText('Review Submitted');
        const rowMenu = await openRowMenu(managerPage, reviewerRow);
        await expect(rowMenu.getByRole('menuitem', {name: 'Send Review To ORCID', exact: true})).toBeVisible();

        // Control: the second submission, not published, has sent nothing:
        // its contributor's mailbox holds none of the three request emails,
        // bounded by the first contributor's email from the same drain.
        for (const subject of [REAUTH_SUBJECT, MEMBER_SUBJECT, PUBLIC_SUBJECT]) {
            await pkpMail.expectNone({
                to: secondRecipient,
                subject,
                afterControl: {to: firstRecipient, subject: REAUTH_SUBJECT},
            });
        }
    });

    test('S12: what an Assistant or a Section Editor may do with a contributor\'s iD', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        // A Public Sandbox journal; the submission's two contributors are the
        // submitter, whose contributor record holds an unauthenticated iD
        // (seeded), and one with no iD and a throwaway address, whom the
        // Journal Manager adds on the Contributors list (no seed key adds a
        // contributor on this version, note s). Two Assistants (OJS
        // Copyeditors) and a Section Editor are seeded on it through
        // `participants[]`, the first Assistant with the "Permissions" box
        // (`canChangeMetadata: true`), the other two without. The submission
        // sits in Copyediting, the stage the Copyeditor group is assigned to.
        const tag = makeTag('s12', testInfo);
        const author = `aut${tag}`;
        const first = `cea${tag}`;
        const second = `ceb${tag}`;
        const sectionEditor = `sed${tag}`;
        const manager = `mgr${tag}`;
        const noIdGiven = 'Noor';
        const noIdName = `${noIdGiven} Noid${tag}`;
        const noIdRecipient = `noid-${tag}@mail.test`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: first, roles: ['copyeditor']},
                {username: second, roles: ['copyeditor']},
                {username: sectionEditor, roles: ['sectionEditor']},
            ],
            orcid: {},
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            decisions: ['sendExternalReview', 'accept'],
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
            participants: [
                {username: first, role: 'copyeditor', canChangeMetadata: true},
                {username: second, role: 'copyeditor', canChangeMetadata: false},
                {username: sectionEditor, role: 'sectionEditor', canChangeMetadata: false},
            ],
        });
        const managerPage = await (await asUser(manager)).newPage();
        await new WorkflowPage(managerPage, tag).gotoEditorial(submissionId);
        await openContributors(managerPage);
        const managerPanel = new ContributorsPanel(managerPage);
        const addDialog = await managerPanel.openAdd();
        await managerPanel.fillPerson(addDialog, {
            given: noIdGiven, family: `Noid${tag}`, email: noIdRecipient, country: 'Canada',
        });
        await managerPanel.savePanel(addDialog);
        await expect(managerPanel.row(noIdName)).toHaveCount(1);

        // The Assistants and the Section Editor, each in a browser of their
        // own, signed in.
        const firstPage = await (await asUser(first)).newPage();
        const secondPage = await (await asUser(second)).newPage();
        const sectionEditorPage = await (await asUser(sectionEditor)).newPage();
        const firstWorkflow = new WorkflowPage(firstPage, tag);

        // The first Assistant, the contributor without an iD: the list
        // offers "Edit" on both contributors (the positive control of the
        // Control below); the field shows "Request verification" (Actors
        // row 5). Pressing it asks the Rule 8 question; "Yes" posts the
        // request. The field's own text is not read after the press (A5).
        await firstWorkflow.gotoEditorial(submissionId);
        await openContributors(firstPage);
        const firstItems = contributorsPanel(firstPage).locator('li.listPanel__item');
        for (const name of [author, noIdName]) {
            await expect(
                firstItems.filter({hasText: name}).getByRole('button', {name: 'Edit', exact: true})
            ).toBeVisible();
        }
        let modal = await openContributorEditor(firstPage, noIdName);
        let field = orcidField(modal);
        await expect(field.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await requestVerification(firstPage, field, {readField: false});
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // That contributor's mailbox, after a drain: the request email,
        // "Submission ORCID" on this public-API journal, with the personal
        // authorization link to ORCID's (sandbox) site (Rules 8, 14).
        runJobs();
        const summary = await pkpMail.find({to: noIdRecipient, subject: PUBLIC_SUBJECT});
        expect(summary.Subject).toBe(PUBLIC_SUBJECT);
        const full = await pkpMail.fullMessage(summary.ID);
        expect(pkpMail.extractLink(full.HTML, AUTH_LINK)).toContain('sandbox.orcid.org');
        expect(await pkpMail.count({to: noIdRecipient, subject: PUBLIC_SUBJECT})).toBe(1);

        // The first Assistant, the contributor with the unauthenticated iD:
        // the field shows the hollow-icon iD link, the not-verified note and
        // "Delete" (Actors row 6). "Delete" › "Yes" posts the removal; the
        // form is closed without saving.
        modal = await openContributorEditor(firstPage, author);
        field = orcidField(modal);
        const idLink = field.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        await expect(idLink).toBeVisible();
        await expect(orcidFieldIcon(field)).toHaveCount(1);
        expect(await orcidIconKind(orcidFieldIcon(field))).toBe('hollow');
        await expect(field).toContainText(UNVERIFIED_NOTE);
        await expect(field.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        const deleted = await deleteOrcid(firstPage, field);
        expect(deleted.ok(), `deleteForAuthor answered ${deleted.status()}`).toBe(true);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // A fresh load of the workflow, so the reopened form reads the saved
        // state, not the one the browser still holds (a refused Delete still
        // shows the iD gone, A5): the field offers "Request verification",
        // the iD gone (Rule 8a).
        await firstWorkflow.gotoEditorial(submissionId);
        await openContributors(firstPage);
        modal = await openContributorEditor(firstPage, author);
        field = orcidField(modal);
        await expect(field.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(idLink).toHaveCount(0);
        await expect(field).not.toContainText('(unauthenticated)');
        await expect(field).not.toContainText(UNVERIFIED_NOTE);

        // The Section Editor, then (control) the second Assistant, both
        // without the "Permissions" box, on the same Contributors list: both
        // contributors are listed (the settled read) and "Preview" is the
        // list's only button, so neither contributor offers "Edit" and no
        // ORCID iD field is reached (Actors rows 5, 6). The first
        // Assistant's "Edit" on both rows above is the positive control.
        for (const page of [sectionEditorPage, secondPage]) {
            await new WorkflowPage(page, tag).gotoEditorial(submissionId);
            await openContributors(page, {editable: false});
            const items = contributorsPanel(page).locator('li.listPanel__item');
            await expect(items.filter({hasText: author})).toBeVisible();
            await expect(items.filter({hasText: noIdName})).toBeVisible();
            await expect(items).toHaveCount(2);
            await expect(contributorsPanel(page).getByRole('button')).toHaveText(['Preview']);
            await expect(page.getByText('ORCID iD')).toHaveCount(0);
        }
    });
});
