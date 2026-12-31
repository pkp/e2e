// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U54-roles-configuration.spec.js
 *
 * Roles configuration — OMP suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a press (scenarios 1–7 and 9, common, in OMP
 * vocabulary: press, Press Manager, Series Editor, the five stage columns
 * "Submission", "Internal Review", "External Review", "Copyediting",
 * "Production"; scenario 8, the press's open access files, OMP only).
 * Spec: lines/stable-3_5_0/docs/specs/U54-roles-configuration.md
 *
 * Deliberately NOT covered (the spec's Findings register; a 🐞 is never
 * asserted as the contract, a ❓ is parked, not a gap; the spec's Coverage
 * section records the rest): A2 🐞, A3 🐞, A4 🐞, A6 ❓, A7 ❓, A8 🐞, A9 🐞,
 * A10 🐞, A11 🐞, A13 🐞, A14 🐞, A16 🐞, A17 🐞, A18 🐞, A19 🐞, A20 🐞;
 * OPS1 to OPS3 are another app's.
 *
 * Every test seeds its own scratch press with throwaway accounts (footnote
 * s); publicknowledge and the seeded roster stay untouched (A1, A7). The
 * roles, the masthead setting and "Site Access Options" are the install's
 * unless the scenario seeds `customRoles[]`; S4 changes the masthead setting
 * on screen because the change is the scenario's own step. Every actor is
 * opened through `asUser` (no default user: a multi-actor test sets none,
 * patterns.md "Fixture selection"); the signed-out visitor of S7 and S8 is a
 * fresh anonymous context. Each test acts as its own throwaway manager, so
 * the notices at the top right (which the account's next notification fetch
 * clears) are read in the test that caused them, and closed where the next
 * press brings the same sentence. Rows are found by name, never by place
 * (A13); the one row read by its place is S1's first row, whichever role
 * stands there. Every absence is read settled (after the list's own redraw,
 * a reload, or a closed window) beside a positive control taken the same way
 * (M4, M6). Everything runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
const {UsersListPage} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {
    RolesTab,
    SiteAccessTab,
    AssignmentPermissions,
    ROLE_OPTIONS: OPT,
} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {PublicationScreen} = require('../pages/PublicationPages.js');
const {SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {loginFormRegisterLink} = require('../pages/RegistrationPages.js');

const S = 'Submission';
const IR = 'Internal Review';
const ER = 'External Review';
const C = 'Copyediting';
const P = 'Production';
const STAGES = [S, IR, ER, C, P];
const COLUMNS = ['Role Name', 'Permission level', ...STAGES];
const LEVEL = {
    manager: 'Press Manager',
    subEditor: 'Series Editor',
    assistant: 'Assistant',
    author: 'Author',
    reviewer: 'Reviewer',
    reader: 'Reader',
};
const LEVELS = Object.values(LEVEL);

/**
 * The roles of a new press, in the list's order (the spec's roles table and
 * the press paragraph under it): name, level, the stages ticked, and the
 * open boxes of the row (the rest greyed).
 */
const DEFAULT_ROLES = [
    {name: 'Press manager', level: LEVEL.manager, stages: null, open: []},
    {name: 'Press editor', level: LEVEL.manager, stages: STAGES, open: []},
    {name: 'Production editor', level: LEVEL.manager, stages: [C, P], open: []},
    {name: 'Series editor', level: LEVEL.subEditor, stages: STAGES, open: STAGES},
    {name: 'Copyeditor', level: LEVEL.assistant, stages: [C], open: STAGES},
    {name: 'Designer', level: LEVEL.assistant, stages: [P], open: STAGES},
    {name: 'Funding coordinator', level: LEVEL.assistant, stages: [S, IR, ER], open: STAGES},
    {name: 'Indexer', level: LEVEL.assistant, stages: [P], open: STAGES},
    {name: 'Layout Editor', level: LEVEL.assistant, stages: [P], open: STAGES},
    {name: 'Marketing and sales coordinator', level: LEVEL.assistant, stages: [C], open: STAGES},
    {name: 'Proofreader', level: LEVEL.assistant, stages: [P], open: STAGES},
    {name: 'Author', level: LEVEL.author, stages: STAGES, open: STAGES},
    {name: 'Volume editor', level: LEVEL.author, stages: STAGES, open: STAGES},
    {name: 'Chapter Author', level: LEVEL.author, stages: [C, P], open: STAGES},
    {name: 'Translator', level: LEVEL.author, stages: STAGES, open: STAGES},
    {name: 'Internal Reviewer', level: LEVEL.reviewer, stages: [IR], open: [IR, ER]},
    {name: 'External Reviewer', level: LEVEL.reviewer, stages: [ER], open: [IR, ER]},
    {name: 'Reader', level: LEVEL.reader, stages: [], open: []},
    {name: 'Editorial Board Member', level: LEVEL.assistant, stages: [], open: STAGES},
];

const REQUIRED = 'This field is required.';
const SAVED = 'Your changes have been saved.';
const REMOVE_SENTENCE =
    'You are about to remove this role from this context. This operation will also delete related settings and all the users assignments to this role. Do you want to continue?';
const ROW_ACTIONS = ['Edit', 'Remove'];
const ENROLLMENT_MASTHEAD = 'Present a masthead based on user enrollments';
/** The workflow menu's keys of the stages the scenarios open. */
const STAGE_KEY = {submission: 'workflow_1', production: 'workflow_5'};
/** The decisions that bring a submission to Production (footnote s). */
const TO_PRODUCTION = ['skipExternalReview', 'sendToProduction'];

const SITE = {
    siteGroup: 'Site Access',
    siteBox: 'Users must be registered and log in to view the press site.',
    contentGroup: 'View Monograph Content',
    contentBox: 'Users must be registered and log in to view open access content.',
    registrationGroup: 'User Registration',
    open: 'Visitors can register a user account with the press.',
    closed:
        'The Press Manager will register all user accounts. Editors or Section Editors may register user accounts for reviewers.',
    closedMessage: 'This press is currently not accepting user registrations.',
};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u54s${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The manager every scenario signs in as (footnote s). */
function managerEntry(tag) {
    return {username: `m${tag}`, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']};
}

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    const context = await asUser(username);
    return context.newPage();
}

/** A fresh anonymous context and page (never inherits a session). */
async function anonPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return {context, page: await context.newPage()};
}

/** The front end's user navigation ("Register", "Login"). */
function siteHeader(page) {
    return page.locator('#navigationUser');
}

/** Record the browser questions a page raises (and dismiss them). */
function recordQuestions(page) {
    const questions = [];
    page.on('dialog', (dialog) => {
        questions.push(dialog.message());
        (dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss()).catch(() => {});
    });
    return questions;
}

/**
 * From the Roles page: the "Users" tab, "Invite to a role", "Enter details"
 * for an address no account uses; resolves with the roles the new role row's
 * list offers (U06 scenario 1's walk).
 */
async function inviteRoleOptions(page, contextPath, email) {
    const roles = new RolesTab(page, contextPath, {stages: STAGES});
    await roles.usersTab.click();
    const users = new UsersListPage(page, contextPath);
    await expect(users.inviteButton).toBeVisible({timeout: 30_000});
    await users.inviteButton.click();
    const wizard = new SendInvitationWizard(page);
    await expect(wizard.searchField).toBeVisible({timeout: 30_000});
    await wizard.searchFor(email);
    await expect(page.getByRole('heading', {name: /Enter details/})).toBeVisible({timeout: 30_000});
    if ((await wizard.newRoleRows().count()) === 0) {
        await wizard.addRoleButton.click();
    }
    const select = wizard.newRoleRows().first().locator('select[name="userGroupId"]');
    await expect(select.locator('option').nth(1)).toBeAttached({timeout: 30_000});
    return (await select.locator('option').allInnerTexts()).map((s) => s.trim());
}

test.describe('roles configuration', () => {
    test('S1: the "Roles" list of a new press', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(1, testInfo);
        const manager = managerEntry(tag);
        await ompApi.createContext({tag, users: [manager]});
        const mp = await signedIn(asUser, manager.username);
        const roles = new RolesTab(mp, tag, {stages: STAGES});

        // The list (Rule 1; Fields, the "Roles" tab).
        await mp.goto(roles.url());
        await expect(roles.pageHeading).toHaveText('Users & Roles');
        await roles.openTab();
        await expect(roles.title).toBeVisible();
        await expect(roles.searchLink).toBeVisible();
        await expect(roles.createLink).toBeVisible();
        expect(await roles.columns()).toEqual(COLUMNS);

        // The rows: the nineteen roles of a press, in no fixed order (A13),
        // each with its level and, but for the manager row (A2), its stages;
        // the line (Rules 2, 4).
        await expect(roles.rows()).toHaveCount(DEFAULT_ROLES.length);
        expect(unordered(await roles.rowNames())).toEqual(unordered(DEFAULT_ROLES.map((r) => r.name)));
        for (const role of DEFAULT_ROLES) {
            await expect(roles.level(role.name), role.name).toHaveText(role.level);
            const states = await roles.boxStates(role.name);
            for (const stage of STAGES) {
                if (role.stages) {
                    expect(states[stage].checked, `${role.name} ${stage} ticked`).toBe(role.stages.includes(stage));
                }
                // Greyed boxes (Rule 7).
                expect(states[stage].disabled, `${role.name} ${stage} greyed`).toBe(!role.open.includes(stage));
            }
        }
        await roles.expectPagingLine('1 - 19 of 19 items');

        // The first row's actions, whichever role stands there (Rule 5).
        expect(await roles.rowActionLabels(await roles.firstRowName())).toEqual(ROW_ACTIONS);

        // A level filter (Rules 3a, 3b, 5).
        await roles.openFilters();
        await expect(roles.filterLabel('List roles assigned to')).toBeVisible();
        await expect(roles.filterLabel('With permission level set to')).toBeVisible();
        await roles.chooseFilter('level', LEVEL.author);
        await expect(roles.rows()).toHaveCount(4);
        expect(unordered(await roles.rowNames())).toEqual(unordered(['Author', 'Volume editor', 'Chapter Author', 'Translator']));
        await roles.expectPagingLine('1 - 4 of 4 items');
        expect(await roles.rowActionLabels(await roles.firstRowName())).toEqual(ROW_ACTIONS);

        // The filter cleared by a reload (Rule 3b).
        await roles.reload();
        await expect(roles.rows()).toHaveCount(DEFAULT_ROLES.length);
        await roles.expectPagingLine('1 - 19 of 19 items');

        // Ten per page: ten rows, then the other nine; which roles each
        // page holds is not fixed (Rules 4, 5, A13).
        await expect(roles.itemsPerPageBox).toBeVisible();
        expect(await roles.itemsPerPageOptions()).toEqual(['10', '25', '50', '75', '100']);
        await roles.chooseItemsPerPage('10');
        await expect(roles.rows()).toHaveCount(10);
        await roles.expectPagingLine('1 - 10 of 19 items');
        await expect(roles.pageLink('2')).toBeVisible();
        await roles.gotoListPage('2');
        await expect(roles.rows()).toHaveCount(9);
        await roles.expectPagingLine('11 - 19 of 19 items');
        expect(await roles.rowActionLabels(await roles.firstRowName())).toEqual(ROW_ACTIONS);
        await roles.reload();
        await expect(roles.rows()).toHaveCount(DEFAULT_ROLES.length);
        await roles.expectPagingLine('1 - 19 of 19 items');

        // Control: the greyed "Production" box of "Reader" does not tick,
        // and no request leaves; after a reload it is still unticked; an
        // open box of the same column beside it is pressable (Rule 7).
        await expect(roles.stageBox('Reader', P)).not.toBeChecked();
        expect(await roles.pressGreyedStageBox('Reader', P)).toEqual([]);
        await expect(roles.stageBox('Reader', P)).not.toBeChecked();
        await roles.reload();
        await expect(roles.stageBox('Reader', P)).not.toBeChecked();
        await expect(roles.stageBox('Reader', P)).toBeDisabled();
        await expect(roles.stageBox('Designer', P)).toBeEnabled();
    });

    test('S2: give a role a stage, then take it away', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(2, testInfo);
        const manager = managerEntry(tag);
        const author = `a${tag}`;
        await ompApi.createContext({
            tag,
            users: [manager, {username: author, givenName: 'Aya', familyName: 'Brandt', roles: ['author']}],
        });
        const tidal = await ompApi.createSubmission({
            tag: `${tag}t`,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            submitted: true,
            decisions: TO_PRODUCTION,
        });
        const mp = await signedIn(asUser, manager.username);
        const questions = recordQuestions(mp);
        const roles = new RolesTab(mp, tag, {stages: STAGES});
        const panel = new ParticipantsPanel(mp, tag);
        const EBM = 'Editorial Board Member';
        const ASSIGNED = `${EBM} role assigned to ${P} stage.`;
        const UNASSIGNED = `${EBM} role unassigned from ${P} stage.`;

        /** Press the role's "Production" box: its own notice, its new state, no reload, no question. */
        async function press(sentence) {
            await roles.closeNotices();
            expect((await roles.pressStageBox(EBM, P)).status()).toBe(200);
            await expect(roles.noticeBoxes()).toHaveCount(1);
            await expect(roles.notice(sentence)).toBeVisible();
            await expect(mp.getByRole('dialog')).toHaveCount(0);
            expect(questions).toEqual([]);
        }

        // The box ticked (Rule 8).
        await roles.goto();
        await roles.expectTicked(EBM, []);
        await press(ASSIGNED);
        await roles.expectTicked(EBM, [P]);

        // The same box pressed twice more, no reload between (Rules 8, 10).
        await press(UNASSIGNED);
        await roles.expectTicked(EBM, []);
        await press(ASSIGNED);
        await roles.expectTicked(EBM, [P]);

        // "Assign" on the stage (Rules 6, 22).
        await panel.goto(tidal.submissionId, {menuKey: STAGE_KEY.production});
        let assign = await panel.openAssign();
        await expect(assign.locateHeading()).toBeVisible();
        await expect.poll(() => assign.roleOptions()).toContain(EBM);
        await assign.cancel();

        // The stage filter (Rule 3a).
        await roles.goto();
        await roles.chooseFilter('stage', P);
        await expect(roles.row(EBM)).toHaveCount(1);
        await expect(roles.row('Designer')).toHaveCount(1);
        await roles.expectTicked(EBM, [P]);

        // The box unticked in the filtered list, the role's last stage: the
        // row goes at once and the line counts one fewer (Rules 3b, 8, 9).
        // The number itself is not the contract: the manager role is missing
        // from this list (A2).
        const listed = await roles.rows().count();
        await roles.expectPagingLine(`1 - ${listed} of ${listed} items`);
        await press(UNASSIGNED);
        await expect(roles.row(EBM)).toHaveCount(0);
        await expect(roles.rows()).toHaveCount(listed - 1);
        await expect(roles.row('Designer')).toHaveCount(1);
        await roles.expectPagingLine(`1 - ${listed - 1} of ${listed - 1} items`);

        // After a reload: listed, in no stage (Rules 8, 9).
        await roles.reload();
        await roles.expectTicked(EBM, []);

        // The stage filter again: gone, "Designer" still there (Rule 3a).
        await roles.chooseFilter('stage', P);
        await expect(roles.row('Designer')).toHaveCount(1);
        await expect(roles.row(EBM)).toHaveCount(0);

        // Control: "Assign" still offers "Layout Editor" and no longer
        // "Editorial Board Member" (Rules 6, 22).
        await panel.goto(tidal.submissionId, {menuKey: STAGE_KEY.production});
        assign = await panel.openAssign();
        await expect.poll(() => assign.roleOptions()).toContain('Layout Editor');
        expect(await assign.roleOptions()).not.toContain(EBM);
        await assign.cancel();
    });

    test('S3: create a role', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(3, testInfo);
        const manager = managerEntry(tag);
        await ompApi.createContext({tag, users: [manager]});
        const mp = await signedIn(asUser, manager.username);
        const questions = recordQuestions(mp);
        const roles = new RolesTab(mp, tag, {stages: STAGES});

        // The window as it opens (Rule 12; Fields, the role window).
        await roles.goto();
        let win = await roles.openCreate();
        await expect(win.title).toHaveText('Create New Role');
        await expect(win.detailsHeading).toBeVisible();
        expect(await win.levelLabel()).toBe(LEVEL.manager);
        expect(await win.levelOptions()).toEqual(LEVELS);
        await expect(win.nameBox()).toHaveValue('');
        await expect(win.abbrevBox()).toHaveValue('');
        await expect(win.optionBox(OPT.metadata)).toBeChecked();
        await expect(win.optionBox(OPT.metadata)).toBeDisabled();
        for (const label of [OPT.title, OPT.selfReg, OPT.recommend, OPT.masthead, OPT.settings]) {
            await expect(win.optionBox(label), label).not.toBeChecked();
        }
        await expect(win.optionBox(OPT.title)).toBeDisabled();
        await expect(win.optionBox(OPT.selfReg)).toBeDisabled();
        await expect(win.optionBox(OPT.recommend)).toBeEnabled();
        await expect(win.optionBox(OPT.settings)).toBeEnabled();
        await expect(win.optionBox(OPT.masthead)).toBeEnabled();
        await expect(win.stageSection).toBeHidden();
        await expect(win.requiredLine).toBeVisible();
        await expect(win.cancelLink).toBeVisible();
        await expect(win.okButton).toBeVisible();

        /** The five level-bound boxes and the masthead box, as the table gives them. */
        async function expectOptions({title, selfReg, recommend, settings}) {
            const want = {[OPT.title]: title, [OPT.selfReg]: selfReg, [OPT.recommend]: recommend, [OPT.settings]: settings};
            for (const [label, open] of Object.entries(want)) {
                if (open) {
                    await expect(win.optionBox(label), `${label} open`).toBeEnabled();
                } else {
                    await expect(win.optionBox(label), `${label} greyed`).toBeDisabled();
                }
            }
            await expect(win.optionBox(OPT.metadata), 'metadata open').toBeEnabled();
            await expect(win.optionBox(OPT.metadata), 'metadata still ticked').toBeChecked();
            // "Consider role in masthead list" open at every level.
            await expect(win.optionBox(OPT.masthead), 'masthead open').toBeEnabled();
        }

        /** "Stage Assignment" on screen with these boxes open (and the rest greyed). */
        async function expectStages(open) {
            await expect(win.stageSection).toBeVisible();
            expect(await win.stageLabels()).toEqual(STAGES);
            for (const stage of STAGES) {
                if (open.includes(stage)) {
                    await expect(win.stageBox(stage), `${stage} open`).toBeEnabled();
                } else {
                    await expect(win.stageBox(stage), `${stage} greyed`).toBeDisabled();
                }
            }
        }

        // "Series Editor" (Rule 13).
        await win.chooseLevel(LEVEL.subEditor);
        await expectStages(STAGES);
        await expectOptions({title: true, selfReg: false, recommend: true, settings: false});

        // "Assistant".
        await win.chooseLevel(LEVEL.assistant);
        await expectStages(STAGES);
        await expectOptions({title: true, selfReg: false, recommend: false, settings: false});

        // "Author".
        await win.chooseLevel(LEVEL.author);
        await expectStages(STAGES);
        await expectOptions({title: true, selfReg: true, recommend: false, settings: false});

        // "Reader": "Stage Assignment" hidden.
        await win.chooseLevel(LEVEL.reader);
        await expect(win.stageSection).toBeHidden();
        await expectOptions({title: false, selfReg: true, recommend: false, settings: false});

        // "Reviewer": only "Internal Review" and "External Review" open.
        await win.chooseLevel(LEVEL.reviewer);
        await expectStages([IR, ER]);
        await expectOptions({title: true, selfReg: true, recommend: false, settings: false});

        // A tick the level greys out (Rule 13).
        await win.chooseLevel(LEVEL.author);
        await win.optionBox(OPT.selfReg).check();
        await win.chooseLevel(LEVEL.assistant);
        await expect(win.optionBox(OPT.selfReg)).toBeDisabled();
        await expect(win.optionBox(OPT.selfReg)).toBeChecked();

        // The name refused (Rule 15a).
        await win.abbrevBox().fill('DE');
        await win.pressOk();
        await expect(await win.errorFor(win.nameBox())).toHaveText(REQUIRED);
        await expect(win.form).toBeVisible();

        // The abbreviation refused.
        await win.nameBox().fill('Data editor');
        await win.abbrevBox().fill('');
        await win.pressOk();
        await expect(await win.errorFor(win.abbrevBox())).toHaveText(REQUIRED);
        await expect(win.form).toBeVisible();

        // Saved (Rule 15a).
        await win.abbrevBox().fill('DE');
        await win.stageBox(C).check();
        const saved = await win.save();
        expect(saved.status()).toBe(200);
        await expect(roles.notice(SAVED)).toBeVisible();
        await expect(roles.row('Data editor')).toHaveCount(1);
        await expect(roles.level('Data editor')).toHaveText(LEVEL.assistant);
        await roles.expectTicked('Data editor', [C]);

        // "Invite to a role" offers it (Side effects).
        const offered = await inviteRoleOptions(mp, tag, `invitee-${tag}@mail.test`);
        expect(offered).toContain('Data editor');
        expect(offered).toContain('Copyeditor');

        // Its "Edit" (Rules 13, 14), then "Cancel" (Rule 17).
        await roles.goto();
        win = await roles.openEdit('Data editor');
        await expect(win.title).toHaveText('Edit');
        await expect(win.nameBox()).toHaveValue('Data editor');
        await expect(win.abbrevBox()).toHaveValue('DE');
        for (const stage of STAGES) {
            if (stage === C) {
                await expect(win.stageBox(stage)).toBeChecked();
            } else {
                await expect(win.stageBox(stage), stage).not.toBeChecked();
            }
        }
        await expect(win.optionBox(OPT.metadata)).toBeChecked();
        await expect(win.optionBox(OPT.selfReg)).not.toBeChecked();
        expect(await win.levelLabel()).toBe(LEVEL.assistant);
        await expect(win.level).toBeDisabled();
        await win.cancel();

        // The same name again, with no stage: saved, and nothing warns of
        // the name (Rule 15a).
        win = await roles.openCreate();
        await win.chooseLevel(LEVEL.author);
        await win.nameBox().fill('Data editor');
        await win.abbrevBox().fill('DE');
        for (const stage of STAGES) {
            await expect(win.stageBox(stage), stage).not.toBeChecked();
        }
        await roles.closeNotices();
        const again = await win.save();
        expect(again.status()).toBe(200);
        await expect(roles.notice(SAVED)).toBeVisible();
        await expect(roles.noticeBoxes()).toHaveCount(1);
        await expect(mp.getByRole('dialog')).toHaveCount(0);
        expect(questions).toEqual([]);
        await expect(roles.row('Data editor')).toHaveCount(2);
        await expect(roles.row('Data editor', LEVEL.assistant)).toHaveCount(1);
        await expect(roles.row('Data editor', LEVEL.author)).toHaveCount(1);
        await roles.expectTicked('Data editor', [C], LEVEL.assistant);
        await roles.expectTicked('Data editor', [], LEVEL.author);

        // Control: "Create New Role" again keeps nothing of "Data editor" (Rule 12).
        win = await roles.openCreate();
        expect(await win.levelLabel()).toBe(LEVEL.manager);
        await expect(win.nameBox()).toHaveValue('');
        await expect(win.abbrevBox()).toHaveValue('');
        await win.cancel();
    });

    test('S4: rename a role', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        const manager = managerEntry(tag);
        const quinn = `q${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                manager,
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['editorialBoardMember']},
            ],
        });
        const mp = await signedIn(asUser, manager.username);
        const roles = new RolesTab(mp, tag, {stages: STAGES});
        const EBM = 'Editorial Board Member';

        // Its "Edit" (Rule 14; the roles table).
        await roles.goto();
        let win = await roles.openEdit(EBM);
        await expect(win.title).toHaveText('Edit');
        await expect(win.nameBox()).toHaveValue(EBM);
        for (const stage of STAGES) {
            await expect(win.stageBox(stage), stage).not.toBeChecked();
        }
        await expect(win.optionBox(OPT.masthead)).toBeChecked();
        expect(await win.levelLabel()).toBe(LEVEL.assistant);
        await expect(win.level).toBeDisabled();

        // Renamed (Rule 15a).
        await win.nameBox().fill('Advisory Board');
        const saved = await win.save();
        expect(saved.status()).toBe(200);
        await expect(roles.notice(SAVED)).toBeVisible();
        await expect(roles.row('Advisory Board')).toHaveCount(1);
        await expect(roles.row(EBM)).toHaveCount(0);

        // The "Users" list after a search, no reload since the save (Side
        // effects); what the row reads before the search is A14.
        await roles.usersTab.click();
        const users = new UsersListPage(mp, tag);
        const quinnRow = users.row(`${quinn}@mail.test`);
        await expect(quinnRow).toHaveCount(1);
        await users.search('Ashdown');
        await expect(users.rows()).toHaveCount(1);
        await expect(users.rolesCell(quinnRow)).toHaveText('Advisory Board');

        // The "Users" list after a reload (Side effects; Rule 22).
        await mp.reload();
        await roles.usersTab.click();
        await expect(users.rolesCell(quinnRow)).toHaveText('Advisory Board');

        // A masthead not based on enrollments: the window has no masthead
        // box, and "OK" saves (Settings bullet 3; Rule 15a).
        const website = new WebsiteSettings(mp, tag);
        await website.goto();
        let masthead = await website.open('appearance-masthead');
        await expect(masthead.enrollmentField).toContainText(ENROLLMENT_MASTHEAD);
        await expect(masthead.enrollmentBox).toBeChecked();
        await masthead.enrollmentBox.uncheck();
        await masthead.save();
        await roles.goto();
        win = await roles.openEdit('Advisory Board');
        await expect(win.nameBox()).toHaveValue('Advisory Board');
        await expect(win.optionBox(OPT.metadata)).toBeVisible();
        await expect(win.form.getByRole('checkbox', {name: OPT.masthead, exact: true})).toHaveCount(0);
        await expect(win.form.getByText(OPT.masthead)).toHaveCount(0);
        expect((await win.save()).status()).toBe(200);
        await expect(roles.notice(SAVED)).toBeVisible();

        // Based on enrollments again: the box is back, still ticked
        // (Settings bullet 3).
        await website.goto();
        masthead = await website.open('appearance-masthead');
        await expect(masthead.enrollmentBox).not.toBeChecked();
        await masthead.enrollmentBox.check();
        await masthead.save();
        await roles.goto();
        win = await roles.openEdit('Advisory Board');
        await expect(win.optionBox(OPT.masthead)).toBeVisible();
        await expect(win.optionBox(OPT.masthead)).toBeChecked();
        await win.cancel();

        // Control: "Invite to a role" offers the new name, not the old (Rule 22).
        const offered = await inviteRoleOptions(mp, tag, `invitee-${tag}@mail.test`);
        expect(offered).toContain('Advisory Board');
        expect(offered).not.toContain(EBM);
    });

    test('S5: the Settings box of a manager\'s only Settings role', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(5, testInfo);
        const manager = managerEntry(tag);
        const kai = `k${tag}`;
        const lena = `l${tag}`;
        await ompApi.createContext({
            tag,
            customRoles: [{key: 'managingEditor', level: 'manager', name: 'Managing editor', abbrev: 'MGE'}],
            users: [
                manager,
                {username: kai, givenName: 'Kai', familyName: 'Moreno', roles: ['managingEditor']},
                {username: lena, givenName: 'Lena', familyName: 'Ortiz', roles: ['editor']},
            ],
        });
        const ME = 'Managing editor';

        // "Managing editor" for the Press Manager (Rules 12, 14, 15a, 18).
        const mp = await signedIn(asUser, manager.username);
        const roles = new RolesTab(mp, tag, {stages: STAGES});
        await roles.goto();
        let win = await roles.openEdit(ME);
        await expect(win.title).toHaveText('Edit');
        expect(await win.levelLabel()).toBe(LEVEL.manager);
        await expect(win.level).toBeDisabled();
        await expect(win.optionBox(OPT.settings)).not.toBeChecked();
        await expect(win.optionBox(OPT.settings)).toBeEnabled();
        await expect(win.stageSection).toBeHidden();
        await win.optionBox(OPT.settings).check();
        const saved = await win.save();
        expect(saved.status()).toBe(200);
        await expect(roles.notice(SAVED)).toBeVisible();

        // Kai, in the second browser: the page opens; the box ticked and greyed.
        const kp = await signedIn(asUser, kai);
        const kaiRoles = new RolesTab(kp, tag, {stages: STAGES});
        await kp.goto(kaiRoles.url());
        await expect(kaiRoles.pageHeading).toHaveText('Users & Roles');
        await kaiRoles.openTab();
        win = await kaiRoles.openEdit(ME);
        await expect(win.optionBox(OPT.settings)).toBeChecked();
        await expect(win.optionBox(OPT.settings)).toBeDisabled();
        await win.cancel();

        // Lena, the Press editor: her own role's box greyed, another's open.
        const lp = await signedIn(asUser, lena);
        const lenaRoles = new RolesTab(lp, tag, {stages: STAGES});
        await lenaRoles.goto();
        win = await lenaRoles.openEdit('Press editor');
        await expect(win.optionBox(OPT.settings)).toBeChecked();
        await expect(win.optionBox(OPT.settings)).toBeDisabled();
        await win.cancel();
        win = await lenaRoles.openEdit('Production editor');
        await expect(win.optionBox(OPT.settings)).toBeChecked();
        await expect(win.optionBox(OPT.settings)).toBeEnabled();
        await win.cancel();

        // Control: the Press Manager's "Edit" of "Managing editor": ticked and open.
        await roles.goto();
        win = await roles.openEdit(ME);
        await expect(win.optionBox(OPT.settings)).toBeChecked();
        await expect(win.optionBox(OPT.settings)).toBeEnabled();
        await win.cancel();
    });

    test('S6: remove a role', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const manager = managerEntry(tag);
        const quinn = `q${tag}`;
        const nova = `n${tag}`;
        await ompApi.createContext({
            tag,
            customRoles: [
                {key: 'spareDesk', level: 'assistant', name: 'Spare desk', abbrev: 'SD'},
                {key: 'dataCurator', level: 'assistant', name: 'Data curator', abbrev: 'DC', stages: ['copyediting']},
                {key: 'archiveDesk', level: 'assistant', name: 'Archive desk', abbrev: 'AD'},
            ],
            users: [
                manager,
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['dataCurator']},
                {username: nova, givenName: 'Nova', familyName: 'Reyes', roles: [], pastRoles: [{role: 'archiveDesk'}]},
            ],
        });
        const mp = await signedIn(asUser, manager.username);
        const roles = new RolesTab(mp, tag, {stages: STAGES});

        // The confirmation (Rule 20).
        await roles.goto();
        await expect(roles.row('Spare desk')).toHaveCount(1);
        await roles.expectPagingLine('1 - 22 of 22 items');
        let confirm = await roles.openRemove('Spare desk');
        await expect(confirm.dialog.getByText('Confirm', {exact: true})).toBeVisible();
        await expect(confirm.dialog).toContainText(REMOVE_SENTENCE);
        expect(await confirm.buttonLabels()).toEqual(expect.arrayContaining(['OK', 'Cancel']));

        // Removed: the row and the count line, no reload (Rules 4, 21).
        let answer = await confirm.ok();
        expect(answer.status()).toBe(200);
        await expect(roles.notice('Spare desk role removed.')).toBeVisible();
        await expect(roles.row('Spare desk')).toHaveCount(0);
        await expect(roles.row('Data curator')).toHaveCount(1);
        await roles.expectPagingLine('1 - 21 of 21 items');

        // "Invite to a role" (Side effects).
        const offered = await inviteRoleOptions(mp, tag, `invitee-${tag}@mail.test`);
        expect(offered).toContain('Data curator');
        expect(offered).not.toContain('Spare desk');

        // A role someone holds (Rule 21).
        await roles.goto();
        confirm = await roles.openRemove('Data curator');
        answer = await confirm.ok();
        expect(answer.status()).toBe(200);
        await expect(roles.notice("Can't remove Data curator role. Currently 1 user(s) is/are assigned to it.")).toBeVisible();

        // A role whose member has left it (Rule 21).
        confirm = await roles.openRemove('Archive desk');
        answer = await confirm.ok();
        expect(answer.status()).toBe(200);
        await expect(roles.notice("Can't remove Archive desk role. Currently 1 user(s) is/are assigned to it.")).toBeVisible();

        // A role the press was created with (Rule 21).
        confirm = await roles.openRemove('Editorial Board Member');
        answer = await confirm.ok();
        expect(answer.status()).toBe(200);
        await expect(
            roles.notice("The role Editorial Board Member is a default one and can't be removed.")
        ).toBeVisible();

        // Control: all three still listed after a reload, "Spare desk" not
        // (Rule 21).
        await roles.reload();
        for (const name of ['Data curator', 'Archive desk', 'Editorial Board Member']) {
            await expect(roles.row(name), name).toHaveCount(1);
        }
        await expect(roles.row('Spare desk')).toHaveCount(0);
        await roles.expectPagingLine('1 - 21 of 21 items');
    });

    test('S7: require sign-in, then close registration', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(7, testInfo);
        const manager = managerEntry(tag);
        await ompApi.createContext({tag, users: [manager]});
        const home = `/index.php/${tag}`;

        // The signed-out visitor, on the press's home page.
        const visitor = await anonPage(browser, baseURL);
        const vp = visitor.page;
        await vp.goto(home);
        await expect(siteHeader(vp).getByRole('link', {name: 'Register', exact: true})).toBeVisible();

        // The tab (Fields, the "Site Access Options" tab).
        const mp = await signedIn(asUser, manager.username);
        const access = new SiteAccessTab(mp, tag);
        await access.goto();
        await expect(access.group(SITE.siteGroup).getByRole('checkbox', {name: SITE.siteBox, exact: true})).not.toBeChecked();
        await expect(
            access.group(SITE.contentGroup).getByRole('checkbox', {name: SITE.contentBox, exact: true})
        ).not.toBeChecked();
        await expect(access.group(SITE.registrationGroup).getByRole('radio', {name: SITE.open, exact: true})).toBeChecked();
        await expect(access.group(SITE.registrationGroup).getByRole('radio', {name: SITE.closed, exact: true})).not.toBeChecked();
        await expect(access.saveButton).toBeVisible();

        // Sign-in required (Rule 23).
        await access.box(SITE.siteBox).check();
        expect((await access.save()).status()).toBe(200);

        // The visitor: the Login page; its "Register" opens the form (Rule 24).
        await vp.reload();
        await expect(vp.locator('form#login')).toBeVisible();
        await loginFormRegisterLink(vp).click();
        await expect(vp.locator('form#register')).toBeVisible();
        const registerUrl = vp.url();
        expect(new URL(registerUrl).pathname).toMatch(/\/user\/register$/);

        // Registration closed (Rule 23).
        await access.box(SITE.siteBox).uncheck();
        await access.radio(SITE.closed).check();
        expect((await access.save()).status()).toBe(200);

        // The visitor: home opens with no "Register"; Login has none either;
        // the Register page shows no form (Rule 24).
        await vp.goto(home);
        const headerLogin = siteHeader(vp).getByRole('link', {name: 'Login', exact: true});
        await expect(headerLogin).toBeVisible();
        await expect(vp.locator('form#login')).toHaveCount(0);
        await expect(siteHeader(vp).getByRole('link', {name: 'Register', exact: true})).toHaveCount(0);
        await headerLogin.click();
        await expect(vp.locator('form#login')).toBeVisible();
        await expect(loginFormRegisterLink(vp)).toHaveCount(0);
        await expect(siteHeader(vp).getByRole('link', {name: 'Register', exact: true})).toHaveCount(0);
        await vp.goto(registerUrl);
        await expect(vp.getByText(SITE.closedMessage)).toBeVisible();
        await expect(vp.locator('form#register')).toHaveCount(0);
        await expect(vp.locator('.pkp_structure_main').getByRole('link', {name: 'Login', exact: true})).toBeVisible();

        // Registration reopened (Rule 24).
        await access.radio(SITE.open).check();
        expect((await access.save()).status()).toBe(200);
        await vp.goto(home);
        const headerRegister = siteHeader(vp).getByRole('link', {name: 'Register', exact: true});
        await expect(headerRegister).toBeVisible();
        await headerRegister.click();
        await expect(vp.locator('form#register')).toBeVisible();

        // Control: the values saved last (Rule 23).
        await access.reload();
        await expect(access.box(SITE.siteBox)).not.toBeChecked();
        await expect(access.box(SITE.contentBox)).not.toBeChecked();
        await expect(access.radio(SITE.open)).toBeChecked();
        await expect(access.radio(SITE.closed)).not.toBeChecked();
        await visitor.context.close();
    });

    test("S8: sign-in for a press's open access files", async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(8, testInfo);
        const manager = managerEntry(tag);
        const author = `a${tag}`;
        const TITLE = 'Tidal Patterns';
        await ompApi.createContext({
            tag,
            users: [manager, {username: author, givenName: 'Ada', familyName: 'Author', roles: ['author']}],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: author,
            title: TITLE,
            submitted: true,
            decisions: TO_PRODUCTION,
            publicationFormats: [{name: 'PDF', file: 'article.pdf'}],
            published: true,
        });
        const bookUrl = `/index.php/${tag}/catalog/book/${submissionId}`;

        // The signed-out visitor, on the book page, which lists "PDF".
        const visitor = await anonPage(browser, baseURL);
        const vp = visitor.page;
        await vp.goto(bookUrl);
        const bookTitle = vp.locator('.pkp_structure_main h1');
        const pdfLink = vp.locator(`a[href*="/catalog/view/${submissionId}/"]`).filter({hasText: 'PDF'});
        await expect(bookTitle).toHaveText(TITLE);
        await expect(pdfLink).toHaveCount(1);

        // The box ticked (Rule 23).
        const mp = await signedIn(asUser, manager.username);
        const access = new SiteAccessTab(mp, tag);
        await access.goto();
        const contentBox = access.group(SITE.contentGroup).getByRole('checkbox', {name: SITE.contentBox, exact: true});
        await expect(contentBox).not.toBeChecked();
        await contentBox.check();
        expect((await access.save()).status()).toBe(200);

        // Control: the book page itself opens for the visitor with the box
        // ticked, no Login on it (Rule 24).
        await vp.reload();
        await expect(bookTitle).toHaveText(TITLE);
        expect(new URL(vp.url()).pathname).toBe(bookUrl);
        await expect(vp.locator('form#login')).toHaveCount(0);
        await expect(pdfLink).toHaveCount(1);

        // The visitor presses "PDF": the Login page shows (Rule 24).
        await pdfLink.click();
        await expect(vp.locator('form#login')).toBeVisible();
        expect(new URL(vp.url()).pathname).toBe(`/index.php/${tag}/login`);
        await visitor.context.close();
    });

    test('S9: "Permit submission metadata edit." and the assignments already made', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(9, testInfo);
        const manager = managerEntry(tag);
        const quinn = `q${tag}`;
        const author = `a${tag}`;
        const QUINN = 'Quinn Ashdown';
        const SE = 'Series editor';
        await ompApi.createContext({
            tag,
            users: [
                manager,
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['sectionEditor']},
                {username: author, givenName: 'Aya', familyName: 'Brandt', roles: ['author']},
            ],
        });
        const tidal = await ompApi.createSubmission({
            tag: `${tag}t`,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            submitted: true,
            decisions: TO_PRODUCTION,
            participants: [{username: quinn, role: 'sectionEditor'}],
            published: true,
        });
        const harbour = await ompApi.createSubmission({
            tag: `${tag}h`,
            context: tag,
            submitter: author,
            title: 'Harbour Notes',
            submitted: true,
            participants: [{username: quinn, role: 'sectionEditor', canChangeMetadata: false}],
        });
        const mp = await signedIn(asUser, manager.username);
        const roles = new RolesTab(mp, tag, {stages: STAGES});
        const permissions = new AssignmentPermissions(mp, tag);

        /** "Permissions" on both assignments, in "Edit Assignment" left by "Cancel". */
        async function expectAssignments({onTidal, onHarbour}) {
            await permissions.expectPermissions(tidal.submissionId, QUINN, onTidal, {menuKey: STAGE_KEY.production});
            await permissions.expectPermissions(harbour.submissionId, QUINN, onHarbour, {menuKey: STAGE_KEY.submission});
        }

        /** The role's "Edit": the metadata box is `was`, left or set to `to`, then "OK". */
        async function saveRole(was, to) {
            await roles.goto();
            const win = await roles.openEdit(SE);
            await expect(win.optionBox(OPT.metadata)).toBeChecked({checked: was});
            if (to !== was) {
                await win.optionBox(OPT.metadata).setChecked(to);
            }
            expect((await win.save()).status()).toBe(200);
            await expect(roles.notice(SAVED)).toBeVisible();
        }

        // The two assignments.
        await expectAssignments({onTidal: true, onHarbour: false});

        // The role's window saved unchanged: both as they were, one ticked
        // and one unticked, which is the control too (Rules 15a, 19).
        await saveRole(true, true);
        await expectAssignments({onTidal: true, onHarbour: false});

        // Quinn, on the published submission (Rule 19).
        const qp = await signedIn(asUser, quinn);
        const screen = new PublicationScreen(qp, tag);
        await screen.openPublicationPage(tidal.submissionId, 'Title & Abstract');
        await expect(screen.prefix()).toHaveValue('');
        await screen.prefix().fill('The');
        await screen.saveForm();
        await screen.openPublicationPage(tidal.submissionId, 'Title & Abstract');
        await expect(screen.prefix()).toHaveValue('The');

        // The box unticked on the role: the published submission's
        // assignment too (Rule 19).
        await saveRole(true, false);
        await expectAssignments({onTidal: false, onHarbour: false});

        // The box ticked again: both, the one unticked by hand included
        // (Rule 19).
        await saveRole(false, true);
        await expectAssignments({onTidal: true, onHarbour: true});
    });
});
