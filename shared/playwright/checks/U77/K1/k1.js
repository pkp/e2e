// U77 "The rich-text editor", claim check K1: the newer forms' bars, keys and mouse (Title & Abstract in
// the workflow panel), the one-line boxes' "Formatting", "More", and the older-window halves of Rules 1, 2,
// 4, 5 in the "Custom Page" item window. Every leg seeds nothing of publicknowledge: one scratch context per
// run, with a manager, a section editor (a participant of the submission) and an author.
//
//   PROBE_FEATURE=U77 PROBE_AGENT=ccU77K1 PROBE_NOTES_FEATURE=U77 PROBE_RUN=r1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U77/K1/k1.js
//   (and omp, ops; PROBE_RUN=r2 for the second run; no other script, no file read between scripts)
//   PART=a,b,…  runs only the named legs (default: all), in this order:
//     bars       the bars of a sample of boxes: Title & Abstract (manager, section editor, author), a
//                Settings page (Journal › Masthead), "Edit Template", the decision window (Decline,
//                submission stage), the submission wizard's first page (author), the "Custom Page" item,
//                a custom block, an issue {OJS}; Escape on a bar on Settings and in "Edit Template"
//     tab        Rule 1, Rule 2 (fresh page): Tab from "Prefix" ×9, Shift+Tab back
//     arrows     Rule 3, Rule 2 (remembered stop; a mouse click on a button is not a key)
//     keyuse     Rule 4 by keyboard: Enter on "Bold", ArrowRight, Space on "Italic"
//     mouse      Rule 4 by mouse: a click on "Bold" from the text; a click on "Italic" while "Bold" has the focus
//     leave      Rule 5: Tab / Shift+Tab from a middle button; Escape (A3) with typed words, then re-opened
//     altf10     Rule 6, with the stop remembered on "Italic"
//     aria       Rule 7: roles, names, the accessibility tree
//     narrow     Rules 8, 9, 2a (td3, td4) at 1280, 560 and 300 px; OPS's "Custom Page" bar by width
//     formatting Rules 10-13 and A4
//     oneline    Rules 14, 15 (td5, td6): Enter, Ctrl+B/I/U, a heading shortcut, pastes; saved and re-read
//     older      the "Custom Page" item window: Rules 1-7 halves, td1, td2, A2, leaving with unsaved words
//     titlesave  the Title saved after each way of formatting it (popup, Ctrl+B on words, Ctrl+B then typing…);
//                VARIANTS=a,b narrows it to the named variants
//     moreclick  "More" clicked once on a page opened afresh, at 560 and 700 px
//     unsaved    Title & Abstract left for another page with unsaved words
// No assertions: facts per leg go to result-<run>-<app>.json; every screen visited is recorded by screen().
const {forEachApp, launch, signIn, record, screen, shot, idle, tag, note, waitForSave, axExposure} = require('../../../probe');

const ONLY = (process.env.PART || '').split(',').map((s) => s.trim()).filter(Boolean);
const want = (leg) => !ONLY.length || ONLY.includes(leg);
const pause = (page, ms = 250) => page.waitForTimeout(ms);

// Where the focus is: "text:<box>", "bar:<box>:<button> t<tabindex>", "pop:<button>", "dialog:<name>", "<tag>:<name>"
const focusAt = (page) =>
    page.evaluate(() => {
        const short = (id) => {
            const m = /-(prefix|title|subtitle|abstract|body|description|emailSignature)-control/.exec(id || '');
            if (m) return m[1];
            if (/^content/.test(id || '')) return 'content';
            if (/^blockContent/.test(id || '')) return 'blockContent';
            return id || '?';
        };
        const el = document.activeElement;
        if (!el) return 'none';
        if (el.tagName === 'IFRAME') return `text:${short(el.id.replace(/_ifr$/, ''))}`;
        if (el === document.body) return 'body';
        const name = el.getAttribute('aria-label') || el.getAttribute('title') || (el.innerText || '').trim().slice(0, 40) || el.name || el.id;
        const box = el.closest('.tox-tinymce');
        if (box && el.closest('.tox-toolbar__primary, .tox-toolbar')) {
            const ed = window.tinymce && window.tinymce.get().find((e) => e.getContainer() === box);
            return `bar:${short(ed && ed.id)}:${name} t${el.getAttribute('tabindex')}`;
        }
        if (el.closest('.tox-dialog')) return `dialog:${name}`;
        if (el.closest('.tox-tinymce-aux')) return `pop:${name}`;
        const id = el.id || el.name || '';
        return `${el.tagName.toLowerCase()}:${name}${id && id !== name ? ` #${short(id)}` : ''}`;
    });

// Each editor's bar as the keys meet it.
const toolbars = (page) =>
    page.evaluate(() => {
        const short = (id) => {
            const m = /-(prefix|title|subtitle|abstract|body|description|emailSignature)-control/.exec(id || '');
            if (m) return m[1];
            if (/^content/.test(id || '')) return 'content';
            if (/^blockContent/.test(id || '')) return 'blockContent';
            return id || '?';
        };
        return (window.tinymce ? window.tinymce.get() : []).map((ed) => {
            const c = ed.getContainer();
            if (!c) return {box: short(ed.id), id: ed.id, container: false};
            const tb = c.querySelector('.tox-toolbar__primary');
            const btns = tb ? [...tb.querySelectorAll('.tox-tbtn, .tox-split-button')] : [];
            const header = c.querySelector('.tox-editor-header');
            const r = c.getBoundingClientRect();
            return {
                box: short(ed.id),
                id: ed.id,
                visible: c.getClientRects().length > 0 && r.width > 0,
                width: Math.round(r.width),
                headerShown: !!header && header.getClientRects().length > 0 && header.getBoundingClientRect().height > 0,
                barRole: tb && tb.getAttribute('role'),
                barLabel: tb && (tb.getAttribute('aria-label') || null),
                groups: tb ? [...tb.querySelectorAll('.tox-toolbar__group')].map((g) => ({role: g.getAttribute('role'), label: g.getAttribute('aria-label'), n: g.querySelectorAll('.tox-tbtn, .tox-split-button').length})) : [],
                buttons: btns.map((b) => `${b.getAttribute('aria-label') || b.innerText.trim()}${b.hasAttribute('disabled') ? ' (disabled)' : ''}${b.getAttribute('aria-disabled') === 'true' ? ' (aria-disabled)' : ''}=${b.getAttribute('tabindex')}`),
                stops: btns.filter((b) => b.getAttribute('tabindex') === '0').map((b) => b.getAttribute('aria-label')),
                more: btns.some((b) => /Reveal or hide/.test(b.getAttribute('aria-label') || '')),
                menubar: !!c.querySelector('.tox-menubar'),
                statusbar: !!c.querySelector('.tox-statusbar') && c.querySelector('.tox-statusbar').getClientRects().length > 0,
            };
        });
    });

const popups = (page) =>
    page.evaluate(() => {
        const o = [...document.querySelectorAll('.tox-tinymce-aux .tox-toolbar__overflow, .tox-tinymce-aux .tox-pop')].filter((e) => e.getClientRects().length);
        return o.map((e) => [...e.querySelectorAll('.tox-toolbar__group')].map((g) => [...g.querySelectorAll('.tox-tbtn, .tox-split-button')].map((b) => b.getAttribute('aria-label')).join(',')).join(' | '));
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
const content = (page, id) => page.evaluate((i) => (window.tinymce.get(i) ? window.tinymce.get(i).getContent() : '(no editor)'), id);
const panelState = (page) =>
    page.evaluate(() => ({
        dialogOpen: !!document.querySelector('[role="dialog"]'),
        url: location.pathname + location.search.replace(/workflowSubmissionId=\d+/, 'workflowSubmissionId=…'),
        editors: window.tinymce ? window.tinymce.get().length : 0,
    }));

forEachApp(async (app) => {
    const T = tag('u77k1');
    const U = {mgr: `${T}mgr`, se: `${T}se`, au: `${T}au`};
    const isOJS = app.name === 'ojs';
    await app.api.createContext({
        tag: T,
        plugins: {customblockmanagerplugin: {enabled: true}},
        users: [
            {username: U.mgr, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
            {username: U.se, roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Sectioneditor'},
            {username: U.au, roles: ['author'], givenName: 'Ann', familyName: 'Author'},
        ],
    });
    const sub = await app.api.createSubmission({
        tag: T, context: T, submitter: U.au, title: 'Toolbar words', abstract: 'Seeded abstract words.',
        participants: [{username: U.se, role: 'sectionEditor'}],
    });
    const facts = {tag: T, sub, legs: {}};
    const {page, close, context} = await launch(app);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const taUrl = (ctxPage = 'editorial') =>
        app.url(`/index.php/${T}/dashboard/${ctxPage}?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_${sub.publicationId}_titleAbstract`);
    const openTA = async (ctxPage) => {
        await page.goto('about:blank');
        await page.goto(taUrl(ctxPage));
        await page.waitForFunction(() => window.tinymce && window.tinymce.get().length >= 3 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000});
        await idle(page);
        await pause(page, 800);
    };
    const ed = async (box) => page.evaluate((b) => window.tinymce.get().map((e) => e.id).find((i) => i.includes(`-${b}-control`)), box);
    const prefix = () => page.locator('[id^="titleAbstract-prefix-control"]').first();
    const clickText = async (box, where = 'end') => {
        const id = await ed(box);
        await page.frameLocator(`#${id}_ifr`).locator('body').click();
        await page.keyboard.press(where === 'end' ? 'ControlOrMeta+End' : 'ControlOrMeta+Home');
        return id;
    };
    const bar = async (box) => page.locator('.tox-tinymce').filter({has: page.locator(`#${await ed(box)}_ifr`)});
    const leg = async (name, fn) => {
        if (!want(name)) return;
        const L = (facts.legs[name] = {});
        try {
            await fn(L);
        } catch (e) {
            L.error = String(e).slice(0, 600);
            await shot(page, `error-${name}`).catch(() => {});
        }
        await page.setViewportSize({width: 1280, height: 900}).catch(() => {});
    };
    const openCustomPage = async () => {
        const {NavigationTab} = require('../../../pages/NavigationChromePages');
        await page.goto('about:blank');
        const nav = new NavigationTab(page, T);
        await nav.goto();
        const win = await nav.addItem();
        await win.typeSelect.selectOption({label: 'Custom Page'});
        await pause(page, 800);
        const id = await page.locator('textarea[name="content[en]"]').getAttribute('id');
        await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: 30_000});
        await pause(page, 500);
        return {id, win};
    };

    try {
        await signIn(page, U.mgr, {contextPath: T});

        await leg('bars', async (L) => {
            await openTA();
            record(`bars-ta-mgr-screen`, await screen(page));
            L.taManager = await toolbars(page);
            // Settings › Journal (Masthead), a newer form outside any panel
            await page.goto(app.url(`/index.php/${T}/management/settings/context`));
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000});
            await idle(page);
            await pause(page, 800);
            record(`bars-settings-screen`, await screen(page));
            L.settings = (await toolbars(page)).filter((t) => t.visible);
            // Escape on a bar of the first visible Settings box: where does the focus go, is the page the same?
            const first = L.settings[0];
            if (first) {
                await page.frameLocator(`#${first.id}_ifr`).locator('body').click();
                await page.keyboard.type(' esc');
                L.settingsEsc = {in: await press(page, 'Shift+Tab'), escape: await press(page, 'Escape'), after: await panelState(page)};
                await page.keyboard.type('Z');
                L.settingsEsc.contentAfterTyping = (await content(page, first.id)).slice(-60);
            }
            // "Edit Template" (Settings › Workflow › Emails, Manage Emails), a newer form in a side window
            const {ManageEmailsPage} = require('../../../pages/EmailsPages');
            const me = new ManageEmailsPage(page, T);
            await me.goto();
            const ONE = app.name === 'ops' ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation';
            await me.openEmail(ONE);
            await pause(page, 800);
            record(`bars-template-screen`, await screen(page));
            L.template = (await toolbars(page)).filter((t) => t.visible);
            const body = me.bodyId();
            await page.frameLocator(`#${body}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.type(' unsaved');
            L.templateEsc = {in: await press(page, 'Shift+Tab'), escape: await press(page, 'Escape')};
            await pause(page, 800);
            L.templateEsc.after = await panelState(page);
            L.templateEsc.windowOpen = await me.templateWindow().isVisible().catch(() => false);
            record(`bars-template-after-esc-screen`, await screen(page));
            // The decision window (Decline Submission, submission stage)
            await page.goto(app.url(`/index.php/${T}/decision/record/${sub.submissionId}?decision=8`));
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000}).catch(() => {});
            await idle(page);
            await pause(page, 800);
            record(`bars-decision-screen`, await screen(page));
            L.decision = (await toolbars(page)).filter((t) => t.visible);
            // The "Custom Page" item window (older, full bar)
            const cp = await openCustomPage();
            record(`bars-custompage-screen`, await screen(page));
            L.customPage = (await toolbars(page)).filter((t) => t.id === cp.id);
            L.customPagePattern = await page.evaluate(() => typeof $.pkp.controllers.SiteHandler.prototype.applyToolbarKeyboardPattern);
            // A custom block (older, short bar)
            const {PluginsTab} = require('../../../pages/CustomContentPages');
            const pt = new PluginsTab(page, T);
            await pt.goto();
            const mgr = await pt.openBlockManager();
            const bw = await mgr.addBlock();
            await pause(page, 800);
            record(`bars-block-screen`, await screen(page));
            L.block = (await toolbars(page)).filter((t) => t.visible && /blockContent/.test(t.id));
            // An issue's description {OJS}
            if (isOJS) {
                const {IssuesAdmin} = require('../../../pages/IssuesPages');
                const ia = new IssuesAdmin(page, T);
                await page.goto('about:blank');
                await ia.goto();
                await ia.openCreate();
                await page.waitForFunction(() => window.tinymce && window.tinymce.get().some((e) => /description/.test(e.id) && e.initialized), null, {timeout: 30_000});
                await pause(page, 500);
                record(`bars-issue-screen`, await screen(page));
                L.issue = (await toolbars(page)).filter((t) => t.visible && /description/.test(t.id));
            }
            void bw;
            // Section editor and author on Title & Abstract; author on the wizard's first page
            await signIn(page, U.se, {contextPath: T});
            await openTA();
            record(`bars-ta-se-screen`, await screen(page));
            L.taSectionEditor = await toolbars(page);
            await prefix().focus();
            L.taSectionEditorTab = await press(page, 'Tab', 7);
            await signIn(page, U.au, {contextPath: T});
            await page.goto('about:blank');
            await page.goto(taUrl('mySubmissions'));
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length >= 1 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 30_000}).catch(() => {});
            await idle(page);
            await pause(page, 800);
            record(`bars-ta-author-screen`, await screen(page));
            L.taAuthor = await toolbars(page);
            L.taAuthorPrefixEditable = await prefix().isEditable().catch(() => null);
            if (L.taAuthor.length >= 3 && L.taAuthorPrefixEditable) {
                await prefix().focus();
                L.taAuthorTab = await press(page, 'Tab', 7);
            }
            await page.goto(app.url(`/index.php/${T}/submission`));
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length >= 1 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 30_000}).catch(() => {});
            await idle(page);
            await pause(page, 800);
            record(`bars-wizard-author-screen`, await screen(page));
            L.wizardAuthor = (await toolbars(page)).filter((t) => t.visible);
            await signIn(page, U.mgr, {contextPath: T});
        });

        await leg('tab', async (L) => {
            await openTA();
            record(`tab-screen`, await screen(page));
            L.atLoad = (await toolbars(page)).map((t) => ({box: t.box, stops: t.stops, buttons: t.buttons}));
            await prefix().focus();
            L.start = await focusAt(page);
            L.forward = await press(page, 'Tab', 9);
            // back from "Save": Shift+Tab ×7 from wherever 7 Tabs from Prefix ended
            await prefix().focus();
            await press(page, 'Tab', 7);
            L.at7 = await focusAt(page);
            L.back = await press(page, 'Shift+Tab', 7);
            await shot(page, 'tab');
        });

        await leg('arrows', async (L) => {
            await openTA();
            record(`arrows-screen`, await screen(page));
            await clickText('subtitle');
            L.in = await press(page, 'Tab', 2);
            L.right = await press(page, 'ArrowRight', 7);
            L.left = await press(page, 'ArrowLeft');
            L.home = await press(page, 'Home');
            L.end = await press(page, 'End');
            L.leftToBullet = await press(page, 'ArrowLeft');
            L.tabOut = await press(page, 'Tab');
            L.shiftTabBack = await press(page, 'Shift+Tab');
            L.tabOut2 = await press(page, 'Tab', 2);
            L.shiftTabBack2 = await press(page, 'Shift+Tab', 2);
            L.stopsAfter = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => t.stops);
            // a mouse click on "Italic" (from the text): does it move the stop?
            await clickText('abstract');
            await (await bar('abstract')).getByRole('button', {name: 'Italic', exact: true}).click();
            await pause(page, 300);
            L.afterMouseItalic = await focusAt(page);
            L.stopsAfterMouse = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => t.stops);
            L.shiftTabAfterMouse = await press(page, 'Shift+Tab');
            // a page opened afresh
            await openTA();
            L.afterReload = (await toolbars(page)).map((t) => ({box: t.box, stops: t.stops}));
        });

        await leg('keyuse', async (L) => {
            await openTA();
            record(`keyuse-screen`, await screen(page));
            const id = await clickText('abstract');
            await page.keyboard.press('ControlOrMeta+a');
            L.in = await press(page, 'Shift+Tab');
            L.enterBold = await press(page, 'Enter');
            L.afterEnter = await content(page, id);
            L.right = await press(page, 'ArrowRight');
            await page.keyboard.down(' ');
            await pause(page, 50);
            await page.keyboard.up(' ');
            await pause(page, 300);
            L.afterSpace = await focusAt(page);
            L.afterSpaceContent = await content(page, id);
            L.tabOut = await press(page, 'Tab');
        });

        await leg('mouse', async (L) => {
            await openTA();
            record(`mouse-screen`, await screen(page));
            const id = await clickText('abstract');
            await page.keyboard.type(' plain');
            await (await bar('abstract')).getByRole('button', {name: 'Bold', exact: true}).click();
            await pause(page, 300);
            L.afterClickBold = await focusAt(page);
            await page.keyboard.type(' clicked');
            L.content1 = await content(page, id);
            // a click on "Italic" while "Bold" has the focus (keyboard there first)
            await page.keyboard.press('ControlOrMeta+End');
            L.toBar = await press(page, 'Shift+Tab');
            L.home = await press(page, 'Home');
            await (await bar('abstract')).getByRole('button', {name: 'Italic', exact: true}).click();
            await pause(page, 300);
            L.afterClickItalicWhileBold = await focusAt(page);
            await page.keyboard.type(' second');
            L.content2 = await content(page, id);
        });

        await leg('leave', async (L) => {
            await openTA();
            record(`leave-screen`, await screen(page));
            const id = await clickText('abstract');
            L.in = await press(page, 'Shift+Tab');
            L.toItalic = await press(page, 'ArrowRight');
            L.tab = await press(page, 'Tab');
            L.back = await press(page, 'Shift+Tab');
            L.shiftTab = await press(page, 'Shift+Tab');
            // Escape with typed unsaved words (A3)
            await clickText('abstract');
            await page.keyboard.type(' unsaved escape words');
            L.before = await content(page, id);
            L.escIn = await press(page, 'Shift+Tab');
            await page.keyboard.press('Escape');
            await pause(page, 1500);
            L.escape = {focus: await focusAt(page), state: await panelState(page)};
            record(`leave-after-escape-screen`, await screen(page));
            await shot(page, 'leave-after-escape');
            await openTA();
            L.reopened = await content(page, await ed('abstract'));
            // Alt+F10 then Escape
            await clickText('abstract');
            L.altIn = await press(page, 'Alt+F10');
            await page.keyboard.press('Escape');
            await pause(page, 1500);
            L.altEscape = {focus: await focusAt(page), state: await panelState(page)};
            // Escape in the text itself (no button), the control
            await openTA();
            await clickText('abstract');
            await page.keyboard.press('Escape');
            await pause(page, 1500);
            L.textEscape = {focus: await focusAt(page), state: await panelState(page)};
        });

        await leg('altf10', async (L) => {
            await openTA();
            record(`altf10-screen`, await screen(page));
            await clickText('abstract');
            L.alt = await press(page, 'Alt+F10');
            L.right = await press(page, 'ArrowRight');
            L.tab = await press(page, 'Tab');
            L.stops = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => t.stops);
            L.alt2 = await press(page, 'Alt+F10');
            L.end = await press(page, 'End');
            L.tab2 = await press(page, 'Tab');
            // in a one-line box
            await clickText('title');
            L.altTitle = await press(page, 'Alt+F10');
            L.altTitleRight = await press(page, 'ArrowRight');
            L.popAfterAltTitle = await popups(page);
            L.altTitleTab = await press(page, 'Tab');
        });

        await leg('aria', async (L) => {
            await openTA();
            record(`aria-screen`, await screen(page));
            const abs = await bar('abstract');
            L.abstractAria = await abs.ariaSnapshot().catch((e) => String(e).slice(0, 200));
            const title = await bar('title');
            L.titleAria = await title.ariaSnapshot().catch((e) => String(e).slice(0, 200));
            const absId = await ed('abstract');
            L.abstractAx = await axExposure(page, `#${absId} + .tox-tinymce .tox-toolbar__primary`).catch((e) => String(e));
            L.toolbars = (await toolbars(page)).map((t) => ({box: t.box, barRole: t.barRole, barLabel: t.barLabel, groups: t.groups}));
            L.tooltips = await page.evaluate(() => [...document.querySelectorAll('.tox-tbtn')].map((b) => `${b.getAttribute('aria-label')}|title=${b.getAttribute('title')}`));
        });

        await leg('narrow', async (L) => {
            for (const w of [1280, 560, 300]) {
                await page.setViewportSize({width: w, height: 900});
                await openTA();
                record(`narrow-${w}-screen`, await screen(page));
                L[`w${w}`] = (await toolbars(page)).map((t) => ({box: t.box, width: t.width, buttons: t.buttons, stops: t.stops, more: t.more}));
                await shot(page, `narrow-${w}`);
            }
            // the keys at 560 (td4)
            await page.setViewportSize({width: 560, height: 900});
            await openTA();
            const id = await clickText('abstract');
            await page.keyboard.press('ControlOrMeta+a');
            const K = (L.keys560 = {});
            K.in = await press(page, 'Shift+Tab');
            K.end = await press(page, 'End');
            const more = (await bar('abstract')).getByRole('button', {name: 'Reveal or hide additional toolbar items'});
            K.moreCount = await more.count();
            if (K.moreCount) {
                K.moreTitle = await more.getAttribute('title');
                await more.hover();
                await pause(page, 1200);
                K.tooltip = await page.locator('.tox-tooltip').allInnerTexts().catch(() => []);
                K.enter = await press(page, 'Enter');
                K.popup = await popups(page);
                record(`narrow-popup-screen`, await screen(page));
                await shot(page, 'narrow-popup');
                K.right = await press(page, 'ArrowRight', 2);
                K.tab = await press(page, 'Tab');
                K.popupAfterTab = await popups(page);
                K.right2 = await press(page, 'ArrowRight', 2);
                K.tab2 = await press(page, 'Tab');
                K.popupAfterTab2 = await popups(page);
                K.tab3 = await press(page, 'Tab');
                // a button in the popup by keyboard: "Bullet list" (Enter)
                if (/Bullet list/.test(K.tab3 || '')) {
                    K.enterBullet = await press(page, 'Enter');
                    K.afterBullet = await content(page, id);
                    K.popupAfterBullet = await popups(page);
                }
                K.escape = await press(page, 'Escape');
                await pause(page, 600);
                K.popupAfterEscape = await popups(page);
                K.afterEscape = await panelState(page);
                // Space on More (the focus is back on More after Escape)
                if (K.afterEscape.editors >= 3) {
                    K.space = await press(page, ' ');
                    K.popupAfterSpace = await popups(page);
                    K.escape2 = await press(page, 'Escape');
                    K.popupAfterEscape2 = await popups(page);
                }
            }
            // the mouse: More clicked twice; then "Insert/edit link" in the popup
            await openTA();
            const more2 = (await bar('abstract')).getByRole('button', {name: 'Reveal or hide additional toolbar items'});
            if (await more2.count()) {
                const M = (L.mouse560 = {});
                M.before = {focus: await focusAt(page), popup: await popups(page)};
                await more2.click();
                await pause(page, 400);
                M.afterClick = {focus: await focusAt(page), popup: await popups(page)};
                await pause(page, 1000);
                M.afterClickLater = {focus: await focusAt(page), popup: await popups(page)};
                await more2.click();
                await pause(page, 400);
                M.afterSecondClick = {focus: await focusAt(page), popup: await popups(page)};
                await more2.click();
                await pause(page, 400);
                const link = page.locator('.tox-tinymce-aux').getByRole('button', {name: 'Insert/edit link'});
                M.linkInPopup = await link.count();
                if (M.linkInPopup) {
                    await link.first().click();
                    await pause(page, 600);
                    M.linkDialog = await page.locator('.tox-dialog__title').allInnerTexts();
                    record(`narrow-link-screen`, await screen(page));
                    await page.locator('.tox-dialog').getByRole('button', {name: 'Cancel'}).click().catch(() => {});
                    await pause(page, 400);
                    M.afterCancel = await panelState(page);
                }
            }
            // Rule 2a: the stop on "Bullet list" at 1280, narrowed, widened; and on "More" at 560, widened
            await page.setViewportSize({width: 1280, height: 900});
            await openTA();
            const R = (L.shrink = {});
            await clickText('abstract');
            R.in = await press(page, 'Shift+Tab');
            R.end = await press(page, 'End');
            R.left = await press(page, 'ArrowLeft');
            R.out = await press(page, 'Tab');
            await page.setViewportSize({width: 560, height: 900});
            await pause(page, 1200);
            R.narrow = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => ({buttons: t.buttons, stops: t.stops}));
            // widened again with no key pressed in between (the clean read of Rule 2a)
            await page.setViewportSize({width: 1280, height: 900});
            await pause(page, 1200);
            R.wideClean = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => ({stops: t.stops}));
            await clickText('abstract');
            R.wideCleanShiftTab = await press(page, 'Shift+Tab');
            await press(page, 'End');
            await press(page, 'ArrowLeft');
            await press(page, 'Tab');
            await page.setViewportSize({width: 560, height: 900});
            await pause(page, 1200);
            await clickText('abstract');
            R.narrowShiftTab = await press(page, 'Shift+Tab');
            R.narrowTab = await press(page, 'Tab');
            await page.setViewportSize({width: 1280, height: 900});
            await pause(page, 1200);
            R.wide = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => ({stops: t.stops}));
            await clickText('abstract');
            R.wideShiftTab = await press(page, 'Shift+Tab');
            // the stop on "More" at 560, then widened
            await page.setViewportSize({width: 560, height: 900});
            await pause(page, 1200);
            await clickText('abstract');
            R.m_in = await press(page, 'Shift+Tab');
            R.m_end = await press(page, 'End');
            R.m_out = await press(page, 'Tab');
            await page.setViewportSize({width: 1280, height: 900});
            await pause(page, 1200);
            R.m_wide = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => ({stops: t.stops}));
            // the "Custom Page" item's bar by width (OPS's Abstract bar may never overflow)
            const cpw = (L.customPageWidths = {});
            for (const w of [1280, 1024, 900, 800, 700, 560]) {
                await page.setViewportSize({width: w, height: 900});
                const cp = await openCustomPage();
                const t = (await toolbars(page)).find((x) => x.id === cp.id);
                cpw[w] = t ? {width: t.width, more: t.more, n: t.buttons.length} : null;
                if (w === 560) record(`narrow-custompage-560-screen`, await screen(page));
            }
        });

        await leg('formatting', async (L) => {
            await openTA();
            record(`formatting-screen`, await screen(page));
            L.bars = (await toolbars(page)).filter((t) => ['title', 'subtitle'].includes(t.box)).map((t) => ({box: t.box, headerShown: t.headerShown, buttons: t.buttons}));
            L.geometry = await page.evaluate(() =>
                window.tinymce.get().filter((e) => /-(title|subtitle)-control/.test(e.id)).map((e) => {
                    const c = e.getContainer().getBoundingClientRect();
                    const b = e.getContainer().querySelector('.tox-tbtn');
                    const r = b ? b.getBoundingClientRect() : null;
                    return {id: e.id, boxRight: Math.round(c.right), boxTop: Math.round(c.top), boxBottom: Math.round(c.bottom), btnLeft: r && Math.round(r.left), btnRight: r && Math.round(r.right), btnTop: r && Math.round(r.top)};
                }),
            );
            const fmt = page.getByRole('button', {name: 'Formatting', exact: true});
            L.formattingButtons = await fmt.count();
            const title = await clickText('title');
            await page.keyboard.press('ControlOrMeta+a');
            L.tab = await press(page, 'Tab');
            L.enter = await press(page, 'Enter');
            L.popup = await popups(page);
            L.popupGeom = await page.evaluate(() => {
                const o = [...document.querySelectorAll('.tox-tinymce-aux .tox-toolbar__overflow, .tox-tinymce-aux .tox-pop')].find((e) => e.getClientRects().length);
                return o ? Math.round(o.getBoundingClientRect().top) : null;
            });
            record(`formatting-popup-screen`, await screen(page));
            await shot(page, 'formatting-popup');
            L.right = await press(page, 'ArrowRight', 5);
            L.left = await press(page, 'ArrowLeft');
            L.home = await press(page, 'Home');
            L.toBold = await press(page, 'ArrowRight');
            L.endFromBold = await press(page, 'End');
            L.toItalic2 = await press(page, 'ArrowRight');
            L.homeFromItalic = await press(page, 'Home');
            L.toUnderline = [];
            for (let i = 0; i < 6; i++) {
                const f = await press(page, 'ArrowRight');
                L.toUnderline.push(f);
                if (/pop:Underline/.test(f)) break;
            }
            L.enterUnderline = await press(page, 'Enter');
            L.popupAfterEnter = await popups(page);
            L.contentAfterEnter = await content(page, title);
            L.toItalic = await press(page, 'ArrowLeft');
            await page.keyboard.down(' ');
            await pause(page, 50);
            await page.keyboard.up(' ');
            await pause(page, 300);
            L.afterSpace = await focusAt(page);
            L.popupAfterSpace = await popups(page);
            L.contentAfterSpace = await content(page, title);
            L.tabOut = await press(page, 'Tab');
            L.popupAfterTab = await popups(page);
            // Shift+Tab out of the popup
            await clickText('title');
            await press(page, 'Tab');
            L.space = await press(page, ' ');
            L.popupAfterSpaceOpen = await popups(page);
            L.shiftTab = await press(page, 'Shift+Tab');
            L.popupAfterShiftTab = await popups(page);
            // Escape out of the popup
            await clickText('title');
            await press(page, 'Tab');
            await press(page, 'Enter');
            L.escape = await press(page, 'Escape');
            await pause(page, 800);
            L.popupAfterEscape = await popups(page);
            L.stateAfterEscape = await panelState(page);
            // the Subtitle's popup: Tab out goes to the Abstract's bar
            await clickText('subtitle');
            await press(page, 'Tab');
            await press(page, 'Enter');
            L.subtitleTabOut = await press(page, 'Tab');
            // the mouse (Rule 13): each variant on a page opened afresh. `from` puts the focus somewhere first,
            // `open` opens the Title's popup, `then` is the click that should close it.
            const popTop = () => page.evaluate(() => [...document.querySelectorAll('.tox-tinymce-aux .tox-toolbar__overflow, .tox-tinymce-aux .tox-pop')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().top)));
            const boxTop = (b) => page.evaluate((x) => { const e = window.tinymce.get().find((y) => y.id.includes(`-${x}-control`)); const r = e.getContainer().getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }, b);
            const heading = () => page.getByRole('dialog').getByRole('heading', {name: /Title & Abstract/}).first();
            const go = {
                prefix: () => prefix().click(),
                abstract: () => clickText('abstract'),
                title: () => clickText('title'),
                subtitle: () => clickText('subtitle'),
                heading: () => heading().click(),
                fmtTitle: () => fmt.nth(0).click(),
                fmtSubtitle: () => fmt.nth(1).click(),
                keysTitle: async () => { await clickText('title'); await page.keyboard.press('Tab'); await pause(page, 150); await page.keyboard.press('Enter'); },
            };
            const variants = [
                ['prefix', ['fmtTitle'], 'abstract'],
                ['prefix', ['fmtTitle'], 'prefix'],
                ['prefix', ['fmtTitle'], 'subtitle'],
                ['prefix', ['fmtTitle'], 'heading'],
                ['abstract', ['fmtTitle'], 'prefix'],
                ['abstract', ['fmtTitle'], 'abstract'],
                ['title', ['fmtTitle'], 'prefix'],
                [null, ['keysTitle'], 'prefix'],
                [null, ['keysTitle'], 'heading'],
                ['prefix', ['fmtTitle', 'fmtSubtitle'], 'heading'],
                ['prefix', ['fmtTitle', 'fmtSubtitle'], 'abstract'],
                ['prefix', ['fmtTitle', 'fmtSubtitle'], 'prefix'],
                ['title', ['fmtTitle', 'fmtSubtitle'], 'heading'],
            ];
            L.mouse = [];
            for (const [from, open, then] of variants) {
                await openTA();
                const V = {from, open: open.join('+'), then};
                if (from) await go[from]();
                for (const o of open) { await go[o](); await pause(page, 400); }
                V.opened = {focus: await focusAt(page), popup: await popups(page), popTop: await popTop()};
                await go[then]();
                await pause(page, 600);
                V.after = {focus: await focusAt(page), popup: await popups(page)};
                L.mouse.push(V);
                if (open.length === 2 && then === 'heading' && from === 'prefix') {
                    record(`formatting-two-after-heading-screen`, await screen(page));
                    await shot(page, 'formatting-two-after-heading');
                }
            }
            // where the popups open: under or over their box (the Title near the middle, then at the top of the window)
            await openTA();
            L.boxes = {title: await boxTop('title'), subtitle: await boxTop('subtitle')};
            await go.keysTitle();
            await pause(page, 400);
            L.titlePopTop = await popTop();
            await page.keyboard.press('Escape');
            await pause(page, 300);
            await clickText('subtitle');
            await page.keyboard.press('Tab');
            await pause(page, 150);
            await page.keyboard.press('Enter');
            await pause(page, 400);
            L.subtitlePopTop = await popTop();
            await page.keyboard.press('Escape');
            await pause(page, 300);
            await page.evaluate(() => { const e = window.tinymce.get().find((y) => /-title-control/.test(y.id)); e.getContainer().scrollIntoView({block: 'start'}); });
            await pause(page, 400);
            L.boxesScrolled = {title: await boxTop('title')};
            await go.keysTitle();
            await pause(page, 400);
            L.titlePopTopScrolled = await popTop();
            await shot(page, 'formatting-popup-scrolled');
            await page.keyboard.press('Escape');
        });

        await leg('oneline', async (L) => {
            const save = async () => {
                const saved = waitForSave(page, '/publications/');
                await page.getByRole('button', {name: 'Save', exact: true}).click();
                const r = await saved;
                await pause(page, 800);
                return r.status();
            };
            await openTA();
            record(`oneline-screen`, await screen(page));
            let title = await clickText('title');
            const saveRead = async (label) => {
                const saved = waitForSave(page, '/publications/');
                await page.getByRole('button', {name: 'Save', exact: true}).click();
                const r = await saved;
                await pause(page, 800);
                const o = {status: r.status(), sameRead: await content(page, await ed('title'))};
                if (r.status() >= 400) {
                    o.body = (await r.text().catch(() => '')).slice(0, 400);
                    o.fieldErrors = await page.locator('.pkpFieldError:visible').allInnerTexts().catch(() => []);
                    record(`oneline-${label}-refused-screen`, await screen(page));
                }
                await openTA();
                o.reload = await content(page, await ed('title'));
                return o;
            };
            await page.keyboard.type(' one');
            await page.keyboard.press('Enter');
            await page.keyboard.type('two');
            await page.keyboard.press('Shift+Enter');
            await page.keyboard.type('three');
            L.enter = await content(page, title);
            L.lines = await page.evaluate((i) => window.tinymce.get(i).getBody().innerHTML, title);
            L.enterSave = await saveRead('enter');
            // Ctrl+B / I / U
            title = await clickText('title');
            await page.keyboard.press('ControlOrMeta+b');
            await page.keyboard.type(' B');
            await page.keyboard.press('ControlOrMeta+b');
            await page.keyboard.press('ControlOrMeta+i');
            await page.keyboard.type(' I');
            await page.keyboard.press('ControlOrMeta+i');
            await page.keyboard.press('ControlOrMeta+u');
            await page.keyboard.type(' U');
            await page.keyboard.press('ControlOrMeta+u');
            L.keys = await content(page, title);
            L.keysSave = await saveRead('keys');
            // a heading shortcut, Ctrl+K
            title = await clickText('title');
            await page.keyboard.press('Alt+Shift+1');
            await page.keyboard.type(' H');
            L.heading = await content(page, title);
            L.headingBody = await page.evaluate((i) => window.tinymce.get(i).getBody().innerHTML, title);
            await page.keyboard.press('ControlOrMeta+k');
            await pause(page, 500);
            L.ctrlK = {dialog: await page.locator('.tox-dialog').count(), focus: await focusAt(page)};
            if (L.ctrlK.dialog) await page.locator('.tox-dialog').getByRole('button', {name: 'Cancel'}).click().catch(() => {});
            L.headingSave = await saveRead('heading');
            title = await ed('title');
            await page.evaluate((i) => { window.tinymce.get(i).setContent('Toolbar words'); window.tinymce.get(i).fire('change'); }, title);
            L.resetSave = await saveRead('reset');
            title = await ed('title');
            // td5: "strong linked" in the Abstract, bold and link, copied into the Title
            const abs = await ed('abstract');
            await page.frameLocator(`#${abs}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.type('strong linked');
            await page.keyboard.press('Home');
            await page.keyboard.press('Shift+ControlOrMeta+ArrowRight');
            await page.keyboard.press('ControlOrMeta+b');
            await page.keyboard.press('End');
            await page.keyboard.press('Shift+ControlOrMeta+ArrowLeft');
            await (await bar('abstract')).getByRole('button', {name: 'Insert/edit link', exact: true}).click();
            await pause(page, 600);
            // the dialog opens with the focus in "URL" (its label is not tied to the box for role queries)
            await page.locator('.tox-dialog input.tox-textfield').first().fill('https://example.org');
            await page.locator('.tox-dialog').getByRole('button', {name: 'Save'}).click();
            await pause(page, 500);
            L.td5Abstract = await content(page, abs);
            await page.frameLocator(`#${abs}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.press('ControlOrMeta+c');
            await pause(page, 300);
            await clickText('title');
            const beforePaste = await content(page, title);
            await page.keyboard.press('ControlOrMeta+v');
            await pause(page, 600);
            L.td5Pasted = await content(page, title);
            L.td5PasteBy = L.td5Pasted !== beforePaste ? 'keyboard' : null;
            if (!L.td5PasteBy) {
                // the browser's clipboard did not reach the box: the paste through the editor's own paste pipeline
                const html = await page.evaluate((i) => window.tinymce.get(i).getContent(), abs);
                await page.evaluate(([i, h]) => window.tinymce.get(i).execCommand('mceInsertClipboardContent', false, {html: h}), [title, html]);
                await pause(page, 400);
                L.td5Pasted = await content(page, title);
                L.td5PasteBy = 'mceInsertClipboardContent';
            }
            L.td5Save = await save();
            L.td5SameRead = await content(page, title);
            await openTA();
            L.td5Reload = await content(page, await ed('title'));
            record(`oneline-td5-reload-screen`, await screen(page));
            // td6: two lines
            const abs2 = await ed('abstract');
            await page.frameLocator(`#${abs2}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.type('first line');
            await page.keyboard.press('Enter');
            await page.keyboard.type('second line');
            L.td6Abstract = await content(page, abs2);
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.press('ControlOrMeta+c');
            await pause(page, 300);
            title = await ed('title');
            // the Title emptied to its seeded words first
            await page.evaluate((i) => { window.tinymce.get(i).setContent('Toolbar words'); window.tinymce.get(i).fire('change'); }, title);
            await clickText('title');
            const before6 = await content(page, title);
            await page.keyboard.press('ControlOrMeta+v');
            await pause(page, 600);
            L.td6Pasted = await content(page, title);
            L.td6PasteBy = L.td6Pasted !== before6 ? 'keyboard' : null;
            if (!L.td6PasteBy) {
                const html = await page.evaluate((i) => window.tinymce.get(i).getContent(), abs2);
                await page.evaluate(([i, h]) => window.tinymce.get(i).execCommand('mceInsertClipboardContent', false, {html: h}), [title, html]);
                await pause(page, 400);
                L.td6Pasted = await content(page, title);
                L.td6PasteBy = 'mceInsertClipboardContent';
            }
            L.td6Save = await save();
            L.td6SameRead = await content(page, title);
            await openTA();
            L.td6Reload = await content(page, await ed('title'));
            L.td6Heading = await page.evaluate(() => (document.querySelector('[role="dialog"] h1, [role="dialog"] h2') || {}).innerText || null);
            record(`oneline-td6-reload-screen`, await screen(page));
            // a pasted heading and list (td5's other half): through the editor's paste pipeline
            await page.evaluate((i) => { window.tinymce.get(i).setContent('Toolbar words'); window.tinymce.get(i).fire('change'); }, await ed('title'));
            await clickText('title');
            await page.evaluate((i) => window.tinymce.get(i).execCommand('mceInsertClipboardContent', false, {html: ' <h2>Head</h2><ul><li>item</li></ul><s>struck</s> <sup>up</sup>'}), await ed('title'));
            L.headingListPasted = await content(page, await ed('title'));
            L.headingListSave = await save();
            await openTA();
            L.headingListReload = await content(page, await ed('title'));
        });

        await leg('older', async (L) => {
            let {id} = await openCustomPage();
            record(`older-screen`, await screen(page));
            await shot(page, 'older');
            L.hasPattern = await page.evaluate(() => typeof $.pkp.controllers.SiteHandler.prototype.applyToolbarKeyboardPattern);
            L.bar = (await toolbars(page)).find((t) => t.id === id);
            L.aria = await page.locator('.tox-tinymce').filter({has: page.locator(`#${id}_ifr`)}).ariaSnapshot().catch((e) => String(e).slice(0, 200));
            // Rule 1
            await page.locator('input[name="path"]').focus();
            L.fromPath = await press(page, 'Tab', 4);
            L.backFromPreview = await press(page, 'Shift+Tab', 3);
            const intoBar = L.hasPattern === 'function' ? 'Shift+Tab' : 'Alt+F10';
            L.intoBar = intoBar;
            // Rule 3 and td1: "Plain words", Shift+Tab to the bar, the arrows
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            await page.keyboard.type('Plain words');
            L.in = await press(page, intoBar);
            L.right = await press(page, 'ArrowRight', 18);
            L.home = await press(page, 'Home');
            L.left = await press(page, 'ArrowLeft');
            L.end = await press(page, 'End');
            L.td1 = await press(page, 'ArrowLeft', 8);
            L.barNow = (await toolbars(page)).find((t) => t.id === id);
            // td1: Enter on the greyed-out "Remove link" (no link in the text): does anything happen?
            L.removeLinkClass = await page.evaluate((i) => { const b = window.tinymce.get(i).getContainer().querySelector('[aria-label="Remove link"]'); return b ? b.className + ' aria-disabled=' + b.getAttribute('aria-disabled') + ' disabled=' + b.hasAttribute('disabled') : null; }, id);
            await press(page, 'End');
            L.toRemove = [];
            for (let i = 0; i < 6; i++) {
                const f = await press(page, 'ArrowLeft');
                L.toRemove.push(f);
                if (/Remove link/.test(f)) break;
            }
            const beforeRemove = await content(page, id);
            L.enterRemove = await press(page, 'Enter');
            L.removeChanged = (await content(page, id)) !== beforeRemove;
            L.dialogAfterRemove = await page.locator('.tox-dialog').count();
            // Rule 2: the stop on "Paste", Tab out, Shift+Tab back
            await press(page, 'Home');
            L.toPaste = await press(page, 'ArrowRight');
            L.tabOut = await press(page, 'Tab');
            L.shiftBack = await press(page, intoBar);
            L.tabOut2 = await press(page, 'Tab', 2);
            L.shiftBack2 = await press(page, 'Shift+Tab', 2);
            // Rule 6: Alt+F10 with the stop on "Paste"
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            L.altF10 = await press(page, 'Alt+F10');
            // Rule 4: Enter on "Bold" with the words selected (focus stays?), then a click on "Bold" from the text
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+a');
            await press(page, intoBar);
            await press(page, 'Home');
            const toBold = [];
            for (let i = 0; i < 6; i++) {
                const f = await press(page, 'ArrowRight');
                toBold.push(f);
                if (/:Bold t/.test(f)) break;
            }
            L.toBold = toBold;
            L.enterBold = await press(page, 'Enter');
            L.afterEnterBold = await content(page, id);
            L.tabFromBold = await press(page, 'Tab');
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.type(' typed');
            L.afterTabTyping = await content(page, id);
            // the mouse from the text
            const cbar = page.locator('.tox-tinymce').filter({has: page.locator(`#${id}_ifr`)});
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+End');
            await cbar.getByRole('button', {name: 'Italic', exact: true}).click();
            await pause(page, 300);
            L.mouseFromText = await focusAt(page);
            await page.keyboard.type(' clickedItalic');
            L.afterMouseFromText = await content(page, id);
            // A2: a click on "Underline" while "Copy" has the focus
            await page.keyboard.press('ControlOrMeta+End');
            L.a2in = await press(page, intoBar);
            L.a2home = await press(page, 'Home');
            await cbar.getByRole('button', {name: 'Underline', exact: true}).click();
            await pause(page, 300);
            L.a2focus = await focusAt(page);
            const beforeA2 = await content(page, id);
            await page.keyboard.type(' lostwords');
            L.a2content = {before: beforeA2, after: await content(page, id)};
            // Rule 5 and td2: Tab / Shift+Tab from a middle button, Escape with "Escape test"
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.type(' Escape test');
            L.l_in = await press(page, intoBar);
            L.l_home = await press(page, 'Home');
            L.l_right = await press(page, 'ArrowRight', 3);
            L.l_tab = await press(page, 'Tab');
            L.l_back = await press(page, intoBar);
            L.l_shiftTab = await press(page, intoBar);
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            L.td2in = await press(page, intoBar);
            L.td2home = await press(page, 'Home');
            await page.keyboard.press('Escape');
            await pause(page, 1000);
            L.td2 = {
                focus: await focusAt(page),
                windowOpen: await page.locator('form#navigationMenuItemsForm').isVisible().catch(() => false),
                content: await content(page, id),
            };
            record(`older-after-escape-screen`, await screen(page));
            await page.keyboard.type(' afterEscape');
            L.td2typed = await content(page, id);
            // Escape after Enter on "Bold" (the button ran its command)
            await press(page, intoBar);
            await press(page, 'Home');
            await press(page, 'ArrowRight', 3);
            L.enterThenEsc = {enter: await press(page, 'Enter'), escape: await press(page, 'Escape')};
            await pause(page, 600);
            L.enterThenEsc.windowOpen = await page.locator('form#navigationMenuItemsForm').isVisible().catch(() => false);
            // leaving the window with unsaved words: its "Close"
            const dialogs = [];
            const onDialog = (d) => { dialogs.push({type: d.type(), message: d.message()}); (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); };
            page.on('dialog', onDialog);
            try {
                const path = page.locator('input[name="path"]');
                L.pathVisible = await path.isVisible();
                if (L.pathVisible) {
                    await path.fill('u77path');
                    await path.blur();
                }
                const closeBtn = page.locator('[role="dialog"]:visible').filter({has: page.locator('form#navigationMenuItemsForm')}).getByRole('button', {name: 'Close', exact: true});
                await closeBtn.click({timeout: 10_000}).catch((e) => (L.closeError = String(e).slice(0, 200)));
                await pause(page, 1500);
                L.closeDialogs = dialogs.slice();
                L.windowOpenAfterClose = await page.locator('form#navigationMenuItemsForm').isVisible().catch(() => false);
                record(`older-after-close-screen`, await screen(page));
            } finally {
                page.off('dialog', onDialog);
            }
            // a window opened afresh starts its bar at "Copy" (not at the remembered "Paste")
            ({id} = await openCustomPage());
            L.freshStops = (await toolbars(page)).filter((t) => t.id === id).map((t) => t.stops);
        });

        // The Title's save after formatting (Rule 15): which way of formatting the save refuses. Each variant on a
        // page opened afresh, the Title reset to its seeded words first; the PUT's title value is read off the
        // page's own request.
        await leg('titlesave', async (L) => {
            const sent = [];
            const onReq = (r) => {
                if (/\/publications\//.test(r.url()) && ['PUT', 'POST'].includes(r.method())) {
                    try { const b = JSON.parse(r.postData() || '{}'); if (b.title) sent.push(JSON.stringify(b.title)); } catch { /* not JSON */ }
                }
            };
            page.on('request', onReq);
            const variants = {
                popupSelected: async () => { await clickText('title'); await page.keyboard.press('ControlOrMeta+a'); await press(page, 'Tab'); await press(page, 'Enter'); await press(page, 'Enter'); await press(page, 'Escape'); },
                ctrlBSelected: async () => { await clickText('title'); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('ControlOrMeta+b'); },
                ctrlBTyped: async () => { await clickText('title'); await page.keyboard.press('ControlOrMeta+b'); await page.keyboard.type(' B'); await page.keyboard.press('ControlOrMeta+b'); },
                ctrlBTypedOn: async () => { await clickText('title'); await page.keyboard.press('ControlOrMeta+b'); await page.keyboard.type(' B'); await page.keyboard.press('ControlOrMeta+b'); await page.keyboard.type(' plain'); },
                popupTyped: async () => { await clickText('title'); await press(page, 'Tab'); await press(page, 'Enter'); await press(page, 'Enter'); await press(page, 'Shift+Tab'); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' B'); },
                lastWordSelected: async () => { await clickText('title'); await page.keyboard.press('Shift+ControlOrMeta+ArrowLeft'); await page.keyboard.press('ControlOrMeta+b'); },
                firstWordSelected: async () => { await clickText('title', 'home'); await page.keyboard.press('Shift+ControlOrMeta+ArrowRight'); await page.keyboard.press('ControlOrMeta+b'); },
                twoRuns: async () => { await clickText('title'); await page.keyboard.press('ControlOrMeta+i'); await page.keyboard.type(' I'); await page.keyboard.press('ControlOrMeta+i'); await page.keyboard.press('ControlOrMeta+u'); await page.keyboard.type(' U'); await page.keyboard.press('ControlOrMeta+u'); },
            };
            try {
                const only = (process.env.VARIANTS || '').split(',').filter(Boolean);
                for (const [name, fn] of Object.entries(variants)) {
                    if (only.length && !only.includes(name)) continue;
                    await openTA();
                    const t = await ed('title');
                    await page.evaluate((i) => { window.tinymce.get(i).setContent('Toolbar words'); window.tinymce.get(i).fire('change'); }, t);
                    const V = (L[name] = {});
                    await fn();
                    await pause(page, 300);
                    V.content = await content(page, t);
                    V.body = await page.evaluate((i) => window.tinymce.get(i).getBody().innerHTML, t);
                    sent.length = 0;
                    const saved = waitForSave(page, '/publications/');
                    await page.getByRole('button', {name: 'Save', exact: true}).click();
                    const r = await saved;
                    await pause(page, 800);
                    V.status = r.status();
                    V.sentTitle = sent.slice();
                    if (r.status() >= 400) {
                        V.answer = (await r.text().catch(() => '')).slice(0, 300);
                        V.fieldErrors = await page.locator('.pkpFieldError:visible').allInnerTexts().catch(() => []);
                        record(`titlesave-${name}-screen`, await screen(page));
                    }
                    await openTA();
                    V.reload = await content(page, await ed('title'));
                }
            } finally {
                page.off('request', onReq);
            }
        });

        // "More" pressed with the mouse on a page opened afresh (Rule 9): one click, read after a second; at 560
        // and 700 px, with the bar never reached by keys, and after a Tab into and out of the bar.
        await leg('moreclick', async (L) => {
            for (const w of [560, 700]) {
                for (const before of ['none', 'tabbed']) {
                    await page.setViewportSize({width: w, height: 900});
                    await openTA();
                    const V = (L[`${w}-${before}`] = {});
                    V.bar = (await toolbars(page)).filter((t) => t.box === 'abstract').map((t) => t.buttons);
                    const more = (await bar('abstract')).getByRole('button', {name: 'Reveal or hide additional toolbar items'});
                    if (!(await more.count())) { V.more = false; continue; }
                    if (before === 'tabbed') {
                        await clickText('subtitle');
                        await press(page, 'Tab', 2);
                        await press(page, 'Tab');
                    }
                    V.focusBefore = await focusAt(page);
                    await more.click();
                    await pause(page, 1000);
                    V.first = {focus: await focusAt(page), popup: await popups(page)};
                    await more.click();
                    await pause(page, 1000);
                    V.second = {focus: await focusAt(page), popup: await popups(page)};
                    if (w === 560 && before === 'none') record(`moreclick-screen`, await screen(page));
                }
            }
        });

        await leg('unsaved', async (L) => {
            await openTA();
            const id = await clickText('abstract');
            await page.keyboard.type(' unsaved leaving words');
            const dialogs = [];
            const onDialog = (d) => { dialogs.push({type: d.type(), message: d.message()}); d.dismiss().catch(() => {}); };
            page.on('dialog', onDialog);
            try {
            // another page of the panel: "Metadata" (or the side menu's first other publication entry)
            const other = page.getByRole('dialog').getByRole('link', {name: /^(Metadata|Contributors)$/}).first();
            L.otherCount = await other.count();
            if (L.otherCount) {
                L.otherName = (await other.innerText()).trim();
                await other.click();
                await pause(page, 2000);
            }
            L.dialogs = dialogs.slice();
            L.state = await panelState(page);
            record(`unsaved-after-leave-screen`, await screen(page));
            } finally {
                page.off('dialog', onDialog);
            }
            await openTA();
            L.reopened = await content(page, await ed('abstract'));
            void id;
        });
    } catch (e) {
        facts.error = String(e).slice(0, 800);
        await shot(page, 'error').catch(() => {});
    } finally {
        facts.pins = await page.evaluate(() => ({tinymce: window.tinymce && window.tinymce.majorVersion + '.' + window.tinymce.minorVersion})).catch(() => ({}));
        record(`result`, facts);
        await close();
    }
});
