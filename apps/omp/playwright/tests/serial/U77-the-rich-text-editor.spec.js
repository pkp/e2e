// @ts-check
/**
 * @file playwright/tests/serial/U77-the-rich-text-editor.spec.js
 *
 * The rich-text editor — OMP suite, site part: scenario 7 (a right-to-left
 * interface, common), in OMP vocabulary (Press Manager, a monograph's
 * "Title & Abstract"). Its "older window's bar" bullet is {OJS} and does
 * not run here: a press's older windows keep the component's own keys
 * (A1). Scenarios 1–6 and 8 run on scratch presses in
 * `../U77-the-rich-text-editor.spec.js`.
 * Spec: docs/specs/U77-the-rich-text-editor.md
 *
 * Serial project, alone (PRINCIPLES A7, A9): the scenario installs Arabic
 * on the site (Administration › Site Settings › Languages › "Install
 * Locale", as `admin`), a site-wide change every press of the install
 * reads and that saves every press again, so the test carries `@solo` and
 * runs by itself in the `omp-solo` project after the serial one
 * (harness.md "Project chain"; `omp-serial` greps `@solo` out). It starts
 * by taking off an Arabic a failed earlier run left behind, and takes
 * Arabic off again in a `finally` (footnote s1; scenarios.md "Field shapes
 * not built yet": no key installs a language).
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out; 🐞 findings are never asserted as contract,
 * PRINCIPLES M3, and a claim parked on an open ❓ is not a coverage gap):
 * A4, A7, A8, A9 (🐞); A1, A2, A3, A5, A6 (❓).
 *
 * Seeding (footnote s1): after the install, a scratch press with English
 * and Arabic under "UI", "Forms" and "Submissions"
 * (`context.supportedLocales`, `supportedFormLocales`,
 * `supportedSubmissionLocales`), a throwaway Press Manager and author, and
 * a monograph; the manager's and `admin`'s pages are `asUser` contexts.
 * A site change re-saves every press: seconds on a fresh install, minutes
 * on a fleet after a full run, so every wait across one allows
 * `SITE_CHANGE`. Waits are event-based (the editors' `initialized`, the
 * language list's answers, web-first assertions) — no hard-coded sleeps.
 */
const {test, expect} = require('../../support/fixtures.js');
const {waitForEditorReady} = require('../../../../../shared/playwright/support/richtext.js');
const {SiteLanguagesList, LanguageMenu, SITE_CHANGE} = require('../../../../../shared/playwright/pages/LanguagesPages.js');

const T = 30_000;

/** The editors of "Title & Abstract" (the submission language's column). */
const ED = {
    title: 'titleAbstract-title-control-en',
    subtitle: 'titleAbstract-subtitle-control-en',
    abstract: 'titleAbstract-abstract-control-en',
};

/** The "Abstract"'s bar in Arabic, first button to last (Rules 21, 22; the editor's `ar` language file). */
const AR = {
    bold: 'غامق',
    italic: 'مائل',
    superscript: 'مرتفع',
    subscript: 'منخفض',
    link: 'إدراج/تحرير ارتباط',
    bullets: 'قائمة تعداد نقطي',
    numbers: 'قائمة \u0645\u0631\u0642\u0645\u0651\u064e\u0629', // shadda, then fatha, as the language file has it
};
const AR_BAR = [AR.bold, AR.italic, AR.superscript, AR.subscript, AR.link, AR.bullets, AR.numbers];
const EN_BAR = ['Bold', 'Italic', 'Superscript', 'Subscript', 'Insert/edit link', 'Bullet list', 'Numbered list'];

/** Unique per-run tag: one alphanumeric token, feature + app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u77omp${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A signed-in page for an actor (a fresh `asUser` context), at 1280 × 900 (footnote s1). */
async function signedIn(asUser, username) {
    const page = await (await asUser(username)).newPage();
    await page.setViewportSize({width: 1280, height: 900});
    return page;
}

/** "Title & Abstract" by its address, opened afresh; returns once its three editors are up. */
async function openTitleAbstract(page, contextPath, sub, locale) {
    await page.goto(
        `/index.php/${contextPath}/${locale}/dashboard/editorial?workflowSubmissionId=${sub.submissionId}` +
            `&workflowMenuKey=publication_${sub.publicationId}_titleAbstract`
    );
    for (const id of Object.values(ED)) {
        await waitForEditorReady(page, id);
    }
}

/** An editor's container (its bar and its text). */
function box(page, id) {
    return page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)}).first();
}

/** The buttons of an editor's bar: name and left edge, in the bar's own order. */
async function barButtons(page, id) {
    await expect(box(page, id)).toBeVisible({timeout: T});
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const c = window.tinymce.get(i).getContainer();
        const tb = c.querySelector('.tox-toolbar__primary') || c.querySelector('.tox-toolbar');
        return [...tb.querySelectorAll('.tox-tbtn, .tox-split-button')].map((b) => ({name: b.getAttribute('aria-label'), left: Math.round(b.getBoundingClientRect().left)}));
    }, id);
}

/** The bar's names ordered by where they sit on the screen, left to right. */
async function namesLeftToRight(page, id) {
    return (await barButtons(page, id)).sort((a, b) => a.left - b.left).map((b) => b.name);
}

/** Where the focus is: `text:<box>`, `bar:<box>:<name>`, or `<tag>:<name>`. */
function focusAt(page) {
    return page.evaluate(() => {
        const short = (id) => {
            const m = /-(prefix|title|subtitle|abstract)-control/.exec(id || '');
            return m ? m[1] : id || '?';
        };
        const el = document.activeElement;
        if (!el || el === document.body) return 'body';
        if (el.tagName === 'IFRAME') return `text:${short(el.id.replace(/_ifr$/, ''))}`;
        const name = el.getAttribute('aria-label') || (el.innerText || '').trim() || el.id;
        const container = el.closest('.tox-tinymce');
        if (container) {
            // @ts-ignore tinymce is the page's global
            const ed = window.tinymce && window.tinymce.get().find((e) => e.getContainer() === container);
            return `bar:${short(ed && ed.id)}:${name}`;
        }
        return `${el.tagName.toLowerCase()}:${name}`;
    });
}

/** Press a key and wait until the focus is where `expected` says. */
async function press(page, key, expected, why = '') {
    await page.keyboard.press(key);
    await expect.poll(() => focusAt(page), {timeout: T, message: `after ${key}${why ? ` (${why})` : ''}`}).toBe(expected);
}

/** Click into an editor's text and wait until it has the focus. */
async function clickInto(page, id) {
    await box(page, id).scrollIntoViewIfNeeded();
    await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
    await expect
        // @ts-ignore tinymce is the page's global
        .poll(() => page.evaluate((i) => window.tinymce.get(i).hasFocus(), id), {timeout: T})
        .toBe(true);
}

/** Open the editorial dashboard and choose a language under "Change Language" by its code. */
async function changeLanguage(page, contextPath, locale) {
    await page.goto(`/index.php/${contextPath}/dashboard/editorial`);
    const menu = new LanguageMenu(page);
    await expect(menu.initialsButton).toBeVisible({timeout: T});
    await menu.openUserMenu();
    await menu.userMenu.locator(`a[href*="/user/setLocale/${locale}"]`).first().click();
    await page.waitForURL(new RegExp(`/${locale}(/|$|\\?|#)`), {timeout: T});
    await expect(menu.initialsButton).toBeVisible({timeout: T});
}

test.describe('the rich-text editor, site part', () => {
    test('S7: a right-to-left interface @solo', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(4 * SITE_CHANGE);
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mgr`;
        const author = `${tag}au`;
        const admin = await signedIn(asUser, 'admin');
        const site = new SiteLanguagesList(admin);
        await site.removeIfInstalled('ar');
        try {
            // Given: Arabic installed on the site, a press with English and
            // Arabic under "UI", "Forms" and "Submissions", a monograph.
            const installed = await site.install(['ar']);
            expect(installed.status(), 'Arabic installed').toBe(200);
            await ompApi.createContext({
                tag,
                context: {supportedLocales: ['en', 'ar'], supportedFormLocales: ['en', 'ar'], supportedSubmissionLocales: ['en', 'ar']},
                users: [
                    {username: manager, givenName: 'Mia', familyName: 'Manager', email: `${manager}@mail.test`, roles: ['manager']},
                    {username: author, givenName: 'Ann', familyName: 'Author', email: `${author}@mail.test`, roles: ['author']},
                ],
            });
            const sub = await ompApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Rich text title',
                subtitle: 'Rich text subtitle',
                abstract: 'Rich text abstract.',
            });
            const page = await signedIn(asUser, manager);
            await changeLanguage(page, tag, 'ar');

            // The "Abstract"'s bar runs from right to left, each button named in
            // Arabic: "Bold" at the right end, "Numbered list" at the left
            // (Rules 21, 22).
            await openTitleAbstract(page, tag, sub, 'ar');
            expect((await barButtons(page, ED.abstract)).map((b) => b.name), 'the buttons in Arabic, first to last').toEqual(AR_BAR);
            expect(await namesLeftToRight(page, ED.abstract), 'on the screen, from left to right').toEqual([...AR_BAR].reverse());
            for (const name of EN_BAR) {
                await expect(box(page, ED.abstract).getByRole('button', {name, exact: true}), `no English "${name}"`).toHaveCount(0);
            }

            // The arrows follow the screen; Home and End (Rule 22).
            await clickInto(page, ED.abstract);
            await press(page, 'Shift+Tab', `bar:abstract:${AR.bold}`);
            await press(page, 'ArrowLeft', `bar:abstract:${AR.italic}`, 'leftwards');
            await press(page, 'ArrowLeft', `bar:abstract:${AR.superscript}`, 'leftwards');
            await press(page, 'ArrowRight', `bar:abstract:${AR.italic}`, 'back');
            await press(page, 'ArrowRight', `bar:abstract:${AR.bold}`, 'back');
            await press(page, 'ArrowRight', `bar:abstract:${AR.numbers}`, 'wrapping to the leftmost');
            await press(page, 'ArrowLeft', `bar:abstract:${AR.bold}`, 'wrapping back');
            await press(page, 'End', `bar:abstract:${AR.numbers}`);
            await press(page, 'Home', `bar:abstract:${AR.bold}`);

            // Control: English again, the bar from left to right, ArrowRight
            // from "Bold" to "Italic" (Rules 3, 22).
            await changeLanguage(page, tag, 'en');
            await openTitleAbstract(page, tag, sub, 'en');
            expect((await barButtons(page, ED.abstract)).map((b) => b.name)).toEqual(EN_BAR);
            expect(await namesLeftToRight(page, ED.abstract), '"Bold" at the left end').toEqual(EN_BAR);
            await clickInto(page, ED.abstract);
            await press(page, 'Shift+Tab', 'bar:abstract:Bold');
            await press(page, 'ArrowRight', 'bar:abstract:Italic');
        } finally {
            await site.removeIfInstalled('ar');
        }
    });
});
