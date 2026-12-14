// @ts-check
/**
 * @file playwright/tests/serial/U77-the-rich-text-editor.spec.js
 *
 * The rich-text editor — OJS suite, site part: scenario 7 (common), the
 * right-to-left interface. Scenarios 1–6, 8 and 9 run on scratch journals in
 * `../U77-the-rich-text-editor.spec.js`.
 * Spec: docs/specs/U77-the-rich-text-editor.md
 *
 * Serial project, alone (PRINCIPLES A7, A9): the scenario installs Arabic on
 * the site, a change of the site's own language list that every journal of
 * the install reads and that saves the site again (U57's site scenarios run
 * the same way), so the test carries `@solo` and runs by itself in the
 * `ojs-solo` project after the serial one (harness.md "Project chain"). It
 * takes Arabic off the site in a `finally`, even when it fails midway, and
 * starts by installing it only when a failed earlier run did not leave it.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A4 🐞: the older bar's last button is read by its place, never by its
 *   name, in the Arabic interface.
 * - A5 ❓, A9 🐞: no writing direction is typed or read.
 * - A1 ❓: a press's and a preprint server's older bars (their suites).
 *
 * Seeding (footnote s1): Arabic installed on the site on screen
 * (Administration › Site Settings › "Languages", "Install Locale", as the
 * Site Administrator `admin`; scenarios.md "Field shapes not built yet")
 * and taken off in the `finally`; then a scratch journal from
 * `POST scenarios/context` with English and Arabic under "UI", "Forms" and
 * "Submissions" (`context.supportedLocales`, `supportedFormLocales`,
 * `supportedSubmissionLocales`), a throwaway Journal Manager and Author, and
 * the scenarios' submission. Each actor is opened through `asUser` at
 * 1280 × 900. The page's script errors and server answers of 500 and over
 * are collected and asserted absent (the Frame).
 */
const {test, expect} = require('../../support/fixtures.js');
const {NavigationTab} = require('../../../../../shared/playwright/pages/NavigationChromePages.js');
const {CustomPageWindow} = require('../../../../../shared/playwright/pages/CustomContentPages.js');
const {LanguageMenu, SiteLanguagesList} = require('../../../../../shared/playwright/pages/LanguagesPages.js');

const T = 30_000;
const KEY = 5_000;

/** The component's Arabic names (`plugins/generic/tinymce/langs/ar.js`, td14). */
const AR = {
    Bold: 'غامق',
    Italic: 'مائل',
    Superscript: 'مرتفع',
    Subscript: 'منخفض',
    'Insert/edit link': 'إدراج/تحرير ارتباط',
    'Bullet list': 'قائمة تعداد نقطي',
    'Numbered list': 'قائمة مرقمَّة',
    Copy: 'نسخ',
    Paste: 'لصق',
};
/** Arabic in its own words, the "Change Language" entry. */
const ARABIC = 'العربية';
const ABSTRACT_BAR = ['Bold', 'Italic', 'Superscript', 'Subscript', 'Insert/edit link', 'Bullet list', 'Numbered list'];

/** The "Title & Abstract" editors of the English fields. */
const ED = {
    title: 'titleAbstract-title-control-en',
    subtitle: 'titleAbstract-subtitle-control-en',
    abstract: 'titleAbstract-abstract-control-en',
};

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u77${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Where the keyboard focus is, in words: `text:<box>`, `bar:<box>:<button>`,
 * `pop:<button>`, `dialog:<name>` or `<tag>:<name>` (the parallel file's
 * reader, repeated: suites share no helpers).
 */
function focusAt(page) {
    return page.evaluate(() => {
        const boxOf = (ed) => {
            if (!ed) return '?';
            const m = /-(prefix|title|subtitle|abstract)-control/.exec(ed.id);
            if (m) return m[1];
            const el = ed.getElement();
            return (el && el.getAttribute('name')) || ed.id;
        };
        const el = document.activeElement;
        if (!el || el === document.body) return 'body';
        if (el.tagName === 'IFRAME') {
            return `text:${boxOf(window.tinymce && window.tinymce.get(el.id.replace(/_ifr$/, '')))}`;
        }
        const name = (el.getAttribute('aria-label') || el.getAttribute('title') || (el.innerText || '').trim() || el.getAttribute('name') || el.id || '').trim();
        if (el.closest('.tox-dialog')) return `dialog:${name}`;
        if (el.closest('.tox-tinymce-aux')) return `pop:${name}`;
        const box = el.closest('.tox-tinymce');
        if (box) {
            const ed = window.tinymce && window.tinymce.get().find((e) => e.getContainer() === box);
            return `bar:${boxOf(ed)}:${name}`;
        }
        return `${el.tagName.toLowerCase()}:${name}`;
    });
}

async function expectFocus(page, want, message) {
    const read = expect.poll(() => focusAt(page), {message, timeout: KEY});
    await (want instanceof RegExp ? read.toMatch(want) : read.toBe(want));
}

/** Press `key` once per entry of `wants`, the focus read after each press. */
async function walk(page, key, wants, where) {
    for (const [i, want] of wants.entries()) {
        await page.keyboard.press(key);
        await expectFocus(page, want, `${where}: ${key} #${i + 1}`);
    }
}

/** An editor's bar (the `.tox-tinymce` holding its text frame). */
function barOf(page, id) {
    return page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)});
}

/** A bar's buttons in the page's order: their names and left edges. */
function barButtons(bar) {
    return bar
        .locator('.tox-toolbar__primary')
        .locator('.tox-tbtn, .tox-split-button')
        .evaluateAll((els) => els.map((b) => ({name: b.getAttribute('aria-label'), x: b.getBoundingClientRect().left})));
}

/** Which of a bar's buttons, by its place in the page's order, has the focus (-1 for none of them). */
function focusedIndex(bar) {
    return bar
        .locator('.tox-toolbar__primary')
        .locator('.tox-tbtn, .tox-split-button')
        .evaluateAll((els) => els.indexOf(/** @type {Element} */ (document.activeElement)));
}

/** A submission's "Title & Abstract", opened afresh by its dashboard address (footnote s1). */
class TitleAbstract {
    constructor(page, contextPath, sub) {
        this.page = page;
        this.contextPath = contextPath;
        this.sub = sub;
    }

    async open(locale) {
        await this.page.goto('about:blank');
        await this.page.goto(
            `/index.php/${this.contextPath}/${locale}/dashboard/editorial?workflowSubmissionId=${this.sub.submissionId}&workflowMenuKey=publication_${this.sub.publicationId}_titleAbstract`
        );
        await this.page.waitForFunction(
            (ids) =>
                ids.every((id) => {
                    const ed = window.tinymce && window.tinymce.get(id);
                    const tb = ed && ed.initialized && ed.getContainer().querySelector('.tox-toolbar__primary');
                    return !!tb && tb.getAttribute('role') === 'toolbar';
                }),
            Object.values(ED),
            {timeout: T}
        );
    }

    bar(box) {
        return barOf(this.page, ED[box]);
    }

    async clickInto(box) {
        await this.page.frameLocator(`[id="${ED[box]}_ifr"]`).locator('body').click();
        await expectFocus(this.page, `text:${box}`, `the ${box}'s text has the focus`);
    }
}

/** Open the editorial dashboard in an interface language and choose another under "Change Language". */
async function changeLanguage(page, contextPath, from, label, to) {
    await page.goto(`/index.php/${contextPath}/${from}/dashboard/editorial`);
    await new LanguageMenu(page).choose(label, to);
}

test.describe('the rich-text editor, site part', () => {
    test('S7: a right-to-left interface @solo', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(1_200_000);
        const faults = [];
        const admin = await (await asUser('admin')).newPage();
        const site = new SiteLanguagesList(admin);
        try {
            // Arabic on the site, unless a failed earlier run left it.
            await site.goto();
            if (!(await site.row('ar').count())) {
                const installed = await site.install(['ar']);
                expect(installed.status(), 'installing Arabic answers 200').toBe(200);
            }
            const tag = makeTag('s7', testInfo);
            await ojsApi.createContext({
                tag,
                context: {supportedLocales: ['en', 'ar'], supportedFormLocales: ['en', 'ar'], supportedSubmissionLocales: ['en', 'ar']},
                users: [
                    {username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']},
                    {username: `${tag}au`, givenName: 'Ada', familyName: 'Author', email: `${tag}au@mail.test`, roles: ['author']},
                ],
            });
            const created = await ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: `${tag}au`,
                title: 'Rich text title',
                subtitle: 'Rich text subtitle',
                abstract: 'Rich text abstract.',
            });
            const page = await (await asUser(`${tag}mg`)).newPage();
            await page.setViewportSize({width: 1280, height: 900});
            page.on('pageerror', (error) => faults.push(`page script error: ${error.message}`));
            page.on('response', (r) => {
                // Settings › Website's plugin gallery answers 500 offline: U62 A1 (pkp-e2e#510), not this feature's.
                if (r.status() >= 500 && !/\/plugin-gallery-grid\//.test(r.url())) faults.push(`${r.status()} ${r.request().method()} ${r.url()}`);
            });
            const ta = new TitleAbstract(page, tag, created);
            await changeLanguage(page, tag, 'en', ARABIC, 'ar');

            // The "Abstract"'s bar (Rules 21, 22): right to left, each
            // button named in Arabic, "Bold" at the right end.
            await ta.open('ar');
            await expect(page.locator('body')).toHaveAttribute('dir', 'rtl');
            const buttons = await barButtons(ta.bar('abstract'));
            expect(buttons.map((b) => b.name)).toEqual(ABSTRACT_BAR.map((b) => AR[b]));
            for (let i = 1; i < buttons.length; i++) {
                expect(buttons[i].x, `"${ABSTRACT_BAR[i]}" left of "${ABSTRACT_BAR[i - 1]}"`).toBeLessThan(buttons[i - 1].x);
            }

            // The arrows follow the screen (Rule 22).
            const at = (b) => `bar:abstract:${AR[b]}`;
            await ta.clickInto('abstract');
            await walk(page, 'Shift+Tab', [at('Bold')], 'Shift+Tab from the text');
            await walk(page, 'ArrowLeft', [at('Italic'), at('Superscript')], 'ArrowLeft, leftwards');
            await walk(page, 'ArrowRight', [at('Italic'), at('Bold')], 'ArrowRight, back');
            await walk(page, 'ArrowRight', [at('Numbered list')], 'ArrowRight, wrapping to the leftmost');
            await walk(page, 'ArrowLeft', [at('Bold')], 'ArrowLeft, wrapping back');
            await walk(page, 'End', [at('Numbered list')], 'End');
            await walk(page, 'Home', [at('Bold')], 'Home');

            // An older window's bar {OJS} (Rule 22): "Copy" at the right end,
            // the last button at the left; its name is not read (A4).
            const nav = new NavigationTab(page, tag, {locale: 'ar'});
            await nav.goto();
            const item = await nav.openItemWindowBy(page.locator('a[id*="addNavigationMenuItem"]').first());
            await item.typeSelect.selectOption('NMI_TYPE_CUSTOM');
            const english = new CustomPageWindow(page).content('en');
            const id = await english.ready();
            const bar = barOf(page, id);
            const older = await barButtons(bar);
            expect(older.length, 'the full older bar').toBe(17);
            expect(older[0].name).toBe(AR.Copy);
            expect(older[1].name).toBe(AR.Paste);
            expect(Math.max(...older.map((b) => b.x)), '"Copy" at the right end').toBe(older[0].x);
            expect(Math.min(...older.map((b) => b.x)), 'the last button at the left end').toBe(older[older.length - 1].x);
            await english.clickBody();
            await expectFocus(page, 'text:content[en]', 'the English "Content" text');
            const index = () => focusedIndex(bar);
            await page.keyboard.press('Shift+Tab');
            await expect.poll(index, {message: 'Shift+Tab: "Copy"'}).toBe(0);
            await page.keyboard.press('End');
            await expect.poll(index, {message: 'End: the last button'}).toBe(16);
            await page.keyboard.press('Home');
            await expect.poll(index, {message: 'Home: "Copy"'}).toBe(0);
            await page.keyboard.press('ArrowLeft');
            await expect.poll(index, {message: 'ArrowLeft: "Paste", the next button leftwards'}).toBe(1);
            await expectFocus(page, `bar:content[en]:${AR.Paste}`, 'ArrowLeft: "Paste"');

            // Control (Rules 3, 22): English again, the bar left to right.
            await changeLanguage(page, tag, 'ar', 'English', 'en');
            await ta.open('en');
            await expect(page.locator('body')).not.toHaveAttribute('dir', 'rtl');
            const ltr = await barButtons(ta.bar('abstract'));
            expect(ltr.map((b) => b.name)).toEqual(ABSTRACT_BAR);
            expect(Math.min(...ltr.map((b) => b.x)), '"Bold" at the left end').toBe(ltr[0].x);
            await ta.clickInto('abstract');
            await walk(page, 'Shift+Tab', ['bar:abstract:Bold'], 'Shift+Tab from the text');
            await walk(page, 'ArrowRight', ['bar:abstract:Italic'], 'ArrowRight');
            expect(faults, 'no page script error and no server answer of 500 or over').toEqual([]);
        } finally {
            await new SiteLanguagesList(await (await asUser('admin')).newPage()).removeIfInstalled('ar');
        }
    });
});
