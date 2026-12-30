// U44 on stable-3_5_0, claim check chunk K2: the URN plugin, its settings window, the workflow's "Identifiers" page,
// "Reassign URNs" and the plugin switched off (spec lines/stable-3_5_0/docs/specs/U44-identifiers.md: Fields, the settings
// window and the "Identifiers" page; Rules 7 to 11, 18, 20; Settings 2 to 6; register A4, A6, A8, A10, A11, A12, OMP1,
// OMP7, OMP8; notes b, c, q6, q8, q10, q13, q15, q17, q18, q21, t1, t4, t7).
//
// Every part seeds its own scratch contexts (tag u44k2<part>…), so parts run side by side and in any order; PART= names
// one or several (comma), default all that the app has:
//   win    OJS OMP: the plugin untouched, switched on, the settings window: defaults, which boxes can be typed in, the page
//          errors per click, every refusal and its notices
//   win2   OJS OMP: each kind alone and whether the page is listed, the ways out of the window with something changed,
//          "Reassign URNs" cancelled, the plugin off with only galleys / formats ticked
//   made   OJS OMP: the row and the window on a journal / press made on "Create Journal" / "Create Press" (as admin)
//   def    OJS OMP: default patterns: missing issue, "Assign", the ways of leaving, "Save", "Clear", "Check Number", the
//          previews on the other items' tabs, "Publish Issue" / "Format Approval"
//   own    OJS OMP: typed patterns: each placeholder, what is missing, the press's "%r" example up to the book page and OAI-PMH
//   cus    OJS OMP: the individual shape: "Add Check Number", the refusals, letter case, another kind's URN, another
//          journal's, versions under "All Versions", the side menu with another kind alone
//   same   OJS OMP: a duplicate let through when numbers coincide; on a server of its own (ownServer), a site where a version
//          and its submission have the same number (as before any new version was made)
//   pub    OJS OMP: published items: reader pages with the plugin on, off, on; "Reassign URNs"; typed suffixes after it
//   ops    OPS: the control (no "URN" row, no "Identifiers" page)
//
// Run (each app twice, PROBE_RUN=s1 then s2; the scenario fleet), one part per call or through bin/par.sh:
//   PART=win PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U44-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K2/k2.js
// Facts: s-<part>-facts-<run>-<app>.json; each screen s-<part>-<label>-<run>-<app>.json / .png; steps that died are under
// "FAILED" in the facts and in the log.
const path = require('path');
const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, ownServer} = require('../../../probe');

const LINE = path.resolve(__dirname, '../../../../..');
const ALL = ['win', 'win2', 'made', 'def', 'own', 'cus', 'same', 'pub', 'ops'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const PREFIX = 'urn:nbn:de:0000-';
const RESOLVER = 'https://nbn-resolving.de/';
const DECIDED = ['skipExternalReview', 'sendToProduction'];
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The check digit by the plugin's table, over the text given (URNPubIdPlugin::_calculateCheckNo, checkNumber.js). */
function digit(text) {
    const t = {9: '41', 8: '9', 7: '8', 6: '7', 5: '6', 4: '5', 3: '4', 2: '3', 1: '2', 0: '1', a: '18', b: '14', c: '19', d: '15', e: '16', f: '21', g: '22', h: '23', i: '24', j: '25', k: '42', l: '26', m: '27', n: '13', o: '28', p: '29', q: '31', r: '12', s: '32', t: '33', u: '11', v: '34', w: '35', x: '36', y: '37', z: '38', '-': '39', ':': '17', _: '43', '/': '45', '.': '47', '+': '49'};
    const d = [...text.toLowerCase()].map((c) => t[c]).join('');
    let sum = 0;
    for (let j = 1; j <= d.length; j++) sum += Number(d[j - 1]) * j;
    return String(Math.floor(sum / Number(d[d.length - 1]))).slice(-1);
}
/** A URN that ends in a check digit: the digit it has, the one of the whole URN, the one of the part after the prefix. */
const digits = (urn) => (urn ? {urn, has: urn.slice(-1), whole: digit(urn.slice(0, -1)), suffixOnly: digit(urn.slice(0, -1).slice(PREFIX.length))} : null);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const shared = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
    const own = (f) => require(path.join(LINE, 'apps', app.name, 'playwright/pages', f));
    const ARTICLES = isOJS ? 'Articles' : 'Monographs';
    const ITEMS = isOJS ? 'Galleys' : 'Publication Formats';
    const KINDS = isOJS ? {Issues: 'Issue', Articles: 'Publication', Galleys: 'Representation'} : {Monographs: 'Publication', Chapters: 'Chapter', 'Publication Formats': 'Representation', Files: 'SubmissionFile'};
    const plugin = (kinds, more = {}) => {
        const settings = {urnPrefix: PREFIX, urnResolver: RESOLVER, urnNamespace: 'urn:nbn:de', urnSuffix: 'default', urnCheckNo: false, ...more};
        for (const [label, key] of Object.entries(KINDS)) settings[`enable${key}URN`] = kinds.includes(label);
        return {urnpubidplugin: {enabled: true, settings}};
    };
    const PUB = isOJS ? {decisions: DECIDED, published: true, issue: {volume: 1, number: 2, year: 2014}} : {decisions: DECIDED, published: true};
    const ISSUES = [{volume: 1, number: 2, year: 2014, published: true}, {volume: 2, number: 1, year: 2015}];
    const [BACK, FUTURE] = ['Vol. 1 No. 2 (2014)', 'Vol. 2 No. 1 (2015)'];

    for (const part of PARTS) {
        if (isOPS !== (part === 'ops')) continue;
        const facts = {};
        const fact = (k, v) => { facts[k] = v; console.log(`[k2 ${part}] ${app.name} ${k}`, JSON.stringify(v)?.slice(0, 900)); };
        const {page, close} = await launch(app);
        let A = app; // the bag being driven: the fleet's, or the own server's in part `same`
        /** Browser questions, recorded and accepted; `refuse` dismisses the next one. */
        const asked = []; let refuse = 0;
        page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}${refuse ? ' [dismissed]' : ''}`); (refuse-- > 0 ? d.dismiss() : d.accept()).catch(() => {}); if (refuse < 0) refuse = 0; });
        const takeAsked = () => asked.splice(0);
        const errs = []; page.on('pageerror', (e) => errs.push(String(e.message || e)));
        const takeErrs = () => errs.splice(0);
        const snap = async (label, extra) => { const s = await screen(page); Object.assign(s, extra || {}); record(`s-${part}-${label}`, s); await shot(page, `s-${part}-${label}`).catch(() => {}); return s; };
        async function step(name, fn) {
            const t0 = Date.now();
            try { await fn(); } catch (e) { fact(`FAILED ${name}`, flat(e.stack || e, 700)); await snap(`failed-${name.replace(/[^a-z0-9]+/gi, '-')}`).catch(() => {}); }
            record(`s-${part}-facts`, facts); console.log(`[k2 ${part}] ${app.name} step "${name}" ${Math.round((Date.now() - t0) / 1000)} s`);
        }

        // ------------------------------------------------------------------ seeding
        const ctxOf = async (key, spec = {}, api = A.api) => {
            const t = tag(`u44k2${part}${key}`);
            const {acronym = isOJS ? 'JPK' : 'PKP', ...rest} = spec;
            const r = await api.createContext({tag: t, context: {acronym}, users: [{username: `${t}mg`, roles: ['manager']}, {username: `${t}au`, roles: ['author']}, ...(spec.more || []).map((x) => ({username: `${t}${x[0]}`, roles: [x[1]]}))], ...(isOJS ? {issues: ISSUES} : {}), ...Object.fromEntries(Object.entries(rest).filter(([k]) => k !== 'more'))});
            return {t, mg: `${t}mg`, au: `${t}au`, issues: r.issues};
        };
        const subOf = async (c, k, spec = {}, api = A.api) => { const r = await api.createSubmission({tag: `${c.t}${k}`, context: c.t, submitter: c.au, title: `${k} ${c.t}`, ...spec}); return {id: r.submissionId, pub: r.publicationId, galleys: r.galleys, formats: r.publicationFormats, chapters: r.chapters}; };
        const as = async (u, c) => { await signIn(page, u, {contextPath: c.t}); };

        // ------------------------------------------------------------------ the workflow and its "Identifiers" page
        const {WorkflowPage} = isOPS ? shared('WorkflowPage.js') : {WorkflowPage: null};
        const frameOf = (c) => (isOPS ? new WorkflowPage(page, c.t, {labels: {publicationGroup: 'Preprint'}}) : new (own('PublishSchedulePages.js').PublishScreen)(page, c.t));
        const wfUrl = (c, s, key) => A.url(`/index.php/${c.t}/dashboard/editorial?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`);
        async function openWf(c, s) { const f = frameOf(c); await page.goto(wfUrl(c, s)); await f.expectOpen(s.id); await f.expectVersionLoaded().catch(() => {}); await idle(page); return f; }
        /** The URN field as data, with the page's "Save" and its summary. */
        const field = () => page.evaluate(() => {
            const vis = (e) => !!e && e.getClientRects().length > 0; const tx = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const head = document.querySelector('[data-cy="sidemodal-header"]'); const root = head && head.closest('[role=dialog]'); if (!root) return {open: false};
            const prim = root.querySelector('[data-cy="workflow-primary-items"]'); const h = tx(root.querySelector('.pkp-modal-scroll-container h2'));
            const f = prim && [...prim.querySelectorAll('.pkpFormField')].find((x) => /\bURN\b/.test(tx(x) || '')); const input = f && f.querySelector('input');
            const save = prim && [...prim.querySelectorAll('button')].filter((b) => vis(b) && tx(b) === 'Save')[0];
            return {heading: h, left: tx(root.querySelector('[data-cy="workflow-controls-left"]')), found: !!f, value: input ? input.value : null, disabled: input ? input.disabled : null,
                buttons: f ? [...f.querySelectorAll('button')].filter(vis).map((b) => `${tx(b)}${b.disabled ? ' (greyed)' : ''}`) : [], text: tx(f), errors: f ? [...f.querySelectorAll('.pkpFieldError')].map(tx) : [],
                save: save ? (save.disabled ? 'greyed' : 'active') : 'none', foot: prim ? [...prim.querySelectorAll('.pkpFormPage__footer, .pkpFormErrors, [role=status]')].filter(vis).map(tx) : [], main: tx(prim) && tx(prim).slice(0, 500)};
        });
        const urnBox = () => page.locator('[data-cy="workflow-primary-items"] .pkpFormField').filter({hasText: 'URN'}).first().locator('input').first();
        const fieldButton = (n) => page.locator('[data-cy="workflow-primary-items"] .pkpFormField').filter({hasText: 'URN'}).first().getByRole('button', {name: n, exact: true});
        const pagesOf = async (f) => { await f.revealPublicationEntry('Title & Abstract'); return f.publicationPages(); };
        async function pressIds(f) {
            await f.selectPage('Identifiers').catch(async (e) => { if (!/Identifiers/.test(await f.heading().innerText().catch(() => ''))) throw e; });
            await urnBox().waitFor({timeout: 6000}).catch(() => {}); await idle(page); await sleep(300);
        }
        /** Open a submission's workflow, list the publication pages, press "Identifiers" when listed, read it. */
        async function ids(c, s, label, {version} = {}) {
            const f = await openWf(c, s); const pages = await pagesOf(f); const out = {listed: pages.filter((p) => p === 'Identifiers').length, pages, f: undefined};
            if (version) { await f.chooseVersion(version); await idle(page); }
            if (out.listed) { await pressIds(f); Object.assign(out, await field()); }
            if (label) await snap(label, {k2: out});
            const {pages: p, f: _, main, ...brief} = out; ids.frame = f;
            return {...brief, ...(out.listed && out.found ? {} : {pages, main})};
        }
        async function saveIds(label) {
            await screen(page); const answered = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await page.locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Save', exact: true}).click();
            const r = await answered; const j = r ? await r.json().catch(() => null) : null; await idle(page); await sleep(500);
            const after = await field(); const s = await snap(label, {k2: after});
            return {status: r ? r.status() : null, api: r && !r.ok() ? j : undefined, stored: r && r.ok() && j ? j['pub-id::other::urn'] : undefined, value: after.value, buttons: after.buttons, errors: after.errors, save: after.save, foot: after.foot, notices: s.notices};
        }
        const stored = (s) => sql(A, `select p.publication_id, ps.setting_value from publications p left join publication_settings ps on ps.publication_id = p.publication_id and ps.setting_name = 'pub-id::other::urn' where p.submission_id = ${s.id} order by 1`).split('\n');
        async function assignIssue(c, s, issue, button = 'Assign to Issue') { const f = await openWf(c, s); await f.openIssuePage(); await f.assignIssueOnPage(button, issue); await idle(page); await sleep(400); return f; }

        // ------------------------------------------------------------------ Settings › Website › Plugins
        const {UrnPluginSettings, IdentifiersPage, GalleysPage, IssuesPage, LegacyIdentifiersWindow} = shared('IdentifiersPages.js');
        const setOf = (c) => new UrnPluginSettings(page, c.t);
        const form = () => page.locator('#urnSettingsForm');
        async function openSet(c) { const u = setOf(c); await u.openPlugins(); await u.openSettings(); await idle(page); await sleep(300); return u; }
        const winState = () => form().evaluate((root) => {
            const vis = (e) => e.getClientRects().length > 0; const tx = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const lab = (i) => tx(root.querySelector(`label[for="${i.id}"]`) || i.closest('label'));
            const dlg = root.closest('[role=dialog]');
            return {boxes: [...root.querySelectorAll('input[type=checkbox]')].map((i) => `${lab(i).slice(0, 30)}: ${i.checked}`), radios: [...root.querySelectorAll('input[type=radio]')].map((i) => `${i.value}: ${i.checked}`), texts: Object.fromEntries([...root.querySelectorAll('input[type=text]')].map((i) => [i.name, `${i.value}${i.disabled ? ' (greyed)' : ''}`])),
                namespace: root.querySelector('select').value, options: [...root.querySelector('select').options].map((o) => o.text), top: tx(root.querySelector('#formErrors')), under: [...root.querySelectorAll('label.error')].filter(vis).map((e) => `${(e.getAttribute('for') || '').split('-')[0]}: ${tx(e)}`), intros: (tx(dlg).match(/Please configure the URN/g) || []).length};
        });
        /** Fill the open window ({kinds, suffix, texts, namespace, check}). */
        async function fill({kinds, suffix, texts = {}, namespace, check} = {}) {
            if (kinds) for (const k of Object.keys(KINDS)) await setOf({t: ''}).setKind(k, kinds.includes(k));
            if (suffix) await form().locator(`input[type=radio][value="${suffix}"]`).check();
            for (const [k, v] of Object.entries(texts)) await form().locator(`input[name="${k}"]`).fill(v);
            if (namespace !== undefined) await form().locator('select[name="urnNamespace"]').selectOption(namespace);
            if (check !== undefined) await form().locator('input[name="urnCheckNo"]').setChecked(check);
        }
        const VALID = {suffix: 'default', texts: {urnPrefix: PREFIX, urnResolver: RESOLVER}, namespace: 'urn:nbn:de'};
        /** Press the window's "Save": was it sent, is the window open, what it says at once, 3 s later and in notices. */
        async function pressSave(label) {
            await screen(page); let sent = 0; const on = (r) => { if (r.method() === 'POST' && /\/manage\b/.test(r.url())) sent++; }; page.on('request', on);
            await form().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(700); await idle(page); page.off('request', on);
            const open = await form().isVisible().catch(() => false); const st = open ? await winState() : null; const s = await snap(label, {k2: st}); await sleep(2500); const late = await screen(page);
            return {sent, open, top: st && st.top, under: st && st.under, intros: st && st.intros, notices: s.notices, laterNotices: late.notices};
        }
        async function leave() { if (!(await form().count())) return; await form().getByRole('link', {name: 'Cancel', exact: true}).click(); await form().waitFor({state: 'hidden', timeout: 10_000}).catch(() => {}); await idle(page); await sleep(600); }
        /** Settings on screen, saved. */
        async function setUrn(c, spec, label) { const u = setOf(c); await u.openPlugins(); if (!(await u.enabledBox().isChecked())) await u.setEnabled(true); await u.openSettings(); await fill(spec); const r = await pressSave(label); if (r.open) { fact(`${label}: settings refused`, r); await leave(); } return r; }

        // ------------------------------------------------------------------ the other items' "Identifiers" tabs
        async function openTab(c, s, kind, item) {
            if (kind === 'issue') { const p = new IssuesPage(page, c.t); await p.open({back: item === BACK}); const w = await p.openEdit(item); const tabs = await w.tabNames(); if (!tabs.includes('Identifiers')) return {w, tabs}; await w.openIdentifiersTab(); await idle(page); return {w, tabs}; }
            const f = await openWf(c, s); const label = {galley: 'Galleys', chapter: 'Chapters', format: 'Publication Formats', file: 'Publication Formats'}[kind];
            await f.revealPublicationEntry(label); await f.menuLink(label).first().click(); await f.expectPageHeading(label); await idle(page); let w;
            if (kind === 'galley') w = await new GalleysPage(page, f).openEdit(item);
            else if (kind === 'chapter') { const {ChapterList} = own('ChapterPages.js'); w = new LegacyIdentifiersWindow(page, (await new ChapterList(page).openEdit(item)).dialog()); } else {
                const P = new (own('PublicationFormatPages.js').PublicationFormatsPage)(page, c.t); await P.expectLoaded();
                if (kind === 'format') w = new LegacyIdentifiersWindow(page, (await P.openEdit(item)).dialog());
                else { await P.pressRowEntry(P.fileRows(item).first(), 'Edit'); const d = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: 'Identifiers', exact: true})}).last(); await d.waitFor({timeout: 15_000}).catch(() => {}); w = new LegacyIdentifiersWindow(page, (await d.count()) ? d : page.getByRole('dialog').last()); }
            }
            await idle(page); await sleep(400); const tabs = await w.tabNames(); if (tabs.includes('Identifiers')) { await w.openIdentifiersTab(); await idle(page); } return {w, tabs};
        }
        const readTab = async ({w, tabs}, label) => {
            const has = await w.form().count(); const out = {tabs, urnArea: has && (await w.urnArea().count()) ? flat(await w.urnArea().innerText()) : null, suffix: has && (await w.urnSuffixBox().count()) ? await w.urnSuffixBox().inputValue() : null, assignBox: has && (await w.assignBox().count()) ? await w.assignBox().isChecked() : null,
                buttons: has ? (await w.form().locator('a:visible, button:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean) : [], errors: has ? flat((await w.form().locator('#formErrors').allInnerTexts()).join(' | ')) : ''};
            out.urn = ((out.urnArea || '').match(/urn:nbn:\S+/) || [null])[0]; if (label) await snap(label, {k2: out}); return out;
        };
        async function closeTab({w}) { if (!(await w.dialog.count())) return; await w.dialog.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900); await idle(page); }
        /** Open a tab, type a suffix when given, "Save" until the URN is assigned; read it again. */
        async function giveUrn(c, s, kind, item, suffix, label) {
            let t = await openTab(c, s, kind, item);
            // "Reassign URNs" leaves a press file's URN in place: it is cleared on its tab before a suffix can be typed.
            if (suffix && !(await t.w.urnSuffixBox().count()) && (await t.w.clearLink().count())) { const q = await t.w.pressClear(t.w.clearLink(), 'Are you sure you wish to delete the existing URN?'); await q.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1000); await closeTab(t); t = await openTab(c, s, kind, item); }
            if (suffix) { await t.w.urnSuffixBox().fill(suffix); await t.w.save(); t = await openTab(c, s, kind, item); }
            const before = await readTab(t, `${label}-preview`); if (await t.w.assignBox().count()) { await t.w.assignBox().check(); await t.w.save(); } else await closeTab(t);
            t = await openTab(c, s, kind, item); const after = await readTab(t, `${label}-assigned`); await closeTab(t); return {preview: before.urn, before: before.urnArea, assigned: after.urn, area: after.urnArea};
        }

        // ------------------------------------------------------------------ the reader's side
        async function reader(c, s, label, {issue} = {}) {
            await signOut(page); const p = issue ? `/issue/view/${issue}` : isOMP ? `/catalog/book/${s.id}` : `/article/view/${s.id}`;
            const r = await page.goto(A.url(`/index.php/${c.t}${p}`)); await idle(page);
            const o = await page.evaluate(() => { const tx = (e) => e.innerText.replace(/\s+/g, ' ').trim(); return {meta: [...document.querySelectorAll('meta')].filter((m) => /urn/i.test(`${m.name}${m.content}`)).map((m) => `${m.name}=${m.content}`), lines: document.body.innerText.split('\n').map((l) => l.trim()).filter((l) => /urn/i.test(l)), links: [...document.querySelectorAll('a[href*="urn:"]')].map((a) => `${tx(a)} -> ${a.getAttribute('href')}`),
                headings: [...document.querySelectorAll('h1,h2,h3')].map(tx).filter((x) => /URN/.test(x)), galleys: [...document.querySelectorAll('a.obj_galley_link, a[class*=galley]')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')), source: [...new Set(document.documentElement.outerHTML.match(/urn:nbn:[\w.\-:%]+/g) || [])]}; });
            await snap(label, {k2: o}); return {status: r.status(), ...o};
        }
        async function publish(c, s, label, open) {
            const f = open || await openWf(c, s); await f.selectPage('Title & Abstract'); if (isOJS) await f.pressPublishDirect(await f.publishingControl('Schedule For Publication').count() ? 'Schedule For Publication' : 'Publish'); else await f.pressPublish();
            await idle(page); const text = flat(await f.confirmationBody().innerText()); await snap(label); if (isOJS) await f.confirmPublishing('Publish'); else await f.confirmPublishing(); await idle(page); return text;
        }
        async function reassign(c, answer, label) {
            const u = await openSet(c); await screen(page); await u.reassignButton().click(); const q = page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete all existing URNs?'}).last(); await q.waitFor({timeout: T});
            const o = {question: flat(await q.innerText()), title: flat(await q.locator('h1, h2, [class*=title]').first().innerText().catch(() => null)), buttons: await q.getByRole('button').allInnerTexts()}; await snap(`${label}-question`);
            let posts = 0; const on = (r) => { if (r.method() === 'POST' && /clearPubIds/.test(r.url())) posts++; }; page.on('request', on); await q.getByRole('button', {name: answer, exact: true}).click(); await sleep(1200); await idle(page); page.off('request', on);
            const s = await snap(label); Object.assign(o, {answer, posts, windowOpen: await form().isVisible().catch(() => false), notices: s.notices, asked: takeAsked(), state: await winState().catch(() => null)}); await sleep(2500); o.laterNotices = (await screen(page)).notices; await leave(); return o;
        }

        try {
            // ============================================================== win
            if (part === 'win' || part === 'win2') await step(part, async () => {
                const c = await ctxOf(''); const s = await subOf(c, 's1'); await as(c.mg, c);
                const readRow = async () => { const u = setOf(c); return {row: flat(await u.row().innerText()), ticked: await u.enabledBox().isChecked(), category: flat(await u.rowCategory().innerText()), arrow: await u.row().locator('a.show_extras').count()}; };
                if (part === 'win2') await setUrn(c, {...VALID, kinds: [ARTICLES]}, '00-set-up');
                if (part === 'win') {
                await step('plugin untouched', async () => { fact('ids, plugin untouched', await ids(c, s, '01-ids-untouched')); const u = setOf(c); await u.openPlugins(); fact('row, untouched', await readRow()); await snap('02-plugins-untouched'); await loc(page, 'Website › Plugins: the "URN" row', u.row());
                    await screen(page); await u.setEnabled(true); const r = await readRow(); await u.row().locator('a.show_extras').click(); await sleep(500); r.links = (await page.locator('tr[id$="-row-urnpubidplugin"] + tr a:visible').allInnerTexts()).map((x) => x.trim()); fact('row, switched on', {...r, notices: (await snap('03-plugins-on')).notices}); fact('ids, on and settings never saved', await ids(c, s, '04-ids-never-saved')); });
                await step('window defaults and clicks', async () => {
                    takeErrs(); await openSet(c); const o = {opening: takeErrs()}; fact('window defaults', await winState()); const w = await snap('05-window'); fact('window text', flat(w.text.dialog, 6000));
                    fact('window stars', await form().evaluate((root) => [...root.querySelectorAll('label')].filter((l) => /\*/.test(l.innerText)).map((l) => l.innerText.replace(/\s+/g, ' ').trim())));
                    const click = async (k, l) => { await l.click(); await sleep(250); o[k] = {errors: takeErrs(), typable: await form().locator('input[type=text][name$="SuffixPattern"]').evaluateAll((e) => e.filter((x) => !x.disabled).map((x) => x.name))}; };
                    const u = setOf(c); const radio = (v) => form().locator(`input[type=radio][value="${v}"]`); const ck = form().locator('input[name="urnCheckNo"]');
                    await click('default: tick Check Number', ck); await click(`default: tick ${ARTICLES}`, u.kindBox(ARTICLES)); await click(`default: untick ${ARTICLES}`, u.kindBox(ARTICLES)); await click('choose pattern', radio('pattern'));
                    for (const k of Object.keys(KINDS)) await click(`pattern: tick ${k}`, u.kindBox(k)); await click('pattern: untick Check Number', ck); await click(`pattern: untick ${ARTICLES}`, u.kindBox(ARTICLES)); await click('choose individual', radio('customId')); await click(`individual: tick ${ARTICLES}`, u.kindBox(ARTICLES)); await click('back to default', radio('default')); fact('clicks', o); await snap('06-window-clicked'); await leave();
                });
                await step('refusals: starred boxes, kinds, namespace', async () => {
                    await openSet(c); fact('save, all empty', await pressSave('07-all-empty')); await fill({texts: {urnPrefix: PREFIX}, namespace: 'urn:nbn:de'}); fact('save, resolver empty', await pressSave('07b-resolver-empty'));
                    await fill({texts: {urnResolver: RESOLVER}}); fact('save, no kind', await pressSave('07c-no-kind')); await fill({kinds: [ITEMS], namespace: ''}); fact('save, namespace empty', await pressSave('07d-namespace-empty')); await leave();
                });
                await step('refusals: prefix', async () => {
                    const o = {}; for (const v of ['nbn:de:0000-', 'urn:nbn', 'URN:NBN:DE:0000-', 'urn:n b:x']) {
                        await openSet(c); await fill({...VALID, kinds: [ARTICLES], texts: {urnPrefix: v, urnResolver: RESOLVER}}); const r = await pressSave(`08-prefix-${v.replace(/\W+/g, '_')}`);
                        if (v === 'nbn:de:0000-') { await fill({texts: {urnPrefix: 'urn:x:'}}); r.corrected = await pressSave('08-prefix-corrected'); await leave(); } else { await screen(page); await leave(); await sleep(600); r.afterCancel = (await screen(page)).notices; await page.goto(A.url(`/index.php/${c.t}/management/settings/website`)); await idle(page); r.nextPage = (await screen(page)).notices; } o[v] = r;
                    } fact('prefix', o);
                });
                await step('refusals: resolver', async () => {
                    const o = {}; for (const v of ['http://localhost', 'https://nbn-resolving', 'not an address', 'ftp://example.org/', 'https://nbn-resolving.de']) { await openSet(c); await fill({...VALID, kinds: [ARTICLES], texts: {urnPrefix: PREFIX, urnResolver: v}}); o[v] = await pressSave(`09-resolver-${v.replace(/\W+/g, '_')}`); await leave(); } fact('resolver', o);
                });
                await step('refusals: typed patterns', async () => {
                    const boxes = Object.values(KINDS).map((k) => `urn${k}SuffixPattern`); await openSet(c); await fill({...VALID, kinds: Object.keys(KINDS), suffix: 'pattern'}); await fill({texts: Object.fromEntries(boxes.map((b) => [b, '']))}); const o = {empty: await pressSave('10-pattern-empty')};
                    await fill({texts: Object.fromEntries(boxes.map((b) => [b, '   ']))}); o.spaces = await pressSave('10b-pattern-spaces'); await fill({texts: Object.fromEntries(boxes.map((b) => [b, `${isOJS ? '%j' : '%p'}.${b.slice(3, 6)}`]))}); o.typed = await pressSave('10c-pattern-typed'); await leave();
                    takeErrs(); await openSet(c); o.openedAgain = {errors: takeErrs(), state: await winState()}; await snap('10d-pattern-reopened'); await leave(); fact('patterns', o); fact('ids, typed pattern', await ids(c, s, '10e-ids-typed-pattern'));
                });
                return; }
                await step('each kind alone', async () => {
                    const o = {}; const sets = [...Object.keys(KINDS).map((k) => [k]), ...(isOMP ? [['Chapters', 'Files'], ['Chapters', 'Publication Formats'], ['Chapters', 'Monographs']] : [])];
                    for (const kinds of sets) { await openSet(c); await fill({...VALID, kinds}); const r = await pressSave(`11-kinds-${kinds.join('_').replace(/ /g, '')}`); await leave(); r.idsPage = r.open ? 'not read' : (await ids(c, s, `11-ids-${kinds.join('_').replace(/ /g, '')}`)).listed; o[kinds.join(' + ')] = r; } fact('kinds', o);
                });
                await step('ways out', async () => {
                    const o = {}; const head = () => page.getByRole('dialog').filter({has: form()}).getByRole('button', {name: 'Close', exact: true}).first(); const prefix = () => form().locator('input[name="urnPrefix"]');
                    const ways = {'Close, caret in the box': async () => { await prefix().pressSequentially('zz'); await head().click(); }, 'Cancel, caret in the box': async () => { await prefix().pressSequentially('zz'); await form().getByRole('link', {name: 'Cancel', exact: true}).click(); }, 'Close, caret out': async () => { await prefix().pressSequentially('zz'); await prefix().blur(); await head().click(); }, 'Close, a box ticked': async () => { await form().locator('input[name="urnCheckNo"]').click(); await head().click(); }, 'Cancel, caret out': async () => { await prefix().pressSequentially('zz'); await prefix().blur(); await form().getByRole('link', {name: 'Cancel', exact: true}).click(); }, 'Escape, caret in the box': async () => { await prefix().pressSequentially('zz'); await prefix().press('Escape'); }, 'Escape, caret out': async () => { await prefix().pressSequentially('zz'); await prefix().blur(); await page.keyboard.press('Escape'); }};
                    for (const [k, go] of Object.entries(ways)) for (const no of [1, 0]) { await openSet(c); takeAsked(); refuse = no; await go(); await sleep(1200); const open = await form().isVisible().catch(() => false); o[`${k}, ${no ? 'question refused' : 'question accepted'}`] = {asked: takeAsked(), open, box: open ? await prefix().inputValue() : null}; refuse = 0; if (!no) await snap(`12-out-${k.replace(/\W+/g, '_')}`); if (open) { await page.goto(A.url(`/index.php/${c.t}/management/settings/website`)); await idle(page); takeAsked(); } }
                    await openSet(c); o.kept = (await winState()).texts.urnPrefix; await leave(); fact('ways out', o);
                });
                await step('reassign cancelled, namespace kept, switched off with the settings saved', async () => {
                    await setUrn(c, {...VALID, kinds: [ITEMS], namespace: isOJS ? 'urn:nbn:fi' : 'urn:nbn:at'}, '13-namespace'); await openSet(c); fact('window reopened', await winState()); await leave(); fact('reassign cancelled', await reassign(c, 'Cancel', '14-reassign-cancel'));
                    const u = setOf(c); await u.openPlugins(); await u.setEnabled(false); fact(`ids, off with only ${ITEMS} ticked`, await ids(c, s, '15-ids-off-other-kind')); await u.openPlugins(); fact('row, switched off', await readRow());
                });
            });

            // ============================================================== made
            if (part === 'made') await step('made', async () => {
                const {HostedJournalsPage} = shared('HostedJournalsPages.js'); const t = tag('u44k2made'); await signIn(page, 'admin');
                const h = new HostedJournalsPage(page, isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'}); await h.goto(); const w = await h.openCreate();
                await w.type(w.title('en'), `Made ${t}`); await w.type(w.initials('en'), 'MOS'); if (await w.abbreviation('en').count()) await w.type(w.abbreviation('en'), 'MOS'); if (await w.contactName.count()) { await w.type(w.contactName, 'Con Tact'); await w.type(w.contactEmail, `${t}@mail.test`); }
                if (await w.country.count()) await w.country.selectOption('CA'); await w.type(w.path, t); await w.setBox(w.languageBox('en'), true); await w.primaryChoice('en').check(); const r = await w.pressSave(); fact('created', {t, status: r.status()}); await sleep(1500); await idle(page);
                const c = {t}; const u = setOf(c); await u.openPlugins(); fact('row', {row: flat(await u.row().innerText()), ticked: await u.enabledBox().isChecked()}); await snap('01-plugins'); await u.setEnabled(true); await u.openSettings(); fact('window defaults', await winState()); await snap('02-window'); await leave();
            });

            // ============================================================== def
            if (part === 'def') {
                const all = Object.keys(KINDS); let c; let s; let g;
                await step('seed', async () => {
                    c = await ctxOf('', {plugins: plugin(all)}); s = await subOf(c, 's1', {decisions: DECIDED}); g = await subOf(c, 's2', {decisions: DECIDED, ...(isOJS ? {galleys: [{label: 'PDF', file: 'article.pdf', locale: 'en'}]} : {publicationFormats: [{name: 'PDF', file: 'article.pdf', approved: false, available: false}], chapters: [{title: 'Chapter One'}]})}); fact('seeded', {c, s, g}); await as(c.mg, c);
                });
                await step('before an issue', async () => { fact('ids, first', await ids(c, s, '01-ids-first')); await loc(page, 'Identifiers page: the URN box', urnBox()); if (isOJS) { fact('galley tab, no issue', await readTab(await openTab(c, g, 'galley', 'PDF'), '01b-galley-no-issue')); await assignIssue(c, s, FUTURE); fact('ids, in a future issue', await ids(c, s, '02-ids-future-issue')); await assignIssue(c, s, BACK, 'Change Issue'); fact('ids, in a published issue', await ids(c, s, '03-ids-back-issue')); } });
                await step('Assign and the ways of leaving', async () => {
                    const o = {}; const again = async () => { const r = await ids(c, s, null); return {value: r.value, buttons: r.buttons}; };
                    const press = async () => { if (!(await fieldButton('Assign').count())) await ids(c, s, null); takeAsked(); await fieldButton('Assign').click(); await sleep(300); return (await field()).value; };
                    await ids(c, s, null); o.assigned = await press(); const f0 = await field(); o.afterAssign = {value: f0.value, buttons: f0.buttons, disabled: f0.disabled, save: f0.save}; await snap('04-assigned-unsaved');
                    await ids.frame.selectPage('Title & Abstract'); o.menu = {asked: takeAsked(), windows: await page.locator('[role=dialog]:visible').count()}; await snap('05-left-by-menu'); await pressIds(ids.frame); const b = await field(); o.backByMenu = {value: b.value, buttons: b.buttons};
                    await press(); await page.reload(); await idle(page); o.reload = {asked: takeAsked(), then: await again()}; await press(); await ids.frame.close(); await sleep(500); o.close = {asked: takeAsked(), url: page.url().replace(/^https?:\/\/[^/]+/, ''), then: await again()}; await press(); await page.goto(A.url(`/index.php/${c.t}/management/settings/website`)); await idle(page); o.elsewhere = {asked: takeAsked(), then: await again()}; o.stored = stored(s); fact('leaving with Assign unsaved', o);
                });
                await step('Save, Clear', async () => {
                    const o = {}; await ids(c, s, null); await fieldButton('Assign').click(); o.save = await saveIds('06-saved'); o.reload = await ids(c, s, '06b-saved-reloaded'); o.saveAgain = await saveIds('07-saved-again'); o.stored = stored(s); await ids(c, s, null); takeAsked(); await fieldButton('Clear').click(); await sleep(400); o.clear = {asked: takeAsked(), windows: await page.locator('[role=dialog]:visible').count(), ...(({value, buttons, save}) => ({value, buttons, save}))(await field())}; await snap('08-cleared-unsaved');
                    o.clearLeft = (await ids(c, s, null)).value; await fieldButton('Clear').click(); o.clearSaved = await saveIds('09-cleared-saved'); o.clearReload = await ids(c, s, '09b-cleared-reloaded'); o.storedAfterClear = stored(s); await fieldButton('Assign').click(); o.assignedAgain = await saveIds('10-assigned-again'); fact('save and clear', o);
                });
                await step('other items under the default patterns', async () => {
                    const o = {}; if (isOJS) { await assignIssue(c, g, BACK); o.galley = await readTab(await openTab(c, g, 'galley', 'PDF'), '11-galley'); o.issue = await readTab(await openTab(c, null, 'issue', BACK), '11b-issue'); o.issueFuture = await readTab(await openTab(c, null, 'issue', FUTURE), '11c-issue-future'); } else for (const [k, i] of [['chapter', 'Chapter One'], ['format', 'PDF'], ['file', 'PDF']]) o[k] = await readTab(await openTab(c, g, k, i), `11-${k}`);
                    o.numbers = {submission: g.id, publication: g.pub, galleys: g.galleys, formats: g.formats, chapters: g.chapters}; fact('default previews', o);
                });
                await step('settings changed, stored URNs untouched; check number', async () => {
                    fact('check number on', await setUrn(c, {kinds: all, check: true, texts: {urnPrefix: PREFIX}}, '12-check-on')); const o = {}; o.stored = (await ids(c, s, '12b-ids-stored')).value; await fieldButton('Clear').click(); await fieldButton('Assign').click(); await sleep(300); o.assign = digits((await field()).value); await snap('13-assign-check-number'); o.saved = await saveIds('13b-saved');
                    if (isOJS) { o.galley = digits((await readTab(await openTab(c, g, 'galley', 'PDF'), '14-galley-check')).urn); o.issue = digits((await readTab(await openTab(c, null, 'issue', FUTURE), '14b-issue-check')).urn); const p = new IssuesPage(page, c.t); await p.open(); const w = await p.openPublishIssue(FUTURE); await idle(page); const x = flat(await w.dialog().innerText()); await snap('14c-publish-issue'); o.publishIssue = {text: x, ...digits((x.match(/urn:nbn:\S+/) || [null])[0])}; } else {
                        for (const [k, i] of [['chapter', 'Chapter One'], ['format', 'PDF'], ['file', 'PDF']]) o[k] = digits((await readTab(await openTab(c, g, k, i), `14-${k}-check`)).urn);
                        const f = await openWf(c, g); await f.selectPage('Publication Formats'); const P = new (own('PublicationFormatPages.js').PublicationFormatsPage)(page, c.t); await P.expectLoaded(); await P.rowLink(P.formatRow('PDF'), 'Awaiting Approval').click(); const d = page.getByRole('dialog').filter({hasText: /Approv/}).last(); await d.locator('input[name="assignURN"]').waitFor({timeout: 15_000}).catch(() => {}); await idle(page); const x = flat(await d.innerText()); await snap('14c-format-approval'); o.approval = {text: x, ...digits((x.match(/urn:nbn:\S+/) || [null])[0])};
                    } fact('check digits', o);
                });
                await step('published: the rows of the publish window, the galley number and the link', async () => { const t = await publish(c, g, '15-publish'); fact('publish window', t); fact('reader', await reader(c, g, '15b-reader')); });
            }

            // ============================================================== own
            if (part === 'own') {
                let c; let s; let r2;
                const PAT = isOJS ? '%j.%v.%i.%Y.%a.%p.%x' : '%p.%m.%x';
                const setPid = async (x, v) => { const f = await openWf(c, x); await f.selectPage('Metadata'); const b = new IdentifiersPage(page, f).metadataPublisherIdBox(); await b.fill(v); const w = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click(); const a = await w; await idle(page); return a.status(); };
                await step('seed', async () => {
                    const patt = {urnSuffix: 'pattern', urnPublicationSuffixPattern: PAT, ...(isOJS ? {urnIssueSuffixPattern: '', urnRepresentationSuffixPattern: '%j.%a.g%g.f%f.%x'} : {urnChapterSuffixPattern: '', urnRepresentationSuffixPattern: '', urnSubmissionFileSuffixPattern: ''})};
                    c = await ctxOf('', {enablePublisherId: isOJS ? ['publication', 'galley'] : ['publication'], plugins: plugin(isOJS ? [ARTICLES, ITEMS] : [ARTICLES], patt)}); s = await subOf(c, 's1', {decisions: DECIDED, ...(isOJS ? {galleys: [{label: 'PDF', file: 'article.pdf', locale: 'en'}]} : {})});
                    if (isOMP) r2 = await subOf(c, 's2', {decisions: DECIDED, publicationFormats: [{name: 'PDF', file: 'article.pdf'}]}); fact('seeded', {c, s, r2}); await as(c.mg, c);
                });
                await step('what is missing, piece by piece', async () => {
                    const o = {}; o.nothing = await ids(c, s, '01-nothing'); if (isOJS) { await assignIssue(c, s, BACK); o.issue = (({text, buttons}) => ({text, buttons}))(await ids(c, s, '02-issue')); const f = await openWf(c, s); await f.openIssuePage(); await f.entryBox('pages').fill('17-23'); const w = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click(); o.pagesSaved = (await w).status(); await idle(page); o.pages = (({text, buttons}) => ({text, buttons}))(await ids(c, s, '03-pages')); }
                    o.pidSaved = await setPid(s, 'pid77'); o.all = await ids(c, s, '04-all'); await fieldButton('Assign').click(); await sleep(300); o.assigned = (await field()).value; o.saved = await saveIds('05-saved'); fact('missing pieces', o);
                });
                await step('other patterns', async () => {
                    const o = {}; for (const p of isOJS ? ['%j.%x', '%a.%g.%f', '%j.%a.%a', '%j.%b', 'vol%viss%ipp%p', '%J.%a'] : ['%p.%x', '%p.%c.%f.%s', '%p.%m.%m', '%j.%m', 'press%ppub%r']) {
                        const r = await setUrn(c, {texts: {urnPublicationSuffixPattern: p}}, `06-set-${p.replace(/\W+/g, '_')}`); await ids(c, s, null); if (await fieldButton('Clear').count()) await fieldButton('Clear').click(); await sleep(200); const x = await field(); const offered = x.buttons; if (offered.includes('Assign')) await fieldButton('Assign').click(); await sleep(300); const y = await field(); await snap(`06-ids-${p.replace(/\W+/g, '_')}`); o[p] = {window: r.open, offered, text: x.text, value: y.value};
                    } fact('other patterns', o);
                });
                if (isOJS) await step('galley pattern', async () => { const t = await openTab(c, s, 'galley', 'PDF'); const o = {noPid: await readTab(t, '07-galley')}; await t.w.publisherIdBox().fill('gpid5'); await t.w.save(); o.withPid = await readTab(await openTab(c, s, 'galley', 'PDF'), '07b-galley-pid'); o.galley = s.galleys; fact('galley pattern', o); });
                if (isOMP) await step('the example up to the readers', async () => {
                    const o = {window: await setUrn(c, {texts: {urnPublicationSuffixPattern: 'press%ppub%r'}}, '08-example')}; await ids(c, r2, '08b-ids'); await fieldButton('Assign').click(); o.assigned = (await field()).value; o.saved = await saveIds('08c-saved'); o.reload = (await ids(c, r2, '08d-reloaded')).value; o.publish = await publish(c, r2, '08e-publish', ids.frame); o.reader = await reader(c, r2, '08f-book');
                    const x = await page.request.get(A.url(`/index.php/${c.t}/oai?verb=ListRecords&metadataPrefix=oai_dc`)); const body = await x.text(); o.oai = {status: x.status(), records: (body.match(/<record>/g) || []).length, urns: body.match(/urn:nbn:[^<]*/g)}; fact('example', o);
                });
            }

            // ============================================================== cus
            if (part === 'cus') {
                const all = Object.keys(KINDS); let c; let c2; let s1; let s2; let s3; let s4; let x1; // On a press the box is missing while "Check Number" is ticked and no URN is stored, so the press's typed URNs are made with it off.
                const cust = {urnSuffix: 'customId', urnCheckNo: isOJS}; const check = async (on, label) => { if (isOMP) await setUrn(c, {check: on}, label); };
                const type = async (v) => { await urnBox().fill(v); await sleep(200); };
                await step('seed', async () => {
                    c = await ctxOf('', {plugins: plugin(all, cust), more: [['ed', 'editor'], ['se', 'sectionEditor']]}); c2 = await ctxOf('x', {plugins: plugin([ARTICLES], cust)});
                    const items = isOJS ? {galleys: [{label: 'PDF', file: 'article.pdf', locale: 'en'}]} : {publicationFormats: [{name: 'PDF', file: 'article.pdf', approved: false, available: false}], chapters: [{title: 'Chapter One'}]};
                    s1 = await subOf(c, 's1', {decisions: DECIDED}); s2 = await subOf(c, 's2', {decisions: DECIDED, ...items}); s3 = await subOf(c, 's3', {decisions: DECIDED}); s4 = await subOf(c, 's4', {decisions: DECIDED, participants: [{username: `${c.t}se`, role: 'sectionEditor'}]}); x1 = await subOf(c2, 'x1', {decisions: DECIDED}); fact('seeded', {c, c2, s1, s2, s3, s4, x1}); await as(c.mg, c);
                });
                if (isOMP) await step('Check Number ticked and no URN stored: the box', async () => {
                    const o = {}; o.off = await ids(c, s1, '00-no-urn-check-off'); await check(true, '00b-check-on'); takeErrs(); o.on = await ids(c, s1, '00c-no-urn-check-on'); o.onErrors = takeErrs(); await loc(page, 'Identifiers page of a press, "Check Number" ticked, no URN: the page\'s form', page.locator('[data-cy="workflow-primary-items"] form').first()).catch(() => {});
                    o.save = await saveIds('00d-saved-without-box'); o.stored = stored(s1); takeErrs(); await page.reload(); await idle(page); o.reload = {errors: takeErrs(), ...(await ids(c, s1, null))};
                    await as(`${c.t}ed`, c); takeErrs(); o.editor = {...(await ids(c, s1, '00e-editor')), errors: takeErrs()}; await as(c.mg, c);
                    await check(false, '00f-check-off'); await ids(c, s1, null); await type(`${PREFIX}start`); o.typedOff = (await saveIds('00g-typed-check-off')).status; await check(true, '00h-check-on'); takeErrs(); o.withUrn = await ids(c, s1, '00i-urn-stored-check-on'); o.withUrnErrors = takeErrs(); fact('no URN, Check Number', o);
                });
                await step('the box and Add Check Number', async () => {
                    takeErrs(); const o = {empty: await ids(c, s1, '01-empty'), errors: takeErrs()}; await loc(page, 'Identifiers page: "Add Check Number"', fieldButton('Add Check Number')); await type(`${PREFIX}abc`); o.typed = (await field()).buttons; await fieldButton('Add Check Number').click(); await sleep(300); o.once = digits((await field()).value); await snap('02-check-number'); await fieldButton('Add Check Number').click(); await sleep(300); o.twice = (await field()).value; await type(''); o.emptied = (await field()).buttons; o.emptiedErrors = takeErrs();
                    await type('no prefix at all'); await fieldButton('Add Check Number').click(); await sleep(300); o.unlisted = (await field()).value; await type(`${PREFIX}left`); takeAsked(); await ids.frame.selectPage('Title & Abstract'); o.leftByMenu = {asked: takeAsked()}; await pressIds(ids.frame); o.leftByMenu.value = (await field()).value; await type(`${PREFIX}left`); await page.reload(); await idle(page); o.leftByReload = {asked: takeAsked(), value: (await ids(c, s1, null)).value}; fact('add check number', o);
                });
                await step('Save and its refusals', async () => {
                    const o = {}; await ids(c, s1, null); await type(`${PREFIX}abc`); await fieldButton('Add Check Number').click(); o.first = await saveIds('03-first-save'); await check(false, '03b-check-off'); if (isOMP) await ids(c, s1, null); o.again = await saveIds('04-saved-again'); o.reload = await ids(c, s1, '04b-reloaded'); o.afterReloadAgain = await saveIds('04c-saved-again-after-reload');
                    await type('e2e2'); o.noPrefix = await saveIds('05-no-prefix'); await type(`${PREFIX}Any Text ÄÖ/; `); o.any = await saveIds('06-any-text'); o.anyReload = (await ids(c, s1, null)).value; o.anyStored = stored(s1); await type(`${PREFIX}e2e2`); o.e2e2 = await saveIds('07-e2e2');
                    await ids(c, s2, null); await type(`${PREFIX}e2e2`); o.duplicate = await saveIds('08-duplicate'); o.duplicateStored = stored(s2); await type(`${PREFIX}E2E2`); o.capitals = await saveIds('09-capitals'); o.capitalsReload = (await ids(c, s2, '09b-capitals-reloaded')).value;
                    await ids(c, s1, null); await type(''); o.emptied = await saveIds('10-emptied'); o.emptiedReload = await ids(c, s1, '10b-emptied-reloaded'); o.emptiedStored = stored(s1); fact('save and refusals', o);
                });
                await step('the refusal for an editor and a section editor', async () => { const o = {}; for (const [u, v] of [['ed', 'role1'], ['se', 'role2']]) { await as(`${c.t}${u}`, c); const x = await ids(c, s4, `11-${u}`); if (x.save !== 'active') { o[u] = x; continue; } await type(PREFIX + v); o[u] = {first: await saveIds(`11-${u}-first`), again: await saveIds(`11-${u}-again`)}; } fact('roles', o); await as(c.mg, c); });
                await step('a URN another kind of item carries', async () => {
                    const o = {}; const items = isOJS ? [['galley', 'PDF', s2], ['issue', BACK, null]] : [['chapter', 'Chapter One', s2], ['format', 'PDF', s2], ['file', 'PDF', s2]];
                    for (const [k, item, s] of items) { o[k] = {tab: await giveUrn(c, s, k, item, `on${k}`, `12-${k}`)}; await ids(c, s1, null); await type(`${PREFIX}on${k}`); const r = await saveIds(`12-${k}-article`); o[k].article = {status: r.status, value: r.value, errors: r.errors, stored: stored(s1)}; } fact('another kind', o);
                    await check(true, '12z-check-on'); const t = {}; for (const [k, item, s] of items) { const w = await openTab(c, s, k, item); if (await w.w.clearLink().count()) { const q = await w.w.pressClear(w.w.clearLink(), 'Are you sure you wish to delete the existing URN?'); await q.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1000); await closeTab(w); } const w2 = await openTab(c, s, k, item); await w2.w.urnSuffixBox().fill('abc'); await w2.w.addCheckNumberButton().click(); await sleep(400); t[k] = {...digits(PREFIX + await w2.w.urnSuffixBox().inputValue())}; await snap(`13-${k}-add-check-number`); await closeTab(w2); } fact('Add Check Number on the tabs', t); takeAsked(); await check(false, '13z-check-off');
                });
                await step('another journal', async () => { await ids(c, s1, null); await type(`${PREFIX}both`); const a = await saveIds('14-both-here'); await as(c2.mg, c2); await ids(c2, x1, null); await type(`${PREFIX}both`); const b = await saveIds('14b-both-there'); fact('another journal', {here: a.status, there: b.status, errors: b.errors, stored: stored(x1)}); await as(c.mg, c); });
                await step('versions', async () => {
                    const o = {}; if (isOJS) await assignIssue(c, s3, BACK); await ids(c, s3, null); await type(`${PREFIX}v1urn`); o.v1 = (await saveIds('15-v1')).status; o.publishWindow = await publish(c, s3, '15b-publish', ids.frame); const f = await openWf(c, s3); await f.selectPage('Title & Abstract'); await f.createNewVersion(); await idle(page); await sleep(800); o.stored = stored(s3);
                    o.v2 = await ids(c, s3, '16-v2', {version: 2}); o.v2save = await saveIds('16b-v2-saved-unchanged'); await type(`${PREFIX}v2urn`); o.v2changed = await saveIds('16c-v2-changed'); const f2 = ids.frame; o.menu = await pagesOf(f2); o.groups = await f2.groupLabels(); await f2.chooseVersion(1); await idle(page); await sleep(800); o.chosen1 = {heading: await f2.heading().innerText()}; if (!/Identifiers/.test(o.chosen1.heading)) await pressIds(f2); Object.assign(o.chosen1, await field()); await snap('17-version-1-chosen'); await f2.chooseVersion(2); await idle(page); await sleep(800); if (!/Identifiers/.test(await f2.heading().innerText())) await pressIds(f2); o.chosen2 = await field(); await snap('17b-version-2-chosen'); o.storedAfter = stored(s3);
                    await f2.chooseVersion(1).catch(() => {}); if (isOMP) o.publishV2 = 'below'; const f3 = await openWf(c, s3); await f3.chooseVersion(2); o.v2publish = await publish(c, s3, '17c-publish-v2', f3).catch((e) => flat(e.message)); o.reader = await reader(c, s3, '17d-reader'); await as(c.mg, c); fact('versions', o);
                });
                await step('check number off, another kind alone', async () => {
                    await setUrn(c, {check: false}, '18-check-off'); fact('ids, check number off', await ids(c, s4, '18b-ids-check-off')); await setUrn(c, {kinds: [ITEMS]}, `19-only-items`); fact(`ids, only ${ITEMS}`, await ids(c, s3, '19b-ids-only-items')); await page.goto(wfUrl(c, s3, 'publication_identifiers')); await idle(page); await sleep(800); fact(`ids by address, only ${ITEMS}`, {url: page.url().replace(/^.*\?/, ''), ...(await field())}); await snap('19c-by-address');
                    if (isOJS) { const o = {galley: (await readTab(await openTab(c, s2, 'galley', 'PDF'), '19d-galley-only-items')).urnArea, issue: (await readTab(await openTab(c, null, 'issue', BACK), '19e-issue-only-galleys')).tabs}; fact('tabs, only Galleys', o); } else { const o = {}; for (const [k, i] of [['chapter', 'Chapter One'], ['format', 'PDF'], ['file', 'PDF']]) { const r = await readTab(await openTab(c, s2, k, i), `19-${k}-only-formats`); o[k] = {tabs: r.tabs, urnArea: r.urnArea}; } fact('tabs, only Publication Formats', o); }
                });
            }

            // ============================================================== same
            if (part === 'same') {
                const cust = {urnSuffix: 'customId', urnCheckNo: false}; const type = async (v) => { await urnBox().fill(v); await sleep(200); };
                await step('a duplicate whose number is the version\'s', async () => {
                    const c = await ctxOf('', {plugins: plugin([ARTICLES], cust)}); const subs = []; let pair = null; for (let i = 0; i < 40 && !pair; i++) { subs.push(await subOf(c, `n${i}`)); for (const b of subs) { const a = subs.find((x) => x.id === b.pub && x !== b); if (a) pair = {a, b}; } }
                    fact('pair', {seeded: subs.length, pair}); if (!pair) return; await as(c.mg, c); const o = {}; await ids(c, pair.a, null); await type(`${PREFIX}twin`); o.a = (await saveIds('01-a')).status; await ids(c, pair.b, null); await type(`${PREFIX}twin`); const r = await saveIds('02-b'); o.b = {status: r.status, errors: r.errors, stored: stored(pair.b)}; const z = subs.find((x) => x !== pair.a && x !== pair.b); await ids(c, z, null); await type(`${PREFIX}twin`); const q = await saveIds('03-control'); o.control = {status: q.status, errors: q.errors}; fact('coinciding numbers', o);
                });
                await step('a site with no new version yet', async () => {
                    const srv = await ownServer(app); try {
                        A = srv.app; const seqs = sql(A, "select pg_get_serial_sequence('submissions','submission_id') || '|' || pg_get_serial_sequence('publications','publication_id')").split('|'); sql(A, `select setval('${seqs[0]}', greatest((select max(submission_id) from submissions), (select max(publication_id) from publications)))`); sql(A, `select setval('${seqs[1]}', greatest((select max(submission_id) from submissions), (select max(publication_id) from publications)))`);
                        const {PkpApi} = require('../../../../../../../shared/playwright/support/api.js'); const rc = await request.newContext({baseURL: A.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90_000}); const api = new PkpApi(rc);
                        const c = await ctxOf('o', {plugins: plugin([ARTICLES], cust)}, api); const s = await subOf(c, 's1', {decisions: DECIDED}, api); const s2 = await subOf(c, 's2', {decisions: DECIDED}, api); const o = {s, s2}; await signIn(page, c.mg, {origin: A.baseURL, contextPath: c.t});
                        if (isOJS) await assignIssue(c, s, BACK); await ids(c, s, '04-own'); await type(`${PREFIX}first`); o.first = (await saveIds('04b-first')).status; const g = await saveIds('04c-again'); o.again = {status: g.status, errors: g.errors}; await ids(c, s, null); const h = await saveIds('04d-again-reloaded'); o.reloaded = {status: h.status, errors: h.errors};
                        await publish(c, s, '05-publish', ids.frame); const f = await openWf(c, s); await f.selectPage('Title & Abstract'); await f.createNewVersion(); await idle(page); await sleep(800); await ids(c, s, '06-v2', {version: 2}); const v = await saveIds('06b-v2-again'); o.v2 = {status: v.status, errors: v.errors, stored: stored(s)};
                        const s3 = await subOf(c, 's3', {}, api); o.s3 = s3; await ids(c, s3, null); await type(`${PREFIX}third`); o.s3first = (await saveIds('07-later-first')).status; const k = await saveIds('07b-later-again'); o.s3again = {status: k.status, errors: k.errors}; await ids(c, s2, null); await type(`${PREFIX}second`); await saveIds('08-earlier-first'); const m = await saveIds('08b-earlier-again'); o.s2again = {status: m.status, errors: m.errors}; fact('own server', o); await rc.dispose();
                    } finally { A = app; srv.close(); }
                });
            }

            // ============================================================== pub
            if (part === 'pub') {
                const all = Object.keys(KINDS); let c; let p; let u; let d; let k; let q;
                const items = isOJS ? [['galley', 'PDF'], ['issue', BACK]] : [['chapter', 'Chapter One'], ['format', 'PDF'], ['file', 'PDF']];
                const tabs = async (label) => { const o = {}; for (const [kind, item] of items) { const t = await openTab(c, p, kind, item); const r = await readTab(t, `${label}-${kind}`); o[kind] = {tabs: r.tabs, urnArea: r.urnArea, buttons: r.buttons}; await closeTab(t); } return o; };
                const fileUrn = (x) => (isOMP ? sql(A, `select setting_value from submission_file_settings where setting_name = 'pub-id::other::urn' and submission_file_id = ${x.formats[0].submissionFileId}`) : null);
                const readers = async (label) => { const o = {item: await reader(c, p, `${label}-item`)}; if (isOJS) o.issue = await reader(c, p, `${label}-issue`, {issue: c.issues[0].id}); await as(c.mg, c); return o; };
                await step('seed and assign', async () => {
                    // A press's approved format cannot be seeded beside the plugin: the plugin is set up on screen after it.
                    c = await ctxOf('', isOJS ? {enablePublisherId: ['galley'], plugins: plugin(all)} : {}); p = await subOf(c, 'p', {...PUB, ...(isOJS ? {galleys: [{label: 'PDF', file: 'article.pdf', locale: 'en'}]} : {publicationFormats: [{name: 'PDF', file: 'article.pdf'}], chapters: [{title: 'Chapter One'}]})}); u = await subOf(c, 'u', {decisions: DECIDED});
                    d = await ctxOf('d', {plugins: plugin([ARTICLES], {urnSuffix: 'customId'})}); k = await subOf(d, 'k', {decisions: DECIDED}); await as(d.mg, d); await ids(d, k, null); await urnBox().fill(`${PREFIX}elsewhere`); await saveIds('00-elsewhere'); await as(c.mg, c); if (isOMP) await setUrn(c, {...VALID, kinds: all}, '00-set-up');
                    const o = {p, u}; const x = await ids(c, p, '01-ids-published'); await fieldButton('Assign').click(); o.item = {first: x, save: await saveIds('01b-assigned')}; if (isOJS) await assignIssue(c, u, FUTURE); await ids(c, u, null); await fieldButton('Assign').click(); o.unpublished = (await saveIds('01c-unpublished')).value; for (const [kind, item] of items) o[kind] = await giveUrn(c, p, kind, item, null, `02-${kind}`); fact('assigned', o);
                });
                await step('plugin on', async () => { fact('on', {readers: await readers('03-on')}); });
                await step('plugin off', async () => { const s = setOf(c); await s.openPlugins(); await screen(page); await s.setEnabled(false); const n = (await snap('04-off')).notices; const o = {notices: n, ids: await ids(c, p, '04-off-ids'), idsUnpublished: await ids(c, u, '04-off-ids-u')}; await page.goto(wfUrl(c, p, 'publication_identifiers')); await idle(page); await sleep(800); o.byAddress = (({heading, found, save, main}) => ({heading, found, save, main}))(await field()); o.tabs = await tabs('04-off'); o.readers = await readers('04-off'); o.stored = stored(p); o.fileStored = fileUrn(p); fact('off', o); });
                if (isOMP) await step('plugin off: Clear on the format\'s tab', async () => { const t = await openTab(c, p, 'format', 'PDF'); const o = {before: (await readTab(t)).urnArea}; const w = await t.w.pressClear(t.w.clearLink(), 'Are you sure you wish to delete the existing URN?'); await w.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await idle(page); await snap('05-off-cleared'); await closeTab(t); o.after = await readTab(await openTab(c, p, 'format', 'PDF'), '05b-off-after-clear'); o.book = (await readers('05c-off-cleared')).item; const t2 = await openTab(c, p, 'format', 'PDF'); if (await t2.w.assignBox().count()) { await t2.w.assignBox().check(); await t2.w.save(); o.assignedWhileOff = await readTab(await openTab(c, p, 'format', 'PDF'), '05d-off-assigned'); } const t3 = await openTab(c, p, 'file', 'PDF'); if (await t3.w.assignBox().count()) { await t3.w.assignBox().check(); await t3.w.save(); o.fileAssignedWhileOff = (await readTab(await openTab(c, p, 'file', 'PDF'), '05e-off-file-assigned')).urnArea; } o.fileStored = fileUrn(p); fact('off, format cleared', o); });
                await step('plugin on again', async () => { const s = setOf(c); await s.openPlugins(); await s.setEnabled(true); fact('on again', {ids: await ids(c, p, '06-on-again'), idsUnpublished: (await ids(c, u, null)).value, readers: await readers('06-on-again'), tabs: await tabs('06-on-again')}); });
                await step('Reassign URNs', async () => {
                    const o = {}; const P2 = 'urn:nbn:de:1111-'; o.prefix = (await setUrn(c, {texts: {urnPrefix: P2}}, '07-new-prefix')).open; o.untouched = (await ids(c, p, '07b-ids-untouched')).value; o.reassign = await reassign(c, 'OK', '08-reassign'); o.ids = await ids(c, p, '09-ids-after'); o.unpublished = (await ids(c, u, '09b-unpublished-after')).value; o.stored = {p: stored(p), u: stored(u), elsewhere: stored(k), file: fileUrn(p)}; o.tabs = await tabs('09-after'); o.readers = await readers('09-after');
                    await ids(c, p, null); await fieldButton('Assign').click(); o.again = await saveIds('10-assigned-again'); const t = await openTab(c, p, ...items[0]); await t.w.assignBox().check(); await t.w.save(); o.tabAgain = (await readTab(await openTab(c, p, ...items[0]), '10b-tab-again')).urnArea; o.readersAgain = await readers('10-again'); fact('reassign', o);
                });
                await step('typed suffixes after Reassign URNs', async () => {
                    const o = {}; await as(c.mg, c); await setUrn(c, {suffix: 'customId', texts: {urnPrefix: PREFIX}}, '11-individual'); await reassign(c, 'OK', '11b-reassign'); await ids(c, u, null); await urnBox().fill(`${PREFIX}typed`); await saveIds('12-typed'); for (const [kind, item] of items) o[kind] = {given: await giveUrn(c, p, kind, item, `t${kind}`, `12-${kind}`)}; o.reassign = await reassign(c, 'OK', '13-reassign'); o.fileStored = fileUrn(p); o.article = await ids(c, u, '14-article-after'); for (const [kind, item] of items) { const t = await openTab(c, p, kind, item); const r = await readTab(t, `14-${kind}-after`); o[kind].after = {suffix: r.suffix, assignBox: r.assignBox, area: r.urnArea}; if (await t.w.assignBox().count()) { await t.w.assignBox().check(); await t.w.save(); } else await closeTab(t); o[kind].again = (await readTab(await openTab(c, p, kind, item), `15-${kind}-again`)).urnArea; } fact('typed after reassign', o);
                });
            }

            // ============================================================== ops
            if (part === 'ops') await step('control', async () => {
                const c = await ctxOf('', {acronym: 'PPS', sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]}); const s = await subOf(c, 's1'); await as(c.mg, c); await page.goto(A.url(`/index.php/${c.t}/management/settings/website`)); await page.locator('#plugins-button').click(); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(page);
                fact('plugins', {publicIdentifier: (await page.locator('#pluginGridContainer tr').allInnerTexts()).map((x) => flat(x, 80)).filter((x) => /Public Identifier|URN/.test(x)), urnRows: await page.locator('tr[id$="-row-urnpubidplugin"]').count()}); await snap('01-plugins'); fact('ids', await ids(c, s, '02-menu')); await page.goto(wfUrl(c, s, 'publication_identifiers')); await idle(page); await sleep(800); fact('by address', await field()); await snap('03-by-address');
            });
        } finally {
            record(`s-${part}-facts`, facts);
            await close();
        }
    }
});
