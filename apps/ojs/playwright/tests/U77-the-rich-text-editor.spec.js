// @ts-check
/**
 * @file playwright/tests/U77-the-rich-text-editor.spec.js
 *
 * The rich-text editor — OJS suite, one test per canonical scenario the
 * spec runs on a journal: scenarios 1–6 (common), 8 {OJS OMP} and 9
 * {OJS} here; scenario 7 (common), which installs Arabic on the site, in
 * `serial/U77-the-rich-text-editor.spec.js`.
 * Spec: docs/specs/U77-the-rich-text-editor.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A1 ❓: a press's and a preprint server's older bars; this journal's
 *   older bar is driven by the keys in S9.
 * - A2 ❓: S2 clicks "Formatting" open only from its own box's text or
 *   with the keys, never from "Prefix", and never two popups at once.
 * - A3 ❓: no link address holds a placeholder.
 * - A4 🐞: "Insert Tag" is read in the English interface only (S5, S9).
 * - A5 ❓, A9 🐞: no writing direction is read here.
 * - A6 ❓: S8 clicks "More" only after the keys have been on the bar.
 * - A7 🐞: S2 formats selected words only, never a format switched on
 *   with nothing selected.
 * - A8 🐞: no decision letter is written in.
 * - A10 🐞: S8 never reads where the focus goes when the window narrows;
 *   it clicks back into the "Abstract"'s text after each narrowing.
 *
 * Seeding (footnote s1): every scenario runs on its own scratch journal
 * from `POST scenarios/context` with a throwaway Journal Manager (and a
 * throwaway Author who submits); S1–S4, S6 and S8 add a scratch
 * submission (`createSubmission`: title "Rich text title", subtitle "Rich
 * text subtitle", abstract "Rich text abstract."), whose "Title &
 * Abstract" is opened by its dashboard address after `about:blank`, so
 * each opening is afresh. S5 seeds English and French under "UI" and
 * "Forms", S6 French under "UI". Every actor is opened through `asUser`
 * at a 1280 × 900 window (S8 narrows it to 560 × 900). Pages' script
 * errors and server answers of 500 and over are collected and asserted
 * absent at each test's end (the Frame). Everything runs in the parallel
 * `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {NavigationTab} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {CustomPageWindow} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {LanguageMenu} = require('../../../../shared/playwright/pages/LanguagesPages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');

const T = 30_000;
const KEY = 5_000;

const TITLE = 'Rich text title';
const SUBTITLE = 'Rich text subtitle';
const ABSTRACT = 'Rich text abstract.';

/** The "Abstract"'s seven buttons, left to right (Fields). */
const ABSTRACT_BAR = ['Bold', 'Italic', 'Superscript', 'Subscript', 'Insert/edit link', 'Bullet list', 'Numbered list'];
/** A one-line box's popup (Rule 11). */
const POPUP = ['Bold', 'Italic', 'Underline', 'Superscript', 'Subscript'];
/** The "Custom Page" item's full older bar (Fields); the "Paragraph" choice is read by its shown word. */
const FULL_BAR = [
    'Copy',
    'Paste',
    'Paragraph',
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
];
/** A scratch journal's contact tags with their values (U09's list). */
const TAGS = [
    'Principal Contact Name ("Site Admin")',
    'Principal Contact Email ("admin@mail.test")',
    'Support Contact Name ("")',
    'Support Contact Phone ("")',
    'Support Contact Email ("")',
];
const CONTACT_TAG = 'Principal Contact Name ("Site Admin")';
const MORE = 'Reveal or hide additional toolbar items';
const GREY = 'rgb(119, 119, 119)';

/** The "Title & Abstract" editors of the English fields. */
const ED = {
    title: 'titleAbstract-title-control-en',
    subtitle: 'titleAbstract-subtitle-control-en',
    abstract: 'titleAbstract-abstract-control-en',
};

// ---------------------------------------------------------------------------
// Seeding
// ---------------------------------------------------------------------------

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u77${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch journal with a throwaway Journal Manager and a throwaway Author (footnote s1). */
async function seedJournal(ojsApi, tag, context) {
    await ojsApi.createContext({
        tag,
        ...(context ? {context} : {}),
        users: [
            {username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']},
            {username: `${tag}au`, givenName: 'Ada', familyName: 'Author', email: `${tag}au@mail.test`, roles: ['author']},
        ],
    });
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** The scenarios' submission: "Rich text title", "Rich text subtitle", "Rich text abstract." */
async function seedSubmission(ojsApi, tag) {
    const sub = await ojsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: TITLE, subtitle: SUBTITLE, abstract: ABSTRACT});
    return {submissionId: sub.submissionId, publicationId: sub.publicationId};
}

/**
 * The Journal Manager's page, 1280 × 900 (footnote s1), with the page's
 * script errors and the server's failed answers collected into `faults`.
 */
async function managerPage(asUser, username, faults, {clipboard = false} = {}) {
    const context = await asUser(username);
    if (clipboard) {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    }
    const page = await context.newPage();
    await page.setViewportSize({width: 1280, height: 900});
    page.on('pageerror', (error) => faults.push(`page script error: ${error.message}`));
    page.on('response', (r) => {
        // Settings › Website's plugin gallery answers 500 offline: U62 A1 (pkp-e2e#510), not this feature's.
        if (r.status() >= 500 && !/\/plugin-gallery-grid\//.test(r.url())) faults.push(`${r.status()} ${r.request().method()} ${r.url()}`);
    });
    return page;
}

/** No page script failed and no request failed on the server during the test (the Frame). */
function expectNoFaults(faults) {
    expect(faults, 'no page script error and no server answer of 500 or over').toEqual([]);
}

// ---------------------------------------------------------------------------
// The editors, read from the page
// ---------------------------------------------------------------------------

/**
 * Where the keyboard focus is, in words: `text:<box>` (an editor's text),
 * `bar:<box>:<button>` (a button of a box's bar), `pop:<button>` (a popup
 * of the editor's), `dialog:<name>`, or `<tag>:<name>` for anything else
 * ("input:prefix-en", "button:Save"). A box is "prefix", "title",
 * "subtitle", "abstract", or an older box's textarea name ("content[en]").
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

/** Wait until the focus is where `want` (a string, or a pattern) says. */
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

/** An editor's HTML, its line breaks dropped. */
function html(page, id) {
    return page.evaluate((i) => window.tinymce.get(i).getContent().replace(/\n/g, ''), id);
}

/** An editor's text, non-breaking spaces read as spaces. */
function text(page, id) {
    return page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}).replace(/ /g, ' '), id);
}

/**
 * The elements around the innermost element whose text holds `needle`
 * (non-breaking spaces read as spaces), innermost first, up to the editor's
 * body: ['strong', 'p'] for a bold word of a paragraph, [] for text the body
 * holds directly; null when the text is not there.
 */
function pathOf(page, id, needle) {
    return page.evaluate(
        ([i, n]) => {
            const ed = window.tinymce.get(i);
            const body = ed.getBody();
            const holds = (el) => (el.textContent || '').replace(/\u00a0/g, ' ').includes(n);
            if (!holds(body)) return null;
            let at = body;
            for (let deeper = true; deeper; ) {
                deeper = false;
                for (const child of at.children) {
                    if (holds(child)) {
                        at = child;
                        deeper = true;
                        break;
                    }
                }
            }
            const tags = [];
            for (let p = at; p && p !== body; p = p.parentNode) tags.push(p.nodeName.toLowerCase());
            return tags;
        },
        [id, needle]
    );
}

/**
 * A whole word of an editor's text on the screen: the page coordinates of
 * its centre and its edges (the `nth` match, words bounded by non-letters).
 */
async function wordAt(page, id, word, nth = 0) {
    const frame = page.locator(`[id="${id}_ifr"]`);
    await frame.scrollIntoViewIfNeeded();
    const box = await frame.boundingBox();
    const r = await page.evaluate(
        ([i, w, n]) => {
            const ed = window.tinymce.get(i);
            const doc = ed.getDoc();
            const walker = doc.createTreeWalker(ed.getBody(), NodeFilter.SHOW_TEXT);
            let k = 0;
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                for (let at = node.data.indexOf(w); at !== -1; at = node.data.indexOf(w, at + 1)) {
                    const before = node.data[at - 1];
                    const after = node.data[at + w.length];
                    if ((before && /[\p{L}\p{N}]/u.test(before)) || (after && /[\p{L}\p{N}]/u.test(after))) continue;
                    if (k++ === n) {
                        const range = doc.createRange();
                        range.setStart(node, at);
                        range.setEnd(node, at + w.length);
                        const b = range.getBoundingClientRect();
                        return {x: b.left, y: b.top, w: b.width, h: b.height};
                    }
                }
            }
            return null;
        },
        [id, word, nth]
    );
    expect(r, `the word "${word}" is in the text`).not.toBeNull();
    if (!box || !r) throw new Error(`no "${word}" on the screen`);
    return {x: box.x + r.x + r.w / 2, y: box.y + r.y + r.h / 2, left: box.x + r.x, right: box.x + r.x + r.w};
}

/** Double-click a word of an editor's text (selects it). */
async function doubleClickWord(page, id, word) {
    const at = await wordAt(page, id, word);
    await page.mouse.dblclick(at.x, at.y);
}

/** Click into a word of an editor's text. */
async function clickWord(page, id, word) {
    const at = await wordAt(page, id, word);
    await page.mouse.click(at.x, at.y);
}

/**
 * The placeholders and tags shown as labels in an editor (`.pkpTag`,
 * `.mceNonEditable`): their text, the text as shown (`innerText`, which
 * follows `text-transform`), their look, and the text on either side.
 */
function labels(page, id) {
    return page.evaluate((i) => {
        const ed = window.tinymce.get(i);
        const els = [...new Set(ed.getBody().querySelectorAll('.pkpTag, .mceNonEditable, [data-symbolic]'))];
        return els
            .filter((e) => !els.some((o) => o !== e && o.contains(e)))
            .map((e) => {
                const style = ed.getWin().getComputedStyle(e);
                const prev = e.previousSibling ? e.previousSibling.textContent : '';
                const next = e.nextSibling ? e.nextSibling.textContent : '';
                const rest = [];
                for (let n = e; n && n !== ed.getBody(); n = n.parentNode) {
                    for (let s = n.nextSibling; s; s = s.nextSibling) rest.push(s.textContent || '');
                }
                return {
                    text: e.textContent,
                    shown: e.innerText,
                    editable: e.getAttribute('contenteditable'),
                    transform: style.textTransform,
                    color: style.color,
                    before: prev.replace(/ /g, ' '),
                    after: next.replace(/ /g, ' '),
                    last: !rest.join('').replace(/[\s ﻿]/g, ''),
                };
            });
    }, id);
}

/** An editor's links: their words and addresses, in order. */
function links(page, id) {
    return page.evaluate((i) => [...window.tinymce.get(i).getBody().querySelectorAll('a')].map((a) => ({text: a.textContent, href: a.getAttribute('href')})), id);
}

/** An editor's bar (the `.tox-tinymce` holding its text frame). */
function barOf(page, id) {
    return page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)});
}

/** A bar's buttons as shown, left to right in the page's order: their names (a choice by its shown word). */
function barNames(bar) {
    return bar
        .locator('.tox-toolbar__primary')
        .locator('.tox-tbtn, .tox-split-button')
        .evaluateAll((els) => els.map((b) => (b.innerText || '').trim() || b.getAttribute('aria-label')));
}

/** The open popup of a bar (a one-line box's "Formatting", a narrow bar's "More"). */
function popup(page) {
    return page.locator('.tox-toolbar__overflow:visible');
}

/** A popup's buttons by group, by name. */
function popupGroups(page) {
    return popup(page)
        .locator('.tox-toolbar__group')
        .evaluateAll((gs) => gs.map((g) => [...g.querySelectorAll('.tox-tbtn, .tox-split-button')].map((b) => b.getAttribute('aria-label'))));
}

/** The tooltip on screen. */
function tooltip(page) {
    return page.locator('.tox-tooltip:visible');
}

/** The editor's open link window ("Insert/Edit Link"). */
function linkWindow(page) {
    return page.locator('.tox-dialog:visible').last();
}

/** A box of the link window by its label. */
function linkField(page, label) {
    return linkWindow(page)
        .locator('.tox-form__group')
        .filter({has: page.locator('label', {hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)})})
        .locator('input, textarea, button')
        .first();
}

/** The open TinyMCE menu ("Insert Tag") and its entries. */
function menu(page) {
    return page.locator('.tox-menu:visible').first();
}
function menuItems(page) {
    return menu(page).locator('.tox-collection__item');
}

/** The open "Insert Tag" menu's entries' words, once every entry has its words (screen notes ccU77K2). */
async function tagMenuWords(page) {
    let words = [];
    await expect
        .poll(
            async () => {
                words = (await menuItems(page).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
                return words.length > 0 && words.every(Boolean);
            },
            {timeout: T, message: 'the "Insert Tag" menu holds its entries'}
        )
        .toBe(true);
    return words;
}

/**
 * The grey language name an older box shows while empty (note m): the
 * component's placeholder, the body's `data-mce-placeholder` drawn by its
 * `::before`.
 */
function placeholder(page, id) {
    return page.evaluate((i) => {
        const body = window.tinymce.get(i).getBody();
        const before = body.ownerDocument.defaultView.getComputedStyle(body, '::before').content;
        const attr = body.getAttribute('data-mce-placeholder');
        return attr && before && before !== 'none' && before !== 'normal' ? attr : null;
    }, id);
}

/** What leaves the editor out (Rule 24): its menu bar, status line and notices, with its bar as the control. */
async function expectNothingAround(page, bar, where) {
    await expect(bar.locator('.tox-toolbar__primary'), `${where}: the bar is there`).toHaveCount(1);
    await expect(bar.locator('.tox-edit-area'), `${where}: the text is there`).toHaveCount(1);
    await expect(bar.locator('.tox-menubar'), `${where}: no menu bar`).toHaveCount(0);
    await expect(bar.locator('.tox-statusbar'), `${where}: no status line`).toHaveCount(0);
    await expect(bar.locator('.tox-promotion'), `${where}: no promotion`).toHaveCount(0);
    await expect(bar.locator('.tox-notification, .tox-notifications-container'), `${where}: no notice over the box`).toHaveCount(0);
}

// ---------------------------------------------------------------------------
// "Title & Abstract"
// ---------------------------------------------------------------------------

/** A submission's "Title & Abstract", opened by its dashboard address (footnote s1). */
class TitleAbstract {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{submissionId: number, publicationId: number}} sub
     */
    constructor(page, contextPath, sub) {
        this.page = page;
        this.contextPath = contextPath;
        this.sub = sub;
        this.prefix = page.locator('input[name="prefix-en"]');
        this.heading = page.getByRole('heading', {name: 'Publication: Title & Abstract'});
        this.saveButton = page.getByRole('button', {name: 'Save', exact: true});
    }

    url(locale = '') {
        return `/index.php/${this.contextPath}${locale ? `/${locale}` : ''}/dashboard/editorial?workflowSubmissionId=${this.sub.submissionId}&workflowMenuKey=publication_${this.sub.publicationId}_titleAbstract`;
    }

    /** Open the page afresh (`about:blank` first) and wait until every bar is a toolbar (note d). */
    async open(locale = '') {
        await this.page.goto('about:blank');
        await this.page.goto(this.url(locale));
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

    button(box, name) {
        return this.bar(box).getByRole('button', {name, exact: true});
    }

    body(box) {
        return this.page.frameLocator(`[id="${ED[box]}_ifr"]`).locator('body');
    }

    /** Click into a box's text and put the cursor at its end. */
    async clickEnd(box) {
        await this.body(box).click();
        await expectFocus(this.page, `text:${box}`, `the ${box}'s text has the focus`);
        await this.page.keyboard.press('Control+End');
    }

    html(box) {
        return html(this.page, ED[box]);
    }

    text(box) {
        return text(this.page, ED[box]);
    }

    pathOf(box, needle) {
        return pathOf(this.page, ED[box], needle);
    }

    /** "Save", answered and "Saved" shown (U40's `PublicationScreen.save()`). */
    async save() {
        return new PublicationScreen(this.page, this.contextPath).save();
    }
}

/** Open the Journal Manager's editorial dashboard in an interface language and choose another. */
async function changeLanguage(page, contextPath, from, label, to) {
    await page.goto(`/index.php/${contextPath}/${from}/dashboard/editorial`);
    await new LanguageMenu(page).choose(label, to);
}

// ---------------------------------------------------------------------------
// The scenarios
// ---------------------------------------------------------------------------

test.describe('the rich-text editor', () => {
    test("S1: a newer form's bar, by keyboard and by mouse", {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const sub = await seedSubmission(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const ta = new TitleAbstract(page, tag, sub);
        await ta.open();
        await expect(ta.heading).toBeVisible();

        // The tooltips (Fields).
        await ta.button('abstract', 'Bold').hover();
        await expect(tooltip(page)).toHaveText(['Bold (Ctrl+B)']);
        await ta.button('abstract', 'Insert/edit link').hover();
        await expect(tooltip(page)).toHaveText(['Insert/edit link (Ctrl+K)']);
        await ta.button('title', 'Formatting').hover();
        await expect(tooltip(page)).toHaveText(['Formatting']);
        await ta.heading.hover();

        // The Tab walk, and back (Rules 1, 2): on the page opened afresh the
        // "Abstract"'s stop is "Bold".
        await ta.prefix.click();
        await expectFocus(page, 'input:prefix-en', 'Prefix has the focus');
        const stops = ['text:title', 'bar:title:Formatting', 'text:subtitle', 'bar:subtitle:Formatting', 'bar:abstract:Bold', 'text:abstract', 'button:Save'];
        await walk(page, 'Tab', stops, 'the Tab walk');
        await walk(page, 'Shift+Tab', [...stops.slice(0, -1)].reverse().concat('input:prefix-en'), 'the Shift+Tab walk');

        // The arrows, Home and End (Rule 3).
        await walk(page, 'Tab', stops.slice(0, 5), 'to the "Abstract"\'s bar');
        await walk(page, 'ArrowRight', [...ABSTRACT_BAR.slice(1), 'Bold'].map((b) => `bar:abstract:${b}`), 'the arrows');
        await walk(page, 'ArrowLeft', ['bar:abstract:Numbered list'], 'ArrowLeft, wrapping');
        await walk(page, 'Home', ['bar:abstract:Bold'], 'Home');
        await walk(page, 'End', ['bar:abstract:Numbered list'], 'End');

        // The remembered stop (Rule 2).
        await walk(page, 'ArrowLeft', ['bar:abstract:Bullet list'], 'ArrowLeft');
        await walk(page, 'Tab', ['text:abstract'], 'Tab out of the bar');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bullet list'], 'Shift+Tab back');
        await walk(page, 'Tab', ['text:abstract', 'button:Save'], 'Tab to "Save"');
        await walk(page, 'Shift+Tab', ['text:abstract', 'bar:abstract:Bullet list'], 'Shift+Tab back from "Save"');

        // By mouse (Rules 2, 4): a click puts the focus in the text, and
        // leaves the remembered stop where the keys left it.
        await ta.clickEnd('abstract');
        await ta.button('abstract', 'Bold').click();
        await expectFocus(page, 'text:abstract', 'after a click on "Bold"');
        await page.keyboard.type(' clicked');
        await expect.poll(() => ta.pathOf('abstract', 'clicked'), {message: '" clicked" is bold'}).toContain('strong');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bullet list'], 'Shift+Tab after the click');
        await ta.button('abstract', 'Italic').click();
        await expectFocus(page, 'text:abstract', 'after a click on "Italic" while "Bullet list" had the focus');
        await page.keyboard.type(' again');
        await expect.poll(() => ta.text('abstract')).toBe('Rich text abstract. clicked again');

        // Using a button by keyboard (Rule 4).
        await page.keyboard.press('Control+Home');
        await page.keyboard.press('Shift+Control+ArrowRight');
        await page.keyboard.press('Shift+Control+ArrowRight');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bullet list'], 'Shift+Tab to the bar');
        await walk(page, 'Home', ['bar:abstract:Bold'], 'Home');
        await walk(page, 'Enter', ['bar:abstract:Bold'], 'Enter on "Bold" keeps the focus');
        await expect.poll(() => ta.pathOf('abstract', 'Rich text'), {message: '"Rich text" is bold'}).toContain('strong');
        await walk(page, 'ArrowRight', ['bar:abstract:Italic'], 'ArrowRight');
        await walk(page, ' ', ['bar:abstract:Italic'], 'Space on "Italic" keeps the focus');
        await expect.poll(() => ta.pathOf('abstract', 'Rich text'), {message: '"Rich text" is bold and italic'}).toEqual(expect.arrayContaining(['strong', 'em']));
        expect(await ta.pathOf('abstract', 'abstract.'), 'the words after "Rich text" are not formatted by the keys').not.toContain('em');

        // Escape (Rule 5): the focus back in the text, the workflow panel open
        // with the typing in it.
        await walk(page, 'Escape', ['text:abstract'], 'Escape on "Italic"');
        await expect(ta.heading).toBeVisible();
        await expect(page.locator(`[id="${ED.abstract}_ifr"]`)).toBeVisible();
        expect(await ta.text('abstract')).toBe('Rich text abstract. clicked again');

        // What a screen reader hears (Rule 7).
        const toolbar = ta.bar('abstract').getByRole('toolbar');
        await expect(toolbar).toHaveCount(1);
        await expect(toolbar.getByRole('group')).toHaveCount(3);
        await expect(toolbar.getByRole('group').first().getByRole('button').first()).toHaveAccessibleName('Bold');
        await expect(toolbar.getByRole('button')).toHaveCount(7);
        // The box's name (Rule 7; note q): the Title's text and bar
        // named after its label.
        await expect(ta.body('title')).toHaveAttribute('aria-label', 'Title Required');
        await expect(ta.bar('title').getByRole('toolbar')).toHaveAccessibleName('Title Required');

        // The label (Rule 7): a click on "Abstract" puts the focus in its text.
        await ta.prefix.click();
        await page.locator(`label[for="${ED.abstract}"]`).click();
        await expectFocus(page, 'text:abstract', 'a click on the label "Abstract"');

        // What the editor leaves out (Rule 24).
        for (const box of ['title', 'subtitle', 'abstract']) {
            await expectNothingAround(page, ta.bar(box), box);
        }
        await expect(page.locator('.tox-notification:visible, .tox-promotion:visible')).toHaveCount(0);

        // An error read out (Rule 7; note q): the Title emptied and saved,
        // "This field is required." becomes its editor's description.
        await expect(ta.bar('title')).toHaveAccessibleDescription('');
        await ta.body('title').click();
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Delete');
        await ta.saveButton.click();
        await expect(page.getByText('This field is required.', {exact: true})).toBeVisible();
        await expect(ta.bar('title')).toHaveAccessibleDescription('This field is required.');
        await expect(ta.body('title'), 'the text itself carries no description').not.toHaveAttribute('aria-describedby', /./);

        // The browser's own menu (Rule 25; footnote s1): the right-click is
        // left to the browser, and the text is marked for its spelling check.
        await ta.clickEnd('abstract');
        await page.keyboard.type(' recieve');
        await expect.poll(() => ta.text('abstract')).toBe('Rich text abstract. clicked again recieve');
        await page.evaluate((id) => {
            const win = window.tinymce.get(id).getWin();
            win.__u77menu = [];
            win.addEventListener('contextmenu', (e) => win.__u77menu.push(e.defaultPrevented));
        }, ED.abstract);
        const misspelt = await wordAt(page, ED.abstract, 'recieve');
        await page.mouse.click(misspelt.x, misspelt.y, {button: 'right'});
        await expect
            .poll(() => page.evaluate((id) => window.tinymce.get(id).getWin().__u77menu, ED.abstract), {message: 'the right-click reached the page and was left to the browser'})
            .toEqual([false]);
        await expect(page.locator('.tox-menu:visible, .tox-silver-sink [role="menu"]:visible'), 'no menu of the editor opens').toHaveCount(0);
        expect(await page.evaluate((id) => window.tinymce.get(id).getBody().spellcheck, ED.abstract), 'the text is marked for the browser\'s spelling check').toBe(true);

        // Control (Rules 1, 5): Tab leaves the bar from any button.
        await walk(page, 'Shift+Tab', ['bar:abstract:Italic'], 'Shift+Tab to the remembered "Italic"');
        await walk(page, 'Tab', ['text:abstract'], 'Tab from "Italic"');
        expectNoFaults(faults);
    });

    test('S2: a title\'s "Formatting" popup, one line and five kinds', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const sub = await seedSubmission(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults, {clipboard: true});
        const ta = new TitleAbstract(page, tag, sub);
        await ta.open();

        // "Formatting" at all times, at the box's right end (Rule 10).
        await ta.prefix.click();
        await expectFocus(page, 'input:prefix-en', 'Prefix has the focus');
        for (const box of ['title', 'subtitle']) {
            const button = ta.button(box, 'Formatting');
            await expect(button, `the ${box}'s "Formatting" shows`).toBeVisible();
            const b = await button.boundingBox();
            const c = await ta.bar(box).boundingBox();
            if (!b || !c) throw new Error(`no ${box} box on screen`);
            expect(b.x + b.width, `the ${box}'s "Formatting" ends the box`).toBeGreaterThan(c.x + c.width - 12);
            expect(b.x, `the ${box}'s "Formatting" is at its right`).toBeGreaterThan(c.x + c.width / 2);
        }

        // One line only (Rule 14).
        await ta.clickEnd('title');
        await page.keyboard.type(' one');
        await page.keyboard.press('Enter');
        await page.keyboard.type('two');
        await page.keyboard.press('Shift+Enter');
        await page.keyboard.type('three');
        await expect.poll(() => ta.html('title')).toBe('Rich text title onetwothree');

        // The popup by keyboard (Rules 1, 11).
        await page.keyboard.press('Control+A');
        await walk(page, 'Tab', ['bar:title:Formatting'], 'Tab from the Title\'s text');
        await walk(page, 'Enter', ['pop:Bold'], 'Enter on "Formatting"');
        await expect(popup(page)).toHaveCount(1);
        expect(await popupGroups(page)).toEqual([POPUP]);
        const pop = await popup(page).boundingBox();
        const titleBox = await ta.bar('title').boundingBox();
        if (!pop || !titleBox) throw new Error('no popup or Title on screen');
        expect(pop.y, 'the popup opens above the Title').toBeLessThan(titleBox.y);
        expect(pop.y + pop.height, 'the popup sits just above the Title').toBeLessThanOrEqual(titleBox.y + titleBox.height / 2);
        expect(pop.x + pop.width, 'the popup is at the Title\'s right end').toBeGreaterThan(titleBox.x + titleBox.width - 60);
        expect(pop.x, 'the popup is at the Title\'s right end').toBeGreaterThan(titleBox.x + titleBox.width / 2);
        await walk(page, 'ArrowRight', ['pop:Italic', 'pop:Underline', 'pop:Superscript', 'pop:Subscript', 'pop:Bold'], 'the arrows in the popup');
        await walk(page, 'ArrowLeft', ['pop:Subscript'], 'ArrowLeft, wrapping');
        await walk(page, 'Home', ['pop:Subscript'], 'Home stays');
        await walk(page, 'End', ['pop:Subscript'], 'End stays');
        await walk(page, 'ArrowLeft', ['pop:Superscript', 'pop:Underline'], 'ArrowLeft twice');
        await walk(page, 'Enter', ['pop:Underline'], 'Enter on "Underline"');
        await expect.poll(() => ta.html('title')).toBe('<u>Rich text title onetwothree</u>');
        await expect(popup(page), 'the popup stays open').toHaveCount(1);

        // Leaving the popup (Rules 11, 12).
        await walk(page, 'Escape', ['bar:title:Formatting'], 'Escape in the popup');
        await expect(popup(page)).toHaveCount(0);
        await walk(page, ' ', ['pop:Bold'], 'Space on "Formatting"');
        await expect(popup(page)).toHaveCount(1);
        await walk(page, 'Shift+Tab', ['text:title'], 'Shift+Tab in the popup');
        await expect(popup(page)).toHaveCount(0);
        await walk(page, 'Tab', ['bar:title:Formatting'], 'Tab to "Formatting"');
        await walk(page, 'Enter', ['pop:Bold'], 'Enter on "Formatting"');
        await expect(popup(page)).toHaveCount(1);
        await walk(page, 'Tab', ['text:subtitle'], 'Tab in the popup');
        await expect(popup(page)).toHaveCount(0);

        // The keys (Rule 15): the selected title italic as well as underlined.
        await ta.body('title').click();
        await expectFocus(page, 'text:title', 'the Title\'s text');
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Control+I');
        await expect.poll(() => ta.pathOf('title', 'Rich text title onetwothree')).toEqual(expect.arrayContaining(['u', 'i']));

        // Closing it with the mouse (Rules 11, 13).
        await ta.body('title').click();
        await ta.button('title', 'Formatting').click();
        await expect(popup(page)).toHaveCount(1);
        await expectFocus(page, 'pop:Bold', 'a click on "Formatting" from the Title\'s text');
        await ta.prefix.click();
        await expect(popup(page), 'a click on "Prefix" closes the popup').toHaveCount(0);
        await ta.body('title').click();
        await expectFocus(page, 'text:title', 'the Title\'s text');
        await walk(page, 'Tab', ['bar:title:Formatting'], 'Tab to "Formatting"');
        await walk(page, 'Enter', ['pop:Bold'], 'Enter on "Formatting"');
        await expect(popup(page)).toHaveCount(1);
        await ta.prefix.click();
        await expect(popup(page), 'a click on "Prefix" closes the popup opened with the keys').toHaveCount(0);

        // Pasted text (Rule 15a): the words kept, the bold dropped, the two
        // paragraphs one line joined by a space.
        await ta.body('abstract').click();
        await expectFocus(page, 'text:abstract', 'the Abstract\'s text');
        await page.keyboard.press('Control+A');
        await page.keyboard.type('first line');
        await page.keyboard.press('Enter');
        await page.keyboard.type('second line');
        await page.keyboard.press('Control+A');
        await ta.button('abstract', 'Bold').click();
        await expect.poll(() => ta.html('abstract')).toBe('<p><strong>first line</strong></p><p><strong>second line</strong></p>');
        await page.keyboard.press('Control+C');
        await ta.clickEnd('subtitle');
        await page.keyboard.type(' ');
        await page.keyboard.press('Control+V');
        await expect.poll(() => ta.text('subtitle')).toBe('Rich text subtitle first line second line');
        expect(await ta.html('subtitle'), 'the pasted words are not bold, on one line').not.toMatch(/<(b|strong|p|div|br)\b/);

        // Saved (Rules 14, 15, 15a), and the control (Rule 11): the
        // Subtitle's own words never formatted.
        await ta.save();
        await ta.open();
        expect(await ta.text('title')).toBe('Rich text title onetwothree');
        expect(await ta.pathOf('title', 'Rich text title onetwothree')).toEqual(expect.arrayContaining(['u', 'i']));
        expect(await ta.html('title'), 'the Title on one line').not.toMatch(/<(p|div|br)\b/);
        expect(await ta.html('subtitle')).toBe('Rich text subtitle first line second line');
        expect(await ta.html('subtitle'), '"Rich text subtitle" is neither italic nor underlined').not.toMatch(/<(i|em|u)\b/);
        expectNoFaults(faults);
    });

    test('S3: links and a placeholder in the "Abstract"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const sub = await seedSubmission(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const ta = new TitleAbstract(page, tag, sub);
        await ta.open();
        const abs = ED.abstract;

        // A link by keyboard (Fields; Rule 16).
        await doubleClickWord(page, abs, 'abstract');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bold'], 'Shift+Tab to "Bold"');
        await walk(page, 'ArrowRight', ['Italic', 'Superscript', 'Subscript', 'Insert/edit link'].map((b) => `bar:abstract:${b}`), 'to "Insert/edit link"');
        await page.keyboard.press('Enter');
        const win = linkWindow(page);
        await expect(win.locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
        await expect(win.locator('label.tox-label')).toHaveText(['URL', 'Text to display', 'Title', 'Open link in...']);
        await expect(linkField(page, 'Text to display')).toHaveValue('abstract');
        await expect(linkField(page, 'Open link in...')).toHaveText('Current window');
        await expect(win.locator('.tox-dialog__footer').getByRole('button')).toHaveText(['Cancel', 'Save']);
        await expect(linkField(page, 'URL'), 'the focus in "URL"').toBeFocused();
        await page.keyboard.type('/about');
        await page.keyboard.press('Enter');
        await expect(win).toHaveCount(0);
        await expectFocus(page, 'text:abstract', 'the focus back in the text');
        await expect.poll(() => links(page, abs)).toEqual([{text: 'abstract', href: '/about'}]);

        // A link by mouse (Rule 16); "Open link in..." offers its two windows.
        await doubleClickWord(page, abs, 'Rich');
        await ta.button('abstract', 'Insert/edit link').click();
        await expect(win.locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
        await linkField(page, 'Open link in...').click();
        await expect(page.locator('.tox-collection__item:visible')).toHaveText(['Current window', 'New window']);
        await page.locator('.tox-collection__item:visible').filter({hasText: 'Current window'}).click();
        await expect(linkField(page, 'Open link in...')).toHaveText('Current window');
        await linkField(page, 'URL').fill('https://example.org/full');
        await win.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(win).toHaveCount(0);
        await expect.poll(() => links(page, abs)).toEqual([
            {text: 'Rich', href: 'https://example.org/full'},
            {text: 'abstract', href: '/about'},
        ]);

        // An empty "URL" (Fields): the window closes with no message, no link.
        await doubleClickWord(page, abs, 'text');
        await ta.button('abstract', 'Insert/edit link').click();
        await expect(win.locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
        await expect(linkField(page, 'Text to display')).toHaveValue('text');
        await expect(linkField(page, 'URL')).toHaveValue('');
        await win.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(page.locator('.tox-dialog:visible')).toHaveCount(0);
        await expect(page.locator('.tox-notification:visible, .tox-dialog__body-content:visible')).toHaveCount(0);
        expect(await ta.pathOf('abstract', ' text ')).toEqual(['p']);
        expect(await links(page, abs)).toHaveLength(2);

        // A link opened again (Rule 16).
        await clickWord(page, abs, 'abstract');
        await ta.button('abstract', 'Insert/edit link').click();
        await expect(linkField(page, 'URL')).toHaveValue('/about');
        await expect(linkField(page, 'Text to display')).toHaveValue('abstract');
        await win.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(win).toHaveCount(0);

        // A placeholder typed (Rule 19a): plain text, Backspace takes the "}" alone.
        await ta.clickEnd('abstract');
        await page.keyboard.type(' Hello {$contextName}');
        await expect.poll(() => ta.text('abstract')).toBe('Rich text abstract. Hello {$contextName}');
        expect(await labels(page, abs), 'the typed placeholder is no label').toEqual([]);
        await page.keyboard.press('Backspace');
        await expect.poll(() => ta.text('abstract')).toBe('Rich text abstract. Hello {$contextName');
        await page.keyboard.type('} there');
        await expect.poll(() => ta.text('abstract')).toBe('Rich text abstract. Hello {$contextName} there');
        expect(await labels(page, abs)).toEqual([]);

        // Saved and loaded again (Rules 17, 19, 19a).
        await ta.save();
        await ta.open();
        await clickWord(page, abs, 'abstract');
        await ta.button('abstract', 'Insert/edit link').click();
        await expect(linkField(page, 'URL')).toHaveValue('/about');
        await win.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(win).toHaveCount(0);
        await clickWord(page, abs, 'Rich');
        await ta.button('abstract', 'Insert/edit link').click();
        await expect(linkField(page, 'URL')).toHaveValue('https://example.org/full');
        await win.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(win).toHaveCount(0);
        let shown = await labels(page, abs);
        expect(shown).toHaveLength(1);
        expect(shown[0]).toMatchObject({text: '{$contextName}', shown: '{$CONTEXTNAME}', transform: 'uppercase', color: GREY});
        expect(shown[0].before).toMatch(/Hello\s*$/);
        expect(shown[0].after).toMatch(/^\s*there$/);

        // One piece (Rule 19): the cursor steps over the label, Delete takes it whole.
        const label = page.frameLocator(`[id="${abs}_ifr"]`).locator('.pkpTag, .mceNonEditable').first();
        const frameBox = await page.locator(`[id="${abs}_ifr"]`).boundingBox();
        const labelBox = await label.boundingBox();
        if (!frameBox || !labelBox) throw new Error('no label on screen');
        await page.mouse.click(labelBox.x + labelBox.width + 2, labelBox.y + labelBox.height / 2);
        await expectFocus(page, 'text:abstract', 'a click right after the label');
        const caretSide = () =>
            page.evaluate((id) => {
                const ed = window.tinymce.get(id);
                const el = ed.getBody().querySelector('.pkpTag, .mceNonEditable');
                const rng = ed.selection.getRng();
                if (rng.collapsed) return rng.comparePoint(el, 0) >= 0 ? 'before' : 'after';
                const whole = rng.intersectsNode(el) && (ed.selection.getNode() === el || el.hasAttribute('data-mce-selected') || rng.toString().trim() === el.textContent.trim());
                return whole ? 'the label selected' : `a selection of "${rng.toString()}"`;
            }, abs);
        await expect.poll(caretSide, {message: 'the cursor right after the label'}).toBe('after');
        // One ArrowLeft selects the whole label; Delete takes it whole (Rule 19).
        await page.keyboard.press('ArrowLeft');
        await expect.poll(caretSide, {message: 'ArrowLeft right after the label selects it whole'}).toBe('the label selected');
        await page.keyboard.press('Delete');
        await expect.poll(() => labels(page, abs)).toEqual([]);
        expect(await ta.text('abstract')).toMatch(/Hello\s+there$/);
        await ta.save();
        await ta.open();
        expect(await labels(page, abs)).toEqual([]);
        expect(await ta.text('abstract')).toMatch(/^Rich text abstract\. Hello\s+there$/);
        expect(await ta.html('abstract')).not.toContain('{$contextName}');

        // Control (Fields; Rule 16): no "Remove link" on the "Abstract"'s bar.
        await expect(ta.button('abstract', 'Insert/edit link')).toHaveCount(1);
        await expect(ta.button('abstract', 'Remove link')).toHaveCount(0);
        expectNoFaults(faults);
    });

    test('S4: lists in the "Abstract"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const sub = await seedSubmission(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const ta = new TitleAbstract(page, tag, sub);
        await ta.open();
        const abs = ED.abstract;

        // Selected paragraphs numbered, and back (Rule 18).
        await ta.clickEnd('abstract');
        await page.keyboard.press('Enter');
        await page.keyboard.type('p2');
        await expect.poll(() => ta.html('abstract')).toBe('<p>Rich text abstract.</p><p>p2</p>');
        await page.keyboard.press('Control+A');
        await ta.button('abstract', 'Numbered list').click();
        await expect.poll(() => ta.html('abstract')).toBe('<ol><li>Rich text abstract.</li><li>p2</li></ol>');
        await page.keyboard.press('Control+A');
        await ta.button('abstract', 'Numbered list').click();
        await expect.poll(() => ta.html('abstract')).toBe('<p>Rich text abstract.</p><p>p2</p>');

        // A list typed (Rule 18).
        const p2 = await wordAt(page, abs, 'p2');
        await page.mouse.click(p2.right - 1, p2.y);
        await page.keyboard.press('End');
        await page.keyboard.press('Enter');
        await ta.button('abstract', 'Bullet list').click();
        for (const [i, item] of ['one', 'two', 'three'].entries()) {
            if (i) await page.keyboard.press('Enter');
            await page.keyboard.type(item);
        }
        await page.keyboard.press('Enter');
        await page.keyboard.press('Enter');
        await page.keyboard.type('after');
        await expect.poll(() => ta.html('abstract')).toBe('<p>Rich text abstract.</p><p>p2</p><ul><li>one</li><li>two</li><li>three</li></ul><p>after</p>');

        // An item moved in (Rule 18): the focus stays in the box.
        const three = await wordAt(page, abs, 'three');
        await page.mouse.click(three.right - 1, three.y);
        await page.keyboard.press('End');
        await walk(page, 'Tab', ['text:abstract'], 'Tab in a list item');
        await page.keyboard.type('!');
        await expect.poll(() => ta.pathOf('abstract', 'three!')).toEqual(['li', 'ul', 'li', 'ul']);
        expect(await ta.pathOf('abstract', 'two')).toEqual(['li', 'ul']);

        // One item back (Rule 18).
        await clickWord(page, abs, 'one');
        await ta.button('abstract', 'Bullet list').click();
        await expect.poll(() => ta.pathOf('abstract', 'one')).toEqual(['p']);
        expect(await ta.pathOf('abstract', 'two')).toEqual(['li', 'ul']);
        expect(await ta.pathOf('abstract', 'three!')).toEqual(['li', 'ul', 'li', 'ul']);
        expect(await ta.pathOf('abstract', 'after')).toEqual(['p']);

        // Control (Rules 1, 18): Tab in a paragraph leaves the box.
        await clickWord(page, abs, 'after');
        await expectFocus(page, 'text:abstract', 'the text of "after"');
        await walk(page, 'Tab', ['button:Save'], 'Tab in a paragraph');
        expect(await ta.pathOf('abstract', 'after')).toEqual(['p']);
        expectNoFaults(faults);
    });

    test("S5: an older window's box: the bar by mouse, links, characters and a tag", async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']});
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const asked = [];
        page.on('dialog', (dialog) => {
            asked.push(`${dialog.type()}: ${dialog.message()}`);
            dialog.accept().catch(() => {});
        });
        const nav = new NavigationTab(page, tag, {locale: 'en'});
        await nav.goto();
        await nav.addItem();
        const item = new CustomPageWindow(page);
        await item.titleInput('en').fill('Editor page');
        await item.chooseType('Custom Page');
        await item.pathInput.fill('editor-page');
        const english = item.content('en');
        const id = await english.ready();
        const bar = barOf(page, id);

        // The bar (Fields; Rule 24).
        expect(await barNames(bar)).toEqual(FULL_BAR);
        await expectNothingAround(page, bar, 'the "Content" box');

        // The empty box (Rule 27).
        expect(await placeholder(page, id), 'the empty English box shows "English"').toBe('English');
        await english.clickBody();
        await expectFocus(page, 'text:content[en]', 'the English "Content" text');
        expect(await placeholder(page, id), '"English" stays with the cursor in the box').toBe('English');
        const frenchId = await item.content('fr_CA').ready();
        await expect(page.locator(`[id="${frenchId}_ifr"]`)).toBeVisible();
        expect(await placeholder(page, frenchId), 'the empty French box shows "French"').toBe('French');
        await page.keyboard.type('A');
        await expect.poll(() => placeholder(page, id), {message: 'the name goes with the first character'}).toBeNull();
        await page.keyboard.press('Backspace');
        await expect.poll(() => placeholder(page, id), {message: 'the name comes back when the box is emptied'}).toBe('English');

        // By mouse (Rule 4).
        await page.keyboard.type('Legacy plain');
        await bar.getByRole('button', {name: 'Bold', exact: true}).click();
        await expectFocus(page, 'text:content[en]', 'after a click on "Bold"');
        await page.keyboard.type(' clicked');
        await expect.poll(() => pathOf(page, id, 'clicked'), {message: '" clicked" is bold'}).toContain('strong');

        // Alt+F10, then a click (Rules 4, 6).
        await walk(page, 'Alt+F10', ['bar:content[en]:Copy'], 'Alt+F10');
        await bar.getByRole('button', {name: 'Italic', exact: true}).click();
        await expectFocus(page, 'text:content[en]', 'after a click on "Italic" while "Copy" had the focus');
        await page.keyboard.type(' again');
        await expect.poll(() => text(page, id)).toBe('Legacy plain clicked again');

        // Escape (Rule 5): the window stays open with the typing.
        await walk(page, 'Alt+F10', ['bar:content[en]:Copy'], 'Alt+F10');
        await walk(page, 'Escape', ['text:content[en]'], 'Escape on "Copy"');
        await expect(item.form).toBeVisible();
        expect(await text(page, id)).toBe('Legacy plain clicked again');
        await page.keyboard.type(' more');
        await expect.poll(() => text(page, id)).toBe('Legacy plain clicked again more');
        expect(asked, 'no question of the browser\'s').toEqual([]);

        // Links (Rule 16).
        const win = linkWindow(page);
        for (const [word, href] of [
            ['Legacy', '/about'],
            ['plain', 'https://example.org/about'],
            ['more', 'https://example.org/more'],
        ]) {
            await doubleClickWord(page, id, word);
            await bar.getByRole('button', {name: 'Insert/edit link', exact: true}).click();
            await expect(win.locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
            await expect(linkField(page, 'Text to display')).toHaveValue(word);
            await linkField(page, 'URL').fill(href);
            await win.getByRole('button', {name: 'Save', exact: true}).click();
            await expect(win).toHaveCount(0);
            await expect.poll(() => links(page, id)).toContainEqual({text: word, href});
        }
        await clickWord(page, id, 'more');
        await bar.getByRole('button', {name: 'Remove link', exact: true}).click();
        await expect.poll(() => links(page, id)).toEqual([
            {text: 'Legacy', href: '/about'},
            {text: 'plain', href: 'https://example.org/about'},
        ]);
        expect(await pathOf(page, id, 'more')).not.toContain('a');

        // Characters (Rule 26).
        const sourceCode = async () => {
            await bar.getByRole('button', {name: 'Source code', exact: true}).click();
            const code = page.locator('.tox-dialog:visible textarea');
            await expect(code).toBeVisible();
            const value = await code.inputValue();
            await page.locator('.tox-dialog:visible').getByRole('button', {name: 'Cancel', exact: true}).click();
            await expect(page.locator('.tox-dialog:visible')).toHaveCount(0);
            return value;
        };
        await english.clickBody();
        await page.keyboard.press('Control+End');
        await page.keyboard.type(' café – naïve');
        await expect.poll(() => text(page, id)).toBe('Legacy plain clicked again more café – naïve');
        let code = await sourceCode();
        expect(code).toContain('café – naïve');
        expect(code).not.toMatch(/&[a-z]+;|&#\d+;/);

        // "Insert Tag" by mouse (Rules 19, 20, 20a).
        await english.clickBody();
        await page.keyboard.press('Control+End');
        await bar.getByRole('button', {name: 'Insert Tag', exact: true}).click();
        const words = await tagMenuWords(page);
        expect(words).toContain(CONTACT_TAG);
        for (const w of words) expect(w, 'each tag with its value').toMatch(/^.+ \(".*"\)$/);
        await menuItems(page).filter({hasText: CONTACT_TAG}).first().click();
        await expect(menu(page)).toHaveCount(0);
        await expect.poll(() => labels(page, id)).toHaveLength(1);
        let tags = await labels(page, id);
        expect(tags[0]).toMatchObject({text: CONTACT_TAG, shown: CONTACT_TAG.toUpperCase(), transform: 'uppercase', color: GREY, last: true});
        await page.keyboard.press('Backspace');
        await expect.poll(() => labels(page, id), {message: 'Backspace takes the label whole'}).toEqual([]);
        expect(await text(page, id)).toMatch(/café – naïve\s*$/);
        await bar.getByRole('button', {name: 'Insert Tag', exact: true}).click();
        await tagMenuWords(page);
        await menuItems(page).filter({hasText: CONTACT_TAG}).first().click();
        await expect.poll(() => labels(page, id)).toHaveLength(1);

        // Saved and opened again (Rules 17, 20a, 26).
        const saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();
        await nav.editItem('Editor page');
        const again = new CustomPageWindow(page);
        const id2 = await again.content('en').ready();
        const bar2 = barOf(page, id2);
        await expect.poll(() => labels(page, id2)).toHaveLength(1);
        tags = await labels(page, id2);
        expect(tags[0]).toMatchObject({text: CONTACT_TAG, shown: CONTACT_TAG.toUpperCase(), transform: 'uppercase', color: GREY});
        for (const [word, href] of [
            ['Legacy', '/about'],
            ['plain', 'https://example.org/about'],
        ]) {
            await clickWord(page, id2, word);
            await bar2.getByRole('button', {name: 'Insert/edit link', exact: true}).click();
            await expect(linkField(page, 'URL')).toHaveValue(href);
            await win.getByRole('button', {name: 'Cancel', exact: true}).click();
            await expect(win).toHaveCount(0);
        }
        await bar2.getByRole('button', {name: 'Source code', exact: true}).click();
        const code2 = page.locator('.tox-dialog:visible textarea');
        await expect(code2).toBeVisible();
        code = await code2.inputValue();
        expect(code).toContain('café – naïve');
        expect(code).not.toMatch(/&[a-z]+;|&#\d+;/);
        await page.locator('.tox-dialog:visible').getByRole('button', {name: 'Cancel', exact: true}).click();

        // Control (Rule 16): "more" plain words, the other two still links.
        expect(await links(page, id2)).toEqual([
            {text: 'Legacy', href: '/about'},
            {text: 'plain', href: 'https://example.org/about'},
        ]);
        expect(await pathOf(page, id2, 'more')).not.toContain('a');
        expect(asked, 'no question of the browser\'s').toEqual([]);
        expectNoFaults(faults);
    });

    test('S6: the editor in French', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {supportedLocales: ['en', 'fr_CA']});
        const sub = await seedSubmission(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const ta = new TitleAbstract(page, tag, sub);

        // The bars in French (Rule 21).
        await changeLanguage(page, tag, 'en', 'français', 'fr_CA');
        await ta.open('fr_CA');
        await expect(ta.button('abstract', 'Gras')).toHaveCount(1);
        await expect(ta.button('abstract', 'Italique')).toHaveCount(1);
        await expect(ta.button('abstract', 'Insérer/modifier lien')).toHaveCount(1);
        await expect(ta.button('title', 'Mise en forme')).toHaveCount(1);
        await expect(ta.button('abstract', 'Bold')).toHaveCount(0);
        await expect(ta.button('title', 'Formatting')).toHaveCount(0);

        // The link window in French (Rule 21).
        await doubleClickWord(page, ED.abstract, 'abstract');
        await ta.button('abstract', 'Insérer/modifier lien').click();
        const win = linkWindow(page);
        await expect(win.locator('.tox-dialog__title')).toHaveText('Insérer/modifier lien');
        await expect(win.locator('label.tox-label')).toHaveText(['URL', 'Texte à afficher', 'Titre', 'Ouvrir le lien dans...']);
        await expect(win.locator('.tox-dialog__footer').getByRole('button')).toHaveText(['Annuler', 'Enregistrer']);
        await win.getByRole('button', {name: 'Annuler', exact: true}).click();
        await expect(win).toHaveCount(0);

        // Control (Rule 21; Settings bullet 1): English again.
        await changeLanguage(page, tag, 'fr_CA', 'English', 'en');
        await ta.open('en');
        for (const name of ['Bold', 'Italic', 'Insert/edit link']) {
            await expect(ta.button('abstract', name)).toHaveCount(1);
        }
        await expect(ta.button('title', 'Formatting')).toHaveCount(1);
        await expect(ta.button('abstract', 'Gras')).toHaveCount(0);
        expectNoFaults(faults);
    });

    test('S8: "More" on a narrow "Abstract" bar', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const sub = await seedSubmission(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const ta = new TitleAbstract(page, tag, sub);
        await ta.open();
        const primary = ta.bar('abstract').locator('.tox-toolbar__primary');
        const more = ta.button('abstract', MORE);
        const wide = async () => {
            await page.setViewportSize({width: 1280, height: 900});
            await expect(more).toHaveCount(0);
            await expect(primary.getByRole('button')).toHaveCount(7);
        };
        const narrow = async () => {
            await page.setViewportSize({width: 560, height: 900});
            await expect(more).toBeVisible();
        };
        await expect(primary.getByRole('button')).toHaveCount(7);
        await expect(more).toHaveCount(0);

        // The remembered button moves into "More" (Rules 8, 9a, 2a).
        await ta.clickEnd('abstract');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bold'], 'Shift+Tab');
        await walk(page, 'ArrowRight', ['Italic', 'Superscript', 'Subscript', 'Insert/edit link'].map((b) => `bar:abstract:${b}`), 'to "Insert/edit link"');
        await walk(page, 'Tab', ['text:abstract'], 'Tab back into the text');
        await narrow();
        // The focus has left the text for the workflow panel (A10 🐞, not
        // asserted): a click at the end of the text, which leaves the
        // remembered button as it was (Rule 4).
        await ta.clickEnd('abstract');
        expect(await barNames(ta.bar('abstract')), '"More" ends the bar').toEqual(['Bold', 'Italic', 'Superscript', 'Subscript', MORE]);
        await expect(primary.getByRole('button', {name: 'Insert/edit link', exact: true}), '"Insert/edit link" has left the bar').toHaveCount(0);
        await more.hover();
        await expect(tooltip(page)).toHaveText([MORE]);
        await ta.heading.hover();
        await expectFocus(page, 'text:abstract', 'the focus in the text, no key on the narrow bar');

        // Widened (Rules 2a, 8): with no key pressed on the narrow bar, the
        // remembered button takes the stop back.
        await wide();
        expect(await barNames(ta.bar('abstract'))).toEqual(ABSTRACT_BAR);
        await walk(page, 'Shift+Tab', ['bar:abstract:Insert/edit link'], 'Shift+Tab on the widened bar');

        // The popup by keyboard (Rules 2a, 3, 9, 9a).
        await walk(page, 'Tab', ['text:abstract'], 'Tab back into the text');
        await narrow();
        // A10 🐞 again (not asserted): a click at the end of the text.
        await ta.clickEnd('abstract');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bold'], 'Shift+Tab on the narrow bar: its first button');
        const bold = await ta.button('abstract', 'Bold').boundingBox();
        const barBox = await primary.boundingBox();
        if (!bold || !barBox) throw new Error('no bar on screen');
        expect(bold.x, '"Bold" at the bar\'s left end').toBeLessThan(barBox.x + 12);
        await walk(page, 'End', [`bar:abstract:${MORE}`], 'End');
        await walk(page, 'Enter', ['pop:Insert/edit link'], 'Enter on "More"');
        expect(await popupGroups(page)).toEqual([['Insert/edit link'], ['Bullet list', 'Numbered list']]);
        const pop = await popup(page).boundingBox();
        const header = await ta.bar('abstract').locator('.tox-editor-header').boundingBox();
        if (!pop || !header) throw new Error('no popup on screen');
        // Under the bar: its top below the bar's middle (it overlaps the bar's lower edge by a few pixels).
        expect(pop.y, 'the popup opens under the bar').toBeGreaterThan(header.y + header.height / 2);
        await walk(page, 'ArrowRight', ['pop:Insert/edit link'], 'ArrowRight in a group of one');
        await walk(page, 'Tab', ['pop:Bullet list'], 'Tab to the next group');
        await walk(page, 'ArrowRight', ['pop:Numbered list'], 'ArrowRight within the group');
        await walk(page, 'Tab', ['pop:Insert/edit link'], 'Tab from the last group to the first');
        await expect(popup(page), 'the popup stays open').toHaveCount(1);
        await walk(page, 'Escape', [`bar:abstract:${MORE}`], 'Escape in the popup');
        await expect(popup(page)).toHaveCount(0);

        // By mouse (Rule 9; A6 parked: the keys have been on the bar).
        await more.click();
        await expect(popup(page)).toHaveCount(1);
        await more.click();
        await expect(popup(page)).toHaveCount(0);

        // A button in the popup (Rules 2, 9, 9a, 16).
        await ta.clickEnd('abstract');
        await walk(page, 'Shift+Tab', [`bar:abstract:${MORE}`], 'Shift+Tab to the remembered "More"');
        await walk(page, ' ', ['pop:Insert/edit link'], 'Space on "More"');
        await expect(popup(page)).toHaveCount(1);
        await walk(page, 'Tab', ['pop:Bullet list', 'pop:Insert/edit link'], 'Tab group by group');
        await page.keyboard.press('Enter');
        const win = linkWindow(page);
        await expect(win.locator('.tox-dialog__title')).toHaveText('Insert/Edit Link');
        await win.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(win).toHaveCount(0);

        // Control (Rules 2a, 3, 8): widened after a key on the narrow bar,
        // the stop is "Bold", the remembered "More" having gone.
        await wide();
        await ta.clickEnd('abstract');
        await walk(page, 'Shift+Tab', ['bar:abstract:Bold'], 'Shift+Tab on the widened bar');
        await walk(page, 'End', ['bar:abstract:Numbered list'], 'End on the wide bar');
        await expect(more).toHaveCount(0);
        expectNoFaults(faults);
    });

    test("S9: an older window's bar by keyboard", async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const faults = [];
        const page = await managerPage(asUser, manager, faults);
        const nav = new NavigationTab(page, tag);
        await nav.goto();
        await nav.addItem();
        const item = new CustomPageWindow(page);
        await item.chooseType('Custom Page');
        const content = item.content('en');
        const id = await content.ready();
        const bar = barOf(page, id);
        const at = (name) => `bar:content[en]:${name}`;
        expect(await text(page, id)).toBe('');

        // The Tab walk (Rules 1, 5).
        await item.pathInput.click();
        await expectFocus(page, 'input:path', '"Path" has the focus');
        await walk(page, 'Tab', [at('Copy'), 'text:content[en]', 'button:Preview'], 'Tab from "Path"');
        await walk(page, 'Shift+Tab', ['text:content[en]', at('Copy')], 'Shift+Tab back');

        // The arrows, Home and End (Rule 3).
        await walk(page, 'ArrowRight', [at('Paste'), /^bar:content\[en\]:.*Paragraph$/, at('Bold')], 'the arrows across the groups');
        await walk(page, 'Home', [at('Copy')], 'Home');
        await walk(page, 'ArrowLeft', [at('Insert Tag')], 'ArrowLeft, wrapping');
        await walk(page, 'ArrowRight', [at('Copy')], 'ArrowRight, wrapping back');
        await walk(page, 'End', [at('Insert Tag')], 'End');

        // A greyed-out button (Rule 3).
        await walk(page, 'ArrowLeft', ['Insert/edit image', 'Fullscreen', 'Source code', 'Remove link'].map(at), 'ArrowLeft to "Remove link"');
        await expect(bar.getByRole('button', {name: 'Remove link', exact: true})).toHaveAttribute('aria-disabled', 'true');
        await page.keyboard.press('Enter');
        await expectFocus(page, at('Remove link'), 'Enter on the greyed "Remove link"');
        await expect(page.locator('.tox-dialog:visible')).toHaveCount(0);
        expect(await text(page, id)).toBe('');
        await walk(page, 'ArrowLeft', [at('Insert/edit link')], 'ArrowLeft');

        // Using a button (Rules 2, 4).
        await walk(page, 'Tab', ['text:content[en]'], 'Tab into the text');
        await page.keyboard.type('Keyed words');
        await expect.poll(() => text(page, id)).toBe('Keyed words');
        await page.keyboard.press('Control+A');
        await walk(page, 'Shift+Tab', [at('Insert/edit link')], 'Shift+Tab to the remembered button');
        await walk(page, 'Home', [at('Copy')], 'Home');
        await walk(page, 'ArrowRight', [at('Paste'), /^bar:content\[en\]:.*Paragraph$/, at('Bold')], 'to "Bold"');
        await walk(page, 'Enter', [at('Bold')], 'Enter on "Bold"');
        await expect.poll(() => pathOf(page, id, 'Keyed words'), {message: '"Keyed words" bold'}).toContain('strong');
        await walk(page, 'ArrowRight', [at('Italic')], 'ArrowRight');
        await walk(page, ' ', [at('Italic')], 'Space on "Italic"');
        await expect.poll(() => pathOf(page, id, 'Keyed words'), {message: '"Keyed words" bold and italic'}).toEqual(expect.arrayContaining(['strong', 'em']));

        // "Insert Tag" by keyboard (Rules 20, 20a, 20b).
        await content.clickBody();
        await page.keyboard.press('Control+End');
        await expectFocus(page, 'text:content[en]', 'the text');
        await walk(page, 'Shift+Tab', [at('Italic')], 'Shift+Tab to the remembered "Italic"');
        await walk(page, 'End', [at('Insert Tag')], 'End');
        await walk(page, 'Enter', [at('Insert Tag')], 'Enter on "Insert Tag" leaves the focus on it');
        expect(await tagMenuWords(page)).toEqual(TAGS);
        const active = () => menuItems(page).evaluateAll((els) => els.findIndex((e) => e.classList.contains('tox-collection__item--active')));
        // The menu opens with its first entry highlighted and the focus left
        // on "Insert Tag"; the first ArrowDown moves the focus onto that
        // entry, still highlighted; each next one moves the highlight,
        // wrapping after the last (Rule 20b).
        await expect.poll(active, {message: 'the first entry highlighted'}).toBe(0);
        await expectFocus(page, at('Insert Tag'), 'the focus left on "Insert Tag"');
        await page.keyboard.press('ArrowDown');
        await expectFocus(page, `pop:${TAGS[0]}`, 'the first ArrowDown: the focus on the first entry');
        expect(await active(), 'the first entry still highlighted').toBe(0);
        for (let i = 1; i < TAGS.length; i++) {
            await page.keyboard.press('ArrowDown');
            await expect.poll(active, {message: `ArrowDown to entry ${i + 1}`}).toBe(i);
            await expectFocus(page, `pop:${TAGS[i]}`, `ArrowDown to entry ${i + 1}`);
        }
        await page.keyboard.press('ArrowDown');
        await expect.poll(active, {message: 'after the last, the highlight comes back to the first'}).toBe(0);
        await expectFocus(page, `pop:${TAGS[0]}`, 'after the last, back to the first');
        await expect(menuItems(page).nth(0)).toHaveText(CONTACT_TAG);
        await page.keyboard.press(' ');
        await expect(menu(page)).toHaveCount(0);
        await expect.poll(() => labels(page, id)).toHaveLength(1);
        const [chosen] = await labels(page, id);
        expect(chosen).toMatchObject({text: CONTACT_TAG, shown: CONTACT_TAG.toUpperCase(), color: GREY});
        await expectFocus(page, 'text:content[en]', 'the focus back in the text');

        // What a screen reader hears (Rule 7).
        const toolbar = bar.getByRole('toolbar');
        await expect(toolbar).toHaveCount(1);
        await expect(toolbar.getByRole('group')).toHaveCount(8);
        await expect(toolbar.getByRole('group').first().getByRole('button').first()).toHaveAccessibleName('Copy');
        await expect(toolbar).toHaveAccessibleName('Content');
        await expect(page.frameLocator(`[id="${id}_ifr"]`).locator('body')).toHaveAttribute('aria-label', 'Content');

        // The label (Rule 7): a click on "Content" puts the focus in its text.
        await item.pathInput.click();
        await item.root.locator('label', {hasText: /^\s*Content\s*$/}).click();
        await expectFocus(page, 'text:content[en]', 'a click on the label "Content"');

        // Control (Rules 1, 5).
        await walk(page, 'Shift+Tab', [at('Insert Tag')], 'Shift+Tab to the remembered "Insert Tag"');
        await walk(page, 'Tab', ['text:content[en]'], 'Tab from "Insert Tag"');
        expectNoFaults(faults);
    });
});
