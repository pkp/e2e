// @ts-check
/**
 * @file playwright/tests/U77-the-rich-text-editor.spec.js
 *
 * The rich-text editor — OPS suite, one test per canonical scenario a
 * preprint server runs: the common scenarios 1–6 here, in the server's own
 * words (a Preprint Server Manager; the workflow's "Preprint" group, whose
 * "Title & Abstract" page is headed "Preprint: Title & Abstract"), and
 * scenario 7 (a right-to-left interface) in
 * `serial/U77-the-rich-text-editor.spec.js`, since it installs Arabic on
 * the site. Scenario 8 is {OJS OMP} (a preprint server's "Abstract" keeps
 * its seven buttons and no "More" as the window narrows) and 9 {OJS} (a
 * preprint server's older bars keep the component's own keys, A1), so
 * neither has an OPS test; scenario 5 reaches the older bar with Alt+F10
 * and the mouse, as the spec says for a preprint server. Scenario 7's
 * older-window bullet is {OJS} as well.
 * Spec: docs/specs/U77-the-rich-text-editor.md
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out; 🐞 findings are never asserted as contract,
 * PRINCIPLES M3, and a claim parked on an open ❓ is not a coverage gap):
 * A4, A7, A8, A9 (🐞); A1, A2, A3, A5, A6 (❓).
 *
 * Seeding (footnote s1): scenario endpoints only. Every scenario runs on a
 * scratch preprint server of its own with a throwaway Preprint Server
 * Manager and a throwaway Author (the submitter), and scenarios 1–4 and 6
 * on a scratch submission whose Title reads "Rich text title", Subtitle
 * "Rich text subtitle" and Abstract "Rich text abstract."; scenario 5's
 * server takes English and French under "UI" and "Forms", scenario 6's
 * French under "UI" (`context.supportedLocales`, `supportedFormLocales`).
 * "Title & Abstract" is opened by its address and is ready once its three
 * editors report `initialized` (typed earlier, the text is lost:
 * shared/playwright/support/richtext.js); the "Custom Page" item window
 * through `NavigationTab.addItem()`. The window is 1280 × 900. Focus is
 * read with `toBeFocused()`: an editor's text has it when its
 * `<iframe id="<editorId>_ifr">` is the page's active element. What a
 * screen reader hears is read from the bar's roles and names, and the
 * browser's own menu as the page leaving the right-click to the browser
 * with the text marked for the spelling check (footnote s1). Waits are
 * web-first or bounded by the save's own answer; no sleeps. Everything
 * here runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {NavigationTab} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {CustomPageWindow} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {LanguageMenu} = require('../../../../shared/playwright/pages/LanguagesPages.js');
const {PublicationScreen} = require('../pages/PublicationPages.js');

const T = 30_000;
const TITLE = 'Rich text title';
const SUBTITLE = 'Rich text subtitle';
const ABSTRACT = 'Rich text abstract.';
const HEADING = 'Preprint: Title & Abstract';
const ABSTRACT_BAR = ['Bold', 'Italic', 'Superscript', 'Subscript', 'Insert/edit link', 'Bullet list', 'Numbered list'];
const FORMATTING_POPUP = ['Bold', 'Italic', 'Underline', 'Superscript', 'Subscript'];
const CONTACT_TAG = 'Principal Contact Name ("Site Admin")';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u77${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Escape a string for a RegExp. */
function esc(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Text with runs of white space (no-break spaces included) collapsed. */
function flat(text) {
    return (text || '').replace(/[\s ]+/g, ' ').trim();
}

/**
 * The scenarios' install (footnote s1): a scratch preprint server with a
 * throwaway Preprint Server Manager and Author, `context` its extra
 * settings, and (unless `submission` is false) the scratch submission.
 */
async function seed(opsApi, tag, {context = null, submission = true} = {}) {
    await opsApi.createContext({
        tag,
        ...(context ? {context} : {}),
        users: [
            {username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']},
            {username: `${tag}au`, givenName: 'Ada', familyName: 'Author', email: `${tag}au@mail.test`, roles: ['author']},
        ],
    });
    if (!submission) {
        return {manager: `${tag}mg`};
    }
    const sub = await opsApi.createSubmission({
        tag: `${tag}s`,
        context: tag,
        submitter: `${tag}au`,
        title: TITLE,
        subtitle: SUBTITLE,
        abstract: ABSTRACT,
    });
    return {manager: `${tag}mg`, submissionId: sub.submissionId, publicationId: sub.publicationId};
}

/** The manager's page, 1280 × 900, with the clipboard allowed (scenario 2 copies and pastes). */
async function managerPage(asUser, username) {
    const context = await asUser(username);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await context.newPage();
    await page.setViewportSize({width: 1280, height: 900});
    return page;
}

/**
 * The rich-text boxes of an open page, by editor id: each box's writing
 * area (`<iframe id="<id>_ifr">`), its text, its bar and the bar's buttons,
 * the popups, the link window. Local to this suite (no shared page object
 * is made for this feature in this round).
 */
class Boxes {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
    }

    frame(id) {
        return this.page.locator(`iframe[id="${id}_ifr"]`);
    }

    body(id) {
        return this.page.frameLocator(`iframe[id="${id}_ifr"]`).locator('body');
    }

    /** The editor's whole box: its bar above (or beside) the writing area. */
    box(id) {
        return this.page.locator('.tox-tinymce').filter({has: this.frame(id)});
    }

    bar(id) {
        return this.box(id).locator('.tox-toolbar__primary');
    }

    button(id, name) {
        return this.box(id).getByRole('button', {name, exact: true});
    }

    /** The bar's buttons' names, in the order of the page (left to right in a left-to-right page). */
    async barNames(id) {
        return this.bar(id)
            .locator('.tox-tbtn, .tox-split-button')
            .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    }

    /** The open "Formatting" popups (TinyMCE draws them at the page's root). */
    popups() {
        return this.page.locator('.tox-tinymce-aux .tox-toolbar__overflow').filter({visible: true});
    }

    popupButton(name) {
        return this.popups().getByRole('button', {name, exact: true});
    }

    /** The visible tooltip. */
    tooltip() {
        return this.page.locator('.tox-tooltip').filter({visible: true});
    }

    /** The open TinyMCE window ("Insert/Edit Link", "Source Code"). */
    dialog() {
        return this.page.locator('.tox-dialog').filter({visible: true});
    }

    dialogField(label) {
        return this.dialog().getByLabel(label, {exact: true});
    }

    dialogButton(name) {
        return this.dialog().locator('.tox-dialog__footer').getByRole('button', {name, exact: true});
    }

    /** Wait until every editor named is `initialized` (text typed earlier is lost). */
    async ready(ids) {
        await expect
            .poll(
                () =>
                    this.page.evaluate(
                        // @ts-ignore tinymce is the page's global
                        (list) => list.every((i) => Boolean(window.tinymce?.get(i)?.initialized)),
                        ids
                    ),
                {timeout: T, message: `editors ${ids.join(', ')} initialized`}
            )
            .toBe(true);
    }

    /** The editor's content as it would be saved. */
    async content(id) {
        // @ts-ignore tinymce is the page's global
        return this.page.evaluate((i) => window.tinymce.get(i).getContent(), id);
    }

    /** The editor's text, white space collapsed. */
    async text(id) {
        // @ts-ignore tinymce is the page's global
        return flat(await this.page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id));
    }

    /** Click into the text and put the cursor at its end. */
    async clickEnd(id) {
        await this.body(id).click();
        await expect(this.frame(id)).toBeFocused();
        await this.page.keyboard.press('Control+End');
    }

    /** The page coordinates of the `nth` occurrence of a word in the text. */
    async wordPoint(id, word, nth = 0) {
        const rect = await this.body(id).evaluate(
            (b, [w, n]) => {
                const walker = b.ownerDocument.createTreeWalker(b, NodeFilter.SHOW_TEXT);
                let seen = 0;
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    const re = new RegExp(`(^|[^\\p{L}])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}])`, 'gu');
                    for (let m = re.exec(node.textContent || ''); m; m = re.exec(node.textContent || '')) {
                        if (seen++ === n) {
                            const start = m.index + m[1].length;
                            const range = b.ownerDocument.createRange();
                            range.setStart(node, start);
                            range.setEnd(node, start + w.length);
                            const r = range.getBoundingClientRect();
                            return {x: r.x + r.width / 2, y: r.y + r.height / 2};
                        }
                    }
                }
                return null;
            },
            [word, nth]
        );
        expect(rect, `"${word}" is in the text`).not.toBeNull();
        const frame = await this.frame(id).boundingBox();
        return {x: frame.x + rect.x, y: frame.y + rect.y};
    }

    async dblclickWord(id, word, nth = 0) {
        const at = await this.wordPoint(id, word, nth);
        await this.page.mouse.dblclick(at.x, at.y);
        await expect.poll(() => this.selectedText(id)).toBe(word);
    }

    async clickWord(id, word, nth = 0) {
        const at = await this.wordPoint(id, word, nth);
        await this.page.mouse.click(at.x, at.y);
        await expect(this.frame(id)).toBeFocused();
    }

    async selectedText(id) {
        // @ts-ignore tinymce is the page's global
        return this.page.evaluate((i) => window.tinymce.get(i).selection.getContent({format: 'text'}), id);
    }

    /** The `.pkpTag` labels in the text: words, look, and what stands either side. */
    async labels(id) {
        return this.body(id).evaluate((b) =>
            [...b.querySelectorAll('.pkpTag')].map((s) => {
                const cs = s.ownerDocument.defaultView.getComputedStyle(s);
                return {
                    text: s.textContent,
                    shown: s.innerText,
                    editable: s.getAttribute('contenteditable'),
                    transform: cs.textTransform,
                    color: cs.color,
                    bodyColor: s.ownerDocument.defaultView.getComputedStyle(b).color,
                    before: (s.previousSibling && s.previousSibling.textContent) || '',
                    after: (s.nextSibling && s.nextSibling.textContent) || '',
                };
            })
        );
    }

    /** Where the cursor stands against the text's one label: 'before', 'after' or 'none'. */
    async caretSide(id) {
        return this.page.evaluate((i) => {
            // @ts-ignore tinymce is the page's global
            const ed = window.tinymce.get(i);
            const tag = ed.getBody().querySelector('.pkpTag');
            if (!tag) return 'none';
            const rng = ed.selection.getRng();
            const around = ed.getDoc().createRange();
            around.selectNode(tag);
            const c = around.comparePoint(rng.startContainer, rng.startOffset);
            if (c !== 0) return c < 0 ? 'before' : 'after';
            return rng.startContainer === around.startContainer && rng.startOffset === around.startOffset ? 'before' : 'after';
        }, id);
    }

    /** The open TinyMCE menu's entries, once every one has its words (the "Insert Tag" menu fills by a callback). */
    menuItems() {
        return this.page.locator('.tox-menu').filter({visible: true}).locator('.tox-collection__item');
    }

    async menuTexts() {
        let texts = [];
        await expect
            .poll(async () => {
                texts = (await this.menuItems().allInnerTexts()).map(flat);
                return texts.length > 0 && texts.every(Boolean);
            }, {timeout: T})
            .toBe(true);
        return texts;
    }
}

/** "Title & Abstract" of a scratch submission, opened afresh by its address; returns the three editor ids. */
async function openTitleAbstract(page, tag, {submissionId, publicationId}, {locale = '', heading = HEADING} = {}) {
    await page.goto('about:blank');
    await page.goto(
        `/index.php/${tag}${locale ? `/${locale}` : ''}/dashboard/editorial?workflowSubmissionId=${submissionId}&workflowMenuKey=publication_${publicationId}_titleAbstract`
    );
    if (heading) {
        await expect(page.getByRole('heading', {name: heading})).toBeVisible({timeout: T});
    }
    const ids = {
        prefix: 'titleAbstract-prefix-control-en',
        title: 'titleAbstract-title-control-en',
        subtitle: 'titleAbstract-subtitle-control-en',
        abstract: 'titleAbstract-abstract-control-en',
    };
    await new Boxes(page).ready([ids.title, ids.subtitle, ids.abstract]);
    return ids;
}

/** "Save" on "Title & Abstract", bounded by the publication's save answering OK and "Saved". */
async function saveTitleAbstract(page, ids) {
    // The editors' text committed to the form before "Save" (PublicationScreen.fillRichText's note).
    await page.evaluate(
        // @ts-ignore tinymce is the page's global
        (list) => list.forEach((i) => window.tinymce.get(i)?.fire('change')),
        [ids.title, ids.subtitle, ids.abstract]
    );
    const response = await new PublicationScreen(page).save();
    expect(response.status()).toBe(200);
}

/** Press a key `n` times, each followed by a focus read on `expected[i]`. */
async function pressEach(page, key, expected) {
    for (const target of expected) {
        await page.keyboard.press(key);
        await expect(target).toBeFocused();
    }
}

test.describe('The rich-text editor (U77)', () => {
    test('S1: a newer form\'s bar, by keyboard and by mouse', {tag: '@smoke'}, async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const seeded = await seed(opsApi, tag);
        const page = await managerPage(asUser, seeded.manager);
        const ids = await openTitleAbstract(page, tag, seeded);
        const rt = new Boxes(page);
        const abs = ids.abstract;
        const prefix = page.locator(`#${ids.prefix}`);
        const save = page.getByRole('button', {name: 'Save', exact: true});
        const b = (name) => rt.button(abs, name);
        await expect(rt.body(ids.title)).toHaveText(TITLE);
        await expect(rt.body(ids.subtitle)).toHaveText(SUBTITLE);
        await expect(rt.body(abs)).toHaveText(ABSTRACT);
        expect(await rt.barNames(abs)).toEqual(ABSTRACT_BAR);

        // The tooltips (Fields).
        await b('Bold').hover();
        await expect(rt.tooltip()).toHaveText('Bold (Ctrl+B)');
        await b('Insert/edit link').hover();
        await expect(rt.tooltip()).toHaveText('Insert/edit link (Ctrl+K)');
        await rt.button(ids.title, 'Formatting').hover();
        await expect(rt.tooltip()).toHaveText('Formatting');

        // The Tab walk: seven stops from "Prefix", and back; on the page
        // opened afresh the Abstract's stop is "Bold" (Rules 1, 2).
        await prefix.click();
        await expect(prefix).toBeFocused();
        const forward = [
            rt.frame(ids.title),
            rt.button(ids.title, 'Formatting'),
            rt.frame(ids.subtitle),
            rt.button(ids.subtitle, 'Formatting'),
            b('Bold'),
            rt.frame(abs),
            save,
        ];
        await pressEach(page, 'Tab', forward);
        await pressEach(page, 'Shift+Tab', [...forward.slice(0, 6).reverse(), prefix]);

        // The arrows, Home and End along the whole bar, wrapping (Rule 3).
        await pressEach(page, 'Tab', forward.slice(0, 5));
        await pressEach(page, 'ArrowRight', [...ABSTRACT_BAR.slice(1), 'Bold'].map(b));
        await pressEach(page, 'ArrowLeft', [b('Numbered list')]);
        await pressEach(page, 'Home', [b('Bold')]);
        await pressEach(page, 'End', [b('Numbered list')]);

        // The remembered stop (Rule 2).
        await pressEach(page, 'ArrowLeft', [b('Bullet list')]);
        await pressEach(page, 'Tab', [rt.frame(abs)]);
        await pressEach(page, 'Shift+Tab', [b('Bullet list')]);
        await pressEach(page, 'Tab', [rt.frame(abs), save]);
        await pressEach(page, 'Shift+Tab', [rt.frame(abs), b('Bullet list')]);

        // By mouse: a click on "Bold" from the text leaves the focus in the
        // text, and the words typed next come out bold; Shift+Tab still
        // finds "Bullet list"; a click on "Italic" while it has the focus
        // puts the focus back in the text (Rules 2, 4).
        await rt.clickEnd(abs);
        await b('Bold').click();
        await expect(rt.frame(abs)).toBeFocused();
        await page.keyboard.type(' clicked');
        await expect(rt.body(abs).locator('strong')).toHaveText(/^\s*clicked$/);
        await pressEach(page, 'Shift+Tab', [b('Bullet list')]);
        await b('Italic').click();
        await expect(rt.frame(abs)).toBeFocused();
        await page.keyboard.type(' again');
        await expect.poll(() => rt.text(abs)).toBe('Rich text abstract. clicked again');

        // Using a button by keyboard: Enter on "Bold", ArrowRight and Space
        // on "Italic", the focus staying on the button (Rule 4).
        await page.keyboard.press('Control+Home');
        await page.keyboard.press('Control+Shift+ArrowRight');
        await page.keyboard.press('Control+Shift+ArrowRight');
        await expect.poll(() => rt.selectedText(abs)).toBe('Rich text');
        await pressEach(page, 'Shift+Tab', [b('Bullet list')]);
        await pressEach(page, 'Home', [b('Bold')]);
        await page.keyboard.press('Enter');
        await expect.poll(() => rt.content(abs)).toMatch(/<strong>Rich text<\/strong>/);
        await expect(b('Bold')).toBeFocused();
        await pressEach(page, 'ArrowRight', [b('Italic')]);
        await page.keyboard.press('Space');
        await expect.poll(() => rt.content(abs)).toMatch(/<(strong|em)><(em|strong)>Rich text<\/(em|strong)><\/(strong|em)>/);
        await expect(b('Italic')).toBeFocused();

        // Escape: the focus back in the text, the workflow panel still open
        // around "Title & Abstract" with the typing in it (Rule 5).
        // lint-ok: escape Rule 5 claims the key; Escape on a bar button, the workflow panel staying open is the assertion
        await page.keyboard.press('Escape');
        await expect(rt.frame(abs)).toBeFocused();
        await expect(page.getByRole('heading', {name: HEADING})).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(1);
        await expect.poll(() => rt.text(abs)).toBe('Rich text abstract. clicked again');

        // What a screen reader hears: one toolbar holding groups of buttons,
        // the first "Bold" (Rule 7).
        const toolbar = rt.box(abs).getByRole('toolbar');
        await expect(toolbar).toHaveCount(1);
        await expect(toolbar.getByRole('group')).toHaveCount(3);
        await expect(toolbar.getByRole('button').first()).toHaveAccessibleName('Bold');
        // The box's name (Rule 7; note q): the Title's text and bar named
        // after its label.
        await expect(rt.body(ids.title)).toHaveAttribute('aria-label', 'Title Required');
        await expect(rt.box(ids.title).getByRole('toolbar')).toHaveAccessibleName('Title Required');

        // The label (Rule 7): a click on "Abstract" puts the focus in its text.
        await page.locator(`#${ids.prefix}`).click();
        await page.locator(`label[for="${abs}"]`).click();
        await expect(rt.frame(abs)).toBeFocused();

        // What the editor leaves out: no menu bar, no status line, no notice
        // about a licence or a key over any of the three boxes; control, the
        // bars and writing areas themselves are there (Rule 24).
        for (const id of [ids.title, ids.subtitle, abs]) {
            await expect(rt.bar(id)).toBeVisible();
            await expect(rt.frame(id)).toBeVisible();
            await expect(rt.box(id).locator('.tox-menubar')).toHaveCount(0);
            await expect(rt.box(id).locator('.tox-statusbar').filter({visible: true})).toHaveCount(0);
        }
        await expect(page.locator('.tox-notification, .tox-promotion').filter({visible: true})).toHaveCount(0);

        // An error read out (Rule 7; note q): the Title emptied and saved,
        // "This field is required." becomes its editor's description.
        await expect(rt.box(ids.title)).toHaveAccessibleDescription('');
        await rt.body(ids.title).click();
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Delete');
        await page.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(page.getByText('This field is required.', {exact: true})).toBeVisible();
        await expect(rt.box(ids.title)).toHaveAccessibleDescription('This field is required.');
        await expect(rt.body(ids.title), 'the text itself carries no description').not.toHaveAttribute('aria-describedby', /./);

        // The browser's own menu: the right-click on a misspelt word is left
        // to the browser, the text marked for its spelling check (Rule 25;
        // footnote s1). Control: the right-click reached the text.
        await rt.body(abs).evaluate((body) => {
            const win = body.ownerDocument.defaultView;
            win.__u77menu = [];
            win.addEventListener('contextmenu', (e) => setTimeout(() => win.__u77menu.push(e.defaultPrevented), 0));
        });
        await rt.clickEnd(abs);
        await page.keyboard.type(' recieve');
        const word = await rt.wordPoint(abs, 'recieve');
        await page.mouse.click(word.x, word.y, {button: 'right'});
        await expect.poll(() => rt.body(abs).evaluate((body) => body.ownerDocument.defaultView.__u77menu)).toEqual([false]);
        expect(await rt.body(abs).evaluate((body) => body.spellcheck)).toBe(true);

        // Control: Shift+Tab lands on "Italic", the button last reached with
        // the keys, and Tab goes into the text, not on to "Superscript"
        // (Rules 1, 5).
        await pressEach(page, 'Shift+Tab', [b('Italic')]);
        await pressEach(page, 'Tab', [rt.frame(abs)]);
        await expect(b('Superscript')).not.toBeFocused();
    });

    test('S2: a title\'s "Formatting" popup, one line and five kinds', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const seeded = await seed(opsApi, tag);
        const page = await managerPage(asUser, seeded.manager);
        const ids = await openTitleAbstract(page, tag, seeded);
        const rt = new Boxes(page);
        const prefix = page.locator(`#${ids.prefix}`);
        const formatting = rt.button(ids.title, 'Formatting');
        const pop = (name) => rt.popupButton(name);

        // "Formatting" at all times, at each box's right end (Rule 10).
        await prefix.click();
        await expect(prefix).toBeFocused();
        for (const id of [ids.title, ids.subtitle]) {
            const button = rt.button(id, 'Formatting');
            await expect(button).toBeVisible();
            await expect
                .poll(async () => {
                    const [btn, box] = [await button.boundingBox(), await rt.box(id).boundingBox()];
                    return btn && box ? Math.round(box.x + box.width - (btn.x + btn.width)) : null;
                })
                .toBeLessThan(40);
        }

        // One line only: Enter and Shift+Enter put no new line in (Rule 14).
        await rt.clickEnd(ids.title);
        await page.keyboard.type(' one');
        await page.keyboard.press('Enter');
        await page.keyboard.type('two');
        await page.keyboard.press('Shift+Enter');
        await page.keyboard.type('three');
        await expect.poll(() => rt.text(ids.title)).toBe('Rich text title onetwothree');
        expect(await rt.content(ids.title)).not.toMatch(/<br|<p[\s>][\s\S]*<p[\s>]/);

        // The popup by keyboard (Rules 1, 11).
        await page.keyboard.press('ControlOrMeta+a');
        await pressEach(page, 'Tab', [formatting]);
        await page.keyboard.press('Enter');
        await expect(rt.popups()).toHaveCount(1);
        await expect
            .poll(() => rt.popups().getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))))
            .toEqual(FORMATTING_POPUP);
        await expect(pop('Bold')).toBeFocused();
        // Just above the Title, at its right end.
        const [popBox, titleBox] = [await rt.popups().boundingBox(), await rt.box(ids.title).boundingBox()];
        // (a border's width of overlap allowed)
        expect(popBox.y + popBox.height).toBeLessThanOrEqual(titleBox.y + 4);
        expect(popBox.y).toBeLessThan(titleBox.y);
        expect(Math.abs(popBox.x + popBox.width - (titleBox.x + titleBox.width))).toBeLessThan(40);
        await pressEach(page, 'ArrowRight', ['Italic', 'Underline', 'Superscript', 'Subscript', 'Bold'].map(pop));
        await pressEach(page, 'ArrowLeft', [pop('Subscript')]);
        await pressEach(page, 'Home', [pop('Subscript')]);
        await pressEach(page, 'End', [pop('Subscript')]);
        await pressEach(page, 'ArrowLeft', [pop('Superscript'), pop('Underline')]);
        await page.keyboard.press('Enter');
        await expect.poll(() => rt.content(ids.title)).toMatch(/<u>|text-decoration: underline/);
        await expect(rt.popups()).toHaveCount(1);
        await expect(pop('Underline')).toBeFocused();

        // Leaving the popup: Escape, Shift+Tab, Tab (Rules 11, 12).
        // lint-ok: escape Rule 12 claims the key; Escape in the "Formatting" popup closes the popup alone
        await page.keyboard.press('Escape');
        await expect(rt.popups()).toHaveCount(0);
        await expect(formatting).toBeFocused();
        await page.keyboard.press('Space');
        await expect(rt.popups()).toHaveCount(1);
        await expect(pop('Bold')).toBeFocused();
        await page.keyboard.press('Shift+Tab');
        await expect(rt.popups()).toHaveCount(0);
        await expect(rt.frame(ids.title)).toBeFocused();
        await pressEach(page, 'Tab', [formatting]);
        await page.keyboard.press('Enter');
        await expect(rt.popups()).toHaveCount(1);
        await page.keyboard.press('Tab');
        await expect(rt.popups()).toHaveCount(0);
        await expect(rt.frame(ids.subtitle)).toBeFocused();

        // The keys: Ctrl+I on the selected title (Rule 15).
        await rt.body(ids.title).click();
        await expect(rt.frame(ids.title)).toBeFocused();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.press('ControlOrMeta+i');
        await expect.poll(() => rt.content(ids.title)).toMatch(/<(i|em)>/);
        expect(await rt.content(ids.title)).toMatch(/<u>|text-decoration: underline/);

        // Closing it with the mouse: opened by a click while the box had the
        // focus, and with the keys; a click on "Prefix" closes it (Rules 11, 13).
        await rt.body(ids.title).click();
        await formatting.click();
        await expect(rt.popups()).toHaveCount(1);
        await expect(pop('Bold')).toBeFocused();
        await prefix.click();
        await expect(rt.popups()).toHaveCount(0);
        await rt.body(ids.title).click();
        await expect(rt.frame(ids.title)).toBeFocused();
        await pressEach(page, 'Tab', [formatting]);
        await page.keyboard.press('Enter');
        await expect(rt.popups()).toHaveCount(1);
        await prefix.click();
        await expect(rt.popups()).toHaveCount(0);

        // Pasted text: two bold paragraphs of the Abstract pasted into the
        // Subtitle come out as one line of plain words (Rule 15a).
        await rt.body(ids.abstract).click();
        await expect(rt.frame(ids.abstract)).toBeFocused();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.type('first line');
        await page.keyboard.press('Enter');
        await page.keyboard.type('second line');
        await page.keyboard.press('ControlOrMeta+a');
        await rt.button(ids.abstract, 'Bold').click();
        await expect.poll(() => rt.content(ids.abstract)).toMatch(/<strong>first line<\/strong>[\s\S]*<strong>second line<\/strong>/);
        await page.keyboard.press('ControlOrMeta+c');
        await rt.clickEnd(ids.subtitle);
        await page.keyboard.type(' ');
        await page.keyboard.press('ControlOrMeta+v');
        await expect.poll(() => rt.text(ids.subtitle)).toBe('Rich text subtitle first line second line');
        const pasted = await rt.content(ids.subtitle);
        expect(pasted).not.toMatch(/<(b|strong)[\s>]|<br|<p[\s>][\s\S]*<p[\s>]/);

        // Saved: after the save and a reload the Title is italic and
        // underlined, the Subtitle one line with no bold (Rules 14, 15, 15a).
        await saveTitleAbstract(page, ids);
        await page.reload();
        await expect(page.getByRole('heading', {name: HEADING})).toBeVisible({timeout: T});
        await rt.ready([ids.title, ids.subtitle, ids.abstract]);
        await expect.poll(() => rt.text(ids.title)).toBe('Rich text title onetwothree');
        const title = await rt.content(ids.title);
        expect(title).toMatch(/<(i|em)>/);
        expect(title).toMatch(/<u>|text-decoration: underline/);
        await expect.poll(() => rt.text(ids.subtitle)).toBe('Rich text subtitle first line second line');
        const subtitle = await rt.content(ids.subtitle);
        expect(subtitle).not.toMatch(/<(b|strong)[\s>]|<br|<p[\s>][\s\S]*<p[\s>]/);

        // Control: the Subtitle's own words, never selected for a format,
        // are neither italic nor underlined (Rule 11).
        expect(subtitle).not.toMatch(/<(i|em|u)[\s>]|text-decoration/);
    });

    test('S3: links and a placeholder in the "Abstract"', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const seeded = await seed(opsApi, tag);
        const page = await managerPage(asUser, seeded.manager);
        const ids = await openTitleAbstract(page, tag, seeded);
        const rt = new Boxes(page);
        const abs = ids.abstract;
        const b = (name) => rt.button(abs, name);
        const link = (word) => rt.body(abs).locator('a').filter({hasText: new RegExp(`^${esc(word)}$`)});

        // A link by keyboard: the link window, its boxes and buttons, the
        // focus in "URL"; Enter in "URL" inserts it (Fields; Rule 16).
        await rt.dblclickWord(abs, 'abstract');
        await pressEach(page, 'Shift+Tab', [b('Bold')]);
        await pressEach(page, 'ArrowRight', ['Italic', 'Superscript', 'Subscript', 'Insert/edit link'].map(b));
        await page.keyboard.press('Enter');
        await expect(rt.dialog()).toHaveCount(1);
        await expect(rt.dialogField('URL')).toBeFocused();
        await expect(rt.dialog().locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
        await expect(rt.dialog().locator('label.tox-label')).toHaveText(['URL', 'Text to display', 'Title', 'Open link in...']);
        await expect(rt.dialogField('Text to display')).toHaveValue('abstract');
        await expect(rt.dialog().locator('.tox-dialog__footer').getByRole('button')).toHaveText(['Cancel', 'Save']);
        const openIn = rt.dialog().locator('.tox-listboxfield .tox-listbox');
        await expect(openIn).toHaveText('Current window');
        await openIn.click();
        expect(await rt.menuTexts()).toEqual(['Current window', 'New window']);
        await rt.menuItems().filter({hasText: 'Current window'}).click();
        await expect(rt.menuItems()).toHaveCount(0);
        await rt.dialogField('URL').click();
        await page.keyboard.type('/about');
        await page.keyboard.press('Enter');
        await expect(rt.dialog()).toHaveCount(0);
        await expect(link('abstract')).toHaveAttribute('href', '/about');
        await expect(rt.frame(abs)).toBeFocused();

        // A link by mouse (Rule 16).
        await rt.dblclickWord(abs, 'Rich');
        await b('Insert/edit link').click();
        await expect(rt.dialog()).toHaveCount(1);
        await rt.dialogField('URL').fill('https://example.org/full');
        await rt.dialogButton('Save').click();
        await expect(rt.dialog()).toHaveCount(0);
        await expect(link('Rich')).toHaveAttribute('href', 'https://example.org/full');

        // An empty "URL": the window closes with no message and inserts no
        // link (Fields). Control: the two links made before are there.
        await rt.dblclickWord(abs, 'text');
        await b('Insert/edit link').click();
        await expect(rt.dialog()).toHaveCount(1);
        await rt.dialogButton('Save').click();
        await expect(rt.dialog()).toHaveCount(0);
        await expect(page.locator('.tox-notification, .tox-form__error').filter({visible: true})).toHaveCount(0);
        await expect(link('text')).toHaveCount(0);
        await expect(rt.body(abs).locator('a')).toHaveCount(2);

        // A link opened again: the window filled in (Rule 16).
        await rt.clickWord(abs, 'abstract');
        await b('Insert/edit link').click();
        await expect(rt.dialog()).toHaveCount(1);
        await expect(rt.dialogField('URL')).toHaveValue('/about');
        await expect(rt.dialogField('Text to display')).toHaveValue('abstract');
        await rt.dialogButton('Cancel').click();
        await expect(rt.dialog()).toHaveCount(0);

        // A placeholder typed stays plain text; Backspace takes only the "}"
        // (Rule 19a).
        await rt.clickEnd(abs);
        await page.keyboard.type(' Hello {$contextName}');
        await expect.poll(() => rt.text(abs)).toBe('Rich text abstract. Hello {$contextName}');
        await expect(rt.body(abs).locator('.pkpTag')).toHaveCount(0);
        await page.keyboard.press('Backspace');
        await expect.poll(() => rt.text(abs)).toBe('Rich text abstract. Hello {$contextName');
        await expect(rt.body(abs).locator('.pkpTag')).toHaveCount(0);
        await page.keyboard.type('} there');
        await expect.poll(() => rt.text(abs)).toBe('Rich text abstract. Hello {$contextName} there');

        // Saved and loaded again: the addresses as typed (Rule 17), and the
        // placeholder a small grey label in capitals between "Hello" and
        // "there" (Rules 19, 19a).
        await saveTitleAbstract(page, ids);
        await page.reload();
        await expect(page.getByRole('heading', {name: HEADING})).toBeVisible({timeout: T});
        await rt.ready([ids.title, ids.subtitle, abs]);
        for (const [word, url] of [['abstract', '/about'], ['Rich', 'https://example.org/full']]) {
            await rt.clickWord(abs, word);
            await b('Insert/edit link').click();
            await expect(rt.dialog()).toHaveCount(1);
            await expect(rt.dialogField('URL')).toHaveValue(url);
            await rt.dialogButton('Cancel').click();
            await expect(rt.dialog()).toHaveCount(0);
        }
        await expect(rt.body(abs).locator('.pkpTag')).toHaveCount(1);
        const [label] = await rt.labels(abs);
        expect(label.text).toContain('contextName');
        expect(label.transform).toBe('uppercase');
        expect(label.editable).toBe('false');
        expect(label.color).not.toBe(label.bodyColor);
        expect(label.before).toMatch(/Hello\s$/);
        expect(label.after).toMatch(/^\sthere/);

        // One piece: from right after the label one ArrowLeft lands before
        // it, and Delete takes it whole; saved and reloaded, "Hello" and
        // "there" with no label between them (Rule 19).
        const tagBox = await rt.body(abs).locator('.pkpTag').boundingBox();
        await page.mouse.click(tagBox.x + tagBox.width + 1, tagBox.y + tagBox.height / 2);
        await expect(rt.frame(abs)).toBeFocused();
        await expect.poll(() => rt.caretSide(abs)).toBe('after');
        await page.keyboard.press('ArrowLeft');
        await expect.poll(() => rt.caretSide(abs)).toBe('before');
        await page.keyboard.press('Delete');
        await expect(rt.body(abs).locator('.pkpTag')).toHaveCount(0);
        await expect.poll(() => rt.text(abs)).toMatch(/Hello there$/);
        await saveTitleAbstract(page, ids);
        await page.reload();
        await expect(page.getByRole('heading', {name: HEADING})).toBeVisible({timeout: T});
        await rt.ready([ids.title, ids.subtitle, abs]);
        await expect.poll(() => rt.text(abs)).toBe('Rich text abstract. Hello there');
        await expect(rt.body(abs).locator('.pkpTag')).toHaveCount(0);
        expect(await rt.content(abs)).not.toContain('{$contextName}');

        // Control: no "Remove link" on the Abstract's bar, "Insert/edit link"
        // there (Fields; Rule 16).
        await expect(b('Insert/edit link')).toHaveCount(1);
        await expect(b('Remove link')).toHaveCount(0);
    });

    test('S4: lists in the "Abstract"', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const seeded = await seed(opsApi, tag);
        const page = await managerPage(asUser, seeded.manager);
        const ids = await openTitleAbstract(page, tag, seeded);
        const rt = new Boxes(page);
        const abs = ids.abstract;
        const body = rt.body(abs);
        const b = (name) => rt.button(abs, name);
        const clickEndOf = async (locator) => {
            await locator.click();
            await expect(rt.frame(abs)).toBeFocused();
            await page.keyboard.press('End');
        };

        // Selected paragraphs numbered, and back (Rule 18).
        await rt.clickEnd(abs);
        await page.keyboard.press('Enter');
        await page.keyboard.type('p2');
        await page.keyboard.press('ControlOrMeta+a');
        await b('Numbered list').click();
        await expect(body.locator('ol > li')).toHaveText([ABSTRACT, 'p2']);
        await page.keyboard.press('ControlOrMeta+a');
        await b('Numbered list').click();
        await expect(body.locator('ol')).toHaveCount(0);
        await expect(body.locator(':scope > p')).toHaveText([ABSTRACT, 'p2']);

        // A list typed; Enter twice ends it (Rule 18).
        await clickEndOf(body.locator(':scope > p', {hasText: 'p2'}));
        await page.keyboard.press('Enter');
        await b('Bullet list').click();
        await expect(rt.frame(abs)).toBeFocused();
        for (const [i, word] of ['one', 'two', 'three'].entries()) {
            if (i) await page.keyboard.press('Enter');
            await page.keyboard.type(word);
        }
        await page.keyboard.press('Enter');
        await page.keyboard.press('Enter');
        await page.keyboard.type('after');
        await expect(body.locator(':scope > ul > li')).toHaveText(['one', 'two', 'three']);
        await expect(body.locator(':scope > p').last()).toHaveText('after');
        await expect(body.locator(':scope > *').last()).toHaveText('after');

        // An item moved in with Tab, the focus staying in the box (Rule 18).
        await clickEndOf(body.locator('li', {hasText: 'three'}));
        await page.keyboard.press('Tab');
        await expect(rt.frame(abs)).toBeFocused();
        await expect(body.locator(':scope > ul > li', {hasText: 'two'}).locator('ul > li')).toHaveText('three');
        await page.keyboard.type('!');
        await expect(body.locator('ul ul > li')).toHaveText('three!');

        // One item back to a paragraph; "two" still an item (Rule 18).
        await body.locator('li', {hasText: /^one$/}).click();
        await b('Bullet list').click();
        await expect(body.locator(':scope > p', {hasText: /^one$/})).toHaveCount(1);
        await expect(body.locator('li', {hasText: /^one$/})).toHaveCount(0);
        await expect(body.locator(':scope > ul > li').first()).toContainText('two');

        // Control: Tab in a paragraph leaves the box for "Save" (Rules 1, 18).
        await body.locator(':scope > p', {hasText: 'after'}).click();
        await expect(rt.frame(abs)).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', {name: 'Save', exact: true})).toBeFocused();
        await expect(body.locator(':scope > p', {hasText: 'after'})).toHaveText('after');
    });

    test('S5: an older window\'s box: the bar by mouse, links, characters and a tag', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager} = await seed(opsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            submission: false,
        });
        const page = await managerPage(asUser, manager);
        const rt = new Boxes(page);
        const nav = new NavigationTab(page, tag);
        await nav.goto();
        await nav.addItem();
        let win = new CustomPageWindow(page);
        await win.titleInput('en').fill('Editor page');
        await win.chooseType('Custom Page');
        await win.pathInput.fill('editor-page');
        const en = win.content('en');
        const fr = win.content('fr_CA');
        let id = await en.ready();
        const frId = await fr.ready();
        const b = (name) => rt.button(id, name);
        const link = (word) => rt.body(id).locator('a').filter({hasText: new RegExp(`^${esc(word)}$`)});

        // The bar, left to right, with no menu bar, status line or notice
        // (Fields; Rule 24).
        expect(await rt.barNames(id)).toEqual([
            'Copy',
            'Paste',
            expect.stringMatching(/Paragraph/),
            'Bold',
            'Italic',
            'Underline',
            'Blockquote',
            'Bullet list',
            'Numbered list',
            'Superscript',
            'Subscript',
            'Insert/edit link',
            'Remove link',
            'Source code',
            'Fullscreen',
            'Insert/edit image',
            'Insert Tag',
        ]);
        await expect(rt.button(id, 'Block Paragraph')).toHaveText('Paragraph');
        await expect(rt.box(id).locator('.tox-menubar')).toHaveCount(0);
        await expect(rt.box(id).locator('.tox-statusbar').filter({visible: true})).toHaveCount(0);
        await expect(rt.frame(id)).toBeVisible();
        await expect(page.locator('.tox-notification, .tox-promotion').filter({visible: true})).toHaveCount(0);

        // The empty box: its language's name in grey, the cursor in it or
        // not; it goes with the first character and comes back (Rule 27).
        const placeholder = (boxId) =>
            rt.body(boxId).evaluate((body) => {
                const view = body.ownerDocument.defaultView;
                const before = view.getComputedStyle(body, '::before');
                return {
                    attr: body.getAttribute('data-mce-placeholder'),
                    shown: before.content,
                    grey: before.color !== view.getComputedStyle(body).color,
                };
            });
        const named = (name) => ({attr: name, shown: `"${name}"`, grey: true});
        await expect.poll(() => placeholder(id)).toEqual(named('English'));
        await rt.body(id).click();
        await expect(rt.frame(id)).toBeFocused();
        await expect(rt.frame(frId)).toBeVisible();
        await expect.poll(() => placeholder(id)).toEqual(named('English'));
        await expect.poll(() => placeholder(frId)).toEqual(named('French'));
        await page.keyboard.type('A');
        await expect.poll(() => placeholder(id)).toMatchObject({shown: 'none'});
        await page.keyboard.press('Backspace');
        await expect.poll(() => placeholder(id)).toEqual(named('English'));

        // By mouse: a click on "Bold" leaves the focus in the text (Rule 4).
        await page.keyboard.type('Legacy plain');
        await b('Bold').click();
        await expect(rt.frame(id)).toBeFocused();
        await page.keyboard.type(' clicked');
        await expect(rt.body(id).locator('strong')).toHaveText(/^\s*clicked$/);

        // Alt+F10, then a click (Rules 4, 6).
        await page.keyboard.press('Alt+F10');
        await expect(b('Copy')).toBeFocused();
        await b('Italic').click();
        await expect(rt.frame(id)).toBeFocused();
        await page.keyboard.type(' again');
        await expect.poll(() => rt.text(id)).toBe('Legacy plain clicked again');

        // Escape: the focus back in the text, the window open (Rule 5).
        await page.keyboard.press('Alt+F10');
        await expect(b('Copy')).toBeFocused();
        // lint-ok: escape Rule 5 claims the key; Escape on the older bar, the item window staying open is the assertion
        await page.keyboard.press('Escape');
        await expect(rt.frame(id)).toBeFocused();
        await expect(win.form).toBeVisible();
        await expect.poll(() => rt.text(id)).toBe('Legacy plain clicked again');
        await page.keyboard.type(' more');
        await expect.poll(() => rt.text(id)).toBe('Legacy plain clicked again more');

        // Links, and "Remove link" taking one alone (Rule 16).
        for (const [word, url] of [['Legacy', '/about'], ['plain', 'https://example.org/about'], ['more', 'https://example.org/more']]) {
            await rt.dblclickWord(id, word);
            await b('Insert/edit link').click();
            await expect(rt.dialog().locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
            await expect(rt.dialogField('Text to display')).toHaveValue(word);
            await rt.dialogField('URL').fill(url);
            await rt.dialogButton('Save').click();
            await expect(rt.dialog()).toHaveCount(0);
            await expect(link(word)).toHaveAttribute('href', url);
        }
        await rt.clickWord(id, 'more');
        await b('Remove link').click();
        await expect(link('more')).toHaveCount(0);
        await expect(link('Legacy')).toHaveAttribute('href', '/about');
        await expect(link('plain')).toHaveAttribute('href', 'https://example.org/about');

        // Characters kept as typed, as "Source code" shows (Rule 26).
        const sourceShows = async () => {
            await b('Source code').click();
            await expect(rt.dialog()).toHaveCount(1);
            const code = await rt.dialog().locator('textarea').inputValue();
            await rt.dialogButton('Cancel').click();
            await expect(rt.dialog()).toHaveCount(0);
            return code;
        };
        await rt.clickEnd(id);
        await page.keyboard.type(' café – naïve');
        await expect.poll(() => rt.text(id)).toBe('Legacy plain clicked again more café – naïve');
        let code = await sourceShows();
        expect(code).toContain('café – naïve');
        expect(code).not.toMatch(/&[a-z]+;|&#\d+;/);

        // "Insert Tag" by mouse: the menu of tags with their values, the
        // chosen one a grey label in capitals, Backspace takes it whole, and
        // it goes in again (Rules 19, 20, 20a).
        await rt.clickEnd(id);
        await b('Insert Tag').click();
        expect(await rt.menuTexts()).toContain(CONTACT_TAG);
        await rt.menuItems().filter({hasText: new RegExp(`^\\s*${esc(CONTACT_TAG)}\\s*$`)}).click();
        await expect(rt.menuItems()).toHaveCount(0);
        await expect(rt.body(id).locator('.pkpTag')).toHaveCount(1);
        let [label] = await rt.labels(id);
        expect(label.shown).toBe('PRINCIPAL CONTACT NAME ("SITE ADMIN")');
        expect(label.editable).toBe('false');
        expect(label.color).not.toBe(label.bodyColor);
        await page.keyboard.press('Backspace');
        await expect(rt.body(id).locator('.pkpTag')).toHaveCount(0);
        await expect.poll(() => rt.text(id)).toBe('Legacy plain clicked again more café – naïve');
        await b('Insert Tag').click();
        expect(await rt.menuTexts()).toContain(CONTACT_TAG);
        await rt.menuItems().filter({hasText: new RegExp(`^\\s*${esc(CONTACT_TAG)}\\s*$`)}).click();
        await expect(rt.body(id).locator('.pkpTag')).toHaveCount(1);

        // Saved and opened again: the tag a label again, the addresses as
        // typed, the characters as typed (Rules 17, 20a, 26).
        await win.blur();
        const saved = await win.save();
        expect(saved.status).toBe(200);
        await expect(win.form).toBeHidden({timeout: T});
        await nav.editItem('Editor page');
        win = new CustomPageWindow(page);
        id = await win.content('en').ready();
        await expect(rt.body(id).locator('.pkpTag')).toHaveCount(1);
        [label] = await rt.labels(id);
        expect(label.shown).toBe('PRINCIPAL CONTACT NAME ("SITE ADMIN")');
        for (const [word, url] of [['Legacy', '/about'], ['plain', 'https://example.org/about']]) {
            await rt.clickWord(id, word);
            await b('Insert/edit link').click();
            await expect(rt.dialog()).toHaveCount(1);
            await expect(rt.dialogField('URL')).toHaveValue(url);
            await rt.dialogButton('Cancel').click();
            await expect(rt.dialog()).toHaveCount(0);
        }
        code = await sourceShows();
        expect(code).toContain('café – naïve');
        expect(code).toContain('{$contactName}');

        // Control: "more" is plain words, "Remove link" took its link alone
        // (Rule 16).
        await expect(link('more')).toHaveCount(0);
        await expect(rt.body(id).locator('a')).toHaveCount(2);
    });

    test('S6: the editor in French', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const seeded = await seed(opsApi, tag, {context: {supportedLocales: ['en', 'fr_CA']}});
        const page = await managerPage(asUser, seeded.manager);
        const rt = new Boxes(page);
        const menu = new LanguageMenu(page);
        let ids = await openTitleAbstract(page, tag, seeded, {locale: 'en'});
        await expect(rt.button(ids.abstract, 'Bold')).toBeVisible();

        // The bars in French (Rule 21): "Change Language" in the initials
        // menu of the dashboard (the workflow panel covers the page's header).
        await page.goto(`/index.php/${tag}/en/dashboard/editorial`);
        await menu.choose('français', 'fr_CA');
        ids = await openTitleAbstract(page, tag, seeded, {locale: 'fr_CA', heading: null});
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA');
        for (const name of ['Gras', 'Italique', 'Insérer/modifier lien']) {
            await expect(rt.button(ids.abstract, name)).toBeVisible();
        }
        await expect(rt.button(ids.title, 'Mise en forme')).toBeVisible();
        for (const name of ['Bold', 'Italic', 'Insert/edit link']) {
            await expect(rt.button(ids.abstract, name)).toHaveCount(0);
        }
        await expect(rt.button(ids.title, 'Formatting')).toHaveCount(0);

        // The link window in French, closed with its cancel button (Rule 21).
        await rt.dblclickWord(ids.abstract, 'abstract');
        await rt.button(ids.abstract, 'Insérer/modifier lien').click();
        await expect(rt.dialog()).toHaveCount(1);
        await expect(rt.dialog().locator('.tox-dialog__title')).toHaveText('Insérer/modifier lien');
        await expect(rt.dialog().locator('label.tox-label')).toHaveText(['URL', 'Texte à afficher', 'Titre', 'Ouvrir le lien dans...']);
        await expect(rt.dialog().locator('.tox-dialog__footer').getByRole('button')).toHaveText(['Annuler', 'Enregistrer']);
        await rt.dialogButton('Annuler').click();
        await expect(rt.dialog()).toHaveCount(0);

        // Control: English again, the same buttons in English (Rule 21;
        // Settings bullet 1).
        await page.goto(`/index.php/${tag}/fr_CA/dashboard/editorial`);
        await menu.choose('English', 'en');
        ids = await openTitleAbstract(page, tag, seeded, {locale: 'en'});
        for (const name of ['Bold', 'Italic', 'Insert/edit link']) {
            await expect(rt.button(ids.abstract, name)).toBeVisible();
        }
        await expect(rt.button(ids.title, 'Formatting')).toBeVisible();
        await expect(rt.button(ids.abstract, 'Gras')).toHaveCount(0);
    });
});
