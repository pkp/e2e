// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/serial/U04-orcid-integration.spec.js
 *
 * ORCID integration — the scenarios of the OPS suite of stable-3_5_0 that
 * read a mailbox: S4 (with what each emailed link answers on its return), S11
 * (the re-authorization request) and S12 (an Assistant's and a Section
 * Editor's reach). Every ORCID mailable is queued mail and the fleets run no
 * job runner, so nothing reaches Mailpit until runJobs() drains the SHARED
 * queue, which must never happen while parallel tests seed: hence the serial
 * project (patterns.md parallel lesson 7). S4 asserts "nothing yet, until the
 * save" between two drains, so it is `@solo`; S11's silence (an unposted
 * preprint sends nothing) holds whatever another drain runs, and S12's
 * absences are the Contributors list's, not the mailbox's.
 * Spec: lines/stable-3_5_0/docs/specs/U04-orcid-integration.md
 *
 * Not covered, by register ID (the parallel suite's header and the spec's
 * Coverage section are the record of everything else left out): A5, A8, A14,
 * A21, A24, A36, A37, A38, OPS2.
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
    DENIAL,
    openEditorialWorkflow,
    openContributors,
    openContributorEditor,
    orcidField,
    orcidIdLink,
    orcidEmailLinks,
    expectOrcidIcons,
    pressDeleteOrcid,
    pressRequestVerification,
    requestVerification,
    resendVerification,
    returnAddress,
    DEPOSIT_SENTENCE,
    REQUEST_QUESTION,
    REQUEST_WAITS_FOR_SAVE,
    REQUESTED_TEXT,
    RESEND_LINK_TEXT,
    UNVERIFIED_NOTE,
} = require('../../pages/OrcidPages.js');
const {ContributorsScreen} = require('../../pages/ContributorPages.js');
const {postPreprint} = require('../../pages/PublicationPages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

/** The Rule 14 subject lines: public API, member API, re-authorization. */
const SUBJECT_PUBLIC = 'Submission ORCID';
const SUBJECT_MEMBER = 'Requesting ORCID record access';
const SUBJECT_REAUTH = 'Requesting updated ORCID record access';

/** A seedable verified iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** The "ORCID Authorization" page's two answers S4 reads (Rule 9). */
const DENIED_TEXT = 'You denied access to your ORCID record.';
const STALE_TEXT = 'Your ORCID iD could not be verified. The link is no longer valid.';
const DENIED = {answer: DENIED_TEXT, not: STALE_TEXT};
const STALE = {answer: STALE_TEXT, not: DENIED_TEXT};

/**
 * A message's plain text as a reader sees it (Rule 14a reads): white space
 * folded, and the " ( address )" Mailpit's text part writes after each
 * link's words dropped.
 */
function flatText(message) {
    return String(message.Text || '')
        .replace(/\s+/g, ' ')
        .replace(/ \( https?:\/\/[^ )]* \)/g, '');
}

/** Unique per-run tag: single alphanumeric token, carries app + scenario. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The principal contact of scenario 4's and scenario 11's servers (footnote s). */
function principalContact(tag) {
    return {contactName: `ORCID Contact ${tag}`, contactEmail: `contact-${tag}@mail.test`};
}

test.describe('ORCID integration (queued email)', () => {
    test('S4: "Request verification" emails the contributor a link, and only the newest one works @solo', async ({asUser, browser, baseURL, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const tagMember = makeTag('s4m', testInfo);
        // Two servers: the public-API one and the Member Sandbox one, each
        // with a principal contact of its own (the request email's From).
        const seedFor = async (contextTag, orcid) => {
            await opsApi.createContext({
                tag: contextTag,
                context: principalContact(contextTag),
                users: [
                    {username: `mgr${contextTag}`, roles: ['manager']},
                    {username: `aut${contextTag}`, roles: ['author']},
                ],
                orcid,
            });
            const {submissionId} = await opsApi.createSubmission({
                tag: contextTag,
                context: contextTag,
                submitter: `aut${contextTag}`,
                title: `Preprint ${contextTag}`,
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
        await openEditorialWorkflow(managerPage, tag, submissionId);
        await openContributors(managerPage);
        let modal = await openContributorEditor(managerPage, author);

        // No iD → "Request verification"; the confirm dialog carries the
        // Rule 8 question and nothing about a pending save; confirming
        // flips the field to the requested state, with the resend link
        // beside it.
        const field = orcidField(modal);
        const dialogText = await requestVerification(managerPage, field);
        expect(dialogText).toContain(REQUEST_QUESTION);
        expect(dialogText).not.toContain(REQUEST_WAITS_FOR_SAVE);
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
        // email in the mailbox (A24): the same question; confirmed, the
        // request is sent again, read below as a second "Submission ORCID"
        // (Rule 8).
        const resendText = await resendVerification(managerPage, orcidField(modal));
        expect(resendText).toContain(REQUEST_QUESTION);
        expect(resendText).not.toContain(REQUEST_WAITS_FOR_SAVE);
        const contributors = new ContributorsScreen(managerPage);
        await contributors.closePanel(modal);

        // The member-API server, the form closed without "Save": "Kowalska"
        // typed in "Family Name", the request made, "Close" asks nothing; the
        // contributor opened again keeps the request, and "Family Name" is
        // what it was (Rule 8).
        const memberManagerPage = await (await asUser(`mgr${tagMember}`)).newPage();
        await openEditorialWorkflow(memberManagerPage, tagMember, memberSubmissionId);
        await openContributors(memberManagerPage);
        const memberList = new ContributorsScreen(memberManagerPage);
        const memberForm = await openContributorEditor(memberManagerPage, memberAuthor);
        const memberFamily = await memberList.input('familyName', 'en').inputValue();
        expect(memberFamily).not.toBe('Kowalska');
        await memberList.fillPerson({family: 'Kowalska'});
        await requestVerification(memberManagerPage, orcidField(memberForm));
        const memberAgain = await memberList.closeUnsavedAndReopen(memberForm, memberAuthor);
        await expect(orcidField(memberAgain)).toContainText(REQUESTED_TEXT);
        await expect(memberList.input('familyName', 'en')).toHaveValue(memberFamily);
        await memberList.closePanel(memberAgain);

        // A contributor being added, back on the first server's list: the
        // dialog adds that the email waits for the save (Rule 8). The step is
        // the scenario's last; it is taken here so that the drain that finds
        // nothing for Nova is the one that delivers the two requests above.
        const addDialog = await contributors.openAddPanel();
        await contributors.fillPerson({given: 'Nova', email: novaRecipient, country: 'Canada'});
        const addField = orcidField(addDialog);
        const addDialogText = await requestVerification(managerPage, addField, {saved: false});
        expect(addDialogText).toContain(REQUEST_QUESTION);
        expect(addDialogText).toContain(REQUEST_WAITS_FOR_SAVE);

        // One drain delivers the resend and the member server's request;
        // Nova's is still only remembered. The newest of the two "Submission
        // ORCID" emails is the resend.
        runJobs();
        await expect
            .poll(() => pkpMail.count({to: recipient, subject: SUBJECT_PUBLIC}), {timeout: 20_000})
            .toBe(2);
        const summary = await pkpMail.find({to: recipient, subject: SUBJECT_PUBLIC});
        expect(summary.ID).not.toBe(firstSummary.ID);
        const secondEmail = await pkpMail.fullMessage(summary.ID);
        const links = orcidEmailLinks(secondEmail.HTML);

        // Each of the two emails: from the server's principal contact
        // (Rule 14), the two links, the greeting by the contributor's name
        // (the seed's, the username), the title in quotes, the default
        // signature (Rule 14a).
        for (const [mail, message] of [[firstSummary, firstEmail], [summary, secondEmail]]) {
            expect(mail.From.Address).toBe(`contact-${tag}@mail.test`);
            expect(mail.From.Name).toBe(`ORCID Contact ${tag}`);
            const mailLinks = orcidEmailLinks(message.HTML);
            expect(mailLinks.authorization).toContain('sandbox.orcid.org'); // leads to ORCID's (sandbox) site
            expect(mailLinks.about).toContain(`/${tag}/orcid/about`);
            const text = flatText(message);
            expect(text).toMatch(new RegExp(`^\\s*Dear ${author},`));
            expect(text).toContain(
                `You have been listed as an author on a manuscript submission "Preprint ${tag}" to Scratch context ${tag}.`
            );
            expect(text).toMatch(new RegExp(`This is an automated message from Scratch context ${tag}\\.\\s*$`));
        }

        // The member-API server's contributor: "Requesting ORCID record
        // access", the same two links, From that server's contact (Rule 14),
        // the same greeting and signature (Rule 14a).
        const memberSummary = await pkpMail.find({to: memberRecipient, subject: SUBJECT_MEMBER});
        expect(memberSummary.From.Address).toBe(`contact-${tagMember}@mail.test`);
        expect(memberSummary.From.Name).toBe(`ORCID Contact ${tagMember}`);
        const memberFull = await pkpMail.fullMessage(memberSummary.ID);
        const memberLinks = orcidEmailLinks(memberFull.HTML);
        expect(memberLinks.authorization).toContain('sandbox.orcid.org');
        expect(memberLinks.about).toContain(`/${tagMember}/orcid/about`);
        const memberText = flatText(memberFull);
        expect(memberText).toMatch(new RegExp(`^\\s*Dear ${memberAuthor},`));
        expect(memberText).toContain(
            `on the manuscript submission "Preprint ${tagMember}" to Scratch context ${tagMember}.`
        );
        expect(memberText).toMatch(new RegExp(`This is an automated message from Scratch context ${tagMember}\\.\\s*$`));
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

        // The What-is-ORCID link in each email: each server's page renders,
        // and only the member-API one's "How and why" section carries the
        // deposit sentence (Rule 10a). Read in a page of its own: the add
        // form stays open behind.
        const about = new AboutOrcidPage(await managerPage.context().newPage());
        await about.goto(links.about || '');
        const publicHowAndWhy = await about.howAndWhyText();
        await about.goto(memberLinks.about || '');
        const memberHowAndWhy = await about.howAndWhyText();
        expect(publicHowAndWhy).toContain('correctly identified');
        expect(publicHowAndWhy).not.toContain(DEPOSIT_SENTENCE);
        expect(memberHowAndWhy).toContain(DEPOSIT_SENTENCE);

        // Control: save the new contributor; the next drain delivers Nova's
        // request email (Rule 8).
        await contributors.saveForm(addDialog);
        await expect(contributors.row('Nova')).toBeVisible();
        runJobs();
        const novaSummary = await pkpMail.find({to: novaRecipient, subject: SUBJECT_PUBLIC});
        expect(novaSummary.From.Address).toBe(`contact-${tag}@mail.test`);
        const novaFull = await pkpMail.fullMessage(novaSummary.ID);
        expect(orcidEmailLinks(novaFull.HTML).authorization).toContain('sandbox.orcid.org');

        // What the emailed links answer on their return. ORCID's own consent
        // screen is never driven (footnote s): the address it returns the
        // browser to is the link's redirect_uri (Rule 2a) with its answer
        // added, opened signed out in a browser of the contributor's own.
        const signedOut = async () => {
            const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
            return new OrcidVerifyPage(await context.newPage());
        };

        // The member-API contributor, "Deny": the denial is acknowledged and
        // voids the link, so the same address opened again answers as a stale
        // one (Rules 6b, 9).
        const memberReturn = returnAddress(memberLinks.authorization || '', tagMember);
        const memberVisitor = await signedOut();
        await memberVisitor.expectAnswer(`${memberReturn.address}${DENIAL}`, DENIED);
        await memberVisitor.expectAnswer(`${memberReturn.address}${DENIAL}`, STALE);

        // The first of the first contributor's two emails, told apart by its
        // token: only the newest email's link works (Rules 8, 9).
        const firstReturn = returnAddress(orcidEmailLinks(firstEmail.HTML).authorization || '', tag);
        const secondReturn = returnAddress(links.authorization || '', tag);
        expect(firstReturn.token).not.toBe(secondReturn.token);
        const visitor = await signedOut();
        await visitor.expectAnswer(`${firstReturn.address}${DENIAL}`, STALE);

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
        await visitor.expectAnswer(`${secondReturn.address}${ACCESS_GIVEN}`, STALE);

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
        await visitor.expectAnswer(`${secondReturn.address}${DENIAL}`, DENIED);
        await memberVisitor.page.context().close();
        await visitor.page.context().close();
    });

    test('S11: a contributor verified under the public API is asked to re-authorize', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const manager = `mgr${tag}`;
        const first = `aut${tag}`;
        const second = `bau${tag}`;
        // A Public Sandbox server with a principal contact of its own; two
        // unposted preprints, each by its own submitter whose iD was
        // verified under that API (the seed stores the public scope).
        await opsApi.createContext({
            tag,
            context: principalContact(tag),
            // "Post" is on "Title & Abstract", which fails on a section that
            // stores no word limit (lines/stable-3_5_0/NOTES.md).
            sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
            users: [
                {username: manager, roles: ['manager']},
                {username: first, roles: ['author']},
                {username: second, roles: ['author']},
            ],
            orcid: {},
        });
        const {submissionId: firstSubmission} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: first,
            title: `Preprint ${tag}`,
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: second,
            title: `Second ${tag}`,
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });
        const firstRecipient = `${first}@mail.test`;
        const secondRecipient = `${second}@mail.test`;

        // The "ORCID" tab: "Member Sandbox" under "ORCID API", saved.
        const managerPage = await (await asUser(manager)).newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.chosenApi()).toHaveText('Public Sandbox');
        await settings.apiSelect.selectOption({label: 'Member Sandbox'});
        await settings.save();
        await settings.goto();
        await expect(settings.chosenApi()).toHaveText('Member Sandbox');

        // Publishing: the first preprint is posted on its workflow screen.
        await openEditorialWorkflow(managerPage, tag, firstSubmission);
        await postPreprint(managerPage);

        // The drain runs the deposit, which pauses on the public scope and
        // queues the re-authorization email, then the email itself.
        runJobs();
        const summary = await pkpMail.find({to: firstRecipient, subject: SUBJECT_REAUTH, timeoutMs: 30_000});
        expect(summary.From.Address).toBe(`contact-${tag}@mail.test`);
        expect(summary.From.Name).toBe(`ORCID Contact ${tag}`);
        const full = await pkpMail.fullMessage(summary.ID);
        const links = orcidEmailLinks(full.HTML);
        // The personal authorization link leads to ORCID's (sandbox) site;
        // read, never followed (A14).
        expect(links.authorization).toContain('sandbox.orcid.org');
        expect(links.about).toContain(`/${tag}/orcid/about`);

        // Control: the unposted preprint's contributor received nothing —
        // bounded by the first contributor's email from the same drain.
        await pkpMail.expectNone({
            to: secondRecipient,
            afterControl: {to: firstRecipient, subject: SUBJECT_REAUTH},
        });
    });

    test('S12: an Assistant with the "Permissions" box requests and deletes a contributor\'s iD; an Assistant and a Section Editor without it get "Preview" alone', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const author = `aut${tag}`; // the contributor with the unauthenticated iD
        const withBox = `asa${tag}`; // the Assistant whose assignment has "Permissions"
        const withoutBox = `asb${tag}`; // the Assistant whose assignment has not
        const sectionEditor = `sed${tag}`; // the Section Editor (a preprint server's Moderator), without the box either
        const manager = `mgr${tag}`; // adds the second contributor, before the others sign in
        const noIdName = `Ines Noid${tag}`;
        const noIdRecipient = `noid-${tag}@mail.test`;
        // A Public Sandbox server whose "Editorial Board Member" (its
        // Assistant-level role) takes part in the Production stage, a
        // preprint server's only workflow stage: without it the role cannot
        // open the workflow at all (seed-facts "participants[] accepts
        // editorialBoardMember"). The Assistants and the Section Editor are
        // seeded on the preprint with the "Permissions" box as named above.
        await opsApi.createContext({
            tag,
            context: principalContact(tag),
            roles: {editorialBoardMember: {stages: {production: true}}},
            users: [
                {username: author, roles: ['author']},
                {username: withBox, roles: ['editorialBoardMember']},
                {username: withoutBox, roles: ['editorialBoardMember']},
                {username: sectionEditor, roles: ['sectionEditor']},
                {username: manager, roles: ['manager']},
            ],
            orcid: {},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Preprint ${tag}`,
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
            participants: [
                {username: withBox, role: 'editorialBoardMember', canChangeMetadata: true},
                {username: withoutBox, role: 'editorialBoardMember', canChangeMetadata: false},
                {username: sectionEditor, role: 'sectionEditor', canChangeMetadata: false},
            ],
        });
        // The contributor without an iD, added on the list's own form (the
        // seed key `contributors[]` answers 400 on this version).
        const managerPage = await (await asUser(manager)).newPage();
        await openEditorialWorkflow(managerPage, tag, submissionId);
        const managerList = new ContributorsScreen(managerPage);
        await managerList.openFromWorkflow();
        await managerList.addContributor({given: 'Ines', family: `Noid${tag}`, email: noIdRecipient});

        // The first Assistant, in a browser of their own: the preprint's
        // Preprint › Contributors list offers "Edit" on both contributors.
        const firstPage = await (await asUser(withBox)).newPage();
        await openEditorialWorkflow(firstPage, tag, submissionId);
        const firstList = new ContributorsScreen(firstPage);
        await firstList.openFromWorkflow();
        await expect(firstList.rowEditButton(noIdName)).toBeVisible();
        await expect(firstList.rowEditButton(author)).toBeVisible();

        // The contributor without an iD: "Request verification" (Actors
        // row 5), the Rule 8 question, confirmed. The field's own state
        // after the press is not read (A5); the mailbox below is.
        let modal = await openContributorEditor(firstPage, noIdName);
        let field = orcidField(modal);
        await expect(field.getByRole('button', {name: 'Request verification'})).toBeVisible();
        const request = await pressRequestVerification(firstPage, field);
        expect(request.dialogText).toContain(REQUEST_QUESTION);
        expect(request.status).toBe(200);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // That contributor's mailbox: one "Submission ORCID" (the public
        // API's subject, Rule 14) with a personal authorization link to
        // ORCID's sandbox (Rule 8); read, never followed.
        runJobs();
        const summary = await pkpMail.find({to: noIdRecipient, subject: SUBJECT_PUBLIC});
        expect(summary.From.Address).toBe(`contact-${tag}@mail.test`);
        const full = await pkpMail.fullMessage(summary.ID);
        const links = orcidEmailLinks(full.HTML);
        expect(links.authorization).toContain('sandbox.orcid.org');
        expect(links.about).toContain(`/${tag}/orcid/about`);
        expect(await pkpMail.count({to: noIdRecipient, subject: SUBJECT_PUBLIC})).toBe(1);

        // The contributor with the unauthenticated iD: the hollow-icon iD
        // link, the not-verified note and "Delete" (Actors row 6).
        modal = await openContributorEditor(firstPage, author);
        field = orcidField(modal);
        await expect(orcidIdLink(field, TEST_ORCID)).toHaveText(/\(unauthenticated\)\s*$/);
        await expect(field).toContainText(UNVERIFIED_NOTE);
        await expectOrcidIcons(field, ['hollow']);
        await expect(field.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        const deleted = await pressDeleteOrcid(firstPage, field);
        expect(deleted.status).toBe(200);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // Read from the saved state, not the form the browser still holds
        // (A5: a refused delete still shows the iD gone): a fresh load of
        // the workflow, the same contributor edited again offers "Request
        // verification", the iD gone (Rule 8a).
        await openEditorialWorkflow(firstPage, tag, submissionId);
        await firstList.openFromWorkflow();
        modal = await openContributorEditor(firstPage, author);
        field = orcidField(modal);
        await expect(field.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(orcidIdLink(field, TEST_ORCID)).toHaveCount(0);
        await expect(field).not.toContainText(UNVERIFIED_NOTE);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // The Section Editor, then (Control) the second Assistant, neither
        // with the "Permissions" box, each in a browser of their own: the
        // same list names both contributors and "Preview" is its only
        // button, so no "Edit" and no ORCID iD field is reached (Actors rows
        // 5 and 6). The first Assistant's "Edit" on both, above, is the
        // positive control.
        for (const username of [sectionEditor, withoutBox]) {
            const page = await (await asUser(username)).newPage();
            await openEditorialWorkflow(page, tag, submissionId);
            const list = new ContributorsScreen(page);
            await list.openFromWorkflow();
            await list.expectPreviewAlone([noIdName, author]);
        }
    });
});
