// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U57-languages-and-locales.spec.js
 *
 * Languages & locales — OPS suite of stable-3_5_0, the parallel half:
 * scenarios 4–9 (all common), in OPS vocabulary: a preprint server, its
 * Preprint Server Manager, "About the Server", Settings › Server ›
 * "Masthead" with its "Server title". Scenarios 1–3 change the site's own
 * language list and live in `serial/U57-languages-and-locales.spec.js`.
 * Spec: lines/stable-3_5_0/docs/specs/U57-languages-and-locales.md
 *
 * Deliberately NOT covered (register IDs; a 🐞 is never asserted as the
 * contract, a ❓ is parked, not a gap): A1 🐞, A2 ❓, A3 🐞, A5 🐞, A6 🐞,
 * A7 🐞, A8 🐞, A10 🐞, A12 ❓, A13 ❓, A14 🐞, A16 🐞, A18 🐞, A19 🐞, A20 ❓,
 * A21 🐞, A22 🐞, A23 🐞, A24 🐞, A25 ❓, A26 🐞, U07 OPS3 🐞.
 * The spec's Coverage section records everything else left out.
 *
 * Seeding (footnote s): each of scenarios 4–8 runs on its own scratch
 * preprint server from `POST scenarios/context` with throwaway `users[]`
 * (the username twice as password, `<username>@mail.test`), its languages
 * set with `context.supportedLocales` (English alone for 4–7, English and
 * French (Canada) for 8), `supportedFormLocales` left out (the primary
 * language alone under "Forms"), and "Language Toggle Block" placed with
 * `sidebar` (4 and 8). Scenario 4 adds an Author with a draft
 * (`submitted: false`, `participants: []`), scenario 5 a second server with
 * English and French (Canada) under "UI" and the same manager, scenario 7
 * an Author, scenario 8 a Reader, who starts as a signed-out visitor, signs
 * in on the page and becomes an Author by opening "Make a Submission", and
 * a second server with English alone under "UI" and no account. Scenario 4's
 * unsaved change picks the default theme's "Typography" radio "Noto Serif"
 * (`notoSerif`) and saves nothing. Scenario 9 reads
 * `publicknowledge` read-only as a signed-out visitor. Every signed-in
 * actor is opened through `asUser` (no default user, patterns.md "Fixture
 * selection"); a visitor is a browser context with an empty storage state
 * (parallel lesson 8); a visitor whose first language matters sends it as
 * `Accept-Language` (footnote s; the test browser's own "en-US" reads
 * English wherever it is offered). The notices at the top right
 * are read only by each scenario's own throwaway manager (parallel lesson
 * 2). Adding French under "Forms" on scratch servers of parallel tests can
 * race (A6, ci-triage "Two contexts adding French at the same moment"):
 * a red 500 there is that race, reported, never retried away.
 *
 * S5 and S7 run one after the other (a serial describe): each ticks French
 * as a form or submission language, which installs the French default email
 * data, and two such installs at once answer 500 (register A6).
 */
const {test: base, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {AboutPages, SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {
    JournalLanguagesTab,
    LanguageBlock,
    LanguageMenu,
    answeringDialogs,
    noticeDuring,
} = require('../../../../shared/playwright/pages/LanguagesPages.js');
const {startUrl, startFormLegend, currentRailStep, expectStep, expectWizardOpen, continueTo} = require('../pages/SubmissionWizardPages.js');

const T = 30_000;
const SEEDED = 'publicknowledge';

// ---- the words ----------------------------------------------------------------------
const SAVED = 'Locale settings saved.';
const SUB_UPDATED = 'Submission locales updated.';
const NOT_SAVED_ALERT = 'The language setting could not be saved. All options need to be enabled.';
const ONE_NEEDED = 'At least one locale needs to be selected.';
const FORM_CHANGED = 'The data on this form has changed. Do you wish to continue without saving?';
const REQUIRED = 'This field is required.';
const EN_PRIVACY =
    'The names and email addresses entered in this server site will be used exclusively for the stated purposes of this server and will not be made available for any other purpose or to any other party.';
const PRIVACY_FR = 'Déclaration de confidentialité';
const ABOUT_EN = 'About the Server';
const ABOUT_FR = 'À propos du serveur';
const EN_BOX = 'privacy-privacyStatement-control-en';
const FR_BOX = 'privacy-privacyStatement-control-fr_CA';
const HALF_DONE = '1/2 languages completed';
const ALL_DONE = '2/2 languages completed';
const NOT_FOUND = '404 Not Found';
/**
 * The public "About" menu's "Submissions" entry, in English on a page read in
 * French while French is no form language (U08 Rule 12); the page it opens
 * and that page's "Make a new submission", in French.
 */
const SUBMISSIONS_ENTRY = 'Submissions';
const SUBMISSIONS_FR = 'Soumissions';
const NEW_SUBMISSION_FR = 'Faire une nouvelle soumission';
/** "Make a Submission" in the two languages. */
const START_EN = 'Make a Submission';
const START_FR = 'Faire une soumission';
/** The top of the initials menu on a page read in English, and on one read in French. */
const MENU_EN = [
    {text: 'Change Language', ticked: null, heading: true},
    {text: 'English', ticked: true, heading: false},
    {text: 'français', ticked: false, heading: false},
];
const MENU_FR = [
    {text: 'Changer la langue', ticked: null, heading: true},
    {text: 'English', ticked: false, heading: false},
    {text: 'français', ticked: true, heading: false},
];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u57s${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account of the scratch server, named by the tag. */
function person(tag, key, givenName, familyName, roles) {
    return {username: `${tag}${key}`, givenName, familyName, email: `${tag}${key}@mail.test`, roles};
}

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    return (await asUser(username)).newPage();
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** An address ending in `/index.php/{ctx}[/{locale}]{rest}` (a home page may end in `/index`). */
function addressRe(ctx, locale, rest = '') {
    const seg = locale ? `/${locale}` : '';
    return rest ? new RegExp(`/index\\.php/${esc(ctx)}${seg}${esc(rest)}$`) : new RegExp(`/index\\.php/${esc(ctx)}${seg}(/index)?/?$`);
}

/** Visitors: browser contexts with no session, optionally preferring a language. */
const test = base.extend({
    newVisitor: async ({browser, baseURL}, use) => {
        const made = [];
        await use(async ({acceptLanguage} = {}) => {
            const options = {baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'};
            if (acceptLanguage) {
                options.locale = acceptLanguage;
                options.extraHTTPHeaders = {'Accept-Language': acceptLanguage};
            }
            const context = await browser.newContext(options);
            made.push(context);
            return context.newPage();
        });
        for (const context of made) {
            await context.close();
        }
    },
});

/** The language of the page as the document states it ("en", "fr-CA"). */
function html(page) {
    return page.locator('html');
}

/** A public page's heading. */
function heading(page) {
    return page.locator('.pkp_structure_main h1').first();
}

/** Press a box of "Website Languages" that saves: 200 and "Locale settings saved.". */
async function pressWebsite(tab, code, column) {
    await noticeDuring(tab.page, SAVED, async () => {
        const {response, alerts} = await tab.pressWebsite(code, column);
        expect(alerts, 'no alert').toEqual([]);
        expect(response.status()).toBe(200);
    });
}

/** Press a box or radio of "Submission Languages" that saves: 200 and "Locale settings saved.". */
async function pressSubmission(tab, code, column) {
    await noticeDuring(tab.page, SAVED, async () => {
        const {response, alerts} = await tab.pressSubmission(code, column);
        expect(alerts, 'no alert').toEqual([]);
        expect(response.status()).toBe(200);
    });
}

/** The "Submission Language" choices of the start form, by their words. */
function submissionLanguages(page) {
    return page.locator('fieldset.pkpFormField').filter({has: startFormLegend(page, 'Submission Language')}).locator('label');
}

/**
 * A radio of the theme form on Settings › Website › "Appearance" › "Theme",
 * by its group's legend and the name its label opens with ("Noto Serif: A
 * serif variant…").
 */
function typography(page, legend, name) {
    return page.getByRole('group', {name: legend, exact: true}).getByRole('radio', {name: new RegExp(`^${esc(name)}:`)});
}

/** Text of an HTML value without tags. */
const plain = (value) => (value || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

test.describe('languages and locales', () => {
    test('S4: a second interface language', async ({asUser, opsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        const manager = person(tag, 'mg', 'Mona', 'Manager', ['manager']);
        const author = person(tag, 'au', 'Anna', 'Author', ['author']);
        await opsApi.createContext({
            tag,
            context: {supportedLocales: ['en']},
            sidebar: ['languagetoggleblockplugin'],
            sections: [{abbrev: 'PRE', title: {en: 'Preprints'}, wordCount: 0}],
            users: [manager, author],
        });
        // The Author's submission, started and not yet submitted.
        const draft = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author.username,
            title: `Draft ${tag}`,
            submitted: false,
            participants: [],
        });
        const mp = await signedIn(asUser, manager.username);
        const vp = await newVisitor();
        const tab = new JournalLanguagesTab(mp, tag);
        const menu = new LanguageMenu(mp);
        const block = new LanguageBlock(vp);

        // One interface language: no block, no language in the address (Rules 17d, 19).
        await vp.goto(`/index.php/${tag}`);
        await expect(block.pageHeader).toBeVisible();
        await expect(vp).toHaveURL(addressRe(tag, ''));
        await expect(block.block).toHaveCount(0);
        await vp.goto(`/index.php/${tag}/fr_CA/about`);
        await expect(vp).toHaveURL(addressRe(tag, '', '/about'));
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        // …and no "Change Language" for the manager (Rule 20); "Edit Profile" is the control.
        await tab.goto();
        let lines = (await menu.read()).map((i) => i.text);
        expect(lines).toContain('Edit Profile');
        expect(lines).not.toContain('Change Language');

        // French ticked under "UI" (Rules 7, 9).
        await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();
        await pressWebsite(tab, 'fr_CA', 'uiLocale');
        await expect(tab.website.cell('fr_CA', 'uiLocale')).toBeChecked();

        // The visitor's pages (Rules 17a, 19).
        await vp.goto(`/index.php/${tag}`);
        await expect(vp).toHaveURL(addressRe(tag, 'en'));
        await expect(block.heading).toHaveText('Language');
        expect(await block.linkNames()).toEqual(['English', 'français']);

        // No French texts yet: French headings, the English statement (Rules 8a, 21).
        await vp.goto(`/index.php/${tag}/en/about/privacy`);
        await expect(vp.locator('.pkp_structure_main')).toContainText(EN_PRIVACY);
        await vp.goto(`/index.php/${tag}/fr_CA/about/privacy`);
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA');
        await expect(heading(vp)).toHaveText(PRIVACY_FR);
        await expect(vp.locator('.pkp_structure_main')).toContainText(EN_PRIVACY);

        // "Metadata" and "Default" bring none either: French (Canada) added as
        // a submission language, "Metadata" ticked alone, then both boxes empty
        // and "Default" pressed, which ticks both; after each the visitor's
        // French page, reloaded, still holds the English statement (Rules 10,
        // 14, 15a, 16). A server that has French texts shows no English
        // statement there: S8, read the same way.
        const stillEnglishStatement = async () => {
            await vp.reload();
            await expect(vp).toHaveURL(addressRe(tag, 'fr_CA', '/about/privacy'));
            await expect(heading(vp)).toHaveText(PRIVACY_FR);
            await expect(vp.locator('.pkp_structure_main')).toContainText(EN_PRIVACY);
        };
        const win = await tab.openAddRemove();
        await win.boxByLabel('[ fr_CA ] French (Canada)').check();
        await noticeDuring(mp, SUB_UPDATED, () => win.save());
        await expect(tab.submission.row('fr_CA')).toContainText('French (Canada)/français (Canada)');
        await pressSubmission(tab, 'fr_CA', 'submissionMetadataLocale');
        await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
        await stillEnglishStatement();
        await pressSubmission(tab, 'fr_CA', 'submissionMetadataLocale');
        await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
        await pressSubmission(tab, 'fr_CA', 'defaultSubmissionLocale');
        await expect(tab.submission.cell('fr_CA', 'defaultSubmissionLocale')).toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
        await stillEnglishStatement();

        // "Change Language" on the reloaded page, "Setup" and its side tab
        // "Languages" pressed, the address ending "#languages" (Fields;
        // Rules 17, 20, 20a).
        await tab.goto();
        await tab.pressLanguagesSideTab();
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website#languages$`));
        expect((await menu.read()).slice(0, 3)).toEqual(MENU_EN);

        // Chosen on a Settings side tab: Settings › Website reopens in French
        // on "Appearance" › "Theme" (Rules 20, 20a).
        await menu.choose('français', 'fr_CA');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/management/settings/website`));
        await expect(html(mp)).toHaveAttribute('lang', 'fr-CA');
        await expect(mp.locator('#appearance-button').first()).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(mp.getByRole('tabpanel', {name: 'Apparence', exact: true}).getByRole('tab', {selected: true})).toHaveText(/^\s*Thème\s*$/);
        await expect(mp.locator('#languageGridContainer')).toBeHidden();
        expect((await menu.read()).slice(0, 3)).toEqual(MENU_FR);

        // Chosen on the Dashboard, no submission open and no search typed
        // (A24): it reopens in English (Rules 20, 20c).
        await mp.goto(`/index.php/${tag}/dashboard/editorial`);
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/dashboard/editorial`));
        await expect(html(mp)).toHaveAttribute('lang', 'fr-CA');
        await menu.choose('English', 'en');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/dashboard/editorial`));
        await expect(html(mp)).toHaveAttribute('lang', 'en');
        expect((await menu.read())[0]).toEqual({text: 'Change Language', ticked: null, heading: true});

        // Chosen in the submission wizard: the Author's draft, opened from My
        // Submissions at "Details" and taken to "Upload Files", reopens in
        // French at the first step (Rule 20c).
        const ap = await signedIn(asUser, author.username);
        const mine = new MySubmissionsPage(ap, tag);
        await mine.goto();
        await mine.completeSubmissionButton(mine.row(draft.title)).click();
        await expectWizardOpen(ap);
        await expectStep(ap, 'Details');
        await expect(ap).toHaveURL(new RegExp(`/index\\.php/${tag}/en/submission\\?`));
        expect(new URL(ap.url()).searchParams.get('id')).toBe(String(draft.submissionId));
        await continueTo(ap, 'Upload Files');
        const authorMenu = new LanguageMenu(ap);
        expect((await authorMenu.read()).slice(0, 3)).toEqual(MENU_EN);
        await authorMenu.choose('français', 'fr_CA');
        await expect(ap).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/submission\\?`));
        expect(new URL(ap.url()).searchParams.get('id'), 'the same submission').toBe(String(draft.submissionId));
        await expect(html(ap)).toHaveAttribute('lang', 'fr-CA');
        await expectStep(ap, 'Détails');
        await expect(currentRailStep(ap), 'one step is open').toHaveCount(1);

        // An unsaved change: "Noto Serif" picked under "Typography" and not
        // saved; "français" reopens Settings › Website in French on
        // "Appearance" › "Theme" without asking (no dialog of the page's or
        // the browser's), and back in English "Noto Serif" is not picked, the
        // saved "Noto Sans" being the control (Rules 20a, 20b; footnote o).
        await mp.goto(`/index.php/${tag}/management/settings/website`);
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website$`));
        await expect(mp.locator('#appearance-button').first()).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(mp.getByRole('tabpanel', {name: 'Appearance', exact: true}).getByRole('tab', {selected: true})).toHaveText(/^\s*Theme\s*$/);
        await expect(typography(mp, 'Typography', 'Noto Sans')).toBeChecked({timeout: T});
        await expect(typography(mp, 'Typography', 'Noto Serif')).not.toBeChecked();
        await typography(mp, 'Typography', 'Noto Serif').check();
        await expect(typography(mp, 'Typography', 'Noto Serif')).toBeChecked();
        const asked = [];
        const onDialog = (dialog) => {
            asked.push(dialog.type());
            dialog.accept().catch(() => {});
        };
        mp.on('dialog', onDialog);
        try {
            await menu.choose('français', 'fr_CA');
            await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/management/settings/website$`));
            await expect(html(mp)).toHaveAttribute('lang', 'fr-CA');
            await expect(mp.locator('#appearance-button').first()).toHaveAttribute('aria-selected', 'true', {timeout: T});
            await expect(mp.getByRole('tabpanel', {name: 'Apparence', exact: true}).getByRole('tab', {selected: true})).toHaveText(/^\s*Thème\s*$/);
            await expect(mp.locator('input[name="typography"]').first()).toBeVisible({timeout: T});
            await expect(mp.getByRole('dialog')).toHaveCount(0);
        } finally {
            mp.off('dialog', onDialog);
        }
        expect(asked, 'no question on leaving the unsaved change').toEqual([]);
        await menu.choose('English', 'en');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website$`));
        await expect(html(mp)).toHaveAttribute('lang', 'en');
        await expect(typography(mp, 'Typography', 'Noto Sans')).toBeChecked({timeout: T});
        await expect(typography(mp, 'Typography', 'Noto Serif')).not.toBeChecked();

        // French unticked (Rules 9, 17d).
        await tab.goto();
        await pressWebsite(tab, 'fr_CA', 'uiLocale');
        await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();
        await vp.goto(`/index.php/${tag}/fr_CA/about/privacy`);
        await expect(vp).toHaveURL(addressRe(tag, '', '/about/privacy'));
        await expect(html(vp)).toHaveAttribute('lang', 'en');
        await expect(heading(vp)).toHaveText('Privacy Statement');
        await expect(block.block).toHaveCount(0);
        await tab.goto();
        lines = (await menu.read()).map((i) => i.text);
        expect(lines).toContain('Edit Profile');
        expect(lines).not.toContain('Change Language');

        // Control: "Forms" stayed unticked, and "Privacy Statement" has no "French" (Rule 10).
        await expect(tab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
        await expect(tab.website.cell('en', 'formLocale')).toBeChecked();
        const privacy = await tab.pressSetupSideTab('privacy');
        await expect(privacy.saveButton).toBeVisible();
        await expect(privacy.languageButtons()).toHaveCount(0);
    });

    test.describe('the French form-language installs, one at a time', () => {
        // Register A6: two French installs of the default email data at once answer 500.
        test.describe.configure({mode: 'serial'});

        test('S5: a second form language', async ({asUser, opsApi}, testInfo) => {
            test.slow();
            const tag = makeTag(5, testInfo);
            const manager = person(tag, 'mg', 'Mona', 'Manager', ['manager']);
            await opsApi.createContext({tag, context: {supportedLocales: ['en']}, users: [manager]});
            // The second server, created with French under "UI", the same manager's.
            const second = `${tag}b`;
            await opsApi.createContext({
                tag: second,
                context: {supportedLocales: ['en', 'fr_CA']},
                users: [{username: manager.username, roles: ['manager']}],
            });
            const mp = await signedIn(asUser, manager.username);
            const tab = new JournalLanguagesTab(mp, tag);

            // One form language: no language buttons (Rule 10).
            let privacy = await tab.reloadedSetupSideTab('privacy');
            await expect(privacy.saveButton).toBeVisible();
            await expect(privacy.languageButtons()).toHaveCount(0);

            // French ticked under "Forms" alone (Rules 7, 10).
            await tab.goto();
            await pressWebsite(tab, 'fr_CA', 'formLocale');
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();

            // The other side tabs, without a reload (Rule 10b): "Privacy
            // Statement" has a "French" button, the French box is empty and
            // the globe icon at each box says "1/2 languages completed" when
            // the pointer rests on it.
            privacy = await tab.pressSetupSideTab('privacy');
            await expect(privacy.languageButton('French')).toHaveCount(1);
            await privacy.languageButton('French').click();
            await expect(privacy.richBody(FR_BOX)).toBeVisible();
            await expect.poll(async () => plain(await privacy.richContent(EN_BOX))).toContain(EN_PRIVACY);
            expect(await privacy.richContent(FR_BOX)).toBe('');
            for (const box of [EN_BOX, FR_BOX]) {
                await privacy.expectLanguagesCompleted(box, HALF_DONE);
            }

            // Saved with the French box empty, nothing typed: "Saved" (Rule 10b).
            expect(await privacy.richContent(FR_BOX), 'the French box is empty when saved').toBe('');
            await privacy.save();

            // After a reload the box is filled, the save having erased nothing
            // (Rules 10a, 10b), on a preprint server with an internal name
            // (U07 OPS3), whose words this suite does not read.
            privacy = await tab.reloadedSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            await expect(privacy.richBody(FR_BOX)).toBeVisible();
            expect(plain(await privacy.richContent(FR_BOX)), 'the French box is filled').not.toBe('');

            // A text of the server's own.
            await privacy.typeRich(FR_BOX, 'Notre politique.');
            await privacy.save();

            // "Forms" unticked and ticked again: the French text stays (Rule 10a).
            await tab.goto();
            await pressWebsite(tab, 'fr_CA', 'formLocale');
            await expect(tab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
            await pressWebsite(tab, 'fr_CA', 'formLocale');
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            privacy = await tab.reloadedSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            expect(plain(await privacy.richContent(FR_BOX))).toBe('Notre politique.');

            // "Submissions" ticked (Rules 14, 15a).
            await tab.goto();
            const win = await tab.openAddRemove();
            await win.box('fr_CA').check();
            await noticeDuring(mp, SUB_UPDATED, () => win.save());
            await expect(tab.submission.row('fr_CA')).toContainText('French (Canada)/français (Canada)');
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();
            await pressSubmission(tab, 'fr_CA', 'submissionLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
            privacy = await tab.reloadedSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            expect(plain(await privacy.richContent(FR_BOX))).toBe('Notre politique.');

            // A server created with French: "Forms" ticked, and without a
            // reload the French box is filled already (its words are U07
            // OPS3's, not read), each globe icon at "2/2 languages completed"
            // (Rules 8a, 10b; A5 not read).
            const menu = new LanguageMenu(mp);
            const secondTab = new JournalLanguagesTab(mp, second);
            await secondTab.goto();
            await expect(secondTab.website.cell('fr_CA', 'uiLocale')).toBeChecked();
            await expect(secondTab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
            await pressWebsite(secondTab, 'fr_CA', 'formLocale');
            await expect(secondTab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            privacy = await secondTab.pressSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            await expect(privacy.richBody(FR_BOX)).toBeVisible();
            await expect.poll(async () => plain(await privacy.richContent(FR_BOX)), 'the French box is filled').not.toBe('');
            for (const box of [EN_BOX, FR_BOX]) {
                await privacy.expectLanguagesCompleted(box, ALL_DONE);
            }
            expect((await menu.read())[0], 'French under "UI" here: the menu has "Change Language"').toEqual(MENU_EN[0]);

            // Control: none on the first server, French being a form language
            // only there (Rules 9, 10, 20).
            await tab.goto();
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();
            const lines = (await menu.read()).map((i) => i.text);
            expect(lines).toContain('Edit Profile');
            expect(lines).not.toContain('Change Language');
        });

        test('S7: submission languages', async ({asUser, opsApi}, testInfo) => {
            test.slow();
            const tag = makeTag(7, testInfo);
            const manager = person(tag, 'mg', 'Mona', 'Manager', ['manager']);
            const author = person(tag, 'au', 'Anna', 'Author', ['author']);
            await opsApi.createContext({tag, context: {supportedLocales: ['en']}, users: [manager, author]});
            const mp = await signedIn(asUser, manager.username);
            const ap = await signedIn(asUser, author.username);
            const tab = new JournalLanguagesTab(mp, tag);

            // The window (Fields; Rule 14).
            await tab.goto();
            expect(await tab.submission.codes()).toEqual(['en']);
            let win = await tab.openAddRemove();
            await expect(win.group).toBeVisible();
            await expect(win.group).toContainText('Select submission and metadata languages.');
            expect(await win.boxes.count(), 'one box per language of the world').toBeGreaterThan(300);
            await expect(win.boxByLabel('[ fr_CA ] French (Canada)')).toBeVisible();
            await expect(win.box('en')).toBeChecked();
            await expect(win.box('fr_CA')).not.toBeChecked();
            await expect(win.saveButton).toBeVisible();
            await expect(win.cancelButton).toBeVisible();

            // Left unsaved: the question, "OK", nothing saved (Fields).
            await win.box('fr_CA').check();
            await win.box('fr_CA').blur();
            expect(await win.closeAnswering('accept')).toBe(FORM_CHANGED);
            await expect(win.form).toBeHidden({timeout: T});
            expect(await tab.submission.codes()).toEqual(['en']);

            // The Escape key asks the same question, and its "Cancel" keeps the
            // window; the window's own "Cancel" closes it without asking; the
            // list as it was (Fields).
            win = await tab.openAddRemove();
            await expect(win.box('fr_CA')).not.toBeChecked();
            await win.box('fr_CA').check();
            await win.box('fr_CA').blur();
            expect(await win.escapeAnswering('dismiss')).toBe(FORM_CHANGED);
            await expect(win.form).toBeVisible();
            await expect(win.box('fr_CA')).toBeChecked();
            expect(await win.cancel(), 'the window closed without a question').toEqual([]);
            expect(await tab.submission.codes()).toEqual(['en']);

            // Left for another address: French (Canada) ticked in the open
            // window, Settings › Server's address opened; the browser's own
            // page-leave question (a beforeunload dialog: its type asserted,
            // never its words), and no other; accepted, Settings › Server is
            // on screen, and the list still English alone (Fields; note s).
            win = await tab.openAddRemove();
            await expect(win.box('fr_CA')).not.toBeChecked();
            await win.box('fr_CA').check();
            await win.box('fr_CA').blur();
            const serverSettings = new SettingsPages(mp, tag, {locale: 'en'});
            const asked = await answeringDialogs(mp, [], () => serverSettings.goto('journal'));
            expect(asked.map((d) => d.type)).toEqual(['beforeunload']);
            await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}(/en)?/management/settings/context$`));
            await expect(serverSettings.heading).toHaveText('Server Settings');
            await expect(serverSettings.topTabs.filter({hasText: 'Masthead'})).toBeVisible();
            await expect(win.form).toHaveCount(0);
            await tab.goto();
            await expect(tab.submission.row('en')).toBeVisible();
            await expect(tab.submission.row('fr_CA')).toHaveCount(0);
            expect(await tab.submission.codes()).toEqual(['en']);

            // Nothing ticked: refused, the window stays open with English
            // ticked again, and a second "Save" keeps the list (Fields).
            win = await tab.openAddRemove();
            await expect(win.box('fr_CA')).not.toBeChecked();
            await win.box('en').uncheck();
            await noticeDuring(mp, ONE_NEEDED, () => win.pressSave());
            await expect(win.form).toBeVisible();
            await expect(win.box('en')).toBeChecked();
            await noticeDuring(mp, SUB_UPDATED, () => win.save());
            expect(await tab.submission.codes()).toEqual(['en']);

            // French (Canada) added (Rule 14).
            win = await tab.openAddRemove();
            await win.box('fr_CA').check();
            await noticeDuring(mp, SUB_UPDATED, () => win.save());
            expect((await tab.submission.codes()).sort()).toEqual(['en', 'fr_CA']);
            await expect(tab.submission.row('fr_CA')).toContainText('French (Canada)/français (Canada)');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();

            // "Submissions" ticked: "Metadata" with it (Rule 15a).
            await pressSubmission(tab, 'fr_CA', 'submissionLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();

            // The Author's submission: the wizard asks for the language (Rule 15).
            await ap.goto(startUrl(tag));
            await expect(ap.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
            await expect(startFormLegend(ap, 'Submission Language')).toBeVisible();
            await expect(ap.locator('input[name="locale"]')).toHaveCount(2);

            // The columns together (Rules 15a, 15b).
            await pressSubmission(tab, 'fr_CA', 'submissionMetadataLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
            await pressSubmission(tab, 'fr_CA', 'submissionLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
            await pressSubmission(tab, 'fr_CA', 'submissionLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();

            // The "Default" row's boxes cannot be unticked (Rule 15c).
            for (const column of ['submissionLocale', 'submissionMetadataLocale']) {
                const {alerts} = await tab.pressSubmission('en', column);
                expect(alerts).toEqual([NOT_SAVED_ALERT]);
                await expect(tab.submission.cell('en', column)).toBeChecked();
            }

            // Another "Default" (Rule 16).
            await pressSubmission(tab, 'fr_CA', 'defaultSubmissionLocale');
            await expect(tab.submission.cell('fr_CA', 'defaultSubmissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'defaultSubmissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();

            // The "Default" language removed and Afrikaans added in one "Save":
            // Afrikaans, first by its code, is the "Default" (Rule 14).
            win = await tab.openAddRemove();
            await win.box('fr_CA').uncheck();
            await win.boxByLabel('[ af ] Afrikaans').check();
            await noticeDuring(mp, SUB_UPDATED, () => win.save());
            await expect(tab.submission.row('af')).toBeVisible();
            await expect(tab.submission.row('fr_CA')).toHaveCount(0);
            expect((await tab.submission.codes()).sort()).toEqual(['af', 'en']);
            await expect(tab.submission.cell('af', 'defaultSubmissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'defaultSubmissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('af', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('af', 'submissionMetadataLocale')).toBeChecked();

            // The "Default" language removed: English the "Default" again (Rule 14).
            win = await tab.openAddRemove();
            await win.box('af').uncheck();
            await noticeDuring(mp, SUB_UPDATED, () => win.save());
            await expect(tab.submission.row('af')).toHaveCount(0);
            expect(await tab.submission.codes()).toEqual(['en']);
            await expect(tab.submission.cell('en', 'defaultSubmissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'submissionMetadataLocale')).toBeChecked();

            // A language the site does not have: Swahili, added and ticked
            // under "Submissions", is offered to the Author beside English
            // (Rules 1, 14, 15).
            await expect(tab.website.row('en')).toBeVisible();
            await expect(tab.website.row('sw'), 'the site does not have Swahili').toHaveCount(0);
            win = await tab.openAddRemove();
            await win.boxByLabel('[ sw ] Swahili').check();
            await noticeDuring(mp, SUB_UPDATED, () => win.save());
            await expect(tab.submission.row('sw')).toBeVisible();
            await pressSubmission(tab, 'sw', 'submissionLocale');
            await expect(tab.submission.cell('sw', 'submissionLocale')).toBeChecked();
            await ap.goto(startUrl(tag));
            await expect(ap.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
            await expect(startFormLegend(ap, 'Submission Language')).toBeVisible();
            await expect(submissionLanguages(ap)).toHaveCount(2);
            expect((await submissionLanguages(ap).allInnerTexts()).map((s) => s.trim()).sort()).toEqual(['English', 'Swahili']);

            // Control: "Submissions" unticked on Swahili, and no "Submission
            // Language" with one submission language (Rules 15, 16).
            await pressSubmission(tab, 'sw', 'submissionLocale');
            await expect(tab.submission.cell('sw', 'submissionLocale')).not.toBeChecked();
            await ap.goto(startUrl(tag));
            await expect(ap.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
            await expect(ap.locator('iframe[id^="startSubmission-title-control"]')).toBeVisible();
            await expect(startFormLegend(ap, 'Submission Language')).toHaveCount(0);
            await expect(ap.locator('input[name="locale"]')).toHaveCount(0);
        });
    });

    test('S6: another primary language for the server', async ({asUser, opsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const manager = person(tag, 'mg', 'Mona', 'Manager', ['manager']);
        await opsApi.createContext({tag, context: {supportedLocales: ['en']}, users: [manager]});
        const mp = await signedIn(asUser, manager.username);
        const tab = new JournalLanguagesTab(mp, tag);
        try {
            // French made primary, with no question (Rule 11).
            await tab.goto();
            await pressWebsite(tab, 'fr_CA', 'contextPrimary');
            await expect(tab.website.cell('fr_CA', 'contextPrimary')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();

            // The other side tabs, without a reload: "Privacy Statement" has no
            // "French" button, nor any other (Rule 11); after the reload below
            // the form has both languages, read the same way.
            const unreloaded = await tab.pressSetupSideTab('privacy');
            await expect(unreloaded.richBody(EN_BOX)).toBeVisible();
            await expect(unreloaded.languageButton('French')).toHaveCount(0);
            await expect(unreloaded.languageButtons()).toHaveCount(0);

            // The primary language's boxes (Rule 12).
            await tab.openTab();
            for (const column of ['uiLocale', 'formLocale']) {
                const {alerts} = await tab.pressWebsite('fr_CA', column);
                expect(alerts).toEqual([NOT_SAVED_ALERT]);
                await expect(tab.website.cell('fr_CA', column)).toBeChecked();
            }

            // From here the addresses name English, so what the manager reads on
            // the now French-primary server rests on no browser language.
            const tabEn = new JournalLanguagesTab(mp, tag, {locale: 'en'});
            await tabEn.goto();
            await expect(tabEn.website.cell('fr_CA', 'uiLocale')).toBeChecked();
            await expect(tabEn.website.cell('fr_CA', 'formLocale')).toBeChecked();

            // No default texts: the French box, now the primary one, is empty (Rule 11).
            const privacy = await tabEn.pressSetupSideTab('privacy');
            await expect(privacy.languageButton('English')).toBeVisible();
            await expect(privacy.richBody(FR_BOX)).toBeVisible();
            expect(plain(await privacy.richContent(FR_BOX))).toBe('');

            // Required in French: "Server title" (Rule 11; U07 Rule 11).
            const masthead = await new SettingsPages(mp, tag, {locale: 'en'}).openJournalTab('Masthead');
            await masthead.saveButton.click();
            await expect(masthead.fieldError('masthead-name-control-fr_CA')).toHaveText(REQUIRED, {timeout: T});
            await expect(masthead.control('masthead-name-control-fr_CA')).toHaveValue('');

            // The first visitor (German, which the server does not offer): French (Rules 11, 18).
            const v1 = await newVisitor({acceptLanguage: 'de'});
            await v1.goto(`/index.php/${tag}`);
            await expect(v1).toHaveURL(addressRe(tag, 'fr_CA'));
            await expect(html(v1)).toHaveAttribute('lang', 'fr-CA');

            // The third visitor, listing "en-US" alone: English (Settings bullet 5).
            const v3 = await newVisitor({acceptLanguage: 'en-US'});
            await v3.goto(`/index.php/${tag}`);
            await expect(v3).toHaveURL(addressRe(tag, 'en'));
            await expect(html(v3)).toHaveAttribute('lang', 'en');

            // Control: the second visitor ("en"): English (Rule 18; Settings bullet 5).
            const v2 = await newVisitor({acceptLanguage: 'en'});
            await v2.goto(`/index.php/${tag}`);
            await expect(v2).toHaveURL(addressRe(tag, 'en'));
            await expect(html(v2)).toHaveAttribute('lang', 'en');
        } finally {
            // Put English back as the primary language: a context left
            // French-primary with no French name shows an empty name in the
            // site's lists other suites read (the Site Settings "Bulk Emails" boxes).
            await tab.goto();
            if (!(await tab.website.cell('en', 'contextPrimary').isChecked())) {
                const back = await tab.pressWebsite('en', 'contextPrimary');
                expect(back.response.status(), 'English primary again').toBe(200);
            }
            await expect(tab.website.cell('en', 'contextPrimary')).toBeChecked();
        }
    });

    test('S8: switching with the "Language" block', async ({asUser, opsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(8, testInfo);
        const manager = person(tag, 'mg', 'Mona', 'Manager', ['manager']);
        const reader = person(tag, 'rd', 'Rhea', 'Reader', ['reader']);
        await opsApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA']},
            sidebar: ['languagetoggleblockplugin'],
            users: [manager, reader],
        });
        // A second scratch server of the site, English alone under "UI", no account (footnote s).
        const second = `${tag}b`;
        await opsApi.createContext({tag: second, context: {supportedLocales: ['en']}});
        const vp = await newVisitor();
        const block = new LanguageBlock(vp);

        // The block: both entries links, neither marked (Fields; Rules 17a, 19).
        await vp.goto(`/index.php/${tag}`);
        await expect(vp).toHaveURL(addressRe(tag, 'en'));
        await expect(block.heading).toHaveText('Language');
        expect(await block.linkNames()).toEqual(['English', 'français']);
        await expect(block.items).toHaveCount(2);
        const [englishLook, frenchLook] = await block.entryLooks();
        expect(englishLook, 'nothing marks the language being read').toBe(frenchLook);
        await vp.goto(`/index.php/${tag}/en/about`);
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        expect(await block.linkNames()).toEqual(['English', 'français']);

        // The "404 Not Found" page has no block (Rules 17c, 19); back on
        // "About the Server" the block again, read the same way.
        await vp.goto(`/index.php/${tag}/xx/about`);
        await expect(vp.getByRole('heading', {level: 1})).toHaveText(NOT_FOUND);
        await expect(block.block).toHaveCount(0);
        await vp.goto(`/index.php/${tag}/en/about`);
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        await expect(block.heading).toHaveText('Language');

        // "français" chosen on "About the Server": the page it opens reads in
        // French (where it lands is A3's, not read); then the server's home
        // by its own address (Fields; Rules 17a, 18, 19).
        await block.link('français').click();
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA', {timeout: T});
        await vp.goto(`/index.php/${tag}`);
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA'));
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA');
        await expect(block.heading).toHaveText('Langue');

        // The texts the server was created with (Rule 8a): French, not the
        // English statement (their words are OPS3's, not read here).
        await vp.goto(`/index.php/${tag}/about/privacy`);
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA', '/about/privacy'));
        await expect(heading(vp)).toHaveText(PRIVACY_FR);
        await expect(vp.locator('.pkp_structure_main')).not.toContainText(EN_PRIVACY);
        // A preprint server has no "For Readers" page.
        await vp.goto(`/index.php/${tag}/fr_CA/information/readers`);
        await expect(vp.getByRole('heading', {level: 1})).toHaveText(NOT_FOUND);

        // Signed in: the server's home, French, no initials menu; Profile's
        // menu in French with the tick beside "français" (Fields; Rules 18, 20).
        await vp.goto(`/index.php/${tag}/login`);
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA', '/login'));
        await new LoginPage(vp).signIn(reader.username, `${reader.username}${reader.username}`);
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA'), {timeout: T});
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA');
        await expect(vp.locator('#navigationUser')).toContainText(reader.username);
        await expect(vp.locator('[data-cy="app-user-nav"]')).toHaveCount(0);
        await vp.goto(`/index.php/${tag}/user/profile`);
        await expect(vp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/user/profile`));
        const menu = new LanguageMenu(vp);
        expect((await menu.read()).slice(0, 3)).toEqual(MENU_FR);

        // "Make a Submission", reached from the public About › "Submissions" in
        // French: its initials menu offers the same links, and reopens it in
        // English and in French again (Actors row 6; Rule 20).
        const about = new AboutPages(vp, tag, {locale: 'fr_CA'});
        await about.gotoHome();
        await about.chooseFromAboutMenu(SUBMISSIONS_ENTRY);
        await expect(about.heading).toHaveText(SUBMISSIONS_FR);
        await about.main.getByRole('link', {name: NEW_SUBMISSION_FR, exact: true}).click();
        const startHeading = (name) => vp.getByRole('heading', {name, exact: true, level: 1});
        await expect(startHeading(START_FR)).toBeVisible({timeout: T});
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA', '/submission'));
        expect((await menu.read()).slice(0, 3)).toEqual(MENU_FR);
        await menu.choose('English', 'en');
        await expect(vp).toHaveURL(addressRe(tag, 'en', '/submission'));
        await expect(startHeading(START_EN)).toBeVisible({timeout: T});
        expect((await menu.read()).slice(0, 3)).toEqual(MENU_EN);
        await menu.choose('français', 'fr_CA');
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA', '/submission'));
        await expect(startHeading(START_FR)).toBeVisible({timeout: T});

        // Signed out: still French (Rule 18).
        await menu.openUserMenu();
        await menu.userMenu.locator('a[href*="/login/signOut"]').click();
        await vp.waitForURL((url) => !url.pathname.endsWith('/submission'), {timeout: T, waitUntil: 'commit'});
        await vp.goto(`/index.php/${tag}`);
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA'));
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA');
        await expect(block.heading).toHaveText('Langue');
        await expect(vp.locator('#navigationUser')).not.toContainText(reader.username);

        // A one-language server's address with its language: the second
        // server's /en/about forwards to its bare /about, in English (the
        // server-log error behind it is A19's, never asserted); then the
        // first server's bare home opens in English, "en" in its address,
        // where it opened "fr_CA" just before (Rule 17d).
        await vp.goto(`/index.php/${second}/en/about`);
        await expect(vp).toHaveURL(addressRe(second, '', '/about'));
        await expect(html(vp)).toHaveAttribute('lang', 'en');
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        await vp.goto(`/index.php/${tag}`);
        await expect(vp).toHaveURL(addressRe(tag, 'en'));
        await expect(html(vp)).toHaveAttribute('lang', 'en');
        await expect(block.heading).toHaveText('Language');

        // The same address with another language: the first server read in
        // French again, the second server's /fr_CA/about forwards to its bare
        // /about, in English, and the first server's bare home opens in
        // English again (Rules 17b, 17d).
        await vp.goto(`/index.php/${tag}/fr_CA/about`);
        await expect(vp).toHaveURL(addressRe(tag, 'fr_CA', '/about'));
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA');
        await expect(heading(vp)).toHaveText(ABOUT_FR);
        await vp.goto(`/index.php/${second}/fr_CA/about`);
        await expect(vp).toHaveURL(addressRe(second, '', '/about'));
        await expect(html(vp)).toHaveAttribute('lang', 'en');
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        await vp.goto(`/index.php/${tag}`);
        await expect(vp).toHaveURL(addressRe(tag, 'en'));
        await expect(html(vp)).toHaveAttribute('lang', 'en');
        await expect(block.heading).toHaveText('Language');

        // Control: the manager's own browser reads English, and "Privacy
        // Statement" has no "French", French not being a form language (Rules 8a, 18).
        const mp = await signedIn(asUser, manager.username);
        const privacy = await new SettingsPages(mp, tag).openWebsiteSetupTab('privacy');
        await expect(html(mp)).toHaveAttribute('lang', 'en');
        await expect(privacy.saveButton).toBeVisible();
        await expect(privacy.languageButtons()).toHaveCount(0);
    });

    test('S9: addresses with a language', async ({newVisitor}) => {
        const vp = await newVisitor();
        const block = new LanguageBlock(vp);

        // No language in the address: English, no block (Rule 17a; Settings bullet 1).
        await vp.goto(`/index.php/${SEEDED}/about`);
        await expect(vp).toHaveURL(addressRe(SEEDED, 'en', '/about'));
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        await expect(html(vp)).toHaveAttribute('lang', 'en');
        await expect(block.pageHeader).toBeVisible();
        await expect(block.block).toHaveCount(0);

        // French in the address, then kept (Rules 17b, 18).
        await vp.goto(`/index.php/${SEEDED}/fr_CA/about`);
        await expect(heading(vp)).toHaveText(ABOUT_FR);
        await expect(html(vp)).toHaveAttribute('lang', 'fr-CA');
        await vp.goto(`/index.php/${SEEDED}/about`);
        await expect(vp).toHaveURL(addressRe(SEEDED, 'fr_CA', '/about'));
        await expect(heading(vp)).toHaveText(ABOUT_FR);

        // A language the server does not offer (Rule 17c).
        await vp.goto(`/index.php/${SEEDED}/de/about`);
        await expect(vp).toHaveURL(addressRe(SEEDED, 'fr_CA', '/about'));
        await expect(heading(vp)).toHaveText(ABOUT_FR);

        // No language code (Rule 17c).
        await vp.goto(`/index.php/${SEEDED}/xx/about`);
        await expect(vp.getByRole('heading', {name: NOT_FOUND})).toBeVisible();

        // Control: "en" in the address wins over the remembered French (Rule 18).
        await vp.goto(`/index.php/${SEEDED}/en/about`);
        await expect(vp).toHaveURL(addressRe(SEEDED, 'en', '/about'));
        await expect(heading(vp)).toHaveText(ABOUT_EN);
        await expect(html(vp)).toHaveAttribute('lang', 'en');
    });
});
