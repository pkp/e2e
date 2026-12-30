// Helpers of the U44 claim check K1 on stable-3_5_0 (k1.js beside this file; no run of its own).
// make(app, part, K) gives one part its scratch context, its signed-in browser and the openers of every screen that
// carries a "Publisher ID": the settings group, the "Metadata" page, a galley's / chapter's / format's / file's / issue's
// "Identifiers" tab and the issue galley form.
const path = require('path');
const {expect} = require('@playwright/test');
const LINE = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const KINDS = {ojs: ['galley', 'issue'], omp: ['chapter', 'format', 'file'], ops: ['galley']};
const ALL = {ojs: ['publication', 'galley', 'issue', 'issueGalley'], omp: ['publication', 'chapter', 'representation', 'file'], ops: ['publication', 'galley']};
const FIRST_TAB = {galley: 'Edit Metadata', chapter: 'Edit Metadata', format: 'Edit', file: 'Edit Metadata', issue: 'Table of Contents'};
const PREFIX = 'urn:nbn:de:0000-';

module.exports = {LINE, T, KINDS, ALL, FIRST_TAB, PREFIX, sleep, flat, make};

function make(app, part, kit) {
    const {launch, signIn, screen, shot, record, loc, idle, tag, sql, serverLog} = kit;
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const page_ = (p) => require(path.join(LINE, p));
    const {WorkflowPage} = page_('shared/playwright/pages/WorkflowPage.js');
    const {IssuesPage, UrnPluginSettings} = page_('shared/playwright/pages/IdentifiersPages.js');
    const FILE = isOPS ? 'preprint.pdf' : 'article.pdf';
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record(`facts-${part}`, facts); console.log(`[${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 700)); return v; };
    let current = 'start';
    const step = async (k, fn, S) => {
        current = k;
        const from = S ? {a: S.asked.length, c: S.crashes.length} : null;
        try {
            const v = await fn();
            const extra = S ? {asked: S.asked.slice(from.a), crashes: S.crashes.slice(from.c)} : {};
            for (const x of Object.keys(extra)) if (!extra[x].length) delete extra[x];
            fact(k, v && typeof v === 'object' && !Array.isArray(v) ? {...v, ...extra} : {value: v, ...extra});
            return v;
        } catch (e) {
            fact(k, {FAILED: flat(e.message, 700)});
            if (S) await S.snap(`${k}-FAILED`).catch(() => {});
            return null;
        }
    };

    // ------------------------------------------------------------------------------------------ seeding
    const roleKeys = {mg: 'manager', se: 'sectionEditor', le: 'layoutEditor', au: 'author', pe: 'productionEditor', ed: 'editor'};
    async function context(suffix, spec = {}, roles = ['mg', 'au']) {
        const t = tag(`u44k1${suffix}`);
        const names = {mg: ['Mia', 'Manager'], se: ['Sol', 'Section'], le: ['Lev', 'Layout'], au: ['Ada', 'Author'], pe: ['Pia', 'Production'], ed: ['Edo', 'Editor']};
        const r = await app.api.createContext({
            tag: t,
            context: {name: `U44 K1 ${t}`, acronym: isOMP ? 'PKP' : 'JPK', contactName: 'K1 Contact', contactEmail: `${t}c@mail.test`},
            users: roles.map((k) => ({username: `${t}${k}`, roles: [roleKeys[k]], givenName: names[k][0], familyName: names[k][1], email: `${t}${k}@mail.test`})),
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}),
            ...spec,
        });
        return {t, path: r.path || t, id: r.contextId, issues: r.issues || [], u: Object.fromEntries(roles.map((k) => [k, `${t}${k}`]))};
    }
    /** A submission in Production (journal, press) with its items; `items` narrows what it carries. */
    async function submission(c, k, {galleys = ['PDF'], chapters = ['Chapter One'], formats = ['PDF'], remote = false, extra = {}, participants = []} = {}) {
        const r = await app.api.createSubmission({
            tag: `${c.t}${k}`, context: c.path, submitter: c.u.au, title: `K1 ${k.toUpperCase()} ${c.t}`,
            ...(isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}),
            ...(participants.length ? {participants: participants.map((x) => ({username: c.u[x], role: roleKeys[x]}))} : {}),
            ...(isOMP
                ? {chapters: chapters.map((title) => ({title})), publicationFormats: [...formats.map((name) => ({name, file: FILE, approved: false, available: false})), ...(remote ? [{name: 'Remote', urlRemote: 'https://example.org/book', approved: false, available: false}] : [])]}
                : {galleys: galleys.map((label) => ({label, file: FILE}))}),
            ...extra,
        });
        return {id: r.submissionId, pub: r.publicationId, title: `K1 ${k.toUpperCase()} ${c.t}`, galleys: r.galleys, chapters: r.chapters, formats: r.publicationFormats};
    }

    // ------------------------------------------------------------------------------------------ a browser session
    async function session(user, c, {locale} = {}) {
        const {page, close} = await launch(app);
        const S = {page, close, user, asked: [], crashes: [], posts: [], answer: 'accept'};
        page.on('dialog', async (d) => {
            S.asked.push({step: current, type: d.type(), message: flat(d.message(), 250), answered: d.type() === 'beforeunload' ? 'accept' : S.answer});
            if (d.type() === 'beforeunload' || S.answer === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
        });
        page.on('pageerror', (e) => S.crashes.push({step: current, script: flat(e.message, 250)}));
        page.on('console', (m) => { if (m.type() === 'error' && /^(\w*Error|Uncaught)/.test(m.text())) S.crashes.push({step: current, console: flat(m.text(), 250)}); });
        page.on('response', (r) => { if (r.status() >= 500) S.crashes.push({step: current, status: r.status(), method: r.request().method(), url: flat(r.url().replace(/^https?:\/\/[^/]+/, ''), 260)}); });
        S.snap = async (name, extra) => {
            const s = await screen(page);
            record(`${part}-${name}`, extra ? {...s, ...extra} : s);
            await shot(page, `${part}-${name}`).catch(() => {});
            return s;
        };
        S.frame = new WorkflowPage(page, c.path, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
        S.c = c;
        S.loc = async (d, l) => loc(page, d, l).catch(() => {});
        await signIn(page, user, {contextPath: c.path});
        await idle(page);
        return S;
    }
    const url = (c, rest) => app.url(`/index.php/${c.path}${rest}`);

    // ------------------------------------------------------------------------------------------ a publication page
    async function openPage(S, sub, label, {version, author = false} = {}) {
        const f = S.frame;
        await S.page.goto('about:blank');
        if (author) await f.gotoAuthor(sub.id); else await f.gotoEditorial(sub.id);
        await f.expectVersionLoaded().catch(() => {});
        await idle(S.page);
        if (version) { await f.selectPage('Title & Abstract'); await idle(S.page); await f.chooseVersion(version); await idle(S.page); }
        await f.selectPage(label);
        await idle(S.page);
    }
    const metaBox = (S) => S.frame.primaryColumn().getByRole('textbox', {name: 'Publisher ID', exact: true});
    const metaSave = (S) => S.frame.dialog().getByRole('button', {name: 'Save', exact: true});
    async function openMeta(S, sub, name, opt = {}) {
        await openPage(S, sub, 'Metadata', opt);
        await expect(metaSave(S)).toBeVisible({timeout: T});
        await idle(S.page); await sleep(300);
        const present = (await metaBox(S).count()) > 0;
        const labels = await S.frame.primaryColumn().locator('label, legend').allInnerTexts().catch(() => []);
        const out = {present, value: present ? await metaBox(S).inputValue() : null, editable: present ? await metaBox(S).isEditable() : null, saveEnabled: await metaSave(S).isEnabled(), labels: labels.map((x) => flat(x, 60)).filter(Boolean)};
        if (name) await S.snap(name, {read: out});
        return out;
    }
    async function saveMeta(S, value, name) {
        await screen(S.page);
        await metaBox(S).fill(value); await metaBox(S).blur();
        const answered = S.page.waitForResponse((r) => /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await metaSave(S).click();
        const r = await answered;
        await S.page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).catch(() => {});
        const status = (await S.page.locator('.pkpFormPage__status, [role="status"]').allInnerTexts().catch(() => [])).map((x) => flat(x, 120)).filter(Boolean);
        const errors = (await S.frame.primaryColumn().locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x));
        const s = await S.snap(name);
        return {typed: value, status: r && r.status(), saved: status, errors, notices: s.notices, boxAfter: await metaBox(S).inputValue().catch(() => null)};
    }
    async function metaStep(S, sub, k, value, opt) {
        const before = await openMeta(S, sub, `${k}-open`, opt);
        const save = await saveMeta(S, value, `${k}-saved`);
        const after = await openMeta(S, sub, `${k}-reopened`, opt);
        return {before: before.value, ...save, reopened: after.value};
    }

    // ------------------------------------------------------------------------------------------ the legacy windows
    const win = (S) => S.page.getByRole('dialog').filter({has: S.page.locator('.ui-tabs-nav, [role="tablist"]')}).last();
    const idForm = (S) => win(S).locator('#publicIdentifiersForm');
    const idBox = (S) => idForm(S).locator('input[name="publisherId"]');
    const sfxBox = (S) => idForm(S).locator('input[name="urnSuffix"]');
    const issueName = (n) => `Vol. 1 No. ${n} (2026)`;
    const formatsPage = (S) => new (page_('apps/omp/playwright/pages/PublicationFormatPages.js').PublicationFormatsPage)(S.page, S.c.path);
    /** Open an item's window on its first tab, that tab's content in. item: {kind, sub, label, version, n, author} */
    async function openWindow(S, item, {fast = false} = {}) {
        const p = S.page; let rowMenu = null;
        if (item.kind === 'issue') {
            const issues = new IssuesPage(p, S.c.path);
            await p.goto('about:blank'); await issues.open();
            await issues.rowAction(issueName(item.n), 'Edit');
        } else if (item.kind === 'galley') {
            await openPage(S, item.sub, 'Galleys', item);
            const row = S.frame.dialog().locator('[data-cy="galley-manager"] tbody tr').filter({has: p.locator('td').first().filter({hasText: new RegExp(`^\\s*${item.label || 'PDF'}\\s*$`)})}).first();
            await expect(row).toBeVisible({timeout: T});
            await idle(p); await sleep(500);
            if (!(await row.locator('button').filter({visible: true}).count())) return {rowMenu: 'none', tabs: null}; // the Author on a journal
            await row.locator('button').filter({visible: true}).last().click();
            await expect(p.getByRole('menuitem').first()).toBeVisible({timeout: T});
            rowMenu = (await p.getByRole('menuitem').allInnerTexts()).map((x) => x.trim());
            const pick = rowMenu.includes('Edit') ? 'Edit' : rowMenu.includes('View') ? 'View' : null;
            if (!pick) return {rowMenu, tabs: null};
            await p.getByRole('menuitem', {name: pick, exact: true}).click();
        } else if (item.kind === 'chapter') {
            await openPage(S, item.sub, 'Chapters', item);
            const list = p.locator('[id^="component-grid-users-chapter-chaptergrid"]').first();
            const link = list.locator('a.pkp_linkaction_editChapter').filter({hasText: item.label || 'Chapter One'}).first();
            await expect(list.locator('tr.gridRow').first()).toBeVisible({timeout: T}); await idle(p);
            if (!(await link.count())) return {rowMenu: 'plain text', tabs: null};
            await link.click();
        } else {
            await openPage(S, item.sub, 'Publication Formats', item);
            const f = formatsPage(S); await f.expectLoaded(); await idle(p);
            const row = item.kind === 'format' ? f.formatRow(item.label || 'PDF') : f.fileRow(item.label || 'PDF', FILE);
            await expect(row).toBeVisible({timeout: T}); await sleep(500);
            if (!(await row.locator('a.show_extras').filter({visible: true}).count())) return {rowMenu: 'none', tabs: null}; // the Author on a press
            const entries = await f.openRowEntries(row);
            rowMenu = (await entries.allInnerTexts()).map((x) => x.trim());
            await entries.filter({hasText: /^\s*Edit\s*$/}).click();
        }
        await expect(win(S).getByRole('tab').first()).toBeVisible({timeout: T});
        if (!fast) {
            await expect(win(S).locator('[role="tabpanel"]:visible, .ui-tabs-panel:visible').first().locator('form, table, .pkp_controllers_grid').first()).toBeVisible({timeout: T});
            await idle(p); await sleep(300);
        }
        const tabs = (await win(S).getByRole('tab').allInnerTexts()).map((x) => x.trim());
        const title = flat(await win(S).locator('h1, h2').first().innerText().catch(() => null), 120);
        return {rowMenu, tabs, title};
    }
    async function pressTab(S, name) {
        await win(S).getByRole('tab', {name, exact: true}).click();
    }
    async function readTab(S, name) {
        const f = idForm(S); const out = {form: (await f.count()) > 0};
        if (out.form) {
            out.box = (await idBox(S).count()) > 0;
            out.value = out.box ? await idBox(S).inputValue() : null;
            out.editable = out.box ? await idBox(S).isEditable() : null;
            out.text = flat(await f.innerText(), 1300);
            out.suffix = (await sfxBox(S).count()) ? await sfxBox(S).inputValue() : null;
            const a = f.locator('input[name="assignURN"]');
            out.assign = (await a.count()) ? {checked: await a.isChecked(), label: flat(await a.evaluate((e) => (e.closest('li, div')?.innerText || '')), 160)} : null;
            out.controls = (await f.locator('button:visible, a:visible, input[type=submit]:visible').evaluateAll((els) => els.map((e) => `${(e.innerText || e.value || '').trim()}${e.disabled ? ' (greyed)' : ''}`))).filter(Boolean);
        }
        if (name) await S.snap(name, {read: out});
        return out;
    }
    /** The window of an item, on "Identifiers". */
    async function openTab(S, item, name) {
        const w = await openWindow(S, item);
        if (!w.tabs || !w.tabs.includes('Identifiers')) { if (name) await S.snap(name, {window: w}); return {...w, idTab: 'absent'}; }
        await pressTab(S, 'Identifiers');
        await expect(idForm(S)).toBeVisible({timeout: T});
        await idle(S.page); await sleep(200);
        return {...w, ...(await readTab(S, name))};
    }
    const windowOpen = async (S) => (await S.page.locator('[role="dialog"] .ui-tabs-nav:visible, [role="dialog"] [role="tablist"]:visible').count()) > 0;
    async function pressSave(S, name) {
        await screen(S.page);
        const answered = S.page.waitForResponse((r) => /update-identifiers/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await idForm(S).getByRole('button', {name: 'Save', exact: true}).click();
        const r = await answered;
        await idle(S.page); await sleep(900); await idle(S.page);
        const open = await windowOpen(S);
        const out = {status: r && r.status(), windowClosed: !open};
        if (open) out.after = await readTab(S);
        const s = await S.snap(name, {save: out});
        out.notices = s.notices;
        return out;
    }
    async function closeWindow(S) {
        if (!(await windowOpen(S))) return true;
        await win(S).getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
        await idle(S.page); await sleep(800);
        return !(await windowOpen(S));
    }
    /** The tab opened, `value` typed, "Save"; then opened again and read. */
    async function tabStep(S, item, k, value, {suffix} = {}) {
        const before = await openTab(S, item, `${k}-tab`);
        if (before.idTab === 'absent') return {tabs: before.tabs, idTab: 'absent'};
        if (value !== null) { await idBox(S).fill(value); await idBox(S).blur(); }
        if (suffix !== undefined) { await sfxBox(S).fill(suffix); await sfxBox(S).blur(); }
        const save = await pressSave(S, `${k}-save`);
        if (!save.windowClosed) await closeWindow(S);
        const re = await openTab(S, item, `${k}-reopened`);
        await closeWindow(S);
        return {before: before.value, typed: value, suffix, save, reopened: re.value, reopenedText: suffix !== undefined || /URN/.test(re.text || '') ? re.text : undefined};
    }

    // ------------------------------------------------------------------------------------------ the settings group
    const mdForm = (S) => S.page.locator('form').filter({has: S.page.getByRole('checkbox', {name: 'Enable keyword metadata'})});
    const pidGroup = (S) => mdForm(S).getByRole('group', {name: 'Publisher ID'});
    async function openSettings(S, name) {
        await S.page.goto('about:blank'); await S.page.goto(url(S.c, '/management/settings/workflow'));
        await S.page.locator('#metadata-button').click();
        await expect(pidGroup(S)).toBeVisible({timeout: T}); await idle(S.page);
        const boxes = await readBoxes(S);
        const text = flat(await pidGroup(S).innerText(), 700);
        if (name) await S.snap(name, {boxes, groupText: text});
        return {boxes, text};
    }
    const readBoxes = (S) => pidGroup(S).getByRole('checkbox').evaluateAll((els) => els.map((b) => `${(b.closest('label')?.innerText || '').trim()} [${b.value}] ${b.checked ? 'ticked' : 'unticked'}`));
    async function saveSettings(S, values, name) {
        await openSettings(S);
        if (values) for (const b of await pidGroup(S).getByRole('checkbox').all()) if ((await b.isChecked()) !== values.includes(await b.getAttribute('value'))) await b.click();
        const answered = S.page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
        await mdForm(S).getByRole('button', {name: 'Save', exact: true}).click();
        const r = await answered;
        const saved = await S.page.locator('.pkpFormPage__status', {hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => 'Saved').catch(() => null);
        if (name) await S.snap(name);
        const again = await openSettings(S);
        return {status: r.status(), inline: saved, reloaded: again.boxes, stored: storedSetting(S.c)};
    }
    const {table, id: idCol, settings} = app.contextTables;
    const storedSetting = (c) => sql(app, `select coalesce((select s.setting_value from ${settings} s join ${table} j on j.${idCol} = s.${idCol} where j.path = '${c.path}' and s.setting_name = 'enablePublisherId'), '(no row)')`).trim();

    // ------------------------------------------------------------------------------------------ issue galleys {OJS}
    const igForm = (S) => S.page.locator('form#issueGalleyForm');
    const FIXTURE = path.join(LINE, 'apps', app.name, 'playwright/fixtures/files', FILE);
    async function openIssueGalleys(S, n, name) {
        const w = await openWindow(S, {kind: 'issue', n});
        await pressTab(S, 'Issue Galleys');
        await expect(win(S).locator('a').filter({hasText: 'Create Issue Galley'}).first()).toBeVisible({timeout: T});
        await idle(S.page); await sleep(300);
        const grid = await readIssueGalleys(S);
        if (name) await S.snap(name, {grid});
        return {tabs: w.tabs, grid};
    }
    const readIssueGalleys = (S) => win(S).evaluate((d) => [...d.querySelectorAll('table')].filter((t) => t.getClientRects().length).map((t) => ({columns: [...t.querySelectorAll('thead th')].map((x) => x.innerText.trim()), rows: [...t.querySelectorAll('tbody tr.gridRow')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim())), text: t.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)})));
    async function openIgForm(S, rowText, name) {
        if (rowText) {
            const row = win(S).locator('tr.gridRow').filter({hasText: rowText}).first();
            await row.locator('a.show_extras').click(); await sleep(400);
            await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        } else await win(S).locator('a').filter({hasText: 'Create Issue Galley'}).first().click();
        await expect(igForm(S)).toBeVisible({timeout: T}); await idle(S.page); await sleep(400);
        const b = igForm(S).locator('input[name="publicGalleyId"]');
        const out = {box: (await b.count()) > 0, value: (await b.count()) ? await b.inputValue() : null, text: flat(await igForm(S).innerText(), 500)};
        if (name) await S.snap(name, {read: out});
        return out;
    }
    async function fillIg(S, {label, pid, file}) {
        const f = igForm(S);
        if (file) {
            const up = S.page.waitForResponse((r) => /\/upload/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
            await f.locator('input[type="file"]').first().setInputFiles(FIXTURE); await up; await idle(S.page); await sleep(500);
        }
        if (label !== undefined) { await f.locator('input[name="label"]').fill(label); await f.locator('input[name="label"]').blur(); }
        if (pid !== undefined) { await f.locator('input[name="publicGalleyId"]').fill(pid); await f.locator('input[name="publicGalleyId"]').blur(); }
    }
    async function saveIg(S, name) {
        await screen(S.page);
        const answered = S.page.waitForResponse((r) => /issue-galley-grid\/update/.test(r.url()), {timeout: T}).catch(() => null);
        await igForm(S).getByRole('button', {name: 'Save', exact: true}).click();
        const r = await answered; await idle(S.page); await sleep(1200);
        const open = (await igForm(S).count()) > 0 && (await igForm(S).isVisible());
        const out = {status: r && r.status(), formOpen: open};
        if (open) {
            const f = igForm(S);
            out.saveGreyed = await f.getByRole('button', {name: 'Save', exact: true}).isDisabled().catch(() => null);
            out.spinner = await f.locator('.pkp_spinner:visible, .is_visible.pkp_spinner').count();
            out.text = flat(await f.innerText(), 500);
            out.label = await f.locator('input[name="label"]').inputValue().catch(() => null);
            out.pid = await f.locator('input[name="publicGalleyId"]').inputValue().catch(() => null);
            out.marks = (await f.locator('label.error:visible, .error:visible, #formErrors:visible').allInnerTexts()).map((x) => flat(x, 300)).filter(Boolean);
        }
        const s = await S.snap(name, {save: out}); out.notices = s.notices;
        return out;
    }
    async function cancelIg(S) {
        const c = igForm(S).getByRole('link', {name: 'Cancel', exact: true});
        if (await c.count()) { await c.click().catch(() => {}); await idle(S.page); await sleep(700); }
        return !((await igForm(S).count()) && (await igForm(S).isVisible()));
    }

    // ------------------------------------------------------------------------------------------ URN plugin, publishing
    const urnOn = (o = {}) => ({urnpubidplugin: {enabled: true, settings: {...(isOJS ? {enableIssueURN: true} : {enableChapterURN: true, enableSubmissionFileURN: true}), enablePublicationURN: true, enableRepresentationURN: true, urnPrefix: PREFIX, urnSuffix: 'customId', urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/', ...o}}});
    /** The plugin set up on its own screen: every kind, `choice` customId | pattern (with `pattern` for every kind). */
    async function urnOnScreen(S, choice, pattern) {
        const p = new UrnPluginSettings(S.page, S.c.path);
        await p.openPlugins();
        if (!(await p.enabledBox().isChecked())) await p.setEnabled(true);
        await p.openSettings();
        for (const k of isOJS ? ['Issues', 'Articles', 'Galleys'] : ['Monographs', 'Chapters', 'Publication Formats', 'Files']) await p.setKind(k, true);
        await p.prefixBox().fill(PREFIX); await p.suffixRadio(choice).check();
        if (choice === 'pattern') for (const b of await p.form().locator('input[type="text"][name$="SuffixPattern"]').all()) await b.fill(pattern);
        await p.checkNumberBox().uncheck(); await p.namespaceSelect().selectOption('urn:nbn:de'); await p.resolverBox().fill('https://nbn-resolving.de/');
        await S.snap('urn-settings');
        await p.form().getByRole('button', {name: 'Save', exact: true}).click();
        await expect(p.form()).toHaveCount(0, {timeout: T}); await idle(S.page);
    }
    async function publish(S, sub) {
        const f = S.frame;
        await openPage(S, sub, 'Title & Abstract');
        if (isOPS) await page_('apps/ops/playwright/pages/PublicationPages.js').postPreprint(S.page);
        else {
            const {PublishScreen} = page_(`apps/${app.name}/playwright/pages/PublishSchedulePages.js`);
            const ps = new PublishScreen(S.page, S.c.path);
            if (isOJS) { await ps.pressPublishAndPickIssue(issueName(1)); await S.snap('publish-window'); await ps.confirmPublishing('Publish'); }
            else { await ps.pressPublish(); await S.snap('publish-window'); await ps.confirmPublishing(); }
        }
        await idle(S.page); await S.snap(`published-${sub.id}`);
        return flat(await f.controlsLeft().innerText(), 200);
    }
    async function newVersion(S, sub) {
        await openPage(S, sub, 'Title & Abstract');
        await S.frame.createNewVersion(); await idle(S.page); await sleep(800);
        await S.snap(`new-version-${sub.id}`);
    }

    // ------------------------------------------------------------------------------------------ a direct request
    async function direct(S, address) {
        const l = serverLog(app), from = l.mark();
        const r = await S.page.evaluate(async (u) => { const x = await fetch(u, {credentials: 'same-origin', headers: {'X-Requested-With': 'XMLHttpRequest'}}); const t = await x.text(); return {status: x.status, length: t.length, body: t.slice(0, 200)}; }, address);
        await sleep(500);
        return {...r, log: l.since(from, {only: `/${S.c.path}/`}).slice(0, 5).map((x) => flat(x, 260))};
    }

    return {app, part, isOJS, isOMP, isOPS, FILE, facts, fact, step, context, submission, session, url, openPage, metaBox, metaSave, openMeta, saveMeta, metaStep, win, idForm, idBox, sfxBox, issueName, openWindow, pressTab, readTab, openTab, windowOpen, pressSave, closeWindow, tabStep, openSettings, readBoxes, saveSettings, storedSetting, mdForm, pidGroup, igForm, openIssueGalleys, readIssueGalleys, openIgForm, fillIg, saveIg, cancelIg, urnOn, urnOnScreen, publish, newVersion, direct, formatsPage, page_, sql: (q) => sql(app, q), kit};
}
