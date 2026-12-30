// U34 on stable-3_5_0, claim check K2: the letter and the composer.
// Spec: lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md: Fields; Rules 3, 4, 5, 7, 8; "The reviewers'
// emails"; Settings "The email templates", "Forms" languages; register A7 to A10, OPS2. Facts only, no assertions:
// facts-<run>-<app>.json, one entry per section; every screen is recorded with the kit's screen().
//
// One scratch context C per run and app: mgr (Manager), ed (Editor; OJS OMP), ns (a manager-level role without "Permit
// changes to Settings"), se (Section Editor, assigned), sr (Section Editor limited to recommendations), rv1 to rv4
// (reviewers), au, au2, au3, au4 (Authors; au2 and au4 are disabled on screen).
//   letter  "Decline Submission" (Submission; a preprint server's Production): the letter, its snippet, "Insert Content"
//           (every row, its "Search": typed without Enter, no match, a placeholder's name, a bracket), text typed and lost
//   find    "Find Template" as se, ns and the manager level: phrases without Enter, "{n} more", a slow phrase, the ways back
//   send    a template loaded from the search, sent: the mail and the Activity Log
//   skip    one page: "Skip this email" and back with CC, BCC and a file left on the page; recorded: who got what
//   mid     two co-authors, one disabled before the page opens and one after; an only Author disabled after
//   tmpl    a decision's template edited on Manage Emails and an alternative added; the page; both sent
//   lang    context F, French ticked under "Forms" on screen: the line, the dialog, both answers, the French letter, back
//   ops2    "Insert Content" in Settings › Workflow › Emails "Signature" and in "Edit Template", English and French
//   newj    "Create Journal" with two languages, and publicknowledge read only: the "Forms" column
//   files   {OJS OMP} "Send for Review": the ticks at both ends, a submission file attached and deleted before recording
//   rr      {OJS OMP} "Request Revisions": the choice window, the refusals of every box, the emptied reviewers' "To", recorded
//   acc     {OJS OMP} "Accept Submission": the reviewers' letter edited, one chip removed and put back, a CC, recorded
//   dec     {OJS OMP} Review "Decline Submission": the reviewers' letter untouched, one reviewer left out
//   res     {OJS OMP} "Resubmit for Review": an emptied subject skipped, an emptied "To" skipped, recorded
//   can     {OJS OMP} "Cancel Review Round" with one unanswered request
//   ne      {OJS OMP} "Recommend Revisions" and its choice window, "Notify Editors"
//   v9      {OJS OMP} an open and an anonymous review with a file each, both files attached to the authors' letter
//   v9l     {OJS OMP} after v9: the author opens that letter from "Notifications"
//   dis     {OJS OMP} context D: a reviewer and a deciding editor disabled before the page opens, a reviewer after
//   intl    {OMP} "Request Revisions" on Internal Review: no choice window
//   pay     {OJS} context P with a publication fee: the "Request Payment" page
// Run per app, twice (PROBE_RUN s1, s2); PART=a,b narrows (a later part reads the seed's file k2-state):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U34-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U34-stable-3_5_0/K2/k2.js
// The signature (Settings, "Signature") is another script, main's, run the same way with RUN=s1 PHASES=l10 in front:
//   shared/playwright/checks/U34/I28/i28.js
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile} = require('../../../probe');

const LINE = path.resolve(__dirname, '../../../../..');
const REPO = path.resolve(LINE, '../..');
const PDF = path.join(REPO, 'apps/ojs/playwright/fixtures/files/article.pdf');
const PARTS = process.env.PART ? process.env.PART.split(',') : null;
const T = 30000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const text = (html) => flat(String(html || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/p>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'"), 1600);

// The current page of the wizard as data; every composer read is of the page on screen.
const wiz = (page) => page.evaluate(() => {
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('main') || document.body;
    const step = [...main.querySelectorAll('.pkpStep')].find(vis) || main;
    const box = (n) => { const i = step.querySelector(`input[name="${n}"]`); return i ? {value: i.value, label: t(step.querySelector(`label[for="${i.id}"]`)), invalid: i.getAttribute('aria-invalid')} : null; };
    const eds = ((window.tinymce && window.tinymce.get()) || []).filter((e) => { try { return vis(e.getContainer()); } catch (x) { return false; } });
    const ed = eds[0];
    const to = step.querySelector('.composer__recipients');
    return {
        h1: t(main.querySelector('h1')), sentence: t(main.querySelector('.app__pageDescription')),
        rail: [...main.querySelectorAll('.pkpSteps__buttons > li')].map((li) => { const l = li.querySelector('.pkpSteps__step__label'); return `${t(li)}${/--current/.test(l?.className) ? ' (current)' : ''}${/--completed/.test(l?.className) ? ' (check)' : ''}${l?.tagName === 'BUTTON' ? '' : ' (plain)'}`; }),
        page: t(step.querySelector('.decision__stepHeader')),
        templatesHeading: t(step.querySelector('.composer__templates__heading')),
        templates: [...step.querySelectorAll('button.composer__template')].filter(vis).map((b) => ({name: t(b.querySelector('.composer__template__name')), snippet: t(b.querySelector('.composer__template__body'))})),
        more: t(step.querySelector('.composer__templates__moreSearchResults')), find: step.querySelector('.composer__templates__search input')?.value ?? null,
        findLabel: step.querySelector('.composer__templates__search input')?.placeholder ?? null,
        switchTo: t(step.querySelector('.composer__locales')), switchLinks: [...step.querySelectorAll('.composer__locales button')].map(t),
        to: to ? {text: t(to), chips: [...to.querySelectorAll('.pkpAutosuggest__selection')].map(t), remove: [...to.querySelectorAll('.pkpAutosuggest__selection button')].filter(vis).map((b) => b.getAttribute('aria-label') || t(b)), disabled: /--disabled/.test(to.className + ' ' + (to.firstElementChild?.className || '')), input: vis(to.querySelector('input.pkpAutosuggest__input'))} : null,
        addCc: [...step.querySelectorAll('button')].filter(vis).map(t).includes('Add CC/BCC'), cc: box('cc'), bcc: box('bcc'), subject: box('subject'),
        letter: ed ? {text: ed.getBody().innerText.slice(0, 1800), html: ed.getContent().slice(0, 2500), tokens: [...ed.getBody().querySelectorAll('.pkpTag, .mceNonEditable')].map((x) => x.innerText)} : null,
        toolbar: [...step.querySelectorAll('.tox-tbtn')].filter(vis).map((b) => b.getAttribute('aria-label') || b.title || t(b)),
        attachments: [...step.querySelectorAll('.composer__attachment')].filter(vis).map((e) => ({text: t(e), button: t(e.querySelector('button'))})),
        errors: [...step.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => ({id: e.id, text: t(e), under: t(e.previousElementSibling)?.slice(0, 80)})),
        banners: [...main.querySelectorAll('.decision__error')].filter(vis).map(t),
        lists: [...step.querySelectorAll('.listPanel')].filter(vis).map((p) => ({title: t(p.querySelector('.listPanel__header, h2, h3')), rows: [...p.querySelectorAll('.listPanel__item')].map((r) => `${r.querySelector('input[type=checkbox]')?.checked ? '[x]' : '[ ]'} ${t(r)}`), empty: /No items found/.test(p.innerText)})),
        form: [...step.querySelectorAll('.pkpFormField, fieldset')].filter(vis).map((f) => ({text: t(f)?.slice(0, 300), radios: [...f.querySelectorAll('input[type=radio]')].map((r) => `${r.checked ? '(o)' : '( )'} ${t(r.closest('label') || r.parentElement)}`)})).slice(0, 4),
        notice: [...step.querySelectorAll('.pkpNotification')].filter(vis).map(t),
        footer: [...main.querySelectorAll('.decision__footer button')].filter(vis).map((b) => ({text: t(b), x: Math.round(b.getBoundingClientRect().x), disabled: b.disabled})).sort((a, b) => a.x - b.x).map((b) => `${b.text}${b.disabled ? ' (grey)' : ''}`),
    };
});
const windows = (page) => page.locator('[role="dialog"]:visible').evaluateAll((els) => els.map((d) => ({
    title: (d.querySelector('h1, h2') || {}).innerText?.trim() || null, text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 900),
    buttons: [...d.querySelectorAll('button, a')].filter((b) => b.getClientRects().length).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 30),
    primary: [...d.querySelectorAll('button')].filter((b) => /isPrimary|bg-primary/.test(b.className)).map((b) => b.innerText.trim()),
    radios: [...d.querySelectorAll('input[type=radio]')].map((r) => `${r.checked ? '(o)' : '( )'} ${(r.closest('label') || r.parentElement).innerText.replace(/\s+/g, ' ').trim()}`),
})));

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const pages = (f, dir = 'shared/playwright') => require(path.join(LINE, dir, 'pages', f));
    const {ComposerPage} = pages('DecisionWizardPages.js', 'apps/ojs/playwright');
    const {UsersListPage, DisableUserWindow} = pages('UsersManagementPages.js');
    const {WorkflowEmailsSettingsPage, ManageEmailsPage} = pages('EmailsPages.js');
    const on = (p) => !PARTS || PARTS.includes(p);
    const sf = outFile("k2-state.json");
    const st = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(st, null, 2));
    const mail = (u) => `${u}@mail.test`;
    const STAGE = isOPS ? 'workflow_5' : 'workflow_1';
    const DISC = isOPS ? 'Discussion (Production)' : 'Request Copyedit', DISCQ = isOPS ? 'Discussion' : 'Request Copyedit';

    // ------------------------------------------------------------------------------------------------ sessions, facts
    const open = [];
    const actor = async (user, ctx) => {
        const b = await launch(app);
        const a = {page: b.page, close: b.close, user, ctx, asked: [], answers: []};
        open.push(a);
        a.page.on('dialog', async (d) => { a.asked.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
        a.page.on('response', (r) => { if (/\/api\/v1\/(emailTemplates|submissions\/\d+\/decisions)/.test(r.url())) a.answers.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*\/api\/v1\//, '')}`); });
        await signIn(a.page, user, {contextPath: ctx}); await idle(a.page);
        return a;
    };
    const snap = async (a, name, extra) => {
        const s = await screen(a.page).catch((e) => ({url: a.page.url(), error: flat(e.message)}));
        record(name, {...s, ...(extra || {})}); await shot(a.page, name, {viewport: false}).catch(() => {});
        return s;
    };
    const sect = async (name, fn) => {
        const o = {};
        try { await fn(o); } catch (e) {
            o.FAILED = flat(e.stack || e.message, 900);
            for (const [i, a] of open.entries()) await snap(a, `${name}-FAILED-${i}`);
        }
        while (open.length) await open.pop().close().catch(() => {});
        record('facts', {[name]: o}, {merge: true});
        console.log(`[${app.name}] ${name}: ${JSON.stringify(o).slice(0, 1500)}`);
    };
    const u = (k) => `${st.C.t}${k}`;

    // ------------------------------------------------------------------------------------------------ the screens
    const round = (s, n = 0) => { const r = s.rounds[n]; return `workflow_${r.stageId}_${r.id}`; };
    const openWf = async (a, s, key = STAGE, dash = 'editorial') => {
        await a.page.goto(app.url(`/index.php/${a.ctx}/dashboard/${dash}?workflowSubmissionId=${s.id}&workflowMenuKey=${key}`));
        await a.page.getByRole('dialog').first().waitFor({timeout: T});
        await idle(a.page); await sleep(500); await idle(a.page);
    };
    const loaded = async (page) => {
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(page);
        await page.waitForFunction(() => { const s = [...document.querySelectorAll('.pkpStep')].find((e) => e.getClientRects().length); const i = s && s.querySelector('input[name="subject"]'); return !i || i.value; }, null, {timeout: 10000}).catch(() => {});
        await sleep(500);
    };
    // Presses a decision; a choice window is read and "Next" pressed with option `choice`.
    const decide = async (a, name, {choice = 0, label} = {}) => {
        const o = {};
        const b = a.page.getByRole('dialog').first().getByRole('button', {name, exact: true}).first();
        await b.click();
        await Promise.race([a.page.waitForURL(/decision\/record/, {timeout: T}), a.page.locator('[role="dialog"] input[type="radio"]').first().waitFor({timeout: T})]).catch(() => {});
        if (!/decision\/record/.test(a.page.url())) {
            await sleep(600); o.window = (await windows(a.page)).pop(); if (label) await snap(a, `${label}-choice-window`);
            const d = a.page.getByRole('dialog').last();
            if (choice) await d.locator('input[type="radio"]').nth(choice).check({force: true});
            await d.getByRole('button', {name: 'Next', exact: true}).click();
            await a.page.waitForURL(/decision\/record/, {timeout: T});
        }
        await a.page.locator('main h1').waitFor({timeout: T}); await loaded(a.page);
        if (label) await snap(a, `${label}-page1`, {wiz: await wiz(a.page)});
        return o;
    };
    const press = async (a, name) => { await a.page.locator('.decision__footer').getByRole('button', {name, exact: true}).click(); await loaded(a.page); };
    const rec = async (a, label) => {
        const answered = a.page.waitForResponse((r) => /\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await a.page.locator('.decision__footer').getByRole('button', {name: 'Record Decision', exact: true}).click();
        const r = await answered;
        await a.page.locator('[role="dialog"]:visible, .decision__error:visible').first().waitFor({timeout: T}).catch(() => {});
        await idle(a.page); await sleep(500);
        const w = await wiz(a.page); const d = (await windows(a.page)).pop();
        const s = await snap(a, `${label}-recorded`, {wiz: w});
        return {status: r && r.status(), window: d ? flat(d.text, 400) : null, banners: w.banners, notices: s.notices};
    };
    const letterId = (page) => page.evaluate(() => { const e = window.tinymce.get().find((x) => { try { return x.getContainer().getClientRects().length > 0; } catch (y) { return false; } }); return e.id; });
    // Types in the letter with the keyboard: the caret at the end ("end") or the whole text replaced ("all").
    const type = async (a, words, where = 'end') => {
        const id = await letterId(a.page);
        await a.page.frameLocator(`#${id}_ifr`).locator('body').click();
        await a.page.keyboard.press(where === 'all' ? 'Control+A' : 'Control+End');
        if (where === 'all') await a.page.keyboard.press('Delete');
        if (words) await a.page.keyboard.type(words, {delay: 10});
        await sleep(300);
    };
    const composer = (a) => new ComposerPage(a.page);
    const activity = async (a, s, label, key = STAGE) => {
        await openWf(a, s, key);
        await a.page.getByRole('dialog').first().getByRole('button', {name: 'Activity Log', exact: true}).click();
        const d = a.page.getByRole('dialog').last();
        await d.locator('table tbody tr').first().waitFor({timeout: T}); await idle(a.page); await sleep(400);
        const rows = (await d.locator('table tbody tr.gridRow').allInnerTexts()).map((x) => flat(x.replace('Settings', ''), 240)).filter(Boolean);
        await snap(a, `${label}-activity`, {rows});
        return rows;
    };
    // Every message to an address that holds the phrase (letters name the submission by its title).
    const box = async (address, contains, {wait = true} = {}) => {
        if (wait) await app.mail.find({to: address, contains, timeoutMs: 20000}).catch(() => {});
        const out = [];
        for (const m of (await app.mail._search({to: address, contains})).messages || []) {
            const f = await app.mail.fullMessage(m.ID);
            out.push({subject: f.Subject, from: `${f.From.Name} <${f.From.Address}>`, to: (f.To || []).map((x) => x.Address), cc: (f.Cc || []).map((x) => x.Address), bcc: (f.Bcc || []).map((x) => x.Address), files: (f.Attachments || []).map((x) => x.FileName), text: text(f.HTML || f.Text), raw: /\{\$/.test(f.HTML || '')});
        }
        return out;
    };
    const account = async (a, key, who, action) => {
        const users = new UsersListPage(a.page, a.ctx);
        await users.goto(); const row = users.row(mail(who));
        await users.chooseAction(row, `${action} User`);
        const win = new DisableUserWindow(a.page, `${action} ${key}`);
        await win.expectForm(); if (action === 'Disable') await win.reason.fill('Left the project');
        await win.ok(); await idle(a.page); await sleep(500);
        return users.disabledIcon(row).count();
    };
    // "Insert Content": every row, and what "Search" leaves.
    const insertRows = (d) => d.locator('li.insertContent__item').evaluateAll((els) => els.map((e) => ({value: e.querySelector('.insertContent__item__value').innerText.trim().slice(0, 160), description: e.querySelector('.insertContent__item__description').innerText.trim(), button: e.querySelector('button').innerText.trim()})));
    const insert = async (a, label, button, {phrases = [], pick} = {}) => {
        const o = {};
        await button.click();
        const d = a.page.getByRole('dialog', {name: 'Insert Content', exact: true}); await d.locator('li.insertContent__item').first().waitFor({timeout: T}); await sleep(500);
        const rows = await insertRows(d); o.count = rows.length; o.rows = rows.map((r) => `${r.value} | ${r.description}`); o.buttons = [...new Set(rows.map((r) => r.button))];
        o.raw = rows.filter((r) => /##/.test(r.description)); o.markup = rows.filter((r) => /<\/?[a-z]/.test(r.value)).map((r) => r.description); o.empty = rows.filter((r) => !r.value).map((r) => r.description);
        await snap(a, `${label}-insert`);
        const s = d.locator('input[type="search"]'); o.searchLabel = await s.getAttribute('placeholder'); o.search = {};
        for (const p of phrases) {
            await s.click(); await a.page.keyboard.press('Control+A'); await a.page.keyboard.press('Delete');
            await s.pressSequentially(p, {delay: 40}); const at = Date.now(); const n0 = (await insertRows(d)).length;
            await sleep(1200);
            const left = await insertRows(d); o.search[p] = {atOnce: n0, after: left.length, rows: left.map((r) => `${r.value.slice(0, 60)} | ${r.description}`).slice(0, 12), words: left.length ? undefined : flat(await d.innerText(), 300), ms: Date.now() - at, open: await d.count()};
            await snap(a, `${label}-insert-search-${p.replace(/\W+/g, '_')}`);
        }
        if (phrases.length) { const c = d.getByRole('button', {name: 'Clear search phrase', exact: true}); o.clear = await c.count(); if (o.clear) await c.click(); await sleep(700); o.afterClear = (await insertRows(d)).length; }
        if (pick) { await d.locator('li.insertContent__item').filter({hasText: pick}).first().getByRole('button', {name: 'Insert', exact: true}).click(); await d.waitFor({state: 'hidden', timeout: T}); await sleep(500); o.picked = pick; } else { await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await d.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(600); }
        return o;
    };
    // "Find Template", typed as a person types, never Enter.
    const find = async (a, phrase, label, {delay = 60, unfold = true} = {}) => {
        const o = {phrase}; const C = composer(a); const b = C.findTemplateBox();
        await a.page.evaluate(() => { window.__seen = []; const f = () => { const e = document.querySelector('.composer__templates__searching'); if (e && !window.__seen.includes(e.innerText.trim())) window.__seen.push(e.innerText.trim()); }; window.__mo?.disconnect(); window.__mo = new MutationObserver(f); window.__mo.observe(document.body, {subtree: true, childList: true, characterData: true}); });
        const n0 = a.answers.length;
        await b.click(); await a.page.keyboard.press('Control+A'); await a.page.keyboard.press('Delete');
        await b.pressSequentially(phrase, {delay}); const t0 = Date.now();
        await a.page.waitForResponse((r) => /emailTemplates\?/.test(r.url()), {timeout: 5000}).catch(() => {}); o.msAfterTyping = Date.now() - t0;
        await idle(a.page); await sleep(700);
        o.answers = a.answers.slice(n0); o.searching = await a.page.evaluate(() => window.__seen); o.windows = (await windows(a.page)).map((d) => ({text: flat(d.text, 200), buttons: d.buttons}));
        const w = await wiz(a.page); o.names = w.templates.map((x) => x.name); o.more = w.more; o.box = w.find;
        if (label) await snap(a, `${label}-find-${phrase.replace(/\W+/g, '_')}`, {wiz: w});
        if (o.more && unfold) { await a.page.locator('.pkpStep:not([hidden]) .composer__templates__moreSearchResults').click(); await sleep(400); const w2 = await wiz(a.page); o.unfolded = w2.templates.map((x) => x.name); o.moreAfter = w2.more; }
        return o;
    };
    const attach = async (a) => { const C = composer(a); await C.openAttachWindow(); await C.uploadAndAttach(PDF, 'article.pdf'); await sleep(500); };

    // ------------------------------------------------------------------------------------------------ seeds
    const context = async (key, people, extra = {}) => {
        const t = tag(`u34vk2${key}`);
        const c = await app.api.createContext({tag: t, context: {name: `Letters ${t}`, acronym: 'LTR', contactName: 'Cora Contact', contactEmail: `${t}contact@mail.test`, ...(extra.context || {})}, users: Object.entries(people).map(([k, [g, f, r]]) => ({username: `${t}${k}`, givenName: g, familyName: f, roles: [r]})), ...(extra.keys || {})});
        return {t, J: c.path || t};
    };
    const sub = async (c, key, spec = {}) => {
        const title = `${key} letters ${c.t}`; const {submitter = 'au', ...rest} = spec;
        const r = await app.api.createSubmission({tag: `${c.t}${key.toLowerCase()}`, context: c.J, submitter: `${c.t}${submitter}`, title, ...rest});
        return {id: r.submissionId, title, rounds: r.reviewRounds || []};
    };
    if (!st.C) {
        const c = await context('', {
            mgr: ['Mira', 'Manager', 'manager'], ...(isOPS ? {} : {ed: ['Edda', 'Editor', 'editor']}), ns: ['Nils', 'Nosettings', 'nosettings'], se: ['Sid', 'Section', 'sectionEditor'], sr: ['Rec', 'Recommender', 'sectionEditor'],
            au: ['Ava', 'Author', 'author'], au2: ['Dan', 'Disabledlater', 'author'], au3: ['Bea', 'Coauthor', 'author'], au4: ['Sol', 'Onlyone', 'author'], au5: ['Dee', 'Disabledbefore', 'author'],
            ...(isOPS ? {} : {rv1: ['Rita', 'Reviewerone', 'externalReviewer'], rv2: ['Ravi', 'Reviewertwo', 'externalReviewer'], rv3: ['Rob', 'Reviewerthree', 'externalReviewer'], rv4: ['Rae', 'Reviewerfour', 'externalReviewer']}),
            ...(isOMP ? {ri: ['Ina', 'Internal', 'internalReviewer']} : {}),
        }, {keys: {customRoles: [{key: 'nosettings', level: 'manager', name: 'Editor without settings', abbrev: 'EWS'}], ...(isOPS ? {} : {review: {defaultReviewMode: 'open'}})}});
        st.C = c; st.S = {}; save();
        const P = (k, role = 'sectionEditor', more = {}) => ({username: `${c.t}${k}`, role, ...more});
        const base = {participants: [P('se')]};
        const R = (...reviewers) => ({decisions: ['sendExternalReview'], reviewRounds: [{reviewers}]});
        const done = (k) => ({username: `${c.t}${k}`, status: 'completed', comments: `Seeded comments of ${k} for the author.`});
        const seeds = {Letter: base, Send: base, Skip: base, Tmpl: {}, Tmpl2: {}, Only: {...base, submitter: 'au4'}, Mid: {participants: [P('se'), P('au2', 'author'), P('au3', 'author'), P('au5', 'author')]}};
        if (!isOPS) Object.assign(seeds, {
            Files: {...base, files: [{file: 'article.pdf'}, {file: 'notes.md', genre: 'Other'}]}, Revisions: {participants: [P('se')], ...R(done('rv1'), done('rv2'))}, Accept: {...base, ...R(done('rv1'), done('rv2'), done('rv3'))}, Declined: {...base, ...R(done('rv1'), done('rv2'))},
            Resubmit: {...base, ...R(done('rv1'), done('rv2'))}, Cancelled: {...base, ...R({username: `${c.t}rv4`, status: 'invited'})}, Recommend: {participants: [P('se'), P('ed', 'editor'), P('sr', 'sectionEditor', {recommendOnly: true})], ...R(done('rv1'))},
            Reviews: {...base, ...R({username: `${c.t}rv1`, status: 'accepted'}, {username: `${c.t}rv2`, status: 'accepted'})},
        });
        if (isOMP) seeds.Internal = {...base, decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: `${c.t}ri`, status: 'completed'}]}]};
        for (const [k, s] of Object.entries(seeds)) { try { st.S[k] = await sub(c, k, s); } catch (e) { st.S[k] = {error: flat(e.message)}; console.log(`[seed ${k} FAILED]`, flat(e.message)); } save(); }
        record('seed', st);
    }
    const J = st.C.J, S = st.S;
    const boss = isOPS ? 'mgr' : 'ed';

    // ------------------------------------------------------------------------------------------------ letter
    if (on('letter')) await sect('letter', async (o) => {
        for (const k of ['se', 'mgr']) {
            const a = await actor(u(k), J); await openWf(a, S.Letter); const r = o[k] = {};
            await decide(a, 'Decline Submission', {label: `letter-${k}`}); const w = await wiz(a.page); r.page = w;
            const C = composer(a); await C.placeCursorAtEndOfFirstParagraph();
            r.insert = await insert(a, `letter-${k}`, C.insertContentButton(), {phrases: k === 'se' ? ['title', 'zzqq', 'recipientName', 'Barnes, et'] : [], pick: "submission's title"});
            r.afterInsert = flat((await wiz(a.page)).letter.text, 200);
            await C.placeCursorAtEndOfFirstParagraph(); r.insertEmpty = (await insert(a, `letter-${k}-empty`, C.insertContentButton(), {pick: 'mailing address'})).picked; r.afterEmpty = flat((await wiz(a.page)).letter.text, 200);
            // a bracket typed in the window's "Search"
            if (k === 'se') {
                await C.insertContentButton().click(); const d = a.page.getByRole('dialog', {name: 'Insert Content', exact: true}); await d.locator('li.insertContent__item').first().waitFor({timeout: T}); await sleep(500);
                await d.locator('input[type="search"]').click(); await a.page.keyboard.type('('); await sleep(1500); const b = r.bracket = {rows: (await insertRows(d)).length, box: await d.locator('input[type="search"]').count(), words: flat(await d.innerText(), 200)}; await snap(a, 'letter-se-insert-bracket');
                await d.getByRole('button', {name: /^(Close|Fermer)$/}).first().click(); await sleep(900); b.closed = (await d.count()) === 0; await snap(a, 'letter-se-insert-bracket-closed');
                if (b.closed) { await C.insertContentButton().click(); await sleep(1500); b.again = (await insertRows(d)).length; b.words2 = flat(await d.innerText(), 120); await d.getByRole('button', {name: /^(Close|Fermer)$/}).first().click(); await sleep(900); }
                b.letter = flat((await wiz(a.page)).letter?.text, 120);
                if (!b.closed || !b.again) { await a.page.reload(); await loaded(a.page); }
            }
            // typed text and the listed template
            await type(a, ' TYPEDWORD'); await C.subjectInput().fill('Typed subject'); r.typed = /TYPEDWORD/.test((await wiz(a.page)).letter.text);
            const t0 = Date.now(); await C.templateButtons().first().click(); await a.page.locator('.composer__loadingTemplateMask').waitFor({state: 'visible', timeout: 5000}).then(() => { r.greyed = true; }, () => { r.greyed = false; });
            await snap(a, `letter-${k}-greyed`); await a.page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}); r.greyMs = Date.now() - t0; await loaded(a.page);
            const w2 = await wiz(a.page); r.replaced = {subject: w2.subject.value, typed: /TYPEDWORD/.test(w2.letter.text), windows: (await windows(a.page)).length, asked: a.asked.length};
            // left unsaved by the breadcrumb
            await type(a, ' LEFTWORD'); const n = a.asked.length; await a.page.locator('nav.app__breadcrumbs a').first().click(); await sleep(2000); await idle(a.page); r.left = {asked: a.asked.slice(n), url: a.page.url().replace(/^https?:\/\/[^/]+/, '')};
            await a.close(); open.length = 0;
        }
    });

    // ------------------------------------------------------------------------------------------------ find
    if (on('find')) await sect('find', async (o) => {
        const PH = ['Request', 'Copyedit', 'Discussion', 'Assign', 'Index', 'Ready', 'e'];
        for (const k of [...new Set([boss, 'mgr'])]) {
            const a = await actor(u(k), J); await openWf(a, S.Letter); await decide(a, 'Decline Submission'); const r = o[k] = {};
            for (const p of k === boss ? PH : ['Request']) r[p] = await find(a, p, `find-${k}`);
            r.none = await find(a, 'zzqq', `find-${k}`); r.noneText = flat(await a.page.locator('.composer__templates').first().innerText(), 200);
            // words of a template's text and subject alone, read off the letter's own
            r.bySubject = await find(a, 'been declined', `find-${k}`); r.byText = await find(a, 'sorry to inform', `find-${k}`);
            r.fullNames = {}; for (const p of isOPS ? ['Discussion (Production)'] : ['Assign Editor', 'Ready for Production', 'Discussion (Copyediting)', 'Discussion (Production)', 'Request Copyedit']) r.fullNames[p] = await find(a, p, `find-${k}`);
            await find(a, DISCQ, null); const C = composer(a); await C.templateButtons().filter({hasText: DISC}).first().click(); await loaded(a.page); const w = await wiz(a.page); r.loaded = {name: DISC, subject: w.subject.value, letter: flat(w.letter.text, 300), tokens: w.letter.tokens}; await snap(a, `find-${k}-loaded`, {wiz: w});
            await a.close(); open.length = 0;
        }
        for (const k of ['se', 'ns']) {
            const a = await actor(u(k), J); await openWf(a, S.Letter); await decide(a, 'Decline Submission'); const r = o[k] = {}; r.before = (await wiz(a.page)).templates.map((x) => x.name);
            r.first = await find(a, 'Request', `find-${k}`); const ok = () => a.page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true});
            const dismiss = async () => { let n = 0; while (n < 6 && await a.page.getByRole('dialog').count()) { if (!(await ok().count())) break; await ok().click(); n++; await sleep(700); } return n; };
            r.oks = await dismiss(); let w = await wiz(a.page); r.afterOk = {box: w.find, names: w.templates.map((x) => x.name)}; await snap(a, `find-${k}-after-ok`, {wiz: w});
            const cl = a.page.locator('.composer__templates').getByRole('button', {name: 'Clear search phrase', exact: true}).first(); r.clear = await cl.count(); if (r.clear) await cl.click(); await sleep(700); w = await wiz(a.page); r.afterClear = {box: w.find, names: w.templates.map((x) => x.name), windows: (await windows(a.page)).length};
            // the phrase emptied by hand instead
            r.second = (await find(a, 'Copy', null)).windows.length; await dismiss(); const b = composer(a).findTemplateBox(); await b.click(); await a.page.keyboard.press('Control+A'); await a.page.keyboard.press('Backspace'); await sleep(1200); w = await wiz(a.page); r.afterBackspace = {box: w.find, names: w.templates.map((x) => x.name), windows: (await windows(a.page)).length};
            // a phrase typed slowly
            const n0 = a.answers.length; await b.click(); for (const ch of 'copy') { await a.page.keyboard.type(ch); await sleep(700); } await idle(a.page); r.slow = {answers: a.answers.slice(n0), windows: (await windows(a.page)).map((x) => flat(x.text, 120)), box: (await wiz(a.page)).find}; await snap(a, `find-${k}-slow`); r.slowOks = await dismiss();
            await a.close(); open.length = 0;
        }
    });

    // ------------------------------------------------------------------------------------------------ send
    if (on('send')) await sect('send', async (o) => {
        const a = await actor(u(boss), J); await openWf(a, S.Send); await decide(a, 'Decline Submission');
        await find(a, DISCQ, null); await composer(a).templateButtons().filter({hasText: DISC}).first().click(); await loaded(a.page); const w = await wiz(a.page); o.subject = w.subject.value; o.letter = flat(w.letter.text, 300);
        await type(a, ` ${S.Send.title}`); o.recorded = await rec(a, 'send'); o.mail = await box(mail(u('au')), S.Send.title); o.log = (await activity(a, S.Send, 'send')).slice(0, 5);
    });

    // ------------------------------------------------------------------------------------------------ skip (one page)
    if (on('skip')) await sect('skip', async (o) => {
        const a = await actor(u('se'), J); await openWf(a, S.Skip); await decide(a, 'Decline Submission'); const C = composer(a); const cc = `${u('cc')}@mail.test`, bcc = `${u('bcc')}@mail.test`;
        o.before = (await wiz(a.page)).addCc; await C.addCcBcc(); let w = await wiz(a.page); o.boxes = {addCc: w.addCc, cc: w.cc, bcc: w.bcc}; await C.ccInput().fill(`${cc}, ${u('cc2')}@mail.test`); await C.bccInput().fill(bcc); await attach(a); await type(a, ' SKIPWORD'); await C.subjectInput().fill('Skip subject');
        o.filled = await wiz(a.page); await snap(a, 'skip-filled');
        await press(a, 'Skip this email'); w = await wiz(a.page); o.skipped = {h1: w.h1, page: w.page, rail: w.rail, notice: w.notice, letter: w.letter, templates: w.templates, footer: w.footer}; await snap(a, 'skip-skipped', {wiz: w});
        await a.page.getByRole('button', {name: "Don't skip this email", exact: true}).click(); await loaded(a.page); w = await wiz(a.page); o.back = {rail: w.rail, subject: w.subject, letter: flat(w.letter.text, 400), addCc: w.addCc, cc: w.cc, bcc: w.bcc, attachments: w.attachments, to: w.to}; await snap(a, 'skip-back', {wiz: w});
        await type(a, ` ${S.Skip.title}`); o.recorded = await rec(a, 'skip'); o.author = await box(mail(u('au')), S.Skip.title); o.cc = await box(cc, S.Skip.title); o.cc2 = (await box(`${u('cc2')}@mail.test`, S.Skip.title)).length; o.bcc = (await box(bcc, S.Skip.title)).length;
    });

    // ------------------------------------------------------------------------------------------------ mid
    if (on('mid')) await sect('mid', async (o) => {
        const m = await actor(u('mgr'), J), a = await actor(u('se'), J);
        o.disabledBefore = await account(m, 'Dee Disabledbefore', u('au5'), 'Disable');
        await openWf(a, S.Mid); await decide(a, 'Decline Submission', {label: 'mid'}); let w = await wiz(a.page); o.to = w.to.chips; o.letter = flat(w.letter.text, 120);
        o.disabledAfter = await account(m, 'Dan Disabledlater', u('au2'), 'Disable'); w = await wiz(a.page); o.toAfter = w.to.chips;
        o.recorded = await rec(a, 'mid'); o.mails = {}; for (const k of ['au', 'au2', 'au3', 'au5']) o.mails[k] = (await box(mail(u(k)), S.Mid.title, {wait: k === 'au'})).map((x) => ({subject: x.subject, to: x.to, text: flat(x.text, 160)}));
        // an only Author, disabled with the page open
        await openWf(a, S.Only); await decide(a, 'Decline Submission', {label: 'only'}); w = await wiz(a.page); o.onlyTo = w.to.chips; o.onlyDisabled = await account(m, 'Sol Onlyone', u('au4'), 'Disable');
        o.onlyRecorded = await rec(a, 'only'); await sleep(4000); o.onlyMail = (await box(mail(u('au4')), S.Only.title, {wait: false})).map((x) => ({subject: x.subject, to: x.to})); o.onlyLog = (await activity(a, S.Only, 'only')).slice(0, 5);
        // enabled again, so that a second run's list is as this one's
    });

    // ------------------------------------------------------------------------------------------------ tmpl
    if (on('tmpl')) await sect('tmpl', async (o) => {
        const a = await actor(u('mgr'), J); const M = new ManageEmailsPage(a.page, J); const name = isOPS ? 'Submission Declined' : 'Submission Declined (Pre-Review)';
        await openWf(a, S.Tmpl); await decide(a, 'Decline Submission', {label: 'tmpl-before'}); let w = await wiz(a.page); o.before = {templates: w.templates, subject: w.subject.value};
        await M.goto(); let win = await M.openMailable(name); let f = await M.openTemplate(win, name);
        const saveT = async () => { const r = a.page.waitForResponse((x) => /\/api\/v1\/emailTemplates/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await M.templateWindow().getByRole('button', {name: 'Save', exact: true}).click(); const s = (await r).status(); await f.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(800); return s; };
        await M.subjectBox().fill('Edited subject'); await M.typeBody('Edited opening line. ', {keep: true}); o.editSaved = await saveT();
        f = await M.openAddTemplate(win); await M.nameBox().fill('Zebra letter'); await M.subjectBox().fill('A kinder subject'); await M.typeBody(`Kinder words about ${S.Tmpl2.title}.`); await snap(a, 'tmpl-add'); o.addSaved = await saveT(); await snap(a, 'tmpl-window');
        await openWf(a, S.Tmpl); await decide(a, 'Decline Submission', {label: 'tmpl-after'}); w = await wiz(a.page); o.after = {templates: w.templates, subject: w.subject.value, letter: flat(w.letter.text, 700)}; o.recorded = await rec(a, 'tmpl'); o.mail = (await box(mail(u('au')), S.Tmpl.title)).map((x) => ({subject: x.subject, text: flat(x.text, 700)}));
        await openWf(a, S.Tmpl2); await decide(a, 'Decline Submission'); o.byName = await find(a, 'Zebra', 'tmpl'); o.bySubject = await find(a, 'kinder', 'tmpl'); await a.page.locator('.composer__templates').getByRole('button', {name: 'Clear search phrase', exact: true}).first().click(); await sleep(800); await composer(a).loadTemplate('Zebra letter'); await loaded(a.page); w = await wiz(a.page); o.alternative = {subject: w.subject.value, letter: flat(w.letter.text)}; o.altRecorded = await rec(a, 'tmpl2'); o.altMail = (await box(mail(u('au')), S.Tmpl2.title)).map((x) => ({subject: x.subject, text: flat(x.text, 300)})); o.altLog = (await activity(a, S.Tmpl2, 'tmpl2')).slice(0, 4);
    });

    // ------------------------------------------------------------------------------------------------ lang
    if (on('lang')) await sect('lang', async (o) => {
        if (!st.F) {
            const t = tag('u34vk2f'); const c = await app.api.createContext({tag: t, context: {name: {en: `Letters ${t}`, fr_CA: `Lettres ${t}`}, acronym: 'LTR', supportedLocales: ['en', 'fr_CA'], contactName: 'Cora Contact', contactEmail: `${t}contact@mail.test`}, mailingAddress: '1 Letter Street', users: [{username: `${t}mgr`, roles: ['manager'], givenName: 'Fran', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: {en: 'Anna', fr_CA: 'Anne'}, familyName: {en: 'Writer', fr_CA: 'Auteure'}}]});
            st.F = {t, J: c.path || t}; st.F.s = await sub(st.F, 'French'); save();
        }
        const F = st.F; const a = await actor(`${F.t}mgr`, F.J);
        await openWf(a, F.s); await decide(a, 'Decline Submission', {label: 'lang-before'}); let w = await wiz(a.page); o.before = {switchTo: w.switchTo, to: w.to.chips};
        const grid = () => a.page.locator('#languageGridContainer').evaluate((c) => ({columns: [...c.querySelectorAll('thead th')].map((x) => x.innerText.trim()), rows: [...c.querySelectorAll('tbody tr.gridRow')].map((r) => [...r.querySelectorAll('td')].map((d) => { const i = d.querySelector('input'); return i ? (i.checked ? '[x]' : '[ ]') : d.innerText.trim(); }).join(' '))}));
        await a.page.goto(app.url(`/index.php/${F.J}/management/settings/website`)); await idle(a.page); await a.page.locator('#setup-button').click(); await a.page.getByRole('tab', {name: 'Languages', exact: true}).click(); await a.page.locator('#languageGridContainer tbody tr.gridRow').first().waitFor({timeout: T}); await idle(a.page); o.grid = await grid(); await snap(a, 'lang-grid');
        const saved = a.page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: T}); await a.page.locator('#languageGridContainer input[id*="fr_CA-formLocale"]').first().click(); o.tick = (await saved).status(); await idle(a.page); await sleep(1500); o.gridAfter = await grid();
        await a.page.goto(app.url(`/index.php/${F.J}/en/dashboard/editorial?workflowSubmissionId=${F.s.id}&workflowMenuKey=${STAGE}`)); await a.page.getByRole('dialog').first().waitFor({timeout: T}); await idle(a.page); await sleep(500);
        await decide(a, 'Decline Submission', {label: 'lang-after'}); w = await wiz(a.page); o.line = {switchTo: w.switchTo, links: w.switchLinks, to: w.to.chips, subject: w.subject.value, templates: w.templates};
        const C = composer(a); await type(a, ' BEFOREWORD'); await C.subjectInput().fill('Typed before'); await C.addCcBcc(); await C.ccInput().fill(`${F.t}cc@mail.test`);
        await C.switchToLink('French').click(); await sleep(700); o.dialog = (await windows(a.page)).pop(); await snap(a, 'lang-dialog'); await a.page.getByRole('dialog').last().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(800); w = await wiz(a.page); o.cancelled = {subject: w.subject.value, typed: /BEFOREWORD/.test(w.letter.text), links: w.switchLinks};
        await C.switchToLink('French').click(); await sleep(700); await a.page.getByRole('dialog').last().getByRole('button', {name: 'Switch to French', exact: true}).click(); await loaded(a.page); w = await wiz(a.page); o.switched = w; await snap(a, 'lang-switched', {wiz: w});
        await C.placeCursorAtEndOfFirstParagraph(); o.insertFrench = await insert(a, 'lang-french', a.page.locator('.tox-tbtn:visible').filter({hasText: 'Insert Content'}));
        // the list's own template pressed in French, and back to English
        await C.templateButtons().first().click(); await loaded(a.page); w = await wiz(a.page); o.listed = {subject: w.subject.value, first: flat(w.letter.text, 80)};
        await C.switchToLink('English').click(); await sleep(700); o.backDialog = (await windows(a.page)).pop().text; await a.page.getByRole('dialog').last().getByRole('button', {name: 'Switch to English', exact: true}).click(); await loaded(a.page); w = await wiz(a.page); o.english = {subject: w.subject.value, to: w.to.chips, first: flat(w.letter.text, 80), links: w.switchLinks};
        await C.switchToLink('French').click(); await sleep(700); await a.page.getByRole('dialog').last().getByRole('button', {name: 'Switch to French', exact: true}).click(); await loaded(a.page);
        o.recorded = await rec(a, 'lang'); o.mail = await box(mail(`${F.t}au`), F.s.title);
    });

    // ------------------------------------------------------------------------------------------------ ops2 (a control on a journal and a press)
    if (on('ops2')) await sect('ops2', async (o) => {
        if (!st.F) throw new Error('needs the context of part lang');
        const F = st.F; const a = await actor(`${F.t}mgr`, F.J);
        for (const l of ['en', 'fr_CA']) {
            await a.page.goto(app.url(`/index.php/${F.J}/${l}/management/settings/workflow`)); await idle(a.page); await a.page.locator('#emails-button').click(); await a.page.locator('#emails .tox-tinymce').first().waitFor({timeout: T}); await idle(a.page); await sleep(1500);
            const read = async (scope, label) => { const more = scope.locator('.tox-tbtn[data-mce-name="overflow-button"]:visible').first(); /* French labels push the button into the toolbar's overflow */ if (await more.count()) { await more.click(); await sleep(500); scope = a.page.locator('body'); } const b = scope.locator('.tox-tbtn:visible, button:visible').filter({hasText: l === 'en' ? /^\s*Insert Content\s*$/ : /^\s*Ins[ée]rer/}).first(); if (!(await b.count())) return {none: (await scope.locator('.tox-tbtn:visible').allInnerTexts()).filter(Boolean)}; await b.click(); const d = a.page.getByRole('dialog').last(); await d.locator('li.insertContent__item').first().waitFor({timeout: T}); await sleep(500); const rows = await insertRows(d); await snap(a, label); await d.getByRole('button', {name: /^(Close|Fermer)$/}).first().click(); await sleep(900); return {count: rows.length, raw: rows.filter((r) => /##/.test(r.description)), initials: rows.filter((r) => r.value === 'LTR'), address: rows.filter((r) => /Letter Street|mailing/i.test(r.value + r.description))}; };
            o[`signature-${l}`] = await read(a.page.locator('#emails'), `ops2-signature-${l}`);
            if (l !== 'en') {
                if (!st.F.s2) { st.F.s2 = await sub(st.F, 'Fenetre'); save(); }
                await a.page.goto(app.url(`/index.php/${F.J}/${l}/dashboard/editorial?workflowSubmissionId=${st.F.s2.id}&workflowMenuKey=${STAGE}`)); const w = a.page.getByRole('dialog').first(); await w.waitFor({timeout: T}); await idle(a.page); await sleep(800);
                const b = w.getByRole('button', {name: /refus/i}).first(); o.frButton = flat(await b.innerText()); await b.click(); await a.page.waitForURL(/decision\/record/, {timeout: T}); await loaded(a.page);
                o[`decision-${l}`] = await read(a.page.locator('main'), `ops2-decision-${l}`);
            }
            if (l === 'en') { const M = new ManageEmailsPage(a.page, F.J); const n = isOPS ? 'Submission Declined' : 'Submission Declined (Pre-Review)'; await M.goto(); await M.openTemplate(await M.openMailable(n), n); o['template-en'] = await read(M.templateWindow(), 'ops2-template-en'); }
        }
    });

    // ------------------------------------------------------------------------------------------------ newj
    if (on('newj')) await sect('newj', async (o) => {
        const {HostedJournalsPage} = pages('HostedJournalsPages.js'); const a = await actor('admin', 'publicknowledge'); const t = tag('u34vk2n');
        const w = {ojs: ['Hosted Journals', 'Journals', 'Create Journal'], omp: ['Hosted Presses', 'Presses', 'Create Press'], ops: ['Hosted Servers', 'Servers', 'Create Server']}[app.name];
        const grid = async (ctx, label) => { await a.page.goto(app.url(`/index.php/${ctx}/en/management/settings/website`)); await idle(a.page); await a.page.locator('#setup-button').click(); await a.page.getByRole('tab', {name: 'Languages', exact: true}).click(); await a.page.locator('#languageGridContainer tbody tr.gridRow').first().waitFor({timeout: T}); await idle(a.page); await snap(a, label); return a.page.locator('#languageGridContainer').evaluate((c) => ({columns: [...c.querySelectorAll('thead th')].map((x) => x.innerText.trim()), rows: [...c.querySelectorAll('tbody tr.gridRow')].map((r) => [...r.querySelectorAll('td')].map((d) => { const i = d.querySelector('input'); return i ? (i.checked ? '[x]' : '[ ]') : d.innerText.trim(); }).join(' '))})); };
        o.publicknowledge = await grid('publicknowledge', 'newj-publicknowledge');
        const H = new HostedJournalsPage(a.page, {hosted: w[0], table: w[1], create: w[2]}); await H.goto(); const f = await H.openCreate();
        await f.setBox(f.languageBox('en'), true); await f.setBox(f.languageBox('fr_CA'), true); await f.primaryChoice('en').check(); await f.type(f.title(), `New ${t}`); await f.type(f.initials(), 'NEW'); if (await f.abbreviation().count()) await f.type(f.abbreviation(), 'New'); await f.type(f.contactName, 'Nora New'); await f.type(f.contactEmail, `${t}@mail.test`); if (await f.country.count()) await f.country.selectOption({label: 'Canada'}); await f.type(f.path, t); await snap(a, 'newj-form');
        o.saved = (await f.pressSave()).status(); await idle(a.page); await sleep(1500); o.created = await grid(t, 'newj-created');
        const W = new WorkflowEmailsSettingsPage(a.page, t); await W.goto(); await sleep(300); const M = new ManageEmailsPage(a.page, t); const n = isOPS ? 'Submission Declined' : 'Submission Declined (Pre-Review)'; await M.goto(); const win = await M.openMailable(n); o.template = await M.templateRowsRead(win); await snap(a, 'newj-template');
    });

    if (isOPS) { if (!PARTS) note('k2.js: `.pkpStep:not([hidden])` scopes the composer; "Find Template" and the "Insert Content" search filter as keys are typed (`pressSequentially`), `fill()` does nothing.'); return; }

    // ------------------------------------------------------------------------------------------------ files
    if (on('files')) await sect('files', async (o) => {
        const a = await actor(u(boss), J); await openWf(a, S.Files); await decide(a, isOMP ? 'Send to External Review' : 'Send for Review', {label: 'files'}); const C = composer(a);
        const win = await C.openAttachWindow().then(() => C.openAttachSource('Attach Submission Files', 'Submission Files')); o.window = flat(await win.innerText(), 300); await C.attachSelected(win, 'notes.md', 'notes.md'); let w = await wiz(a.page); o.chip = w.attachments; await snap(a, 'files-chip');
        // the same file deleted in another window before recording
        const b = await actor(u('mgr'), J); const {WorkflowPage} = pages('WorkflowPage.js'); await openWf(b, S.Files); await snap(b, 'files-workflow'); o.wfRows = (await b.page.getByRole('dialog').first().locator('table tbody tr').allInnerTexts()).map((x) => flat(x, 120)); void WorkflowPage;
        const row = b.page.getByRole('dialog').first().locator('table tbody tr').filter({hasText: 'notes.md'}).first(); await row.getByRole('button', {name: /More Actions/}).click(); await b.page.getByRole('menuitem', {name: 'Delete', exact: true}).click(); await sleep(600); const d = b.page.getByRole('dialog').last(); o.deleteAsks = flat(await d.innerText(), 200); await d.getByRole('button', {name: /^(Delete|OK|Yes)/}).first().click(); await idle(b.page); await sleep(800); o.rowsAfter = (await b.page.getByRole('dialog').first().locator('table tbody tr').allInnerTexts()).map((x) => flat(x, 120));
        await press(a, 'Continue'); w = await wiz(a.page); o.select = {page: w.page, lists: w.lists, rail: w.rail}; await snap(a, 'files-select', {wiz: w});
        const boxes = a.page.locator('.pkpStep:not([hidden]) input[type="checkbox"]'); for (let i = await boxes.count() - 1; i >= 0; i--) if (await boxes.nth(i).isChecked()) await boxes.nth(i).click(); o.unticked = (await wiz(a.page)).lists;
        o.refused = await rec(a, 'files-refused'); await a.page.locator('.decision__error button').first().click(); await loaded(a.page); w = await wiz(a.page); o.view = {errors: w.errors, attachments: w.attachments, banners: w.banners}; await snap(a, 'files-view-error', {wiz: w});
        await C.removeAttachment('notes.md'); await sleep(400); w = await wiz(a.page); o.removed = {attachments: w.attachments, errors: w.errors, banners: w.banners}; await press(a, 'Continue'); o.recorded = await rec(a, 'files'); o.mail = (await box(mail(u('au')), S.Files.title)).map((x) => ({subject: x.subject, files: x.files}));
        await a.page.getByRole('link', {name: 'View Submission Summary', exact: true}).click(); await a.page.getByRole('dialog').first().waitFor({timeout: T}); await idle(a.page); await sleep(800); await snap(a, 'files-round'); o.round = flat((await windows(a.page))[0].text, 900);
    });

    // ------------------------------------------------------------------------------------------------ rr
    const rowOf = (a, name) => a.page.locator('[data-cy="reviewer-manager"] tbody tr').filter({hasText: name});
    const reviewers = async (a) => (await a.page.locator('[data-cy="reviewer-manager"] tbody tr').allInnerTexts()).map((x) => flat(x, 200));
    if (on('rr')) await sect('rr', async (o) => {
        const a = await actor(u('se'), J); await openWf(a, S.Revisions, round(S.Revisions)); o.rowsBefore = await reviewers(a); const c = await decide(a, 'Request Revisions', {label: 'rr'}); o.choice = c.window; const C = composer(a);
        let w = await wiz(a.page); o.authors = w; await C.placeCursorAtEndOfFirstParagraph(); o.insert = await insert(a, 'rr-authors', C.insertContentButton(), {phrases: ['title', 'comments']});
        // every refusal on the authors' page, then "Notify Reviewers" emptied
        await C.addCcBcc(); await C.ccInput().fill(`good${u('')}@mail.test, notanaddress`); await C.bccInput().fill('neither'); await C.subjectInput().fill(''); await type(a, '', 'all'); await snap(a, 'rr-emptied'); await a.page.locator('main h1').click(); await sleep(400); /* a full-page shot with the letter in focus swallows the next click */
        await press(a, 'Continue'); w = await wiz(a.page); o.reviewers = w; await snap(a, 'rr-reviewers', {wiz: w}); await C.placeCursorAtEndOfFirstParagraph(); o.insertReviewers = await insert(a, 'rr-reviewers', C.insertContentButton(), {phrases: ['decision']});
        for (const n of ['Rita Reviewerone', 'Ravi Reviewertwo']) await C.removeRecipient(n); w = await wiz(a.page); o.emptied = {to: w.to, letter: flat(w.letter.text, 120), tokens: w.letter.tokens}; await snap(a, 'rr-to-emptied');
        o.refused = await rec(a, 'rr-refused'); w = await wiz(a.page); o.refusedPage = {h1: w.h1, banners: w.banners, errors: w.errors, to: w.to, rail: w.rail};
        for (const [i, n] of ['authors', 'reviewers'].entries()) { await a.page.locator('.decision__error button').nth(i).click(); await loaded(a.page); await sleep(400); w = await wiz(a.page); o[`error-${n}`] = {h1: w.h1, errors: w.errors, to: w.to, cc: w.cc, bcc: w.bcc, subject: w.subject, text: flat(await a.page.locator('.pkpStep:not([hidden]) .composer__message').innerText(), 500)}; await snap(a, `rr-error-${n}`, {wiz: w}); }
        // the reviewers offered back
        const inp = C.recipientsInput(); await inp.click(); await sleep(500); o.offeredOnClick = (await C.recipientOptions().allInnerTexts()).map((x) => flat(x)); await inp.pressSequentially('R', {delay: 40}); await sleep(600); o.offered = (await C.recipientOptions().allInnerTexts()).map((x) => flat(x)); await snap(a, 'rr-offered'); await C.recipientOptions().filter({hasText: 'Rita'}).first().click(); await sleep(400); w = await wiz(a.page); o.oneBack = {to: w.to, letter: flat(w.letter.text, 80), banners: w.banners}; await C.addRecipient('Ravi Reviewertwo').catch((e) => { o.addBack = flat(e.message, 200); }); w = await wiz(a.page); o.twoBack = {to: w.to, letter: flat(w.letter.text, 80), banners: w.banners};
        await press(a, 'Previous'); await C.ccInput().fill(''); await C.bccInput().fill(''); await C.subjectInput().fill('Please revise'); await type(a, `Revise ${S.Revisions.title} please.`, 'all'); w = await wiz(a.page); o.fixed = {errors: w.errors, banners: w.banners}; await press(a, 'Continue'); o.kept = (await wiz(a.page)).to.chips;
        o.recorded = await rec(a, 'rr'); o.author = await box(mail(u('au')), S.Revisions.title); o.rv1 = await box(mail(u('rv1')), S.Revisions.title); o.rv2 = await box(mail(u('rv2')), S.Revisions.title); o.log = (await activity(a, S.Revisions, 'rr', round(S.Revisions))).slice(0, 6); await openWf(a, S.Revisions, round(S.Revisions)); o.rowsAfter = await reviewers(a); await snap(a, 'rr-round-after');
    });

    // ------------------------------------------------------------------------------------------------ acc
    if (on('acc')) await sect('acc', async (o) => {
        const a = await actor(u(boss), J); await openWf(a, S.Accept, round(S.Accept)); await decide(a, 'Accept Submission', {label: 'acc'}); const C = composer(a); let w = await wiz(a.page); o.authors = {subject: w.subject.value, to: w.to, templates: w.templates, letter: flat(w.letter.text, 500)};
        // skipped with a page following, then back
        await type(a, ' SKIPWORD'); await press(a, 'Skip this email'); w = await wiz(a.page); o.afterSkip = {h1: w.h1, rail: w.rail}; await snap(a, 'acc-skipped-next'); await press(a, 'Previous'); w = await wiz(a.page); o.skippedPage = {rail: w.rail, notice: w.notice, footer: w.footer, letter: !!w.letter}; await a.page.getByRole('button', {name: "Don't skip this email", exact: true}).click(); await loaded(a.page); w = await wiz(a.page); o.unskipped = {subject: w.subject.value, typed: /SKIPWORD/.test(w.letter.text), rail: w.rail, to: w.to.chips};
        await press(a, 'Continue'); w = await wiz(a.page); o.reviewers = {page: w.page, subject: w.subject.value, to: w.to, templates: w.templates, letter: flat(w.letter.text, 700), tokens: w.letter.tokens, html: w.letter.html}; await C.removeRecipient('Rob Reviewerthree'); w = await wiz(a.page); o.twoLeft = {to: w.to.chips, letter: flat(w.letter.text, 80)};
        await type(a, ' EDITEDWORD'); await C.addCcBcc(); await C.ccInput().fill(`${u('rcc')}@mail.test`); w = await wiz(a.page); o.edited = {letter: flat(w.letter.text, 80), tokens: w.letter.tokens, html: w.letter.html.slice(0, 200)}; await snap(a, 'acc-edited');
        // to the next page and back: what was typed stays
        await press(a, 'Continue'); w = await wiz(a.page); o.last = {h1: w.h1, rail: w.rail, lists: w.lists, footer: w.footer}; await press(a, 'Previous'); w = await wiz(a.page); o.stays = {typed: /EDITEDWORD/.test(w.letter.text), cc: w.cc, to: w.to.chips}; await press(a, 'Continue');
        o.recorded = await rec(a, 'acc'); o.mails = {}; for (const k of ['rv1', 'rv2', 'rv3', 'au']) o.mails[k] = await box(mail(u(k)), S.Accept.title, {wait: k !== 'rv3'}); o.ccCount = (await box(`${u('rcc')}@mail.test`, S.Accept.title)).map((x) => ({to: x.to, text: flat(x.text, 60)}));
        o.log = (await activity(a, S.Accept, 'acc', round(S.Accept))).slice(0, 6); await openWf(a, S.Accept, round(S.Accept)); o.rows = await reviewers(a); await snap(a, 'acc-round-after');
    });

    // ------------------------------------------------------------------------------------------------ dec, res
    if (on('dec')) await sect('dec', async (o) => {
        const a = await actor(u('se'), J); await openWf(a, S.Declined, round(S.Declined)); await decide(a, 'Decline Submission', {label: 'dec'}); o.authors = (await wiz(a.page)).templates; await press(a, 'Continue'); const w = await wiz(a.page); o.reviewers = {to: w.to, letter: flat(w.letter.text, 700), tokens: w.letter.tokens}; await snap(a, 'dec-reviewers', {wiz: w}); await composer(a).removeRecipient('Ravi Reviewertwo'); o.recorded = await rec(a, 'dec'); o.rv1 = await box(mail(u('rv1')), S.Declined.title); o.rv2 = (await box(mail(u('rv2')), S.Declined.title, {wait: false})).length; o.log = (await activity(a, S.Declined, 'dec', round(S.Declined))).slice(0, 6); await openWf(a, S.Declined, round(S.Declined)); o.rows = await reviewers(a); await snap(a, 'dec-round-after');
    });
    if (on('res')) await sect('res', async (o) => {
        const a = await actor(u('se'), J); await openWf(a, S.Resubmit, round(S.Resubmit)); await decide(a, 'Request Revisions', {choice: 1, label: 'res'}); const C = composer(a); o.h1 = (await wiz(a.page)).h1; await C.subjectInput().fill(''); await type(a, '', 'all'); await press(a, 'Skip this email'); let w = await wiz(a.page); o.reviewers = {h1: w.h1, letter: flat(w.letter.text, 700), to: w.to.chips}; await snap(a, 'res-reviewers', {wiz: w});
        for (const n of ['Rita Reviewerone', 'Ravi Reviewertwo']) await C.removeRecipient(n); o.refused = await rec(a, 'res-refused'); await press(a, 'Skip this email'); w = await wiz(a.page); o.skipped = {banners: w.banners, notice: w.notice, rail: w.rail}; await snap(a, 'res-skipped', {wiz: w}); await a.page.getByRole('button', {name: "Don't skip this email", exact: true}).click(); await loaded(a.page); w = await wiz(a.page); o.backTo = w.to; await C.addRecipient('Rita Reviewerone'); o.recorded = await rec(a, 'res'); o.rv1 = await box(mail(u('rv1')), S.Resubmit.title); o.rv2 = (await box(mail(u('rv2')), S.Resubmit.title, {wait: false})).length; o.author = (await box(mail(u('au')), S.Resubmit.title, {wait: false})).map((x) => x.subject); o.log = (await activity(a, S.Resubmit, 'res', round(S.Resubmit))).slice(0, 6);
    });

    // ------------------------------------------------------------------------------------------------ can
    if (on('can')) await sect('can', async (o) => {
        const a = await actor(u(boss), J); await openWf(a, S.Cancelled, round(S.Cancelled)); o.rowsBefore = await reviewers(a); await decide(a, 'Cancel Review Round', {label: 'can'}); let w = await wiz(a.page); o.authors = {h1: w.h1, sentence: w.sentence, rail: w.rail, templates: w.templates, subject: w.subject.value}; await press(a, 'Continue'); w = await wiz(a.page); o.reviewers = {page: w.page, to: w.to, templates: w.templates, subject: w.subject.value, letter: flat(w.letter.text, 900), tokens: w.letter.tokens, skip: w.footer}; await snap(a, 'can-reviewers', {wiz: w});
        o.insert = await insert(a, 'can-reviewers', composer(a).insertContentButton()); o.recorded = await rec(a, 'can'); o.rv4 = await box(mail(u('rv4')), S.Cancelled.title); o.au = (await box(mail(u('au')), S.Cancelled.title)).map((x) => x.subject); o.log = (await activity(a, S.Cancelled, 'can')).slice(0, 6);
    });

    // ------------------------------------------------------------------------------------------------ ne
    if (on('ne')) await sect('ne', async (o) => {
        const a = await actor(u('sr'), J); await openWf(a, S.Recommend, round(S.Recommend)); const c = await decide(a, 'Recommend Revisions', {label: 'ne'}); o.choice = c.window; const w = await wiz(a.page); o.page = w; await composer(a).placeCursorAtEndOfFirstParagraph(); o.insert = await insert(a, 'ne', composer(a).insertContentButton(), {phrases: ['recommend']}); o.find = await find(a, 'Request', 'ne');
        await a.page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
    });

    // ------------------------------------------------------------------------------------------------ v9
    if (on('v9')) await sect('v9', async (o) => {
        const {ReviewWizardPage} = pages('ReviewerPages.js'); const R = pages('ReviewStagePages.js', 'apps/ojs/playwright'); const s = S.Reviews;
        const m = await actor(u('mgr'), J); await openWf(m, s, round(s)); o.rows = await reviewers(m); if (!/Anonymous/.test(await rowOf(m, 'Ravi Reviewertwo').innerText()) || !st.v9mode) { const win = await R.openEditReview(m.page, rowOf(m, 'Ravi Reviewertwo')); o.modes = await win.locator('input[name="reviewMethod"]').evaluateAll((x) => x.map((e) => `${e.checked ? '(o)' : '( )'} ${e.value} ${(e.closest('label') || document.querySelector(`label[for="${e.id}"]`)).innerText.trim()}`)); await win.locator('input[name="reviewMethod"][value="2"]').check(); await R.saveEditReview(m.page, win); st.v9mode = true; save(); }
        await openWf(m, s, round(s)); o.rowsMode = await reviewers(m); await snap(m, 'v9-modes');
        for (const [k, f] of [['rv1', 'open-review.txt'], ['rv2', 'anonymous-review.txt']]) {
            const r = await actor(u(k), J); const W = new ReviewWizardPage(r.page, J); await W.goto(s.id); await W.accept().catch(async () => { await W.continueFrom(1); }); await W.continueToStep3Button.click(); await W.expectStep(3); await W.typeComments(`Words of ${k} for the author.`); if (isOJS) await W.chooseRecommendation('Revisions Required').catch((e) => { o[`rec-${k}`] = flat(e.message, 200); }); await W.uploadReviewerFile(f); await snap(r, `v9-${k}-step3`); await W.submitReview(); await W.expectCompleted(); await snap(r, `v9-${k}-done`); await r.close();
        }
        const auRead = async (label) => {
            const a = await actor(u('au'), J); await openWf(a, s, round(s), 'mySubmissions'); const q = {}; q.page = flat((await windows(a.page))[0].text, 900); const d = a.page.getByRole('dialog').first(); q.reviewers = (await d.locator('[data-cy="reviewer-manager"] tbody tr').allInnerTexts()).map((x) => flat(x, 200)); await snap(a, `v9-author-${label}`); q.buttons = await d.getByRole('button', {name: 'Read Review', exact: true}).count();
            if (q.buttons) { await d.getByRole('button', {name: 'Read Review', exact: true}).first().click(); await sleep(1000); await idle(a.page); await sleep(1500); q.review = flat((await windows(a.page)).pop().text, 1200); await snap(a, `v9-author-${label}-review`); }
            await a.close(); return q;
        };
        o.authorBefore = await auRead('before');
        const a = await actor(u('se'), J); await openWf(a, s, round(s)); o.rowsSubmitted = await reviewers(a); await decide(a, 'Request Revisions', {label: 'v9'}); const C = composer(a); await C.openAttachWindow(); const win = await C.openAttachSource('Attach Review Files', 'Review Files'); o.offered = flat(await win.innerText(), 400); await snap(a, 'v9-attach'); for (const f of ['open-review.txt', 'anonymous-review.txt']) await C.sourceCheckbox(win, f).check({force: true}); await C.attachSelectedButton(win).click(); await sleep(1000); o.chips = (await wiz(a.page)).attachments; await press(a, 'Continue'); o.revTo = (await wiz(a.page)).to; o.recorded = await rec(a, 'v9'); o.mail = (await box(mail(u('au')), s.title)).map((x) => ({subject: x.subject, files: x.files, text: flat(x.text, 700)})); o.rv2 = (await box(mail(u('rv2')), s.title)).map((x) => flat(x.text, 300));
        o.authorAfter = await auRead('after');
    });

    // ------------------------------------------------------------------------------------------------ v9l (the author opens the letter of v9; after it)
    if (!isOPS && on('v9l')) await sect('v9l', async (o) => {
        const s = S.Reviews; const a = await actor(u('au'), J); await openWf(a, s, round(s), 'mySubmissions'); const t = a.page.getByRole('dialog').first().getByRole('listitem').filter({hasText: 'Your submission has been reviewed'}).first(); o.item = flat(await t.innerText());
        await t.getByText(/Your submission has been reviewed/).first().click(); await sleep(1500); await idle(a.page); const x = await windows(a.page); o.windows = x.length; o.letter = flat(x[x.length - 1].text, 900); o.buttons = x[x.length - 1].buttons; await snap(a, 'v9l-author-letter');
    });

    // ------------------------------------------------------------------------------------------------ dis (accounts disabled, the reviewers' and the editors' lists; context D)
    if (!isOPS && on('dis')) await sect('dis', async (o) => {
        if (!st.D) {
            const c = await context('d', {mgr: ['Mira', 'Manager', 'manager'], ed: ['Edda', 'Editor', 'editor'], se: ['Sid', 'Section', 'sectionEditor'], sr: ['Rec', 'Recommender', 'sectionEditor'], au: ['Ava', 'Author', 'author'], rv1: ['Rita', 'Reviewerone', 'externalReviewer'], rv2: ['Ravi', 'Disabledbefore', 'externalReviewer'], rv3: ['Rob', 'Disabledlater', 'externalReviewer']});
            const P = (k, role, more = {}) => ({username: `${c.t}${k}`, role, ...more}); const done = (k) => ({username: `${c.t}${k}`, status: 'completed', comments: `Comments of ${k}.`});
            st.D = c; st.D.rv = await sub(c, 'Disabled', {participants: [P('se', 'sectionEditor')], decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [done('rv1'), done('rv2'), done('rv3')]}]});
            st.D.ne = await sub(c, 'Recommended', {participants: [P('se', 'sectionEditor'), P('ed', 'editor'), P('sr', 'sectionEditor', {recommendOnly: true})], decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [done('rv1')]}]}); save();
        }
        const D = st.D; const m = await actor(`${D.t}mgr`, D.J), a = await actor(`${D.t}se`, D.J), r = await actor(`${D.t}sr`, D.J);
        const names = async (x, s, button, opts) => { await openWf(x, s, round(s)); await decide(x, button, opts); };
        // the control: every account enabled
        await names(a, D.rv, 'Decline Submission'); await press(a, 'Continue'); o.reviewersAllEnabled = (await wiz(a.page)).to.chips; await names(r, D.ne, 'Recommend Accept'); o.editorsAllEnabled = (await wiz(r.page)).to.chips;
        o.disabled = [await account(m, 'Ravi Disabledbefore', `${D.t}rv2`, 'Disable'), await account(m, 'Edda Editor', `${D.t}ed`, 'Disable')];
        await names(r, D.ne, 'Recommend Accept'); o.editors = (await wiz(r.page)).to.chips; await snap(r, 'dis-editors');
        await names(a, D.rv, 'Decline Submission'); await press(a, 'Continue'); o.reviewers = (await wiz(a.page)).to.chips; await snap(a, 'dis-reviewers'); o.disabledLater = await account(m, 'Rob Disabledlater', `${D.t}rv3`, 'Disable');
        o.recorded = await rec(a, 'dis'); o.mails = {}; for (const k of ['rv1', 'rv2', 'rv3']) o.mails[k] = (await box(mail(`${D.t}${k}`), D.rv.title, {wait: k !== 'rv2'})).map((x) => ({subject: x.subject, to: x.to, text: flat(x.text, 60)}));
        o.log = (await activity(a, D.rv, 'dis', round(D.rv))).slice(0, 6); await openWf(a, D.rv, round(D.rv)); o.rows = await reviewers(a);
    });

    // ------------------------------------------------------------------------------------------------ intl {OMP}
    if (isOMP && on('intl')) await sect('intl', async (o) => {
        const a = await actor(u('se'), J); await openWf(a, S.Internal, round(S.Internal)); const c = await decide(a, 'Request Revisions', {label: 'intl'}); const w = await wiz(a.page); o.choice = c.window || null; o.page = {h1: w.h1, rail: w.rail, to: w.to}; await press(a, 'Continue'); o.reviewers = (await wiz(a.page)).to; await press(a, 'Previous');
    });

    // ------------------------------------------------------------------------------------------------ pay {OJS}
    if (isOJS && on('pay')) await sect('pay', async (o) => {
        if (!st.P) { const c = await context('p', {mgr: ['Mira', 'Manager', 'manager'], au: ['Ava', 'Author', 'author']}, {keys: {payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'By cheque', publicationFee: 150}}}); st.P = c; c.s = await sub(c, 'Fee'); save(); }
        const a = await actor(`${st.P.t}mgr`, st.P.J); await openWf(a, st.P.s); await decide(a, 'Accept and Skip Review', {label: 'pay'}); const w = await wiz(a.page); o.page = {h1: w.h1, rail: w.rail, form: w.form, footer: w.footer, text: w.page};
        await openWf(a, st.P.s); await decide(a, 'Send for Review', {}); o.control = (await wiz(a.page)).rail;
    });
    if (!PARTS) note('k2.js: `.pkpStep:not([hidden])` scopes the composer; "Find Template" and the "Insert Content" search filter as keys are typed (`pressSequentially`), `fill()` does nothing.');
});
