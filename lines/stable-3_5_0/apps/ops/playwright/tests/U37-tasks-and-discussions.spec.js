// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U37-tasks-and-discussions.spec.js
 *
 * Discussions — the OPS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a preprint server: the common scenarios 1–9, all
 * on Production, the server's one stage, whose list is headed "Discussions";
 * the Author reads it on the "Discussions" page of the preprint's entries.
 * The {OJS OMP} bullets of scenarios 1 and 9 are not run here, and scenarios
 * 10 to 12 need a stage a preprint server does not have.
 * Spec: lines/stable-3_5_0/docs/specs/U37-tasks-and-discussions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - ❓ A12, A14, A20, OPS2.
 *
 * Seeding: scenario endpoints only. Every test seeds its own preprint with a
 * unique tag; a submitted seed sits at Production. The discussions a given
 * names come from `tasks[]`, acting as their creator (their mail is faked),
 * and every step of a scenario's body is driven on screen; S6's second
 * discussion is sent with the Participants panel's "Notify" (no seed key
 * opens one). S3–S6 and S9 run on the seeded server, read-only, in section
 * `PRE`, whose preprints arrive with its Moderators assigned
 * (`sectioneditor.ana`, `sectioneditor.ravi`). S1, S2, S7 and S8 run on
 * scratch servers with throwaway accounts: S8 changes the server, and the
 * others read the reason of a refused "OK", a notice the server keeps for
 * the account until any page of it fetches it, so a parallel test signed in
 * as the same roster account would take it first (patterns.md parallel
 * lesson 2). A scratch server's submit assigns no Moderator:
 * `participants[]` does.
 *
 * The roster's mailboxes are shared by every worker (A8): a mail is picked by
 * its recipient, its subject and the preprint's own footer mark ("#{id}
 * Author", the discussion email's last line), then by its text. Every absence
 * is read settled and paired with a positive control taken the same way (M4,
 * M6). The browser's own boxes are recorded by `PagePrompts`. Waits are
 * web-first or on the answer of the request a press sends (A5).
 */
const path = require('path');
const fs = require('fs');
const {test, expect} = require('../support/fixtures.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {WorkflowEmailsSettingsPage} = require('../../../../shared/playwright/pages/EmailsPages.js');
const {
    TEXT,
    DiscussionList,
    PagePrompts,
    exactText,
    flat,
    byLine,
} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');

const SERVER = 'publicknowledge';
const SERVER_NAME = 'Public Knowledge Preprint Server';
/** The roster accounts the seeded server's scenarios use, with their full names (users.js). */
const MAYA = {username: 'manager.maya', name: 'Maya Manager'};
const ANA = {username: 'sectioneditor.ana', name: 'Ana Section Editor'};
const RAVI = {username: 'sectioneditor.ravi', name: 'Ravi Section Editor'};
const ALEX = {username: 'author.alex', name: 'Alex Author'};

/** The one list's heading, and where each person reads it: Production, and the Author's "Discussions" page. */
const HEADING = 'Discussions';
const PRODUCTION = 'workflow_5';
const AUTHOR_PAGE = 'publication_discussions';

/** OPS's words beside a person's name under "Participants". */
const as = (person, role) => `${person.name}, ${role}`;
const MODERATOR = 'Moderator';
const AUTHOR = 'Author';
const UNASSIGNED = 'Unassigned';

/** The upload window's component drop-down on a preprint server. */
const COMPONENT_LABEL = 'Preprint Component';

/** A preprint server's predefined messages at the install default (Settings bullet 1). */
const LETTER = 'Editor Assigned';
const PREDEFINED = ['Discussion (Production)', LETTER];

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);
const PNG = 'profile-image-400.png';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u37${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** An account's address (users.md: `<username>@mail.test`). */
const mailOf = (person) => `${person.username}@mail.test`;

/**
 * The footer mark of a discussion email about the submission: "Reply to this
 * comment at #{id} {first author's family name}". Every seeded and throwaway
 * author here has the family name "Author".
 */
const footerMark = (submissionId) => `#${submissionId} Author`;

/** Seed a preprint, submitted, so at Production (on the seeded server unless `context` is given). */
async function seed(opsApi, tag, {context = SERVER, submitter = ALEX.username, ...extra} = {}) {
    return await opsApi.createSubmission({tag, context, submitter, title: `Submission ${tag}`, ...extra});
}

/**
 * A scratch server named `Server {tag}` with throwaway accounts, `{key:
 * [givenName, familyName, roles]}`; returns them by key with `username` and
 * `name`.
 */
async function seedServer(opsApi, tag, accounts) {
    const people = {};
    for (const [key, [givenName, familyName, roles]] of Object.entries(accounts)) {
        people[key] = {username: `${key}${tag}`, givenName, familyName, roles, name: `${givenName} ${familyName}`};
    }
    await opsApi.createContext({
        tag,
        context: {name: `Server ${tag}`},
        users: Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles})),
    });
    return people;
}

/** A signed-in page for `person`, the browser's own boxes recorded (and accepted). */
async function pageFor(asUser, person) {
    const page = await (await asUser(person.username)).newPage();
    return {page, prompts: new PagePrompts(page)};
}

/** `person`'s page with the list open (`author`: on the "Discussions" page of the preprint's entries). */
async function listAs(asUser, person, submissionId, {contextPath = SERVER, author = false} = {}) {
    const {page, prompts} = await pageFor(asUser, person);
    const list = new DiscussionList(page, contextPath, {heading: HEADING});
    await (author ? list.gotoAuthor(submissionId, AUTHOR_PAGE) : list.gotoEditorial(submissionId, PRODUCTION));
    return {page, prompts, list};
}

/**
 * The header's Tasks window of `person`, read in a page of its own from the
 * dashboard, so the page a scenario keeps open is left alone. Returns the
 * rows about the submission titled `title`, as sentences.
 */
async function taskSentences(asUser, person, title, {contextPath = SERVER} = {}) {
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
    const result = await pkpMail._search({to: mailOf(person), subject, contains: footerMark(submissionId)});
    const out = [];
    for (const summary of result.messages || []) {
        if (summary.Subject === subject) {
            out.push(await pkpMail.fullMessage(summary.ID));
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

/** The download is the fixture's file, byte for byte, under its name. */
async function expectDownloadOf(download, name) {
    expect(download.suggestedFilename()).toContain(name.replace(/\.[^.]+$/, ''));
    const got = fs.readFileSync(await download.path());
    expect(got.equals(fs.readFileSync(fx(name))), `the download is "${name}"`).toBe(true);
}

test.describe('discussions', () => {
    test('S1: open a discussion and reply', {tag: '@smoke'}, async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const title = `Submission ${tag}`;
        const p = await seedServer(opsApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(opsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [{username: p.se.username, role: 'sectionEditor'}],
        });
        const SUBJECT = 'Figure permissions';
        const FIRST = 'Please confirm the permissions for figure 2.';
        const REPLY = 'Permissions confirmed for figure 2.';
        const LAST_LINE = `Reply to this comment at #${submissionId} Author or unsubscribe from emails sent by Server ${tag}.`;

        // The list: heading, "Add discussion", no "Order", the columns, empty.
        const jm = await listAs(asUser, p.jm, submissionId, {contextPath: tag});
        await expect(jm.list.addLink()).toBeVisible();
        await expect(jm.list.orderLink()).toBeHidden();
        await expect(jm.list.columnHeads()).toHaveText(TEXT.columns.map(exactText));
        await jm.list.expectEmpty();

        // The "Add discussion" window.
        const add = await jm.list.openAdd();
        await add.expectParticipants([as(p.jm, UNASSIGNED), as(p.se, MODERATOR), as(p.au, AUTHOR)]);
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

        // The Moderator's email and Tasks row.
        const firstMail = await mailWith(pkpMail, p.se, SUBJECT, submissionId, FIRST);
        expect(firstMail.From.Name).toBe(p.jm.name);
        expect(mailText(firstMail).startsWith(`${FIRST} `), 'the mail opens with the message').toBe(true);
        expect(mailText(firstMail).endsWith(` ${LAST_LINE}`), `the mail ends "${LAST_LINE}"`).toBe(true);
        expect(await taskSentences(asUser, p.se, title, {contextPath: tag})).toContain(
            `${p.jm.name} started a discussion: ${SUBJECT}: ${FIRST}`
        );

        // The Moderator's view: the strip and the discussion's window.
        const se = await listAs(asUser, p.se, submissionId, {contextPath: tag});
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

        // The Manager's email and Tasks row.
        const replyMail = await mailWith(pkpMail, p.jm, `Re: ${SUBJECT}`, submissionId, REPLY);
        expect(replyMail.From.Name).toBe(p.se.name);
        expect(await taskSentences(asUser, p.jm, title, {contextPath: tag})).toContain(
            `${p.se.name} replied to ${SUBJECT}: ${REPLY}`
        );

        // A reply deleted by the Manager.
        await jm.list.reload();
        await jm.list.expectRow(SUBJECT, {replies: 1});
        win = await jm.list.openDiscussion(SUBJECT);
        await expect(win.arrow(win.messages().first())).toHaveCount(0);
        const newest = win.messageRow(REPLY);
        await win.expectStrip(newest, ['Delete']);
        await (await win.pressDelete(newest)).cancel();
        await expect(win.messages()).toHaveCount(2);
        await (await win.pressDelete(newest)).ok('delete-note');
        await expect(win.messages()).toHaveCount(1);
        await expect(newest).toHaveCount(0);
        await jm.list.reload();
        await jm.list.expectRow(SUBJECT, {replies: 0});

        // Control: the Manager's strip offers both.
        await jm.list.expectStrip(SUBJECT, ['Edit', 'Delete']);
    });

    test('S2: what "Add discussion" refuses, and the ways out of the window', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const p = await seedServer(opsApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(opsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [{username: p.se.username, role: 'sectionEditor'}],
        });
        const QUESTION = 'Layout question';
        const jm = await listAs(asUser, p.jm, submissionId, {contextPath: tag});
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

        // The row of a window still open in the Moderator's browser.
        const se = await listAs(asUser, p.se, submissionId, {contextPath: tag});
        const seAdd = await se.list.openAdd();
        await jm.list.reload();
        await jm.list.expectNames([QUESTION, TEXT.unsaved]);
        await jm.list.expectRow(TEXT.unsaved, {from: p.se.username});

        // "Cancel" asks nothing and leaves the row; the page stays open.
        await seAdd.subject().fill('Cover question');
        await seAdd.cancel();
        expect(se.prompts.count(), '"Cancel" asks nothing').toBe(0);

        // The "—" row deleted by the Manager.
        await jm.list.reload();
        await jm.list.expectNames([QUESTION, TEXT.unsaved]);
        await jm.list.expectStrip(TEXT.unsaved, ['Edit', 'Delete']);
        await (await jm.list.pressDelete(TEXT.unsaved)).ok('delete-query');
        await jm.list.expectNames([QUESTION]);

        // Control: the same window saves once it is filled in.
        await jm.list.addDiscussion({subject: 'Layout answer', message: 'The layout is final.', tick: [p.se.name]});
        await jm.list.expectNames([QUESTION, 'Layout answer']);
    });

    test('S3: predefined messages in the "Add discussion" window', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await seed(opsApi, tag);
        const jm = await listAs(asUser, MAYA, submissionId);
        const add = await jm.list.openAdd();

        // The list: blank, then the stage's messages in order.
        await expect(add.templatesLabel()).toBeVisible();
        await add.expectTemplates(PREDEFINED);

        // Choosing one replaces the subject and the message, not the boxes.
        await add.tick(ANA.name);
        await add.subject().fill('Layout check');
        await add.chooseTemplate('Discussion (Production)');
        await expect(add.subject()).toHaveValue(`A message regarding ${SERVER_NAME}`);
        await expect(add.message.body()).toHaveText(exactText('Please enter your message.'));
        await add.expectTicked([MAYA.name, ANA.name]);
        expect(jm.prompts.count(), 'nothing asks').toBe(0);

        // The blank line changes nothing.
        await add.chooseBlankTemplate();
        await expect(add.templates().locator('option:checked')).toHaveText(/^\s*$/);
        await expect(add.subject()).toHaveValue(`A message regarding ${SERVER_NAME}`);
        await expect(add.message.body()).toHaveText(exactText('Please enter your message.'));

        // A letter: only the recipient's name is left to fill in.
        await add.chooseTemplate(LETTER);
        await expect(add.message.body()).toHaveText(/^\s*Dear \{\$recipientName\},/);
        await expect(add.message.body()).toContainText(`Submission ${tag}`);
        await expect(add.message.body()).toContainText('Alex Author');
        await expect(add.message.body()).toContainText(`This is an automated message from ${SERVER_NAME}`);
        expect((await add.message.body().innerText()).match(/\{\$\w+\}/g)).toEqual(['{$recipientName}']);
        const letterSubject = await add.subject().inputValue();
        expect(letterSubject).toContain(SERVER_NAME);
        expect(letterSubject).not.toContain('{$');

        // The recipient's name on "OK": theirs in the email, the placeholder in the window.
        await add.okExpectSaved();
        await jm.list.expectNames([letterSubject]);
        const mail = await mailWith(pkpMail, ANA, letterSubject, submissionId, `Dear ${ANA.name},`);
        expect(mailText(mail).startsWith(`Dear ${ANA.name},`)).toBe(true);
        const win = await jm.list.openDiscussion(letterSubject);
        await expect(win.note(win.messages().first())).toHaveText(/^\s*Dear \{\$recipientName\},/);

        // Control: the Author's window has the fields and no drop-down.
        const au = await listAs(asUser, ALEX, submissionId, {author: true});
        const auAdd = await au.list.openAdd();
        await expect(auAdd.participantBox(ALEX.name)).toBeChecked();
        await expect(auAdd.subject()).toBeVisible();
        await expect(auAdd.message.body()).toBeVisible();
        await expect(auAdd.files.heading()).toBeVisible();
        await expect(auAdd.templates()).toHaveCount(0);
        await expect(auAdd.templatesLabel()).toHaveCount(0);
        await auAdd.close();
    });

    test('S4: a discussion has no due date, no owner and nothing to start', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s4', testInfo);
        const SUBJECT = 'Update the references';
        const {submissionId} = await seed(opsApi, tag, {
            tasks: [{title: SUBJECT, creator: MAYA.username, participants: [MAYA.username, ANA.username]}],
        });

        // The list: five columns, a strip of two.
        const jm = await listAs(asUser, MAYA, submissionId);
        await expect(jm.list.columnHeads()).toHaveText(TEXT.columns.map(exactText));
        await jm.list.expectNames([SUBJECT]);
        await jm.list.expectStrip(SUBJECT, ['Edit', 'Delete']);

        // Both windows hold the same five things to fill in and no other.
        const CONTROLS = ['users[]', 'template', 'subject', 'comment'];
        const LABELS = ['Participants', TEXT.templatesLabel, 'Subject', 'Message'];
        const add = await jm.list.openAdd();
        expect(await add.controlNames()).toEqual(CONTROLS);
        expect(await add.fieldLabels()).toEqual(LABELS);
        await expect(add.files.heading()).toBeVisible();
        await add.close();
        const edit = await jm.list.openEdit(SUBJECT);
        expect(await edit.controlNames()).toEqual(CONTROLS);
        expect(await edit.fieldLabels()).toEqual(LABELS);
        await expect(edit.files.heading()).toBeVisible();
        await edit.close();

        // The discussion's window: participants, messages, "Add Message".
        const se = await listAs(asUser, ANA, submissionId);
        const win = await se.list.openDiscussion(SUBJECT);
        await expect(win.participants()).toHaveCount(2);
        await expect(win.messages()).toHaveCount(1);
        expect(await win.controls()).toEqual(['Edit', 'Add Message']);

        // Control: open or closed is the one state a discussion has.
        await win.close();
        await se.list.setClosed(SUBJECT, true);
        await se.list.reload();
        await expect(se.list.closedBox(SUBJECT)).toBeChecked();
    });

    test('S5: close and reopen a discussion', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const title = `Submission ${tag}`;
        const [COVER, SECOND] = ['Cover image', 'Second thread'];
        const both = {creator: MAYA.username, participants: [MAYA.username, ANA.username]};
        const {submissionId} = await seed(opsApi, tag, {
            tasks: [
                {title: COVER, ...both},
                {title: SECOND, ...both},
            ],
        });
        const OWN_NOTE = 'A note while the discussion is closed.';
        const REPLY = 'One more change to the cover.';

        // Closed from the row: nothing asks, the row keeps its place.
        const jm = await listAs(asUser, MAYA, submissionId);
        await jm.list.expectNames([COVER, SECOND]);
        await jm.list.setClosed(COVER, true);
        await expect(jm.page.getByRole('button', {name: 'Cancel', exact: true})).toHaveCount(0);
        await jm.list.reload();
        await expect(jm.list.closedBox(COVER)).toBeChecked();
        await expect(jm.list.closedBox(SECOND)).not.toBeChecked();
        await jm.list.expectNames([COVER, SECOND]);

        // The closed discussion: the same strip, "Add Message", no word of it.
        await jm.list.expectStrip(COVER, ['Edit', 'Delete']);
        let win = await jm.list.openDiscussion(COVER);
        await expect(win.addMessageLink()).toBeVisible();
        await expect(win.container()).not.toContainText(/closed/i);
        await expect(win.title()).not.toContainText(/closed/i);

        // The first writer's own reply leaves it closed.
        let reply = await win.addMessage();
        await reply.message.type(OWN_NOTE);
        await reply.okExpectSaved();
        await jm.list.expectRow(COVER, {lastReply: MAYA.username, replies: 1, closed: true});
        const ownRow = `${MAYA.name} replied to ${COVER}: ${OWN_NOTE}`;
        expect(await taskSentences(asUser, ANA, title)).toContain(ownRow);

        // Another participant's reply reopens it.
        const se = await listAs(asUser, ANA, submissionId);
        await expect(se.list.closedBox(COVER)).toBeChecked();
        win = await se.list.openDiscussion(COVER);
        reply = await win.addMessage();
        await reply.message.type(REPLY);
        await reply.okExpectSaved();
        await se.list.expectRow(COVER, {lastReply: ANA.username, replies: 2, closed: false});
        await mailWith(pkpMail, MAYA, `Re: ${COVER}`, submissionId, REPLY);
        const anaRows = await taskSentences(asUser, ANA, title);
        expect(anaRows, 'the Tasks window lists the submission').toContain(
            `${MAYA.name} started a discussion: ${SECOND}: Seeded message for ${tag}.`
        );
        expect(anaRows).not.toContain(ownRow);

        // Reopened from the row.
        await jm.list.reload();
        await jm.list.setClosed(COVER, true);
        await jm.list.setClosed(COVER, false);
        await jm.list.reload();
        await expect(jm.list.closedBox(COVER)).not.toBeChecked();
        expect(jm.prompts.count(), 'neither press asks').toBe(0);

        // The Moderator closes a discussion the Manager opened.
        await se.list.setClosed(SECOND, true);
        await se.list.reload();
        await expect(se.list.closedBox(SECOND)).toBeChecked();
        expect(se.prompts.count(), 'the press asks nothing').toBe(0);

        // Control: the only mails are the two replies', one to each. A mail
        // to each about something later bounds the read.
        const CONTROL = `Mail check ${tag}`;
        await jm.list.addDiscussion({subject: CONTROL, message: 'From the Manager.', tick: [ANA.name]});
        await se.list.reload();
        win = await se.list.openDiscussion(CONTROL);
        reply = await win.addMessage();
        await reply.message.type('From the Moderator.');
        await reply.okExpectSaved();
        await mailWith(pkpMail, ANA, CONTROL, submissionId, 'From the Manager.');
        await mailWith(pkpMail, MAYA, `Re: ${CONTROL}`, submissionId, 'From the Moderator.');
        const own = await mailsAbout(pkpMail, ANA, `Re: ${COVER}`, submissionId);
        expect(own).toHaveLength(1);
        expect(mailText(own[0])).toContain(OWN_NOTE);
        expect(await mailsAbout(pkpMail, MAYA, `Re: ${COVER}`, submissionId)).toHaveLength(1);
        for (const person of [ANA, MAYA]) {
            expect(await mailsAbout(pkpMail, person, COVER, submissionId)).toHaveLength(0);
            expect(await mailsAbout(pkpMail, person, SECOND, submissionId)).toHaveLength(0);
            expect(await mailsAbout(pkpMail, person, `Re: ${SECOND}`, submissionId)).toHaveLength(0);
        }
    });

    test('S6: edit a discussion, leave it, order the list, delete it', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const title = `Submission ${tag}`;
        const {submissionId} = await seed(opsApi, tag, {
            tasks: [
                {
                    title: 'Proof corrections',
                    creator: MAYA.username,
                    participants: [MAYA.username, ANA.username, ALEX.username],
                    message: 'Please send your corrections.',
                },
            ],
        });
        const FINAL = 'Final proof corrections';
        const FINAL_TEXT = 'Please send your final corrections.';
        const FIGURES = 'Figure check';
        const [maya, ana, ravi] = [MAYA, ANA, RAVI].map((x) => [x.name, x.username]);

        // The given's second discussion: the Manager's "Notify" to the second
        // Moderator; the list shows it on the next load.
        const jm = await listAs(asUser, MAYA, submissionId);
        const notify = await new ParticipantsPanel(jm.page, SERVER).openNotify(RAVI.name);
        await notify.typeMessage('Please check the figures.');
        await notify.send();
        await jm.list.reload();
        await expect(jm.list.rows()).toHaveCount(2);
        await expect(jm.list.nameLinks().first()).toHaveText(exactText('Proof corrections'));
        const notified = flat(await jm.list.nameLinks().nth(1).innerText());

        // The strip.
        await jm.list.expectStrip('Proof corrections', ['Edit', 'Delete']);
        await jm.list.expectDeleteRed('Proof corrections');
        const fromBefore = flat(await jm.list.cell('Proof corrections', 'From').innerText());
        expect(fromBefore).toMatch(byLine(MAYA.username));

        // "Edit": the window holds the discussion.
        let edit = await jm.list.openEdit('Proof corrections');
        await edit.expectTicked([MAYA.name, ANA.name, ALEX.name]);
        await expect(edit.participantBox(RAVI.name)).not.toBeChecked();
        await expect(edit.subject()).toHaveValue('Proof corrections');
        await expect(edit.message.body()).toHaveText(exactText('Please send your corrections.'));

        // "Upload File", step by step.
        const upload = await edit.files.openUpload();
        await expect(upload.text(COMPONENT_LABEL)).toBeVisible();
        await upload.attach(fx(PNG));
        await upload.continueToDetails(PNG);
        await upload.continueToConfirm();
        await upload.complete();
        await expect(edit.files.row(PNG)).toHaveCount(1);

        // The edit saved: "From" keeps the writer and the time.
        await edit.subject().fill(FINAL);
        await edit.message.type(FINAL_TEXT);
        await edit.tick(RAVI.name);
        await edit.untick(ALEX.name);
        await edit.okExpectSaved();
        await jm.list.expectNames([FINAL, notified]);
        await expect(jm.list.cell(FINAL, 'From')).toHaveText(fromBefore, {useInnerText: true});

        // Who is told: the newly added participant.
        const added = await mailWith(pkpMail, RAVI, FINAL, submissionId, FINAL_TEXT);
        expect(mailText(added).startsWith(`${FINAL_TEXT} `)).toBe(true);
        expect(attachmentNames(added)).toEqual([PNG]);

        // The discussion's window.
        let win = await jm.list.openDiscussion(FINAL);
        await win.expectParticipants([maya, ana, ravi]);
        await expect(win.messages()).toHaveCount(1);
        await expect(win.messages().first()).toContainText(FINAL_TEXT);
        await expectDownloadOf(await win.download(win.messages().first(), PNG), PNG);

        // "More Information" of the file, from "Edit" beside "Participants".
        edit = await win.edit();
        await edit.files.expectFileStrip(PNG);
        const info = await edit.files.openMoreInformation(PNG);
        await info.close();
        await edit.close();
        await win.close();

        // The Author's list no longer shows it.
        const au = await listAs(asUser, ALEX, submissionId, {author: true});
        await au.list.expectEmpty();

        // The second Moderator's open window: no "Leave Discussion".
        const se2 = await listAs(asUser, RAVI, submissionId);
        await expect(se2.list.row(FINAL)).toHaveCount(1);
        const openWin = await se2.list.openDiscussion(FINAL);
        await expect(openWin.participants()).toHaveCount(3);
        await expect(openWin.addMessageLink()).toBeVisible();
        await expect(openWin.leaveLink()).toBeHidden();
        const refused = await openWin.addMessage();
        await refused.message.type('No corrections from me.');

        // Taken off meanwhile.
        win = await jm.list.openDiscussion(FINAL);
        edit = await win.edit();
        await edit.untick(RAVI.name);
        await edit.okExpectSaved();
        await win.expectParticipants([maya, ana]);

        // The reply refused: the browser's alert, the window and text stay.
        await refused.pressOk();
        await se2.prompts.expectLast(1, {type: 'alert', message: TEXT.noPermission});
        await expect(refused.message.body()).toHaveText(exactText('No corrections from me.'));
        await expect(openWin.container()).toBeVisible();
        await se2.list.reload();
        await se2.list.expectNames([notified]);

        // Nothing saved.
        await win.close();
        win = await jm.list.openDiscussion(FINAL);
        await expect(win.messageRow(FINAL_TEXT)).toHaveCount(1);
        await expect(win.messageRow('No corrections from me.')).toHaveCount(0);
        await win.close();

        // The discussion "Notify" opened, edited.
        await jm.list.reload();
        await jm.list.expectRow(notified, {from: MAYA.username});
        edit = await jm.list.openEdit(notified);
        await expect(edit.message.body()).toHaveText(exactText('Please check the figures.'));
        await edit.subject().fill(FIGURES);
        await edit.message.type('Please check figures 2 and 3.');
        await edit.tick(ANA.name);
        await edit.okExpectSaved();
        win = await jm.list.openDiscussion(FIGURES);
        await win.expectParticipants([maya, ana, ravi]);
        await expect(win.messages()).toHaveCount(1);
        await expect(win.note(win.messages().first())).toHaveText(exactText('Please check figures 2 and 3.'));

        // "Leave Discussion".
        await expect(win.leaveLink()).toBeVisible();
        await (await win.pressLeave()).ok('leave-query');
        await win.expectClosed();
        await expect(jm.list.row(FIGURES)).toHaveCount(1);
        win = await jm.list.openDiscussion(FIGURES);
        await win.expectParticipants([ana, ravi]);
        await win.close();
        win = await jm.list.openDiscussion(FINAL);
        await win.expectParticipants([maya, ana]);
        await expect(win.leaveLink()).toBeHidden();
        await win.close();

        // "Order", kept by "Done".
        await jm.list.expectNames([FINAL, FIGURES]);
        await jm.list.startOrdering();
        await jm.list.drag(FIGURES, FINAL);
        await jm.list.expectNames([FIGURES, FINAL]);
        await jm.list.finishOrdering();
        await jm.list.reload();
        await jm.list.expectNames([FIGURES, FINAL]);

        // The first Moderator's list: the same order; "Cancel ordering".
        const se = await listAs(asUser, ANA, submissionId);
        await se.list.expectNames([FIGURES, FINAL]);
        await expect(se.list.orderLink()).toBeVisible();
        await se.list.startOrdering();
        await se.list.drag(FIGURES, FINAL);
        await se.list.expectNames([FINAL, FIGURES]);
        await se.list.cancelOrdering();
        await se.list.expectNames([FIGURES, FINAL]);

        // "Delete": its question, "Cancel", "OK".
        const startedRow = (rows) => rows.filter((s) => s.startsWith(`${MAYA.name} started a discussion: `) && s.includes(FINAL_TEXT));
        expect(startedRow(await taskSentences(asUser, ANA, title)), 'the row "Delete" takes back').toHaveLength(1);
        await (await jm.list.pressDelete(FINAL)).cancel();
        await jm.list.expectNames([FIGURES, FINAL]);
        await (await jm.list.pressDelete(FINAL)).ok('delete-query');
        await jm.list.expectNames([FIGURES]);
        await jm.list.reload();
        await jm.list.expectNames([FIGURES]);

        // Deleted since the first Moderator's list loaded.
        await se.list.openDeleted(FINAL);
        const after = await taskSentences(asUser, ANA, title);
        expect(after, 'the Tasks window lists the submission').toContain(
            `${MAYA.name} started a discussion: ${FIGURES}: Please check figures 2 and 3.`
        );
        expect(startedRow(after)).toHaveLength(0);
        expect(after.filter((s) => s.includes('roof corrections'))).toHaveLength(0);

        // Control: the edit told only the newly added participant.
        expect(await mailsAbout(pkpMail, RAVI, FINAL, submissionId)).toHaveLength(1);
        await mailWith(pkpMail, ANA, FIGURES, submissionId, 'Please check figures 2 and 3.');
        expect(await mailsAbout(pkpMail, ANA, FINAL, submissionId)).toHaveLength(0);
        expect(await mailsAbout(pkpMail, ALEX, FINAL, submissionId)).toHaveLength(0);
    });

    test("S7: the Author's discussions", async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const p = await seedServer(opsApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            se2: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const [QUERIES, EDITORIAL, FIGURE, CORRECTED] = ['Proof queries', 'Editorial notes', 'Figure 3', 'Figure 3 corrected'];
        const {submissionId} = await seed(opsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [
                {username: p.se.username, role: 'sectionEditor'},
                {username: p.se2.username, role: 'sectionEditor'},
            ],
            tasks: [
                {title: QUERIES, creator: p.se.username, participants: [p.se.username, p.au.username]},
                {title: EDITORIAL, creator: p.jm.username, participants: [p.jm.username, p.se.username]},
            ],
        });
        const THANKS = 'Thank you, the figure is in.';

        // The Author's list: no arrow, a greyed "Closed" box.
        const au = await listAs(asUser, p.au, submissionId, {contextPath: tag, author: true});
        await au.list.expectNames([QUERIES]);
        await expect(au.list.arrow(QUERIES)).toHaveCount(0);
        await expect(au.list.closedBox(QUERIES)).toBeDisabled();

        // The reply: no "Edit", no "Select Files".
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
        await add.expectParticipants([as(p.au, AUTHOR), as(p.se, MODERATOR), as(p.se2, MODERATOR)]);
        await add.expectTicked([p.au.name]);
        await expect(add.templates()).toHaveCount(0);
        await expect(add.timeLine()).toHaveText(/ for 59 minutes\.\s*$/);

        // One other person alone: refused, the boxes as opened.
        await add.subject().fill(FIGURE);
        await add.message.type('Here is the corrected figure 3.');
        await add.untick(p.au.name);
        await add.tick(p.se.name);
        await add.okExpectRefused(TEXT.twoParticipants);
        await add.expectTicked([p.au.name]);

        // An uploaded file, saved with the discussion.
        await add.tick(p.se.name);
        await add.files.upload(fx(PNG), PNG);
        await add.okExpectSaved();
        await au.list.expectNames([QUERIES, FIGURE]);
        await au.list.expectRow(FIGURE, {from: p.au.username});
        win = await au.list.openDiscussion(FIGURE);
        await expect(win.fileLinks(win.messages().first())).toHaveText([exactText(PNG)]);
        await expectDownloadOf(await win.download(win.messages().first(), PNG), PNG);
        await win.close();

        // The Moderator's email; none to the Author.
        const figureMail = await mailWith(pkpMail, p.se, FIGURE, submissionId, 'Here is the corrected figure 3.');
        expect(figureMail.From.Name).toBe(p.au.name);
        expect(attachmentNames(figureMail)).toEqual([PNG]);
        expect(await mailsAbout(pkpMail, p.au, FIGURE, submissionId)).toHaveLength(0);

        // The Author's own row, edited within the hour.
        await au.list.expectStrip(FIGURE, ['Edit']);
        await expect(au.list.closedBox(FIGURE)).toBeDisabled();
        let edit = await au.list.openEdit(FIGURE);
        await expect(edit.timeLine()).toBeVisible();
        const minutes = Number(((await edit.timeLine().innerText()).match(/\d+/) || [])[0]);
        expect(minutes).toBeGreaterThan(40);
        expect(minutes).toBeLessThanOrEqual(59);
        await expect(edit.files.row(PNG)).toHaveCount(1);
        await edit.subject().fill(CORRECTED);
        await edit.okExpectSaved();
        await au.list.expectNames([QUERIES, CORRECTED]);
        win = await au.list.openDiscussion(CORRECTED);
        await expect(win.fileLink(win.messages().first(), PNG)).toBeVisible();
        await win.close();

        // The Manager, not a participant, replies.
        const jm = await listAs(asUser, p.jm, submissionId, {contextPath: tag});
        await jm.list.expectNames([QUERIES, EDITORIAL, CORRECTED]);
        win = await jm.list.openDiscussion(CORRECTED);
        const [auLine, seLine, jmLine] = [p.au, p.se, p.jm].map((x) => [x.name, x.username]);
        await win.expectParticipants([auLine, seLine]);
        reply = await win.addMessage();
        const select = await reply.files.openSelect();
        await expect(select.box(PNG)).toBeChecked();
        await select.box(PNG).uncheck();
        await select.ok();
        await reply.message.type(THANKS);
        await reply.okExpectSaved();
        win = await jm.list.openDiscussion(CORRECTED);
        await win.expectParticipants([auLine, seLine, jmLine]);
        await expect(win.messages()).toHaveCount(2);
        await expect(win.fileLinks(win.messages().first())).toHaveCount(1);
        await expect(win.messageRow(THANKS)).toHaveCount(1);
        await expect(win.fileLinks(win.messageRow(THANKS))).toHaveCount(0);
        await win.close();
        for (const person of [p.au, p.se]) {
            await mailWith(pkpMail, person, `Re: ${CORRECTED}`, submissionId, THANKS);
        }

        // The replies the Author may delete: their own alone.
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
        await expect(win.note(win.messages().first())).toContainText('Here is the corrected figure 3.');
        await expect(win.fileLinks(win.messages().first())).toHaveCount(0);
        await win.close();

        // A discussion without its writer: on the Manager's list alone.
        await au.list.addDiscussion({
            subject: 'Corrections list',
            message: 'The corrections are in the text.',
            untick: [p.au.name],
            tick: [p.se.name, p.se2.name],
        });
        await au.list.expectNames([QUERIES, CORRECTED]);
        await jm.list.reload();
        await jm.list.expectRow('Corrections list', {from: p.au.username});
        await au.list.reload();
        await au.list.expectNames([QUERIES, CORRECTED]);

        // Control: the Manager's list holds "Editorial notes" too.
        await jm.list.expectNames([QUERIES, EDITORIAL, CORRECTED, 'Corrections list']);
    });

    test("S8: the predefined messages are the journal's emails", async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const p = await seedServer(opsApi, tag, {
            jm: ['Mona', 'Manager', ['manager']],
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(opsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [{username: p.se.username, role: 'sectionEditor'}],
        });
        const STAGE_EMAIL = 'Discussion (Production)';
        const [QUESTION, QUESTION_TEXT] = ['A production question', 'Please write your question here.'];
        const [CHECK, CHECK_SUBJECT, CHECK_TEXT] = ['Proof check', 'Final proof check', 'Please check the proofs.'];

        // Settings › Workflow: no tab about tasks or discussions; "Emails".
        const {page: jmPage} = await pageFor(asUser, p.jm);
        const settings = new WorkflowEmailsSettingsPage(jmPage, tag);
        await settings.goto();
        await expect(settings.tab('Emails')).toBeVisible();
        await expect(jmPage.getByRole('tab', {name: /task|discussion/i, includeHidden: true})).toHaveCount(0);
        const manage = await settings.openManageEmails();
        await expect(manage.pageHeading()).toBeVisible();

        // The stage's email and its messages.
        await expect(manage.mailableRow(STAGE_EMAIL)).toContainText(
            'This email is sent when a discussion is created or replied to in the production stage.'
        );
        const {window: emailWindow} = await manage.openEmail(STAGE_EMAIL);
        await expect(manage.templateRow(emailWindow, STAGE_EMAIL)).toHaveCount(1);
        await expect(manage.templateRow(emailWindow, LETTER)).toHaveCount(1);

        // One edited.
        await manage.openTemplate(emailWindow, STAGE_EMAIL);
        await manage.subjectBox().fill(QUESTION);
        await manage.typeBody(QUESTION_TEXT);
        await manage.saveTemplate();

        // One added.
        await manage.openAddTemplate(emailWindow);
        await manage.nameBox().fill(CHECK);
        await manage.subjectBox().fill(CHECK_SUBJECT);
        await manage.typeBody(CHECK_TEXT);
        await manage.saveTemplate();
        await expect(manage.templateRow(emailWindow, CHECK)).toHaveCount(1);

        // One removed.
        await manage.rowButton(manage.templateRow(emailWindow, LETTER), 'Remove').click();
        await manage.confirmationButton('Remove Template', 'Remove Template').click();
        await expect(manage.templateRow(emailWindow, LETTER)).toHaveCount(0);
        await expect(manage.templateRow(emailWindow, STAGE_EMAIL)).toHaveCount(1);

        // The Moderator's window: the changed list and texts.
        const se = await listAs(asUser, p.se, submissionId, {contextPath: tag});
        const add = await se.list.openAdd();
        await expect(add.templates().locator('option', {hasText: exactText(STAGE_EMAIL)})).toHaveCount(1);
        await expect(add.templates().locator('option', {hasText: exactText(CHECK)})).toHaveCount(1);
        await expect(add.templates().locator('option', {hasText: exactText(LETTER)})).toHaveCount(0);
        await add.chooseTemplate(STAGE_EMAIL);
        await expect(add.subject()).toHaveValue(QUESTION);
        await expect(add.message.body()).toHaveText(exactText(QUESTION_TEXT));
        await add.chooseTemplate(CHECK);
        await expect(add.subject()).toHaveValue(CHECK_SUBJECT);
        await expect(add.message.body()).toHaveText(exactText(CHECK_TEXT));
        await add.tick(p.au.name);
        await add.okExpectSaved();
        await se.list.expectNames([CHECK_SUBJECT]);

        // The Author's window has no drop-down.
        const au = await listAs(asUser, p.au, submissionId, {contextPath: tag, author: true});
        const auAdd = await au.list.openAdd();
        await expect(auAdd.participantBox(p.au.name)).toBeChecked();
        await expect(auAdd.templates()).toHaveCount(0);
        await expect(auAdd.templatesLabel()).toHaveCount(0);
        await auAdd.close();

        // In "Update discussion": blank, the same offers; left without saving.
        const jm = await listAs(asUser, p.jm, submissionId, {contextPath: tag});
        const edit = await jm.list.openEdit(CHECK_SUBJECT);
        await expect(edit.templates().locator('option:checked')).toHaveText(/^\s*$/);
        await expect(edit.templates().locator('option', {hasText: exactText(CHECK)})).toHaveCount(1);
        await edit.chooseTemplate(STAGE_EMAIL);
        await expect(edit.subject()).toHaveValue(QUESTION);
        await edit.close();
        await jm.prompts.expectLast(1, {type: 'confirm', message: TEXT.changed});
        await jm.list.reload();
        await jm.list.expectNames([CHECK_SUBJECT]);

        // The Moderator refused at the "Manage Emails" address.
        const {page: sePage} = await pageFor(asUser, p.se);
        await sePage.goto(manage.url());
        await expect(sePage.getByText('The current role does not have access to this operation.')).toBeVisible({timeout: 30_000});
        await expect(sePage.locator('.manageEmails__listPanel')).toHaveCount(0);

        // Control: the Manager at the same address.
        await manage.goto();
        await expect(manage.pageHeading()).toBeVisible();
        await expect(jmPage.locator('.manageEmails__listPanel')).toHaveCount(1);
        await expect(manage.mailableRow(STAGE_EMAIL)).toBeVisible();
    });

    test('S9: nothing opens a discussion by itself', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s9', testInfo);
        const {submissionId} = await seed(opsApi, tag);

        // The submission arrives.
        const jm = await listAs(asUser, MAYA, submissionId);
        await jm.list.expectEmpty();

        // The Moderator's list.
        const se = await listAs(asUser, ANA, submissionId);
        await se.list.expectEmpty();

        // Control: a discussion is there once a person opens it.
        await jm.list.addDiscussion({subject: 'Layout question', message: 'Is the layout final?', tick: [ANA.name]});
        await jm.list.expectNames(['Layout question']);
        await se.list.reload();
        await se.list.expectNames(['Layout question']);
    });
});
