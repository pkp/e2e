// Helpers of k5.js (U36 on stable-3_5_0, claim check K5). Requiring this file runs nothing; kit(app) returns ../K1/lib.js'
// kit (recorder, workflow reader, upload wizard) with, added here: the browser's own traffic to the files API, the
// submission wizard's "Files" panel as K.W, the Settings screens read and changed, a component's fields on step 2.
const fs = require('fs');
const {idle, outFile} = require('../../../probe');
const base = require('../K1/lib.js');

module.exports = function kit(app) {
    const K = base(app); const {flat, whole, snap, settle} = K; const isOPS = app.name === 'ops';
    const T = 30000;
    const plain = K.payload; K.payload = (name) => (/\.(pdf|docx|md|html|png)$/.test(name) ? plain(name) : {name, mimeType: 'text/plain', buffer: Buffer.from('plain')});

    // ---- what the page sends to the files API, page errors, console errors; K.saw(page) gives and forgets them
    K.watch = (page) => {
        page.k5 = {sent: [], errors: []};
        page.on('pageerror', (e) => page.k5.errors.push(flat(e.message, 200)));
        page.on('response', async (r) => {
            const q = r.request(); if (q.method() === 'GET' || !/\/submissions\/\d+(\/|$|\?)|temporaryFiles/.test(q.url())) return;
            const e = {call: `${q.headers()['x-http-method-override'] || q.method()} ${q.url().replace(/^.*\/api\/v1/, '')}`, status: r.status()}; page.k5.sent.push(e);
            if (r.status() >= 400) e.body = flat(await r.text().catch(() => ''), 300);
        });
        page.on('requestfailed', (q) => { if (q.method() !== 'GET' && /\/files/.test(q.url())) page.k5.sent.push({call: `${q.method()} ${q.url().replace(/^.*\/api\/v1/, '')}`, failed: q.failure() && q.failure().errorText}); });
    };
    K.saw = (page) => { const k = page.k5 || {sent: [], errors: []}; page.k5 && (page.k5 = {sent: [], errors: []}); return k; };
    K.windows = (page) => page.locator('[role="dialog"]:visible').evaluateAll((els) => els.map((d) => ({name: d.getAttribute('aria-label') || (document.getElementById(d.getAttribute('aria-labelledby') || '') || {}).innerText || null, text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300), buttons: [...d.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ') + (b.disabled ? ' [disabled]' : ''))}))).catch(() => []);
    /** Network throttling in bytes a second; pass the session back to lift it. */
    K.throttle = async (page, {down = -1, up = -1} = {}, cdp = null) => { const s = cdp || await page.context().newCDPSession(page); if (!cdp) await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: down, uploadThroughput: up}); return s; };

    // ================================================================ the submission wizard and its "Files" panel
    const W = K.W = {};
    W.url = (id, cp) => K.url(`/submission?id=${id}`, cp);
    W.current = (page) => page.locator('.pkpSteps__step__label--current').first().innerText({timeout: 5000}).then((x) => flat(x, 60)).catch(() => null);
    W.reached = async (page) => ({url: page.url().replace(/^.*index\.php/, ''), wizard: await page.locator('.submissionWizard').count() > 0, step: await W.current(page), h1: flat(await page.locator('h1').first().innerText({timeout: 5000}).catch(() => null), 120), text: flat(await page.locator('main, body').first().innerText().catch(() => ''), 260)});
    const footer = (page) => page.locator('.submissionWizard__footer');
    W.next = async (page) => { await footer(page).getByRole('button', {name: 'Continue', exact: true}).click(); await page.waitForTimeout(900); };
    /** To "Upload Files": its rail button once it is reached, "Continue" before that. */
    W.toFiles = async (page) => {
        await page.locator('.pkpSteps__step__label--current').first().waitFor({timeout: T}); await idle(page);
        for (let i = 0; i < 4 && !/Upload Files/.test(await W.current(page)); i++) { const rail = page.locator('button.pkpSteps__step__label').filter({hasText: /Upload Files\s*$/}).first(); if (await rail.isVisible().catch(() => false)) { await rail.click(); await page.waitForTimeout(700); } else await W.next(page); await idle(page); }
        if (!isOPS) await W.panel(page).waitFor({timeout: T}); await settle(page);
    };
    W.open = async (page, id, cp) => { await page.goto(W.url(id, cp)); await idle(page); await W.toFiles(page); };
    W.reload = async (page) => { await page.reload(); await idle(page); await W.toFiles(page); };
    W.panel = (page) => page.locator('.submissionFilesListPanel').first();
    W.row = (page, name) => W.panel(page).locator('.listPanel__item--submissionFile').filter({hasText: name}).first();
    W.state = (page) => W.panel(page).evaluate((p) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e && e.getClientRects().length > 0;
        const badge = (b) => { const c = getComputedStyle(b); return {text: f(b.innerText), background: c.backgroundColor, color: c.color, border: c.borderColor}; };
        return {
            heading: f((p.querySelector('.pkpHeader h1, .pkpHeader h2, .pkpHeader h3, .pkpHeader h4') || {}).innerText), level: (p.querySelector('.pkpHeader h1, .pkpHeader h2, .pkpHeader h3, .pkpHeader h4') || {}).tagName, header: [...p.querySelectorAll('.pkpHeader button')].filter(vis).map((b) => f(b.innerText)),
            empty: vis(p.querySelector('.listPanel__empty')) ? f(p.querySelector('.listPanel__empty').innerText) : null, status: [...p.querySelectorAll('[role=status]')].map((s) => f(s.textContent)),
            rows: [...p.querySelectorAll('.listPanel__item--submissionFile')].map((r) => ({text: f(r.innerText).slice(0, 300), link: !!r.querySelector('a.listPanel__item--submissionFile__link'), badge: [...r.querySelectorAll('.listPanel--submissionFiles__itemGenre')].map(badge)[0] || null, buttons: [...r.querySelectorAll('button')].filter(vis).map((b) => f(b.innerText)), bar: (r.querySelector('[role=progressbar]') || {getAttribute: () => null}).getAttribute('aria-valuenow')})),
        };
    }).catch((e) => ({error: flat(e.message, 200), rows: []}));
    /** Where the guidance stands beside the panel, in pixels, with its words. */
    W.layout = (page) => page.evaluate(() => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e && e.getClientRects().length > 0; const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom)}; };
        const sec = [...document.querySelectorAll('.submissionWizard .panelSection, .panelSection')].filter(vis).find((s) => s.querySelector('.panelSection__header')) || null; const head = sec && sec.querySelector('.panelSection__header'); const body = sec && sec.querySelector('.panelSection__content');
        const panel = [...document.querySelectorAll('.submissionFilesListPanel')].filter(vis)[0]; const add = [...(panel || body || document).querySelectorAll('button, a')].filter(vis).find((b) => /^Add File$/.test(f(b.innerText)));
        return {window: innerWidth, heading: f((head && head.querySelector('h2, h3') || {}).innerText), guidance: f(head && head.innerText).slice(0, 700), guidanceBox: box(head), body: f(body && body.innerText).slice(0, 300), bodyBox: box(body), panelBox: box(panel), addFile: box(add)};
    });
    W.pick = async (page, button, files) => { const [c] = await Promise.all([page.waitForEvent('filechooser', {timeout: T}), W.panel(page).getByRole('button', {name: button, exact: true}).click()]); await c.setFiles(files); };
    W.stored = async (page, name) => { await W.row(page, name).locator('a.listPanel__item--submissionFile__link').waitFor({timeout: 60000}); await settle(page); };
    /** A real drag of a file from outside the browser, dropped on `at`. */
    W.drop = async (page, at, name, shotName) => {
        const f = outFile(`drop-${name}`); const dir = `${f}.d`; fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(`${dir}/${name}`, K.payload('notes.md').buffer);
        await at.scrollIntoViewIfNeeded(); const b = await at.boundingBox(); const x = b.x + Math.min(b.width / 2, 200), y = b.y + b.height / 2; const cdp = await page.context().newCDPSession(page);
        const data = {items: [], files: [`${dir}/${name}`], dragOperationsMask: 1}; K.saw(page);
        await cdp.send('Input.dispatchDragEvent', {type: 'dragEnter', x, y, data}); await cdp.send('Input.dispatchDragEvent', {type: 'dragOver', x, y, data}); await page.waitForTimeout(600);
        const over = await page.locator('.fileUploader.-isDragging').first().evaluate((e) => { const r = e.getBoundingClientRect(); return {text: e.innerText.trim(), width: Math.round(r.width), height: Math.round(r.height)}; }).catch(() => null);
        if (shotName) await snap(page, shotName);
        await cdp.send('Input.dispatchDragEvent', {type: 'drop', x, y, data}); await cdp.detach(); return {at: {x: Math.round(x), y: Math.round(y)}, whileOver: over};
    };
    /** A component link pressed: the spinner while it saves, then the row. */
    W.choose = async (page, name, comp) => {
        K.saw(page); const r = W.row(page, name); await r.locator('.listPanel--submissionFiles__setGenreButton').filter({hasText: whole(comp)}).click(); const spin = [];
        for (let i = 0; i < 8; i++) { spin.push(await r.locator('.listPanel--submissionFiles__genreSpinner').count().catch(() => -1)); await page.waitForTimeout(40); }
        await page.waitForTimeout(700); await settle(page); return {spinner: spin, row: (await W.state(page)).rows.find((x) => x.text.includes(name)), ...K.saw(page)};
    };
    W.edit = (page) => page.getByRole('dialog').filter({has: page.locator('input[type=radio][name="genreId"], input[type=radio]')}).last();
    W.editState = (page) => W.edit(page).evaluate((d) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0; return {title: f((d.querySelector('h1, h2') || {}).innerText), legend: f((d.querySelector('legend') || {}).innerText), hint: [...d.querySelectorAll('.pkpFormField__description')].filter(vis).map((e) => f(e.innerText)), radios: [...d.querySelectorAll('input[type=radio]')].map((r) => `${f((r.closest('label') || {}).innerText)}${r.checked ? ' *' : ''}`), buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => f(b.innerText || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')), errors: [...d.querySelectorAll('.pkpFieldError, .pkpFormErrors')].filter(vis).map((e) => f(e.innerText)), required: !!d.querySelector('.pkpFormFieldLabel__required')}; }).catch(() => ({open: false}));
    W.closeEdit = async (page) => { const d = W.edit(page); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await page.waitForTimeout(1000); await settle(page); return {asked: K.asks(), open: await d.isVisible().catch(() => false), windows: await K.windows(page)}; };
    /** A component given through "Other" or "Edit" › "Save". */
    W.setBy = async (page, name, comp) => { const r = W.row(page, name); const o = r.getByRole('button', {name: 'Other', exact: true}); await (await o.count() ? o : r.getByRole('button', {name: 'Edit', exact: true})).first().click(); await W.edit(page).waitFor({timeout: T}); await settle(page); await W.edit(page).getByRole('radio', {name: comp, exact: true}).check(); await W.edit(page).getByRole('button', {name: 'Save', exact: true}).click(); await W.edit(page).waitFor({state: 'hidden', timeout: T}).catch(() => {}); await settle(page, 700); };
    W.removeAsk = (page) => page.getByRole('dialog', {name: 'Remove', exact: true}).last();
    W.toReview = async (page) => { for (let i = 0; i < 8 && !/Review$/.test(await W.current(page) || ''); i++) { const b = footer(page).getByRole('button', {name: 'Continue', exact: true}); if (!(await b.count())) break; await b.click(); await page.waitForTimeout(800); await idle(page); } await page.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await settle(page, 900); };
    W.back = async (page) => { await page.locator('button.pkpSteps__step__label').filter({hasText: /Upload Files\s*$/}).first().click(); await page.waitForTimeout(900); await settle(page); };
    W.review = async (page) => {
        const s = footer(page).getByRole('button', {name: 'Submit', exact: true});
        return {step: await W.current(page), submit: await s.count() ? (await s.isDisabled() ? 'greyed' : 'enabled') : 'absent', ...await page.evaluate(() => { const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0; return {banner: [...document.querySelectorAll('.submissionWizard .pkpNotification--warning, .submissionWizard .pkpNotification')].filter(vis).map((e) => f(e.innerText)), parts: [...document.querySelectorAll('.submissionWizard__reviewPanel')].filter(vis).map((e) => f(e.innerText)).filter((t) => /^(Files|Upload|Galleys)/.test(t) || /You must upload/.test(t))}; })};
    };
    W.submit = async (page) => {
        const s = footer(page).getByRole('button', {name: 'Submit', exact: true}); if (await s.isDisabled()) return 'greyed'; await s.click(); const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); const ask = flat(await d.innerText(), 300);
        await d.getByRole('button', {name: 'Submit', exact: true}).click(); await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 60000}).catch(() => {}); await settle(page); return {ask, h1: flat(await page.locator('h1').first().innerText().catch(() => null))};
    };
    /** A file of `bytes` through "Add File": how its row ends. */
    W.big = async (page, name, bytes) => {
        const dir = outFile('big.d'); fs.mkdirSync(dir, {recursive: true}); const f = `${dir}/${name}.pdf`; fs.writeFileSync(f, '%PDF-1.4\n'); fs.truncateSync(f, bytes); K.saw(page); const t0 = Date.now();
        await W.pick(page, 'Add File', f); const seen = []; let last = null;
        for (let i = 0; i < 400; i++) { last = (await W.state(page)).rows.find((r) => r.text.includes(`${name}.pdf`)) || null; if (last && (seen[seen.length - 1] || {}).t !== `${last.text}|${last.bar}`) seen.push({t: `${last.text}|${last.bar}`, ms: Date.now() - t0}); if (last && (last.link || /too big|Invalid|error|large|Error/.test(last.text.replace(`${name}.pdf`, '')))) break; await page.waitForTimeout(50); }
        await page.waitForTimeout(800); const end = await W.state(page); fs.rmSync(f, {force: true});
        return {row: end.rows.find((r) => r.text.includes(`${name}.pdf`)), status: end.status, seen: seen.map((x) => `${x.ms} ms ${x.t}`).slice(0, 12), ...K.saw(page), notices: await K.notices(page)};
    };
    W.clear = async (page, name) => { const r = W.row(page, `${name}.pdf`); if (!(await r.count())) return; const c = r.getByRole('button', {name: 'Cancel upload'}); if (await c.count()) await c.first().click(); else { await r.getByRole('button', {name: 'Remove', exact: true}).click(); await W.removeAsk(page).getByRole('button', {name: 'Yes', exact: true}).click(); } await page.waitForTimeout(1200); await settle(page); };

    // ================================================================ the workflow's side
    /** Every badge in "Submission Files". */
    K.badges = (page) => K.wrap(page, 'Submission Files').locator('tbody tr').evaluateAll((rows) => rows.map((r) => ({row: r.innerText.replace(/\s+/g, ' ').trim(), badge: [...r.querySelectorAll('.pkpBadge')].map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}: background ${c.backgroundColor}, color ${c.color}, border ${c.borderTopWidth} ${c.borderColor}`; })})));
    K.quit = async (page) => { await page.goto('about:blank').catch(() => {}); K.asks(); };
    const wizardOf = async (page) => { const {UploadWizard} = require(`${K.LINE}/shared/playwright/pages/SubmissionFilesPages.js`); const w = new UploadWizard(page, await K.wizardTitle(page)); await w.expectOpen(); return w; };
    /** The open upload wizard taken to step 2 as `comp`: the fields in view. */
    K.toStep2 = async (page, comp, label, file = isOPS ? 'x.pdf' : 'x.pdf') => {
        const {WIZARD_STEPS} = require(`${K.LINE}/shared/playwright/pages/SubmissionFilesPages.js`); const w = await wizardOf(page); await w.chooseComponent(comp); await w.attach(K.payload(file), file); await w.continueTo(WIZARD_STEPS[1]); await settle(page);
        const labels = await w.reviewDetailsPanel().locator('label, legend').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)); if (label) await snap(page, label); return labels;
    };
    /** An HTML file's "Edit" › "Dependent Files" › "Upload File": the wizard's title and components. */
    K.dependent = async (page, name, {label} = {}) => {
        await K.menu(page, K.row(page, 'Submission Files', name), 'Edit'); const g = page.locator('[id^="component-grid-files-dependent"]').first(); await g.waitFor({timeout: T}); await settle(page, 800);
        await g.locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click(); const w = await wizardOf(page); const out = {title: w.title, components: await w.optionTexts(w.componentSelect())}; if (label) await snap(page, label); return out;
    };
    /** OPS: "Galleys" › "Add galley" › "Save": the wizard that opens. */
    K.galleyWizard = async (page, id, cp, {component, label} = {}) => {
        await K.quit(page); await K.open(page, K.ed(id, null, cp), {press: 'Galleys'}); await K.panel(page).locator('button, a').filter({hasText: whole('Add galley')}).first().click(); await page.waitForTimeout(1200); await settle(page);
        const d = K.top(page); await d.locator('input[name="label"], input[id^="label"]').first().fill(`G${Date.now() % 10000}`); await d.getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(1500); await settle(page);
        const w = await wizardOf(page); const out = {title: w.title, components: await w.optionTexts(w.componentSelect())}; if (label) await snap(page, label); if (component) out.fields = await K.toStep2(page, component, label && `${label}-2`); return out;
    };

    // ================================================================ Settings
    const tab = async (page, name) => { await page.getByRole('tab', {name, exact: true}).first().click(); await settle(page, 500); };
    const workflowTab = async (page, cp, ...names) => { await page.goto(app.url(`/index.php/${cp}/management/settings/workflow`)); await settle(page, 700); for (const n of names) await tab(page, n); };
    K.settings = async (page, cp, {only, forms, label} = {}) => {
        const o = {}; await workflowTab(page, cp, 'Submission', 'Components'); await page.locator('[id^="component-grid-settings-genre"] tr.gridRow').first().waitFor({timeout: T}); await settle(page);
        const grid = page.locator('[id^="component-grid-settings-genre"]').first();
        o.components = {title: flat(await grid.locator('h4, h3').first().innerText()), rows: (await grid.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x).replace(/^Settings /, ''))}; await snap(page, `${label}-components`); if (only === 'components') return o;
        if (forms) {
            o.forms = {}; const ids = await grid.locator('tr.gridRow').evaluateAll((r) => r.map((x) => x.id));
            for (const id of ids) {
                const tr = page.locator(`tr#${id}`); await tr.locator('a.show_extras').first().click(); await page.waitForTimeout(300); await page.locator(`tr#${id} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); const f = page.locator('#genreForm').last(); await f.waitFor({timeout: T}); await settle(page);
                o.forms[flat(await tr.innerText()).replace(/^Settings /, '')] = await f.evaluate((x) => { const on = (n) => (x.querySelector(`input[name="${n}"]`) || {}).checked; const s = x.querySelector('select[name="category"]'); return `${on('dependent') ? 'dependent ' : ''}${on('supplementary') ? 'supplementary ' : ''}| ${s.options[s.selectedIndex].text} | ${[...x.querySelectorAll('input[name="required"]')].filter((r) => r.checked).map((r) => r.closest('label').innerText.trim().split(',')[0]).join()}`; });
                await K.top(page).locator('a:visible, button:visible').filter({hasText: whole('Cancel')}).last().click(); await f.waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await settle(page, 400);
            }
        }
        await workflowTab(page, cp, 'Submission', 'Author Guidance'); const id = 'submissionGuidanceSettings-uploadFilesHelp-control-en'; await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, id, {timeout: T}); o.guidance = await page.evaluate((x) => window.tinymce.get(x).getContent({format: 'text'}), id);
        const top = async () => (await page.getByRole('tab').filter({visible: true}).allInnerTexts()).map((x) => flat(x)); o.tabs = await top();
        if (!isOPS) { await workflowTab(page, cp, 'Review', 'Reviewer Guidance'); const b = page.getByRole('checkbox', {name: /anonymized during upload/}).first(); o.anonymizing = {there: await b.count(), ticked: await b.isChecked().catch(() => null)}; await snap(page, `${label}-reviewer-guidance`); }
        await page.goto(app.url(`/index.php/${cp}/management/settings/website`)); await settle(page, 700); await page.locator('#setup-button').click(); await settle(page); await page.locator('#languages-button').click(); await settle(page, 900);
        o.languages = await page.evaluate(() => [...document.querySelectorAll('table')].filter((t) => t.getClientRects().length && /Submissions/.test(t.innerText)).map((t) => ({head: [...t.querySelectorAll('th')].map((x) => x.innerText.trim()), rows: [...t.querySelectorAll('tbody tr.gridRow')].map((r) => [...r.querySelectorAll('td')].map((d) => { const c = d.querySelector('input'); return c ? (c.checked ? '[x]' : '[ ]') : d.innerText.trim(); }).join(' '))}))); return o;
    };
    /** Settings › Workflow › Submission › "Author Guidance" › "Upload Files", saved. */
    K.guidance = async (page, cp, text) => {
        await workflowTab(page, cp, 'Submission', 'Author Guidance'); const id = 'submissionGuidanceSettings-uploadFilesHelp-control-en'; await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, id, {timeout: T});
        const b = page.frameLocator(`iframe#${id}_ifr`).locator('body'); await b.click(); await b.fill(text); await page.locator('form').filter({has: page.locator(`iframe#${id}_ifr`)}).first().getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(1500); await settle(page); return page.evaluate((x) => window.tinymce.get(x).getContent({format: 'text'}), id);
    };
    K.apiKey = (page) => page.locator('form input[name="apiKey"]').first().inputValue();
    /** Website settings › "Appearance" › "Setup" › "Logo": a picture of `bytes`; how the box ends. */
    K.logo = async (page, cp, bytes) => {
        const dir = outFile('big.d'); fs.mkdirSync(dir, {recursive: true}); const f = `${dir}/logo.png`; fs.writeFileSync(f, plain('x.png').buffer); fs.truncateSync(f, bytes);
        await page.goto(app.url(`/index.php/${cp}/management/settings/website`)); await settle(page, 900); await page.locator('#appearance-button').click(); await settle(page); await page.locator('#appearance-setup-button').click(); await settle(page, 700);
        const field = page.locator('.pkpFormField').filter({hasText: /^\s*Logo/}).filter({visible: true}).first(); K.saw(page); const [c] = await Promise.all([page.waitForEvent('filechooser', {timeout: T}), field.getByRole('button', {name: 'Upload File', exact: true}).click()]); await c.setFiles(f); await page.waitForTimeout(6000); await settle(page);
        fs.rmSync(f, {force: true}); return {field: flat(await field.innerText(), 400), ...K.saw(page), notices: await K.notices(page)};
    };
    return K;
};
