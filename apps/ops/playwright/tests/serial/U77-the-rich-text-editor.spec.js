// @ts-check
/**
 * @file playwright/tests/serial/U77-the-rich-text-editor.spec.js
 *
 * The rich-text editor — OPS suite, the site-level half: scenario 7 (a
 * right-to-left interface), which installs Arabic on the site. Scenarios
 * 1–6 run in the parallel suite `../U77-the-rich-text-editor.spec.js`;
 * scenario 7's older-window bullet is {OJS} (a preprint server's older
 * bars keep the component's own keys, A1), so this test reads the
 * "Abstract"'s bar alone.
 * Spec: docs/specs/U77-the-rich-text-editor.md
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out; 🐞 findings are never asserted as contract,
 * PRINCIPLES M3, and a claim parked on an open ❓ is not a coverage gap):
 * A9 (🐞); A1, A5 (❓).
 *
 * Serial project, alone (PRINCIPLES A7, A9): Arabic installed on the site
 * is a change every server of the install sees, and "Install Locale" and
 * the row's "Remove" each write the whole site record (patterns.md
 * parallel lesson 18, as a Site Settings save does), so the test carries
 * `@solo` and runs by itself in the `ops-solo` project after the serial
 * one, as U57's site-language scenarios do. No harness key installs a site
 * language (scenarios.md "Field shapes not built yet"), so the Site
 * Administrator `admin` installs Arabic on screen (Administration › Site
 * Settings › Languages › "Install Locale"), and takes it off again in a
 * `finally` through the row's "Remove", even when the test fails midway.
 *
 * Seeding (footnote s1): a scratch preprint server with English and Arabic
 * under "UI", "Forms" and "Submissions" (`context.supportedLocales`,
 * `supportedFormLocales`, `supportedSubmissionLocales`), a throwaway
 * Preprint Server Manager and Author, and a scratch submission. The
 * window is 1280 × 900; focus is read with `toBeFocused()`, and a bar's
 * left-to-right order from its buttons' places on the screen.
 */
const {test, expect} = require('../../support/fixtures.js');
const {SiteLanguagesList, LanguageMenu, SITE_CHANGE} = require('../../../../../shared/playwright/pages/LanguagesPages.js');

const T = 30_000;
const EN = {bold: 'Bold', italic: 'Italic', numbered: 'Numbered list'};
// The Arabic names of the "Abstract"'s seven buttons, in the bar's order:
// "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link",
// "Bullet list", "Numbered list" (the component's Arabic language file,
// plugins/generic/tinymce/langs/ar.js; the last one written in its escapes,
// as the file spells it: shadda before fatha).
const AR = ['غامق', 'مائل', 'مرتفع', 'منخفض', 'إدراج/تحرير ارتباط', 'قائمة تعداد نقطي', '\u0642\u0627\u0626\u0645\u0629 \u0645\u0631\u0642\u0645\u0651\u064e\u0629'];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u77${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** "Title & Abstract" opened afresh by its address; waits until its editors are `initialized`. */
async function openTitleAbstract(page, tag, sub, locale) {
    await page.goto('about:blank');
    await page.goto(
        `/index.php/${tag}/${locale}/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_${sub.publicationId}_titleAbstract`
    );
    const abstract = 'titleAbstract-abstract-control-en';
    await expect
        .poll(
            () =>
                page.evaluate(
                    // @ts-ignore tinymce is the page's global
                    (i) => Boolean(window.tinymce?.get(i)?.initialized),
                    abstract
                ),
            {timeout: T, message: 'the Abstract\'s editor initialized'}
        )
        .toBe(true);
    return abstract;
}

/** The English "Abstract"'s box, its writing area and a bar button. */
function abstractBox(page, id) {
    const frame = page.locator(`iframe[id="${id}_ifr"]`);
    const box = page.locator('.tox-tinymce').filter({has: frame});
    return {
        frame,
        body: page.frameLocator(`iframe[id="${id}_ifr"]`).locator('body'),
        box,
        button: (name) => box.getByRole('button', {name, exact: true}),
    };
}

/** The bar's buttons' names, left to right on the screen, once the bar is laid out. */
async function namesLeftToRight(box) {
    const read = () =>
        box
            .locator('.tox-toolbar__primary')
            .locator('.tox-tbtn, .tox-split-button')
            .evaluateAll((els) =>
                els
                    .map((e) => ({name: e.getAttribute('aria-label'), x: e.getBoundingClientRect().x}))
                    .sort((a, b) => a.x - b.x)
                    .map((e) => e.name)
            );
    await expect.poll(async () => (await read()).length).toBe(7);
    return read();
}

/** Press a key, then read the focus on `target`, for each target. */
async function pressEach(page, key, targets) {
    for (const target of targets) {
        await page.keyboard.press(key);
        await expect(target).toBeFocused();
    }
}

test.describe('The rich-text editor (U77), right to left', () => {
    test('S7: a right-to-left interface @solo', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const adminPage = await (await asUser('admin')).newPage();
        const list = new SiteLanguagesList(adminPage);
        try {
            // Given: Arabic installed on the site, a scratch server with
            // English and Arabic under "UI", "Forms" and "Submissions".
            const installed = await list.install(['ar']);
            expect(installed.status(), 'the install answers').toBe(200);
            await list.reload();
            await expect(list.row('ar')).toHaveCount(1, {timeout: SITE_CHANGE});
            await opsApi.createContext({
                tag,
                context: {
                    supportedLocales: ['en', 'ar'],
                    supportedFormLocales: ['en', 'ar'],
                    supportedSubmissionLocales: ['en', 'ar'],
                },
                users: [
                    {username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']},
                    {username: `${tag}au`, givenName: 'Ada', familyName: 'Author', email: `${tag}au@mail.test`, roles: ['author']},
                ],
            });
            const sub = await opsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title: 'Rich text title',
                subtitle: 'Rich text subtitle',
                abstract: 'Rich text abstract.',
            });
            const context = await asUser(`${tag}mg`);
            const page = await context.newPage();
            await page.setViewportSize({width: 1280, height: 900});
            const menu = new LanguageMenu(page);
            await page.goto(`/index.php/${tag}/en/dashboard/editorial`);
            await menu.choose('العربية', 'ar');
            await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

            // The "Abstract"'s bar runs from right to left: "Bold" at the
            // right end, "Numbered list" at the left, each named in Arabic
            // (Rules 21, 22).
            let id = await openTitleAbstract(page, tag, sub, 'ar');
            let abs = abstractBox(page, id);
            expect(await namesLeftToRight(abs.box)).toEqual([...AR].reverse());
            for (const name of Object.values(EN)) {
                await expect(abs.button(name)).toHaveCount(0);
            }

            // The arrows follow the screen: ArrowLeft to the next button,
            // leftwards, ArrowRight back, wrapping at both ends; End the
            // leftmost, Home the rightmost (Rule 22).
            const ar = (i) => abs.button(AR[i]);
            await abs.body.click();
            await expect(abs.frame).toBeFocused();
            await pressEach(page, 'Shift+Tab', [ar(0)]);
            await pressEach(page, 'ArrowLeft', [ar(1), ar(2)]);
            await pressEach(page, 'ArrowRight', [ar(1), ar(0)]);
            await pressEach(page, 'ArrowRight', [ar(6)]);
            await pressEach(page, 'ArrowLeft', [ar(0)]);
            await pressEach(page, 'End', [ar(6)]);
            await pressEach(page, 'Home', [ar(0)]);

            // Control: English again, the bar left to right, "Bold" at its
            // left end, ArrowRight from "Bold" to "Italic" (Rules 3, 22).
            // "Change Language" on the dashboard (the workflow panel covers
            // the page's header).
            await page.goto(`/index.php/${tag}/ar/dashboard/editorial`);
            await menu.choose('English', 'en');
            await expect(page.locator('html')).toHaveAttribute('lang', 'en');
            id = await openTitleAbstract(page, tag, sub, 'en');
            abs = abstractBox(page, id);
            expect(await namesLeftToRight(abs.box)).toEqual([
                'Bold',
                'Italic',
                'Superscript',
                'Subscript',
                'Insert/edit link',
                'Bullet list',
                'Numbered list',
            ]);
            await abs.body.click();
            await expect(abs.frame).toBeFocused();
            await pressEach(page, 'Shift+Tab', [abs.button('Bold')]);
            await pressEach(page, 'ArrowRight', [abs.button('Italic')]);
        } finally {
            // Arabic taken off the site again, whatever happened above.
            await list.removeIfInstalled('ar');
        }
    });
});
