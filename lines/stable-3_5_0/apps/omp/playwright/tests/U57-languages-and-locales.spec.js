// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U57-languages-and-locales.spec.js
 *
 * Languages & locales — OMP suite of stable-3_5_0, parallel part: scenarios
 * 4–9 (all common), in OMP vocabulary: a press, its Press Manager, "About
 * the Press", Settings › Press › "Masthead" with its "Press Name".
 * Scenarios 1–3 change the site's own language list and live in
 * `serial/U57-languages-and-locales.spec.js`.
 * Spec: lines/stable-3_5_0/docs/specs/U57-languages-and-locales.md
 *
 * Deliberately NOT covered (the spec's Findings register; a 🐞 is never
 * asserted as the contract, a ❓ is parked, not a gap; the spec's Coverage
 * section records the rest): A1 🐞, A2 ❓, A3 🐞, A5 🐞, A6 🐞, A7 🐞, A8 🐞,
 * A10 🐞, A12 ❓, A13 ❓, A14 🐞, A16 🐞, A18 🐞, A19 🐞, A20 ❓, A21 🐞,
 * A22 🐞, A23 🐞, A24 🐞, A25 ❓, A26 🐞; OMP1 ✅ is read by the serial file.
 *
 * Seeding (footnote s): every scenario runs on its own scratch press from
 * `POST scenarios/context` (`context.supportedLocales` for "UI", the
 * primary language alone under "Forms" and "Submissions" by default,
 * `sidebar: ['languagetoggleblockplugin']` for the block) with throwaway
 * accounts (`users[]`, the username twice as password, `<username>@mail.test`);
 * scenario 4's draft comes from `POST scenarios/submission`; scenario 9 reads
 * `publicknowledge` as seeded, read-only. Every signed-in actor is opened
 * through `asUser`; a visitor is a browser context with an empty storage
 * state (patterns.md parallel lesson 8) whose language is its own: the test
 * browser sends "en-US" (footnote s), a visitor who must ask for another
 * sends it as `Accept-Language` and `locale`. No site setting changes here,
 * so the suite runs in the parallel project.
 *
 * S7's "Left for another address" opens Settings › Press's address
 * (`{press}/en/management/settings/context`, footnote s) with `page.goto()`
 * over the changed "Add/Remove Languages" window; the browser's
 * `beforeunload` question is read from the dialogs the page raises
 * (`recordBrowserDialogs`, accepted) and its type.
 *
 * S5 and S7 run one after the other (a serial describe): each ticks French
 * as a form or submission language, which installs the French default email
 * data, and two such installs at once answer 500 (register A6).
 */
const {test: base, expect} = require('../support/fixtures.js');
const {
    STEPS,
    FR,
    startUrl,
    startFormLegend,
    expectWizardOpen,
    expectStep,
    currentRailStep,
    continueTo,
} = require('../pages/SubmissionWizardPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {AboutPages, SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {
    JournalLanguagesTab,
    LanguageBlock,
    LanguageMenu,
    noticeDuring,
} = require('../../../../shared/playwright/pages/LanguagesPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const SEEDED = 'publicknowledge';
const SAVED = 'Locale settings saved.';
const SUBMISSION_SAVED = 'Submission locales updated.';
const REFUSED = 'The language setting could not be saved. All options need to be enabled.';
const LEAVE = 'The data on this form has changed. Do you wish to continue without saving?';
const NONE_SELECTED = 'At least one locale needs to be selected.';
const REQUIRED = 'This field is required.';
const CHANGE_LANGUAGE = 'Change Language';
const CHANGE_LANGUAGE_FR = 'Changer la langue';
const EDIT_PROFILE = 'Edit Profile';
const ABOUT_EN = 'About the Press';
const ABOUT_FR = 'A propos de la presse';
const PRIVACY_FR_HEADING = 'Déclaration de confidentialité';
/** The opening words of the application's default privacy statements (locale/{en,fr_CA}/default.po). */
const PRIVACY_EN_TEXT = 'The names and email addresses entered in this press site will be used exclusively';
const PRIVACY_FR_TEXT = 'Les noms et adresses courriel saisis sur ce site de presse seront utilisés';
const OUR_POLICY = 'Notre politique.';
const HALF_DONE = '1/2 languages completed';
const ALL_DONE = '2/2 languages completed';
/** The "Privacy Statement" form's English and French boxes. */
const EN_BOX = 'privacy-privacyStatement-control-en';
const FR_BOX = 'privacy-privacyStatement-control-fr_CA';
/** The opening words of a press's French default "For Readers" text (locale/fr_CA/default.po). */
const READERS_FR_TEXT = "Nous encourageons les lecteurs à s'abonner au service d'avis de publication de cette presse.";
const NOT_FOUND = '404 Not Found';
/**
 * The header menu's "About" › "Submissions", named in English on a French
 * page while French is no form language (U08 Rule 12), and the page it opens.
 */
const SUBMISSIONS = 'Submissions';
const SUBMISSIONS_FR = 'Soumissions';
/** The start screen's heading in the two languages. */
const MAKE_A_SUBMISSION = 'Make a Submission';
const MAKE_A_SUBMISSION_FR = 'Faire une soumission';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u57s${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function person(username, givenName, familyName, roles) {
    return {username, givenName, familyName, roles};
}

/** The roster password rule for throwaway accounts. */
const password = (username) => `${username}${username}`;

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Escape a string for a RegExp. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A press's address with a path after it (no language). */
const press = (tag, path = '') => `/index.php/${tag}${path}`;

/** A page address that must end the URL: the press's `path`, optionally after a language. */
function at(tag, {locale = null, path = ''} = {}) {
    const lang = locale ? `/${locale}` : '';
    const tail = path === '' ? '(/index)?/?' : esc(path);
    return new RegExp(`/index\\.php/${esc(tag)}${esc(lang)}${tail}$`);
}

/** The page's `<html lang>`. */
async function pageLang(page) {
    return page.evaluate(() => document.documentElement.getAttribute('lang'));
}

/** A public page's heading (the theme's main `h1`). */
const mainHeading = (page) => page.locator('.pkp_structure_main h1').first();

/**
 * The start form's "Submission Language" choices on offer, by their labels
 * (the group shows only with two or more submission languages).
 */
const submissionLanguageOptions = (page) =>
    page.locator('fieldset.pkpFormField').filter({has: startFormLegend(page, 'Submission Language')}).locator('label');

/**
 * The default theme's "Typography" radios on Settings › Website ›
 * "Appearance" › "Theme", by value (language independent), narrowed by a
 * selector suffix (`:checked`, `[value="notoSerif"]`).
 */
const typography = (page, narrow = '') => page.locator(`input[name="typography"]${narrow}`).first();

/** The lines of the initials menu as `[text, ticked]` pairs, headings as `[text, 'heading']`. */
const menuLines = (items) => items.map((i) => [i.text, i.heading ? 'heading' : i.ticked]);

/** Visitors: browser contexts with no session and a language of their own. */
const test = base.extend({
    newVisitor: async ({browser, baseURL}, use) => {
        const made = [];
        await use(async ({language = null} = {}) => {
            const options = {baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'};
            if (language) {
                Object.assign(options, {locale: language, extraHTTPHeaders: {'Accept-Language': language}});
            }
            const context = await browser.newContext(options);
            made.push(context);
            return context.newPage();
        });
        for (const context of made) {
            await context.close().catch(() => {});
        }
    },
});

test.describe('languages and locales', () => {
    test('S4: a second interface language', async ({asUser, ompApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en']},
            sidebar: ['languagetoggleblockplugin'],
            users: [person(manager, 'Mona', 'Manager', ['manager']), person(author, 'Ada', 'Author', ['author'])],
        });
        // The Author's submission, started and not yet submitted.
        const draftTitle = `draft${tag}`;
        const draft = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: draftTitle,
            submitted: false,
            participants: [],
        });
        const mp = await signedIn(asUser, manager);
        const vp = await newVisitor();
        const block = new LanguageBlock(vp);
        const tab = new JournalLanguagesTab(mp, tag);
        const menu = new LanguageMenu(mp);

        // One interface language: no block, no language in the address, a
        // French address forwards to the bare one, no "Change Language"
        // (Rules 17d, 19, 20).
        await vp.goto(press(tag));
        await expect(block.pageHeader).toBeVisible();
        await expect(vp).toHaveURL(at(tag));
        await expect(block.block).toHaveCount(0);
        await vp.goto(press(tag, '/fr_CA/about'));
        await expect(vp).toHaveURL(at(tag, {path: '/about'}));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        await tab.goto();
        let items = await menu.read();
        expect(items.map((i) => i.text), 'the menu offers "Edit Profile"').toContain(EDIT_PROFILE);
        expect(items.filter((i) => i.heading).map((i) => i.text)).not.toContain(CHANGE_LANGUAGE);

        // French ticked under "UI" (Rules 7, 9).
        const ui = await noticeDuring(mp, SAVED, () => tab.pressWebsite('fr_CA', 'uiLocale'));
        expect(ui.response.status()).toBe(200);
        expect(ui.alerts).toEqual([]);
        await expect(tab.website.cell('fr_CA', 'uiLocale')).toBeChecked();

        // The visitor's pages: the home page forwards to "en", the block
        // lists both languages (Rules 17a, 19) — the positive control of the
        // block's absence above, read the same way.
        await vp.goto(press(tag));
        await expect(vp).toHaveURL(at(tag, {locale: 'en'}));
        await expect(block.heading).toHaveText('Language');
        expect(await block.linkNames()).toEqual(['English', 'français']);

        // No French texts yet: French headings, the English statement (Rules 8a, 21).
        await vp.goto(press(tag, '/en/about/privacy'));
        await expect(vp).toHaveURL(at(tag, {locale: 'en', path: '/about/privacy'}));
        await vp.goto(press(tag, '/fr_CA/about/privacy'));
        await expect(mainHeading(vp)).toHaveText(PRIVACY_FR_HEADING);
        expect(await pageLang(vp)).toMatch(/^fr/);
        await expect(vp.locator('.pkp_structure_main')).toContainText(PRIVACY_EN_TEXT);
        await expect(vp.locator('.pkp_structure_main')).not.toContainText(PRIVACY_FR_TEXT);

        // "Metadata" and "Default" bring none either: French (Canada) added
        // as a submission language, "Metadata" ticked by itself, then
        // "Default" pressed with neither box ticked, which ticks both. After
        // each the French page still holds the English statement (Rules 10,
        // 14, 15a, 16). S8 reads the French statement the same way on a
        // press that has one.
        const expectStillEnglish = async () => {
            await vp.reload();
            await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA', path: '/about/privacy'}));
            await expect(mainHeading(vp)).toHaveText(PRIVACY_FR_HEADING);
            await expect(vp.locator('.pkp_structure_main')).toContainText(PRIVACY_EN_TEXT);
            await expect(vp.locator('.pkp_structure_main')).not.toContainText(PRIVACY_FR_TEXT);
        };
        const win = await tab.openAddRemove();
        await win.boxByLabel('[ fr_CA ] French (Canada)').check();
        const added = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
        expect(added.status()).toBe(200);
        await expect(tab.submission.row('fr_CA')).toContainText('French (Canada)/français (Canada)');
        const metadata = await tab.pressSubmission('fr_CA', 'submissionMetadataLocale');
        expect(metadata.response.status()).toBe(200);
        await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
        await expectStillEnglish();
        await tab.pressSubmission('fr_CA', 'submissionMetadataLocale');
        await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
        const madeDefault = await tab.pressSubmission('fr_CA', 'defaultSubmissionLocale');
        expect(madeDefault.response.status()).toBe(200);
        await expect(tab.submission.cell('fr_CA', 'defaultSubmissionLocale')).toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
        await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
        await expectStillEnglish();

        // "Change Language" on the reloaded page, "Setup" and its side tab
        // "Languages" pressed, the address ending "#languages" (Fields;
        // Rules 17, 20, 20a).
        await tab.goto();
        await tab.pressLanguagesSideTab();
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website#languages$`));
        items = await menu.read();
        expect(menuLines(items).slice(0, 3)).toEqual([
            [CHANGE_LANGUAGE, 'heading'],
            ['English', true],
            ['français', false],
        ]);

        // Chosen on a Settings side tab: Website reopens in French on its
        // first tab, "Appearance" › "Theme" (Fields; Rules 20, 20a).
        await menu.choose('français', 'fr_CA');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/management/settings/website`));
        expect(await pageLang(mp)).toMatch(/^fr/);
        await expect(mp.locator('#appearance-button').first()).toHaveAttribute('aria-selected', 'true');
        await expect(mp.locator('#setup-button').first()).toHaveAttribute('aria-selected', 'false');
        await expect(mp.locator('#theme-button:visible').first()).toHaveAttribute('aria-selected', 'true');
        items = await menu.read();
        expect(menuLines(items).slice(0, 3)).toEqual([
            [CHANGE_LANGUAGE_FR, 'heading'],
            ['English', false],
            ['français', true],
        ]);

        // Chosen on the Dashboard, no submission open and no search typed
        // (A24): it reopens in English (Rules 20, 20c).
        await mp.goto(press(tag, '/dashboard'));
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/dashboard`));
        await expect(menu.initialsButton).toBeVisible();
        expect(await pageLang(mp)).toMatch(/^fr/);
        await menu.choose('English', 'en');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/dashboard`));
        expect(await pageLang(mp)).toMatch(/^en/);

        // Chosen in the submission wizard: the Author's draft, opened from
        // My Submissions at "Details" and taken to "Upload Files", reopens in
        // French at the first step, not the second (Rule 20c).
        const ap = await signedIn(asUser, author);
        const mine = new MySubmissionsPage(ap, tag);
        await mine.goto();
        await mine.completeSubmissionButton(mine.row(draftTitle)).click();
        await expectWizardOpen(ap);
        await expectStep(ap, STEPS.details);
        await continueTo(ap, STEPS.files);
        await new LanguageMenu(ap).choose('français', 'fr_CA');
        await expect(ap).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/submission\\?`));
        expect(new URL(ap.url()).searchParams.get('id'), 'the same submission').toBe(String(draft.submissionId));
        await expectWizardOpen(ap, FR);
        expect(await pageLang(ap)).toMatch(/^fr/);
        await expectStep(ap, FR.steps.details);
        await expect(currentRailStep(ap), 'one step is the open one').toHaveCount(1);

        // An unsaved change: "Noto Serif" (`notoSerif`) picked under
        // "Typography" on "Appearance" › "Theme" and not saved; "français"
        // reopens Website in French on "Appearance" › "Theme" with no
        // question (the browser's dialogs recorded from the press to the
        // French page's arrival), and "English" reopens it with the stored
        // choice picked, not "Noto Serif" (Rules 20a, 20b; footnote s).
        await tab.settings.goto('website');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website$`));
        await expect(mp.locator('#theme-button:visible').first()).toHaveAttribute('aria-selected', 'true');
        await expect(typography(mp, ':checked')).toHaveCount(1);
        const storedType = await typography(mp, ':checked').getAttribute('value');
        expect(storedType, 'the stored choice is another than "Noto Serif"').not.toBe('notoSerif');
        await mp.getByRole('radio', {name: /^Noto Serif:/}).check();
        await expect(typography(mp, '[value="notoSerif"]')).toBeChecked();
        const asked = recordBrowserDialogs(mp);
        try {
            await menu.choose('français', 'fr_CA');
            await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/management/settings/website$`));
            expect(await pageLang(mp)).toMatch(/^fr/);
            await expect(mp.locator('#appearance-button').first()).toHaveAttribute('aria-selected', 'true');
            await expect(mp.locator('#theme-button:visible').first()).toHaveAttribute('aria-selected', 'true');
            await expect(typography(mp, '[value="notoSerif"]')).toBeAttached();
        } finally {
            asked.stop();
        }
        expect(asked.types, 'no question on leaving the unsaved change').toEqual([]);
        await menu.choose('English', 'en');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website$`));
        expect(await pageLang(mp)).toMatch(/^en/);
        await expect(mp.locator('#theme-button:visible').first()).toHaveAttribute('aria-selected', 'true');
        await expect(typography(mp, `[value="${storedType}"]`)).toBeChecked();
        await expect(typography(mp, '[value="notoSerif"]')).not.toBeChecked();

        // French unticked: the visitor's French page opens in English with
        // no language in its address and no block; no "Change Language"
        // (Rules 9, 17d).
        await tab.goto();
        const off = await noticeDuring(mp, SAVED, () => tab.pressWebsite('fr_CA', 'uiLocale'));
        expect(off.response.status()).toBe(200);
        await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();
        await vp.goto(press(tag, '/fr_CA/about/privacy'));
        await expect(vp).toHaveURL(at(tag, {path: '/about/privacy'}));
        await expect(block.pageHeader).toBeVisible();
        expect(await pageLang(vp)).toMatch(/^en/);
        await expect(vp.locator('.pkp_structure_main')).toContainText(PRIVACY_EN_TEXT);
        await expect(block.block).toHaveCount(0);
        await mp.reload();
        items = await menu.read();
        expect(items.map((i) => i.text)).toContain(EDIT_PROFILE);
        expect(items.filter((i) => i.heading).map((i) => i.text)).not.toContain(CHANGE_LANGUAGE);

        // Control: "Forms" stayed unticked; "Privacy Statement" has no
        // "French" button (Rule 10).
        await tab.goto();
        await expect(tab.website.cell('en', 'formLocale')).toBeChecked();
        await expect(tab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
        const privacy = await tab.pressSetupSideTab('privacy');
        await expect(privacy.control('privacy-privacyStatement-control')).toBeAttached();
        await expect(privacy.languageButtons()).toHaveCount(0);
    });

    test.describe('the French form-language installs, one at a time', () => {
        // Register A6: two French installs of the default email data at once answer 500.
        test.describe.configure({mode: 'serial'});

        test('S5: a second form language', async ({asUser, ompApi}, testInfo) => {
            test.slow();
            const tag = makeTag(5, testInfo);
            const manager = `${tag}mg`;
            await ompApi.createContext({
                tag,
                context: {supportedLocales: ['en']},
                users: [person(manager, 'Mona', 'Manager', ['manager'])],
            });
            // The second press, created with French under "UI", and the same Press Manager.
            const second = `${tag}b`;
            await ompApi.createContext({
                tag: second,
                context: {supportedLocales: ['en', 'fr_CA']},
                users: [{username: manager, roles: ['manager']}],
            });
            const mp = await signedIn(asUser, manager);
            const tab = new JournalLanguagesTab(mp, tag);
            const menu = new LanguageMenu(mp);

            // One form language: no language buttons (Rule 10).
            await tab.settings.goto('website');
            let privacy = await tab.pressSetupSideTab('privacy');
            await expect(privacy.control(EN_BOX)).toBeAttached();
            await expect(privacy.languageButtons()).toHaveCount(0);

            // French ticked under "Forms" alone (Rules 7, 10; A5 not read).
            await tab.openTab();
            const forms = await noticeDuring(mp, SAVED, () => tab.pressWebsite('fr_CA', 'formLocale'));
            expect(forms.response.status(), 'the "Forms" tick answers 200 (a 500 here is register A6)').toBe(200);
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();

            // The other side tabs, without a reload: a "French" button, the
            // French box empty and "1/2 languages completed" at each box's
            // globe icon while the pointer rests on it (Rule 10b).
            privacy = await tab.pressSetupSideTab('privacy');
            await expect(privacy.languageButton('French')).toBeVisible();
            await privacy.languageButton('French').click();
            await expect(privacy.richBody(FR_BOX)).toBeVisible();
            await expect.poll(() => privacy.richContent(EN_BOX)).toContain(PRIVACY_EN_TEXT);
            expect(await privacy.richContent(FR_BOX)).toBe('');
            for (const box of [EN_BOX, FR_BOX]) {
                await privacy.expectLanguagesCompleted(box, HALF_DONE);
            }

            // Saved with the French box empty, nothing typed: "Saved" (Rule
            // 10b). (The save fills the open box: Rule 10b.)
            expect(await privacy.richContent(FR_BOX), 'the French box is still empty').toBe('');
            await privacy.save();

            // After a reload: the French default statement, which the save
            // did not erase (Rules 10a, 10b).
            privacy = await tab.reloadedSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            await expect.poll(() => privacy.richContent(FR_BOX)).toContain(PRIVACY_FR_TEXT);

            // A text of the press's own.
            await privacy.typeRich(FR_BOX, OUR_POLICY);
            await privacy.save();

            // "Forms" unticked and ticked again: the text stays (Rule 10a).
            await tab.openTab();
            const untick = await noticeDuring(mp, SAVED, () => tab.pressWebsite('fr_CA', 'formLocale'));
            expect(untick.response.status()).toBe(200);
            await expect(tab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
            const retick = await noticeDuring(mp, SAVED, () => tab.pressWebsite('fr_CA', 'formLocale'));
            expect(retick.response.status(), 'the "Forms" tick answers 200 (a 500 here is register A6)').toBe(200);
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            await tab.settings.goto('website');
            privacy = await tab.pressSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            await expect.poll(() => privacy.richContent(FR_BOX)).toBe(`<p>${OUR_POLICY}</p>`);

            // "Submissions" ticked: French (Canada) added, "Metadata" ticked
            // with it, the text still ours (Rules 14, 15a).
            await tab.openTab();
            const win = await tab.openAddRemove();
            await win.box('fr_CA').check();
            const added = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
            expect(added.status()).toBe(200);
            await expect(tab.submission.row('fr_CA')).toBeVisible();
            const sub = await noticeDuring(mp, SAVED, () => tab.pressSubmission('fr_CA', 'submissionLocale'));
            expect(sub.response.status(), 'the "Submissions" tick answers 200 (a 500 here is register A6)').toBe(200);
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
            await tab.settings.goto('website');
            privacy = await tab.pressSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            await expect.poll(() => privacy.richContent(FR_BOX)).toBe(`<p>${OUR_POLICY}</p>`);

            // A press created with French: "Forms" ticked and, without a
            // reload, the French box already holds the default statement,
            // "2/2 languages completed" at both globes (Rules 8a, 10b).
            const secondTab = new JournalLanguagesTab(mp, second);
            await secondTab.goto();
            await expect(secondTab.website.cell('fr_CA', 'uiLocale')).toBeChecked();
            await expect(secondTab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
            const secondForms = await noticeDuring(mp, SAVED, () => secondTab.pressWebsite('fr_CA', 'formLocale'));
            expect(secondForms.response.status(), 'the "Forms" tick answers 200 (a 500 here is register A6)').toBe(200);
            await expect(secondTab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            privacy = await secondTab.pressSetupSideTab('privacy');
            await privacy.languageButton('French').click();
            await expect(privacy.richBody(FR_BOX)).toBeVisible();
            await expect.poll(() => privacy.richContent(FR_BOX)).toContain(PRIVACY_FR_TEXT);
            for (const box of [EN_BOX, FR_BOX]) {
                await privacy.expectLanguagesCompleted(box, ALL_DONE);
            }
            expect(menuLines(await menu.read())[0], 'French under "UI" here: the menu offers it').toEqual([CHANGE_LANGUAGE, 'heading']);

            // Control: on the first press no "Change Language", French being
            // a form language only there (Rules 9, 10, 20).
            await tab.goto();
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();
            const items = await menu.read();
            expect(items.map((i) => i.text)).toContain(EDIT_PROFILE);
            expect(items.filter((i) => i.heading).map((i) => i.text)).not.toContain(CHANGE_LANGUAGE);
        });

        test('S7: submission languages', async ({asUser, ompApi}, testInfo) => {
            test.slow();
            const tag = makeTag(7, testInfo);
            const manager = `${tag}mg`;
            const author = `${tag}au`;
            await ompApi.createContext({
                tag,
                context: {supportedLocales: ['en']},
                users: [person(manager, 'Mona', 'Manager', ['manager']), person(author, 'Ada', 'Author', ['author'])],
            });
            const mp = await signedIn(asUser, manager);
            const tab = new JournalLanguagesTab(mp, tag);

            // The window (Fields; Rule 14).
            await tab.goto();
            expect(await tab.submission.codes()).toEqual(['en']);
            let win = await tab.openAddRemove();
            await expect(win.group).toBeVisible();
            expect(await win.text()).toContain('Available Locales Select submission and metadata languages.');
            await expect(win.boxByLabel('[ fr_CA ] French (Canada)')).toBeVisible();
            expect(await win.boxes.count(), 'one box per language of the world').toBeGreaterThan(500);
            await expect(win.box('en')).toBeChecked();
            await expect(win.box('fr_CA')).not.toBeChecked();
            await expect(win.saveButton).toBeVisible();
            await expect(win.cancelButton).toBeVisible();

            // Left unsaved: the leave question, "OK", the list as it was (Fields).
            await win.box('fr_CA').check();
            await win.box('fr_CA').blur();
            expect(await win.closeAnswering('accept')).toBe(LEAVE);
            await expect(win.form).toBeHidden();
            expect(await tab.submission.codes()).toEqual(['en']);

            // The Escape key and "Cancel": Escape asks the same question, whose
            // "Cancel" keeps the window; the window's own "Cancel" closes it
            // without asking; the list as it was (Fields).
            win = await tab.openAddRemove();
            await win.box('fr_CA').check();
            await win.box('fr_CA').blur();
            expect(await win.escapeAnswering('dismiss')).toBe(LEAVE);
            await expect(win.form).toBeVisible();
            await expect(win.box('fr_CA')).toBeChecked();
            expect(await win.cancel(), '"Cancel" asks nothing').toEqual([]);
            expect(await tab.submission.codes()).toEqual(['en']);

            // Left for another address: Settings › Press's address opened over the
            // changed window raises the browser's own leave question; left, the
            // list still holds English alone (Fields; footnotes l, s).
            win = await tab.openAddRemove();
            await win.box('fr_CA').check();
            await win.box('fr_CA').blur();
            await expect(win.box('fr_CA')).toBeChecked();
            const asked = recordBrowserDialogs(mp, {fallback: 'accept'});
            const leaveQuestion = mp.waitForEvent('dialog', {timeout: 30_000});
            const pressSettings = new SettingsPages(mp, tag, {locale: 'en'});
            await pressSettings.goto('journal');
            asked.stop();
            expect((await leaveQuestion).type(), 'the browser asks whether to leave the page').toBe('beforeunload');
            expect(asked.messages, 'one question, the browser\'s own (no page text)').toEqual(['']);
            await expect(mp).toHaveURL(/\/management\/settings\/context$/);
            await tab.goto();
            expect(await tab.submission.codes()).toEqual(['en']);

            // Nothing ticked: refused at the top right, the window stays with
            // English ticked again; a second "Save" keeps the list (Fields).
            win = await tab.openAddRemove();
            await win.box('en').uncheck();
            await noticeDuring(mp, NONE_SELECTED, () => win.pressSave());
            await expect(win.form).toBeVisible();
            await expect(win.box('en')).toBeChecked();
            const unchanged = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
            expect(unchanged.status()).toBe(200);
            expect(await tab.submission.codes()).toEqual(['en']);

            // French (Canada) added, both boxes unticked (Rule 14).
            win = await tab.openAddRemove();
            await win.box('fr_CA').check();
            const added = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
            expect(added.status()).toBe(200);
            expect(await tab.submission.codes()).toEqual(expect.arrayContaining(['en', 'fr_CA']));
            await expect(tab.submission.row('fr_CA')).toContainText('French (Canada)/français (Canada)');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();

            // "Submissions" ticked: "Metadata" with it (Rule 15a).
            const sub = await noticeDuring(mp, SAVED, () => tab.pressSubmission('fr_CA', 'submissionLocale'));
            expect(sub.response.status(), 'the "Submissions" tick answers 200 (a 500 here is register A6)').toBe(200);
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();

            // The Author's submission: the wizard asks the language (Rule 15).
            const ap = await signedIn(asUser, author);
            const beginButton = ap.getByRole('button', {name: 'Begin Submission'});
            await ap.goto(startUrl(tag));
            await expect(beginButton).toBeVisible();
            await expect(startFormLegend(ap, 'Submission Language')).toBeVisible();

            // The columns together (Rules 15a, 15b).
            await tab.pressSubmission('fr_CA', 'submissionMetadataLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
            await tab.pressSubmission('fr_CA', 'submissionLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();
            await tab.pressSubmission('fr_CA', 'submissionLocale');
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();

            // The "Default" row keeps its boxes (Rule 15c).
            for (const column of ['submissionLocale', 'submissionMetadataLocale']) {
                const refused = await tab.pressSubmission('en', column);
                expect(refused.alerts, `the Default's "${column}" untick is refused`).toEqual([REFUSED]);
                await expect(tab.submission.cell('en', column)).toBeChecked();
            }

            // Another "Default": both its boxes ticked (Rule 16).
            await tab.pressSubmission('fr_CA', 'defaultSubmissionLocale');
            await expect(tab.submission.cell('fr_CA', 'defaultSubmissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'defaultSubmissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('fr_CA', 'submissionMetadataLocale')).toBeChecked();

            // The "Default" language removed, Afrikaans added in the same
            // window: Afrikaans, first by code, is the "Default" (Rule 14).
            win = await tab.openAddRemove();
            await win.box('fr_CA').uncheck();
            await win.boxByLabel('[ af ] Afrikaans').check();
            const swapped = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
            expect(swapped.status()).toBe(200);
            await expect(tab.submission.row('af')).toBeVisible();
            await expect(tab.submission.row('fr_CA')).toHaveCount(0);
            expect((await tab.submission.codes()).sort()).toEqual(['af', 'en']);
            await expect(tab.submission.cell('af', 'defaultSubmissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'defaultSubmissionLocale')).not.toBeChecked();
            await expect(tab.submission.cell('af', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('af', 'submissionMetadataLocale')).toBeChecked();

            // The "Default" language removed: English the Default again (Rule 14).
            win = await tab.openAddRemove();
            await win.box('af').uncheck();
            const removed = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
            expect(removed.status()).toBe(200);
            await expect(tab.submission.row('af')).toHaveCount(0);
            expect(await tab.submission.codes()).toEqual(['en']);
            await expect(tab.submission.cell('en', 'defaultSubmissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'submissionLocale')).toBeChecked();
            await expect(tab.submission.cell('en', 'submissionMetadataLocale')).toBeChecked();

            // A language the site does not have: Swahili added and ticked
            // under "Submissions"; the wizard offers it beside English (Rules
            // 1, 14, 15).
            await expect(tab.website.row('en')).toBeVisible();
            await expect(tab.website.row('sw'), 'the site does not have Swahili').toHaveCount(0);
            win = await tab.openAddRemove();
            await win.boxByLabel('[ sw ] Swahili').check();
            const swahili = await noticeDuring(mp, SUBMISSION_SAVED, () => win.save());
            expect(swahili.status()).toBe(200);
            await expect(tab.submission.row('sw')).toBeVisible();
            const swTicked = await noticeDuring(mp, SAVED, () => tab.pressSubmission('sw', 'submissionLocale'));
            expect(swTicked.response.status()).toBe(200);
            await expect(tab.submission.cell('sw', 'submissionLocale')).toBeChecked();
            await ap.goto(startUrl(tag));
            await expect(beginButton).toBeVisible();
            await expect(startFormLegend(ap, 'Submission Language')).toBeVisible();
            await expect(submissionLanguageOptions(ap)).toHaveCount(2);
            expect((await submissionLanguageOptions(ap).allInnerTexts()).map((t) => t.trim()).sort()).toEqual(['English', 'Swahili']);

            // Control: "Submissions" unticked on Swahili, the wizard asks no
            // language (Rules 15, 16).
            await tab.pressSubmission('sw', 'submissionLocale');
            await expect(tab.submission.cell('sw', 'submissionLocale')).not.toBeChecked();
            await ap.goto(startUrl(tag));
            await expect(beginButton).toBeVisible();
            await expect(startFormLegend(ap, 'Submission Language')).toHaveCount(0);
        });
    });

    test('S6: another primary language for the press', async ({asUser, ompApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const manager = `${tag}mg`;
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en']},
            users: [person(manager, 'Mona', 'Manager', ['manager'])],
        });
        const mp = await signedIn(asUser, manager);
        const tab = new JournalLanguagesTab(mp, tag);
        try {
            // French made primary: no question, French ticked under "UI" and
            // "Forms" (Rule 11).
            await tab.goto();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).not.toBeChecked();
            await expect(tab.website.cell('fr_CA', 'formLocale')).not.toBeChecked();
            const primary = await noticeDuring(mp, SAVED, () => tab.pressWebsite('fr_CA', 'contextPrimary'));
            expect(primary.response.status()).toBe(200);
            expect(primary.alerts, 'no question').toEqual([]);
            await expect(mp.getByRole('dialog')).toHaveCount(0);
            await expect(tab.website.cell('fr_CA', 'contextPrimary')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();

            // The other side tabs, without a reload: "Privacy Statement" has
            // no "French" button, no language button at all and no French box
            // (Rule 11); reloaded below, it has the box and a button for the
            // other language, read the same way.
            const stale = await tab.pressSetupSideTab('privacy');
            await expect(stale.control(EN_BOX)).toBeAttached();
            await expect(stale.languageButtons()).toHaveCount(0);
            await expect(stale.control(FR_BOX)).toHaveCount(0);

            // The primary language's boxes: refused with the alert, still ticked (Rule 12).
            await tab.openTab();
            for (const column of ['uiLocale', 'formLocale']) {
                const refused = await tab.pressWebsite('fr_CA', column);
                expect(refused.alerts, `the "${column}" untick is refused`).toEqual([REFUSED]);
                await expect(tab.website.cell('fr_CA', column)).toBeChecked();
            }
            await tab.goto();
            await expect(tab.website.cell('fr_CA', 'uiLocale')).toBeChecked();
            await expect(tab.website.cell('fr_CA', 'formLocale')).toBeChecked();

            // No default texts: the French "Privacy Statement" box is empty (Rule 11).
            await tab.settings.goto('website');
            const privacy = await tab.pressSetupSideTab('privacy');
            await expect(privacy.control(FR_BOX)).toBeAttached();
            await expect(privacy.languageButton('English')).toBeVisible();
            await expect.poll(async () => ((await privacy.richContent(FR_BOX)) || '').replace(/<[^>]+>|&nbsp;|\s/g, '')).toBe('');
            await privacy.languageButton('English').click();
            await expect.poll(() => privacy.richContent(EN_BOX)).toContain(PRIVACY_EN_TEXT);

            // Required in French: the Masthead's "Save" refused under the
            // French "Press Name" (Rule 11; U07 Rule 11).
            const masthead = await tab.settings.openJournalTab('Masthead');
            await expect(masthead.control('masthead-name-control-fr_CA')).toHaveValue('');
            await masthead.saveButton.click();
            await expect(masthead.fieldError('masthead-name-control-fr_CA')).toHaveText(REQUIRED);

            // The first visitor, preferring German, reads French (Rules 11, 18).
            const german = await newVisitor({language: 'de'});
            await german.goto(press(tag));
            await expect(german).toHaveURL(at(tag, {locale: 'fr_CA'}));
            expect(await pageLang(german)).toMatch(/^fr/);

            // The third visitor, listing "en-US" alone, reads English (Settings bullet 5).
            const american = await newVisitor({language: 'en-US'});
            await american.goto(press(tag));
            await expect(american).toHaveURL(at(tag, {locale: 'en'}));
            expect(await pageLang(american)).toMatch(/^en/);

            // Control: the second visitor, asking for "en", reads English (Rule 18; Settings bullet 5).
            const english = await newVisitor({language: 'en'});
            await english.goto(press(tag));
            await expect(english).toHaveURL(at(tag, {locale: 'en'}));
            expect(await pageLang(english)).toMatch(/^en/);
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

    test('S8: switching with the "Language" block', async ({asUser, ompApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(8, testInfo);
        const manager = `${tag}mg`;
        const reader = `${tag}rd`;
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA']},
            sidebar: ['languagetoggleblockplugin'],
            users: [person(manager, 'Mona', 'Manager', ['manager']), person(reader, 'Rita', 'Reader', ['reader'])],
        });
        // The second press of the site: English alone under "UI", no account (footnote s).
        const oneLanguage = `${tag}b`;
        await ompApi.createContext({tag: oneLanguage, context: {supportedLocales: ['en']}});
        const vp = await newVisitor();
        const block = new LanguageBlock(vp);

        // The block: both links, nothing marks the one being read; the same
        // on "About the Press" (Fields; Rules 17a, 19).
        await vp.goto(press(tag));
        await expect(vp).toHaveURL(at(tag, {locale: 'en'}));
        await expect(block.heading).toHaveText('Language');
        expect(await block.linkNames()).toEqual(['English', 'français']);
        await expect(block.items).toHaveCount(2);
        const looks = await block.entryLooks();
        expect(looks[0], 'the two entries look alike').toBe(looks[1]);
        await vp.goto(press(tag, '/en/about'));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        await expect(block.heading).toHaveText('Language');
        expect(await block.linkNames()).toEqual(['English', 'français']);

        // The "404 Not Found" page has no block (Rules 17c, 19); back on
        // "About the Press" the block shows, read the same way.
        await vp.goto(press(tag, '/xx/about'));
        await expect(vp.getByRole('heading', {level: 1})).toHaveText(NOT_FOUND);
        await expect(block.block).toHaveCount(0);
        await vp.goto(press(tag, '/en/about'));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        await expect(block.heading).toHaveText('Language');

        // "français" chosen: French from then on (A3: where it lands is not
        // read, only its language); the press's home, bare, opens in
        // French with the block headed "Langue" (Fields; Rules 17a, 18, 19).
        await Promise.all([vp.waitForURL(/\/fr_CA(\/|$)/, {timeout: 30_000}), block.link('français').click()]);
        await expect(block.pageHeader).toBeVisible();
        expect(await pageLang(vp)).toMatch(/^fr/);
        await vp.goto(press(tag));
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA'}));
        expect(await pageLang(vp)).toMatch(/^fr/);
        await expect(block.heading).toHaveText('Langue');

        // The texts the press was created with: the French privacy
        // statement and the French "For Readers" text (Rule 8a).
        await vp.goto(press(tag, '/about/privacy'));
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA', path: '/about/privacy'}));
        await expect(mainHeading(vp)).toHaveText(PRIVACY_FR_HEADING);
        await expect(vp.locator('.pkp_structure_main')).toContainText(PRIVACY_FR_TEXT);
        await vp.goto(press(tag, '/fr_CA/information/readers'));
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA', path: '/information/readers'}));
        await expect(vp.locator('.pkp_structure_main')).toContainText(READERS_FR_TEXT);

        // Signed in through the page's own Login link: the home page in
        // French, no initials menu; Profile's menu reads "Changer la
        // langue", the tick beside "français" (Fields; Rules 18, 20).
        await vp.goto(press(tag));
        const loginLink = vp.locator('#navigationUser a[href*="/login"]').first();
        await expect(loginLink).toBeVisible();
        await loginLink.click();
        await expect(vp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/login`));
        await new LoginPage(vp).signIn(reader, password(reader));
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA'}));
        await expect(block.pageHeader).toBeVisible();
        expect(await pageLang(vp)).toMatch(/^fr/);
        await expect(vp.locator('#navigationUser')).toContainText(reader);
        await expect(vp.locator('[data-cy="app-user-nav"]')).toHaveCount(0);
        await vp.goto(press(tag, '/user/profile'));
        await expect(vp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/user/profile`));
        const readerMenu = new LanguageMenu(vp);
        const items = await readerMenu.read();
        expect(menuLines(items).slice(0, 3)).toEqual([
            [CHANGE_LANGUAGE_FR, 'heading'],
            ['English', false],
            ['français', true],
        ]);

        // "Make a Submission": its menu offers the same links and reopens it
        // in English, then in French (Actors row 6; Rule 20). A press's
        // French "Submissions" page (About › "Submissions") has no "Make a
        // new submission" link, its sentence untranslated (Rule
        // 21a), so the Reader opens the screen by its address.
        const about = new AboutPages(vp, tag, {locale: 'fr_CA'});
        await about.gotoHome();
        await about.chooseFromAboutMenu(SUBMISSIONS);
        await expect(about.heading).toHaveText(SUBMISSIONS_FR);
        await vp.goto(startUrl(tag));
        const startHeading = (name) => vp.getByRole('heading', {level: 1, name, exact: true});
        await expect(startHeading(MAKE_A_SUBMISSION_FR)).toBeVisible({timeout: 30_000});
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA', path: '/submission'}));
        expect(menuLines(await readerMenu.read()).slice(0, 3)).toEqual([
            [CHANGE_LANGUAGE_FR, 'heading'],
            ['English', false],
            ['français', true],
        ]);
        await readerMenu.choose('English', 'en');
        await expect(vp).toHaveURL(at(tag, {locale: 'en', path: '/submission'}));
        await expect(startHeading(MAKE_A_SUBMISSION)).toBeVisible({timeout: 30_000});
        expect(menuLines(await readerMenu.read()).slice(0, 3)).toEqual([
            [CHANGE_LANGUAGE, 'heading'],
            ['English', true],
            ['français', false],
        ]);
        await readerMenu.choose('français', 'fr_CA');
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA', path: '/submission'}));
        await expect(startHeading(MAKE_A_SUBMISSION_FR)).toBeVisible({timeout: 30_000});

        // Signed out: the press's home still in French (Rule 18).
        const signOut = vp.locator('a[href*="/login/signOut"]').first();
        await readerMenu.openUserMenu();
        await expect(signOut).toBeVisible();
        await signOut.click();
        await vp.waitForURL((url) => !url.pathname.endsWith('/submission'), {timeout: 30_000});
        await vp.goto(press(tag));
        await expect(vp).toHaveURL(at(tag, {locale: 'fr_CA'}));
        expect(await pageLang(vp)).toMatch(/^fr/);
        await expect(vp.locator('#navigationUser')).not.toContainText(reader);

        // A one-language press's address with its language: the second
        // press's `/en/about` forwards to its bare `/about` (A19: what the
        // server's log writes for this visit is the register's, never read
        // here); the first press's home, bare, then opens in English, "en"
        // in its address, where it opened French a moment ago (Rule 17d;
        // footnote m).
        await vp.goto(press(oneLanguage, '/en/about'));
        await expect(vp).toHaveURL(at(oneLanguage, {path: '/about'}));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        await vp.goto(press(tag));
        await expect(vp).toHaveURL(at(tag, {locale: 'en'}));
        expect(await pageLang(vp)).toMatch(/^en/);
        await expect(block.heading).toHaveText('Language');

        // The same address with another language: the first press read in
        // French again, the second press's `/fr_CA/about` forwards to its
        // bare `/about` in English, and the first press's bare home opens in
        // English again (Rules 17b, 17d).
        await vp.goto(press(tag, '/fr_CA/about'));
        await expect(mainHeading(vp)).toHaveText(ABOUT_FR);
        expect(await pageLang(vp)).toMatch(/^fr/);
        await vp.goto(press(oneLanguage, '/fr_CA/about'));
        await expect(vp).toHaveURL(at(oneLanguage, {path: '/about'}));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        expect(await pageLang(vp)).toMatch(/^en/);
        await vp.goto(press(tag));
        await expect(vp).toHaveURL(at(tag, {locale: 'en'}));
        expect(await pageLang(vp)).toMatch(/^en/);
        await expect(block.heading).toHaveText('Language');

        // Control: the Press Manager's own browser reads English, and
        // "Privacy Statement" has no "French" button (Rules 8a, 18).
        const mp = await signedIn(asUser, manager);
        const settings = new SettingsPages(mp, tag);
        const privacy = await settings.openWebsiteSetupTab('privacy');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/en/management/settings/website`));
        expect(await pageLang(mp)).toMatch(/^en/);
        await expect(privacy.control(EN_BOX)).toBeAttached();
        await expect(privacy.languageButtons()).toHaveCount(0);
    });

    test('S9: addresses with a language', async ({newVisitor}) => {
        const vp = await newVisitor();
        const block = new LanguageBlock(vp);

        // No language in the address: forwarded to "en", no block (Rule 17a;
        // Settings bullet 1).
        await vp.goto(press(SEEDED, '/about'));
        await expect(vp).toHaveURL(at(SEEDED, {locale: 'en', path: '/about'}));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        expect(await pageLang(vp)).toMatch(/^en/);
        await expect(block.block).toHaveCount(0);

        // French in the address switches the visit (Rules 17b, 18).
        await vp.goto(press(SEEDED, '/fr_CA/about'));
        await expect(mainHeading(vp)).toHaveText(ABOUT_FR);
        expect(await pageLang(vp)).toMatch(/^fr/);
        await vp.goto(press(SEEDED, '/about'));
        await expect(vp).toHaveURL(at(SEEDED, {locale: 'fr_CA', path: '/about'}));
        await expect(mainHeading(vp)).toHaveText(ABOUT_FR);

        // A language the press does not offer (Rule 17c).
        await vp.goto(press(SEEDED, '/de/about'));
        await expect(vp).toHaveURL(at(SEEDED, {locale: 'fr_CA', path: '/about'}));

        // No language code: "404 Not Found" (Rule 17c).
        await vp.goto(press(SEEDED, '/xx/about'));
        await expect(vp.getByRole('heading', {level: 1})).toHaveText(NOT_FOUND);

        // Control: "en" in the address reads English over the remembered French (Rule 18).
        await vp.goto(press(SEEDED, '/en/about'));
        await expect(vp).toHaveURL(at(SEEDED, {locale: 'en', path: '/about'}));
        await expect(mainHeading(vp)).toHaveText(ABOUT_EN);
        expect(await pageLang(vp)).toMatch(/^en/);
    });
});
