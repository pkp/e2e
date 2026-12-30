// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U34-editorial-decision-recording.spec.js
 *
 * U34 — Editorial decision recording, the OPS suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md). One
 * test per canonical scenario the spec runs on a preprint server: the common
 * scenario 12, and the preprint server's own 9, which doubles as the absence
 * scenario for the wizard's review pages (register OPS1), every absence
 * beside a positive control read the same way (PRINCIPLES M4, M6). Scenarios
 * 1–8, 10 and 11 are the journal's and the press's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A4, A5, A6, A7, A8, A9, A10, A11, A12,
 * A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25, A26, A27, A28, OJS1.
 * Walked past, not asserted: A14 (S12: the copy's sentence on "the submitting
 * author"), OPS2 (S9: the description of the initials' row) and *Production
 * stage*'s OPS2 (S9: the stage the "Submission Reactivated" window names).
 *
 * Seeding: scenario endpoints only, a scratch preprint server with throwaway
 * accounts per test, since both read mailboxes (A8: every read is scoped by
 * recipient, and an absence bounded by a message that did arrive). S9's
 * section stores a word limit, without which "Title & Abstract" opens under
 * an "Error" window (lines/stable-3_5_0/NOTES.md). S12's contributors are
 * added on screen before its first step (footnote s1).
 */
const path = require('node:path');
const {test, expect} = require('../support/fixtures.js');
const {UsersListPage, DisableUserWindow} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {DecisionPage, ALREADY_PUBLISHED} = require('../pages/DecisionPage.js');
const {ComposerPage} = require('../pages/DecisionWizardPages.js');
const {ProductionStagePage, DISCUSSIONS_PANEL} = require('../pages/ProductionStagePages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');

/** The scratch server's section, with an abstract word limit stored (0: none). */
const SECTIONS = [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}];

/** The queued preprint's buttons, left to right (*Production stage* Rule 1). */
const QUEUED_BUTTONS = ['Post the preprint', 'Decline Submission'];

/** The declined preprint's buttons for a manager (*Production stage* Rules 9–11). */
const DECLINED_BUTTONS = ['Post the preprint', 'Revert Decline', 'Delete'];

/** The one-page wizard's page and footer (Rules 1, 2, 10). */
const ONE_PAGE = 'Notify Authors';
const ONE_PAGE_FOOTER = ['Skip this email', 'Cancel', 'Record Decision'];

/** The review pages a preprint server never builds (OPS1). */
const REVIEW_PAGES = ['Notify Reviewers', 'Notify Editors', 'Select Files'];

/** The "Attach Files" sources on a preprint server, and the two it lacks (Rule 6; OPS1). */
const OPS_ATTACH_SOURCES = ['Upload File', 'Library Files'];
const JOURNAL_ATTACH_BUTTONS = ['Attach Submission Files', 'Attach Review Files'];
const JOURNAL_ATTACH_HEADINGS = ['Submission Files', 'Review Files'];

/** The sentences under the headings (Rule 11's table). */
const DECLINE_SENTENCE =
    'This submission will be declined for publication. No further review will be conducted and the submission will be archived.';

/** The decision emails' subjects and their template's name (Side effects; the install defaults). */
const DECLINE_TEMPLATE = 'Submission Declined';
const DECLINE_SUBJECT = 'Your submission has been declined';
const REVERT_SUBJECT = 'We have reversed the decision to decline your submission';

/** The refusals a typed address answers (Actors rows 1, 2 and 4; Rule 12). */
const NOT_FOUND_DECISION = 'This decision could not be found. Please provide a recognized decision type.';
const NO_ROLE_ACCESS = 'The current role does not have access to this operation.';
const NOT_PERMITTED_DECISION = 'You do not have permission to record this decision on this submission.';

/** Footnote s1's decision numbers: "Decline Submission" and "Recommend Accept". */
const DECISION_DECLINE = 8;
const DECISION_RECOMMEND_ACCEPT = 9;

/** A discussion's predefined message, an email template "Find Template" turns up (Rule 7). */
const DISCUSSION_TEMPLATE = 'Discussion (Production)';

/** The second sentence of a letter's copy (Side effects). */
const COPY_REASON =
    'You are receiving a copy of this notification because you are identified as an author of the submission.';

/** The file attached to the letter (the suite's own upload fixture). */
const PDF_NAME = 'preprint.pdf';
const PDF_PATH = path.resolve(__dirname, '../fixtures/files', PDF_NAME);

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u34${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** A page as a given user, plus the Production entry's page object for it. */
async function productionAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const stage = new ProductionStagePage(page, contextPath, {appContext});
    return {page, stage, workflow: stage.frame};
}

/** Whitespace-collapsed text. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/**
 * What the opening of a decision letter's copy names: "The following email
 * was sent to {authors} from {server} regarding "{title}"." (Side
 * effects), the authors sorted, since their order varies. Null for the
 * letter itself.
 */
function copyOpening(text) {
    const match = flat(text).match(/^The following email was sent to (.+?) from (.+?) regarding "(.+?)"\./);
    return match && {authors: match[1].split(', ').sort(), context: match[2], title: match[3]};
}

test.describe('editorial decision recording (U34) — OPS', () => {
    test('S9: decline and revert a preprint', async ({asUser, opsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const managerName = `${tag}mg`;
        const moderatorName = `${tag}md`;
        const authorName = `${tag}au`;
        const managerDisplay = 'Mira Manager';
        const moderatorDisplay = 'Mona Moderator';
        const authorDisplay = 'Ada Author';
        const mailTo = `${authorName}@mail.test`;
        const serverName = `Preprint server ${tag}`;
        const title = `Preprint ${tag}`;
        const postedTitle = `Posted ${tag}`;

        // Given: a scratch preprint server with a throwaway Preprint Server
        // Manager, a Moderator and an Author; the Author's submitted
        // preprint and a posted one, the Moderator assigned to both with the
        // limit to recommendations.
        await opsApi.createContext({
            tag,
            context: {name: serverName},
            sections: SECTIONS,
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(moderatorName, 'Mona', 'Moderator', ['sectionEditor']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const participants = [{username: moderatorName, role: 'sectionEditor', recommendOnly: true}];
        const seeded = await opsApi.createSubmission({
            tag: `${tag}q`,
            context: tag,
            submitter: authorName,
            title,
            participants,
        });
        const posted = await opsApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: authorName,
            title: postedTitle,
            published: true,
            participants,
        });
        // Seeding sends no mail: the recipient's box starts empty.
        expect(await pkpMail.count({to: mailTo})).toBe(0);

        // The Manager opens the preprint's "Production" entry: the row of the
        // Moderator carries the limit's mark, and the entry offers "Post the
        // preprint" and "Decline Submission" (the control for what follows).
        const manager = await productionAs(asUser, appContext, managerName, tag);
        await manager.stage.gotoProduction(seeded.submissionId);
        await manager.workflow.expectStage('Production');
        await expect(manager.stage.recommendOnlyMark(moderatorDisplay)).toBeVisible({timeout: 30_000});
        await manager.stage.expectDecisionButtons(QUEUED_BUTTONS);

        // ── The one-page wizard ──────────────────────────────────────────
        // Press "Decline Submission": a full page headed "Decline
        // Submission" alone, its sentence under it, no rail, and the panel
        // "Notify Authors" directly under that sentence; "Email Templates"
        // lists "Submission Declined"; the footer holds "Skip this email",
        // "Cancel" and "Record Decision", so no "Continue" and no "Previous"
        // (Rules 1, 2, 10; Side effects).
        const decision = new DecisionPage(manager.page);
        const composer = new ComposerPage(manager.page);
        await manager.stage.decisionButton('Decline Submission').click();
        await decision.expectTitleAlone('Decline Submission');
        await expect(decision.pageDescription()).toHaveText(DECLINE_SENTENCE);
        await decision.expectNoRail(ONE_PAGE);
        await decision.awaitComposerLoaded();
        await composer.expectTemplates([DECLINE_TEMPLATE]);
        await decision.expectFooter(ONE_PAGE_FOOTER);

        // Control: the review pages never appear, "Notify Authors" being the
        // wizard's one page (OPS1; Purpose).
        for (const label of REVIEW_PAGES) {
            await expect(decision.stepItems().filter({hasText: label})).toHaveCount(0);
            await expect(decision.stepHeading(label)).toHaveCount(0);
        }

        // ── "Find Template" ──────────────────────────────────────────────
        // Type "Discussion": shortly after the typing stops "Discussion
        // (Production)" is among the results; "Clear search phrase" brings
        // the decision's own template back (Rule 7).
        await composer.searchTemplates('Discussion');
        await expect.poll(() => composer.templateNames(), {timeout: 30_000}).toContain(DISCUSSION_TEMPLATE);
        await composer.clearTemplateSearch();
        await composer.expectTemplates([DECLINE_TEMPLATE]);

        // ── "Attach Files" ───────────────────────────────────────────────
        // Press it: the window offers "Upload File" and "Library Files"
        // alone (a settled read of every source heading), their buttons
        // being the control for the missing "Submission Files" and
        // "Review Files" panels (OPS1); press "Upload File", add a PDF and
        // press the window's "Attach Files": the file's chip under the
        // message with its remove cross (Rule 6).
        await composer.openAttachWindow();
        await composer.expectAttachSources(OPS_ATTACH_SOURCES);
        await expect(composer.attachSourceButton('Upload File')).toBeVisible();
        await expect(composer.attachSourceButton('Attach Library Files')).toBeVisible();
        for (const label of JOURNAL_ATTACH_BUTTONS) {
            await expect(composer.attachSourceButton(label)).toHaveCount(0);
        }
        for (const label of JOURNAL_ATTACH_HEADINGS) {
            await expect(composer.attachWindow().getByText(label, {exact: true})).toHaveCount(0);
        }
        await composer.uploadAndAttach(PDF_PATH, PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(1);
        await expect(composer.attachmentChip(PDF_NAME)).toContainText(PDF_NAME);
        await expect(composer.attachmentRemoveButton(PDF_NAME)).toBeVisible();

        // ── "Insert Content" ─────────────────────────────────────────────
        // The letter opens with its placeholders as values ("Dear Ada
        // Author,"); with the cursor at the end of that line press "Insert
        // Content": the window lists the letter's values, each with a
        // description (the server's name, the authors' names, the title
        // read); press "Insert" on the server's name: the window closes
        // and the name stands at the cursor (Rule 5). The initials row's
        // untranslated description is OPS2 🐞, not asserted.
        expect(await composer.firstParagraphText()).toBe(`Dear ${authorDisplay},`);
        await composer.placeCursorAtEndOfFirstParagraph();
        await composer.openInsertWindow();
        await expect(composer.insertSearchBox()).toBeVisible();
        await expect(composer.insertRowValue("The server's name")).toHaveText(serverName);
        await expect(composer.insertRowValue('The full names of the authors')).toHaveText(authorDisplay);
        await expect(composer.insertRowValue("The submission's title")).toHaveText(title);
        await composer.insertValue("The server's name");
        await expect
            .poll(() => composer.firstParagraphText(), {timeout: 30_000})
            .toBe(`Dear ${authorDisplay},${serverName}`);

        // ── "Record Decision" ────────────────────────────────────────────
        // Press it: the window "Submission Declined" with its sentence and
        // its one control, the "View Submission Summary" link, which
        // closes it onto the workflow, now bubbled "Declined" (Rule 11).
        const declinedDialog = await decision.recordDecision('Submission Declined');
        await expect(declinedDialog).toContainText(
            `The submission, ${title}, has been declined and sent to the archives. All notifications have been sent, except any you chose to skip.`
        );
        await expect(declinedDialog.getByRole('link', {name: 'View Submission Summary', exact: true})).toBeVisible();
        await expect(declinedDialog.getByRole('link')).toHaveCount(1);
        await expect(declinedDialog.getByRole('button')).toHaveCount(0);
        await decision.viewSubmission();
        await manager.workflow.expectOpen(seeded.submissionId);
        await manager.workflow.expectStage('Declined');

        // ── The Author's mailbox and the Activity Log ────────────────────
        // The mailbox holds "Your submission has been declined" from the
        // Manager's name and address with the PDF attached, and nothing
        // else; the Activity Log reads "{editor} declined this
        // submission." (Side effects).
        const declineMail = await pkpMail.find({to: mailTo, subject: DECLINE_SUBJECT, contains: title});
        expect(declineMail.Subject).toBe(DECLINE_SUBJECT);
        expect(declineMail.From).toEqual({Name: managerDisplay, Address: `${managerName}@mail.test`});
        const declineFull = await pkpMail.fullMessage(declineMail.ID);
        expect((declineFull.Attachments || []).map((a) => a.FileName)).toEqual([PDF_NAME]);
        expect(declineFull.Text).toContain(serverName);
        expect(await pkpMail.count({to: mailTo})).toBe(1);
        await manager.workflow.openActivityLog();
        await expect(manager.workflow.activityLogRow(`${managerDisplay} declined this submission.`)).toBeVisible({
            timeout: 30_000,
        });
        await manager.workflow.closeActivityLog();

        // ── "Revert Decline" with the email skipped ──────────────────────
        // A declined preprint's workflow lands on "Title & Abstract", so
        // select "Production": "Revert Decline" stands there (control);
        // press it: the one-page wizard again, no rail either; press "Skip
        // this email": the notice with "Don't skip this email" in place of
        // the letter;
        // "Record Decision": the window "Submission Reactivated" naming
        // the preprint and its "unless you chose to skip" sentence (the
        // stage it names is *Production stage*'s OPS2 🐞, not asserted);
        // "View Submission Summary" opens the workflow on "Production";
        // the Activity Log reads "{editor} reversed the decision to
        // decline this submission." and the Author's mailbox holds no
        // "We have reversed…", the decline email being the control taken
        // the same way and the log line the bound (Rules 3, 11; Side
        // effects).
        await manager.workflow.selectStage('Production');
        await manager.stage.expectDecisionButtons(DECLINED_BUTTONS);
        await manager.stage.decisionButton('Revert Decline').click();
        await decision.expectTitleAlone('Revert Decline');
        await decision.expectNoRail(ONE_PAGE);
        await decision.expectFooter(ONE_PAGE_FOOTER);
        await decision.skipEmail();
        await expect(composer.templatesHeading()).toHaveCount(0);
        const revertedDialog = await decision.recordDecision('Submission Reactivated');
        await expect(revertedDialog).toContainText(`The submission, ${title}, is now active`);
        await expect(revertedDialog).toContainText(
            'The author has been notified, unless you chose to skip that email.'
        );
        await expect(revertedDialog.getByRole('link', {name: 'View Submission Summary', exact: true})).toBeVisible();
        await decision.viewSubmission();
        await manager.workflow.expectOpen(seeded.submissionId);
        await manager.workflow.expectStageHeading('Production');
        await manager.workflow.expectSelected('Production');
        await manager.workflow.expectStage('Production');
        await manager.stage.expectDecisionButtons(QUEUED_BUTTONS);
        await manager.workflow.openActivityLog();
        await expect(
            manager.workflow.activityLogRow(`${managerDisplay} reversed the decision to decline this submission.`)
        ).toBeVisible({timeout: 30_000});
        await manager.workflow.closeActivityLog();
        await pkpMail.expectNone({
            to: mailTo,
            subject: REVERT_SUBJECT,
            afterControl: {to: mailTo, subject: DECLINE_SUBJECT, contains: title},
        });
        expect(await pkpMail.count({to: mailTo})).toBe(1);

        // ── The Moderator limited to recommendations ─────────────────────
        // The Moderator opens the preprint at "Production": its two panels
        // and the row's recommend-only mark are on screen (the control), the
        // buttons are "Post the preprint" alone, and there is no
        // "Recommendation" box and no recommendation control on the panel;
        // the "Recommend Accept" address typed by hand answers the
        // access-denied page "This decision could not be found…" (Rule 12;
        // Actors row 2; OPS1).
        const moderator = await productionAs(asUser, appContext, moderatorName, tag);
        await moderator.stage.gotoProduction(seeded.submissionId);
        await moderator.workflow.expectStage('Production');
        await moderator.stage.expectPanels();
        await expect(moderator.stage.recommendOnlyMark(moderatorDisplay)).toBeVisible({timeout: 30_000});
        await moderator.stage.expectDecisionButtons(['Post the preprint']);
        await expect(moderator.stage.decisionButton('Decline Submission')).toHaveCount(0);
        await expect(moderator.stage.recommendationBox()).toHaveCount(0);
        await expect(moderator.stage.recommendationControls()).toHaveCount(0);
        await moderator.workflow.expectAccessDeniedPage(
            DecisionPage.recordUrl(tag, seeded.submissionId, DECISION_RECOMMEND_ACCEPT),
            NOT_FOUND_DECISION
        );

        // ── The limited Moderator's "Decline Submission" address ─────────
        // The same Moderator types the "Decline Submission" address on the
        // preprint in Production (queued again after the revert, where the
        // Manager's entry offers that button: the control above): the
        // access-denied page "You do not have permission to record this
        // decision on this submission." (Rule 12; Actors row 1; OPS1).
        await moderator.workflow.expectAccessDeniedPage(
            DecisionPage.recordUrl(tag, seeded.submissionId, DECISION_DECLINE),
            NOT_PERMITTED_DECISION
        );

        // ── The posted preprint ──────────────────────────────────────────
        // The Moderator opens it: its "Title & Abstract" page comes in with
        // no "Error" window over it, and "Production" offers "Post the
        // preprint" alone, no "Decline Submission". The Manager types its
        // "Decline Submission" address: the wizard opens; "Record Decision":
        // the "Error" window, and nothing is sent (Actors row 1; Rule 10;
        // OPS1).
        await moderator.workflow.gotoEditorial(posted.submissionId);
        await moderator.workflow.expectVersionLoaded();
        await moderator.workflow.expectPageHeading('Title & Abstract');
        await expect(moderator.workflow.primaryColumn().locator('.pkpForm')).toBeVisible({timeout: 30_000});
        await expect(moderator.workflow.errorDialog()).toHaveCount(0);
        await moderator.workflow.selectStage('Production');
        await moderator.stage.expectPanels(['Status']);
        await moderator.stage.expectDecisionButtons(['Post the preprint']);
        await expect(moderator.stage.decisionButton('Decline Submission')).toHaveCount(0);
        await expect(moderator.workflow.errorDialog()).toHaveCount(0);

        await manager.page.goto(DecisionPage.recordUrl(tag, posted.submissionId, DECISION_DECLINE));
        await decision.expectTitleAlone('Decline Submission');
        await decision.expectNoRail(ONE_PAGE);
        await expect(composer.subjectInput()).toHaveValue(DECLINE_SUBJECT, {timeout: 30_000});
        await decision.recordRefusedByError(ALREADY_PUBLISHED);
        expect(await pkpMail.count({to: mailTo})).toBe(1);

        // ── The Author's workflow ────────────────────────────────────────
        // The Author opens the submitted preprint from My Submissions (the
        // row's "View"): no "Notifications" heading and no line carrying the
        // decline's subject on any page of the Author's menu, each page's own
        // heading being the control read the same way (Side effects). The
        // mailbox's decline email above is the letter that would be listed.
        const author = await productionAs(asUser, appContext, authorName, tag);
        const mySubmissions = new MySubmissionsPage(author.page, tag);
        await mySubmissions.goto();
        const authorRow = mySubmissions.row(title);
        await expect(authorRow).toBeVisible({timeout: 30_000});
        await author.workflow.openFromRow(authorRow, seeded.submissionId);
        await author.workflow.expectVersionLoaded();
        await author.workflow.expectPageHeading('Title & Abstract');
        const authorPages = await author.workflow.publicationPages();
        expect(authorPages.length).toBeGreaterThan(1);
        expect(authorPages.at(-1)).toBe(DISCUSSIONS_PANEL);
        for (const label of authorPages) {
            await author.workflow.selectPage(label);
            if (label === DISCUSSIONS_PANEL) await author.stage.discussions.expectOpen();
            await expect(author.stage.notificationsHeading()).toHaveCount(0);
            await expect(author.stage.letterText(DECLINE_SUBJECT)).toHaveCount(0);
        }

        // ── The Author by address ────────────────────────────────────────
        // The Author types the submitted preprint's "Decline Submission"
        // address, the one the Moderator opened: the access-denied page "The
        // current role does not have access to this operation." (Actors row 4).
        await author.workflow.expectAccessDeniedPage(
            DecisionPage.recordUrl(tag, seeded.submissionId, DECISION_DECLINE),
            NO_ROLE_ACCESS
        );
    });

    test("S12: who gets the decline letter and who the copy, with a co-author's account disabled", async ({asUser, opsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}ada`;
        const ben = `${tag}ben`;
        const cleo = `${tag}cleo`;
        const eve = `${tag}eve`;
        const fay = `${tag}fay`;
        const mailOf = (username) => `${username}@mail.test`;
        const cleoSecondEmail = `${tag}second@mail.test`;
        const contextName = `Preprint server ${tag}`;
        const firstTitle = `First preprint ${tag}`;
        const secondTitle = `Second preprint ${tag}`;
        const FIRST_SUBJECT = 'First decline';
        const SECOND_SUBJECT = 'Second decline';
        // Given: a scratch preprint server with "Notify All Authors" at its
        // default, and two submissions in Production, both
        // submitted by Ada Alpha (on each Contributors list under their
        // account's address). The first has three more assigned Authors: Ben
        // Beta, listed, account disabled; Fay Phi, not listed, account
        // disabled; Cleo Gamma, enabled, listed under a second address. The
        // second has Eve Epsilon, enabled, listed under their account's
        // address.
        await opsApi.createContext({
            tag,
            context: {name: contextName},
            sections: SECTIONS,
            users: [
                user(manager, 'Mira', 'Manager', ['manager']),
                user(ada, 'Ada', 'Alpha', ['author']),
                {...user(ben, 'Ben', 'Beta', ['author']), disabled: true},
                user(cleo, 'Cleo', 'Gamma', ['author']),
                user(eve, 'Eve', 'Epsilon', ['author']),
                {...user(fay, 'Fay', 'Phi', ['author']), disabled: true},
            ],
        });
        const first = await opsApi.createSubmission({
            tag: `${tag}f`,
            context: tag,
            submitter: ada,
            title: firstTitle,
            participants: [
                {username: ben, role: 'author'},
                {username: cleo, role: 'author'},
                {username: fay, role: 'author'},
            ],
        });
        const second = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: ada,
            title: secondTitle,
            participants: [{username: eve, role: 'author'}],
        });

        const {page, stage, workflow} = await productionAs(asUser, appContext, manager, tag);
        const wizard = new DecisionPage(page);
        const composer = new ComposerPage(page);
        // The contributors besides Ada are added on screen (footnote s1).
        await workflow.gotoEditorial(first.submissionId);
        await workflow.addContributor({givenName: 'Ben', familyName: 'Beta', email: mailOf(ben)});
        await workflow.addContributor({givenName: 'Cleo', familyName: 'Gamma', email: cleoSecondEmail});
        await workflow.gotoEditorial(second.submissionId);
        await workflow.addContributor({givenName: 'Eve', familyName: 'Epsilon', email: mailOf(eve)});

        const openDecline = async (submissionId) => {
            await stage.gotoProduction(submissionId);
            await workflow.expectStage('Production');
            await stage.decisionButton('Decline Submission').click();
            await wizard.expectTitleAlone('Decline Submission');
            await wizard.awaitComposerLoaded();
            await expect(composer.subjectInput()).toHaveValue(DECLINE_SUBJECT, {timeout: 30_000});
        };

        // ── "To" with two accounts disabled ──────────────────────────────
        // "Decline Submission" on the first submission: "To" holds Ada Alpha
        // and Cleo Gamma, in either order, and nobody else, so neither Ben
        // Beta nor Fay Phi (Rule 4).
        await openDecline(first.submissionId);
        await composer.expectRecipients(['Ada Alpha', 'Cleo Gamma']);

        // ── "Record Decision" ────────────────────────────────────────────
        // "First decline" typed over the prefilled subject; the window
        // "Submission Declined" (Rule 11).
        await composer.subjectInput().fill(FIRST_SUBJECT);
        await wizard.recordDecision('Submission Declined');

        // ── The letter ───────────────────────────────────────────────────
        // Ada Alpha's mailbox and that of Cleo Gamma's account address each
        // hold "First decline", the letter itself: addressed to the two of
        // them, opening with the greeting and not with the copy's sentence
        // (Side effects).
        for (const username of [ada, cleo]) {
            const letter = await pkpMail.find({to: mailOf(username), subject: FIRST_SUBJECT});
            const full = await pkpMail.fullMessage(letter.ID);
            expect(full.To.map((to) => to.Address).sort()).toEqual([mailOf(ada), mailOf(cleo)].sort());
            expect(flat(full.Text)).toMatch(/^Dear /);
            expect(copyOpening(full.Text)).toBeNull();
        }

        // ── The copy ─────────────────────────────────────────────────────
        // Ben Beta's mailbox and that of Cleo Gamma's second address each
        // hold "First decline" as a copy, whose opening names Ada Alpha and
        // Cleo Gamma and nobody else; then comes the sentence on why the copy
        // is sent (Side effects; Settings bullet 1). The one after it, which
        // calls both the submitting author, is A14 🐞, not asserted.
        for (const address of [mailOf(ben), cleoSecondEmail]) {
            const copy = await pkpMail.find({to: address, subject: FIRST_SUBJECT});
            const full = await pkpMail.fullMessage(copy.ID);
            expect(copyOpening(full.Text)).toEqual({
                authors: ['Ada Alpha', 'Cleo Gamma'],
                context: contextName,
                title: firstTitle,
            });
            expect(flat(full.Text)).toContain(`regarding "${firstTitle}". ${COPY_REASON}`);
            expect(await pkpMail.count({to: address})).toBe(1);
        }
        expect(await pkpMail.count({to: mailOf(cleo)})).toBe(1);

        // ── An account disabled while the page is open ───────────────────
        // "Decline Submission" on the second submission: "To" holds Ada
        // Alpha and Eve Epsilon; "Second decline" typed and the page left
        // open. In a second tab, Settings › Users & Roles, "Disable User" on
        // Eve Epsilon's row and "OK": the row shows the disabled mark. Back
        // in the first tab "To" still holds both; "Record Decision": the
        // window "Submission Declined" (Rules 4, 11).
        await openDecline(second.submissionId);
        await composer.expectRecipients(['Ada Alpha', 'Eve Epsilon']);
        await composer.subjectInput().fill(SECOND_SUBJECT);

        const usersTab = await page.context().newPage();
        const users = new UsersListPage(usersTab, tag);
        await users.goto();
        const eveRow = users.row(mailOf(eve));
        await expect(users.disabledIcon(eveRow)).toHaveCount(0);
        await users.chooseAction(eveRow, 'Disable User');
        const disable = new DisableUserWindow(usersTab, 'Disable Eve Epsilon');
        await disable.expectForm();
        await disable.ok();
        await expect(users.disabledIcon(eveRow)).toHaveCount(1, {timeout: 30_000});

        await page.bringToFront();
        await composer.expectRecipients(['Ada Alpha', 'Eve Epsilon']);
        await expect(composer.subjectInput()).toHaveValue(SECOND_SUBJECT);
        await wizard.recordDecision('Submission Declined');

        // ── The mailboxes after the second decline ───────────────────────
        // Ada Alpha's holds "Second decline", the letter itself, addressed
        // to Ada alone; Eve Epsilon's holds it once, as the copy, whose
        // opening names Ada Alpha alone (Rule 4; Side effects).
        const secondLetter = await pkpMail.find({to: mailOf(ada), subject: SECOND_SUBJECT});
        const secondLetterFull = await pkpMail.fullMessage(secondLetter.ID);
        expect(secondLetterFull.To.map((to) => to.Address)).toEqual([mailOf(ada)]);
        expect(flat(secondLetterFull.Text)).toMatch(/^Dear /);
        expect(copyOpening(secondLetterFull.Text)).toBeNull();
        const secondCopy = await pkpMail.find({to: mailOf(eve), subject: SECOND_SUBJECT});
        const secondCopyFull = await pkpMail.fullMessage(secondCopy.ID);
        expect(copyOpening(secondCopyFull.Text)).toEqual({
            authors: ['Ada Alpha'],
            context: contextName,
            title: secondTitle,
        });
        expect(await pkpMail.count({to: mailOf(eve)})).toBe(1);

        // ── Control ──────────────────────────────────────────────────────
        // Both declines' last emails, the copies, have arrived (read above):
        // Fay Phi's mailbox holds nothing, and Ada Alpha's each letter once
        // and no other message, so no copy (Side effects).
        await pkpMail.expectNone({to: mailOf(fay), afterControl: {to: cleoSecondEmail, subject: FIRST_SUBJECT}});
        expect(await pkpMail.count({to: mailOf(ada), subject: FIRST_SUBJECT})).toBe(1);
        expect(await pkpMail.count({to: mailOf(ada), subject: SECOND_SUBJECT})).toBe(1);
        expect(await pkpMail.count({to: mailOf(ada)})).toBe(2);
    });
});
