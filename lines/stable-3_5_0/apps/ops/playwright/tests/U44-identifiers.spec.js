// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U44-identifiers.spec.js
 *
 * Identifiers (publisher IDs & URN): the OPS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on a preprint server (S1 common, S7
 * the server's own; 2 to 4 are a journal's and a press's, 5 and 6 a
 * journal's, 8 to 10 a press's), in the server's own words: the Preprint
 * Server Manager, the "Preprint" pages, "Enable for Preprints", the Moderator.
 * Spec: lines/stable-3_5_0/docs/specs/U44-identifiers.md
 *
 * Deliberately NOT covered (register IDs; the URN's entries and those of OJS
 * and OMP have no surface here; the spec's Coverage section is the record of
 * everything else left out): A2, A3, A5, A17, OPS1. S7's version 2 carries
 * its first version's publisher ID, which A5 is about: the test reads that
 * its tab cannot be changed, never the value.
 *
 * Seeding: scenario endpoints only; publicknowledge is never touched. Each
 * scenario has its own scratch preprint server with throwaway accounts (the
 * username twice as password), as footnote s says, and a `sections[]` entry,
 * without which "Title & Abstract" answers with an error on this version. S1
 * ticks the "Publisher ID" boxes on screen because that screen is what it
 * tests; S7's version 2 is made on screen.
 *
 * Every absence is read settled and paired with a positive control taken the
 * same way (M4, M6): the menu that offers only "View" against the unposted
 * preprint's "Edit", a read-only tab against the Preprint Server Manager's,
 * the missing "URN" row against "Default Theme". S1's mailbox silence is
 * bounded by a discussion opened with a spare account of the same server
 * (A8). Browser questions are recorded on every page and accepted, or refused
 * where the scenario refuses. Waits are web-first or bounded by the screen's
 * own answer (A5). Everything runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {NativeXmlPage} = require('../../../../shared/playwright/pages/ImportExportPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {
    IDENTIFIERS_TEXT: TEXT,
    PublisherIdSettings,
    UrnPluginSettings,
    IdentifiersPage,
    GalleysPage,
} = require('../../../../shared/playwright/pages/IdentifiersPages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {createNewVersion} = require('../pages/PublicationPages.js');

const METADATA_EVENT = 'Submission metadata updated';
const SERVER_BOXES = ['Enable for Preprints', 'Enable for Galleys'];
/** The question a changed older window asks, as the dialog recorder keeps it. */
const FORM_CHANGED = `confirm: ${TEXT.formChanged}`;
/** This app's words on "Native XML Plugin". */
const NATIVE_LABELS = {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Import Results'};
/** A galley of the seed, on the app's PDF fixture. */
const galley = (label) => ({label, file: 'preprint.pdf'});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u44${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch preprint server with a throwaway Preprint Server Manager
 * and Author, and `extra` accounts; returns the usernames.
 */
async function seedServer(opsApi, tag, {extra = [], ...keys} = {}) {
    const users = [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra];
    await opsApi.createContext({tag, sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}], users, ...keys});
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/**
 * The back office as `username`: a page with this feature's page objects.
 * Every browser question is recorded in `asked` and accepted; `refusing()`
 * runs a step whose question is refused instead.
 */
async function officeAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    /** @type {string[]} */
    const asked = [];
    let refuse = false;
    page.on('dialog', (dialog) => {
        asked.push(`${dialog.type()}: ${dialog.message()}`);
        (refuse ? dialog.dismiss() : dialog.accept()).catch(() => {});
    });
    const screen = new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}});
    return {
        page,
        screen,
        ids: new IdentifiersPage(page, screen),
        galleys: new GalleysPage(page, screen),
        /** Run `step`: it raises exactly one question, the changed form's, answered "Cancel". */
        async refusing(step) {
            const before = asked.length;
            refuse = true;
            try {
                await step();
                await expect.poll(() => asked.slice(before)).toEqual([FORM_CHANGED]);
            } finally {
                refuse = false;
            }
        },
        /** Run `step`: the browser asks nothing. */
        async unasked(step) {
            const before = asked.length;
            await step();
            expect(asked.slice(before), 'questions asked').toEqual([]);
        },
    };
}

/** The Activity Log's line count and its "Submission metadata updated" count, then the window closed. */
async function activityLogCounts({page, screen}) {
    const log = new ActivityLogWindow(page, screen);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return {total: lines.length, metadata: lines.filter((l) => l.event === METADATA_EVENT).length};
}

/** The open "Identifiers" tab is read-only: its box shown and greyed, "Save" greyed. */
async function expectReadOnly(tab) {
    await expect(tab.publisherIdBox()).toBeVisible();
    await expect(tab.publisherIdBox()).toBeDisabled();
    await expect(tab.saveButton()).toBeDisabled();
}

test.describe('identifiers', () => {
    test('S1: switch publisher IDs on and type them', {tag: '@smoke'}, async ({asUser, opsApi, pkpMail, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedServer(opsApi, tag, {
            extra: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const title = `Preprint ${tag}`;
        const [{submissionId}, control] = await Promise.all([
            opsApi.createSubmission({tag, context: tag, submitter: author, title, galleys: [galley('PDF'), galley('HTML')]}),
            opsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare}),
        ]);
        const office = await officeAs(asUser, appContext, manager, tag);
        const {page, ids, galleys} = office;
        const settings = new PublisherIdSettings(page, tag);
        const nativeXml = new NativeXmlPage(page, tag, NATIVE_LABELS);

        // Control: before the first "Save" on Settings the Metadata page
        // shows no "Publisher ID" (Rules 1, 2).
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveCount(0);

        // The "Publisher ID" boxes: the help text and the server's two
        // boxes, both unticked; tick both, "Save" (Fields; Settings bullet 1).
        await settings.open();
        await expect(settings.group()).toContainText(TEXT.publisherIdHelp);
        expect(await settings.boxes()).toEqual(SERVER_BOXES.map((label) => ({label, checked: false})));
        await settings.setBoxes({'Enable for Preprints': true, 'Enable for Galleys': true});
        await settings.save();

        // The Metadata page: a "Publisher ID" box; "pid-a1" saved and back
        // after a reload (Rules 2, 3). The Activity Log's baseline first.
        await ids.openMetadata(submissionId);
        const logBefore = await activityLogCounts(office);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('');
        await ids.metadataPublisherIdBox().fill('pid-a1');
        await ids.save();
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('pid-a1');

        // A galley's publisher ID: digits alone and "/" refused at the top of
        // the tab with the window open; "pid-g1" closes the window with no
        // notice and is back when the tab is opened again (Rule 4).
        await galleys.open(submissionId);
        let tab = await galleys.openIdentifiers('PDF');
        await tab.publisherIdBox().fill('12345');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.notANumber('12345'));
        await tab.publisherIdBox().fill('a/b');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.slash);
        await expect(tab.form()).not.toContainText(TEXT.notANumber('12345'));
        await tab.publisherIdBox().fill('pid-g1');
        await tab.saveWithNoNotice();
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g1');
        await tab.close();

        // A publisher ID another galley has: refused on "HTML", "…within
        // your server." (Rule 4).
        tab = await galleys.openIdentifiers('HTML');
        await tab.publisherIdBox().fill('pid-g1');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.duplicate('pid-g1', 'server'));
        await tab.close();

        // A window that adds a galley: no "Identifiers" tab and no
        // "Publisher ID", the form's "Galley Label" drawn (Fields, the
        // "Identifiers" tab).
        const add = await galleys.openAdd();
        await expect(add.dialog.getByRole('tab')).toHaveCount(0);
        await expect(add.dialog.getByText('Identifiers')).toHaveCount(0);
        await expect(add.dialog.getByText('Publisher ID')).toHaveCount(0);
        await add.close();

        // The Activity Log: one "Submission metadata updated" line more,
        // from the Metadata page, and nothing from the galley saves (Side
        // effects).
        const logAfter = await activityLogCounts(office);
        expect(logAfter.metadata).toBe(logBefore.metadata + 1);
        expect(logAfter.total).toBe(logBefore.total + 1);

        // No email about these saves: bounded by the one mail the test
        // causes itself, a discussion with the spare on the spare's own
        // preprint; its opener gets none (Side effects; A8).
        const discussion = `Control ${tag}`;
        const discussions = new DiscussionList(page, tag, {heading: 'Discussions'});
        await discussions.gotoEditorial(control.submissionId, 'workflow_5');
        await discussions.addDiscussion({subject: discussion, message: `Control message ${tag}.`, tick: ['Xena Spare']});
        const afterControl = {to: mailOf(spare), subject: discussion};
        await pkpMail.expectNone({to: mailOf(author), afterControl});
        await pkpMail.expectNone({to: mailOf(manager), afterControl});

        // The Native XML export: the file holds both values (Side effects).
        const xml = await nativeXml.exportXml(title);
        expect(xml).toContain('pid-a1');
        expect(xml).toContain('pid-g1');

        // Switched off: no "Publisher ID" on the Metadata page, and none in
        // the "PDF" galley's window, whose "Edit Metadata" is there (Rule 2;
        // Settings bullet 1).
        await settings.open();
        await settings.setBoxes({'Enable for Preprints': false, 'Enable for Galleys': false});
        await settings.save();
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveCount(0);
        await galleys.open(submissionId);
        tab = await galleys.openEdit('PDF');
        await expect(tab.tab('Edit Metadata')).toBeVisible();
        await expect(tab.tab('Identifiers')).toHaveCount(0);
        await expect(tab.dialog.getByText('Publisher ID')).toHaveCount(0);
        await tab.close();

        // On again: both values are back (Rule 2).
        await settings.open();
        await settings.setBoxes({'Enable for Preprints': true, 'Enable for Galleys': true});
        await settings.save();
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('pid-a1');
        await galleys.open(submissionId);
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g1');

        // Leaving the tab with a typed value: "Edit Metadata" asks; refused,
        // the tab stays with "pid-g2"; "Cancel" asks nothing and drops it
        // (Fields, the "Identifiers" tab).
        await tab.publisherIdBox().fill('pid-g2');
        await office.refusing(() => tab.tab('Edit Metadata').click());
        await tab.expectOnTab('Identifiers');
        await expect(tab.publisherIdBox()).toBeVisible();
        await expect(tab.publisherIdBox()).toHaveValue('pid-g2');
        await office.unasked(() => tab.cancel());
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g1');
        await tab.close();
    });

    test("S7: a preprint's galley before and after posting", async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const moderator = `${tag}md`;
        const {manager, author} = await seedServer(opsApi, tag, {
            extra: [user(moderator, 'Moe', 'Moderator', ['sectionEditor'])],
            enablePublisherId: ['galley'],
        });
        const common = {context: tag, submitter: author, galleys: [galley('PDF')]};
        const limited = {username: moderator, role: 'sectionEditor', canChangeMetadata: false};
        const [unposted, posted, locked] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}a`, ...common, participants: [limited]}),
            opsApi.createSubmission({tag: `${tag}b`, ...common, participants: [limited], published: true}),
            opsApi.createSubmission({
                tag: `${tag}c`,
                ...common,
                participants: [limited, {username: author, role: 'author', canChangeMetadata: false}],
            }),
        ]);

        // The Author, before posting: from My Submissions, the "PDF" row's
        // menu offers "Edit"; "pid-au1" saved on the "Identifiers" tab
        // closes the window and is back when the tab is opened again
        // (Actors row 6).
        const au = await officeAs(asUser, appContext, author, tag);
        const mySubmissions = new MySubmissionsPage(au.page, tag);
        await mySubmissions.goto();
        const row = await mySubmissions.findRowByTag(`${tag}a`);
        await mySubmissions.openPanelSettled(() => mySubmissions.viewButton(row).click());
        await au.screen.expectOpen(unposted.submissionId);
        await au.screen.selectPage('Galleys');
        expect(await au.galleys.openMenu('PDF')).toContain('Edit');
        let tab = await au.galleys.pickMenuItem('Edit');
        await tab.openIdentifiersTab();
        await tab.publisherIdBox().fill('pid-au1');
        await tab.save();
        await au.galleys.openMenu('PDF');
        tab = await au.galleys.pickMenuItem('Edit');
        await tab.openIdentifiersTab();
        await expect(tab.publisherIdBox()).toHaveValue('pid-au1');
        await tab.close();

        // The Author, after posting: the "PDF" row's menu offers only
        // "View", which opens the window with the tab read-only (Actors
        // row 6).
        await au.galleys.openAuthor(posted.submissionId);
        expect(await au.galleys.openMenu('PDF')).toEqual(['View']);
        tab = await au.galleys.pickMenuItem('View');
        await tab.openIdentifiersTab();
        await expectReadOnly(tab);
        await tab.close();

        // The Author, not allowed to edit: only "View" on the third
        // preprint, not posted (Actors row 6).
        await au.galleys.openAuthor(locked.submissionId);
        await au.screen.expectPublicationStatus('Unposted');
        expect(await au.galleys.openMenu('PDF')).toEqual(['View']);

        // The Moderator, before posting ("Permissions" unticked): the
        // unposted preprint's tab is read-only, holding the Author's value
        // (Actors row 6).
        const md = await officeAs(asUser, appContext, moderator, tag);
        await md.galleys.open(unposted.submissionId);
        tab = await md.galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-au1');
        await expectReadOnly(tab);
        await tab.close();

        // The Moderator, after posting: "pid-m1" saved on the posted
        // preprint's tab closes the window and is back when the tab is
        // opened again (Actors row 6).
        await md.galleys.open(posted.submissionId);
        tab = await md.galleys.openIdentifiers('PDF');
        await tab.publisherIdBox().fill('pid-m1');
        await tab.save();
        tab = await md.galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-m1');
        await tab.close();

        // A later version, not yet posted: "Create New Version", "Yes"; on
        // version 2 the Author's row offers only "View" and the Moderator's
        // tab is read-only (Actors row 6; its value unread, A5).
        const mg = await officeAs(asUser, appContext, manager, tag);
        await mg.galleys.open(posted.submissionId);
        await createNewVersion(mg.page);
        await au.galleys.openAuthor(posted.submissionId);
        await au.screen.chooseVersion(2);
        await au.screen.expectPublicationStatus('Unpublished');
        await au.screen.expectPageHeading('Galleys');
        expect(await au.galleys.openMenu('PDF')).toEqual(['View']);
        await md.galleys.open(posted.submissionId);
        await md.screen.chooseVersion(2);
        await md.screen.expectPublicationStatus('Unpublished');
        await md.screen.expectPageHeading('Galleys');
        tab = await md.galleys.openIdentifiers('PDF');
        await expectReadOnly(tab);
        await tab.close();

        // No URN on a preprint server: "Public Identifier Plugins" is listed
        // with no plugin row and no "URN" anywhere in the grid; the "Default
        // Theme" row, read the same way, is the control (Purpose).
        const plugins = new UrnPluginSettings(mg.page, tag);
        await plugins.openPluginsGrid('Default Theme');
        await expect(plugins.categoryHeadingRow('pubIds')).toHaveText(/Public Identifier Plugins/);
        await expect(plugins.categoryPluginRows('pubIds')).toHaveCount(0);
        await expect(plugins.pluginRowNamed('URN')).toHaveCount(0);
        await expect(plugins.row()).toHaveCount(0);
        await expect(plugins.pluginRowNamed('Default Theme')).toHaveCount(1);

        // Control: the Preprint Server Manager's "PDF" tab on the unposted
        // preprint holds "pid-au1" and can be typed in (Actors row 6).
        await mg.galleys.open(unposted.submissionId);
        tab = await mg.galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-au1');
        await expect(tab.publisherIdBox()).toBeEditable();
        await expect(tab.saveButton()).toBeEnabled();
        await tab.close();
    });
});
