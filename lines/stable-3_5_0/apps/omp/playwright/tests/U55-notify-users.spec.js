// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U55-notify-users.spec.js
 *
 * Notify users (bulk email) — the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U55-notify-users.md), one test per canonical
 * scenario, in the press's own words (press, Press Manager, "Hosted
 * Presses", the wizard's first tab "Setup"). S3 (the Site Administrator
 * takes a role off the "Notify" tab) is here: its one send is refused, so it
 * waits for no background jobs. S1, S2, S4 and S5 wait for them and live in
 * `serial/U55-notify-users.spec.js`.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A3, A4, A5, A6, A7, A8, A9. Where a
 * scenario passes one of them the test stays silent: every send finds the
 * form's button by its place in the footer, not by its label (A1), and S3
 * does not read the total the window shows with no role ticked (A2).
 *
 * Seeding (footnote s): a scratch press from `POST scenarios/context` with
 * `bulkEmails: true` (the press ticked under "Bulk Emails") and throwaway
 * accounts; the Site Administrator is `admin`, whom the context factory
 * enrols as a manager of every scratch press. The "Disable Roles" boxes are
 * ticked on the screen, as the scenario does; the change is the press's
 * own, so it runs beside other workers. No test here saves Administration ›
 * Site Settings › "Bulk Emails" (its "Save" posts the list as its page
 * loaded it). Every actor is opened through `asUser` (no default user: a
 * multi-actor test sets none, patterns.md "Fixture selection").
 */
const {test, expect} = require('../support/fixtures.js');
const {HostedContextsPage} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {
    NotifyTab,
    RestrictBulkEmailsTab,
    SiteBulkEmailsTab,
} = require('../../../../shared/playwright/pages/NotifyUsersPages.js');

const LABELS = {hostedLabel: 'Hosted Presses'};
const WIZARD = {firstTab: 'Setup'};
const STAGES = ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'];
const DISABLE_DESCRIPTION =
    'A press manager will be unable to send bulk emails to any of the roles selected below. Use this setting to ' +
    'limit abuse of the email notification feature. For example, it may be safer to disable bulk emails to readers, ' +
    'authors, or other large user groups that have not consented to receive such emails. The bulk email feature ' +
    'can be disabled completely for this press in Admin > Site Settings.';
const ROLES_DESCRIPTION = 'Select the users who should receive your email notification.';
const NO_ROLES = 'You must indicate the user roles that should receive this email.';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u55s${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    const context = await asUser(username);
    return context.newPage();
}

/** Sorted copy (the "Notify" boxes' order is not the spec's claim). */
const sorted = (list) => [...list].sort();

/** The "Notify" panel's lines other than the role boxes' labels. */
async function formLinesBesides(notify, roleLabels) {
    const lines = (await notify.panel.innerText()).split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
    return lines.filter((l) => l && !roleLabels.includes(l));
}

test.describe('notify users', () => {
    test('S3: the Site Administrator takes a role off the "Notify" tab', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag(3, testInfo);
        const manager = `m${tag}`;
        await ompApi.createContext({
            tag,
            bulkEmails: true,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: `q${tag}`, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
            ],
        });
        const ap = await signedIn(asUser, 'admin');
        const mp = await signedIn(asUser, manager);

        // The press's roles as its "Roles" tab lists them (the order the
        // side tab follows).
        const roles = new RolesTab(mp, tag, {stages: STAGES});
        await roles.goto();
        const allRoles = await roles.rowNames();
        expect(allRoles).toEqual(expect.arrayContaining(['Author', 'Reader']));

        // The tab's text besides the boxes while no role is withheld, for
        // the comparison below.
        const notify = new NotifyTab(mp, tag);
        await notify.open();
        expect(sorted(await notify.roleLabels())).toEqual(sorted(allRoles));
        const unrestrictedLines = await formLinesBesides(notify, allRoles);
        expect(unrestrictedLines).toEqual(expect.arrayContaining(['Roles', ROLES_DESCRIPTION, 'Subject', 'Email', 'Copy']));

        // The side tab (Rule 11; Fields, "Restrict Bulk Emails").
        const hosted = new HostedContextsPage(ap, LABELS);
        await hosted.gotoFromAdministration();
        await hosted.openSettingsWizard(tag);
        const restrict = new RestrictBulkEmailsTab(ap, WIZARD);
        await restrict.open();
        await expect(restrict.legend()).toHaveText(/^\s*Disable Roles\s*$/);
        expect(await restrict.description()).toBe(DISABLE_DESCRIPTION);
        // A box per role the "Roles" tab lists, in no fixed order (Fields).
        expect(sorted(await restrict.boxLabels())).toEqual(sorted(allRoles));
        expect(await restrict.checkedLabels()).toEqual([]);
        await expect(restrict.saveButton).toBeVisible();
        const wizardSource = await ap.content();
        expect(wizardSource, 'positive control: the wizard carries the side tab').toContain('Restrict Bulk Emails');
        expect(wizardSource, 'positive control: the wizard carries the boxes').toContain('Disable Roles');

        // "Author" ticked, saved and kept over a reload (Rule 12).
        await restrict.box('Author').check();
        await restrict.save();
        await restrict.reload();
        expect(await restrict.checkedLabels()).toEqual(['Author']);

        // The Press Manager: "Author" not offered, every other role is,
        // and nothing says a role is withheld (the tab reads as it did while
        // none was); the "Roles" tab keeps "Author" (Rules 3, 12).
        await notify.goto();
        await expect(notify.roleBox('Author')).toHaveCount(0);
        await expect(notify.roleBox('Reader')).toHaveCount(1);
        expect(sorted(await notify.roleLabels())).toEqual(sorted(allRoles.filter((r) => r !== 'Author')));
        expect(await formLinesBesides(notify, allRoles)).toEqual(unrestrictedLines);
        await roles.goto();
        await expect(roles.row('Author')).toHaveCount(1);

        // The manager's Settings pages carry neither (Actors row 3).
        const settings = new SettingsPages(mp, tag);
        const entries = await settings.settingsGroupItems();
        expect(entries.length).toBeGreaterThan(0);
        for (const entry of entries) {
            await settings.openSettingsEntry(entry);
            await expect(settings.topTabs.first()).toBeVisible();
            const source = await mp.content();
            expect(source, `${entry}: no "Restrict Bulk Emails"`).not.toContain('Restrict Bulk Emails');
            expect(source, `${entry}: no "Disable Roles"`).not.toContain('Disable Roles');
        }

        // The description's link (Rule 11).
        await restrict.field.getByRole('link', {name: 'Admin > Site Settings', exact: true}).click();
        await ap.waitForURL(/\/admin\/settings/, {waitUntil: 'commit'});
        await new SiteBulkEmailsTab(ap).expectOpen();

        // Every role ticked: the tab stays, "Roles" with its description
        // and no box (Rule 3).
        await hosted.gotoFromAdministration();
        await hosted.openSettingsWizard(tag);
        await restrict.open();
        await restrict.checkAll();
        await restrict.save();
        expect(sorted(await restrict.checkedLabels())).toEqual(sorted(allRoles));
        await notify.goto();
        await expect(notify.rolesField).toHaveCount(1);
        await expect(notify.fieldDescription(notify.rolesField)).toHaveText(ROLES_DESCRIPTION);
        await expect(notify.roleBoxes).toHaveCount(0);
        await expect(notify.rolesField.getByRole('checkbox')).toHaveCount(0);
        await expect(notify.copyBox, 'positive control: the form\'s other box is there').toHaveCount(1);

        // A send with no role to tick (Rules 3, 7); the window's total is A2's.
        await notify.fill({subject: 'Office closed', body: 'The office is closed on Friday.'});
        const window = await notify.pressSubmit();
        const refused = await window.sendAndWait();
        expect(refused.status()).toBe(400);
        await expect(notify.fieldError(notify.rolesField)).toHaveText(NO_ROLES);

        // Control: "Author" unticked and saved is offered again, alone
        // (Rule 12).
        await hosted.gotoFromAdministration();
        await hosted.openSettingsWizard(tag);
        await restrict.open();
        await restrict.box('Author').uncheck();
        await restrict.save();
        await mp.reload();
        await notify.open();
        await expect(notify.roleBox('Author')).toHaveCount(1);
        expect(await notify.roleLabels()).toEqual(['Author']);
    });
});
