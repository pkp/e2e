// U77 claim check, chunk K3: placeholders, language and direction, what the editor leaves out.
// Spec: docs/specs/U77-the-rich-text-editor.md — Rule 19 (205–214), Rules 21–26 (226–263), Side effects and
// Settings 1–2 (269–288), Cross-feature and the scenario preamble (301–333), register A6, A7 (457–481);
// footnotes b, i, k, l, n, s1, td11, td13–td16, f-a6, f-a7.
//
//   PROBE_FEATURE=U77 PROBE_AGENT=ccU77K3 PROBE_RUN=r1 PROBE_NOTES_FEATURE=U77 PART=fr \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U77/K3/k3.js
//
//   PART=fr     French interface (Rule 21, A6, Setting 1): a scratch journal with fr_CA under "UI", its manager in
//               French on "Title & Abstract" (tooltips, "More" at 560 px, the link window), the "Custom Page" item
//               window and a custom block's "Content" ("Insert Tag" and its menu); publicknowledge as manager.maya in fr_CA, read only (no save, no "Change Language").
//   PART=p1     Setting 1's other end: a journal whose primary language is French (English second), its manager signing
//               in on the journal's own Login page from a browser that prefers German; the interface it lands in.
//   PART=ph     placeholders (Rule 19, td11): "Edit Template" of "Submission Declined", typed "{$contextName}", the
//               cursor and Backspace/Delete around it, undo, Save, reopen; "Insert Content" there; the decision
//               page's "Insert Content" (decision 8); "{$contextName}" typed in the "Abstract" (not saved).
//   PART=misc   Rules 24–26, Side effects, Setting 2, cross-feature spot checks: menu bar / status line / notices on
//               every bar, the right-click, "café – naïve" in a "Custom Page" (Source code, Save, reopen) and in the
//               "Abstract" (Save, reload), typing sends nothing, a picture uploads at once, allowed_title_html at its
//               default and (EMULATED: the form's validElements rewritten in the page's own answer, since the config
//               file is not ours to edit) at "b,i,sup,sub,s", the "TinyMCE Plugin" row, the wizard's title box.
//   PART=st     Setting 2 alone (the same drive as in misc), for a rerun of that leg.
//   PART=ar     right-to-left (Rules 22–23, A7, td14, td15): INSTALLS ARABIC ON THE SITE as admin (Administration ›
//               Site Settings › Languages › "Install Locale") and REMOVES IT in a finally; a scratch journal with
//               en+ar under UI/Forms/Submissions; English interface then Arabic interface on "Title & Abstract" and
//               the "Custom Page" item window. Run the r1 and r2 of this part one after the other per app, never
//               at once (each removes the language the other uses).
// PROBE_RUN (r1, r2) keeps two runs apart; every output carries it. Nothing reads another script's file.
// No assertions: facts go to k3-<part>-<run>-<app>.json, snapshots to <part>-NN-…-<run>-<app>.json/.png.
const path = require('path');
const {forEachApp, launch, signIn, switchLanguage, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');

const T = 30_000;
const PARTS = (process.env.PART || 'fr,p1,ph,misc,ar').split(',').map((s) => s.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const FIGURE = path.resolve(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/figure.png');

// ------------------------------------------------------------------ page reads
const focusAt = (page) =>
    page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return 'none';
        if (el.tagName === 'IFRAME') return `content:${el.id.replace(/_ifr$/, '')}`;
        if (el === document.body) return 'body';
        const name = el.getAttribute('aria-label') || el.getAttribute('title') || (el.innerText || '').trim().slice(0, 40) || el.name || el.id;
        const c = el.closest('.tox-tinymce');
        const ifr = c && c.querySelector('iframe');
        const where = el.closest('.tox-dialog') ? ' [dialog]' : el.closest('.tox-tinymce-aux') ? ' [aux]' : ifr ? ` [bar of ${ifr.id.replace(/_ifr$/, '')}]` : '';
        let x = null;
        try { x = Math.round(el.getBoundingClientRect().left); } catch (e) { /* */ }
        return `${el.tagName.toLowerCase()}:${name}${where} x=${x}`;
    });
const press = async (page, key, n = 1) => {
    const seq = [];
    for (let i = 0; i < n; i++) {
        await page.keyboard.press(key);
        await sleep(180);
        seq.push(await focusAt(page));
    }
    return seq;
};

// Every editor on the page: its bar's buttons (label, tooltip, left edge, in visual order), the parts the editor
// leaves out, the direction of the container and the text, and the editor's own options.
const bars = (page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('.tox-tinymce')].map((c) => {
            const ifr = c.querySelector('iframe');
            const id = ifr ? ifr.id.replace(/_ifr$/, '') : null;
            const ed = id && window.tinymce ? window.tinymce.get(id) : null;
            const btns = [...c.querySelectorAll('.tox-editor-header button, .tox-editor-header .tox-split-button')].filter((b) => b.getClientRects().length);
            let body = null;
            try {
                const b = ifr && ifr.contentDocument && ifr.contentDocument.body;
                if (b) {
                    const cs = ifr.contentWindow.getComputedStyle(b);
                    body = {dir: b.getAttribute('dir'), htmlDir: b.ownerDocument.documentElement.getAttribute('dir'), direction: cs.direction, textAlign: cs.textAlign, spellcheck: b.getAttribute('spellcheck'), spellcheckProp: b.spellcheck, contenteditable: b.getAttribute('contenteditable')};
                }
            } catch (e) { body = {error: String(e)}; }
            const opt = (k) => { try { return ed.options.get(k); } catch (e) { return undefined; } };
            const vis = (sel) => [...c.querySelectorAll(sel)].some((e) => e.getClientRects().length);
            return {
                id,
                shown: c.getClientRects().length > 0,
                containerDir: c.getAttribute('dir'),
                containerDirection: getComputedStyle(c).direction,
                rtlClass: /tox-tinymce--rtl/.test(c.className) || !!c.closest('[class*="--rtl"]'),
                buttons: btns.map((b) => ({label: b.getAttribute('aria-label'), title: b.getAttribute('title'), text: (b.innerText || '').trim().slice(0, 30) || null, x: Math.round(b.getBoundingClientRect().left), tab: b.getAttribute('tabindex'), disabled: b.disabled || b.getAttribute('aria-disabled') === 'true'})).sort((a, b2) => a.x - b2.x),
                menubar: vis('.tox-menubar'),
                statusbar: vis('.tox-statusbar'),
                statusbarText: (c.querySelector('.tox-statusbar') || {}).innerText || null,
                promotion: vis('.tox-promotion'),
                notices: [...c.querySelectorAll('.tox-notification')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()),
                body,
                options: ed ? {language: opt('language'), directionality: opt('directionality'), menubar: opt('menubar'), statusbar: opt('statusbar'), contextmenu: opt('contextmenu'), browser_spellcheck: opt('browser_spellcheck'), entity_encoding: opt('entity_encoding'), valid_elements: opt('valid_elements'), license_key: opt('license_key')} : null,
            };
        }),
    );
const pageNotices = (page) => page.evaluate(() => ({
    toxNotifications: [...document.querySelectorAll('.tox-notification, .tox-notifications-container')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()),
    promotion: [...document.querySelectorAll('.tox-promotion')].filter((e) => e.getClientRects().length).length,
}));
// The typed text's place in a box: how far its first paragraph's text sits from the box's left and right edges.
const textPlace = (page, id) =>
    page.evaluate((i) => {
        const ed = window.tinymce.get(i);
        if (!ed) return {error: 'no editor'};
        const b = ed.getBody();
        const ps = [...b.querySelectorAll('p')].filter((p) => p.textContent.trim());
        const p = ps[ps.length - 1] || b;
        const r = ed.getDoc().createRange();
        r.selectNodeContents(p);
        const rr = r.getBoundingClientRect();
        const bb = b.getBoundingClientRect();
        const cs = ed.getWin().getComputedStyle(p);
        return {text: p.textContent.slice(0, 60), fromLeft: Math.round(rr.left - bb.left), fromRight: Math.round(bb.right - rr.right), boxWidth: Math.round(bb.width), direction: cs.direction, textAlign: cs.textAlign, bodyDir: b.getAttribute('dir')};
    }, id);
const content = (page, id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent() : null), id).catch(() => null);
const rawBody = (page, id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getBody().innerHTML : null), id).catch(() => null);
const editorIds = (page) => page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id) : []));
const waitEd = (page, id, t = T) => page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: t});
const clickInto = async (page, id) => { await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await sleep(150); };
const typeAtEnd = async (page, id, text) => { await clickInto(page, id); await page.keyboard.press('Control+End'); await page.keyboard.type(text); await sleep(250); };

forEachApp(async (app) => {
    const isOPS = app.name === 'ops';
    const run = process.env.PROBE_RUN || 'r0';
    const F = {app: app.name, run, parts: PARTS};
    const rec = (part) => record(`k3-${part}`, F[part] || {}, {merge: false});
    const snap = async (page, name, extra) => {
        let s = null;
        try { s = await screen(page); } catch (e) { s = {error: String(e.message || e)}; }
        record(name, {...s, extra: extra === undefined ? null : extra});
        await shot(page, name).catch(() => {});
        return s;
    };
    const ctxUrl = (ctx, p, locale = '') => app.url(`/index.php/${ctx}${locale ? `/${locale}` : ''}${p}`);
    const taUrl = (ctx, sub, locale = '') => ctxUrl(ctx, `/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_${sub.publicationId}_titleAbstract`, locale);
    const openTA = async (page, url) => {
        await page.goto('about:blank');
        await page.goto(url);
        await page.waitForFunction(() => window.tinymce && window.tinymce.get().length >= 3 && window.tinymce.get().every((e) => e.initialized), null, {timeout: 60_000});
        await idle(page);
        await sleep(900);
        const ids = await editorIds(page);
        return {ids, title: ids.find((i) => /-title-control/.test(i)), subtitle: ids.find((i) => /subtitle-control/.test(i)), abstract: ids.find((i) => /abstract-control/.test(i))};
    };
    const idFor = (ids, kind, locale) => ids.find((i) => new RegExp(`(^|-)${kind}-control-${locale}$`).test(i)) || null;
    // the "Custom Page" item window through the items table's header link (any interface language)
    const openCustomPage = async (page, ctx, locale = '') => {
        await page.goto('about:blank');
        await page.goto(ctxUrl(ctx, '/management/settings/website#setup/navigationMenus', locale));
        const items = page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]:visible').first();
        await items.waitFor({timeout: T});
        await idle(page);
        const add = page.locator('div.pkp_controllers_grid').filter({has: page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]')}).locator('.header a').first();
        const sel = page.locator('form#navigationMenuItemsForm select[name="menuItemType"]');
        for (let i = 0; i < 3 && !(await sel.isVisible().catch(() => false)); i++) { await add.click().catch(() => {}); await sel.waitFor({timeout: 8000}).catch(() => {}); }
        await idle(page);
        await sel.selectOption('NMI_TYPE_CUSTOM');
        await sleep(800);
        const id = await page.locator('form#navigationMenuItemsForm textarea[name="content[en]"]').getAttribute('id');
        await waitEd(page, id);
        await sleep(600);
        return {id, add};
    };
    const taDirs = (page) => page.locator('form#navigationMenuItemsForm textarea[name^="content"]').evaluateAll((ts) => ts.map((t) => `${t.name} dir=${t.getAttribute('dir')}`));
    const reopenSamePage = async (page, add) => {
        await sleep(1500);
        const sel = page.locator('form#navigationMenuItemsForm select[name="menuItemType"]');
        for (let i = 0; i < 3 && !(await sel.isVisible().catch(() => false)); i++) { await add.click().catch(() => {}); await sel.waitFor({timeout: 8000}).catch(() => {}); }
        await idle(page);
        await sel.selectOption('NMI_TYPE_CUSTOM');
        await sleep(800);
        const out = {};
        for (const l of ['en', 'ar']) {
            const id = await page.locator(`form#navigationMenuItemsForm textarea[name="content[${l}]"]`).getAttribute('id').catch(() => null);
            if (!id) continue;
            await waitEd(page, id).catch(() => {});
            if (l === 'ar') await clickInto(page, (await page.locator('form#navigationMenuItemsForm textarea[name="content[en]"]').getAttribute('id')));
            await page.locator(`[id="${id}_ifr"]`).waitFor({state: 'visible', timeout: 5000}).catch(() => {});
            if (await page.locator(`[id="${id}_ifr"]`).isVisible().catch(() => false)) { await clickInto(page, id); await page.keyboard.type('abc'); await sleep(300); }
            out[l] = await textPlace(page, id);
        }
        out.textareaDir = await taDirs(page);
        return out;
    };
    const itemWin = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('form#navigationMenuItemsForm')}).first();
    // leave a legacy window by its own Cancel, the confirm answered and recorded
    const cancelLegacy = async (page, win, name) => {
        const asked = [];
        const h = async (d) => { asked.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); };
        page.on('dialog', h);
        const t0 = Date.now();
        const c = win.locator('a.cancelButton, a:text-is("Cancel"), a:text-is("Annuler"), a:text-is("إلغاء")').first();
        if (await c.count()) await c.click().catch(() => {}); else await win.getByRole('button', {name: /^(Close|Fermer|إغلاق)/}).first().click().catch(() => {});
        await sleep(1500);
        const cf = page.locator('.pkp_modal_confirmation:visible, [data-cy="dialog"]:visible');
        const confirmText = (await cf.count()) ? flat(await cf.last().innerText({timeout: 2000}).catch(() => null), 300) : null;
        if (confirmText) {
            await page.locator('.pkp_modal_confirmation:visible, [data-cy="dialog"]:visible').last().getByRole('button', {name: /^(OK|Yes|Oui|نعم|موافق)$/}).first().click().catch(() => {});
            await sleep(900);
        }
        page.off('dialog', h);
        const out = {browserDialogs: asked, confirmText, windowOpenAfter: await win.isVisible().catch(() => false), ms: Date.now() - t0};
        if (name) await snap(page, name, out);
        return out;
    };

    // Setting 2 ("allowed_title_html"): a paste into the Title and the popup's "Underline", at the default and EMULATED
    const setting2 = async (page, S, o) => {
        let ed = await openTA(page, taUrl(S.t, S.sub));
        // Setting 2: allowed_title_html at its default: a paste into the Title, the popup's buttons
        const html = '<b>B</b> <i>I</i> <u>U</u> <sup>2</sup> <sub>3</sub> <s>S</s> <em>EM</em> <strong>ST</strong> <a href="https://example.org/">A</a> <span style="color:red">R</span>';
        const pasteInto = async (id) => {
            await page.evaluate(async (h2) => {
                await navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([h2], {type: 'text/html'}), 'text/plain': new Blob(['plain'], {type: 'text/plain'})})]);
            }, html);
            await clickInto(page, id);
            await page.keyboard.press('Control+a');
            await page.keyboard.press('Control+v');
            await sleep(600);
            return content(page, id);
        };
        // the popup's "Underline" pressed alone on a fresh word: the word selected, "Formatting" pressed, then "Underline"
        const underlineByPopup = async (id) => {
            const e2 = await openTA(page, taUrl(S.t, S.sub));
            id = e2.title;
            await clickInto(page, id);
            await page.keyboard.press('Control+a');
            await page.keyboard.type('Plain');
            await page.keyboard.press('Control+a');
            const bar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)});
            await bar.locator('.tox-editor-header button').first().click();
            await sleep(500);
            await page.locator('.tox-tinymce-aux .tox-tbtn[aria-label="Underline"]').first().click();
            await sleep(400);
            return {content: await content(page, id)};
        };
        o.titleDefault = {pasted: await pasteInto(ed.title), validElements: ((await bars(page)).find((b) => b.id === ed.title) || {}).options};
        const tbar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${ed.title}_ifr"]`)});
        await tbar.locator('.tox-editor-header button').first().click();
        await sleep(500);
        o.titleDefault.popup = await page.evaluate(() => [...document.querySelectorAll('.tox-tinymce-aux .tox-tbtn')].filter((b) => b.getClientRects().length).map((b) => b.getAttribute('aria-label')));
        await snap(page, 'm-06-title-pasted-default', o.titleDefault);
        // the popup's Underline on the whole title (still selected): the popup's "Underline" pressed alone
        await page.locator('h1, h2').first().click().catch(() => {});
        await sleep(300);
        o.titleDefault.underlinePopup = await underlineByPopup(ed.title);

        // Setting 2, the other end, EMULATED: validElements "b,i,sup,sub,s" in the page's own answers
        const seen = [];
        await page.route(/.*/, async (route) => {
            const rq = route.request();
            if (!['document', 'xhr', 'fetch'].includes(rq.resourceType())) return route.fallback();
            const resp = await route.fetch().catch(() => null);
            if (!resp) return route.fallback();
            const body = await resp.text().catch(() => null);
            if (body && body.includes('validElements')) {
                const out = body.replace(/("validElements"\s*:\s*")b,i,u,sup,sub(")/g, '$1b,i,sup,sub,s$2').replace(/(\\"validElements\\"\s*:\s*\\")b,i,u,sup,sub(\\")/g, '$1b,i,sup,sub,s$2');
                seen.push({url: rq.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120), changed: out !== body});
                return route.fulfill({response: resp, body: out});
            }
            return route.fulfill({response: resp, body});
        });
        ed = await openTA(page, taUrl(S.t, S.sub));
        o.emulated = {answersRewritten: seen, validElements: ((await bars(page)).find((b) => b.id === ed.title) || {}).options};
        o.emulated.pasted = await pasteInto(ed.title);
        const tbar2 = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${ed.title}_ifr"]`)});
        await tbar2.locator('.tox-editor-header button').first().click();
        await sleep(500);
        o.emulated.popup = await page.evaluate(() => [...document.querySelectorAll('.tox-tinymce-aux .tox-tbtn')].filter((b) => b.getClientRects().length).map((b) => b.getAttribute('aria-label')));
        await snap(page, 'm-07-title-pasted-emulated', o.emulated);
        await page.locator('h1, h2').first().click().catch(() => {});
        await sleep(300);
        o.emulated.underlinePopup = await underlineByPopup(ed.title);
        await page.locator('h1, h2').first().click().catch(() => {});
        await page.unroute(/.*/);
    };

    const scratch = async (prefix, ctxOpts = {}, subOpts = {}, extraUsers = []) => {
        const t = tag(prefix);
        const users = [{username: `${t}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ann', familyName: 'Author'}, ...extraUsers.map((u) => ({...u, username: `${t}${u.username}`}))];
        const c = await app.api.createContext({tag: t, users, ...ctxOpts});
        const sub = subOpts === null ? null : await app.api.createSubmission({tag: t, context: t, submitter: `${t}au`, title: 'Rich text check', abstract: 'Seeded abstract words.', ...subOpts});
        return {t, mg: `${t}mg`, au: `${t}au`, sub, context: c};
    };

    // ================================================================== fr
    if (PARTS.includes('fr')) {
        const o = (F.fr = {});
        const S = await scratch('u77k3f', {context: {supportedLocales: ['en', 'fr_CA']}, plugins: {customblockmanagerplugin: {enabled: true}}});
        o.ctx = S.t;
        const {page, close} = await launch(app);
        try {
            await signIn(page, S.mg, {contextPath: S.t});
            // English first, for the contrast
            let ed = await openTA(page, taUrl(S.t, S.sub));
            await snap(page, 'fr-01-ta-en');
            o.enBars = await bars(page);
            o.enLang = await page.evaluate(() => document.documentElement.lang);
            // "Change Language" from the dashboard, then the page again (no locale in the address)
            await page.goto(ctxUrl(S.t, '/dashboard/editorial'));
            await idle(page);
            await switchLanguage(page, 'fr_CA');
            o.afterSwitchUrl = page.url().replace(/^https?:\/\/[^/]+/, '');
            ed = await openTA(page, taUrl(S.t, S.sub, 'fr_CA'));
            await snap(page, 'fr-02-ta-fr');
            o.frLang = await page.evaluate(() => document.documentElement.lang);
            o.frBars = await bars(page);
            o.frIds = ed.ids;
            await loc(page, 'Title & Abstract (fr_CA): the Abstract bar\'s "Gras"', page.locator('.tox-tinymce').filter({has: page.locator(`[id="${ed.abstract}_ifr"]`)}).getByRole('button', {name: 'Gras', exact: true}));
            await loc(page, 'Title & Abstract (fr_CA): the Title\'s "Mise en forme"', page.locator('.tox-tinymce').filter({has: page.locator(`[id="${ed.title}_ifr"]`)}).getByRole('button', {name: 'Mise en forme'}));
            // the Title's popup in French
            const tbar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${ed.title}_ifr"]`)});
            await tbar.locator('.tox-editor-header button').first().click();
            await sleep(500);
            o.frTitlePopup = await page.evaluate(() => [...document.querySelectorAll('.tox-tinymce-aux .tox-toolbar__overflow .tox-tbtn, .tox-pop .tox-tbtn')].filter((b) => b.getClientRects().length).map((b) => b.getAttribute('aria-label')));
            await snap(page, 'fr-03-ta-fr-title-popup', {popup: o.frTitlePopup});
            await page.locator('h1, h2').first().click().catch(() => {});
            await sleep(400);
            // the link window from the Abstract's link button
            const abar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${ed.abstract}_ifr"]`)});
            await clickInto(page, ed.abstract);
            const linkBtn = abar.getByRole('button', {name: /lien/i}).first();
            o.frLinkButton = await linkBtn.getAttribute('aria-label').catch(() => null);
            await linkBtn.click();
            const dlg = page.locator('.tox-dialog').first();
            await dlg.waitFor({timeout: 10_000}).catch(() => {});
            await sleep(500);
            o.frLinkWindow = await dlg.evaluate((d) => ({
                title: (d.querySelector('.tox-dialog__title') || {}).innerText || null,
                labels: [...d.querySelectorAll('label')].map((l) => l.innerText.trim()).filter(Boolean),
                buttons: [...d.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()).filter(Boolean),
                selects: [...d.querySelectorAll('select option')].map((x) => x.innerText.trim()),
            })).catch((e) => ({error: String(e.message)}));
            await snap(page, 'fr-04-ta-fr-link-window', o.frLinkWindow);
            await dlg.locator('.tox-dialog__footer button').filter({hasText: /Annuler|Cancel/}).first().click().catch(() => {});
            await sleep(500);
            o.linkWindowGone = !(await dlg.isVisible().catch(() => false));
            // narrow: "More"
            await page.setViewportSize({width: 560, height: 900});
            await sleep(1200);
            o.frNarrowBars = (await bars(page)).map((b) => ({id: b.id, buttons: b.buttons.map((x) => `${x.label}|${x.title}`)}));
            await snap(page, 'fr-05-ta-fr-560');
            const more = page.locator('.tox-tinymce .tox-editor-header button[data-mce-name="overflow-button"], .tox-tinymce .tox-editor-header button[aria-label*="…"], .tox-tinymce .tox-editor-header button[aria-label*="..."]');
            o.frMoreCount = await more.count();
            o.frMore = await more.evaluateAll((bs) => bs.map((b) => ({label: b.getAttribute('aria-label'), title: b.getAttribute('title'), x: Math.round(b.getBoundingClientRect().left)}))).catch(() => []);
            await page.setViewportSize({width: 1280, height: 900});
            await sleep(600);

            // the "Custom Page" item window in French: "Insert Tag" (A6)
            const cp = await openCustomPage(page, S.t, 'fr_CA');
            await snap(page, 'fr-06-custompage-fr');
            o.frCustomPage = (await bars(page)).filter((b) => b.id === cp.id);
            const cpBar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${cp.id}_ifr"]`)});
            const tagBtn = cpBar.locator('.tox-editor-header button').last();
            o.frInsertTagButton = {label: await tagBtn.getAttribute('aria-label').catch(() => null), title: await tagBtn.getAttribute('title').catch(() => null)};
            await loc(page, 'Custom Page item window (fr_CA): the "Content" bar\'s last button ("Insert Tag")', tagBtn);
            await tagBtn.click();
            await sleep(600);
            o.frInsertTagMenu = await page.evaluate(() => [...document.querySelectorAll('.tox-menu .tox-collection__item')].filter((e) => e.getClientRects().length).map((e) => ({text: e.innerText.trim(), disabled: e.getAttribute('aria-disabled')})));
            await snap(page, 'fr-07-custompage-fr-insert-tag-menu', o.frInsertTagMenu);
            await itemWin(page).locator('h1, h2').first().click().catch(() => {});
            await sleep(400);
            o.frCustomPageLeave = await cancelLegacy(page, itemWin(page), 'fr-08-custompage-fr-left');

            // a custom block's "Content" in French
            await page.goto('about:blank');
            await page.goto(ctxUrl(S.t, '/management/settings/website', 'fr_CA'));
            await idle(page);
            await page.locator('#plugins-button').first().click();
            await idle(page);
            const row = page.locator('tr.gridRow[id$="-row-customblockmanagerplugin"]').first();
            await row.waitFor({timeout: T});
            const rid = await row.getAttribute('id');
            await row.locator('a.show_extras').first().click().catch(() => {});
            await sleep(500);
            o.frCbmLinks = await page.locator(`[id="${rid}-control-row"] a`).evaluateAll((as) => as.filter((a) => a.getClientRects().length).map((a) => ({text: a.innerText.trim(), id: a.id})));
            const manage = page.locator(`[id="${rid}-control-row"] a`).filter({visible: true}).first();
            await manage.click();
            const mgr = page.locator('[role="dialog"]:visible').filter({has: page.locator('[id*="customblock"]')}).first();
            await mgr.locator('.pkp_controllers_grid .header a').first().waitFor({timeout: T});
            await idle(page);
            o.frCbmHeaderLinks = await mgr.locator('.pkp_controllers_grid .header a').allInnerTexts();
            await mgr.locator('.pkp_controllers_grid .header a').first().click();
            const ta = page.locator('form#customBlockForm textarea[name^="blockContent"]').first();
            await ta.waitFor({state: 'attached', timeout: T});
            await idle(page);
            const bid = await ta.getAttribute('id');
            await waitEd(page, bid);
            await sleep(600);
            await snap(page, 'fr-09-customblock-fr');
            o.frBlockBar = (await bars(page)).filter((b) => b.id === bid);
            const bBar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${bid}_ifr"]`)});
            const bTag = bBar.locator('.tox-editor-header button').last();
            o.frBlockTagButton = {label: await bTag.getAttribute('aria-label').catch(() => null), title: await bTag.getAttribute('title').catch(() => null)};
            await bTag.click();
            await sleep(600);
            o.frBlockTagMenu = await page.evaluate(() => [...document.querySelectorAll('.tox-menu .tox-collection__item')].filter((e) => e.getClientRects().length).map((e) => ({text: e.innerText.trim(), disabled: e.getAttribute('aria-disabled')})));
            await snap(page, 'fr-10-customblock-fr-insert-tag-menu', o.frBlockTagMenu);
            await loc(page, 'Custom block window (fr_CA): the "Insert Tag" menu\'s one item', page.locator('.tox-menu .tox-collection__item').first());
            await page.locator('[role="dialog"]:visible').filter({has: page.locator('form#customBlockForm')}).last().locator('h1, h2').first().click().catch(() => {});
            await sleep(400);
            o.frBlockLeave = await cancelLegacy(page, page.locator('[role="dialog"]:visible').filter({has: page.locator('form#customBlockForm')}).last(), 'fr-11-customblock-fr-left');

        } catch (e) {
            o.error = String(e.stack || e).slice(0, 1500);
            await shot(page, 'fr-error').catch(() => {});
        } finally {
            await close();
        }
        // publicknowledge, read only, manager.maya in fr_CA by address
        const {page: p2, close: close2} = await launch(app);
        try {
            const {table, id} = app.contextTables;
            const row = sql(app, `select s.submission_id, s.current_publication_id from submissions s join ${table} c on c.${id} = s.context_id where c.path = 'publicknowledge' and s.current_publication_id is not null order by s.submission_id limit 1`).split('\n')[0].split('|');
            const pk = {submissionId: Number(row[0]), publicationId: Number(row[1])};
            o.pk = pk;
            if (!pk.submissionId) {
                o.pkNoSubmission = 'publicknowledge holds no submission with a publication: nothing to open';
                throw new Error('no submission on publicknowledge');
            }
            await signIn(p2, 'manager.maya', {contextPath: 'publicknowledge'});
            const e2 = await openTA(p2, taUrl('publicknowledge', pk, 'fr_CA'));
            await snap(p2, 'fr-13-pk-maya-ta-fr', {ids: e2.ids});
            o.pkLang = await p2.evaluate(() => document.documentElement.lang);
            o.pkBars = (await bars(p2)).map((b) => ({id: b.id, buttons: b.buttons.map((x) => x.label)}));
            await openTA(p2, taUrl('publicknowledge', pk, 'en'));
            o.pkBackToEn = await p2.evaluate(() => document.documentElement.lang);
        } catch (e) {
            o.pkError = String(e.stack || e).slice(0, 1200);
        } finally {
            await close2();
        }
        rec('fr');
    }


    // ================================================================== p1 (Setting 1's other end)
    if (PARTS.includes('p1')) {
        const o = (F.p1 = {});
        try {
            // Setting 1, the other end: a journal whose primary language is French
            // (a fresh browser whose own preference is German, which the journal lacks; the journal's own Login
            // page with no language in its address)
            const P = await scratch('u77k3p', {context: {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], name: {fr_CA: 'Revue K3', en: 'K3 Journal'}}});
            const B = await launch(app);
            const pp = B.page;
            try {
                await pp.context().setExtraHTTPHeaders({'Accept-Language': 'de-DE,de;q=0.9'});
                await pp.goto(ctxUrl(P.t, '/login'));
                await idle(pp);
                o.frPrimaryLogin = {url: pp.url().replace(/^https?:\/\/[^/]+/, ''), lang: await pp.evaluate(() => document.documentElement.lang)};
                const lf = pp.locator('form#login');
                await lf.locator('input[name="username"]').fill(P.mg);
                await lf.locator('input[name="password"]').evaluate((i) => i.removeAttribute('maxlength'));   // users.md "Maxlength trap"
                await lf.locator('input[name="password"]').fill(require("../../../data/users").getPassword(P.mg));
                await Promise.all([pp.waitForURL((u) => /signIn|dashboard|submissions/.test(u.pathname), {timeout: 60_000}), lf.locator('button[type="submit"], input[type="submit"]').first().click()]);
                await idle(pp);
                if (/\/login/.test(new URL(pp.url()).pathname)) {
                    o.loginRefused = await snap(pp, 'p1-00-login-answer').then((x) => flat(x && x.text && x.text.main, 400));
                }
                await idle(pp);
                o.frPrimaryLanding = {url: pp.url().replace(/^https?:\/\/[^/]+/, ''), lang: await pp.evaluate(() => document.documentElement.lang)};
                const ep = await openTA(pp, taUrl(P.t, P.sub));
                o.frPrimaryUrl = pp.url().replace(/^https?:\/\/[^/]+/, '');
                o.frPrimaryLang = await pp.evaluate(() => document.documentElement.lang);
                o.frPrimaryBars = (await bars(pp)).map((b) => ({id: b.id, buttons: b.buttons.map((x) => x.label)}));
                await snap(pp, 'p1-01-ta-primary-fr-journal', {ids: ep.ids});
            } finally {
                await B.close();
            }
        } catch (e) {
            o.error = String(e.stack || e).slice(0, 1500);
        }
        rec('p1');
    }

    // ================================================================== ph
    if (PARTS.includes('ph')) {
        const o = (F.ph = {});
        const S = await scratch('u77k3h');
        o.ctx = S.t;
        const {page, close} = await launch(app);
        try {
            await signIn(page, S.mg, {contextPath: S.t});
            const {ManageEmailsPage} = require('../../../pages/EmailsPages');
            const m = new ManageEmailsPage(page, S.t);
            const openTpl = async () => {
                await page.goto('about:blank');
                await m.goto();
                const r = await m.openEmail('Submission Declined');
                if (r.kind === 'several') {
                    const rows = await m.templateRowsRead(r.window);
                    o.templateRows = rows;
                    return m.openTemplate(r.window, rows[0].name);
                }
                return r.window;
            };
            let win = await openTpl();
            const bid = m.bodyId();
            await snap(page, 'ph-01-edit-template');
            o.tplBars = await bars(page);
            o.bodyBefore = await content(page, bid);
            await clickInto(page, bid);
            await page.keyboard.press('Control+End');
            await page.keyboard.press('Enter');
            await page.keyboard.type('Hello {$contextName} there');
            await sleep(400);
            o.typed = {raw: await rawBody(page, bid), tagCount: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag, .mceNonEditable').count()};
            await snap(page, 'ph-02-typed', o.typed);
            // the cursor leaves the box
            await m.subjectBox().click();
            await sleep(500);
            o.afterBlur = {tagCount: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag, .mceNonEditable').count(), rawTail: (await rawBody(page, bid) || '').slice(-300)};
            await snap(page, 'ph-03-after-blur', o.afterBlur);
            // the label's look
            o.labelStyle = await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').last().evaluate((s) => {
                const c = getComputedStyle(s);
                return {text: s.textContent, shown: s.innerText, fontSize: c.fontSize, color: c.color, textTransform: c.textTransform, fontWeight: c.fontWeight, contenteditable: s.getAttribute('contenteditable'), cls: s.className};
            }).catch((e) => ({error: String(e.message)}));
            const caret = () => page.evaluate((i) => {
                const ed = window.tinymce.get(i);
                const r = ed.selection.getRng();
                const n = r.startContainer;
                const inTag = !!(n.nodeType === 1 ? n.closest && n.closest('.pkpTag') : n.parentElement && n.parentElement.closest('.pkpTag'));
                const host = n.nodeType === 3 ? n.parentElement : n;
                let before = '';
                try { const rr = ed.getDoc().createRange(); rr.setStart(host.closest('p') || ed.getBody(), 0); rr.setEnd(r.startContainer, r.startOffset); before = rr.toString(); } catch (e) { before = 'n/a'; }
                return {node: n.nodeType === 3 ? `#text "${n.textContent.slice(0, 30)}"` : `<${n.nodeName.toLowerCase()} class="${n.className || ''}">`, offset: r.startOffset, inTag, textBeforeCaret: before.slice(-30)};
            }, bid);
            const tagN = () => page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').count();
            // typed by hand, before any save: the cursor and Backspace beside the typed text
            await clickInto(page, bid);
            await page.keyboard.press('Control+End');
            for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft');
            await sleep(200);
            o.typedCaretAfter = await caret();
            await page.keyboard.press('ArrowLeft');
            await sleep(200);
            o.typedCaretOneLeft = await caret();
            await page.keyboard.press('End');
            for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft');
            await page.keyboard.press('Backspace');
            await sleep(300);
            o.typedAfterBackspace = {content: (await content(page, bid) || '').slice(-80), tags: await tagN()};
            await page.keyboard.press('Control+z');
            await sleep(300);
            o.typedAfterUndo = {content: (await content(page, bid) || '').slice(-80), tags: await tagN()};
            // Save, with the save's own request body read
            let posted = null;
            const onReq = (r) => { if (/\/emailTemplates/.test(r.url()) && r.method() !== 'GET') posted = (r.postData() || '').slice(0, 4000); };
            page.on('request', onReq);
            await m.save(win);
            page.off('request', onReq);
            o.savedBody = posted && (posted.match(/Hello[^"<]{0,60}there/) || [null])[0];
            o.savedHasPlaceholder = posted ? posted.includes('{$contextName}') : null;
            await sleep(800);
            await snap(page, 'ph-06-after-save');
            // reopen, with the window's own GET read
            let got = null;
            const onResp = async (r) => { if (/\/api\/v1\/(emailTemplates|mailables)\//.test(r.url()) && r.request().method() === 'GET') { const t = await r.text().catch(() => ''); if (t.includes('Hello')) got = t; } };
            page.on('response', onResp);
            win = await openTpl();
            page.off('response', onResp);
            await sleep(500);
            o.reopened = {
                gotHasPlaceholder: got ? got.includes('{$contextName}') : null,
                gotSnippet: got ? (got.match(/Hello[^"]{0,60}there/) || [null])[0] : null,
                tags: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').count(),
                tagText: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').last().evaluate((s) => ({text: s.textContent, shown: s.innerText})).catch(() => null),
                content: (await content(page, bid) || '').slice(-200),
            };
            await snap(page, 'ph-07-reopened', o.reopened);
            // a label (the typed placeholder, now a label after the reopen): the cursor, Backspace and Delete beside it
            await clickInto(page, bid);
            await page.keyboard.press('Control+End');
            for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft');
            await sleep(200);
            o.caretAfterLabel = await caret();
            await page.keyboard.press('ArrowLeft');
            await sleep(200);
            o.caretOneLeft = await caret();
            await page.keyboard.press('ArrowLeft');
            await sleep(200);
            o.caretTwoLeft = await caret();
            await page.keyboard.press('ArrowRight');
            await sleep(200);
            o.caretBackRight = await caret();
            // put the cursor by ArrowLeft from the end of the line until the text before it ends as wanted
            const leftUntil = async (re) => {
                await clickInto(page, bid);
                await page.keyboard.press('Control+End');
                for (let i = 0; i < 20; i++) {
                    const c = await caret();
                    if (re.test(c.textBeforeCaret.replace(/\uFEFF/g, '')) && !c.inTag) return {...c, presses: i};
                    await page.keyboard.press('ArrowLeft');
                    await sleep(80);
                }
                return {...(await caret()), presses: 'gave up'};
            };
            o.caretBeforeBackspace = await leftUntil(/\{\$contextName\}$/);
            await page.keyboard.press('Backspace');
            await sleep(300);
            o.afterBackspace = {content: (await content(page, bid) || '').slice(-80), tags: await tagN()};
            await snap(page, 'ph-04-label-after-backspace', o.afterBackspace);
            await page.keyboard.press('Control+z');
            await sleep(300);
            o.afterUndo = {content: (await content(page, bid) || '').slice(-80), tags: await tagN()};
            o.caretBeforeDelete = await leftUntil(/Hello $/);
            await page.keyboard.press('Delete');
            await sleep(300);
            o.afterDelete = {content: (await content(page, bid) || '').slice(-80), tags: await tagN()};
            await snap(page, 'ph-05-label-after-delete', o.afterDelete);
            await page.keyboard.press('Control+z');
            await sleep(300);
            o.afterUndo2 = {content: (await content(page, bid) || '').slice(-80), tags: await tagN()};
            // "Insert Content" in "Edit Template"
            await clickInto(page, bid);
            await page.keyboard.press('Control+End');
            await page.keyboard.press('Enter');
            const ic = await m.openInsertContent();
            const rows = await m.insertContentRows(ic);
            o.insertRows = rows.slice(0, 40).map((r) => r.value);
            await snap(page, 'ph-08-insert-content', {rows: o.insertRows});
            await m.insertPlaceholder(ic, '{$contextName}');
            await sleep(400);
            o.afterInsert = {tags: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').count(), rawTail: (await rawBody(page, bid) || '').slice(-300), insertWindowOpen: await ic.isVisible().catch(() => false)};
            await snap(page, 'ph-09-after-insert', o.afterInsert);
            // leave the window with that change unsaved
            const asked = [];
            const h = async (d) => { asked.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); };
            page.on('dialog', h);
            await m.closeButton(m.templateWindow()).click().catch(() => {});
            await sleep(1500);
            page.off('dialog', h);
            o.leaveUnsaved = {browserDialogs: asked, dialogs: await page.locator('[role="dialog"]:visible').evaluateAll((ds) => ds.map((d) => (d.getAttribute('aria-label') || (d.querySelector('h1,h2') || {}).innerText || '').trim()))};
            await snap(page, 'ph-10-left-unsaved', o.leaveUnsaved);
            // the window reopened: the unsaved insert is gone?
            await m.pastSideModalCloseWindow();
            const vis = page.getByRole('dialog', {name: 'Submission Declined', exact: true});
            if (await vis.isVisible().catch(() => false)) {
                const rows2 = await m.templateRowsRead(vis);
                await m.openTemplate(vis, rows2[0].name);
                o.reopenAfterLeave = {tags: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').count(), tail: (await content(page, bid) || '').slice(-120)};
                await snap(page, 'ph-10b-reopened-after-leave', o.reopenAfterLeave);
                await m.closeButton(m.templateWindow()).click().catch(() => {});
                await sleep(800);
            }
            await openTpl();
            o.reopenAfterReload = {tags: await page.frameLocator(`#${bid}_ifr`).locator('.pkpTag').count(), tail: (await content(page, bid) || '').slice(-120)};
            await snap(page, 'ph-10c-reopened-after-reload', o.reopenAfterReload);
            await m.closeButton(m.templateWindow()).click().catch(() => {});
            await sleep(800);

            // the decision page's "Insert Content" (decision 8, "Decline Submission")
            await page.goto('about:blank');
            const dr = await page.goto(ctxUrl(S.t, `/decision/record/${S.sub.submissionId}?decision=8`));
            o.decisionStatus = dr ? dr.status() : null;
            await idle(page);
            await sleep(1500);
            const dIds = await editorIds(page);
            o.decisionEditors = dIds;
            await snap(page, 'ph-11-decision-page');
            if (dIds.length) {
                const did = dIds[0];
                await waitEd(page, did);
                o.decisionBars = (await bars(page)).filter((b) => b.id === did);
                o.decisionTagsAtStart = await page.frameLocator(`[id="${did}_ifr"]`).locator('.pkpTag').count();
                await clickInto(page, did);
                await page.keyboard.press('Control+End');
                await page.keyboard.press('Enter');
                const dbar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${did}_ifr"]`)});
                await dbar.getByRole('button', {name: 'Insert Content', exact: true}).click();
                const dwin = page.getByRole('dialog', {name: 'Insert Content'}).last();
                await dwin.locator('li').first().waitFor({timeout: T});
                await sleep(400);
                o.decisionInsertRows = await dwin.locator('li').evaluateAll((lis) => lis.slice(0, 12).map((li) => ({value: ((li.querySelector('.insertContent__item__value') || {}).textContent || '').trim().slice(0, 60), description: ((li.querySelector('.insertContent__item__description') || {}).textContent || '').trim().slice(0, 60)})));
                await snap(page, 'ph-12-decision-insert-content', o.decisionInsertRows);
                const before = await rawBody(page, did);
                await dwin.locator('li').first().getByRole('button', {name: 'Insert', exact: true}).click();
                await sleep(500);
                const after = await rawBody(page, did);
                let k = 0; while (k < before.length && before[k] === after[k]) k++;
                o.decisionInserted = after.slice(Math.max(0, k - 20), k + (after.length - before.length) + 20);
                o.decisionFocusAfterInsert = await focusAt(page);
                o.decisionAfterInsert = {tags: await page.frameLocator(`[id="${did}_ifr"]`).locator('.pkpTag').count(), rawTail: (await rawBody(page, did) || '').slice(-300)};
                await snap(page, 'ph-13-decision-after-insert', o.decisionAfterInsert);
                // a placeholder typed into the letter
                await clickInto(page, did);
                await page.keyboard.press('Control+End');
                await page.keyboard.type(' typed {$contextName} end');
                await sleep(400);
                o.decisionTyped = {tags: await page.frameLocator(`[id="${did}_ifr"]`).locator('.pkpTag').count(), rawTail: (await rawBody(page, did) || '').slice(-300), hasEnd: /typed[\s\S]*end/.test(await rawBody(page, did) || ''), full: (await content(page, did) || '').slice(-600)};
                await snap(page, 'ph-13b-decision-typed', o.decisionTyped);
                // leave by the wizard's own "Cancel"
                const asked2 = [];
                const h2 = async (d) => { asked2.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); };
                page.on('dialog', h2);
                await page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => {});
                await sleep(1000);
                o.decisionCancel = {browserDialogs: asked2, dialog: flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 300)};
                await snap(page, 'ph-14-decision-cancel', o.decisionCancel);
                const yes = page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^(Yes|OK|Cancel Decision)$/}).first();
                if (await yes.count()) { await yes.click().catch(() => {}); await sleep(1500); }
                page.off('dialog', h2);
                o.decisionAfterCancelUrl = page.url().replace(/^https?:\/\/[^/]+/, '');
            }

            // a placeholder typed into the "Abstract" of "Title & Abstract" (never saved)
            const ed = await openTA(page, taUrl(S.t, S.sub));
            await typeAtEnd(page, ed.abstract, ' see {$contextName} here');
            await sleep(400);
            o.abstractTyped = {tags: await page.frameLocator(`[id="${ed.abstract}_ifr"]`).locator('.pkpTag').count(), rawTail: (await rawBody(page, ed.abstract) || '').slice(-200), content: (await content(page, ed.abstract) || '').slice(-120)};
            await snap(page, 'ph-15-abstract-typed', o.abstractTyped);
            await page.locator('form').filter({has: page.locator(`[id="${ed.abstract}"]`)}).first().getByRole('button', {name: 'Save', exact: true}).click();
            await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
            await sleep(600);
            o.abstractSavedSame = {tags: await page.frameLocator(`[id="${ed.abstract}_ifr"]`).locator('.pkpTag').count()};
            const ed2 = await openTA(page, taUrl(S.t, S.sub));
            o.abstractReloaded = {tags: await page.frameLocator(`[id="${ed2.abstract}_ifr"]`).locator('.pkpTag').count(), content: (await content(page, ed2.abstract) || '').slice(-120)};
            await snap(page, 'ph-16-abstract-reloaded', o.abstractReloaded);
            o.taBars = await bars(page);
        } catch (e) {
            o.error = String(e.stack || e).slice(0, 1500);
            await shot(page, 'ph-error').catch(() => {});
        } finally {
            await close();
        }
        rec('ph');
    }

    // ================================================================== misc
    if (PARTS.includes('misc')) {
        const o = (F.misc = {});
        const S = await scratch('u77k3m');
        o.ctx = S.t;
        const {page, close} = await launch(app);
        try {
            await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
            const t0 = new Date();
            const notesBefore = sql(app, `select coalesce(max(notification_id), 0) from notifications`).trim();
            await signIn(page, S.mg, {contextPath: S.t});
            o.landing = page.url().replace(/^https?:\/\/[^/]+/, '');
            o.landingLang = await page.evaluate(() => document.documentElement.lang);
            let ed = await openTA(page, taUrl(S.t, S.sub));
            await snap(page, 'm-01-ta');
            o.taBars = await bars(page);
            o.taNotices = await pageNotices(page);
            // the word count line under the Abstract
            o.abstractField = flat(await page.locator('.pkpFormField').filter({has: page.locator(`[id="${ed.abstract}"]`)}).first().innerText().catch(() => null), 300);
            // Rule 25: a right-click in the Abstract's text
            await page.evaluate((i) => {
                const d = window.tinymce.get(i).getDoc();
                window.__cm = [];
                d.addEventListener('contextmenu', (e) => setTimeout(() => window.__cm.push({prevented: e.defaultPrevented}), 0));
            }, ed.abstract);
            await page.frameLocator(`[id="${ed.abstract}_ifr"]`).locator('body').click({button: 'right'});
            await sleep(600);
            o.rightClick = {
                events: await page.evaluate(() => window.__cm),
                editorMenu: await page.evaluate(() => [...document.querySelectorAll('.tox-tinymce-aux .tox-menu, .tox-tinymce-aux .tox-collection')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim().slice(0, 100))),
            };
            await snap(page, 'm-02-ta-right-click', o.rightClick);
            await page.locator('h1, h2').first().click().catch(() => {});
            // Side effects: typing sends nothing
            const sent = [];
            const onReq = (r) => { if (r.method() !== 'GET' && /\/api\/|\$\$\$call\$\$\$/.test(r.url())) sent.push(`${r.method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120)}`); };
            page.on('request', onReq);
            await typeAtEnd(page, ed.abstract, ' Unsaved words typed here.');
            await sleep(2500);
            page.off('request', onReq);
            o.typingSent = sent;
            // leave with that change unsaved: another publication page, then back
            const asked = [];
            const h = async (d) => { asked.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); };
            page.on('dialog', h);
            await page.goto('about:blank');
            page.off('dialog', h);
            o.leaveAsked = asked;
            ed = await openTA(page, taUrl(S.t, S.sub));
            o.afterLeave = (await content(page, ed.abstract) || '').slice(0, 200);
            await snap(page, 'm-03-ta-after-unsaved-leave', {abstract: o.afterLeave});
            // Rule 26 in the newer form: "café – naïve" typed in the Abstract and saved
            await typeAtEnd(page, ed.abstract, ' café – naïve');
            let put = null;
            const onPut = (r) => { if (/\/publications\/\d+/.test(r.url()) && r.method() !== 'GET') put = (r.postData() || '').slice(0, 3000); };
            page.on('request', onPut);
            const form = page.locator('form').filter({has: page.locator(`[id="${ed.abstract}"]`)}).first();
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
            await sleep(800);
            page.off('request', onPut);
            o.abstractSave = {sentAsTyped: put ? put.includes('café – naïve') : null, sentEntity: put ? /&eacute;|&ndash;|&iuml;/.test(put) : null, sent: put && (put.match(/[^"]{0,30}caf[^"]{0,30}/) || [null])[0], sameRead: (await content(page, ed.abstract) || '').slice(-80)};
            await snap(page, 'm-04-ta-cafe-saved', o.abstractSave);
            let got = null;
            const onGet = async (r) => { if (/\/submissions\/\d+(\/publications\/\d+)?(\?|$)/.test(r.url()) && r.request().method() === 'GET') { const t = await r.text().catch(() => ''); if (t.includes('caf')) got = t; } };
            page.on('response', onGet);
            ed = await openTA(page, taUrl(S.t, S.sub));
            page.off('response', onGet);
            o.abstractReload = {editor: (await content(page, ed.abstract) || '').slice(-80), answer: got ? (got.match(/caf[^"]{0,30}/) || [null])[0] : null, answerEntity: got ? /&eacute;|&ndash;|&iuml;/.test(got) : null};
            await snap(page, 'm-05-ta-cafe-reload', o.abstractReload);

            await setting2(page, S, o);
            await page.goto('about:blank');

            // Rule 26 and Rule 24 in an older window: the "Custom Page" item
            const {NavigationTab} = require('../../../pages/NavigationChromePages');
            const nav = new NavigationTab(page, S.t);
            const cp = await openCustomPage(page, S.t);
            await snap(page, 'm-08-custompage');
            o.cpBars = (await bars(page)).filter((b) => b.id === cp.id);
            o.cpNotices = await pageNotices(page);
            // right-click there too
            await page.evaluate((i) => { const d = window.tinymce.get(i).getDoc(); window.__cm = []; d.addEventListener('contextmenu', (e) => setTimeout(() => window.__cm.push({prevented: e.defaultPrevented}), 0)); }, cp.id);
            await page.frameLocator(`[id="${cp.id}_ifr"]`).locator('body').click({button: 'right'});
            await sleep(500);
            o.cpRightClick = {events: await page.evaluate(() => window.__cm), editorMenu: await page.evaluate(() => [...document.querySelectorAll('.tox-tinymce-aux .tox-menu')].filter((e) => e.getClientRects().length).length)};
            await itemWin(page).locator('h1, h2').first().click().catch(() => {});
            const title = `K3 page ${S.t.slice(-6)}`;
            await page.locator('form#navigationMenuItemsForm input[name="title[en]"]').fill(title);
            await page.locator('form#navigationMenuItemsForm input[name="path"]').fill(`k3${S.t.slice(-6)}`);
            await typeAtEnd(page, cp.id, 'café – naïve');
            const cpBar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${cp.id}_ifr"]`)});
            const sourceCode = async (name) => {
                await cpBar.getByRole('button', {name: 'Source code', exact: true}).click();
                const d = page.locator('.tox-dialog').first();
                await d.waitFor({timeout: 10_000});
                await sleep(400);
                const v = await d.locator('textarea').first().inputValue().catch(() => null);
                await snap(page, name, {source: v});
                await d.locator('.tox-dialog__footer button').filter({hasText: 'Cancel'}).first().click().catch(() => {});
                await sleep(400);
                return v;
            };
            o.cpSourceTyped = await sourceCode('m-09-custompage-source-typed');
            // a picture put in the box: uploaded at once?
            const ups = [];
            const onUp = async (r) => { if (/_uploadPublicFile/.test(r.url())) ups.push({status: r.status(), method: r.request().method(), at: Date.now()}); };
            page.on('response', onUp);
            const imgBtn = cpBar.getByRole('button', {name: /Insert\/edit image/i}).first();
            o.cpImageButton = await imgBtn.count();
            if (o.cpImageButton) {
                await imgBtn.click();
                const d = page.locator('.tox-dialog').first();
                await d.waitFor({timeout: 10_000});
                await d.locator('.tox-dialog__body-nav-item').filter({hasText: 'Upload'}).first().click().catch(() => {});
                await sleep(400);
                const tUp = Date.now();
                await d.locator('input[type="file"]').first().setInputFiles(FIGURE).catch((e) => (o.cpUploadError = String(e.message)));
                for (let i = 0; i < 40 && !ups.length; i++) await sleep(250);
                o.cpUpload = {responses: ups.map((u) => ({...u, msAfterPick: u.at - tUp})), sourceAfter: await d.locator('input.tox-textfield').first().inputValue().catch(() => null)};
                await snap(page, 'm-10-custompage-picture-upload', o.cpUpload);
                await d.locator('.tox-dialog__footer button').filter({hasText: 'Cancel'}).first().click().catch(() => {});
                await sleep(400);
            }
            page.off('response', onUp);
            // Save the item, then its "Edit"
            const w = page.waitForResponse((r) => /update-?navigation-?menu-?item|updateNavigationMenuItem/i.test(r.url()), {timeout: T}).catch(() => null);
            let postBody = null;
            const onPost = (r) => { if (/navigation-?menu-?item/i.test(r.url()) && r.method() === 'POST') postBody = r.postData(); };
            page.on('request', onPost);
            await itemWin(page).getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w;
            await sleep(1500);
            page.off('request', onPost);
            o.cpSave = {status: r ? r.status() : null, postedAsTyped: postBody ? decodeURIComponent((postBody || '').replace(/\+/g, ' ')).includes('café – naïve') : null, postedEntity: postBody ? /%26eacute%3B|&eacute;/.test(postBody) : null};
            await idle(page);
            await page.goto('about:blank');
            await nav.goto();
            const win = await nav.editItem(title);
            const cid = await page.locator('form#navigationMenuItemsForm textarea[name="content[en]"]').getAttribute('id');
            await waitEd(page, cid);
            await sleep(600);
            o.cpReopened = {content: await content(page, cid)};
            await snap(page, 'm-11-custompage-reopened', o.cpReopened);
            o.cpSourceReopened = await (async () => {
                const bar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${cid}_ifr"]`)});
                await bar.getByRole('button', {name: 'Source code', exact: true}).click();
                const d = page.locator('.tox-dialog').first();
                await d.waitFor({timeout: 10_000});
                await sleep(400);
                const v = await d.locator('textarea').first().inputValue().catch(() => null);
                await snap(page, 'm-12-custompage-source-reopened', {source: v});
                await d.locator('.tox-dialog__footer button').filter({hasText: 'Cancel'}).first().click().catch(() => {});
                return v;
            })();
            await cancelLegacy(page, win.root, null);

            // Side effects: no mail, no notification
            o.mailToManager = await app.mail.count({to: `${S.mg}@mail.test`, since: t0}).catch((e) => `error ${e.message}`);
            o.mailToAuthor = await app.mail.count({to: `${S.au}@mail.test`, since: t0}).catch((e) => `error ${e.message}`);
            o.notificationsForUsersSinceSignIn = sql(app, `select count(*) from notifications n join users u on u.user_id = n.user_id where u.username in ('${S.mg}', '${S.au}') and n.notification_id > ${Number(notesBefore)}`).trim();
            o.notificationsForUsersAll = sql(app, `select count(*) from notifications n join users u on u.user_id = n.user_id where u.username in ('${S.mg}', '${S.au}')`).trim();

            // cross-feature spot checks: the "TinyMCE Plugin" row; the wizard's title box
            await page.goto(ctxUrl(S.t, '/management/settings/website'));
            await idle(page);
            await page.locator('#plugins-button').first().click();
            await idle(page);
            const prow = page.locator('tr.gridRow[id$="-row-tinymceplugin"]').first();
            await prow.waitFor({timeout: T}).catch(() => {});
            o.tinymceRow = await prow.evaluate((tr) => { const b = tr.querySelector('input[type=checkbox]'); return {text: tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 160), checked: b ? b.checked : null, disabled: b ? b.disabled : null}; }).catch(() => null);
            await snap(page, 'm-13-plugins-tinymce-row', o.tinymceRow);
            await signIn(page, S.au, {contextPath: S.t});
            await page.goto(ctxUrl(S.t, '/submission'));
            await idle(page);
            await sleep(1500);
            await snap(page, 'm-14-wizard-start');
            o.wizardBars = (await bars(page)).map((b) => ({id: b.id, buttons: b.buttons.map((x) => x.label), menubar: b.menubar, statusbar: b.statusbar, promotion: b.promotion}));
        } catch (e) {
            o.error = String(e.stack || e).slice(0, 1500);
            await shot(page, 'm-error').catch(() => {});
        } finally {
            await close();
        }
        rec('misc');
    }


    // ================================================================== st (Setting 2 alone)
    if (PARTS.includes('st')) {
        const o = (F.st = {});
        const S = await scratch('u77k3s');
        o.ctx = S.t;
        const {page, close} = await launch(app);
        try {
            await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
            await signIn(page, S.mg, {contextPath: S.t});
            await setting2(page, S, o);
        } catch (e) {
            o.error = String(e.stack || e).slice(0, 1500);
        } finally {
            await close();
        }
        rec('st');
    }

    // ================================================================== ar
    if (PARTS.includes('ar')) {
        const o = (F.ar = {});
        const A = await launch(app);
        const adm = A.page;
        const siteUrl = app.url('/index.php/index/en/admin/settings');
        const landSite = async () => {
            await adm.goto(siteUrl);
            await idle(adm);
            await adm.locator('#setup-button').first().click().catch(() => {});
            await idle(adm);
            await adm.locator('#languages-button').filter({visible: true}).first().click().catch(() => {});
            await adm.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
            await idle(adm);
            await sleep(500);
        };
        const siteRows = () => adm.locator('#languageGridContainer tr.gridRow').evaluateAll((trs) => trs.map((tr) => tr.id.replace(/^.*-row-/, '')));
        let installed = false;
        const {page, close} = await launch(app);
        try {
            await signIn(adm, 'admin');
            await landSite();
            o.siteBefore = await siteRows();
            if (!o.siteBefore.includes('ar')) {
                await adm.locator('#languageGridContainer .header a').filter({hasText: 'Install Locale'}).first().click();
                const f = adm.locator('form#installLanguageForm').first();
                await f.waitFor({timeout: T});
                await idle(adm);
                await sleep(500);
                await f.locator('input[type=checkbox][value="ar"]').first().check();
                const t0 = Date.now();
                const wr = adm.waitForResponse((r) => /save-install-locale|saveInstallLocale/.test(r.url()), {timeout: 300_000}).catch(() => null);
                await f.getByRole('button', {name: 'Save', exact: true}).first().click();
                const r = await wr;
                installed = true;
                o.install = {status: r ? r.status() : null, ms: Date.now() - t0};
                await idle(adm);
                await sleep(1500);
            } else {
                o.install = 'already installed';
                installed = true;
            }
            await landSite();
            o.siteAfterInstall = await siteRows();
            await snap(adm, 'ar-01-site-languages-after-install', o.siteAfterInstall);

            const S = await scratch('u77k3a', {context: {supportedLocales: ['en', 'ar'], supportedFormLocales: ['en', 'ar'], supportedSubmissionLocales: ['en', 'ar']}}, {title: {en: 'Direction check', ar: 'اختبار الاتجاه'}, abstract: {en: 'English abstract words.', ar: 'ملخص باللغة العربية.'}});
            o.ctx = S.t;
            await signIn(page, S.mg, {contextPath: S.t});

            // ---- English interface: "Title & Abstract", the Arabic and English boxes (Rule 23, A7)
            let ed = await openTA(page, taUrl(S.t, S.sub));
            o.enIds = ed.ids;
            o.enLocaleButtons = await page.locator('.pkpFormLocales button').allInnerTexts().catch(() => []);
            const arBtn = page.locator('.pkpFormLocales button').filter({hasText: /Arabic|العربية/}).first();
            if (await arBtn.count()) { await arBtn.click(); await sleep(700); }
            await snap(page, 'ar-02-ta-en-ui-arabic-shown', {buttons: o.enLocaleButtons});
            o.enUiBars = await bars(page);
            const abEn = idFor(ed.ids, 'abstract', 'en');
            const abAr = idFor(ed.ids, 'abstract', 'ar');
            o.enUi = {};
            if (abAr) { await typeAtEnd(page, abAr, ' abc'); o.enUi.arabicAbstract = await textPlace(page, abAr); }
            if (abEn) { await typeAtEnd(page, abEn, ' abc'); o.enUi.englishAbstract = await textPlace(page, abEn); }
            await snap(page, 'ar-03-ta-en-ui-typed', o.enUi);
            // the "Custom Page" item window, English interface
            let cp = await openCustomPage(page, S.t);
            const cpAr = async () => {
                const arTa = page.locator('form#navigationMenuItemsForm textarea[name="content[ar]"]');
                const id = await arTa.getAttribute('id').catch(() => null);
                return id;
            };
            await clickInto(page, cp.id);
            await page.keyboard.type('abc');
            await sleep(500);
            o.enUiCp = {english: await textPlace(page, cp.id)};
            const cpArId = await cpAr();
            o.enUiCp.arabicId = cpArId;
            if (cpArId) {
                await page.locator(`[id="${cpArId}_ifr"]`).waitFor({state: 'visible', timeout: 5000}).catch(() => {});
                o.enUiCp.arabicShown = await page.locator(`[id="${cpArId}_ifr"]`).isVisible().catch(() => false);
                if (o.enUiCp.arabicShown) { await clickInto(page, cpArId); await page.keyboard.type('abc'); await sleep(400); }
                o.enUiCp.arabic = await textPlace(page, cpArId);
            }
            o.enUiCpBars = (await bars(page)).filter((b) => [cp.id, cpArId].includes(b.id));
            o.enUiCp.textareaDir = await taDirs(page);
            await snap(page, 'ar-04-custompage-en-ui', o.enUiCp);
            await cancelLegacy(page, itemWin(page), null);
            // the same window opened again on the same page (no reload)
            o.enUiCpAgain = await reopenSamePage(page, cp.add);
            await snap(page, 'ar-04b-custompage-en-ui-second-open', o.enUiCpAgain);
            await cancelLegacy(page, itemWin(page), null);

            // ---- Arabic interface (Rule 22; Rule 23's other end)
            await page.goto(ctxUrl(S.t, '/dashboard/editorial'));
            await idle(page);
            await switchLanguage(page, 'ar');
            ed = await openTA(page, taUrl(S.t, S.sub, 'ar'));
            o.arIds = ed.ids;
            o.arPage = await page.evaluate(() => ({lang: document.documentElement.lang, dir: document.documentElement.getAttribute('dir'), bodyDir: document.body.getAttribute('dir'), direction: getComputedStyle(document.body).direction}));
            await snap(page, 'ar-05-ta-ar-ui', o.arPage);
            o.arUiBars = await bars(page);
            const a2En = idFor(ed.ids, 'abstract', 'en');
            const a2Ar = idFor(ed.ids, 'abstract', 'ar');
            const a2Title = idFor(ed.ids, 'title', 'en');
            await loc(page, 'Title & Abstract (ar): the English Abstract\'s bar', page.locator('.tox-tinymce').filter({has: page.locator(`[id="${a2En}_ifr"]`)}));
            // the keys from the English Abstract's text
            const keys = {};
            await clickInto(page, a2En);
            keys.shiftTab = await press(page, 'Shift+Tab');
            keys.left3 = await press(page, 'ArrowLeft', 3);
            keys.right3 = await press(page, 'ArrowRight', 3);
            keys.right1More = await press(page, 'ArrowRight', 1);
            keys.home = await press(page, 'Home');
            keys.end = await press(page, 'End');
            keys.leftFromEnd = await press(page, 'ArrowLeft', 1);
            keys.tabOut = await press(page, 'Tab');
            o.arKeysAbstract = keys;
            // the Title's bar
            await clickInto(page, a2Title);
            o.arKeysTitle = {shiftTab: await press(page, 'Shift+Tab'), tabBack: await press(page, 'Tab')};
            // typing: "نص" in the English Abstract, "abc" in the English Abstract, "abc" in the Arabic Abstract
            await typeAtEnd(page, a2En, ' نص');
            o.arUi = {englishAbstractArabicWord: await textPlace(page, a2En)};
            await clickInto(page, a2En);
            await page.keyboard.press('Control+a');
            await page.keyboard.type('abc');
            await sleep(300);
            o.arUi.englishAbstractAbc = await textPlace(page, a2En);
            const arBtn2 = page.locator('.pkpFormLocales button').filter({hasText: /Arabic|العربية/}).first();
            o.arLocaleButtons = await page.locator('.pkpFormLocales button').allInnerTexts().catch(() => []);
            if (await arBtn2.count()) { await arBtn2.click(); await sleep(700); }
            if (a2Ar) { await typeAtEnd(page, a2Ar, ' abc'); o.arUi.arabicAbstractAbc = await textPlace(page, a2Ar); }
            await snap(page, 'ar-06-ta-ar-ui-typed', o.arUi);
            // narrow, in Arabic: where "More" sits
            await page.setViewportSize({width: 560, height: 900});
            await sleep(1200);
            o.arNarrow = (await bars(page)).filter((b) => b.shown).map((b) => ({id: b.id, buttons: b.buttons.map((x) => `${x.label}@${x.x}`)}));
            await snap(page, 'ar-07-ta-ar-ui-560');
            await page.setViewportSize({width: 1280, height: 900});
            await sleep(600);
            // the "Custom Page" item window in Arabic
            cp = await openCustomPage(page, S.t, 'ar');
            await snap(page, 'ar-08-custompage-ar-ui');
            o.arCpBars = (await bars(page)).filter((b) => b.id === cp.id);
            const ck = {};
            await clickInto(page, cp.id);
            ck.shiftTab = await press(page, 'Shift+Tab');
            if (!/\[bar of/.test(ck.shiftTab[0])) {
                // OMP and OPS: the bar is no Tab stop there (register A1); reach it with Alt+F10 from the text
                await clickInto(page, cp.id);
                ck.altF10 = await press(page, 'Alt+F10');
            }
            ck.left3 = await press(page, 'ArrowLeft', 3);
            ck.right3 = await press(page, 'ArrowRight', 3);
            ck.home = await press(page, 'Home');
            ck.end = await press(page, 'End');
            o.arKeysCustomPage = ck;
            await clickInto(page, cp.id);
            await page.keyboard.type('abc');
            await sleep(300);
            o.arUiCp = {english: await textPlace(page, cp.id)};
            const cpArId2 = await cpAr();
            if (cpArId2) {
                await page.locator(`[id="${cpArId2}_ifr"]`).waitFor({state: 'visible', timeout: 5000}).catch(() => {});
                if (await page.locator(`[id="${cpArId2}_ifr"]`).isVisible().catch(() => false)) { await clickInto(page, cpArId2); await page.keyboard.type('abc'); await sleep(300); }
                o.arUiCp.arabic = await textPlace(page, cpArId2);
            }
            o.arCpBarsAll = (await bars(page)).filter((b) => [cp.id, cpArId2].includes(b.id));
            o.arUiCp.textareaDir = await taDirs(page);
            await snap(page, 'ar-09-custompage-ar-ui-typed', o.arUiCp);
            await cancelLegacy(page, itemWin(page), null);
        } catch (e) {
            o.error = String(e.stack || e).slice(0, 1500);
            await shot(page, 'ar-error').catch(() => {});
        } finally {
            await close();
            // remove Arabic from the site
            try {
                if (installed) {
                    await landSite();
                    const row = adm.locator('#languageGridContainer tr.gridRow[id$="-row-ar"]').first();
                    if (await row.count()) {
                        await row.locator('a.show_extras').first().click().catch(() => {});
                        await sleep(400);
                        const w = adm.waitForResponse((r) => r.request().method() === 'POST' && /uninstall-locale/.test(r.url()), {timeout: 120_000}).catch(() => null);
                        await adm.locator('#languageGridContainer tr[id$="-row-ar-control-row"] a').filter({hasText: /^\s*Remove\s*$/}).first().click();
                        const d = adm.locator('[role=dialog]:visible, [data-cy="dialog"]:visible').last();
                        await d.waitFor({timeout: 8000}).catch(() => {});
                        await sleep(400);
                        await d.getByRole('button', {name: /^(OK|Yes)$/}).first().click().catch(() => {});
                        const r = await w;
                        o.remove = {status: r ? r.status() : null};
                        await idle(adm);
                        await sleep(1000);
                    }
                    await landSite();
                    o.siteAfterRemove = await siteRows();
                    await snap(adm, 'ar-10-site-languages-after-remove', o.siteAfterRemove);
                }
            } catch (e) {
                o.removeError = String(e.stack || e).slice(0, 800);
            }
            await A.close();
        }
        rec('ar');
    }
});
