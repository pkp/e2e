// @ts-check
/**
 * @file playwright/tests/U77-the-rich-text-editor.spec.js
 *
 * The rich-text editor — OMP suite: one test per canonical scenario the
 * spec runs on a press, in the press's own vocabulary (Press Manager, a
 * monograph's "Title & Abstract", the press's Settings › Website): S1–S6
 * here, S7 (a right-to-left interface, Arabic installed on the site) in
 * `serial/U77-the-rich-text-editor.spec.js`, S8 ({OJS OMP}) here. S9
 * ({OJS}, the older window's bar by keyboard) does not run on a press: its
 * older windows keep the component's own keys (A1), so S5 drives the older
 * bar with Alt+F10 and the mouse.
 * The press markers ride inside the common tests: S5 reaches the older
 * bar through Alt+F10 (A1); S8's narrow "Abstract" keeps "More" alone, so
 * "More" is the bar's first button there, its popup holds all seven
 * buttons in three groups, and one click opens it (A6 is a journal's).
 * Spec: docs/specs/U77-the-rich-text-editor.md
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out; 🐞 findings are never asserted as contract,
 * PRINCIPLES M3, and a claim parked on an open ❓ is not a coverage gap):
 * A4, A7, A8, A9 (🐞); A1, A2, A3, A5, A6 (❓).
 *
 * Seeding (footnote s1): scenario endpoints only. Every test seeds its own
 * scratch press (`POST scenarios/context`) with a throwaway Press Manager
 * and a throwaway author (addresses `<tag>mgr@mail.test`, the tag naming
 * the app, the scenario and the worker), and, for S1–S4, S6 and S8, a
 * monograph whose Title reads "Rich text title", Subtitle "Rich text
 * subtitle" and Abstract "Rich text abstract.". S5's press takes English
 * and French under "UI" and "Forms", S6's English and French under "UI"
 * (`context.supportedLocales`, `supportedFormLocales`). publicknowledge
 * and the 18 seeded users are never touched (A1). The manager's page is
 * an `asUser` context at 1280 × 900 (S8 narrows it to 560 × 900).
 *
 * Reads: where the focus is, read from `document.activeElement` (the text
 * of a box is its `<iframe>`; a bar's button by its name; a popup's button
 * in `.tox-tinymce-aux`), polled after each key; formatting read from the
 * editor's own document as runs of text with their marks; what a screen
 * reader hears read from the bar's roles and names (footnote s1). Every
 * absence is a settled, auto-waited read paired with the presence of what
 * stands beside it. Waits are event-based (the editors' `initialized`,
 * the publication API's answer and the form's "Saved", the item window's
 * save answer, web-first assertions) — no hard-coded sleeps. Everything
 * here runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {waitForEditorReady} = require('../../../../shared/playwright/support/richtext.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {NavigationTab} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {CustomPageWindow} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {LanguageMenu} = require('../../../../shared/playwright/pages/LanguagesPages.js');

const T = 30_000;

/** The editors of "Title & Abstract" (the submission language's column). */
const ED = {
    title: 'titleAbstract-title-control-en',
    subtitle: 'titleAbstract-subtitle-control-en',
    abstract: 'titleAbstract-abstract-control-en',
};

/** The "Abstract"'s bar, left to right (Fields). */
const ABSTRACT_BAR = ['Bold', 'Italic', 'Superscript', 'Subscript', 'Insert/edit link', 'Bullet list', 'Numbered list'];
/** The "Formatting" popup (Rule 11). */
const FORMATTING = ['Bold', 'Italic', 'Underline', 'Superscript', 'Subscript'];
/** "More"'s name and tooltip (Rule 8). */
const MORE = 'Reveal or hide additional toolbar items';
/** The older window's full bar (Fields); the "Paragraph" choice is named by its current block. */
const OLDER_BAR = [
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
];
const CONTACT_TAG = 'Principal Contact Name ("Site Admin")';

/** Unique per-run tag: one alphanumeric token, feature + app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u77omp${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch press with a throwaway Press Manager and author (footnote s1). */
async function seedPress(ompApi, tag, context = null) {
    const manager = `${tag}mgr`;
    const author = `${tag}au`;
    await ompApi.createContext({
        tag,
        ...(context ? {context} : {}),
        users: [
            {username: manager, givenName: 'Mia', familyName: 'Manager', email: `${manager}@mail.test`, roles: ['manager']},
            {username: author, givenName: 'Ann', familyName: 'Author', email: `${author}@mail.test`, roles: ['author']},
        ],
    });
    return {manager, author};
}

/** The scenarios' monograph: Title, Subtitle and Abstract as footnote s1 seeds them. */
async function seedMonograph(ompApi, tag, author) {
    return ompApi.createSubmission({
        tag,
        context: tag,
        submitter: author,
        title: 'Rich text title',
        subtitle: 'Rich text subtitle',
        abstract: 'Rich text abstract.',
    });
}

/** The manager's page, in its own signed-in context, at 1280 × 900 (footnote s1). */
async function managerPage(asUser, manager) {
    const context = await asUser(manager);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await context.newPage();
    await page.setViewportSize({width: 1280, height: 900});
    return page;
}

/** "Title & Abstract" by its address, opened afresh; returns once its three editors are up. */
async function openTitleAbstract(page, contextPath, sub, locale = '') {
    await page.goto(
        `/index.php/${contextPath}${locale ? `/${locale}` : ''}/dashboard/editorial?workflowSubmissionId=${sub.submissionId}` +
            `&workflowMenuKey=publication_${sub.publicationId}_titleAbstract`
    );
    for (const id of Object.values(ED)) {
        await waitForEditorReady(page, id);
    }
}

/** Reload the page and wait for the three editors again. */
async function reloadTitleAbstract(page) {
    await page.reload();
    for (const id of Object.values(ED)) {
        await waitForEditorReady(page, id);
    }
}

/** The "Prefix" box. */
function prefix(page) {
    return page.locator('[id^="titleAbstract-prefix-control"]').first();
}

/** An editor's container (its bar and its text). */
function box(page, id) {
    return page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)}).first();
}

/** A button of an editor's bar by its name. */
function barButton(page, id, name) {
    return box(page, id).getByRole('button', {name, exact: true});
}

/** The buttons on an editor's bar (not the "More" popup), by name, left to right in the DOM. */
async function barNames(page, id) {
    await expect(box(page, id)).toBeVisible({timeout: T});
    return page.evaluate((i) => {
        const c = window.tinymce.get(i).getContainer();
        const tb = c.querySelector('.tox-toolbar__primary') || c.querySelector('.tox-toolbar');
        return tb ? [...tb.querySelectorAll('.tox-tbtn, .tox-split-button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()) : [];
    }, id);
}

/** The buttons of an editor's bar that are a Tab stop (`tabindex="0"`), by name (Rules 1, 2a). */
function tabStops(page, id) {
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const c = window.tinymce.get(i).getContainer();
        return [...c.querySelectorAll('.tox-toolbar__primary .tox-tbtn, .tox-toolbar__primary .tox-split-button')]
            .filter((b) => b.getAttribute('tabindex') === '0')
            .map((b) => b.getAttribute('aria-label'));
    }, id);
}

/** An editor's text body (inside its iframe). */
function body(page, id) {
    return page.frameLocator(`[id="${id}_ifr"]`).locator('body');
}

/**
 * Where the focus is: `text:<box>` (an editor's text), `bar:<box>:<name>`
 * (a button of an editor's bar), `pop:<name>` (a button of a popup),
 * `dialog:<name>` (in a TinyMCE window), `prefix`, or `<tag>:<name>`.
 */
function focusAt(page) {
    return page.evaluate(() => {
        const short = (id) => {
            const m = /-(prefix|title|subtitle|abstract)-control/.exec(id || '');
            if (m) return m[1];
            const c = /^content-([a-z]{2}(?:_[A-Z]{2})?)-/.exec(id || '');
            if (c) return `content-${c[1]}`;
            if (/^content-/.test(id || '')) return 'content';
            return id || '?';
        };
        const el = document.activeElement;
        if (!el || el === document.body) return 'body';
        if (el.tagName === 'IFRAME') return `text:${short(el.id.replace(/_ifr$/, ''))}`;
        const name = el.getAttribute('aria-label') || (el.innerText || '').trim() || el.getAttribute('name') || el.id;
        const container = el.closest('.tox-tinymce');
        if (container) {
            // @ts-ignore tinymce is the page's global
            const ed = window.tinymce && window.tinymce.get().find((e) => e.getContainer() === container);
            return `bar:${short(ed && ed.id)}:${name}`;
        }
        if (el.closest('.tox-dialog')) return `dialog:${name}`;
        if (el.closest('.tox-tinymce-aux')) return `pop:${name}`;
        if (el.tagName === 'INPUT' && /prefix-control/.test(el.id)) return 'prefix';
        return `${el.tagName.toLowerCase()}:${name}`;
    });
}

/** Press a key and wait until the focus is where `expected` says. */
async function press(page, key, expected, why = '') {
    await page.keyboard.press(key);
    await expect.poll(() => focusAt(page), {timeout: T, message: `after ${key}${why ? ` (${why})` : ''}`}).toBe(expected);
}

/** Press a key once per entry of `stops`, the focus reaching each in turn. */
async function walk(page, key, stops, why = '') {
    for (const [i, stop] of stops.entries()) {
        await press(page, key, stop, `${why} ${key} #${i + 1}`.trim());
    }
}

/** Click into an editor's text and wait until it has the focus. */
async function clickInto(page, id) {
    await box(page, id).scrollIntoViewIfNeeded();
    await body(page, id).click();
    await expect
        // @ts-ignore tinymce is the page's global
        .poll(() => page.evaluate((i) => window.tinymce.get(i).hasFocus(), id), {timeout: T, message: `the "${id}" editor has the focus`})
        .toBe(true);
}

/** Click into an editor's text and put the cursor at its end. */
async function clickEnd(page, id) {
    await clickInto(page, id);
    await page.keyboard.press('ControlOrMeta+End');
}

/** An editor's text as it holds it (non-breaking spaces read as spaces). */
function textOf(page, id) {
    // @ts-ignore tinymce is the page's global
    return page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}).replace(/ /g, ' '), id);
}

/**
 * An editor's text as runs of words with their marks ("bold", "italic",
 * "underline", "superscript", "subscript", "link", joined by "+"), runs
 * with the same marks merged, white space folded.
 */
function runs(page, id) {
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const ed = window.tinymce.get(i);
        const root = ed.getBody();
        const walker = ed.getDoc().createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const out = [];
        let n;
        while ((n = walker.nextNode())) {
            const text = n.data.replace(/[ ]/g, ' ').replace(/﻿/g, '');
            if (!text) continue;
            const marks = new Set();
            for (let e = n.parentElement; e && e !== root; e = e.parentElement) {
                const t = e.tagName.toLowerCase();
                if (t === 'strong' || t === 'b') marks.add('bold');
                else if (t === 'em' || t === 'i') marks.add('italic');
                else if (t === 'u' || (t === 'span' && /underline/.test(e.style.textDecoration))) marks.add('underline');
                else if (t === 'sup') marks.add('superscript');
                else if (t === 'sub') marks.add('subscript');
                else if (t === 'a') marks.add('link');
            }
            const key = [...marks].sort().join('+');
            const last = out[out.length - 1];
            if (last && last.marks === key) last.text += text;
            else out.push({text, marks: key});
        }
        return out.map((r) => ({text: r.text.replace(/\s+/g, ' '), marks: r.marks})).filter((r) => r.text.trim());
    }, id);
}

/** The marks of the run holding `words` (undefined when no single run holds them). */
async function marksOf(page, id, words) {
    const run = (await runs(page, id)).find((r) => r.text.includes(words));
    return run ? run.marks : undefined;
}

/** Whether an editor's text is on one line: one block at most, and no line break. */
function oneLine(page, id) {
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const b = window.tinymce.get(i).getBody();
        const blocks = b.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6, blockquote, pre').length;
        const breaks = [...b.querySelectorAll('br')].filter((br) => !br.hasAttribute('data-mce-bogus')).length;
        return blocks <= 1 && breaks === 0;
    }, id);
}

/** The words the editor has selected. */
function selected(page, id) {
    // @ts-ignore tinymce is the page's global
    return page.evaluate((i) => window.tinymce.get(i).selection.getContent({format: 'text'}).replace(/ /g, ' '), id);
}

/** The page position of a word in an editor's text (`at`: its centre, or just inside its first character). */
async function wordPoint(page, id, word, at = 'centre') {
    await box(page, id).scrollIntoViewIfNeeded();
    const point = await page.evaluate(
        ([i, w, where]) => {
            // @ts-ignore tinymce is the page's global
            const ed = window.tinymce.get(i);
            const doc = ed.getDoc();
            const walker = doc.createTreeWalker(ed.getBody(), NodeFilter.SHOW_TEXT);
            let n;
            while ((n = walker.nextNode())) {
                const k = n.data.indexOf(w);
                if (k < 0) continue;
                const r = doc.createRange();
                r.setStart(n, k);
                r.setEnd(n, k + w.length);
                const b = r.getBoundingClientRect();
                const f = document.getElementById(`${i}_ifr`);
                const fr = f.getBoundingClientRect();
                const x = where === 'start' ? b.left + 1 : b.left + b.width / 2;
                return {x: fr.left + f.clientLeft + x, y: fr.top + f.clientTop + b.top + b.height / 2};
            }
            return null;
        },
        [id, word, at]
    );
    expect(point, `the word "${word}" is in the "${id}" editor`).not.toBeNull();
    return /** @type {{x: number, y: number}} */ (point);
}

/** Double-click a word, the way a reader selects it, and wait for the selection. */
async function doubleClickWord(page, id, word) {
    const p = await wordPoint(page, id, word);
    await page.mouse.dblclick(p.x, p.y);
    await expect.poll(() => selected(page, id), {timeout: T, message: `"${word}" selected`}).toBe(word);
}

/** Click into a word (the cursor in it). */
async function clickWord(page, id, word) {
    const p = await wordPoint(page, id, word);
    await page.mouse.click(p.x, p.y);
    await expect
        // @ts-ignore tinymce is the page's global
        .poll(() => page.evaluate((i) => window.tinymce.get(i).hasFocus(), id), {timeout: T})
        .toBe(true);
}

/** The links of an editor's text: their words and addresses. */
function links(page, id) {
    return page.evaluate(
        // @ts-ignore tinymce is the page's global
        (i) => [...window.tinymce.get(i).getBody().querySelectorAll('a')].map((a) => ({text: a.textContent.replace(/ /g, ' ').trim(), href: a.getAttribute('href')})),
        id
    );
}

/** The visible popups of the bars ("Formatting", "More"), each as its groups of button names. */
function popups(page) {
    return page.evaluate(() =>
        [...document.querySelectorAll('.tox-tinymce-aux .tox-toolbar__overflow')]
            .filter((e) => e.getClientRects().length)
            .map((e) => [...e.querySelectorAll('.tox-toolbar__group')].map((g) => [...g.querySelectorAll('.tox-tbtn, .tox-split-button')].map((b) => b.getAttribute('aria-label'))))
    );
}

/** The one visible popup of the bars. */
function popup(page) {
    return page.locator('.tox-tinymce-aux .tox-toolbar__overflow:visible').first();
}

/** The open TinyMCE window (link, source code). */
function tinyDialog(page) {
    return page.locator('.tox-dialog:visible').last();
}

/** The open TinyMCE window as read: its heading, its boxes with their values, its foot's buttons. */
async function readDialog(page) {
    await expect(tinyDialog(page).locator('.tox-dialog__title')).toBeVisible({timeout: T});
    return page.evaluate(() => {
        const d = [...document.querySelectorAll('.tox-dialog')].filter((e) => e.getClientRects().length).pop();
        return {
            title: d.querySelector('.tox-dialog__title').innerText.trim(),
            fields: [...d.querySelectorAll('.tox-form__group')].map((g) => {
                const label = g.querySelector('label');
                const input = g.querySelector('input, textarea');
                const listbox = g.querySelector('.tox-listbox');
                return {label: label && label.innerText.trim(), value: input ? input.value : listbox ? listbox.innerText.trim() : null};
            }),
            buttons: [...d.querySelectorAll('.tox-dialog__footer button')].map((b) => b.innerText.trim()),
        };
    });
}

/** The link window's "URL" box (its label is not tied to the box for a role query; screen notes ccU77K1). */
function urlBox(page) {
    return tinyDialog(page).locator('input.tox-textfield').first();
}

/** A button of the open TinyMCE window's foot. */
function dialogButton(page, name) {
    return tinyDialog(page).locator('.tox-dialog__footer').getByRole('button', {name, exact: true});
}

/** Press a button of the open window that closes it, and wait for it to go. */
async function closeDialog(page, name) {
    await dialogButton(page, name).click();
    await expect(page.locator('.tox-dialog')).toHaveCount(0, {timeout: T});
}

/** A button's tooltip, read while the pointer rests on it; the pointer is moved away after. */
async function expectTooltip(page, button, text) {
    await button.hover();
    await expect(page.locator('.tox-tooltip__body:visible').last()).toHaveText(text, {timeout: T});
    await page.mouse.move(1, 1);
    await expect(page.locator('.tox-tooltip__body:visible')).toHaveCount(0, {timeout: T});
}

/** A box's position: its rectangle and a button's (or popup's) rectangle. */
async function rectOf(locator) {
    const r = await locator.boundingBox();
    expect(r).not.toBeNull();
    return /** @type {{x: number, y: number, width: number, height: number}} */ (r);
}

/** Press "Save" on the form, bounded by the publication API's OK and the footer's "Saved". */
async function saveForm(page) {
    const saved = page.waitForResponse(
        (r) => /\/submissions\/\d+\/publications\/\d+/.test(r.url()) && r.request().method() === 'POST',
        {timeout: T}
    );
    await page.getByRole('button', {name: 'Save', exact: true}).click();
    expect((await saved).status(), 'the publication save answered').toBe(200);
    await expect(page.locator('.pkpFormPage__status', {hasText: 'Saved'})).toBeVisible({timeout: T});
}

/** The grey label of a placeholder or tag in an editor's text, as read. */
function labels(page, id) {
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const ed = window.tinymce.get(i);
        const els = [...ed.getBody().querySelectorAll('.pkpTag, .mceNonEditable, [data-symbolic]')];
        const outer = els.filter((e) => !els.some((o) => o !== e && o.contains(e)));
        const textColor = ed.getWin().getComputedStyle(ed.getBody()).color;
        return outer.map((s) => {
            const st = ed.getWin().getComputedStyle(s);
            const rgb = (st.color.match(/\d+/g) || []).slice(0, 3).map(Number);
            return {
                text: s.textContent,
                editable: s.getAttribute('contenteditable'),
                capitals: st.textTransform === 'uppercase',
                grey: rgb.length === 3 && rgb[0] === rgb[1] && rgb[1] === rgb[2] && st.color !== textColor,
                before: (s.previousSibling && s.previousSibling.textContent) || '',
                after: (s.nextSibling && s.nextSibling.textContent) || '',
            };
        });
    }, id);
}

/** Where the cursor is beside the text's one label: 'before', 'after', or 'elsewhere'. */
function caretBesideLabel(page, id) {
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const ed = window.tinymce.get(i);
        const label = ed.getBody().querySelector('.pkpTag, .mceNonEditable, [data-symbolic]');
        if (!label) return 'no label';
        const caret = ed.selection.getRng().cloneRange();
        caret.collapse(true);
        const doc = ed.getDoc();
        const before = doc.createRange();
        before.setStartBefore(label);
        before.collapse(true);
        const after = doc.createRange();
        after.setStartAfter(label);
        after.collapse(true);
        if (caret.compareBoundaryPoints(Range.START_TO_START, after) >= 0) return 'after';
        if (caret.compareBoundaryPoints(Range.START_TO_START, before) <= 0) return 'before';
        return 'elsewhere';
    }, id);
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

/** The older box's grey language name: the component's placeholder on its empty text (footnote m). */
function greyName(page, id) {
    return page.evaluate((i) => {
        // @ts-ignore tinymce is the page's global
        const ed = window.tinymce.get(i);
        const b = ed.getBody();
        const before = ed.getWin().getComputedStyle(b, '::before');
        return {
            name: b.getAttribute('data-mce-placeholder'),
            shown: before.content,
            greyed: before.color !== ed.getWin().getComputedStyle(b).color,
        };
    }, id);
}

test.describe('the rich-text editor', () => {
    test('S1: a newer form\'s bar, by keyboard and by mouse', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const sub = await seedMonograph(ompApi, tag, author);
        const page = await managerPage(asUser, manager);
        const workflow = new WorkflowPage(page, tag);
        await openTitleAbstract(page, tag, sub);

        // The tooltips (Fields).
        await expectTooltip(page, barButton(page, ED.abstract, 'Bold'), 'Bold (Ctrl+B)');
        await expectTooltip(page, barButton(page, ED.abstract, 'Insert/edit link'), 'Insert/edit link (Ctrl+K)');
        await expectTooltip(page, barButton(page, ED.title, 'Formatting'), 'Formatting');

        // The Tab walk from "Prefix" and back; on the page opened afresh the
        // "Abstract"'s stop is "Bold" (Rules 1, 2).
        await prefix(page).click();
        await expect.poll(() => focusAt(page)).toBe('prefix');
        const forward = [
            'text:title',
            'bar:title:Formatting',
            'text:subtitle',
            'bar:subtitle:Formatting',
            'bar:abstract:Bold',
            'text:abstract',
            'button:Save',
        ];
        await walk(page, 'Tab', forward, 'from "Prefix"');
        await walk(page, 'Shift+Tab', [...forward.slice(0, 6).reverse(), 'prefix'], 'back from "Save"');

        // The arrows, Home and End along the "Abstract"'s bar (Rule 3).
        await walk(page, 'Tab', forward.slice(0, 5), 'to the "Abstract"\'s bar');
        await walk(page, 'ArrowRight', [...ABSTRACT_BAR.slice(1), 'Bold'].map((b) => `bar:abstract:${b}`), 'along the bar');
        await press(page, 'ArrowLeft', 'bar:abstract:Numbered list', 'wrapping back');
        await press(page, 'Home', 'bar:abstract:Bold');
        await press(page, 'End', 'bar:abstract:Numbered list');

        // The remembered stop (Rule 2).
        await press(page, 'ArrowLeft', 'bar:abstract:Bullet list');
        await press(page, 'Tab', 'text:abstract');
        await press(page, 'Shift+Tab', 'bar:abstract:Bullet list', 'the remembered stop');
        await walk(page, 'Tab', ['text:abstract', 'button:Save']);
        await walk(page, 'Shift+Tab', ['text:abstract', 'bar:abstract:Bullet list'], 'the remembered stop from "Save"');

        // By mouse: a click on "Bold" puts the focus back in the text, and the
        // words typed next come out bold; a click is not a key, so the stop
        // stays on "Bullet list" (Rules 2, 4).
        await clickEnd(page, ED.abstract);
        await barButton(page, ED.abstract, 'Bold').click();
        await expect.poll(() => focusAt(page)).toBe('text:abstract');
        await page.keyboard.type(' clicked');
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. clicked');
        expect(await marksOf(page, ED.abstract, 'clicked'), '" clicked" comes out bold').toBe('bold');
        expect(await marksOf(page, ED.abstract, 'Rich text abstract.'), 'the seeded words stay plain').toBe('');
        await press(page, 'Shift+Tab', 'bar:abstract:Bullet list', 'still the button last reached with the keys');
        await barButton(page, ED.abstract, 'Italic').click();
        await expect.poll(() => focusAt(page)).toBe('text:abstract');
        await page.keyboard.type(' again');
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. clicked again');

        // Using a button by keyboard: Enter on "Bold", ArrowRight and Space on
        // "Italic"; the focus stays on the button (Rule 4).
        await page.keyboard.press('ControlOrMeta+Home');
        await page.keyboard.press('Shift+ControlOrMeta+ArrowRight');
        await page.keyboard.press('Shift+ControlOrMeta+ArrowRight');
        await expect.poll(() => selected(page, ED.abstract)).toMatch(/^Rich text\s?$/);
        await press(page, 'Shift+Tab', 'bar:abstract:Bullet list');
        await press(page, 'Home', 'bar:abstract:Bold');
        await press(page, 'Enter', 'bar:abstract:Bold', 'Enter keeps the focus on "Bold"');
        await expect.poll(() => marksOf(page, ED.abstract, 'Rich text'), {message: '"Rich text" turns bold'}).toBe('bold');
        await press(page, 'ArrowRight', 'bar:abstract:Italic');
        await press(page, 'Space', 'bar:abstract:Italic', 'Space keeps the focus on "Italic"');
        await expect.poll(() => marksOf(page, ED.abstract, 'Rich text'), {message: '"Rich text" is bold and italic'}).toBe('bold+italic');
        expect(await marksOf(page, ED.abstract, ' abstract.'), 'the rest of the sentence stays plain').toBe('');

        // Escape: back in the text, the workflow panel open around the page,
        // the "Abstract" as before (Rule 5).
        await press(page, 'Escape', 'text:abstract', 'Escape returns to the text');
        await expect(workflow.dialog()).toBeVisible();
        await expect(box(page, ED.abstract)).toBeVisible();
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. clicked again');

        // What a screen reader hears: one toolbar holding groups of buttons,
        // its first button "Bold" (Rule 7).
        const toolbar = box(page, ED.abstract).getByRole('toolbar');
        await expect(toolbar).toHaveCount(1);
        await expect(toolbar.getByRole('group')).toHaveCount(3);
        await expect(toolbar.getByRole('button').first()).toHaveAccessibleName('Bold');
        expect(await toolbar.getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))).toEqual(ABSTRACT_BAR);
        // The box's name (Rule 7; note q): the Title's text and bar named
        // after its label.
        await expect(body(page, ED.title)).toHaveAttribute('aria-label', 'Title Required');
        await expect(box(page, ED.title).getByRole('toolbar')).toHaveAccessibleName('Title Required');

        // The label (Rule 7): a click on "Abstract" puts the focus in its text.
        await prefix(page).click();
        await page.locator(`label[for="${ED.abstract}"]`).click();
        await expect.poll(() => focusAt(page), {message: 'a click on the label "Abstract"'}).toBe('text:abstract');

        // What the editor leaves out: no menu bar, no status line, no notice
        // over any of the three boxes, beside the bars they do show (Rule 24).
        for (const id of Object.values(ED)) {
            await expect(box(page, id).locator('.tox-editor-header'), `${id}: its bar shows`).toBeVisible();
            await expect(box(page, id).locator('.tox-menubar'), `${id}: no menu bar`).toHaveCount(0);
            await expect(box(page, id).locator('.tox-statusbar:visible'), `${id}: no status line`).toHaveCount(0);
            await expect(box(page, id).locator('.tox-promotion'), `${id}: no promotion`).toHaveCount(0);
        }
        await expect(page.locator('.tox-tinymce')).toHaveCount(3);
        await expect(page.locator('.tox-notification'), 'no notice about a licence or a key').toHaveCount(0);

        // An error read out (Rule 7; note q): the Title emptied and saved,
        // "This field is required." becomes its editor's description.
        await expect(box(page, ED.title)).toHaveAccessibleDescription('');
        await body(page, ED.title).click();
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Delete');
        await page.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(page.getByText('This field is required.', {exact: true})).toBeVisible();
        await expect(box(page, ED.title)).toHaveAccessibleDescription('This field is required.');
        await expect(body(page, ED.title), 'the text itself carries no description').not.toHaveAttribute('aria-describedby', /./);

        // The browser's own menu: the right-click is left to the browser, and
        // the text is marked for its spelling check (Rule 25; footnote s1).
        await clickEnd(page, ED.abstract);
        await page.keyboard.type(' recieve');
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. clicked again recieve');
        await page.evaluate((i) => {
            // @ts-ignore tinymce is the page's global
            const win = window.tinymce.get(i).getWin();
            win.__u77menus = [];
            win.addEventListener('contextmenu', (e) => win.__u77menus.push(e.defaultPrevented));
        }, ED.abstract);
        const word = await wordPoint(page, ED.abstract, 'recieve');
        await page.mouse.click(word.x, word.y, {button: 'right'});
        await expect
            // @ts-ignore tinymce is the page's global
            .poll(() => page.evaluate((i) => window.tinymce.get(i).getWin().__u77menus, ED.abstract), {message: 'the right-click reached the text and was not held back'})
            .toEqual([false]);
        await expect(page.locator('.tox-menu'), 'no editor menu opens').toHaveCount(0);
        // @ts-ignore tinymce is the page's global
        expect(await page.evaluate((i) => window.tinymce.get(i).getBody().spellcheck, ED.abstract), 'the text is marked for the spelling check').toBe(true);

        // Control: Tab leaves the bar from any of its buttons; only the
        // arrows move along it (Rules 1, 5).
        await press(page, 'Shift+Tab', 'bar:abstract:Italic', 'the button last reached with the keys');
        await press(page, 'Tab', 'text:abstract', 'Tab leaves the bar, not on to "Superscript"');
    });

    test('S2: a title\'s "Formatting" popup, one line and five kinds', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const sub = await seedMonograph(ompApi, tag, author);
        const page = await managerPage(asUser, manager);
        await openTitleAbstract(page, tag, sub);

        // "Formatting" at all times, at the right end of each one-line box (Rule 10).
        await prefix(page).click();
        await expect.poll(() => focusAt(page)).toBe('prefix');
        for (const id of [ED.title, ED.subtitle]) {
            const button = barButton(page, id, 'Formatting');
            await expect(button, `${id}: "Formatting" shows with the focus elsewhere`).toBeVisible();
            const b = await rectOf(box(page, id));
            const f = await rectOf(button);
            expect(b.x + b.width - (f.x + f.width), `${id}: "Formatting" at the box's right end`).toBeLessThan(16);
            expect(f.x, `${id}: "Formatting" in the box's right half`).toBeGreaterThan(b.x + b.width / 2);
        }

        // One line only: Enter and Shift+Enter do nothing (Rule 14).
        await clickEnd(page, ED.title);
        await page.keyboard.type(' one');
        await page.keyboard.press('Enter');
        await page.keyboard.type('two');
        await page.keyboard.press('Shift+Enter');
        await page.keyboard.type('three');
        await expect.poll(() => textOf(page, ED.title)).toBe('Rich text title onetwothree');
        expect(await oneLine(page, ED.title), 'the Title stays on one line').toBe(true);

        // The popup by keyboard (Rules 1, 11).
        await page.keyboard.press('ControlOrMeta+a');
        await expect.poll(() => selected(page, ED.title)).toBe('Rich text title onetwothree');
        await press(page, 'Tab', 'bar:title:Formatting');
        await press(page, 'Enter', 'pop:Bold', 'the popup opens on "Bold"');
        expect(await popups(page)).toEqual([[FORMATTING]]);
        const titleRect = await rectOf(box(page, ED.title));
        const popRect = await rectOf(popup(page));
        expect(popRect.y + popRect.height, 'the popup sits above the Title').toBeLessThanOrEqual(titleRect.y + 4);
        expect(popRect.y + popRect.height, 'just above it').toBeGreaterThan(titleRect.y - 24);
        expect(titleRect.x + titleRect.width - (popRect.x + popRect.width), 'at its right end').toBeLessThan(60);
        expect(popRect.x + popRect.width / 2, 'over its right half').toBeGreaterThan(titleRect.x + titleRect.width / 2);
        await walk(page, 'ArrowRight', [...FORMATTING.slice(1), 'Bold'].map((b) => `pop:${b}`), 'through the popup');
        await press(page, 'ArrowLeft', 'pop:Subscript', 'wrapping back');
        await press(page, 'Home', 'pop:Subscript', 'Home leaves the focus where it is');
        await press(page, 'End', 'pop:Subscript', 'End leaves the focus where it is');
        await walk(page, 'ArrowLeft', ['pop:Superscript', 'pop:Underline']);
        await press(page, 'Enter', 'pop:Underline', 'Enter keeps the focus on "Underline"');
        await expect.poll(() => runs(page, ED.title), {message: 'the title is underlined'}).toEqual([{text: 'Rich text title onetwothree', marks: 'underline'}]);
        expect(await popups(page), 'the popup stays open').toEqual([[FORMATTING]]);

        // Leaving the popup: Escape, Shift+Tab, Tab (Rules 11, 12).
        await press(page, 'Escape', 'bar:title:Formatting');
        await expect.poll(() => popups(page), {message: 'Escape closes the popup'}).toEqual([]);
        await press(page, 'Space', 'pop:Bold', 'Space opens it again');
        expect(await popups(page)).toEqual([[FORMATTING]]);
        await press(page, 'Shift+Tab', 'text:title');
        await expect.poll(() => popups(page), {message: 'Shift+Tab closes the popup'}).toEqual([]);
        await press(page, 'Tab', 'bar:title:Formatting');
        await press(page, 'Enter', 'pop:Bold');
        await press(page, 'Tab', 'text:subtitle', 'Tab moves on to what follows "Formatting"');
        await expect.poll(() => popups(page), {message: 'Tab closes the popup'}).toEqual([]);

        // The keys: Ctrl+I on the selected title (Rule 15).
        await clickInto(page, ED.title);
        await page.keyboard.press('ControlOrMeta+a');
        await expect.poll(() => selected(page, ED.title)).toBe('Rich text title onetwothree');
        await page.keyboard.press('ControlOrMeta+i');
        await expect
            .poll(() => runs(page, ED.title), {message: 'the title is italic as well as underlined'})
            .toEqual([{text: 'Rich text title onetwothree', marks: 'italic+underline'}]);

        // Closing it with the mouse, opened while the Title had the focus (Rules 11, 13).
        await clickInto(page, ED.title);
        await barButton(page, ED.title, 'Formatting').click();
        await expect.poll(() => popups(page)).toEqual([[FORMATTING]]);
        await expect.poll(() => focusAt(page)).toBe('pop:Bold');
        await prefix(page).click();
        await expect.poll(() => popups(page), {message: 'a click on "Prefix" closes the popup clicked open'}).toEqual([]);
        await clickInto(page, ED.title);
        await press(page, 'Tab', 'bar:title:Formatting');
        await press(page, 'Enter', 'pop:Bold');
        expect(await popups(page)).toEqual([[FORMATTING]]);
        await prefix(page).click();
        await expect.poll(() => popups(page), {message: 'a click on "Prefix" closes the popup opened with the keys'}).toEqual([]);

        // Pasted text: two bold paragraphs of the "Abstract" pasted at the end
        // of the Subtitle: one line, joined by a space, no bold (Rule 15a).
        await clickInto(page, ED.abstract);
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.type('first line');
        await page.keyboard.press('Enter');
        await page.keyboard.type('second line');
        await page.keyboard.press('ControlOrMeta+a');
        await barButton(page, ED.abstract, 'Bold').click();
        await expect.poll(() => runs(page, ED.abstract)).toEqual([{text: 'first linesecond line', marks: 'bold'}]);
        await page.keyboard.press('ControlOrMeta+c');
        await clickEnd(page, ED.subtitle);
        await page.keyboard.type(' ');
        await page.keyboard.press('ControlOrMeta+v');
        await expect.poll(() => textOf(page, ED.subtitle)).toBe('Rich text subtitle first line second line');
        expect(await oneLine(page, ED.subtitle), 'the Subtitle stays on one line').toBe(true);
        expect(await runs(page, ED.subtitle), 'the pasted words are not bold').toEqual([{text: 'Rich text subtitle first line second line', marks: ''}]);

        // Saved, and read again after a reload (Rules 14, 15, 15a).
        await saveForm(page);
        await reloadTitleAbstract(page);
        expect(await runs(page, ED.title)).toEqual([{text: 'Rich text title onetwothree', marks: 'italic+underline'}]);
        expect(await oneLine(page, ED.title)).toBe(true);
        expect(await runs(page, ED.subtitle)).toEqual([{text: 'Rich text subtitle first line second line', marks: ''}]);
        expect(await oneLine(page, ED.subtitle)).toBe(true);

        // Control: the Subtitle's own words were never selected for a format:
        // neither italic nor underlined, while the Title beside it is (Rule 11).
        expect(await marksOf(page, ED.subtitle, 'Rich text subtitle')).toBe('');
        expect(await marksOf(page, ED.title, 'Rich text title')).toBe('italic+underline');
    });

    test('S3: links and a placeholder in the "Abstract"', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const sub = await seedMonograph(ompApi, tag, author);
        const page = await managerPage(asUser, manager);
        await openTitleAbstract(page, tag, sub);

        // A link by keyboard: the window's boxes and buttons, the focus in
        // "URL"; Enter inserts the link and returns to the text (Fields; Rule 16).
        await doubleClickWord(page, ED.abstract, 'abstract');
        await press(page, 'Shift+Tab', 'bar:abstract:Bold');
        await walk(page, 'ArrowRight', ['Italic', 'Superscript', 'Subscript', 'Insert/edit link'].map((b) => `bar:abstract:${b}`));
        await page.keyboard.press('Enter');
        expect(await readDialog(page)).toEqual({
            title: 'Insert/Edit Link',
            fields: [
                {label: 'URL', value: ''},
                {label: 'Text to display', value: 'abstract'},
                {label: 'Title', value: ''},
                {label: 'Open link in...', value: 'Current window'},
            ],
            buttons: ['Cancel', 'Save'],
        });
        await expect(urlBox(page), 'the window opens with the focus in "URL"').toBeFocused();
        await page.keyboard.type('/about');
        const openIn = tinyDialog(page).locator('.tox-listbox').first();
        await openIn.click();
        await expect(page.locator('.tox-menu:visible .tox-collection__item')).toHaveText(['Current window', 'New window']);
        await openIn.click();
        await expect(page.locator('.tox-menu:visible')).toHaveCount(0);
        await urlBox(page).click();
        await page.keyboard.press('End');
        await page.keyboard.press('Enter');
        await expect(page.locator('.tox-dialog')).toHaveCount(0);
        await expect.poll(() => focusAt(page), {message: 'the focus is back in the text'}).toBe('text:abstract');
        expect(await links(page, ED.abstract)).toEqual([{text: 'abstract', href: '/about'}]);

        // A link by mouse (Rule 16).
        await doubleClickWord(page, ED.abstract, 'Rich');
        await barButton(page, ED.abstract, 'Insert/edit link').click();
        await expect.poll(() => readDialog(page).then((d) => d.fields[1])).toEqual({label: 'Text to display', value: 'Rich'});
        await urlBox(page).fill('https://example.org/full');
        await closeDialog(page, 'Save');
        expect(await links(page, ED.abstract)).toEqual([
            {text: 'Rich', href: 'https://example.org/full'},
            {text: 'abstract', href: '/about'},
        ]);

        // An empty "URL": the window closes with no message, no link (Fields).
        await doubleClickWord(page, ED.abstract, 'text');
        await barButton(page, ED.abstract, 'Insert/edit link').click();
        await expect.poll(() => readDialog(page).then((d) => d.fields[1])).toEqual({label: 'Text to display', value: 'text'});
        await expect(urlBox(page)).toHaveValue('');
        await closeDialog(page, 'Save');
        await expect(page.locator('.tox-notification, .tox-form__error, .tox-dialog__body [role="alert"]'), 'no message').toHaveCount(0);
        expect(await links(page, ED.abstract), '"text" stays plain words').toEqual([
            {text: 'Rich', href: 'https://example.org/full'},
            {text: 'abstract', href: '/about'},
        ]);
        expect(await textOf(page, ED.abstract)).toBe('Rich text abstract.');

        // A link opened again (Rule 16).
        await clickWord(page, ED.abstract, 'abstract');
        await barButton(page, ED.abstract, 'Insert/edit link').click();
        const again = await readDialog(page);
        expect(again.fields.slice(0, 2)).toEqual([
            {label: 'URL', value: '/about'},
            {label: 'Text to display', value: 'abstract'},
        ]);
        await closeDialog(page, 'Cancel');

        // A placeholder typed by hand stays plain text; Backspace takes the
        // "}" alone (Rule 19a).
        await clickEnd(page, ED.abstract);
        await page.keyboard.type(' Hello {$contextName}');
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. Hello {$contextName}');
        expect(await labels(page, ED.abstract), 'typed, it is no label').toEqual([]);
        await page.keyboard.press('Backspace');
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. Hello {$contextName');
        await page.keyboard.type('}');
        await page.keyboard.type(' there');
        await expect.poll(() => textOf(page, ED.abstract)).toBe('Rich text abstract. Hello {$contextName} there');
        expect(await labels(page, ED.abstract)).toEqual([]);

        // Saved and loaded again: the addresses as typed (Rule 17), the
        // placeholder a grey label in capitals between "Hello" and "there"
        // (Rules 19, 19a).
        await saveForm(page);
        await reloadTitleAbstract(page);
        for (const [word, href] of [['abstract', '/about'], ['Rich', 'https://example.org/full']]) {
            await clickWord(page, ED.abstract, word);
            await barButton(page, ED.abstract, 'Insert/edit link').click();
            await expect.poll(() => readDialog(page).then((d) => d.fields[0]), {message: `"${word}"'s address`}).toEqual({label: 'URL', value: href});
            await closeDialog(page, 'Cancel');
        }
        const [label, ...others] = await labels(page, ED.abstract);
        expect(others, 'one label').toEqual([]);
        expect(label).toEqual({text: '{$contextName}', editable: 'false', capitals: true, grey: true, before: expect.stringMatching(/Hello\s$/), after: expect.stringMatching(/^\sthere/)});

        // One piece: the cursor steps over the label, and Delete takes it
        // whole; saved, "Hello" and "there" have nothing between them (Rule 19).
        const there = await wordPoint(page, ED.abstract, ' there', 'start');
        await page.mouse.click(there.x - 0.5, there.y);
        await expect.poll(() => caretBesideLabel(page, ED.abstract), {message: 'the cursor right after the label'}).toBe('after');
        await page.keyboard.press('ArrowLeft');
        await expect.poll(() => caretBesideLabel(page, ED.abstract), {message: 'one ArrowLeft steps over the label'}).toBe('before');
        await page.keyboard.press('Delete');
        await expect.poll(() => labels(page, ED.abstract), {message: 'Delete takes the label whole'}).toEqual([]);
        expect(await textOf(page, ED.abstract)).toMatch(/Hello\s+there$/);
        await saveForm(page);
        await reloadTitleAbstract(page);
        expect(await labels(page, ED.abstract)).toEqual([]);
        expect(await textOf(page, ED.abstract)).toMatch(/^Rich text abstract\. Hello\s+there$/);

        // Control: the "Abstract"'s bar has "Insert/edit link" and no "Remove
        // link", which is on the older windows' bars only (Fields; Rule 16).
        await expect(barButton(page, ED.abstract, 'Insert/edit link')).toBeVisible();
        await expect(barButton(page, ED.abstract, 'Remove link')).toHaveCount(0);
    });

    test('S4: lists in the "Abstract"', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const sub = await seedMonograph(ompApi, tag, author);
        const page = await managerPage(asUser, manager);
        await openTitleAbstract(page, tag, sub);

        /** The "Abstract"'s blocks: `p:<words>`, `ul[...]`/`ol[...]`, an item's own words then `>` its inner list. */
        const outline = () =>
            page.evaluate((i) => {
                const ser = (n) => {
                    const t = n.tagName.toLowerCase();
                    if (t === 'ul' || t === 'ol') return `${t}[${[...n.children].map(ser).join('|')}]`;
                    if (t === 'li') {
                        const own = [...n.childNodes]
                            .filter((c) => !(c.nodeType === 1 && /^(UL|OL)$/.test(c.tagName)))
                            .map((c) => c.textContent)
                            .join('')
                            .replace(/[ ﻿]/g, ' ')
                            .trim();
                        const inner = [...n.children].filter((c) => /^(UL|OL)$/.test(c.tagName)).map((c) => `>${ser(c)}`);
                        return own + inner.join('');
                    }
                    return `${t}:${n.textContent.replace(/[ ﻿]/g, ' ').trim()}`;
                };
                // @ts-ignore tinymce is the page's global
                return [...window.tinymce.get(i).getBody().children].map(ser);
            }, ED.abstract);

        // Selected paragraphs numbered, and back (Rule 18).
        await clickEnd(page, ED.abstract);
        await page.keyboard.press('Enter');
        await page.keyboard.type('p2');
        await expect.poll(outline).toEqual(['p:Rich text abstract.', 'p:p2']);
        await page.keyboard.press('ControlOrMeta+a');
        await barButton(page, ED.abstract, 'Numbered list').click();
        await expect.poll(outline, {message: 'a two-item numbered list'}).toEqual(['ol[Rich text abstract.|p2]']);
        await page.keyboard.press('ControlOrMeta+a');
        await barButton(page, ED.abstract, 'Numbered list').click();
        await expect.poll(outline, {message: 'paragraphs once more'}).toEqual(['p:Rich text abstract.', 'p:p2']);

        // A list typed; Enter on an empty item ends it (Rule 18).
        await clickWord(page, ED.abstract, 'p2');
        await page.keyboard.press('End');
        await page.keyboard.press('Enter');
        await barButton(page, ED.abstract, 'Bullet list').click();
        await expect.poll(() => focusAt(page)).toBe('text:abstract');
        await page.keyboard.type('one');
        await page.keyboard.press('Enter');
        await page.keyboard.type('two');
        await page.keyboard.press('Enter');
        await page.keyboard.type('three');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Enter');
        await page.keyboard.type('after');
        await expect.poll(outline).toEqual(['p:Rich text abstract.', 'p:p2', 'ul[one|two|three]', 'p:after']);

        // An item moved in with Tab; the focus stays in the box (Rule 18).
        await clickWord(page, ED.abstract, 'three');
        await page.keyboard.press('End');
        await page.keyboard.press('Tab');
        await expect.poll(outline, {message: '"three" moves in under "two"'}).toEqual(['p:Rich text abstract.', 'p:p2', 'ul[one|two>ul[three]]', 'p:after']);
        await expect.poll(() => focusAt(page)).toBe('text:abstract');
        await page.keyboard.type('!');
        await expect.poll(outline).toEqual(['p:Rich text abstract.', 'p:p2', 'ul[one|two>ul[three!]]', 'p:after']);

        // One item back to a paragraph (Rule 18).
        await clickWord(page, ED.abstract, 'one');
        await barButton(page, ED.abstract, 'Bullet list').click();
        await expect.poll(outline, {message: '"one" alone turns back into a paragraph'}).toEqual([
            'p:Rich text abstract.',
            'p:p2',
            'p:one',
            'ul[two>ul[three!]]',
            'p:after',
        ]);

        // Control: Tab in a paragraph leaves the box for "Save" (Rules 1, 18).
        await clickWord(page, ED.abstract, 'after');
        await press(page, 'Tab', 'button:Save', 'Tab moves in a list item only');
        expect(await outline()).toEqual(['p:Rich text abstract.', 'p:p2', 'p:one', 'ul[two>ul[three!]]', 'p:after']);
    });

    test('S5: an older window\'s box: the bar by mouse, links, characters and a tag', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager} = await seedPress(ompApi, tag, {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']});
        const page = await managerPage(asUser, manager);
        // The browser's own questions: none is expected; a page-leave one is let through.
        const asked = [];
        const onDialog = async (dialog) => {
            asked.push(`${dialog.type()}: ${dialog.message()}`);
            if (dialog.type() === 'beforeunload') await dialog.accept();
            else await dialog.dismiss();
        };
        page.on('dialog', onDialog);
        try {
            const nav = new NavigationTab(page, tag);
            await nav.goto();
            await nav.addItem();
            const item = new CustomPageWindow(page);
            await item.titleInput('en').fill('Editor page');
            await item.chooseType('Custom Page');
            await item.pathInput.fill('editor-page');
            const english = item.content('en');
            const french = item.content('fr_CA');
            const id = await english.ready();
            const frId = await french.ready();

            // The bar, and what is not around it (Fields; Rule 24).
            expect(await barNames(page, id)).toEqual(OLDER_BAR);
            await expect(box(page, id).locator('.tox-editor-header')).toBeVisible();
            await expect(box(page, id).locator('.tox-menubar'), 'no menu bar').toHaveCount(0);
            await expect(box(page, id).locator('.tox-statusbar:visible'), 'no status line').toHaveCount(0);
            await expect(box(page, id).locator('.tox-promotion')).toHaveCount(0);
            await expect(page.locator('.tox-notification'), 'no notice about a licence or a key').toHaveCount(0);

            // The empty boxes show their language's name in grey (Rule 27).
            expect(await greyName(page, id)).toEqual({name: 'English', shown: '"English"', greyed: true});
            await english.clickBody();
            await english.expectFocused();
            await expect(await french.frame(), 'the French box shows while the English one has the focus').toBeVisible();
            expect(await greyName(page, frId)).toEqual({name: 'French', shown: '"French"', greyed: true});
            expect(await greyName(page, id), 'the cursor in it, "English" stays').toEqual({name: 'English', shown: '"English"', greyed: true});
            await page.keyboard.type('A');
            await expect.poll(() => greyName(page, id), {message: 'the name goes with the first character'}).toEqual(expect.objectContaining({name: null, shown: 'none'}));
            await page.keyboard.press('Backspace');
            await expect.poll(() => greyName(page, id), {message: 'and comes back when the box is emptied'}).toEqual({name: 'English', shown: '"English"', greyed: true});

            // By mouse: a click on "Bold" keeps the typing in the text (Rule 4).
            await page.keyboard.type('Legacy plain');
            await (await english.barButton('Bold')).click();
            await expect.poll(() => focusAt(page)).toBe('text:content-en');
            await page.keyboard.type(' clicked');
            await expect.poll(() => textOf(page, id)).toBe('Legacy plain clicked');
            expect(await marksOf(page, id, 'clicked')).toBe('bold');
            expect(await marksOf(page, id, 'Legacy plain')).toBe('');

            // Alt+F10 to the bar's first button, then a click on "Italic" (Rules 4, 6).
            await press(page, 'Alt+F10', 'bar:content-en:Copy', 'Alt+F10 reaches the bar');
            await (await english.barButton('Italic')).click();
            await expect.poll(() => focusAt(page)).toBe('text:content-en');
            await page.keyboard.type(' again');
            await expect.poll(() => textOf(page, id)).toBe('Legacy plain clicked again');

            // Escape: back in the text, the window open with the words (Rule 5).
            expect(asked, 'no question from the browser before Escape').toEqual([]);
            await press(page, 'Alt+F10', 'bar:content-en:Copy');
            await press(page, 'Escape', 'text:content-en', 'Escape returns to the text');
            // On a press the Escape also asks the browser's "The data on this
            // form has changed…" question of the window's own close (A1): the
            // question is answered "Cancel" above and left unasserted
            // (PRINCIPLES M3); the window, the words and the typing are read
            // as Rule 5 says.
            if (asked.length) {
                testInfo.annotations.push({type: 'A1', description: `Escape on the older bar asked: ${asked.join(' | ')}`});
                console.log(`[A1] Escape on the older bar asked: ${asked.join(' | ')}`);
                asked.length = 0;
            }
            await expect(item.form, 'the window stays open').toBeVisible();
            await expect.poll(() => textOf(page, id)).toBe('Legacy plain clicked again');
            await page.keyboard.type(' more');
            await expect.poll(() => textOf(page, id)).toBe('Legacy plain clicked again more');
            expect(asked, 'no other question from the browser').toEqual([]);

            // Links, and "Remove link" (Rule 16).
            for (const [word, href] of [['Legacy', '/about'], ['plain', 'https://example.org/about'], ['more', 'https://example.org/more']]) {
                await doubleClickWord(page, id, word);
                await (await english.barButton('Insert/edit link')).click();
                const win = await readDialog(page);
                expect(win.title).toBe('Insert/Edit Link');
                expect(win.fields[1], `"Text to display" holds "${word}"`).toEqual({label: 'Text to display', value: word});
                await urlBox(page).fill(href);
                await closeDialog(page, 'Save');
            }
            expect(await links(page, id)).toEqual([
                {text: 'Legacy', href: '/about'},
                {text: 'plain', href: 'https://example.org/about'},
                {text: 'more', href: 'https://example.org/more'},
            ]);
            await clickWord(page, id, 'more');
            await (await english.barButton('Remove link')).click();
            await expect.poll(() => links(page, id), {message: '"more" is plain words again'}).toEqual([
                {text: 'Legacy', href: '/about'},
                {text: 'plain', href: 'https://example.org/about'},
            ]);

            // Characters as typed, read in "Source code" (Rule 26).
            await clickEnd(page, id);
            await page.keyboard.type(' café – naïve');
            await expect.poll(() => textOf(page, id)).toBe('Legacy plain clicked again more café – naïve');
            const readSource = async () => {
                await (await english.barButton('Source code')).click();
                expect((await readDialog(page)).title).toBe('Source Code');
                const code = await tinyDialog(page).locator('textarea').inputValue();
                await closeDialog(page, 'Cancel');
                return code;
            };
            const source = await readSource();
            expect(source).toContain('café – naïve');
            expect(source).not.toMatch(/&eacute;|&iuml;|&ndash;|&#\d+;/);

            // "Insert Tag" by mouse: the menu, the label, Backspace (Rules 19, 20, 20a).
            await clickEnd(page, id);
            await english.openTagMenu();
            await expect
                .poll(async () => (await english.menuItems().allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()), {message: 'the tags, each with its value'})
                .toEqual(expect.arrayContaining([CONTACT_TAG]));
            const entries = (await english.menuItems().allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
            for (const entry of entries) {
                expect(entry, 'each tag with its value').toMatch(/^.+ \(".*"\)$/);
            }
            await english.chooseMenuItem(CONTACT_TAG);
            await expect.poll(() => labels(page, id)).toEqual([expect.objectContaining({text: CONTACT_TAG, editable: 'false', capitals: true, grey: true})]);
            await english.expectFocused();
            await page.keyboard.press('Backspace');
            await expect.poll(() => labels(page, id), {message: 'Backspace takes the label whole'}).toEqual([]);
            await expect.poll(() => textOf(page, id)).toBe('Legacy plain clicked again more café – naïve');
            await english.openTagMenu();
            await english.chooseMenuItem(CONTACT_TAG);
            await expect.poll(() => labels(page, id)).toEqual([expect.objectContaining({text: CONTACT_TAG, editable: 'false', capitals: true, grey: true})]);

            // Saved, and opened again through the row's "Edit" (Rules 17, 20a, 26).
            const saved = await item.save();
            expect(saved.status).toBe(200);
            await expect(item.form).toBeHidden({timeout: T});
            await nav.editItem('Editor page');
            const reopened = new CustomPageWindow(page);
            const again = reopened.content('en');
            const againId = await again.ready();
            await expect.poll(() => labels(page, againId), {message: 'the tag shows as the label again'}).toEqual([
                expect.objectContaining({text: CONTACT_TAG, editable: 'false', capitals: true, grey: true}),
            ]);
            for (const [word, href] of [['Legacy', '/about'], ['plain', 'https://example.org/about']]) {
                await clickWord(page, againId, word);
                await (await again.barButton('Insert/edit link')).click();
                await expect.poll(() => readDialog(page).then((d) => d.fields[0]), {message: `"${word}"'s address`}).toEqual({label: 'URL', value: href});
                await closeDialog(page, 'Cancel');
            }
            await (await again.barButton('Source code')).click();
            expect((await readDialog(page)).title).toBe('Source Code');
            const sourceAgain = await tinyDialog(page).locator('textarea').inputValue();
            await closeDialog(page, 'Cancel');
            expect(sourceAgain).toContain('café – naïve');
            expect(sourceAgain).not.toMatch(/&eacute;|&iuml;|&ndash;/);

            // Control: "more" is plain words; "Remove link" took its link alone (Rule 16).
            expect(await textOf(page, againId)).toContain('more café');
            expect(await links(page, againId)).toEqual([
                {text: 'Legacy', href: '/about'},
                {text: 'plain', href: 'https://example.org/about'},
            ]);
            expect(asked, 'no question from the browser').toEqual([]);
        } finally {
            page.off('dialog', onDialog);
        }
    });

    test('S6: the editor in French', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager, author} = await seedPress(ompApi, tag, {supportedLocales: ['en', 'fr_CA']});
        const sub = await seedMonograph(ompApi, tag, author);
        const page = await managerPage(asUser, manager);

        // The bars in French (Rule 21).
        await changeLanguage(page, tag, 'fr_CA');
        await openTitleAbstract(page, tag, sub, 'fr_CA');
        for (const name of ['Gras', 'Italique', 'Insérer/modifier lien']) {
            await expect(barButton(page, ED.abstract, name), `"${name}" on the "Abstract"'s bar`).toBeVisible();
        }
        await expect(barButton(page, ED.title, 'Mise en forme')).toBeVisible();
        for (const name of ['Bold', 'Italic', 'Insert/edit link']) {
            await expect(barButton(page, ED.abstract, name), `no English "${name}"`).toHaveCount(0);
        }
        await expect(barButton(page, ED.title, 'Formatting')).toHaveCount(0);

        // The link window in French: its heading, boxes and buttons (Rule 21).
        await doubleClickWord(page, ED.abstract, 'abstract');
        await barButton(page, ED.abstract, 'Insérer/modifier lien').click();
        expect(await readDialog(page)).toEqual({
            title: 'Insérer/modifier lien',
            fields: [
                {label: 'URL', value: ''},
                {label: 'Texte à afficher', value: 'abstract'},
                {label: 'Titre', value: ''},
                {label: 'Ouvrir le lien dans...', value: 'Fenêtre active'},
            ],
            buttons: ['Annuler', 'Enregistrer'],
        });
        await closeDialog(page, 'Annuler');

        // Control: English again, the same buttons in English (Rule 21; Settings bullet 1).
        await changeLanguage(page, tag, 'en');
        await openTitleAbstract(page, tag, sub, 'en');
        for (const name of ['Bold', 'Italic', 'Insert/edit link']) {
            await expect(barButton(page, ED.abstract, name)).toBeVisible();
        }
        await expect(barButton(page, ED.title, 'Formatting')).toBeVisible();
        await expect(barButton(page, ED.abstract, 'Gras')).toHaveCount(0);
        await expect(barButton(page, ED.title, 'Mise en forme')).toHaveCount(0);
    });

    test('S8: "More" on a narrow "Abstract" bar', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const sub = await seedMonograph(ompApi, tag, author);
        const page = await managerPage(asUser, manager);
        const workflow = new WorkflowPage(page, tag);
        const more = barButton(page, ED.abstract, MORE);
        const narrow = () => page.setViewportSize({width: 560, height: 900});
        const wide = () => page.setViewportSize({width: 1280, height: 900});
        await openTitleAbstract(page, tag, sub);
        expect(await barNames(page, ED.abstract), 'at 1280 pixels: seven buttons, no "More"').toEqual(ABSTRACT_BAR);

        // The remembered button moves into "More": the stop goes to the bar's
        // first button, at its left end (on a press "More" alone stays on the
        // bar) (Rules 2a, 8, 9a).
        await clickInto(page, ED.abstract);
        await press(page, 'Shift+Tab', 'bar:abstract:Bold');
        await walk(page, 'ArrowRight', ['Italic', 'Superscript', 'Subscript', 'Insert/edit link'].map((b) => `bar:abstract:${b}`));
        await press(page, 'Tab', 'text:abstract');
        await narrow();
        await expect(more, 'the bar ends with "More"').toBeVisible();
        await expect.poll(() => barNames(page, ED.abstract)).toEqual([MORE]);
        await expect(barButton(page, ED.abstract, 'Insert/edit link'), '"Insert/edit link" has left the bar').toHaveCount(0);
        await expect.poll(() => tabStops(page, ED.abstract), {message: 'the narrow bar keeps exactly one stop, its first button'}).toEqual([MORE]);
        const barRect = await rectOf(box(page, ED.abstract).locator('.tox-toolbar__primary'));
        const moreRect = await rectOf(more);
        expect(moreRect.x - barRect.x, '"More" at the bar\'s left end').toBeLessThan(16);
        await expectTooltip(page, more, MORE);
        // The narrowing has taken the focus out of the text for the workflow
        // panel (A10, unasserted: PRINCIPLES M3); a click at the end of the
        // text puts it back and leaves the remembered button as it was (Rule 4).
        await clickInto(page, ED.abstract);

        // Widened, no key pressed on the narrow bar: the seven buttons back,
        // "More" gone, the stop back on "Insert/edit link" (Rules 2a, 8).
        await wide();
        await expect(more, '"More" goes').toHaveCount(0);
        await expect.poll(() => barNames(page, ED.abstract)).toEqual(ABSTRACT_BAR);
        await press(page, 'Shift+Tab', 'bar:abstract:Insert/edit link', 'the stop back on "Insert/edit link"');

        // The popup by keyboard: under the bar, in its groups, the focus on the
        // first; the arrows within a group, Tab group to group; Escape (Rules
        // 3, 9, 9a). Tab back into the text, narrow again, and a click into
        // the text (A10).
        await press(page, 'Tab', 'text:abstract');
        await narrow();
        await expect(more).toBeVisible();
        await clickInto(page, ED.abstract);
        await expect.poll(() => tabStops(page, ED.abstract), {message: 'the narrow bar keeps exactly one stop'}).toEqual([MORE]);
        await press(page, 'Shift+Tab', `bar:abstract:${MORE}`);
        await press(page, 'End', `bar:abstract:${MORE}`, 'End is "More"');
        await press(page, 'Enter', 'pop:Bold', 'the popup opens on its first button');
        const groups = [['Bold', 'Italic', 'Superscript', 'Subscript'], ['Insert/edit link'], ['Bullet list', 'Numbered list']];
        expect(await popups(page), 'the buttons that left the bar, in their groups').toEqual([groups]);
        const popRect = await rectOf(popup(page));
        const barNow = await rectOf(box(page, ED.abstract).locator('.tox-toolbar__primary'));
        expect(popRect.y, 'the popup opens under the bar').toBeGreaterThanOrEqual(barNow.y + barNow.height - 4);
        await walk(page, 'ArrowRight', ['pop:Italic', 'pop:Superscript', 'pop:Subscript'], 'within the first group');
        await page.keyboard.press('ArrowRight');
        await expect.poll(() => focusAt(page), {message: 'the arrows stay within the group'}).toMatch(/^pop:(Bold|Italic|Superscript|Subscript)$/);
        await press(page, 'Tab', 'pop:Insert/edit link', 'Tab to the next group');
        await press(page, 'ArrowRight', 'pop:Insert/edit link', 'a group of one');
        await press(page, 'Tab', 'pop:Bullet list');
        await press(page, 'ArrowRight', 'pop:Numbered list');
        await press(page, 'Tab', 'pop:Bold', 'from the last group back to the first');
        expect(await popups(page), 'the popup stays open').toEqual([groups]);
        await press(page, 'Escape', `bar:abstract:${MORE}`, 'Escape closes the popup, the focus on "More"');
        await expect.poll(() => popups(page)).toEqual([]);
        await expect(workflow.dialog(), 'the workflow panel stays open').toBeVisible();

        // By mouse: one click opens the popup, a second closes it (Rule 9).
        await more.click();
        await expect.poll(() => popups(page), {message: 'a click on "More" opens the popup'}).toEqual([groups]);
        await more.click();
        await expect.poll(() => popups(page), {message: 'a second click closes it'}).toEqual([]);

        // A button in the popup: Space on "More", Tab to "Insert/edit link",
        // Enter opens the link window (Rules 2, 9, 9a, 16).
        await clickInto(page, ED.abstract);
        await press(page, 'Shift+Tab', `bar:abstract:${MORE}`, 'the button last reached with the keys');
        await press(page, 'Space', 'pop:Bold');
        expect(await popups(page)).toEqual([groups]);
        await press(page, 'Tab', 'pop:Insert/edit link');
        await page.keyboard.press('Enter');
        expect((await readDialog(page)).title).toBe('Insert/Edit Link');
        await closeDialog(page, 'Cancel');

        // Control: at 1280 pixels the stop is "Bold", the bar's first button,
        // not "Insert/edit link": the button last reached with the keys was
        // the narrow bar's "More", which has gone. End is "Numbered list",
        // and no "More" (Rules 2a, 3, 8).
        await wide();
        await expect(more).toHaveCount(0);
        await clickInto(page, ED.abstract);
        await press(page, 'Shift+Tab', 'bar:abstract:Bold', 'the stop handed to the first button');
        await press(page, 'End', 'bar:abstract:Numbered list');
        expect(await barNames(page, ED.abstract)).toEqual(ABSTRACT_BAR);
    });
});
