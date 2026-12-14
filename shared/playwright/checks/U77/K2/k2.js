// U77 claim check, chunk K2 — the older windows, links and lists (docs/specs/U77-the-rich-text-editor.md:
// Fields, Rules 16–18, 20, 27, Settings bullets 3–4, register A1, A2, A5).
//
// One entry script; nothing else is read or needed. Run per app, twice (r1, r2), under the slot's lock:
//   PROBE_FEATURE=U77 PROBE_AGENT=ccU77K2 PROBE_RUN=r1 PROBE_NOTES_FEATURE=U77 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U77/K2/k2.js
// PART=<list> narrows the legs (default: all of them, in this order):
//   bars      the bars of the newer forms: "Title & Abstract" (with the Title's "Formatting" popup), Settings ›
//             Journal (Press, Server) / Workflow / Website texts, "Add Highlight", the submission wizard's first
//             page (as the author), a tooltip on hover
//   links     "Title & Abstract"'s "Abstract": the link window by mouse and by keyboard, an empty "URL", "/about",
//             a full address and a placeholder address, the window on a link, "Save", reload (Rules 16, 17)
//   a2new     A2's newer-form control: a button clicked while another button has the focus
//   lists     "Bullet list" / "Numbered list" in the "Abstract", Tab in a list item, the panel left unsaved (Rule 18)
//   emails    Settings › Workflow › "Emails": the initial-decline template's body, five link addresses saved and
//             reopened; then the decision wizard's letter (decision 8) and the author's email (Rule 17, A5)
//   older     the "Custom Page" item window: its bar, the Tab key from "Path", the arrows, Alt+F10, "Insert Tag" by
//             keyboard and mouse, links and "Remove link", "Save", "Edit", "Source code", the window closed
//             unsaved (Rules 1, 16, 17, 20; A1; Settings bullet 3)
//   a2old     A2 in the "Custom Page" window: Shift+Tab or Alt+F10 to a button, a click on "Bold", typing
//   block     a custom block's "Content" (short bar, "No tags are available.")
//   issue     {OJS} "Create Issue"'s "Description"
//   reviewer  {OJS OMP} "Email Reviewer"'s message
//   chapter   {OMP} "Add Chapter"'s "Abstract"
//   french    the interface in French: the "Custom Page" bar's names and "Insert Tag", a block's tag menu (A6)
//   rule27    a journal with English and French under "Forms": the grey language name in an empty older box
//   plugins   Settings › Website › "Plugins", the "TinyMCE Plugin" row, as the manager and as admin
// Seeds per run: scratch context A (en + fr_CA interface, Custom Block Manager on; manager, author, reviewer;
// submissions S1 "Title & Abstract", S2 the decline, S3 {OJS OMP} in review) and context B (en + fr_CA forms).
// No assertions: facts go to k2-<leg>-<run>-<app>.json, screens to u77k2-*.json/png.
const {forEachApp, launch, signIn, switchLanguage, screen, shot, record, loc, idle, tag, waitForSave, outFile} = require('../../../probe');

const ALL = ['bars', 'links', 'a2new', 'lists', 'emails', 'older', 'a2old', 'block', 'issue', 'reviewer', 'chapter', 'french', 'rule27', 'plugins'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const TO = 30_000;
const pause = (page, ms = 250) => page.waitForTimeout(ms);
const flat = (s, n = 3000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// `open: true` for a screen with a menu open: a full-page shot resizes the page, which closes the component's
// menus, so the picture is of the window only.
async function snap(page, name, extra, {open = false} = {}) {
    let s;
    try {
        s = await screen(page);
    } catch (e) {
        s = {url: page.url(), error: flat(e.message, 300)};
    }
    if (extra) s.extra = extra;
    record(`u77k2-${name}`, s);
    if (open) await page.screenshot({path: outFile(`u77k2-${name}.png`)}).catch(() => {});
    else await shot(page, `u77k2-${name}`).catch(() => {});
    return s;
}

// Where the focus is, in words.
const focusAt = (page) =>
    page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return 'none';
        if (el.tagName === 'IFRAME') return `content:${el.id.replace(/_ifr$/, '')}`;
        if (el === document.body) return 'body';
        const name = el.getAttribute('aria-label') || el.getAttribute('title') || (el.innerText || '').trim().slice(0, 40) || el.name || el.id;
        const lab = el.id && document.querySelector(`label[for="${el.id}"]`);
        const where = el.closest('.tox-dialog')
            ? ' [dialog]'
            : el.closest('.tox-menu')
              ? ' [menu]'
              : el.closest('.tox-tinymce-aux')
                ? ' [popup]'
                : el.closest('.tox-toolbar__primary, .tox-toolbar')
                  ? ' [toolbar]'
                  : '';
        return `${el.tagName.toLowerCase()}:${name}${lab ? ` (label ${lab.innerText.trim()})` : ''}${where} tabindex=${el.getAttribute('tabindex')}`;
    });

const press = async (page, key, n = 1) => {
    const seq = [];
    for (let i = 0; i < n; i++) {
        await page.keyboard.press(key);
        await pause(page, 200);
        seq.push(await focusAt(page));
    }
    return n === 1 ? seq[0] : seq;
};

// Every editor's bar: its groups of buttons by accessible name, tooltips (title), tab stops, menubar/statusbar.
const bars = (page, only) =>
    page.evaluate((only) => {
        return [...document.querySelectorAll('.tox-tinymce')]
            .filter((c) => !c.classList.contains('tox-tinymce-inline') && !c.closest('.tox-tinymce-aux'))
            .map((c) => {
                const iframe = c.querySelector('iframe');
                const editor = iframe ? iframe.id.replace(/_ifr$/, '') : null;
                const tb = c.querySelector('.tox-toolbar__primary') || c.querySelector('.tox-toolbar');
                const btns = tb ? [...tb.querySelectorAll('.tox-tbtn, .tox-split-button')] : [];
                const name = (b) => b.getAttribute('aria-label') || b.innerText.trim();
                return {
                    editor,
                    visible: c.getClientRects().length > 0,
                    menubar: !!c.querySelector('.tox-menubar'),
                    statusbar: !!c.querySelector('.tox-statusbar'),
                    role: tb && tb.getAttribute('role'),
                    groups: tb ? [...tb.querySelectorAll('.tox-toolbar__group')].map((g) => [...g.querySelectorAll('.tox-tbtn, .tox-split-button')].map(name)) : [],
                    shown: btns.map((b) => (b.innerText || '').trim()).filter(Boolean),
                    titles: btns.map((b) => b.getAttribute('title')),
                    tabindex: btns.map((b) => `${name(b)}=${b.getAttribute('tabindex')}`),
                    tabStops: btns.filter((b) => b.getAttribute('tabindex') === '0').length,
                    disabled: btns.filter((b) => b.getAttribute('aria-disabled') === 'true' || b.disabled).map(name),
                };
            })
            .filter((b) => !only || (b.editor && new RegExp(only).test(b.editor)));
    }, only || null);

const popupOpen = (page) =>
    page.evaluate(() => {
        const o = [...document.querySelectorAll('.tox-toolbar__overflow, .tox-pop')].filter((e) => e.getClientRects().length);
        return o.length ? o.map((e) => [...e.querySelectorAll('.tox-tbtn')].map((b) => b.getAttribute('aria-label'))) : false;
    });

const content = (page, id) => page.evaluate((i) => window.tinymce.get(i).getContent(), id);
const editorReady = (page, id) =>
    page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: 60_000});
const frameBody = (page, id) => page.frameLocator(`[id="${id}_ifr"]`).locator('body');
const container = (page, id) => page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)}).first();
const barButton = (page, id, name) => container(page, id).getByRole('button', {name, exact: true});

// The open TinyMCE dialog, read.
const readDialog = (page) =>
    page.evaluate(() => {
        const d = [...document.querySelectorAll('.tox-dialog')].filter((e) => e.getClientRects().length).pop();
        if (!d) return null;
        const fields = [...d.querySelectorAll('.tox-form__group')].map((g) => {
            const label = g.querySelector('label');
            const input = g.querySelector('input, textarea');
            const listbox = g.querySelector('.tox-listbox');
            return {
                label: label && label.innerText.trim(),
                value: input ? input.value : listbox ? listbox.innerText.trim() : null,
                required: input ? input.required || input.getAttribute('aria-required') : null,
            };
        });
        return {
            title: (d.querySelector('.tox-dialog__title') || {}).innerText,
            fields,
            buttons: [...d.querySelectorAll('.tox-dialog__footer button')].map((b) => b.innerText.trim()),
            errors: [...d.querySelectorAll('.tox-form__error, .tox-notification, [role=alert]')].map((e) => e.innerText.trim()),
        };
    });
const dialog = (page) => page.locator('.tox-dialog:visible').last();
const dialogField = (page, label) => dialog(page).locator('.tox-form__group').filter({has: page.locator('label', {hasText: new RegExp(`^${label}$`)})}).locator('input, textarea').first();

// Type a word at the end of the editor's text (on a new line when `line`) and select it.
async function typeAndSelect(page, id, word, {line = false} = {}) {
    await frameBody(page, id).click();
    await page.keyboard.press('ControlOrMeta+End');
    // a word typed right after a link joins the link: step out of it with a plain word first
    if (line) await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type(' plain ');
    await page.keyboard.type(word);
    await page.keyboard.press('ControlOrMeta+Shift+ArrowLeft');
    await pause(page, 150);
}

// Link the selected words by mouse: "Insert/edit link", the URL typed, "Save" (or Enter in "URL").
async function linkByMouse(page, id, url, {enter = false} = {}) {
    await barButton(page, id, 'Insert/edit link').click();
    await dialog(page).waitFor({timeout: TO});
    await pause(page, 300);
    const opened = {window: await readDialog(page), focus: await focusAt(page)};
    await dialogField(page, 'URL').click();
    await page.keyboard.type(url);
    if (enter) await page.keyboard.press('Enter');
    else await dialog(page).getByRole('button', {name: 'Save', exact: true}).click();
    await pause(page, 500);
    return {...opened, closed: !(await readDialog(page)), focusAfter: await focusAt(page)};
}

// An open menu's items once its entries have arrived (the "Insert Tag" menu fills by a callback: a loading entry
// with no words shows first): words, greyed state, class.
async function menuItems(page) {
    const menu = page.locator('.tox-menu:visible').last();
    await menu.waitFor({timeout: TO});
    for (let i = 0; i < 40; i++) {
        const t = await menu.locator('.tox-collection__item').evaluateAll((els) => els.map((e) => e.textContent.trim()));
        if (t.length && t.every(Boolean)) break;
        await pause(page, 150);
    }
    return menu.locator('.tox-collection__item').evaluateAll((els) =>
        els.map((e) => ({text: e.textContent.replace(/\s+/g, ' ').trim(), role: e.getAttribute('role'), disabled: e.getAttribute('aria-disabled'), greyed: e.classList.contains('tox-collection__item--state-disabled'), color: getComputedStyle(e).color})),
    );
}

// The grey language name of an empty older box: pkp-lib's `span.mcePlaceholder` beside the editor, and the
// component's own placeholder on the text (`data-mce-placeholder`, drawn by CSS while the text is empty).
const greyName = (page, id) =>
    page.evaluate((i) => {
        const spans = [...document.querySelectorAll('.mcePlaceholder')].map((p) => ({id: p.id, text: p.textContent, shown: p.getClientRects().length > 0}));
        const ed = window.tinymce.get(i);
        const body = ed && ed.getBody();
        const before = body ? body.ownerDocument.defaultView.getComputedStyle(body, '::before') : null;
        return {
            spans,
            attr: body && body.getAttribute('data-mce-placeholder'),
            empty: body && body.getAttribute('aria-placeholder'),
            beforeContent: before && before.content,
            beforeColor: before && before.color,
            hasEmptyClass: body && body.classList.contains('mce-content-body') && body.hasAttribute('data-mce-placeholder'),
        };
    }, id);

// The links of an editor's text (href and words).
const links = (page, id) =>
    page.evaluate((i) => [...window.tinymce.get(i).getBody().querySelectorAll('a')].map((a) => ({text: a.textContent, href: a.getAttribute('href')})), id);

forEachApp(async (app) => {
    const run = process.env.PROBE_RUN || 'r0';
    const want = (p) => PARTS.includes(p);
    const A = tag('u77k2a');
    const B = tag('u77k2b');
    const U = {mgr: `${A}mgr`, au: `${A}au`, rv: `${A}rv`, mgrB: `${B}mgr`};
    const hasReview = app.name !== 'ops';
    const seedA = await app.api.createContext({
        tag: A,
        context: {supportedLocales: ['en', 'fr_CA']},
        plugins: {customblockmanagerplugin: {enabled: true}},
        users: [
            {username: U.mgr, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
            {username: U.au, roles: ['author'], givenName: 'Ann', familyName: 'Author'},
            ...(hasReview ? [{username: U.rv, roles: ['externalReviewer'], givenName: 'Rae', familyName: 'Reviewer'}] : []),
        ],
    });
    const S1 = await app.api.createSubmission({tag: A, context: A, submitter: U.au, title: 'K2 links and lists', abstract: 'Seeded abstract words.'});
    const S2 = await app.api.createSubmission({tag: A, context: A, submitter: U.au, title: 'K2 decline letter', abstract: 'Declined abstract.'});
    const S3 = hasReview
        ? await app.api.createSubmission({
              tag: A,
              context: A,
              submitter: U.au,
              title: 'K2 in review',
              abstract: 'Review abstract.',
              decisions: ['sendExternalReview'],
              reviewRounds: [{reviewers: [{username: U.rv}]}],
          })
        : null;
    await app.api.createContext({
        tag: B,
        context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        users: [{username: U.mgrB, roles: ['manager'], givenName: 'Max', familyName: 'Manager'}],
    });
    record(`k2-seed-${run}`, {A, B, U, S1: {id: S1.submissionId, pub: S1.publicationId}, S2: S2.submissionId, S3: S3 && S3.submissionId, seedA: Object.keys(seedA || {})});

    const {page, close} = await launch(app);
    const dialogsSeen = [];
    page.on('dialog', async (d) => {
        dialogsSeen.push({type: d.type(), message: d.message(), at: page.url()});
        await d.accept().catch(() => {});
    });
    const ctx = (cp, p) => app.url(`/index.php/${cp}${p}`);
    const taUrl = (sub) => ctx(A, `/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_${sub.publicationId}_titleAbstract`);
    const openTA = async (sub = S1) => {
        await page.goto('about:blank');
        await page.goto(taUrl(sub));
        await page.waitForFunction(() => window.tinymce && window.tinymce.get().length >= 3 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000});
        await idle(page);
        await pause(page, 800);
        const ids = await page.evaluate(() => window.tinymce.get().map((e) => e.id));
        return {abs: ids.find((i) => /abstract-control/.test(i)), title: ids.find((i) => /-title-control/.test(i)), subtitle: ids.find((i) => /subtitle-control/.test(i)), ids};
    };
    const leg = async (name, fn) => {
        if (!want(name)) return;
        const facts = {leg: name, run};
        try {
            await fn(facts);
        } catch (e) {
            facts.error = flat(e.message, 800);
            await snap(page, `${name}-error`).catch(() => {});
        }
        facts.dialogs = dialogsSeen.splice(0);
        record(`k2-${name}-${run}`, facts);
    };
    const openCustomPage = async (cp, {locale = '', french = false} = {}) => {
        const {NavigationTab} = require('../../../pages/NavigationChromePages');
        await page.goto('about:blank');
        const nav = new NavigationTab(page, cp, {locale});
        if (french) nav.addItemLink = page.locator('a[id*="addNavigationMenuItem"]').first();
        await nav.goto();
        const win = await nav.addItem();
        await win.typeSelect.selectOption({value: 'NMI_TYPE_CUSTOM'});
        await pause(page, 800);
        const ta = win.form.locator('textarea[name="content[en]"]');
        await ta.waitFor({state: 'attached', timeout: TO});
        const id = await ta.getAttribute('id');
        await editorReady(page, id);
        await pause(page, 500);
        return {nav, win, id};
    };

    try {
        await signIn(page, U.mgr, {contextPath: A});

        // ── bars ─────────────────────────────────────────────────────────────────────────────────
        await leg('bars', async (F) => {
            const ids = await openTA();
            F.ta = await bars(page);
            await snap(page, 'ta');
            // the Title's "Formatting" by mouse: the popup's buttons
            await barButton(page, ids.title, 'Formatting').click();
            await pause(page, 500);
            F.formattingPopup = await popupOpen(page);
            await snap(page, 'ta-formatting');
            await frameBody(page, ids.abs).click();
            await pause(page, 300);
            // a tooltip, on hover
            await barButton(page, ids.abs, 'Bold').hover();
            await pause(page, 1200);
            F.tooltipBold = await page.locator('.tox-tooltip:visible, [role="tooltip"]:visible').allInnerTexts().catch(() => []);
            await barButton(page, ids.abs, 'Insert/edit link').hover();
            await pause(page, 1200);
            F.tooltipLink = await page.locator('.tox-tooltip:visible, [role="tooltip"]:visible').allInnerTexts().catch(() => []);
            await loc(page, 'T&A: the Abstract bar\'s "Insert/edit link"', barButton(page, ids.abs, 'Insert/edit link'));
            await loc(page, 'T&A: the Title\'s "Formatting"', barButton(page, ids.title, 'Formatting'));
            // Settings texts
            for (const [key, p] of [['context', '/en/management/settings/context'], ['workflow', '/en/management/settings/workflow'], ['website', '/en/management/settings/website']]) {
                await page.goto('about:blank');
                await page.goto(ctx(A, p));
                await idle(page);
                await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000}).catch(() => {});
                await pause(page, 800);
                F[`settings-${key}`] = (await bars(page)).map((b) => ({editor: b.editor, groups: b.groups}));
                await snap(page, `settings-${key}`);
            }
            // "Add Highlight"
            const {HighlightsTab} = require('../../../../../apps/ojs/playwright/pages/HighlightsPages.js');
            await page.goto('about:blank');
            const hl = new HighlightsTab(page, A);
            await page.goto(ctx(A, '/en/management/settings/website'));
            await page.locator('#setup-button').first().click();
            await hl.sideTab('en').click();
            await hl.panel().waitFor({timeout: TO});
            await hl.addButton().click();
            await page.getByRole('dialog', {name: 'Add Highlight'}).waitFor({timeout: TO});
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().some((e) => /highlight-title/.test(e.id) && e.initialized), null, {timeout: 60_000});
            await pause(page, 600);
            F.highlight = await bars(page, 'highlight-');
            await snap(page, 'highlight-add');
            await page.getByRole('dialog', {name: 'Add Highlight'}).getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
            await pause(page, 800);
            // the submission wizard's first page, as the author
            await signIn(page, U.au, {contextPath: A});
            await page.goto(ctx(A, '/en/submission'));
            await idle(page);
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000}).catch(() => {});
            await pause(page, 600);
            F.wizardStart = await bars(page);
            const wt = F.wizardStart.find((b) => /title/i.test(b.editor || ''));
            if (wt) {
                await barButton(page, wt.editor, 'Formatting').click().catch((e) => (F.wizardFormattingError = flat(e.message, 200)));
                await pause(page, 500);
                F.wizardFormattingPopup = await popupOpen(page);
            }
            await snap(page, 'wizard-start-author');
            await signIn(page, U.mgr, {contextPath: A});
        });

        // ── links (Rules 16, 17 on "Title & Abstract") ─────────────────────────────────────────────
        await leg('links', async (F) => {
            const {abs} = await openTA();
            F.abs = abs;
            // td9: an empty "URL", "Save"
            await typeAndSelect(page, abs, 'alpha');
            await barButton(page, abs, 'Insert/edit link').click();
            await dialog(page).waitFor({timeout: TO});
            await pause(page, 400);
            F.mouseOpen = {window: await readDialog(page), focus: await focusAt(page)};
            await snap(page, 'ta-linkwin');
            // "Open link in...": its choices
            const lb = dialog(page).locator('.tox-listbox').first();
            if (await lb.count()) {
                await lb.click();
                await pause(page, 300);
                F.openLinkIn = await page.locator('.tox-menu:visible .tox-collection__item').allInnerTexts();
                await lb.click();
                await pause(page, 300);
            }
            await dialog(page).getByRole('button', {name: 'Save', exact: true}).click();
            await pause(page, 700);
            F.emptyUrlSave = {window: await readDialog(page), content: await content(page, abs), focus: await focusAt(page)};
            await snap(page, 'ta-linkwin-emptyurl');
            if (F.emptyUrlSave.window) await dialog(page).getByRole('button', {name: 'Cancel', exact: true}).click();
            // by keyboard: Shift+Tab to the bar, the arrows to "Insert/edit link", Enter
            await typeAndSelect(page, abs, 'beta', {line: true});
            const K = (F.keyboard = {steps: []});
            K.steps.push(await press(page, 'Shift+Tab'));
            for (let i = 0; i < 8 && !/Insert\/edit link/.test(K.steps[K.steps.length - 1]); i++) K.steps.push(await press(page, 'ArrowRight'));
            K.enter = await press(page, 'Enter');
            await dialog(page).waitFor({timeout: TO}).catch(() => {});
            await pause(page, 300);
            K.window = await readDialog(page);
            K.focus = await focusAt(page);
            await page.keyboard.type('https://example.org/full');
            K.enterInUrl = await press(page, 'Enter');
            await pause(page, 400);
            K.closed = !(await readDialog(page));
            K.focusAfter = await focusAt(page);
            // by mouse, "/about", "Save"
            await typeAndSelect(page, abs, 'gamma', {line: true});
            F.short = await linkByMouse(page, abs, '/about');
            // a placeholder address in a newer form's box
            await typeAndSelect(page, abs, 'delta', {line: true});
            F.placeholder = await linkByMouse(page, abs, 'https://doi.org/{$submissionDoi}');
            F.linksBeforeSave = await links(page, abs);
            // td7: on a link, the same button
            await frameBody(page, abs).locator('a', {hasText: 'gamma'}).click();
            await barButton(page, abs, 'Insert/edit link').click();
            await dialog(page).waitFor({timeout: TO});
            await pause(page, 300);
            F.onLink = await readDialog(page);
            await snap(page, 'ta-linkwin-onlink');
            await dialog(page).getByRole('button', {name: 'Cancel', exact: true}).click();
            F.removeLinkOnNewerBar = await barButton(page, abs, 'Remove link').count();
            // the form's "Save", then a reload
            const saved = waitForSave(page, '/publications/', {method: 'PUT'});
            await page.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).last().click();
            const r = await saved.catch((e) => ({status: () => `none: ${flat(e.message, 100)}`}));
            F.saveStatus = typeof r.status === 'function' ? r.status() : r;
            await pause(page, 800);
            F.linksAfterSaveSamePage = await links(page, abs);
            await snap(page, 'ta-links-saved');
            const again = await openTA();
            F.linksAfterReload = await links(page, again.abs);
            await frameBody(page, again.abs).locator('a', {hasText: 'gamma'}).click();
            await barButton(page, again.abs, 'Insert/edit link').click();
            await dialog(page).waitFor({timeout: TO});
            await pause(page, 300);
            F.onLinkAfterReload = await readDialog(page);
            await snap(page, 'ta-linkwin-reloaded');
            await dialog(page).getByRole('button', {name: 'Cancel', exact: true}).click();
            await loc(page, 'link window: "URL"', dialogField(page, 'URL'));
        });

        // ── A2, the newer forms' control ──────────────────────────────────────────────────────────
        await leg('a2new', async (F) => {
            const {abs} = await openTA(S2);
            await frameBody(page, abs).click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.press('Enter');
            await page.keyboard.type('Newer plain');
            F.shiftTab = await press(page, 'Shift+Tab');
            F.right = await press(page, 'ArrowRight');
            await barButton(page, abs, 'Bold').click();
            await pause(page, 300);
            F.afterClick = await focusAt(page);
            await page.keyboard.type(' clicked');
            await pause(page, 300);
            F.content = await content(page, abs);
            await snap(page, 'ta-a2');
        });

        // ── lists (Rule 18) ──────────────────────────────────────────────────────────────────────
        await leg('lists', async (F) => {
            const {abs} = await openTA(S2);
            await frameBody(page, abs).click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.press('Delete');
            await barButton(page, abs, 'Bullet list').click();
            await pause(page, 300);
            F.focusAfterButton = await focusAt(page);
            await page.keyboard.type('one');
            await page.keyboard.press('Enter');
            await page.keyboard.type('two');
            await page.keyboard.press('Enter');
            await page.keyboard.press('Enter');
            await page.keyboard.type('after');
            await pause(page, 300);
            F.list = await content(page, abs);
            await snap(page, 'ta-list');
            // the same button with the cursor in the first item, then with the whole list selected
            await frameBody(page, abs).click();
            await page.keyboard.press('ControlOrMeta+Home');
            await barButton(page, abs, 'Bullet list').click();
            await pause(page, 300);
            F.unlistFirst = await content(page, abs);
            await frameBody(page, abs).click();
            await page.keyboard.press('ControlOrMeta+Home');
            await barButton(page, abs, 'Bullet list').click();
            await pause(page, 200);
            F.relist = await content(page, abs);
            await page.keyboard.press('ControlOrMeta+a');
            await barButton(page, abs, 'Bullet list').click();
            await pause(page, 300);
            F.unlistAll = await content(page, abs);
            // a fresh list again, then Tab inside "two"
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.press('Delete');
            await barButton(page, abs, 'Bullet list').click();
            await page.keyboard.type('one');
            await page.keyboard.press('Enter');
            await page.keyboard.type('two');
            await pause(page, 200);
            await frameBody(page, abs).locator('li', {hasText: 'two'}).click();
            await page.keyboard.press('End');
            F.tabInItem = await press(page, 'Tab');
            F.afterTab = await content(page, abs);
            // back into the text, "Bullet list" on "one"
            await frameBody(page, abs).locator('li', {hasText: /^one/}).first().click();
            await barButton(page, abs, 'Bullet list').click();
            await pause(page, 300);
            F.unlist = await content(page, abs);
            // selected paragraphs, "Numbered list"
            await frameBody(page, abs).click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.press('Delete');
            await page.keyboard.type('p1');
            await page.keyboard.press('Enter');
            await page.keyboard.type('p2');
            await page.keyboard.press('ControlOrMeta+a');
            await barButton(page, abs, 'Numbered list').click();
            await pause(page, 300);
            F.numbered = await content(page, abs);
            // Enter on an empty numbered item
            await frameBody(page, abs).click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.press('Enter');
            await page.keyboard.press('Enter');
            await page.keyboard.type('plain');
            F.numberedEnded = await content(page, abs);
            await snap(page, 'ta-numbered');
            // leave the panel's page with the text changed and unsaved: the side menu's "Contributors"
            const before = dialogsSeen.length;
            const contrib = page.getByRole('dialog').getByRole('link', {name: 'Contributors', exact: true}).or(page.getByRole('dialog').getByRole('button', {name: 'Contributors', exact: true})).first();
            await contrib.click().catch((e) => (F.leaveError = flat(e.message, 200)));
            await pause(page, 2500);
            await idle(page);
            F.leaveDialogs = dialogsSeen.slice(before);
            F.leave = await snap(page, 'ta-left-unsaved').then((s) => ({url: s.url, dialog: flat(s.text && s.text.dialog, 400), notices: s.notices}));
            const back = await openTA(S2);
            F.abstractAfterReturn = await content(page, back.abs);
        });

        // ── emails: Rule 17 / A5 in "Edit Template", then the decision's letter and the email ──────
        await leg('emails', async (F) => {
            const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
            const name = app.name === 'ops' ? 'Submission Declined' : 'Submission Declined (Pre-Review)';
            const me = new ManageEmailsPage(page, A);
            await page.goto('about:blank');
            await me.goto();
            let opened = await me.openEmail(name);
            F.kind = opened.kind;
            let form = opened.window;
            if (opened.kind === 'several') {
                F.rows = await me.templateRowsRead(opened.window);
                form = await me.openTemplate(opened.window, F.rows[0].name);
            }
            const id = me.bodyId('en');
            F.bar = await bars(page, id);
            await snap(page, 'email-template');
            const urls = [
                ['doiword', 'https://doi.org/{$submissionDoi}'],
                ['idword', 'https://example.org/sub/{$submissionId}'],
                ['bareword', '{$submissionId}'],
                ['shortword', '/about'],
                ['fullword', 'https://example.org/about'],
            ];
            F.inserted = [];
            for (const [w, u] of urls) {
                await typeAndSelect(page, id, w, {line: true});
                F.inserted.push({w, u, ...(await linkByMouse(page, id, u))});
            }
            F.linksSamePage = await links(page, id);
            const {status, sawSaved} = await me.pressTemplateSave();
            F.saveStatus = status;
            F.sawSaved = await sawSaved();
            await pause(page, 1500);
            await page.goto('about:blank');
            await me.goto();
            opened = await me.openEmail(name);
            if (opened.kind === 'several') await me.openTemplate(opened.window, F.rows[0].name);
            await editorReady(page, id);
            F.linksReopened = await links(page, id);
            await frameBody(page, id).locator('a', {hasText: 'doiword'}).click();
            await barButton(page, id, 'Insert/edit link').click();
            await dialog(page).waitFor({timeout: TO});
            await pause(page, 300);
            F.doiWindowReopened = await readDialog(page);
            await snap(page, 'email-template-reopened');
            await dialog(page).getByRole('button', {name: 'Cancel', exact: true}).click();
            // the decision's letter (decision 8, the initial decline) and the email it sends
            await page.goto('about:blank');
            await page.goto(ctx(A, `/en/decision/record/${S2.submissionId}?decision=8`));
            await idle(page);
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000});
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: TO}).catch(() => {});
            await pause(page, 1500);
            const cid = await page.evaluate(() => window.tinymce.get().map((e) => e.id).find((i) => /body|email/i.test(i)) || window.tinymce.get()[0].id);
            F.composerId = cid;
            F.composerBar = await bars(page, cid.replace(/[-[\]{}()*+?.,\\^$|#]/g, '\\$&'));
            F.composerLinks = await links(page, cid);
            await snap(page, 'decision-letter');
            const since = new Date();
            const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
            await rec.click();
            await pause(page, 2500);
            await idle(page);
            await snap(page, 'decision-recorded');
            try {
                const m = await app.mail.find({to: `${U.au}@mail.test`, since, timeoutMs: 30_000});
                const full = await app.mail.fullMessage(m.ID);
                F.mail = {subject: m.Subject, links: [...String(full.HTML || '').matchAll(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)</g)].map((x) => ({href: x[1], text: x[2]}))};
            } catch (e) {
                F.mailError = flat(e.message, 300);
            }
        });

        // ── older: the "Custom Page" window ──────────────────────────────────────────────────────
        await leg('older', async (F) => {
            let {win, id, nav} = await openCustomPage(A);
            F.id = id;
            F.bar = await bars(page, id);
            F.scripts = await page.evaluate(() => ({
                minified: [...document.scripts].map((s) => s.src).filter((s) => /pkp\.min\.js/.test(s)),
                libpkpjs: [...document.scripts].map((s) => s.src).filter((s) => /lib\/pkp\/js\//.test(s)).length,
                pattern: typeof (window.$ && $.pkp && $.pkp.controllers.SiteHandler.prototype.applyToolbarKeyboardPattern),
            }));
            F.placeholderSingleLanguage = await greyName(page, id);
            await snap(page, 'cp-window');
            await loc(page, 'Custom Page: the "Content" bar', container(page, id));
            await barButton(page, id, 'Bold').hover();
            await pause(page, 1200);
            F.tooltipBold = await page.locator('.tox-tooltip:visible, [role="tooltip"]:visible').allInnerTexts().catch(() => []);
            // Tab from "Path", then back
            await win.pathInput.focus();
            F.fromPath = await press(page, 'Tab', 3);
            F.shiftBack = await press(page, 'Shift+Tab', 3);
            // on the bar: Shift+Tab from the text, Home, arrows, End
            await frameBody(page, id).click();
            await page.keyboard.type('Legacy words');
            F.kb = {};
            F.kb.shiftTabFromText = await press(page, 'Shift+Tab');
            F.kb.home = await press(page, 'Home');
            F.kb.right = await press(page, 'ArrowRight', 3);
            F.kb.end = await press(page, 'End');
            F.kb.left = await press(page, 'ArrowLeft');
            // Alt+F10 from the text
            await frameBody(page, id).click();
            F.alt = {};
            F.alt.altF10 = await press(page, 'Alt+F10');
            F.alt.right = await press(page, 'ArrowRight', 3);
            F.alt.tab = await press(page, 'Tab', 2);
            F.alt.shiftTab = await press(page, 'Shift+Tab');
            F.alt.end = await press(page, 'End');
            F.alt.home = await press(page, 'Home');
            // "Insert Tag" by keyboard: back on the bar, End, Enter
            await frameBody(page, id).click();
            await page.keyboard.press('ControlOrMeta+End');
            const T = (F.tagKb = {});
            T.into = await press(page, 'Shift+Tab');
            if (!/\[toolbar\]/.test(T.into)) {
                await frameBody(page, id).click();
                T.into = `alt: ${await press(page, 'Alt+F10')}`;
            }
            T.end = await press(page, 'End');
            // the component's own keys (A1): End does not move, Tab goes from group to group
            T.tabs = [];
            for (let i = 0; i < 9 && !/Insert Tag/.test(T.tabs[T.tabs.length - 1] || T.end); i++) T.tabs.push(await press(page, 'Tab'));
            T.enter = await press(page, 'Enter');
            await pause(page, 400);
            const menu = page.locator('.tox-menu:visible').last();
            T.menuOpen = await menu.isVisible();
            T.items = T.menuOpen ? await menuItems(page) : null;
            T.down = [];
            if (T.menuOpen) {
                for (let i = 0; i < 5; i++) {
                    await page.keyboard.press('ArrowDown');
                    await pause(page, 150);
                    T.down.push(flat(await page.locator('.tox-menu:visible .tox-collection__item--active').innerText().catch(() => null)));
                }
                for (let i = 0; i < 6 && !/^Principal Contact Name/.test(T.down[T.down.length - 1] || ''); i++) {
                    await page.keyboard.press('ArrowDown');
                    await pause(page, 150);
                    T.down.push(flat(await page.locator('.tox-menu:visible .tox-collection__item--active').innerText().catch(() => null)));
                }
                await snap(page, 'cp-tagmenu-kb', null, {open: true});
                T.enterOnItem = await press(page, 'Enter');
                await pause(page, 600);
                T.menuOpenAfterEnter = await page.locator('.tox-menu:visible').count();
                T.formErrorsAfterEnter = await win.form.locator('label.error:visible, .error:visible, [class*="error"]:visible').allInnerTexts().catch(() => []);
                T.windowOpenAfterEnter = await win.form.isVisible();
                await snap(page, 'cp-tagmenu-kb-enter');
                // Space on the highlighted entry, the other key a menu takes
                await frameBody(page, id).click();
                await page.keyboard.press('ControlOrMeta+End');
                T.again = await press(page, 'Shift+Tab');
                if (!/\[toolbar\]/.test(T.again)) {
                    await frameBody(page, id).click();
                    T.again = `alt: ${await press(page, 'Alt+F10')}`;
                }
                T.againEnd = await press(page, 'End');
                for (let i = 0; i < 9 && !/Insert Tag/.test(T.againEnd); i++) T.againEnd = await press(page, 'Tab');
                T.againEnter = await press(page, 'Enter');
                await pause(page, 400);
                await page.keyboard.press('ArrowDown');
                await pause(page, 200);
                T.activeBeforeSpace = flat(await page.locator('.tox-menu:visible .tox-collection__item--active').innerText().catch(() => null));
                T.space = await press(page, ' ');
                await pause(page, 400);
                T.contentAfterSpace = await content(page, id);
                T.menuOpenAfterSpace = await page.locator('.tox-menu:visible').count();
                if (T.menuOpenAfterSpace) await frameBody(page, id).click();
            }
            T.content = await content(page, id);
            // the label: its words and look
            F.label = await page.evaluate((i) => {
                const t = window.tinymce.get(i).getBody().querySelector('.pkpTag');
                if (!t) return null;
                const cs = t.ownerDocument.defaultView.getComputedStyle(t);
                return {text: t.textContent, symbolic: t.getAttribute('data-symbolic'), ce: t.getAttribute('contenteditable'), cls: t.className, color: cs.color, bg: cs.backgroundColor, transform: cs.textTransform};
            }, id);
            // one piece: Backspace right after it
            if (F.label) {
                await frameBody(page, id).click();
                await page.keyboard.press('ControlOrMeta+End');
                await page.keyboard.press('Backspace');
                await pause(page, 300);
                F.afterBackspace = await content(page, id);
            }
            // by mouse: "Insert Tag", "Principal Contact Name (…)"
            await frameBody(page, id).click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.type(' ');
            await barButton(page, id, 'Insert Tag').click();
            F.tagMenuMouse = await menuItems(page);
            await snap(page, 'cp-tagmenu', null, {open: true});
            await loc(page, 'Custom Page: the "Insert Tag" menu', menu);
            await menu.locator('.tox-collection__item').filter({hasText: 'Principal Contact Name'}).first().click();
            await pause(page, 300);
            F.contentAfterTag = await content(page, id);
            // links in an older box
            await typeAndSelect(page, id, 'oldshort', {line: true});
            F.oldShort = await linkByMouse(page, id, '/about');
            await typeAndSelect(page, id, 'oldfull', {line: true});
            F.oldFull = await linkByMouse(page, id, 'https://example.org/about', {enter: true});
            await typeAndSelect(page, id, 'oldph', {line: true});
            F.oldPh = await linkByMouse(page, id, 'https://doi.org/{$contactName}');
            F.linksBeforeSave = await links(page, id);
            // "Save" the item, then its "Edit"
            await win.titleInput('en').fill('K2 page');
            await win.pathInput.fill(`k2page${run}`);
            F.save = await win.save().then((r) => ({status: r.status, ok: r.body && r.body.status}));
            await pause(page, 1000);
            await page.goto('about:blank');
            await nav.goto();
            win = await nav.editItem('K2 page');
            const id2 = await win.form.locator('textarea[name="content[en]"]').getAttribute('id');
            await editorReady(page, id2);
            await pause(page, 600);
            F.reopened = {
                content: await content(page, id2),
                links: await links(page, id2),
                labels: await page.evaluate((i) => [...window.tinymce.get(i).getBody().querySelectorAll('.pkpTag')].map((t) => t.textContent), id2),
            };
            await snap(page, 'cp-reopened');
            // "Source code"
            await barButton(page, id2, 'Source code').click();
            await dialog(page).waitFor({timeout: TO});
            await pause(page, 300);
            F.source = {title: (await readDialog(page)).title, text: await dialog(page).locator('textarea').inputValue()};
            await snap(page, 'cp-source');
            await dialog(page).getByRole('button', {name: 'Cancel', exact: true}).click();
            await pause(page, 300);
            // on a link: the window filled in; then "Remove link"
            await frameBody(page, id2).locator('a', {hasText: 'oldshort'}).click();
            await barButton(page, id2, 'Insert/edit link').click();
            await dialog(page).waitFor({timeout: TO});
            await pause(page, 300);
            F.onLink = await readDialog(page);
            await dialog(page).getByRole('button', {name: 'Cancel', exact: true}).click();
            await pause(page, 300);
            await frameBody(page, id2).locator('a', {hasText: 'oldshort'}).click();
            await barButton(page, id2, 'Remove link').click();
            await pause(page, 300);
            F.afterRemoveLink = {links: await links(page, id2), text: await page.evaluate((i) => window.tinymce.get(i).getBody().innerText, id2)};
            await snap(page, 'cp-removelink');
            // leave the window with that change unsaved: its "Close"
            await win.pathInput.click();
            const before = dialogsSeen.length;
            await win.closeButton.click();
            await pause(page, 2500);
            F.leaveDialogs = dialogsSeen.slice(before);
            F.windowOpenAfterClose = await win.form.isVisible().catch(() => false);
            await snap(page, 'cp-left-unsaved');
        });

        // ── A2 in the "Custom Page" window ──────────────────────────────────────────────────────
        await leg('a2old', async (F) => {
            for (const via of ['shiftTab', 'altF10', 'fromText']) {
                const {id, win} = await openCustomPage(A);
                const L = (F[via] = {});
                await frameBody(page, id).click();
                await page.keyboard.type('Legacy plain');
                if (via === 'shiftTab') L.to = await press(page, 'Shift+Tab');
                if (via === 'altF10') L.to = await press(page, 'Alt+F10');
                await barButton(page, id, 'Bold').click();
                await pause(page, 300);
                L.afterClick = await focusAt(page);
                await page.keyboard.type(' clicked');
                await pause(page, 300);
                L.content = await content(page, id);
                await snap(page, `cp-a2-${via}`);
                if (via === 'fromText') {
                    await win.pathInput.click();
                    const before = dialogsSeen.length;
                    await win.closeButton.click();
                    await pause(page, 2500);
                    F.leaveDialogs = dialogsSeen.slice(before);
                    F.windowOpenAfterClose = await win.form.isVisible().catch(() => false);
                }
            }
        });

        // ── a custom block ───────────────────────────────────────────────────────────────────────
        await leg('block', async (F) => {
            const {PluginsTab} = require('../../../pages/CustomContentPages.js');
            const tab = new PluginsTab(page, A);
            await tab.goto();
            const manager = await tab.openBlockManager();
            const bw = await manager.addBlock();
            const id = await bw.form.locator('textarea[name^="blockContent"]').first().getAttribute('id');
            await editorReady(page, id);
            F.bar = await bars(page, id);
            await barButton(page, id, 'Insert Tag').click();
            F.menu = await menuItems(page);
            await snap(page, 'block-tagmenu', null, {open: true});
            // the greyed item pressed
            await page.locator('.tox-menu:visible .tox-collection__item').first().click({timeout: 5_000}).catch((e) => (F.itemClickError = flat(e.message, 150)));
            await pause(page, 400);
            F.afterItemClick = {content: await content(page, id), menuOpen: await page.locator('.tox-menu:visible').count()};
            await frameBody(page, id).click({position: {x: 5, y: 5}});
            await pause(page, 300);
            F.menuAfterClick = await page.locator('.tox-menu:visible').count();
            await bw.cancelLink.click().catch(() => {});
            await pause(page, 800);
        });

        // ── {OJS} an issue's "Description" ────────────────────────────────────────────────────────
        await leg('issue', async (F) => {
            if (app.name !== 'ojs') return (F.skipped = 'no issues');
            await page.goto('about:blank');
            await page.goto(ctx(A, '/en/manageIssues'));
            await idle(page);
            await page.getByRole('link', {name: 'Create Issue'}).click();
            const ta = page.locator('[role="dialog"]:visible textarea[name^="description"]').first();
            await ta.waitFor({state: 'attached', timeout: TO});
            const id = await ta.getAttribute('id');
            await editorReady(page, id);
            await pause(page, 500);
            F.bar = await bars(page, id);
            await snap(page, 'issue-create');
            const cancel = page.locator('[role="dialog"]:visible').last().getByRole('link', {name: 'Cancel', exact: true});
            await cancel.click().catch(() => {});
            await pause(page, 800);
        });

        // ── {OJS OMP} "Email Reviewer" ───────────────────────────────────────────────────────────
        await leg('reviewer', async (F) => {
            if (!hasReview) return (F.skipped = 'no review');
            const R = require('../../../../../apps/omp/playwright/pages/ReviewerAssignmentPages.js');
            await page.goto('about:blank');
            await page.goto(ctx(A, `/en/dashboard/editorial?workflowSubmissionId=${S3.submissionId}`));
            const modal = page.locator('[data-cy="active-modal"]').first();
            await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: TO});
            await idle(page);
            const row = modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: 'Rae Reviewer'}).first();
            const menu = await R.openRowMenu(page, row);
            await menu.getByRole('menuitem', {name: 'Email Reviewer', exact: true}).click();
            const form = page.locator('form#emailReviewerForm');
            await form.locator('input[name="subject"]').waitFor({timeout: TO});
            const ta = form.locator('textarea').first();
            const id = await ta.getAttribute('id');
            await editorReady(page, id);
            await pause(page, 500);
            F.bar = await bars(page, id);
            await barButton(page, id, 'Insert Tag').click();
            F.tagMenu = await menuItems(page).catch((e) => flat(e.message, 150));
            await snap(page, 'email-reviewer', null, {open: true});
            await frameBody(page, id).click({position: {x: 5, y: 5}});
            await form.getByRole('link', {name: 'Cancel', exact: true}).or(form.getByRole('button', {name: 'Cancel', exact: true})).first().click().catch(() => {});
            await pause(page, 800);
        });

        // ── {OMP} "Add Chapter" ──────────────────────────────────────────────────────────────────
        await leg('chapter', async (F) => {
            if (app.name !== 'omp') return (F.skipped = 'no chapters');
            await page.goto('about:blank');
            await page.goto(ctx(A, `/en/dashboard/editorial?workflowSubmissionId=${S1.submissionId}&workflowMenuKey=publication_${S1.publicationId}_chapters`));
            await idle(page);
            await page.locator('[role="dialog"]:visible').first().getByRole('link', {name: 'Add Chapter'}).first().click();
            const ta = page.locator('[role="dialog"]:visible').last().locator('textarea[name^="abstract"]').first();
            await ta.waitFor({state: 'attached', timeout: TO});
            const id = await ta.getAttribute('id');
            await editorReady(page, id);
            await pause(page, 500);
            F.bar = await bars(page, id);
            await snap(page, 'chapter-add');
        });

        // ── the interface in French (A6) ─────────────────────────────────────────────────────────
        await leg('french', async (F) => {
            await page.goto('about:blank');
            await page.goto(ctx(A, '/en/submissions'));
            await idle(page);
            await switchLanguage(page, 'fr_CA');
            const {id} = await openCustomPage(A, {locale: 'fr_CA', french: true});
            F.bar = await bars(page, id);
            const tagBtn = container(page, id).locator('.tox-tbtn').last();
            F.tagButton = {label: await tagBtn.getAttribute('aria-label'), title: await tagBtn.getAttribute('title')};
            await tagBtn.hover();
            await pause(page, 1200);
            F.tagTooltip = await page.locator('.tox-tooltip:visible, [role="tooltip"]:visible').allInnerTexts().catch(() => []);
            await snap(page, 'fr-cp-window');
            // a custom block's tag menu
            await page.goto('about:blank');
            await page.goto(ctx(A, '/fr_CA/management/settings/website#plugins'));
            const prow = page.locator('tr.gridRow[id$="-row-customblockmanagerplugin"]').first();
            await prow.waitFor({timeout: TO});
            await idle(page);
            const rid = await prow.getAttribute('id');
            await prow.locator('a.show_extras').click();
            const ctl = page.locator(`[id="${rid}-control-row"]`);
            await ctl.locator('a').first().waitFor({timeout: TO});
            F.blockLinks = await ctl.locator('a').allInnerTexts();
            await ctl.locator('a').first().click();
            const add = page.locator('a[id*="addCustomBlock"]').first();
            await add.waitFor({timeout: TO});
            await idle(page);
            await add.click();
            const bta = page.locator('form#customBlockForm textarea[name^="blockContent"]').first();
            await bta.waitFor({state: 'attached', timeout: TO});
            const bid = await bta.getAttribute('id');
            await editorReady(page, bid);
            await pause(page, 500);
            await container(page, bid).locator('.tox-tbtn').last().click();
            F.blockMenu = await menuItems(page);
            F.blockBar = await bars(page, bid);
            await snap(page, 'fr-block-tagmenu', null, {open: true});
            await frameBody(page, bid).click({position: {x: 5, y: 5}});
            await page.goto('about:blank');
            await page.goto(ctx(A, '/fr_CA/submissions'));
            await idle(page);
            await switchLanguage(page, 'en');
        });

        // ── Rule 27: two form languages ───────────────────────────────────────────────────────────
        await leg('rule27', async (F) => {
            await signIn(page, U.mgrB, {contextPath: B});
            const {id, win} = await openCustomPage(B);
            const ph = (i) => greyName(page, i);
            F.textareas = await win.form.locator('textarea[name^="content"]').evaluateAll((els) => els.map((e) => ({name: e.name, id: e.id, placeholder: e.getAttribute('placeholder')})));
            F.atOpen = await ph(id);
            await snap(page, 'r27-open');
            await frameBody(page, id).click();
            await pause(page, 400);
            F.cursorIn = await ph(id);
            const fr = F.textareas.find((t) => /fr_CA/.test(t.name));
            if (fr) {
                await editorReady(page, fr.id).catch(() => {});
                F.frAtOpen = await ph(fr.id);
                await snap(page, 'r27-cursor-in-en');
            }
            await win.pathInput.click();
            await pause(page, 400);
            F.leftEmpty = await ph(id);
            await frameBody(page, id).click();
            await page.keyboard.type('x');
            await win.pathInput.click();
            await pause(page, 400);
            F.leftWithText = await ph(id);
            await frameBody(page, id).click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.press('Delete');
            await win.pathInput.click();
            await pause(page, 400);
            F.leftEmptiedAgain = await ph(id);
            await snap(page, 'r27-left');
            await signIn(page, U.mgr, {contextPath: A});
        });

        // ── Settings bullet 4: the "TinyMCE Plugin" row ──────────────────────────────────────────
        await leg('plugins', async (F) => {
            for (const who of [U.mgr, 'admin']) {
                if (who === 'admin') await signIn(page, 'admin');
                await page.goto('about:blank');
                await page.goto(ctx(A, '/en/management/settings/website#plugins'));
                const row = page.locator('tr.gridRow[id$="-row-tinymceplugin"]').first();
                await row.waitFor({timeout: TO});
                await idle(page);
                const box = row.getByRole('checkbox');
                const L = (F[who === 'admin' ? 'admin' : 'manager'] = {});
                L.row = flat(await row.innerText(), 300);
                L.boxCount = await box.count();
                if (L.boxCount) {
                    L.checked = await box.isChecked();
                    L.disabled = await box.isDisabled();
                    L.attrs = await box.evaluate((b) => ({disabled: b.disabled, readonly: b.readOnly, cls: b.className}));
                    const before = dialogsSeen.length;
                    await box.click({force: true, timeout: 5_000}).catch((e) => (L.clickError = flat(e.message, 200)));
                    await pause(page, 1500);
                    L.dialogs = dialogsSeen.slice(before);
                    L.modal = flat(await page.locator('[role="dialog"]:visible, [data-cy="dialog"]:visible').allInnerTexts().then((a) => a.join(' | ')).catch(() => ''), 300);
                    L.checkedAfter = await box.isChecked().catch(() => null);
                }
                await snap(page, `plugins-${who === 'admin' ? 'admin' : 'manager'}`);
                await page.reload();
                await row.waitFor({timeout: TO});
                await idle(page);
                L.checkedAfterReload = (await row.getByRole('checkbox').count()) ? await row.getByRole('checkbox').isChecked() : null;
            }
        });
    } finally {
        await close();
    }
});
