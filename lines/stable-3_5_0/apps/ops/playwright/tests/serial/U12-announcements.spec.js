// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/serial/U12-announcements.spec.js
 *
 * Announcements on stable-3_5_0 — the two scenarios that cannot run beside
 * the parallel OPS suite: S4 (the email and who gets it) drains the site's
 * job queue with `runJobs()`, which pops the SHARED queue and must never run
 * while parallel workers seed (patterns.md parallel lesson 7); S6 (the
 * site's announcements) ticks the site's own "Enable announcements", a
 * setting every test reading the site's home page would see, and restores it
 * (PRINCIPLES A7, A9). On a preprint server the roles are the Preprint
 * Server Manager, the Moderator (the `sectionEditor` key), the Author and
 * the Reader; the Notifications row reads "A new announcement has been
 * created." here as on a journal.
 * Spec: lines/stable-3_5_0/docs/specs/U12-announcements.md
 *
 * What the suite deliberately does not cover (register IDs) is declared in
 * the parallel file's header (../U12-announcements.spec.js); of A18, S6
 * reads only that no email comes. This file adds:
 * - the list orders by the posted time, kept to the second, so S4 waits for
 *   a new second before each "Save": "the first row" is then the newest
 *   (scenarios.md: a shared posted second leaves the order arbitrary);
 * - S4's two failed jobs are told on Administration › "View Failed Jobs" by
 *   the announcement's number in the payload the page's own list load
 *   carries, the jobs run again after each five-second pause until both
 *   rows are listed;
 * - the "New Announcement" email's "full announcement" link carries the
 *   config `base_url` host (worker 0's port, seed-facts), so S4 opens the
 *   link's path on its own origin;
 * - the site's announcements and types are shared state across runs, so
 *   S6 removes the type it added before unticking and sweeps its rows in
 *   a `finally` (PRINCIPLES A7).
 *
 * S4 carries `@solo` and runs alone in the `ops-solo` project: it reads that
 * no mail has come before the jobs run, and deletes an announcement before
 * its jobs run; another serial worker's drain could send the first and run
 * the second's while the announcement still exists, mailing "Cancelled
 * meeting" (patterns.md parallel lesson 7). Its own drains are then the only
 * ones, so the deleted announcement's failed jobs are read with "Failed At"
 * inside them.
 *
 * S6 carries `@solo` and runs alone in the `ops-solo` project: its notices
 * ("Announcement type added.", "…removed.") are the Site
 * Administrator's, and a notice waits on the server until a page of the
 * same account fetches it (lib/pkp NotificationHandler::fetchNotification
 * takes and deletes them all), so another serial test's `admin` page
 * could take it first (parallel lesson 2); S6 also changes site-wide state.
 *
 * Mailpit is shared across fleets and workers: every read is scoped by a
 * throwaway recipient (or `admin@mail.test` for the site administrator,
 * with the run's tag as the content marker where the mail carries one), and
 * every silence rides on a message delivered by the same queue drain.
 */
const {test, expect} = require('../../support/fixtures.js');
const {ProfilePage, SAVED_MESSAGE} = require('../../../../../shared/playwright/pages/ProfilePage.js');
const {successToasts, TasksPanel} = require('../../../../../shared/playwright/pages/NotificationsPages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');
const {AdministrationPage, FailedJobsPage} = require('../../../../../shared/playwright/pages/AdminPages.js');
const {
    SiteAnnouncementsTab,
    AnnouncementsPage,
    PublicAnnouncements,
    AnnouncementView,
    homeBlock,
    gotoHome,
    expectNotFound,
    skipToAnnouncements,
} = require('../../pages/AnnouncementsPages.js');

const ANNOUNCEMENT_SETTING = 'notificationNewAnnouncement';
const ANNOUNCEMENT_ROW = 'A new announcement has been created.';
const ENABLE_LABEL = 'Enable these types of notifications.';
const EMAIL_LABEL = 'Do not send me an email for these types of notifications.';
const SITE = 'index';
const ADMIN_MAIL = 'admin@mail.test';
/** The job a new announcement queues (footnote f-a23). */
const NOTIFY_JOB = 'PKP\\jobs\\notifications\\NewAnnouncementNotifyUsers';
/** "Failed At" as the Failed Jobs page prints it (U61's FAILED_AT). */
const FAILED_AT = /^(\d{4}-\d{2}-\d{2} \d{1,2}:\d{2}:\d{2}) UTC 0$/;

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u12${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for the scratch server (users.md: `<username>@mail.test`). */
function account(tag, suffix, givenName, familyName, role) {
    return {username: `${tag}${suffix}`, givenName, familyName, email: `${tag}${suffix}@mail.test`, roles: [role]};
}

const mailOf = (username) => `${username}@mail.test`;

/** A signed-out browser context (no inherited storage state). */
async function signedOut(browser, baseURL) {
    return browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
}

/** When the last "Save" of an "Add Announcement" answered (this file's own clock). */
let postedBy = 0;

/**
 * Add an announcement through the panel: title, short description, the
 * email box as asked; the panel closes and the row is the list's first. The
 * list orders by the posted time, kept to the second, so the "Save" waits
 * until the clock (the install's own, the same machine) has left the second
 * the one before was posted in, as S8 does.
 */
async function addAnnouncement(list, {title, shortDescription, sendEmail = false}) {
    const panel = await list.openAdd();
    await panel.titleInput().fill(title);
    if (shortDescription) {
        await panel.typeShortDescription(shortDescription);
    }
    if (sendEmail) {
        await panel.sendEmailBox().check();
    } else {
        await expect(panel.sendEmailBox()).not.toBeChecked();
    }
    const nextSecond = Math.floor(postedBy / 1000) * 1000 + 1000;
    await expect.poll(() => Date.now(), {message: 'a new posted second'}).toBeGreaterThanOrEqual(nextSecond);
    const id = await panel.save();
    postedBy = Date.now();
    await expect(list.row(title)).toBeVisible();
    await expect.poll(() => list.rowTitles().then((titles) => titles[0]), {message: `"${title}" is the first row`}).toBe(title);
    return id;
}

/**
 * The site's announcements and types are shared by every test on the
 * install (PRINCIPLES A7): remove what S6 made, whatever happened, then
 * leave the site's box unticked. The list and the types show only while
 * the box is ticked, so it is ticked for the sweep and unticked after.
 */
async function restoreSite(site) {
    await site.goto();
    const form = site.settingsForm();
    if (!(await form.enableBox().isChecked())) {
        await form.enableBox().check();
        await form.save();
    }
    await site.openSideTab('items');
    const list = site.list();
    await expect(list.panel).toBeVisible();
    await expect(list.rows().or(list.emptyMessage()).first()).toBeVisible();
    for (const title of await list.rowTitles()) {
        if (/^Site maintenance/.test(title)) {
            await list.deleteAnnouncement(title);
        }
    }
    await site.openSideTab('types');
    const types = site.types();
    await expect(types.grid).toBeVisible();
    // The legacy grid fetches its rows after it mounts: wait for a row or
    // the empty row before reading the names.
    await expect(types.rows().or(types.emptyMessage()).first()).toBeVisible();
    for (const name of await types.rowNames()) {
        if (name === 'Site news') {
            await types.openRemove(name);
            await types.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click();
            // The row's removal bounds the sweep, not the notice: it is
            // the spec's read in S6, and a cleanup must not depend on it.
            await expect(types.row(name)).toHaveCount(0);
        }
    }
    await site.openSideTab('settings');
    const formAgain = site.settingsForm();
    await formAgain.enableBox().uncheck();
    await formAgain.save();
}

test.describe('announcements (queued email; the site)', () => {
    test('S4: the email and who gets it @solo', async ({browser, baseURL, asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const manager = `${tag}mg`;
        const reader = `${tag}rd`;
        const author = `${tag}au`;
        const moderator = `${tag}se`;
        const spare = `${tag}x`;
        await opsApi.createContext({
            tag,
            enableAnnouncements: true,
            users: [
                account(tag, 'mg', 'Mona', 'Manager', 'manager'),
                account(tag, 'rd', 'Rita', 'Reader', 'reader'),
                account(tag, 'au', 'Ada', 'Author', 'author'),
                account(tag, 'se', 'Sara', 'Moderator', 'sectionEditor'),
                account(tag, 'x', 'Xena', 'Spare', 'author'),
            ],
        });

        // The givens the scenario sets through Profile › Notifications
        // (footnote s4): the Author unticks "Enable…" on the announcement
        // row, the Moderator ticks "Do not send me an email…".
        const authorPage = await (await asUser(author)).newPage();
        const authorProfile = new ProfilePage(authorPage, tag);
        await authorProfile.goto('notifications');
        await authorProfile.notificationPair(ANNOUNCEMENT_SETTING).allow.uncheck();
        await authorProfile.save();
        await expect(successToasts(authorPage).filter({hasText: SAVED_MESSAGE})).toBeVisible();
        await authorPage.close();
        const sePage = await (await asUser(moderator)).newPage();
        const seProfile = new ProfilePage(sePage, tag);
        await seProfile.goto('notifications');
        await seProfile.notificationPair(ANNOUNCEMENT_SETTING).email.check();
        await seProfile.save();
        await expect(successToasts(sePage).filter({hasText: SAVED_MESSAGE})).toBeVisible();
        await sePage.close();

        // The row's defaults, as the Preprint Server Manager: "Enable…"
        // ticked and "Do not send me an email…" unticked on "A new
        // announcement has been created." (Settings).
        const page = await (await asUser(manager)).newPage();
        const profile = new ProfilePage(page, tag);
        await profile.goto('notifications');
        const pair = profile.notificationPair(ANNOUNCEMENT_SETTING);
        const row = profile.form('notifications').locator('.section').filter({hasText: ANNOUNCEMENT_ROW});
        await expect(row).toHaveCount(1);
        await expect(row).toContainText(ENABLE_LABEL);
        await expect(row).toContainText(EMAIL_LABEL);
        await expect(pair.allow).toBeChecked();
        await expect(pair.email).not.toBeChecked();

        // An announcement without the email, then one with it: each is
        // the first row; signed out, the second is already public, while
        // nothing has reached the mail catcher (the drain below, which
        // mails the same addresses, is the control) (Rules 5, 17; Fields
        // "Send Email"; Side effects).
        const admin = new AnnouncementsPage(page, tag);
        const list = admin.list();
        await admin.goto();
        await addAnnouncement(list, {title: 'Board meeting', shortDescription: 'Agenda to follow.'});
        const callId = await addAnnouncement(list, {title: 'Call for papers', shortDescription: 'Deadline 1 June.', sendEmail: true});
        await expect.poll(() => list.rowTitles()).toEqual(['Call for papers', 'Board meeting']);
        const visitor = await (await signedOut(browser, baseURL)).newPage();
        const publicList = new PublicAnnouncements(visitor, tag);
        await publicList.goto();
        expect(await publicList.titles()).toEqual(['Call for papers', 'Board meeting']);
        const nobodyYet = [manager, reader, author, moderator].map(mailOf).concat(ADMIN_MAIL);
        for (const to of nobodyYet) {
            expect(await pkpMail.count({to, contains: tag}), `no mail to ${to} before the jobs run`).toBe(0);
        }

        // Deleted before the jobs run: "Cancelled meeting", added with the
        // email box ticked, is the first row; "Delete", then "Yes": the row
        // is gone (Rule 7; Side effects).
        const cancelledId = await addAnnouncement(list, {title: 'Cancelled meeting', sendEmail: true});
        await expect(list.rows()).toHaveCount(3);
        await list.deleteAnnouncement('Cancelled meeting');
        await expect(list.rows()).toHaveCount(2);
        await expect(list.row('Call for papers')).toBeVisible();

        // The email: the site's background jobs run; the mail catcher
        // holds one "New Announcement" email for the manager and one for
        // the Reader, subject the title, From the manager, the body with
        // the title in bold, the short description, the sentence with its
        // "full announcement" link and the Unsubscribe footer; the link
        // opens the announcement's page (Side effects; Rule 10).
        const drainStarted = Date.now();
        runJobs();
        const drainEnded = Date.now();
        const managerMail = await pkpMail.find({to: mailOf(manager), contains: tag});
        const readerMail = await pkpMail.find({to: mailOf(reader), contains: tag});
        for (const [who, summary] of [
            ['the manager', managerMail],
            ['the reader', readerMail],
        ]) {
            expect(summary.Subject, `${who}'s subject`).toBe('Call for papers');
            expect(summary.From.Name, `${who}'s From line`).toBe('Mona Manager');
            expect(summary.From.Address, `${who}'s From address`).toBe(mailOf(manager));
            const full = await pkpMail.fullMessage(summary.ID);
            expect(full.HTML).toMatch(/<(b|strong)[^>]*>\s*Call for papers\s*<\/(b|strong)>/);
            expect(full.Text).toContain('Deadline 1 June.');
            // The plain-text rendering prints the link's address in
            // parentheses before the full stop; the HTML carries the sentence.
            expect(full.Text).toMatch(/Visit our website to read the full announcement/);
            expect(full.HTML.replace(/<[^>]+>/g, '')).toContain('Visit our website to read the full announcement.');
            expect(full.Text).toMatch(/Unsubscribe/);
            expect(pkpMail.extractLink(full.HTML, /^full announcement$/i), `${who}'s "full announcement" link`).toMatch(
                new RegExp(`/${tag}/(en/)?announcement/view/${callId}$`)
            );
        }
        expect(await pkpMail.count({to: mailOf(manager), contains: tag}), 'one email to the manager').toBe(1);
        expect(await pkpMail.count({to: mailOf(reader), contains: tag}), 'one email to the reader').toBe(1);
        const link = new URL(pkpMail.extractLink((await pkpMail.fullMessage(readerMail.ID)).HTML, /^full announcement$/i));
        await visitor.goto(link.pathname + link.search);
        await expect(new AnnouncementView(visitor, tag).heading()).toHaveText('Call for papers');

        // Who gets nothing: no email for the Author or the Moderator, none
        // titled "Board meeting" for anyone; the Reader's email above,
        // delivered by the same drain, bounds the reads (Side effects).
        expect(await pkpMail.count({to: mailOf(author), contains: tag}), 'no mail to the author').toBe(0);
        expect(await pkpMail.count({to: mailOf(moderator), contains: tag}), 'no mail to the moderator').toBe(0);
        for (const username of [manager, reader, author, moderator]) {
            expect(await pkpMail.count({to: mailOf(username), subject: 'Board meeting'}), `no "Board meeting" mail to ${username}`).toBe(0);
        }

        // The deleted announcement's jobs: as the Site Administrator,
        // Administration › "View Failed Jobs" lists its two jobs (the one
        // for the Moderator, notified alone, and the one for the users
        // emailed), each in a row naming no announcement, "Failed At" the
        // time of the last run. The jobs are told by the announcement's
        // number in the payload the page's own list load carries. Each is
        // tried three times, five seconds apart, before it is listed
        // (footnote s4), so the jobs are run again, after each pause, until
        // both rows are (Side effects).
        const adminPage = await (await asUser('admin')).newPage();
        await new AdministrationPage(adminPage).goto();
        const failed = new FailedJobsPage(adminPage);
        await failed.openFromAdministration();
        const jobsOf = async () =>
            (await failed.allRows()).filter((row) => {
                const command = row.payload && row.payload.data ? String(row.payload.data.command || '') : '';
                return new RegExp(`announcementId";i:${cancelledId};`).test(command);
            });
        let forIt = await jobsOf();
        let lastDrainEnded = drainEnded;
        await expect
            .poll(
                async () => {
                    if (forIt.length < 2) {
                        runJobs();
                        lastDrainEnded = Date.now();
                        await failed.reload();
                        forIt = await jobsOf();
                    }
                    return forIt.length;
                },
                {message: `the two failed jobs of announcement ${cancelledId} are listed`, timeout: 90_000, intervals: [1_000, 2_000, 5_000]}
            )
            .toBeGreaterThanOrEqual(2);
        expect(forIt.length, `exactly two rows name announcement ${cancelledId}'s jobs`).toBe(2);
        for (const job of forIt) {
            expect(job.displayName).toBe(NOTIFY_JOB);
            expect(await failed.findRow(job.id), `failed job ${job.id} on screen`).not.toBeNull();
            const cells = failed.cells(job.id);
            await expect(cells.nth(0)).toHaveText(String(job.id));
            await expect(cells.nth(1)).toHaveText(NOTIFY_JOB);
            const failedAt = (await cells.nth(4).innerText()).trim();
            const m = failedAt.match(FAILED_AT);
            expect(m, `"Failed At" reads a time: ${failedAt}`).not.toBeNull();
            // The page prints the hour without a leading zero ("0:00:02").
            const at = m ? Date.parse(`${m[1].replace(/ (\d):/, ' 0$1:').replace(' ', 'T')}Z`) : NaN;
            expect(at, '"Failed At" is the time of a run of the jobs').toBeGreaterThanOrEqual(Math.floor(drainStarted / 1000) * 1000 - 1000);
            expect(at).toBeLessThanOrEqual(lastDrainEnded + 1000);
            await expect(failed.row(job.id)).not.toContainText('Cancelled meeting');
        }
        await adminPage.close();

        // No email titled "Cancelled meeting" for anyone, the Site
        // Administrator (who holds a role in the scratch server) included,
        // whose "Call for papers" from the same drains is the positive read
        // (Side effects).
        for (const username of [manager, reader, author, moderator]) {
            expect(
                await pkpMail.count({to: mailOf(username), subject: 'Cancelled meeting'}),
                `no "Cancelled meeting" mail to ${username}`
            ).toBe(0);
        }
        await pkpMail.expectNone({
            to: ADMIN_MAIL,
            subject: 'Cancelled meeting',
            contains: tag,
            afterControl: {to: ADMIN_MAIL, subject: 'Call for papers', contains: tag},
        });

        // Nothing else: the manager's Tasks panel reads "No Items" after
        // the jobs ran; then a preprint seeded on the server is the
        // positive control, the same bell carrying its task (Side effects).
        await page.goto(`/index.php/${tag}/dashboard/editorial`);
        const tasks = new TasksPanel(page);
        await tasks.expectCount(0);
        await tasks.open();
        await expect(tasks.noItems()).toBeVisible();
        await expect(tasks.rows()).toHaveCount(0);
        await tasks.close();
        await opsApi.createSubmission({tag, context: tag, submitter: spare, title: `Submission ${tag}`});
        await page.reload();
        await tasks.expectCount(1);

        // Control: the seeded server's Reader, with no role in the scratch
        // server, gets no email either, read after the Reader's arrived
        // (Actors row 6; Rule 1).
        expect(await pkpMail.count({to: 'reader.rosa@mail.test', contains: tag}), 'no mail to reader.rosa').toBe(0);
    });

    test("S6: the site's announcements @solo", async ({browser, baseURL, asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await opsApi.createContext({
            tag,
            enableAnnouncements: true,
            users: [account(tag, 'mg', 'Mona', 'Manager', 'manager')],
        });
        const page = await (await asUser('admin')).newPage();
        const visitor = await (await signedOut(browser, baseURL)).newPage();
        // The address of the site's Announcements page, as a link names it.
        const siteListAddress = new RegExp(`/${SITE}(/en)?/announcement$`);
        const site = new SiteAnnouncementsTab(page);
        const sitePublic = new PublicAnnouncements(visitor, SITE);
        const siteHome = homeBlock(visitor);

        try {
            // The site's pages while off: the site's Announcements page
            // answers "404 Not Found" and the site's home page has no
            // block (Rules 2, 16).
            await expectNotFound(visitor, sitePublic.url());
            await gotoHome(visitor, SITE);
            await expect(siteHome.section).toHaveCount(0);
            await expect(skipToAnnouncements(visitor)).toHaveCount(0);

            // The site's tab: three side tabs; "Announcements" and
            // "Announcement Types" read "You must enable announcements."
            // with "enable announcements" a link to "Settings" (Rule 16).
            await site.goto();
            await expect(site.sideTab('settings')).toHaveText(/Settings/);
            await expect(site.sideTab('items')).toHaveText(/Announcements/);
            await expect(site.sideTab('types')).toHaveText(/Announcement Types/);
            await site.openSideTab('items');
            await expect(site.mustEnableText()).toBeVisible();
            await expect(site.mustEnableLink()).toBeVisible();
            await expect(site.list().panel).toHaveCount(0);
            await site.openSideTab('types');
            await expect(site.mustEnableText()).toBeVisible();
            await expect(site.types().grid).toHaveCount(0);
            await site.mustEnableLink().click();
            await expect(site.sideTab('settings')).toHaveAttribute('aria-selected', 'true');

            // Switched on: the box, the introduction and "1"; saved, the
            // two side tabs show the list panel and the types table with no
            // reload (Rule 16; Fields).
            const form = site.settingsForm();
            await expect(form.enableBox()).not.toBeChecked();
            await form.enableBox().check();
            await form.typeIntroduction('News from the site.');
            await form.countInput().fill('1');
            await page.evaluate(() => {
                // @ts-ignore a marker on the window the save must not reload away
                window.__u12NoReload = true;
            });
            await form.save();
            await site.openSideTab('items');
            const list = site.list();
            await expect(list.emptyMessage()).toBeVisible();
            await expect(list.searchBox()).toBeVisible();
            await expect(list.addButton()).toBeVisible();
            await site.openSideTab('types');
            await expect(site.types().emptyMessage()).toBeVisible();
            // @ts-ignore the marker
            expect(await page.evaluate(() => window.__u12NoReload), 'the page was not reloaded').toBe(true);

            // A site announcement, with the email box ticked: the only row;
            // "Search" finds nothing for "workshop" and the row for
            // "maintenance"; edited in place (Rules 4–6, 16).
            await site.openSideTab('items');
            const siteId = await addAnnouncement(list, {title: 'Site maintenance', shortDescription: 'Sunday morning.', sendEmail: true});
            await expect(list.rows()).toHaveCount(1);
            await list.search('workshop');
            await expect(list.emptyMessage()).toBeVisible();
            await expect(list.rows()).toHaveCount(0);
            await list.search('maintenance');
            await expect(list.rows()).toHaveCount(1);
            await expect.poll(() => list.rowTitles()).toEqual(['Site maintenance']);
            const panel = await list.openEdit('Site maintenance');
            await panel.titleInput().fill('Site maintenance on Sunday');
            await panel.save();
            await expect(list.rows()).toHaveCount(1);
            await expect.poll(() => list.rowTitles()).toEqual(['Site maintenance on Sunday']);

            // The site's pages on: the site's Announcements page with its
            // heading, introduction and the summary; the site's home page
            // block, its heading for a screen reader only, and skip link, and
            // no link to the site's Announcements page; "Read More" opens the
            // announcement's page, whose breadcrumb carries that link and
            // opens the page; the scratch server's pages show none of it
            // (Rules 1, 9–11, 16).
            await sitePublic.goto();
            await expect(sitePublic.heading()).toHaveText('Announcements');
            await expect(sitePublic.container()).toContainText('News from the site.');
            await expect(sitePublic.articles()).toHaveCount(1);
            const summary = sitePublic.summary('Site maintenance on Sunday');
            await expect(summary.titleLink).toHaveText('Site maintenance on Sunday');
            await expect(summary.summary).toContainText('Sunday morning.');
            await expect(summary.readMoreVisible).toHaveText('Read More');
            await gotoHome(visitor, SITE);
            await expect(siteHome.section).toBeVisible();
            await siteHome.expectHeadingForScreenReader();
            await expect(siteHome.articles).toHaveCount(1);
            await expect(siteHome.first.titleLink).toHaveText('Site maintenance on Sunday');
            await expect(siteHome.first.summary).toContainText('Sunday morning.');
            await expect(siteHome.first.readMoreVisible).toHaveText('Read More');
            await expect(skipToAnnouncements(visitor)).toHaveText('Skip to announcements');
            const siteListLinks = async () =>
                visitor.locator('a[href]').evaluateAll((links) => links.map((a) => /** @type {HTMLAnchorElement} */ (a).pathname));
            expect((await siteListLinks()).filter((path) => siteListAddress.test(path)), 'no link to the Announcements page').toEqual([]);
            await siteHome.first.readMore.click();
            const siteView = new AnnouncementView(visitor, SITE);
            await expect(siteView.heading()).toHaveText('Site maintenance on Sunday');
            await expect(visitor).toHaveURL(new RegExp(`/${SITE}/(en/)?announcement/view/${siteId}$`));
            // The same read on this page finds the breadcrumb's link.
            expect((await siteListLinks()).filter((path) => siteListAddress.test(path))).toHaveLength(1);
            await siteView.breadcrumb().getByRole('link', {name: 'Announcements', exact: true}).click();
            await expect(visitor).toHaveURL(siteListAddress);
            await expect(sitePublic.heading()).toHaveText('Announcements');
            expect(await sitePublic.titles()).toEqual(['Site maintenance on Sunday']);
            const serverPublic = new PublicAnnouncements(visitor, tag);
            await serverPublic.goto();
            await expect(serverPublic.articles()).toHaveCount(0);
            await expect(serverPublic.container()).not.toContainText('Site maintenance');
            await gotoHome(visitor, tag);
            await expect(homeBlock(visitor).section).toHaveCount(0);
            await expect(visitor.locator('.pkp_structure_main')).not.toContainText('Site maintenance');

            // A server's announcement beside it, the control the silence
            // below rides on: "Journal notice", added on the scratch
            // server's Announcements page with the email box ticked, is the
            // first row (Rule 5).
            const serverPage = await (await asUser('admin')).newPage();
            const serverAdmin = new AnnouncementsPage(serverPage, tag);
            await serverAdmin.goto();
            await addAnnouncement(serverAdmin.list(), {title: 'Journal notice', sendEmail: true});
            await serverPage.close();

            // No email: the site's background jobs run; the mail catcher
            // holds no email titled "Site maintenance" for the Site
            // Administrator, read after "Journal notice", which the same run
            // did email to them, a role holder in the scratch server, had
            // arrived (the control) (Actors row 6; Rule 16).
            runJobs();
            await pkpMail.expectNone({
                to: ADMIN_MAIL,
                subject: 'Site maintenance',
                afterControl: {to: ADMIN_MAIL, subject: 'Journal notice', contains: tag},
            });
            expect(await pkpMail.count({to: ADMIN_MAIL, contains: 'Sunday morning.'}), 'no site announcement mail').toBe(0);

            // A site type: added with its toast and row (Rule 16).
            await site.goto();
            await site.openSideTab('types');
            const types = site.types();
            await types.openAdd();
            await types.nameInput('en').fill('Site news');
            await types.save();
            await expect(types.toast('Announcement type added.')).toBeVisible();
            await expect(types.row('Site news')).toHaveCount(1);

            // Deleted and switched off: the row gone; the box unticked and
            // saved; signed out, the site's Announcements page answers "404
            // Not Found" again and the home page has no block (Rules 2, 7, 16).
            // The site's type is removed first: the scenario leaves it,
            // but the site is shared state and the next run reads the
            // empty table (PRINCIPLES A7).
            await types.openRemove('Site news');
            await types.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click();
            await expect(types.toast('Announcement type removed.')).toBeVisible();
            await expect(types.row('Site news')).toHaveCount(0);
            await site.openSideTab('items');
            await list.deleteAnnouncement('Site maintenance on Sunday');
            await expect(list.emptyMessage()).toBeVisible();
            await site.openSideTab('settings');
            const formAgain = site.settingsForm();
            await expect(formAgain.enableBox()).toBeChecked();
            await formAgain.enableBox().uncheck();
            await formAgain.save();
            await expectNotFound(visitor, sitePublic.url());
            await gotoHome(visitor, SITE);
            await expect(siteHome.section).toHaveCount(0);
            await expect(skipToAnnouncements(visitor)).toHaveCount(0);
        } finally {
            await restoreSite(site);
        }
    });
});
