// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U37-tasks-and-discussions.spec.js
 *
 * Discussions — the OMP suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a press (the common scenarios 1–9, the
 * journal-and-press scenarios 10 and 11, the press's own 12), in the
 * press's words: "Series editor", "Submission Component", External Review.
 * Spec: lines/stable-3_5_0/docs/specs/U37-tasks-and-discussions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - ❓ A12, A14, A20, OPS2.
 *
 * Seeding: scenario endpoints only. Every test seeds its own submission with
 * a unique tag; the discussions a given names come from `tasks[]`, acting as
 * their creator (their mail is faked), and every step of a scenario's body is
 * driven on screen. S3–S6, S9 and S10 run on the seeded press, read-only, in
 * series `monographs`, whose submissions arrive with the series' editors
 * assigned (`sectioneditor.ana`, `sectioneditor.omar`, `editor.diana`). S1,
 * S2, S7, S8, S11 and S12 run on scratch presses with throwaway accounts: S8
 * and the "Open" half of S11 change the press, and the others read the reason
 * of a refused "OK", a notice the server keeps for the account until any page
 * of it fetches it, so a parallel test signed in as the same roster account
 * would take it first (patterns.md parallel lesson 2). A scratch press's
 * submit assigns no editor: `participants[]` does. S6's second discussion is
 * sent on screen with the Participants panel's "Notify" (no seed key opens
 * one).
 *
 * The roster's mailboxes are shared by every worker (A8): a mail is picked by
 * its recipient, its subject and the submission's number in its footer
 * ("Reply to this comment at #{id} …"), then by its text. Every absence is
 * read settled and paired with a positive control taken the same way (M4,
 * M6). The browser's own boxes are recorded by `PagePrompts`. Waits are
 * web-first or on the answer of the request a press sends (A5).
 */
const path = require('path');
const fs = require('fs');
const {test, expect} = require('../support/fixtures.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {WorkflowEmailsSettingsPage} = require('../../../../shared/playwright/pages/EmailsPages.js');
const {
    openEditorial,
    decisionButton,
    walkDecisionWizard,
    createNewReviewRound,
} = require('../pages/ReviewStagePages.js');
const {reviewerRow, unassignReviewer} = require('../pages/ReviewerAssignmentPages.js');
const {
    TEXT,
    DiscussionList,
    PagePrompts,
    exactText,
    flat,
    byLine,
} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');

const PRESS = 'publicknowledge';
const PRESS_NAME = 'Public Knowledge Press';
const SERIES = 'monographs';
/** The roster accounts the seeded press's scenarios use, with their full names (users.js). */
const MAYA = {username: 'manager.maya', name: 'Maya Manager'};
const ANA = {username: 'sectioneditor.ana', name: 'Ana Section Editor'};
const OMAR = {username: 'sectioneditor.omar', name: 'Omar Section Editor'};
const ALEX = {username: 'author.alex', name: 'Alex Author'};
const CARLA = {username: 'copyeditor.carla', name: 'Carla Copyeditor'};

/** The lists' headings (spec Purpose; both review stages share one) and the stages' menu keys. */
const HEADING = {
    submission: 'Pre-Review Discussions',
    review: 'Review Discussions',
    copyediting: 'Copyediting Discussions',
    production: 'Production Discussions',
};
const MENU_KEY = {submission: 'workflow_1', copyediting: 'workflow_4', production: 'workflow_5'};
/** A review round's menu key (Internal Review is stage 2 on a press, External Review 3). */
const reviewKey = (round) => `workflow_${round.stageId}_${round.id}`;

/** OMP's words beside a person's name under "Participants". */
const as = (person, role) => `${person.name}, ${role}`;
const SERIES_EDITOR = 'Series editor';
const AUTHOR = 'Author';
const UNASSIGNED = 'Unassigned';
const ANONYMOUS_REVIEWER = 'Reviewer (Anonymous Reviewer/Anonymous Author)';
const OPEN_REVIEWER = 'Reviewer (Open)';

/** The upload window's component drop-down on a press. */
const COMPONENT_LABEL = 'Submission Component';

/** A press's predefined messages of a stage at the install default (Settings bullet 1). */
const PREDEFINED = {
    production: [
        'Discussion (Production)',
        'Assign Editor',
        'Index Completed',
        'Index Requested',
        'Galleys Complete',
        'Ready for Production',
    ],
    copyediting: ['Discussion (Copyediting)', 'Request Copyedit'],
    review: ['Discussion (Review)', 'Assign Editor'],
};
const DISCUSSION_TEXT = 'Please enter your message.';

/** Decisions that bring a seeded submission to a stage (footnote s). */
const TO_PRODUCTION = ['skipExternalReview', 'sendToProduction'];
const TO_COPYEDITING = ['skipExternalReview'];

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);
const PDF = 'article.pdf';
const PNG = 'profile-image-400.png';
const NOTES = 'notes.md';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u37${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** An account's address (users.md: `<username>@mail.test`). */
const mailOf = (person) => `${person.username}@mail.test`;

/** Seed a monograph (on the seeded press in its series, unless `context` is given). */
async function seed(ompApi, tag, {context = PRESS, submitter = ALEX.username, ...extra} = {}) {
    return await ompApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        ...(context === PRESS ? {series: SERIES} : {}),
        ...extra,
    });
}

/**
 * A scratch press named `Press {tag}` with throwaway accounts, `{key:
 * [givenName, familyName, roles]}`; returns them by key with `username` and
 * `name`.
 */
async function seedPress(ompApi, tag, accounts, extra = {}) {
    const people = {};
    for (const [key, [givenName, familyName, roles]] of Object.entries(accounts)) {
        people[key] = {username: `${key}${tag}`, givenName, familyName, roles, name: `${givenName} ${familyName}`};
    }
    await ompApi.createContext({
        tag,
        context: {name: `Press ${tag}`},
        users: Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles})),
        ...extra,
    });
    return people;
}

/** `participants[]` entries for people assigned as Series Editor. */
const asEditors = (...people) => people.map((p) => ({username: p.username, role: 'sectionEditor'}));

/** A signed-in page for `person`, the browser's own boxes recorded (and accepted). */
async function pageFor(asUser, person) {
    const page = await (await asUser(person.username)).newPage();
    return {page, prompts: new PagePrompts(page)};
}

/** `person`'s page with a stage's list open (`author`: the author's view). */
async function listAs(asUser, person, submissionId, stage, {contextPath = PRESS, menuKey = null, author = false} = {}) {
    const {page, prompts} = await pageFor(asUser, person);
    const list = new DiscussionList(page, contextPath, {heading: HEADING[stage]});
    const key = menuKey || MENU_KEY[stage];
    await (author ? list.gotoAuthor(submissionId, key) : list.gotoEditorial(submissionId, key));
    return {page, prompts, list};
}

/** `person`'s page at step 3 of the review form of a request already accepted. */
async function reviewFormAs(asUser, person, submissionId, contextPath) {
    const {page, prompts} = await pageFor(asUser, person);
    const wizard = new ReviewWizardPage(page, contextPath);
    await wizard.goto(submissionId);
    await wizard.accept();
    await wizard.continueToStep3();
    const list = new DiscussionList(page, contextPath, {heading: HEADING.review});
    return {page, prompts, wizard, list};
}

/**
 * The header's Tasks window of `person`, read in a page of its own from the
 * dashboard, so the page a scenario keeps open is left alone: the sentences
 * of the rows about the submission titled `title`.
 */
async function taskSentences(asUser, person, title, {contextPath = PRESS} = {}) {
    const {page} = await pageFor(asUser, person);
    await page.goto(`/index.php/${contextPath}/dashboard/editorial`);
    const tasks = new TasksPanel(page);
    await expect(tasks.bell()).toBeVisible({timeout: 30_000});
    await tasks.open();
    const sentences = (await tasks.sentence(tasks.row(title)).allInnerTexts()).map(flat);
    await page.close();
    return sentences;
}

/** The mails to `person` with exactly `subject` about the submission, newest first, as full messages. */
async function mailsAbout(pkpMail, person, subject, submissionId) {
    const result = await pkpMail._search({to: mailOf(person), subject, contains: `#${submissionId}`});
    const out = [];
    for (const summary of result.messages || []) {
        if (summary.Subject === subject) {
            const message = await pkpMail.fullMessage(summary.ID);
            if (new RegExp(`Reply to this comment at #${submissionId} `).test(mailText(message))) {
                out.push(message);
            }
        }
    }
    return out;
}

/** Wait for the mail to `person` with `subject` about the submission whose text holds `text`; returns it. */
async function mailWith(pkpMail, person, subject, submissionId, text) {
    let found = null;
    await expect
        .poll(
            async () => {
                found = (await mailsAbout(pkpMail, person, subject, submissionId)).find((m) => mailText(m).includes(text));
                return !!found;
            },
            {timeout: 30_000, message: `a mail to ${person.username} "${subject}" holding "${text}"`}
        )
        .toBe(true);
    return found;
}

/** A mail's text as a reader sees it: the HTML part without its tags. */
function mailText(message) {
    return flat(
        (message.HTML || message.Text || '')
            .replace(/<(style|head|title)[\s\S]*?<\/\1>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&#0?39;/g, "'")
            .replace(/&quot;/g, '"')
    ).replace(/ ([.,])/g, '$1');
}

/** The names of a mail's attachments. */
const attachmentNames = (message) => (message.Attachments || []).map((a) => a.FileName).sort();

/** The download is the fixture's file, byte for byte. */
async function expectDownloadOf(download, name) {
    const got = fs.readFileSync(await download.path());
    expect(got.equals(fs.readFileSync(fx(name))), `the download is "${name}"`).toBe(true);
}

/**
 * "Upload File" through its three steps, the component drop-down read by its
 * label; `askedRevision`: step 1 first asks whether the file is a revision
 * of the one the message already has, on "This is not a revision …".
 */
async function uploadStepByStep(files, name, {askedRevision = false} = {}) {
    const win = await files.openUpload();
    if (askedRevision) {
        await expect(win.text(TEXT.revisionQuestion)).toBeVisible();
        await expect(win.revisionSelect().locator('option:checked')).toHaveText(exactText(TEXT.notARevision));
    } else {
        await expect(win.text(TEXT.revisionQuestion)).toHaveCount(0);
    }
    await expect(win.text(COMPONENT_LABEL)).toBeAttached();
    await win.attach(fx(name));
    await win.continueToDetails(name);
    await win.continueToConfirm();
    await win.complete();
    await expect(files.row(name)).toHaveCount(1, {timeout: 30_000});
}

/**
 * Leave a "Delete" question whose "OK" was refused, with Escape: the
 * question goes, the window under it stays.
 */
async function leaveRefusedQuestion(page, question) {
    await page.keyboard.press('Escape'); // lint-ok: escape leaves the question alone, "Select Files" stays open
    await expect(question.root).toHaveCount(0);
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500))); // the closed window's slot (patterns.md pitfall 4f)
}

/** Record a stage decision from the workflow and walk its wizard to the end. */
async function decide(page, submissionId, label) {
    const modal = await openEditorial(page, PRESS, submissionId);
    await decisionButton(modal, label).click();
    await expect(page.getByRole('heading', {level: 1, name: new RegExp(label, 'i')})).toBeVisible({timeout: 30_000});
    await walkDecisionWizard(page);
}

test.describe('discussions', () => {
    test('S1: open a discussion and reply', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const title = `Submission ${tag}`;
        const p = await seedPress(ompApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ompApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: asEditors(p.se),
            decisions: TO_PRODUCTION,
            files: [{file: PDF}],
        });
        const SUBJECT = 'Figure permissions';
        const FIRST = 'Please confirm the permissions for figure 2.';
        const REPLY = 'Permissions confirmed for figure 2.';
        const FILE_REPLY = 'The signed form is attached.';
        const LAST_LINE = `Reply to this comment at #${submissionId} Author or unsubscribe from emails sent by Press ${tag}.`;

        // The list: heading, "Add discussion", no "Order", the columns, empty.
        const jm = await listAs(asUser, p.jm, submissionId, 'production', {contextPath: tag});
        await expect(jm.list.addLink()).toBeVisible();
        await expect(jm.list.orderLink()).toBeHidden();
        await expect(jm.list.columnHeads()).toHaveText(TEXT.columns.map(exactText));
        await jm.list.expectEmpty();

        // The "Add discussion" window.
        const add = await jm.list.openAdd();
        await add.expectParticipants([as(p.jm, UNASSIGNED), as(p.se, SERIES_EDITOR), as(p.au, AUTHOR)]);
        await add.expectTicked([p.jm.name]);
        await expect(add.templatesLabel()).toBeVisible();
        await expect(add.templates()).toBeVisible();
        await expect(add.subject()).toHaveValue('');
        await expect(add.message.body()).toHaveText(/^\s*$/);
        await expect(add.files.heading()).toBeVisible();
        await expect(add.files.noFiles()).toBeVisible();
        await expect(add.cancelLink()).toBeVisible();
        await expect(add.okButton()).toBeVisible();

        // "OK": the window closes with no notice; the row.
        await add.subject().fill(SUBJECT);
        await add.message.type(FIRST);
        await add.tick(p.se.name);
        await add.okExpectSaved();
        await expect(jm.page.locator('.app__notifications .pkpNotification')).toHaveCount(0);
        await jm.list.expectNames([SUBJECT]);
        await jm.list.expectRow(SUBJECT, {from: p.jm.username, lastReply: null, replies: 0, closed: false});

        // The Series Editor's email and Tasks row.
        const firstMail = await mailWith(pkpMail, p.se, SUBJECT, submissionId, FIRST);
        expect(firstMail.From.Name).toBe(p.jm.name);
        expect(mailText(firstMail).startsWith(`${FIRST} `), 'the mail opens with the message').toBe(true);
        expect(mailText(firstMail).endsWith(` ${LAST_LINE}`), `the mail ends "${LAST_LINE}"`).toBe(true);
        expect(await taskSentences(asUser, p.se, title, {contextPath: tag})).toContain(
            `${p.jm.name} started a discussion: ${SUBJECT}: ${FIRST}`
        );

        // The Series Editor's view: the strip and the discussion's window.
        const se = await listAs(asUser, p.se, submissionId, 'production', {contextPath: tag});
        await se.list.expectStrip(SUBJECT, ['Edit']);
        let win = await se.list.openDiscussion(SUBJECT);
        await win.expectParticipants([
            [p.jm.name, p.jm.username],
            [p.se.name, p.se.username],
        ]);
        await expect(win.editLink()).toBeVisible();
        await expect(win.columnHeads()).toHaveText(['Note', 'From'].map(exactText));
        await expect(win.messages()).toHaveCount(1);
        await expect(win.note(win.messages().first())).toHaveText(exactText(FIRST));
        await expect(win.from(win.messages().first())).toHaveText(byLine(p.jm.username));
        await expect(win.addMessageLink()).toBeVisible();
        await expect(win.leaveLink()).toBeHidden();

        // The reply: refused empty, then saved.
        let reply = await win.addMessage();
        await expect(win.addMessageLink()).toHaveCount(0);
        await reply.okExpectRefused(TEXT.messageRequired);
        await reply.message.type(REPLY);
        await reply.okExpectSaved();
        await se.list.expectRow(SUBJECT, {lastReply: p.se.username, replies: 1});
        win = await se.list.openDiscussion(SUBJECT);
        await expect(win.messages()).toHaveCount(2);
        await expect(win.note(win.messages().nth(1))).toHaveText(exactText(REPLY));

        // A reply given up with the window's "Close": no question, no message.
        reply = await win.addMessage();
        await reply.message.type('One more question.');
        const asked = se.prompts.count();
        await win.close();
        expect(se.prompts.count(), '"Close" asked nothing').toBe(asked);
        await se.list.reload();
        await se.list.expectRow(SUBJECT, {replies: 1});

        // The Press Manager's email and Tasks row.
        const replyMail = await mailWith(pkpMail, p.jm, `Re: ${SUBJECT}`, submissionId, REPLY);
        expect(replyMail.From.Name).toBe(p.se.name);
        expect(await taskSentences(asUser, p.jm, title, {contextPath: tag})).toContain(
            `${p.se.name} replied to ${SUBJECT}: ${REPLY}`
        );

        // "Select Files": the stage's own files, then every stage's.
        win = await se.list.openDiscussion(SUBJECT);
        reply = await win.addMessage();
        const select = await reply.files.openSelect();
        await expect(select.row(PDF)).toHaveCount(0);
        await select.showAllStages();
        await expect(select.row(PDF)).toHaveCount(1);

        // "Delete" refused there: the question, then the browser's alert.
        const question = await select.pressDelete(PDF);
        const boxes = se.prompts.count();
        await question.button('OK').click();
        await se.prompts.expectLast(boxes + 1, {type: 'alert', message: TEXT.fileNotAuthorized});
        await leaveRefusedQuestion(se.page, question);

        // The submission's file attached, and saved with the reply.
        await select.box(PDF).check();
        await select.ok();
        await expect(reply.files.row(PDF)).toHaveCount(1);
        await reply.message.type(FILE_REPLY);
        await reply.okExpectSaved();
        win = await se.list.openDiscussion(SUBJECT);
        await expect(win.messages()).toHaveCount(3);
        const third = win.messages().nth(2);
        await expect(third).toContainText(FILE_REPLY);
        await expect(win.fileLinks(third)).toHaveText([exactText(PDF)]);
        await expectDownloadOf(await win.download(third, PDF), PDF);
        await win.close();
        const fileMail = await mailWith(pkpMail, p.jm, `Re: ${SUBJECT}`, submissionId, FILE_REPLY);
        expect(attachmentNames(fileMail)).toEqual([PDF]);
        await se.list.frame.gotoEditorial(submissionId, {menuKey: MENU_KEY.submission});
        await expect(se.list.frame.panel('Submission Files').getByRole('row').filter({hasText: PDF})).toBeVisible();

        // One Tasks row for the replies.
        const replied = (await taskSentences(asUser, p.jm, title, {contextPath: tag})).filter((s) =>
            s.startsWith(`${p.se.name} replied to ${SUBJECT}:`)
        );
        expect(replied).toHaveLength(1);
        expect(replied[0].endsWith(FILE_REPLY)).toBe(true);

        // A reply deleted by the Press Manager.
        await jm.list.reload();
        await jm.list.expectRow(SUBJECT, {replies: 2});
        win = await jm.list.openDiscussion(SUBJECT);
        await expect(win.arrow(win.messages().first())).toHaveCount(0);
        const newest = win.messageRow(FILE_REPLY);
        await win.expectStrip(newest, ['Delete']);
        await (await win.pressDelete(newest)).cancel();
        await expect(win.messages()).toHaveCount(3);
        await (await win.pressDelete(newest)).ok('delete-note');
        await expect(win.messages()).toHaveCount(2);
        await expect(newest).toHaveCount(0);
        await jm.list.reload();
        await jm.list.expectRow(SUBJECT, {replies: 1});

        // Control: the Press Manager's strip offers both.
        await jm.list.expectStrip(SUBJECT, ['Edit', 'Delete']);
    });

    test('S2: what "Add discussion" refuses, and the ways out of the window', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const p = await seedPress(ompApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ompApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: asEditors(p.se),
            decisions: TO_PRODUCTION,
        });
        const QUESTION = 'Layout question';
        const jm = await listAs(asUser, p.jm, submissionId, 'production', {contextPath: tag});
        await jm.list.expectEmpty();

        // An empty "Subject": marked under it alone, nothing sent.
        let add = await jm.list.openAdd();
        await add.okExpectSubjectRequired();
        await expect(add.fieldErrors()).toHaveCount(1);
        await expect(add.form()).toBeVisible();

        // An empty "Message": refused; the subject kept, the boxes as opened.
        await add.subject().fill(QUESTION);
        await add.tick(p.se.name);
        await add.okExpectRefused(TEXT.messageRequired);
        await expect(add.subject()).toHaveValue(QUESTION);
        await add.expectTicked([p.jm.name]);

        // One participant: refused; the subject and the message kept.
        await add.message.type('Is the layout final?');
        await add.okExpectRefused(TEXT.twoParticipants);
        await expect(add.subject()).toHaveValue(QUESTION);
        await expect(add.message.body()).toHaveText(exactText('Is the layout final?'));

        // A subject of spaces.
        await add.subject().fill('   ');
        await add.tick(p.se.name);
        await add.okExpectRefused(TEXT.subjectRequired);

        // Saved after the refusals.
        await add.subject().fill(QUESTION);
        await add.tick(p.se.name);
        await add.okExpectSaved();
        await jm.list.expectNames([QUESTION]);
        expect(jm.prompts.count(), 'the browser asked nothing so far').toBe(0);

        // "Close" on an untouched window.
        add = await jm.list.openAdd();
        await add.close();
        await jm.list.reload();
        await jm.list.expectNames([QUESTION]);
        expect(jm.prompts.count(), '"Close" on an untouched window asks nothing').toBe(0);

        // "Close" and Escape on a changed window, both answered "Cancel".
        add = await jm.list.openAdd();
        await add.subject().fill('Margin note');
        await add.message.type('Please check the margins.');
        await add.tick(p.se.name);
        jm.prompts.dismissNext();
        await add.pressClose();
        await jm.prompts.expectLast(1, {type: 'confirm', message: TEXT.changed});
        const expectAsItWas = async () => {
            await expect(add.subject()).toHaveValue('Margin note');
            await expect(add.message.body()).toHaveText(exactText('Please check the margins.'));
            await add.expectTicked([p.jm.name, p.se.name]);
        };
        await expectAsItWas();
        jm.prompts.dismissNext();
        await add.pressEscape();
        await jm.prompts.expectLast(2, {type: 'confirm', message: TEXT.changed});
        await expectAsItWas();

        // Leaving the page with the changed window: the browser's prompt.
        await jm.prompts.reloadAndStay();
        await expectAsItWas();
        await add.close();
        await jm.prompts.expectLast(4, {type: 'confirm', message: TEXT.changed});
        await jm.list.reload();
        await jm.list.expectNames([QUESTION]);
        expect(jm.prompts.count(), 'the next load shows no prompt').toBe(4);

        // Only "Message" typed: "Close" asks nothing.
        add = await jm.list.openAdd();
        await add.message.type('Is anyone there?');
        await add.close();
        expect(jm.prompts.count(), '"Close" asks nothing for a message alone').toBe(4);

        // The row of a window still open in the Series Editor's browser.
        const se = await listAs(asUser, p.se, submissionId, 'production', {contextPath: tag});
        const seAdd = await se.list.openAdd();
        await jm.list.reload();
        await jm.list.expectNames([QUESTION, TEXT.unsaved]);
        await jm.list.expectRow(TEXT.unsaved, {from: p.se.username});

        // "Cancel" asks nothing and leaves the row; the page stays open.
        await seAdd.subject().fill('Cover question');
        await seAdd.cancel();
        expect(se.prompts.count(), '"Cancel" asks nothing').toBe(0);

        // The "—" row deleted by the Press Manager.
        await jm.list.reload();
        await jm.list.expectNames([QUESTION, TEXT.unsaved]);
        await jm.list.expectStrip(TEXT.unsaved, ['Edit', 'Delete']);
        await (await jm.list.pressDelete(TEXT.unsaved)).ok('delete-query');
        await jm.list.expectNames([QUESTION]);

        // Control: the same window saves once it is filled in.
        await jm.list.addDiscussion({subject: 'Layout answer', message: 'The layout is final.', tick: [p.se.name]});
        await jm.list.expectNames([QUESTION, 'Layout answer']);
    });

    test('S3: predefined messages in the "Add discussion" window', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await seed(ompApi, tag, {decisions: TO_PRODUCTION});

        // The list: blank, then the stage's messages in order.
        const jm = await listAs(asUser, MAYA, submissionId, 'production');
        const add = await jm.list.openAdd();
        await expect(add.templatesLabel()).toBeVisible();
        await add.expectTemplates(PREDEFINED.production);

        // Choosing a message replaces subject and text at once; the tick stays.
        await add.tick(ANA.name);
        await add.subject().fill('Layout check');
        await add.chooseTemplate('Discussion (Production)');
        const DISCUSSION_SUBJECT = `A message regarding ${PRESS_NAME}`;
        await expect(add.subject()).toHaveValue(DISCUSSION_SUBJECT);
        await expect(add.message.body()).toHaveText(exactText(DISCUSSION_TEXT));
        await add.expectTicked([MAYA.name, ANA.name]);
        expect(jm.prompts.count(), 'nothing asked before the text was replaced').toBe(0);

        // The blank line changes nothing.
        await add.chooseBlankTemplate();
        await expect(add.templates().locator('option:checked')).toHaveText(/^\s*$/);
        await expect(add.subject()).toHaveValue(DISCUSSION_SUBJECT);
        await expect(add.message.body()).toHaveText(exactText(DISCUSSION_TEXT));

        // A press's "Index Requested": the recipient's two placeholders stand.
        await add.chooseTemplate('Index Requested');
        await expect(add.message.body()).toHaveText(/^\s*\{\$recipientName\}:/);
        await expect(add.message.body()).toContainText('Username: {$recipientUsername}');

        // A letter: only the recipient's name is left to fill in.
        await add.chooseTemplate('Assign Editor');
        await expect(add.message.body()).toHaveText(/^\s*Dear \{\$recipientName\},/);
        const letter = await add.message.body().innerText();
        expect([...new Set(letter.match(/\{\$\w+\}/g))]).toEqual(['{$recipientName}']);
        expect(letter).toContain(`Submission ${tag}`);
        expect(letter).toContain(ALEX.name);
        expect(letter).toContain(MAYA.name);
        const subject = await add.subject().inputValue();
        expect(subject).not.toBe(DISCUSSION_SUBJECT);
        expect(subject).not.toMatch(/\{\$/);

        // "OK": the email carries the name, the discussion the placeholder.
        await add.okExpectSaved();
        await jm.list.expectNames([subject]);
        const mail = await mailWith(pkpMail, ANA, subject, submissionId, `Dear ${ANA.name},`);
        expect(mailText(mail).startsWith(`Dear ${ANA.name},`), 'the email opens with the recipient\'s name').toBe(true);
        const win = await jm.list.openDiscussion(subject);
        await expect(win.messages()).toHaveCount(1);
        await expect(win.note(win.messages().first())).toHaveText(/^\s*Dear \{\$recipientName\},/);

        // Control: the Author's window has the fields and no drop-down.
        const au = await listAs(asUser, ALEX, submissionId, 'production', {author: true});
        const auAdd = await au.list.openAdd();
        await expect(auAdd.participantLabels().first()).toBeVisible();
        await expect(auAdd.subject()).toBeVisible();
        await expect(auAdd.message.body()).toBeVisible();
        await expect(auAdd.files.heading()).toBeVisible();
        await expect(auAdd.templates()).toHaveCount(0);
        await expect(auAdd.templatesLabel()).toHaveCount(0);
    });

    test('S4: a discussion has no due date, no owner and nothing to start', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const SUBJECT = 'Update the references';
        const {submissionId} = await seed(ompApi, tag, {
            decisions: TO_PRODUCTION,
            tasks: [{title: SUBJECT, creator: MAYA.username, participants: [MAYA.username, ANA.username]}],
        });

        // The list: its five columns; the strip offers "Edit" and "Delete" alone.
        const jm = await listAs(asUser, MAYA, submissionId, 'production');
        await expect(jm.list.columnHeads()).toHaveText(TEXT.columns.map(exactText));
        await jm.list.expectStrip(SUBJECT, ['Edit', 'Delete']);

        // "Add discussion": the participants, the messages, the two fields, the files, and no other field.
        const FIELDS = ['users[]', 'template', 'subject', 'comment'];
        const add = await jm.list.openAdd();
        await expect(add.files.heading()).toBeVisible();
        expect(await add.controlNames()).toEqual(FIELDS);
        await add.close();

        // "Update discussion": the same.
        const edit = await jm.list.openEdit(SUBJECT);
        await expect(edit.files.heading()).toBeVisible();
        expect(await edit.controlNames()).toEqual(FIELDS);
        await edit.close();

        // The discussion's window: no control to start or complete anything.
        const se = await listAs(asUser, ANA, submissionId, 'production');
        const win = await se.list.openDiscussion(SUBJECT);
        await expect(win.participants()).toHaveCount(2);
        await expect(win.messages()).toHaveCount(1);
        await expect(win.addMessageLink()).toBeVisible();
        expect(await win.controls()).toEqual(['Edit', 'Add Message']);

        // Control: "Closed" is the one state it has.
        await win.close();
        await se.list.expectRow(SUBJECT, {closed: false});
        await se.list.setClosed(SUBJECT, true);
        await se.list.reload();
        await se.list.expectRow(SUBJECT, {closed: true});
    });

    test('S5: close and reopen a discussion', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const title = `Submission ${tag}`;
        const COVER = 'Cover image';
        const SECOND = 'Second thread';
        const NOTE = 'A note while the discussion is closed.';
        const CHANGE = 'One more change to the cover.';
        const both = [MAYA.username, ANA.username];
        const {submissionId} = await seed(ompApi, tag, {
            decisions: TO_PRODUCTION,
            tasks: [
                {title: COVER, creator: MAYA.username, participants: both},
                {title: SECOND, creator: MAYA.username, participants: both},
            ],
        });

        // Closed from the row: nothing asks, the row keeps its place.
        const jm = await listAs(asUser, MAYA, submissionId, 'production');
        await jm.list.expectNames([COVER, SECOND]);
        await jm.list.setClosed(COVER, true);
        await jm.list.reload();
        await jm.list.expectNames([COVER, SECOND]);
        await jm.list.expectRow(COVER, {closed: true});
        await jm.list.expectRow(SECOND, {closed: false});

        // The closed discussion: the same strip, the same window, no word that it is closed.
        await jm.list.expectStrip(COVER, ['Edit', 'Delete']);
        const win = await jm.list.openDiscussion(COVER);
        await expect(win.addMessageLink()).toBeVisible();
        await expect(win.container()).not.toContainText(/closed/i);

        // The first writer's own reply leaves it closed.
        let reply = await win.addMessage();
        await reply.message.type(NOTE);
        await reply.okExpectSaved();
        await jm.list.expectRow(COVER, {replies: 1, closed: true});
        const noteRow = `${MAYA.name} replied to ${COVER}: ${NOTE}`;
        expect(await taskSentences(asUser, ANA, title)).toContain(noteRow);

        // Another participant's reply reopens it.
        const se = await listAs(asUser, ANA, submissionId, 'production');
        reply = await (await se.list.openDiscussion(COVER)).addMessage();
        await reply.message.type(CHANGE);
        await reply.okExpectSaved();
        await se.list.expectRow(COVER, {replies: 2, closed: false});
        await mailWith(pkpMail, MAYA, `Re: ${COVER}`, submissionId, CHANGE);
        const seRows = await taskSentences(asUser, ANA, title);
        expect(seRows.some((s) => s.startsWith(`${MAYA.name} started a discussion: ${SECOND}:`)), 'control: the other row').toBe(true);
        expect(seRows.filter((s) => s.includes(`replied to ${COVER}`))).toEqual([]);

        // Closed and reopened from the row.
        await jm.list.reload();
        await jm.list.setClosed(COVER, true);
        await jm.list.setClosed(COVER, false);
        await jm.list.reload();
        await jm.list.expectRow(COVER, {closed: false});
        expect(jm.prompts.count(), 'closing and reopening asked nothing').toBe(0);

        // The Series Editor closes the other one.
        await se.list.setClosed(SECOND, true);
        await se.list.reload();
        await se.list.expectRow(SECOND, {closed: true});

        // Control: one email about "Cover image", the reply; none about "Second thread".
        await mailWith(pkpMail, ANA, `Re: ${COVER}`, submissionId, NOTE);
        expect(await mailsAbout(pkpMail, ANA, `Re: ${COVER}`, submissionId)).toHaveLength(1);
        expect(await mailsAbout(pkpMail, ANA, COVER, submissionId)).toHaveLength(0);
        for (const person of [ANA, MAYA]) {
            for (const subject of [SECOND, `Re: ${SECOND}`]) {
                expect(await mailsAbout(pkpMail, person, subject, submissionId), `${person.username}: "${subject}"`).toHaveLength(0);
            }
        }
    });

    test('S6: edit a discussion, leave it, order the list, delete it', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s6', testInfo);
        const title = `Submission ${tag}`;
        const PROOF = 'Proof corrections';
        const FINAL = 'Final proof corrections';
        const FIGURES = 'Figure check';
        const FINAL_TEXT = 'Please send your final corrections.';
        const FIGURES_TEXT = 'Please check figures 2 and 3.';
        const {submissionId} = await seed(ompApi, tag, {
            decisions: TO_PRODUCTION,
            tasks: [
                {
                    title: PROOF,
                    creator: MAYA.username,
                    participants: [MAYA.username, ANA.username, ALEX.username],
                    message: 'Please send your corrections.',
                },
            ],
        });
        const jm = await pageFor(asUser, MAYA);
        const list = new DiscussionList(jm.page, PRESS, {heading: HEADING.production});
        // The given's second discussion: the panel's "Notify" to the second Series Editor.
        const participants = new ParticipantsPanel(jm.page, PRESS);
        await participants.goto(submissionId, {menuKey: MENU_KEY.production});
        const notify = await participants.openNotify(OMAR.name);
        await notify.typeMessage('Please check the figures.');
        await notify.send();
        await list.gotoEditorial(submissionId, MENU_KEY.production);
        await expect(list.rows()).toHaveCount(2);
        const notified = flat(await list.nameLinks().nth(1).innerText());

        // The row's strip.
        await list.expectStrip(PROOF, ['Edit', 'Delete']);
        await list.expectDeleteRed(PROOF);
        const fromBefore = flat(await list.cell(PROOF, 'From').innerText());

        // "Edit": the discussion as it stands.
        let edit = await list.openEdit(PROOF);
        await edit.expectTicked([MAYA.name, ANA.name, ALEX.name]);
        await expect(edit.participantBox(OMAR.name)).not.toBeChecked();
        await expect(edit.subject()).toHaveValue(PROOF);
        await expect(edit.message.body()).toHaveText(exactText('Please send your corrections.'));

        // "Upload File", then the edit saved.
        await uploadStepByStep(edit.files, PNG);
        await edit.subject().fill(FINAL);
        await edit.message.type(FINAL_TEXT);
        await edit.tick(OMAR.name);
        await edit.untick(ALEX.name);
        await edit.okExpectSaved();
        await list.expectNames([FINAL, notified]);
        await expect(list.cell(FINAL, 'From')).toHaveText(byLine(MAYA.username));
        expect(flat(await list.cell(FINAL, 'From').innerText())).toBe(fromBefore);

        // Who is told: the newly added Series Editor, with the file.
        const told = await mailWith(pkpMail, OMAR, FINAL, submissionId, FINAL_TEXT);
        expect(attachmentNames(told)).toEqual([PNG]);

        // The discussion's window.
        const person = (p) => [p.name, p.username];
        let win = await list.openDiscussion(FINAL);
        await win.expectParticipants([MAYA, ANA, OMAR].map(person));
        const first = win.messages().first();
        await expect(first).toContainText(FINAL_TEXT);
        await expect(win.fileLinks(first)).toHaveText([exactText(PNG)]);
        await expectDownloadOf(await win.download(first, PNG), PNG);

        // "More Information" on the attached file.
        edit = await win.edit();
        await edit.files.expectFileStrip(PNG);
        await (await edit.files.openMoreInformation(PNG)).close();
        await edit.close();
        await win.close();

        // The Author's list no longer shows it.
        const au = await listAs(asUser, ALEX, submissionId, 'production', {author: true});
        await au.list.expectEmpty();

        // The second Series Editor's open window: no "Leave Discussion", a reply begun.
        const omar = await listAs(asUser, OMAR, submissionId, 'production');
        const omarWin = await omar.list.openDiscussion(FINAL);
        await expect(omarWin.participants()).toHaveCount(3);
        await expect(omarWin.addMessageLink()).toBeVisible();
        await expect(omarWin.leaveLink()).toBeHidden();
        const refused = await omarWin.addMessage();
        await refused.message.type('No corrections from me.');

        // Taken off meanwhile.
        win = await list.openDiscussion(FINAL);
        edit = await win.edit();
        await edit.untick(OMAR.name);
        await edit.okExpectSaved();
        await win.expectParticipants([MAYA, ANA].map(person));

        // The reply refused by an alert; the window and the text stay.
        const boxes = omar.prompts.count();
        await refused.pressOk();
        await omar.prompts.expectLast(boxes + 1, {type: 'alert', message: TEXT.noPermission});
        await expect(omarWin.container()).toBeVisible();
        await expect(refused.message.body()).toHaveText(exactText('No corrections from me.'));
        await omar.list.reload();
        await omar.list.expectNames([notified]);

        // Nothing saved.
        await win.close();
        win = await list.openDiscussion(FINAL);
        await expect(win.messageRow(FINAL_TEXT)).toHaveCount(1);
        await expect(win.messageRow('No corrections from me.')).toHaveCount(0);
        await win.close();

        // The discussion "Notify" opened, edited.
        await list.reload();
        await list.expectRow(notified, {from: MAYA.username});
        edit = await list.openEdit(notified);
        await expect(edit.message.body()).toContainText('Please check the figures.');
        await edit.subject().fill(FIGURES);
        await edit.message.type(FIGURES_TEXT);
        await edit.tick(ANA.name);
        await edit.okExpectSaved();
        win = await list.openDiscussion(FIGURES);
        await win.expectParticipants([MAYA, ANA, OMAR].map(person));
        await expect(win.messages()).toHaveCount(1);
        await expect(win.note(win.messages().first())).toHaveText(exactText(FIGURES_TEXT));

        // "Leave Discussion", offered with three participants and not with two.
        await (await win.pressLeave()).ok('leave-query');
        await win.expectClosed();
        await list.expectNames([FINAL, FIGURES]);
        win = await list.openDiscussion(FIGURES);
        await win.expectParticipants([ANA, OMAR].map(person));
        await win.close();
        win = await list.openDiscussion(FINAL);
        await win.expectParticipants([MAYA, ANA].map(person));
        await expect(win.addMessageLink()).toBeVisible();
        await expect(win.leaveLink()).toBeHidden();
        await win.close();

        // "Order": the new order holds after a reload.
        await list.startOrdering();
        await list.drag(FIGURES, FINAL);
        await list.finishOrdering();
        await list.reload();
        await list.expectNames([FIGURES, FINAL]);

        // The first Series Editor's list: the same order, and "Cancel ordering".
        const ana = await listAs(asUser, ANA, submissionId, 'production');
        await ana.list.expectNames([FIGURES, FINAL]);
        await expect(ana.list.orderLink()).toBeVisible();
        await ana.list.startOrdering();
        await ana.list.drag(FIGURES, FINAL);
        await ana.list.expectNames([FINAL, FIGURES]);
        await ana.list.cancelOrdering();
        await ana.list.expectNames([FIGURES, FINAL]);

        // "Delete": "Cancel" keeps the row, "OK" removes it.
        const proofRow = `${MAYA.name} started a discussion: ${PROOF}:`;
        await (await list.pressDelete(FINAL)).cancel();
        await list.expectNames([FIGURES, FINAL]);
        await (await list.pressDelete(FINAL)).ok('delete-query');
        await list.expectNames([FIGURES]);
        await list.reload();
        await list.expectNames([FIGURES]);

        // Deleted since the first Series Editor's list loaded.
        await ana.list.openDeleted(FINAL);
        const anaRows = await taskSentences(asUser, ANA, title);
        expect(anaRows.some((s) => s.includes(FIGURES)), 'control: the row of the discussion that stays').toBe(true);
        expect(anaRows.filter((s) => s.startsWith(proofRow) || s.includes(FINAL))).toEqual([]);

        // Control: the edit told only the newly added participant.
        expect(await mailsAbout(pkpMail, OMAR, FINAL, submissionId)).toHaveLength(1);
        expect(await mailsAbout(pkpMail, ANA, FINAL, submissionId)).toHaveLength(0);
        expect(await mailsAbout(pkpMail, ALEX, FINAL, submissionId)).toHaveLength(0);
    });

    test('S7: the Author\'s discussions', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const QUERIES = 'Proof queries';
        const EDITORIAL = 'Editorial notes';
        const FIGURE = 'Figure 3';
        const CORRECTED = 'Figure 3 corrected';
        const FIGURE_TEXT = 'Here is the corrected figure 3.';
        const THANKS = 'Thank you, the figure is in.';
        const p = await seedPress(ompApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            st: ['Tess', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ompApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: asEditors(p.se, p.st),
            decisions: TO_PRODUCTION,
            tasks: [
                {title: QUERIES, creator: p.se.username, participants: [p.se.username, p.au.username]},
                {title: EDITORIAL, creator: p.jm.username, participants: [p.jm.username, p.se.username]},
            ],
        });

        // The Author's list: their discussion alone, no arrow, a greyed box.
        const au = await listAs(asUser, p.au, submissionId, 'production', {contextPath: tag, author: true});
        await au.list.expectNames([QUERIES]);
        await expect(au.list.arrow(QUERIES)).toHaveCount(0);
        await expect(au.list.closedBox(QUERIES)).toBeDisabled();

        // The reply.
        let win = await au.list.openDiscussion(QUERIES);
        await expect(win.participants()).toHaveCount(2);
        await expect(win.editLink()).toHaveCount(0);
        let reply = await win.addMessage();
        await reply.files.expectOffers(['Search', 'Upload File']);
        await reply.message.type('The proofs look fine.');
        await reply.okExpectSaved();
        await au.list.expectRow(QUERIES, {lastReply: p.au.username, replies: 1});
        await mailWith(pkpMail, p.se, `Re: ${QUERIES}`, submissionId, 'The proofs look fine.');

        // Who the Author is offered.
        const add = await au.list.openAdd();
        await add.expectParticipants([as(p.au, AUTHOR), as(p.se, SERIES_EDITOR), as(p.st, SERIES_EDITOR)]);
        await add.expectTicked([p.au.name]);
        await expect(add.templates()).toHaveCount(0);
        await expect(add.timeLine()).toHaveText(exactText('You can update this discussion for 59 minutes.'));

        // One other person alone is refused; the boxes go back.
        await add.subject().fill(FIGURE);
        await add.message.type(FIGURE_TEXT);
        await add.untick(p.au.name);
        await add.tick(p.se.name);
        await add.okExpectRefused(TEXT.twoParticipants);
        await add.expectTicked([p.au.name]);

        // Saved with an uploaded file.
        await add.tick(p.se.name);
        await uploadStepByStep(add.files, PNG);
        await add.okExpectSaved();
        await au.list.expectRow(FIGURE, {from: p.au.username});
        win = await au.list.openDiscussion(FIGURE);
        const first = win.messages().first();
        await expect(first).toContainText(FIGURE_TEXT);
        await expect(win.fileLinks(first)).toHaveText([exactText(PNG)]);
        await expectDownloadOf(await win.download(first, PNG), PNG);
        await win.close();

        // The Series Editor's email; none to the Author.
        const figureMail = await mailWith(pkpMail, p.se, FIGURE, submissionId, FIGURE_TEXT);
        expect(figureMail.From.Name).toBe(p.au.name);
        expect(attachmentNames(figureMail)).toEqual([PNG]);
        expect(await mailsAbout(pkpMail, p.au, FIGURE, submissionId)).toHaveLength(0);

        // The Author's own row, edited within the hour.
        await au.list.expectStrip(FIGURE, ['Edit']);
        await expect(au.list.closedBox(FIGURE)).toBeDisabled();
        let edit = await au.list.openEdit(FIGURE);
        await expect(edit.timeLine()).toBeVisible();
        await expect(edit.files.row(PNG)).toHaveCount(1);
        await edit.subject().fill(CORRECTED);
        await edit.okExpectSaved();
        await au.list.expectNames([QUERIES, CORRECTED]);
        win = await au.list.openDiscussion(CORRECTED);
        await expect(win.fileLinks(win.messages().first())).toHaveText([exactText(PNG)]);
        await win.close();

        // The Press Manager, not a participant, becomes one by replying.
        const jm = await listAs(asUser, p.jm, submissionId, 'production', {contextPath: tag});
        await jm.list.expectNames([QUERIES, EDITORIAL, CORRECTED]);
        const person = (x) => [x.name, x.username];
        win = await jm.list.openDiscussion(CORRECTED);
        await win.expectParticipants([p.au, p.se].map(person));
        reply = await win.addMessage();
        const select = await reply.files.openSelect();
        await expect(select.box(PNG)).toBeChecked();
        await select.box(PNG).uncheck();
        await select.ok();
        await reply.message.type(THANKS);
        await reply.okExpectSaved();
        win = await jm.list.openDiscussion(CORRECTED);
        await win.expectParticipants([p.au, p.se, p.jm].map(person));
        await expect(win.messageRow(THANKS)).toHaveCount(1);
        await expect(win.fileLinks(win.messages().first())).toHaveCount(1);
        await expect(win.fileLinks(win.messageRow(THANKS))).toHaveCount(0);
        for (const person of [p.au, p.se]) {
            await mailWith(pkpMail, person, `Re: ${CORRECTED}`, submissionId, THANKS);
        }

        // The replies the Author may delete: their own.
        await au.list.reload();
        win = await au.list.openDiscussion(CORRECTED);
        await expect(win.messageRow(THANKS)).toHaveCount(1);
        await expect(win.arrow(win.messageRow(THANKS))).toHaveCount(0);
        await win.close();
        win = await au.list.openDiscussion(QUERIES);
        await win.expectStrip(win.messageRow('The proofs look fine.'), ['Delete']);
        await win.close();

        // The file deleted under "Edit", the window left with "Close".
        edit = await au.list.openEdit(CORRECTED);
        await edit.files.deleteFile(PNG);
        await edit.close();
        win = await au.list.openDiscussion(CORRECTED);
        await expect(win.messages().first()).toContainText(FIGURE_TEXT);
        await expect(win.fileLinks(win.messages().first())).toHaveCount(0);
        await win.close();

        // A discussion without its writer.
        await au.list.addDiscussion({
            subject: 'Corrections list',
            message: 'The corrections are in the text.',
            untick: [p.au.name],
            tick: [p.se.name, p.st.name],
        });
        await au.list.expectNames([QUERIES, CORRECTED]);
        await jm.list.reload();
        // Control: the Press Manager's list also shows "Editorial notes".
        await jm.list.expectNames([QUERIES, EDITORIAL, CORRECTED, 'Corrections list']);
        await jm.list.expectRow('Corrections list', {from: p.au.username});
    });

    test('S8: the predefined messages are the journal\'s emails', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const PRODUCTION_EMAIL = 'Discussion (Production)';
        const QUESTION = 'A production question';
        const p = await seedPress(ompApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ompApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: asEditors(p.se),
            decisions: TO_PRODUCTION,
        });

        // Settings › Workflow: no tab about tasks or discussions; "Emails" leads to "Manage Emails".
        const jm = await pageFor(asUser, p.jm);
        const settings = new WorkflowEmailsSettingsPage(jm.page, tag);
        await settings.goto();
        await expect(settings.tab('Emails')).toBeVisible();
        await expect(jm.page.getByRole('tab', {name: /task|discussion/i})).toHaveCount(0);
        const manage = await settings.openManageEmails();
        await expect(manage.pageHeading()).toBeVisible();

        // The stage's email and its window.
        const listed = (await manage.rowsRead()).find((row) => row.name === PRODUCTION_EMAIL);
        expect(listed && listed.description).toBe(
            'This email is sent when a discussion is created or replied to in the production stage.'
        );
        const win = await manage.openMailable(PRODUCTION_EMAIL);
        await expect(manage.templateRow(win, PRODUCTION_EMAIL)).toHaveCount(1);
        await expect(manage.templateRow(win, 'Assign Editor')).toHaveCount(1);

        // One edited.
        await manage.openTemplate(win, PRODUCTION_EMAIL);
        await manage.subjectBox().fill(QUESTION);
        await manage.typeBody('Please write your question here.');
        await manage.saveTemplate();

        // One added.
        await manage.openAddTemplate(win);
        await manage.nameBox().fill('Proof check');
        await manage.subjectBox().fill('Final proof check');
        await manage.typeBody('Please check the proofs.');
        await manage.saveTemplate();
        await expect(manage.templateRow(win, 'Proof check')).toHaveCount(1);

        // One removed.
        await manage.rowButton(manage.templateRow(win, 'Assign Editor'), 'Remove').click();
        await manage.confirmationButton('Remove Template', 'Remove Template').click();
        await expect(manage.templateRow(win, 'Assign Editor')).toHaveCount(0);
        await expect(manage.templateRow(win, 'Proof check')).toHaveCount(1);

        // The Series Editor's window.
        const se = await listAs(asUser, p.se, submissionId, 'production', {contextPath: tag});
        const add = await se.list.openAdd();
        const offered = await add.templates().locator('option').allInnerTexts();
        expect(offered.map(flat)).toEqual(expect.arrayContaining([PRODUCTION_EMAIL, 'Proof check']));
        expect(offered.map(flat)).not.toContain('Assign Editor');
        await add.chooseTemplate(PRODUCTION_EMAIL);
        await expect(add.subject()).toHaveValue(QUESTION);
        await expect(add.message.body()).toHaveText(exactText('Please write your question here.'));
        await add.chooseTemplate('Proof check');
        await expect(add.subject()).toHaveValue('Final proof check');
        await expect(add.message.body()).toHaveText(exactText('Please check the proofs.'));
        await add.tick(p.au.name);
        await add.okExpectSaved();
        await se.list.expectNames(['Final proof check']);

        // The Author's window has no drop-down.
        const au = await listAs(asUser, p.au, submissionId, 'production', {contextPath: tag, author: true});
        const auAdd = await au.list.openAdd();
        await expect(auAdd.subject()).toBeVisible();
        await expect(auAdd.templates()).toHaveCount(0);
        await auAdd.close();

        // In "Update discussion", left with "Close" and the question's "OK".
        const list = new DiscussionList(jm.page, tag, {heading: HEADING.production});
        await list.gotoEditorial(submissionId, MENU_KEY.production);
        const edit = await list.openEdit('Final proof check');
        await expect(edit.templates().locator('option:checked')).toHaveText(/^\s*$/);
        await expect(edit.templates().locator('option').filter({hasText: exactText('Proof check')})).toHaveCount(1);
        await edit.chooseTemplate(PRODUCTION_EMAIL);
        await expect(edit.subject()).toHaveValue(QUESTION);
        const boxes = jm.prompts.count();
        await edit.close();
        await jm.prompts.expectLast(boxes + 1, {type: 'confirm', message: TEXT.changed});
        await list.expectNames(['Final proof check']);

        // The Series Editor refused at the address of "Manage Emails".
        const refused = await pageFor(asUser, p.se);
        await refused.page.goto(manage.url());
        await expect(refused.page.getByText('The current role does not have access to this operation.')).toBeVisible();
        await expect(refused.page.getByRole('heading', {name: 'Manage Emails', exact: true})).toHaveCount(0);

        // Control: the Press Manager at the same address.
        await manage.goto();
        await expect(manage.pageHeading()).toBeVisible();
        await expect(manage.mailableRow(PRODUCTION_EMAIL)).toHaveCount(1);
    });

    test('S9: nothing opens a discussion by itself', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s9', testInfo);
        const {submissionId} = await seed(ompApi, tag);

        // The submission arrives.
        const jm = await listAs(asUser, MAYA, submissionId, 'submission');
        await jm.list.expectEmpty();

        // On to External Review, Copyediting and Production: each list is empty.
        const listOn = async (stage, headingText) => {
            const list = new DiscussionList(jm.page, PRESS, {heading: HEADING[stage]});
            await openEditorial(jm.page, PRESS, submissionId);
            await expect(jm.page.getByRole('heading', {name: `Workflow: ${headingText}`, exact: true})).toBeVisible();
            await list.expectOpen();
            await list.expectEmpty();
            return list;
        };
        await decide(jm.page, submissionId, 'Send to External Review');
        await listOn('review', 'External Review (Round 1)');
        await decide(jm.page, submissionId, 'Accept Submission');
        await listOn('copyediting', 'Copyediting');
        await decide(jm.page, submissionId, 'Send To Production');
        const production = await listOn('production', 'Production');

        // The Series Editor's list.
        const se = await listAs(asUser, ANA, submissionId, 'production');
        await se.list.expectEmpty();

        // Control: a discussion is there once a person opens it.
        await production.addDiscussion({subject: 'Layout question', message: 'Is the layout final?', tick: [ANA.name]});
        await production.expectNames(['Layout question']);
        await se.list.reload();
        await se.list.expectNames(['Layout question']);
    });

    test('S10: the Copyeditor\'s discussions', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s10', testInfo);
        const COPYEDIT = 'Copyedit the manuscript';
        const EDITORIAL = 'Editorial notes';
        const DONE = 'Copyedits done; my notes are attached.';
        const {submissionId} = await seed(ompApi, tag, {
            decisions: TO_COPYEDITING,
            participants: [{username: CARLA.username, role: 'copyeditor'}],
            tasks: [
                {title: COPYEDIT, creator: MAYA.username, participants: [MAYA.username, CARLA.username]},
                {title: EDITORIAL, creator: MAYA.username, participants: [MAYA.username, ANA.username]},
            ],
        });

        // The Copyeditor's list: their discussion alone, no arrow, a box they can tick.
        const ce = await listAs(asUser, CARLA, submissionId, 'copyediting');
        await ce.list.expectNames([COPYEDIT]);
        await expect(ce.list.arrow(COPYEDIT)).toHaveCount(0);
        await expect(ce.list.closedBox(COPYEDIT)).toBeEnabled();

        // A reply with two files.
        let win = await ce.list.openDiscussion(COPYEDIT);
        await expect(win.participants()).toHaveCount(2);
        await expect(win.editLink()).toHaveCount(0);
        const reply = await win.addMessage();
        await reply.files.expectOffers(['Search', 'Upload File', 'Select Files']);
        await uploadStepByStep(reply.files, NOTES);
        await uploadStepByStep(reply.files, PNG, {askedRevision: true});
        await reply.message.type(DONE);
        await reply.okExpectSaved();
        await ce.list.expectRow(COPYEDIT, {replies: 1});
        win = await ce.list.openDiscussion(COPYEDIT);
        const links = win.fileLinks(win.messageRow(DONE));
        await expect(links).toHaveCount(2);
        await expect(win.fileLink(win.messageRow(DONE), NOTES)).toHaveCount(1);
        await expect(win.fileLink(win.messageRow(DONE), PNG)).toHaveCount(1);
        await win.close();

        // Closed by the Copyeditor.
        await ce.list.setClosed(COPYEDIT, true);
        expect(ce.prompts.count(), 'closing asks nothing').toBe(0);
        await ce.list.reload();
        await ce.list.expectRow(COPYEDIT, {closed: true});

        // The Copyeditor's own discussion.
        const add = await ce.list.openAdd();
        await add.expectTemplates(PREDEFINED.copyediting);
        await expect(add.timeLine()).toHaveText(exactText('You can update this discussion for 59 minutes.'));
        await add.subject().fill('Style question');
        await add.message.type('Which style guide applies?');
        await add.tick(ANA.name);
        await add.okExpectSaved();
        await ce.list.expectStrip('Style question', ['Edit']);
        const edit = await ce.list.openEdit('Style question');
        await edit.subject().fill('Style guide question');
        await edit.okExpectSaved();
        await ce.list.expectNames([COPYEDIT, 'Style guide question']);

        // The Press Manager's side; control: "Editorial notes" in this list.
        const jm = await listAs(asUser, MAYA, submissionId, 'copyediting');
        await jm.list.expectNames([COPYEDIT, EDITORIAL, 'Style guide question']);
        await jm.list.expectRow(COPYEDIT, {closed: true});
        const mail = await mailWith(pkpMail, MAYA, `Re: ${COPYEDIT}`, submissionId, DONE);
        expect(mail.From.Name).toBe(CARLA.name);
        expect(attachmentNames(mail)).toEqual([NOTES, PNG].sort());
    });

    test('S11: reviewers and the Author on a review stage', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        const QUESTION = 'Question for the reviewer';
        const LOOK = 'Please look again at figure 2.';
        const FINE = 'Figure 2 is fine now.';
        const p = await seedPress(ompApi, tag, {
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
            ra: ['Rhea', 'Firstone', ['externalReviewer']],
            rb: ['Rory', 'Secondone', ['externalReviewer']],
            rc: ['Rita', 'Thirdone', ['externalReviewer']],
        });
        const seeded = await seed(ompApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: asEditors(p.se),
            decisions: ['sendExternalReview'],
            reviewRounds: [
                {
                    reviewers: [
                        {username: p.ra.username, status: 'accepted'},
                        {username: p.rb.username, status: 'accepted'},
                        {username: p.rc.username, status: 'invited'},
                    ],
                },
            ],
        });
        const {submissionId} = seeded;
        const menuKey = reviewKey(seeded.reviewRounds[0]);

        // Who the Series Editor is offered.
        const se = await listAs(asUser, p.se, submissionId, 'review', {contextPath: tag, menuKey});
        let add = await se.list.openAdd();
        await add.expectParticipants([
            as(p.se, SERIES_EDITOR),
            as(p.au, AUTHOR),
            ...[p.ra, p.rb, p.rc].map((r) => as(r, ANONYMOUS_REVIEWER)),
        ]);
        await add.expectTicked([p.se.name]);
        await add.expectTemplates(PREDEFINED.review);

        // Two reviewers, then a reviewer with the Author: the same refusal.
        await add.subject().fill(QUESTION);
        await add.message.type(LOOK);
        await add.tick(p.ra.name, p.rb.name);
        await add.okExpectRefused(TEXT.anonymity);
        await add.expectTicked([p.se.name]);
        await expect(add.refusal(TEXT.anonymity)).toBeHidden({timeout: 30_000});
        await add.tick(p.ra.name, p.au.name);
        await add.okExpectRefused(TEXT.anonymity);

        // Saved with one reviewer.
        await add.tick(p.ra.name);
        await add.okExpectSaved();
        await se.list.expectNames([QUESTION]);
        await se.list.expectRow(QUESTION, {from: p.se.username});

        // A reviewer unassigned has no box.
        const modal = await openEditorial(se.page, tag, submissionId);
        await unassignReviewer(se.page, reviewerRow(modal, p.rc.name));
        await se.list.gotoEditorial(submissionId, menuKey);
        add = await se.list.openAdd();
        await add.expectParticipants([
            as(p.se, SERIES_EDITOR),
            as(p.au, AUTHOR),
            ...[p.ra, p.rb].map((r) => as(r, ANONYMOUS_REVIEWER)),
        ]);
        await add.close();

        // The Reviewer's email: no author's name in its last line.
        const mail = await mailWith(pkpMail, p.ra, QUESTION, submissionId, LOOK);
        expect(mailText(mail)).toBe(
            `${LOOK} — Reply to this comment at #${submissionId} or unsubscribe from emails sent by Press ${tag}.`
        );

        // The Reviewer's list at step 3 and their reply.
        const ra = await reviewFormAs(asUser, p.ra, submissionId, tag);
        await ra.list.expectOpen();
        await ra.list.expectNames([QUESTION]);
        await expect(ra.list.arrow(QUESTION)).toHaveCount(0);
        await expect(ra.list.closedBox(QUESTION)).toBeDisabled();
        const reply = await (await ra.list.openDiscussion(QUESTION)).addMessage();
        await reply.files.expectOffers(['Search', 'Upload File']);
        await reply.message.type(FINE);
        await reply.okExpectSaved();
        await mailWith(pkpMail, p.se, `Re: ${QUESTION}`, submissionId, FINE);

        // Who the Reviewer is offered.
        const raAdd = await ra.list.openAdd();
        await expect(raAdd.participantLabels()).toHaveCount(2);
        await expect(raAdd.participantBox(p.ra.name)).toBeChecked();
        await expect(raAdd.participantBox(p.se.name)).not.toBeChecked();
        await expect(raAdd.templates()).toHaveCount(0);

        // The Author on the review stage.
        const au = await listAs(asUser, p.au, submissionId, 'review', {contextPath: tag, menuKey, author: true});
        await au.list.expectEmpty();
        const auAdd = await au.list.openAdd();
        await auAdd.expectParticipants([as(p.au, AUTHOR), as(p.se, SERIES_EDITOR)]);

        // A second round still holds the first round's discussion.
        await createNewReviewRound(se.page, await openEditorial(se.page, tag, submissionId));
        await openEditorial(se.page, tag, submissionId);
        await expect(
            se.page.getByRole('heading', {name: 'Workflow: External Review (Round 2)', exact: true})
        ).toBeVisible({timeout: 30_000});
        await se.list.expectOpen();
        await se.list.expectNames([QUESTION]);

        // An "Open" review: the Series Editor is offered all three.
        const openTag = makeTag('s11o', testInfo);
        const o = await seedPress(
            ompApi,
            openTag,
            {
                se: ['Sam', 'Section', ['sectionEditor']],
                au: ['Ava', 'Author', ['author']],
                ra: ['Rhea', 'Accepted', ['externalReviewer']],
                rw: ['Rory', 'Waiting', ['externalReviewer']],
                rd: ['Rita', 'Declined', ['externalReviewer']],
            },
            {review: {defaultReviewMode: 'open'}}
        );
        const open = await seed(ompApi, openTag, {
            context: openTag,
            submitter: o.au.username,
            participants: asEditors(o.se),
            decisions: ['sendExternalReview'],
            reviewRounds: [
                {
                    reviewers: [
                        {username: o.ra.username, status: 'accepted'},
                        {username: o.rw.username, status: 'invited'},
                        {username: o.rd.username, status: 'declined'},
                    ],
                },
            ],
        });
        const openStage = {contextPath: openTag, menuKey: reviewKey(open.reviewRounds[0])};
        const ose = await listAs(asUser, o.se, open.submissionId, 'review', openStage);
        add = await ose.list.openAdd();
        await add.expectParticipants([
            as(o.se, SERIES_EDITOR),
            as(o.au, AUTHOR),
            ...[o.ra, o.rw, o.rd].map((r) => as(r, OPEN_REVIEWER)),
        ]);
        await add.close();

        // The Author's discussion with the reviewer who accepted; the control
        // of the anonymous review's Author, who was offered none.
        const oau = await listAs(asUser, o.au, open.submissionId, 'review', {...openStage, author: true});
        add = await oau.list.openAdd();
        await add.expectParticipants([as(o.au, AUTHOR), as(o.se, SERIES_EDITOR), as(o.ra, OPEN_REVIEWER)]);
        await add.subject().fill('About point 3');
        await add.message.type('Could you say more about point 3?');
        await add.tick(o.ra.name);
        await add.okExpectSaved();
        await oau.list.expectNames(['About point 3']);
        const ora = await reviewFormAs(asUser, o.ra, open.submissionId, openTag);
        await ora.list.expectOpen();
        await ora.list.expectNames(['About point 3']);
    });

    test('S12: a press\'s two review stages', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s12', testInfo);
        const CHAPTERS = 'Chapter order';
        const COVER = 'Cover question';
        const p = await seedPress(ompApi, tag, {
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
            ri: ['Ines', 'Internalone', ['internalReviewer']],
            re: ['Xenia', 'Externalone', ['externalReviewer']],
        });
        const base = {context: tag, submitter: p.au.username, participants: asEditors(p.se)};
        const accepted = (person) => [{username: person.username, status: 'accepted'}];
        const internal = await seed(ompApi, `${tag}a`, {
            ...base,
            decisions: ['sendInternalReview'],
            reviewRounds: [{stage: 'internal', reviewers: accepted(p.ri)}],
            tasks: [{title: CHAPTERS, creator: p.se.username, participants: [p.se.username, p.ri.username]}],
        });
        const external = await seed(ompApi, `${tag}b`, {
            ...base,
            decisions: ['sendInternalReview', 'sendExternalReview'],
            reviewRounds: [
                {stage: 'internal', reviewers: accepted(p.ri)},
                {stage: 'external', reviewers: accepted(p.re)},
            ],
        });

        // The Internal Review's list once the review is in, and a reply on it.
        const ri = await reviewFormAs(asUser, p.ri, internal.submissionId, tag);
        await ri.wizard.typeComments('The chapters are in good shape.');
        await ri.wizard.submitReview();
        await ri.wizard.expectCompleted();
        await ri.wizard.goto(internal.submissionId);
        await ri.wizard.expectCompleted();
        await ri.list.expectOpen();
        await ri.list.expectNames([CHAPTERS]);
        const reply = await (await ri.list.openDiscussion(CHAPTERS)).addMessage();
        await reply.message.type('Chapter 2 should come first.');
        await reply.okExpectSaved();
        await ri.list.expectRow(CHAPTERS, {replies: 1});
        await mailWith(pkpMail, p.se, `Re: ${CHAPTERS}`, internal.submissionId, 'Chapter 2 should come first.');

        // The Reviewer's own discussion.
        await ri.list.addDiscussion({subject: 'Index terms', message: 'Shall I suggest index terms?', tick: [p.se.name]});
        await ri.list.expectNames([CHAPTERS, 'Index terms']);

        // The Series Editor's side.
        const se = await listAs(asUser, p.se, internal.submissionId, 'review', {
            contextPath: tag,
            menuKey: reviewKey(internal.reviewRounds[0]),
        });
        await se.list.expectNames([CHAPTERS, 'Index terms']);

        // The other review stage's reviewer: offered, and refused on "OK".
        const externalRound = external.reviewRounds.find((round) => round.stageId === 3);
        await se.list.gotoEditorial(external.submissionId, reviewKey(externalRound));
        await se.list.expectEmpty();
        const add = await se.list.openAdd();
        await add.expectParticipants([
            as(p.se, SERIES_EDITOR),
            as(p.au, AUTHOR),
            as(p.ri, ANONYMOUS_REVIEWER),
            as(p.re, ANONYMOUS_REVIEWER),
        ]);
        await add.subject().fill(COVER);
        await add.message.type('Does the cover fit the book?');
        await add.tick(p.ri.name);
        await add.okExpectRefused(TEXT.notAssigned);
        await add.expectTicked([p.se.name]);

        // Control: the External Review's own reviewer.
        await add.tick(p.re.name);
        await add.okExpectSaved();
        await se.list.expectNames([COVER]);
    });
});
