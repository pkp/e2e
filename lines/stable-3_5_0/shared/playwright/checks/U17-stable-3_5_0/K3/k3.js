// U17 on stable-3_5_0, claim check, chunk K3: what the section window's other fields change. Adapted from main's shared/playwright/checks/U17/K3/k3.js.
// Spec: lines/stable-3_5_0/docs/specs/U17-sections.md, Actors rows 2 and 3, Rules 8 and 9, the side effect on an arriving submission, Settings 2 and
// 4–13; register A2, A3, A11, OPS2; notes td3, td4, td16, td20, td25, td26, td27. Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app and one part per process, under the slot's lock:
//   PART=seed PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U17-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U17-stable-3_5_0/K3/k3.js
// PART= one part or a comma list, in this order (default all). `seed` comes first in a run; a later part alone reuses outFile('k3-state.json') of its run.
//   seed      the scratch contexts (below)
//   window    every field under test set on screen, saved and read again (OMP: the two boxes of the series, "Editorial Assignments")
//   pkread    publicknowledge's table and windows, read only
//   closed    the editor-only box: "Make a Submission" (OMP: the wizard), "Submissions", and a draft already in the section, per role
//   words     {OJS OPS} the word limit in the submission wizard: 6 and 5 words at limit 5; 3, 1 and 0 words at -5; 600 words at 0
//   ta        {OJS OPS} the word limit on "Title & Abstract", as the manager; the page left with a change unsaved
//   abstract  {OJS OPS} "Do not require abstracts", ticked and unticked: the wizard, "Title & Abstract", publishing
//   toc       {OJS} the issue page, the home page and the article pages for the two "Omit…" boxes
//   oai       {OJS OPS} the harvested records and sets; the first section before and after its window is saved; an imported section {OJS}
//   pages     {OJS OPS} the public and the office pages: type words, abbreviations, the head data and the site map of a not-indexed item
//   search    {OJS OPS} the queued jobs run, then the readers' search
//   export    {OJS OPS} the Native XML export of a manager, the not-indexed mark in it (before `oai`'s import: it writes the file `oai` reads)
//   reviewer  {OJS} the section's review form in "Add Reviewer", the form inactive, the section saved meanwhile; a form a review has used
//   pfl       {OJS} "Will not be peer-reviewed" with the "Publication Facts Label plugin" on and off, on a copy of the install (ownServer) whose
//             outside addresses U13-stable-3_5_0/K5/pfl-stub.js answers
//   issueorder {OJS} one issue's own order of its sections (main's shared/playwright/checks/issues/issue-section-order-changes-with-journal/lib.js drags it), the issue page and the sections' table after it
//   endrole   a ticked user's role ended: the table, the window, a submission arriving meanwhile, the window saved
//   assign    submissions arriving in two scratch contexts: the participants and the emails; one moved into the section afterwards
// STEP=<regular expression> runs only the steps of a part whose names match, recorded under `<part> (steps)`.
//   assistant {OJS OMP} only a Funding coordinator ticked: who is assigned, who is emailed, the manager's "Tasks" (context h, made by the part)
// Scratch contexts (tag u17k3…): a the fields; b its own first section; c endrole; e and f assign; r {OJS} reviewer; g {OJS} pfl; i {OJS} the import.
// Abbreviations start with "QZ" and the type words are "Zymurgy Digest", so a page can be searched for them. Never in CI.
const fs = require('fs'); const path = require('path'); const net = require('net'); const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, drainJobs, ownServer} = require('../../../probe');

const ALL = ['seed', 'window', 'pkread', 'closed', 'words', 'ta', 'abstract', 'toc', 'export', 'oai', 'pages', 'search', 'reviewer', 'pfl', 'issueorder', 'endrole', 'assign', 'assistant'];
const PARTS = (process.env.PART || ALL.join(',')).split(','); const T = 30_000; const LINE = path.resolve(__dirname, '../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const TYPE = 'Zymurgy Digest'; const N = (n) => Array.from({length: n}, (_, i) => `word${i + 1}`).join(' ');

const GRID = (sel) => { // the table: rows as {title, cells}, the box as true/false
    const g = document.querySelector(sel); if (!g) return null; const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return [...g.querySelectorAll('tbody:not(.empty) tr.gridRow')].filter((e) => e.getClientRects().length).map((tr) => [...tr.querySelectorAll('td')].map((td) => { const b = td.querySelector('input[type=checkbox]'); if (b) return b.checked; const c = td.cloneNode(true); c.querySelectorAll('a.show_extras, a.hide_extras, script').forEach((a) => a.remove()); return t(c.textContent); }));
};
const FORM = (sel) => {
    const f = document.querySelector(sel); if (!f || !f.getClientRects().length) return null; const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const o = {};
    for (const e of f.querySelectorAll('input, select, textarea')) {
        if (e.type === 'hidden' || e.type === 'file' || !e.name || /\[fr_CA\]/.test(e.name)) continue;
        const l = (e.id && f.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label'); const label = l ? t(l.innerText) : ''; const k = /^(subEditors|categories)/.test(e.name) ? label : `${e.name} | ${label}`;
        const ed = e.tagName === 'TEXTAREA' && window.tinymce && window.tinymce.get(e.id);
        o[k] = e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.tagName === 'SELECT' ? {chosen: e.selectedIndex >= 0 ? t(e.options[e.selectedIndex].text) : null, options: [...e.options].map((x) => t(x.text))} : ed ? ed.getContent() : e.value;
    }
    return o;
};
const PARTICIPANTS = () => {
    const vis = (e) => e.getClientRects().length > 0; const d = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0] || document.body; const h = [...d.querySelectorAll('h1,h2,h3,h4')].filter(vis).find((x) => /^participants$/i.test(x.textContent.trim())); if (!h) return 'no Participants panel';
    let b = h.parentElement; for (let i = 0; i < 4 && b && !b.querySelector('ul, [role=list]'); i++) b = b.parentElement; return b ? [...b.querySelectorAll('li')].filter(vis).map((li) => li.innerText.split('\n').map((x) => x.trim()).filter(Boolean).join(' / ')) : [];
};
const TOC = () => { const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); return [...document.querySelectorAll('.sections > .section')].map((s) => ({heading: t((s.querySelector(':scope > h2, :scope > h3, :scope > h4') || {}).innerText) || null, items: [...s.querySelectorAll('.obj_article_summary')].map((a) => ({title: t((a.querySelector('.title') || {}).innerText), authors: t((a.querySelector('.authors') || {}).innerText) || null, text: t(a.innerText)}))})); };
const parseOai = (xml) => {
    const all = (x, tg) => [...x.matchAll(new RegExp(`<${tg}(?: [^>]*)?>([\\s\\S]*?)</${tg}>`, 'g'))].map((m) => m[1].trim());
    return {records: [...xml.matchAll(/<record>([\s\S]*?)<\/record>/g)].map((m) => ({id: all(m[1], 'identifier')[0], sets: all(m[1], 'setSpec'), title: all(m[1], 'dc:title')[0], types: all(m[1], 'dc:type'), descriptions: all(m[1], 'dc:description')})),
        sets: [...xml.matchAll(/<set>\s*<setSpec>([^<]*)<\/setSpec>\s*<setName>([^<]*)<\/setName>/g)].map((m) => `${m[1]} = ${m[2]}`), error: (xml.match(/<error[^>]*>([^<]*)/) || [])[0] || null};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOPS = app.name === 'ops'; const isOMP = app.name === 'omp'; const RUN = process.env.PROBE_RUN || 'r0';
    const stateFile = outFile('k3-state.json'); const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {subs: {}}; const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const on = (p) => PARTS.includes(p); const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, ''); const facts = {};
    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); console.log(`[k3 ${RUN} ${app.name}] ${k}`, JSON.stringify(v).slice(-160)); };
    const GRIDSEL = isOMP ? '#seriesGridContainer' : '#sectionsGridContainer'; const FORMSEL = isOMP ? 'form#seriesForm' : 'form#sectionForm'; const TAB = isOMP ? 'Series' : 'Sections'; const RESTRICT = isOPS ? 'editorRestriction' : 'editorRestricted';
    const FIRST = isOPS ? 'Preprints' : isOMP ? 'Monographs' : 'Articles'; const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const SUBED = isOJS ? 'Section editor' : isOMP ? 'Series editor' : 'Moderator'; const OTHERROLE = isOPS ? 'manager' : 'funding';

    // ================================================================== seed
    if (on('seed') && !S.seeded) {
        const t = S.t || tag(`u17k3${RUN}`); S.t = t;
        const u = (c, k, roles, g, f, x = {}) => ({username: `${t}${c}${k}`, roles, givenName: g, familyName: f, ...x});
        const mk = async (c, spec) => { const r = await app.api.createContext({tag: `${t}${c}`, ...spec, context: {name: `K3 ${c} ${t}`, acronym: 'KTH', contactName: 'K3 Contact', contactEmail: `${t}${c}pc@mail.test`, ...(spec.context || {})}}); S[c] = {path: r.path || `${t}${c}`, id: r.contextId}; save(); };
        const sub = async (c, key, by, spec) => {
            const files = isOPS ? {galleys: [{label: 'PDF', file: PDF}]} : {files: [{file: PDF}]};
            try { const r = await app.api.createSubmission({tag: `${t}${key}`.slice(0, 32), context: S[c].path, submitter: `${t}${c}${by}`, ...files, ...spec}); S.subs[key] = {id: r.submissionId, pub: r.publicationId, title: spec.title}; } catch (e) { S.subs[key] = {error: flat(e.message, 500)}; console.log('[k3] seed FAILED', key, S.subs[key].error); }
            save();
        };
        const sec = (abbrev, title, x = {}) => ({abbrev, title, ...(isOPS ? {path: abbrev.toLowerCase(), wordCount: 0} : {}), ...x}); const ISS = {volume: 1, number: 1, year: 2026}; const issues = isOJS ? {issues: [{...ISS, published: true}]} : {}; const live = (x = {}) => ({published: true, ...(isOJS ? {issue: ISS, galleys: [{label: 'PDF', file: PDF}]} : {}), ...x});
        const inn = (ab, p) => (isOMP ? {series: p} : {section: ab});
        const people = [u('a', 'mg', ['manager'], 'Mia', 'Manager'), u('a', 'se', ['sectionEditor'], 'Sam', 'Section'), u('a', 'au', ['author'], 'Amy', 'Author'), u('a', 'rd', ['reader'], 'Rae', 'Reader'), u('a', 'eb', ['editorialBoardMember'], 'Eli', 'Board'),
            ...(isOPS ? [] : [u('a', 'fc', ['funding'], 'Fay', 'Funding'), u('a', 'ce', ['copyeditor'], 'Cole', 'Copy')]), ...(isOJS ? [u('a', 'ge', ['guestEditor'], 'Gia', 'Guest')] : [])];
        await mk('a', {...issues, users: people, ...(isOMP ? {series: [{path: 'mono', title: 'Monographs'}, {path: 'closed', title: 'Closed Series'}]} : {sections: [sec('QZART', FIRST, {policy: 'First policy'}), sec('QZPLN', 'Plain'), sec('QZRST', 'Restricted', {policy: 'Restricted policy'}), sec('QZWDS', 'Words'), sec('QZNEG', 'Negative'), sec('QZNOP', 'Negative Optional'), sec('QZNAB', 'No Abstract'), sec('QZNIX', 'Not Indexed'), sec('QZIDT', 'Identify'),
            ...(isOJS ? [sec('QZHTT', 'Hide Title'), sec('QZHAU', 'Hide Author')] : [])]})});
        S.held = isOPS ? ['au', 'rd', 'eb', 'se', 'mg'] : isOMP ? ['au', 'rd', 'eb', 'fc', 'ce', 'se', 'mg'] : ['au', 'rd', 'eb', 'fc', 'ce', 'se', 'ge', 'mg']; // each with a draft in the section restricted afterwards
        for (const k of S.held) await sub('a', `h${k}`, k, {title: `Held draft ${k}`, ...inn('QZRST', 'closed'), submitted: false});
        if (isOMP) for (const k of ['au', 'eb', 'fc', 'se', 'mg']) await sub('a', `w${k}`, k, {title: `Wizard draft ${k}`, submitted: false});
        if (!isOMP) {
            const d = (x) => ({submitted: false, ...x});
            await sub('a', 'd6', 'au', d({section: 'QZWDS', title: 'Six words', abstract: N(6)})); await sub('a', 'd5', 'au', d({section: 'QZWDS', title: 'Five words', abstract: N(5)})); await sub('a', 'd600', 'au', d({section: 'QZPLN', title: 'Six hundred words', abstract: N(600)}));
            await sub('a', 'n3', 'au', d({section: 'QZNEG', title: 'Negative three', abstract: N(3)})); await sub('a', 'n1', 'au', d({section: 'QZNEG', title: 'Negative one', abstract: N(1)})); await sub('a', 'n0', 'au', d({section: 'QZNEG', title: 'Negative none', abstract: ''}));
            await sub('a', 'o3', 'au', d({section: 'QZNOP', title: 'Optional three', abstract: N(3)})); await sub('a', 'o0', 'au', d({section: 'QZNOP', title: 'Optional none', abstract: ''}));
            await sub('a', 'b0', 'au', d({section: 'QZNAB', title: 'Ticked none', abstract: ''})); await sub('a', 'p0', 'au', d({section: 'QZPLN', title: 'Unticked none', abstract: ''}));
            await sub('a', 's6', 'au', {section: 'QZWDS', title: 'Submitted six', abstract: N(6)}); await sub('a', 'sn', 'au', {section: 'QZNEG', title: 'Submitted negative', abstract: N(3)}); await sub('a', 'so', 'au', {section: 'QZNOP', title: 'Submitted optional', abstract: N(3)}); await sub('a', 'sp', 'au', {section: 'QZPLN', title: 'Submitted plain', abstract: N(600)});
            const ready = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: PDF}]} : {};
            await sub('a', 'rb', 'au', {section: 'QZNAB', title: 'Ready ticked', abstract: N(4), ...ready}); await sub('a', 'rp', 'au', {section: 'QZPLN', title: 'Ready unticked', abstract: N(4), ...ready});
            await sub('a', 'vART', 'au', live({section: 'QZART', title: 'Zirconium control item'})); await sub('a', 'vNIX', 'au', live({section: 'QZNIX', title: 'Palladium quiet item'})); await sub('a', 'vIDT', 'au', live({section: 'QZIDT', title: 'Rhodium typed item'}));
            if (isOJS) { await sub('a', 'vHTT', 'au', live({section: 'QZHTT', title: 'Osmium heading item'})); await sub('a', 'vHAU', 'au', live({section: 'QZHAU', title: 'Iridium author item'})); }
            await mk('b', {...issues, users: [u('b', 'mg', ['manager'], 'Bea', 'Manager'), u('b', 'au', ['author'], 'Ben', 'Author')]}); await sub('b', 'bf', 'au', live({title: 'First section item'})); await sub('b', 'bs', 'au', {title: 'First section submitted'});
        }
        // endrole: Tia holds a second role, so the first can be ended
        await mk('c', {users: [u('c', 'mg', ['manager'], 'Cai', 'Manager'), u('c', 'tw', ['sectionEditor', 'author'], 'Tia', 'Twin'), u('c', 'ot', ['sectionEditor'], 'Oli', 'Other'), u('c', 'au', ['author'], 'Cam', 'Author')], ...(isOMP ? {series: [{path: 'mono', title: 'Monographs'}]} : {sections: [sec('QZART', FIRST)]})});
        await sub('c', 'cd', 'au', {title: 'Arriving after the role ended', submitted: false, ...inn('QZART', 'mono')});
        // assign: two contexts alike. se ticked; tw ticked in one of two roles; bo in both; dis ticked and then disabled; un not ticked
        for (const c of ['e', 'f']) {
            await mk(c, {...issues, users: [u(c, 'mg', ['manager'], 'Max', 'Manager'), u(c, 'se', ['sectionEditor'], 'Sam', 'Section'), u(c, 'tw', ['sectionEditor', OTHERROLE], 'Tod', 'Twin'), u(c, 'bo', ['sectionEditor', OTHERROLE], 'Bo', 'Both'), u(c, 'di', ['sectionEditor'], 'Dis', 'Abled'), u(c, 'un', ['sectionEditor'], 'Una', 'Unticked'), u(c, 'au', ['author'], 'Ann', 'Author')],
                ...(isOMP ? {series: [{path: 'mono', title: 'Monographs'}, {path: 'bare', title: 'Bare'}]} : {sections: [sec('QZART', FIRST), sec('QZBAR', 'Bare')]})});
            await sub(c, `${c}t`, 'au', {title: `Arriving ticked ${c}`, submitted: false, ...inn('QZART', 'mono')}); await sub(c, `${c}b`, 'au', {title: `Arriving bare ${c}`, submitted: false, ...inn('QZBAR', 'bare')}); if (isOMP) await sub(c, `${c}n`, 'au', {title: `Arriving in no series ${c}`, submitted: false});
        }
        if (isOJS) {
            await mk('r', {sections: [sec('QZART', 'Articles'), sec('QZFRM', 'Form Saved'), sec('QZFR2', 'Form Kept')], reviewForms: ['Form One', 'Form Two'].map((title) => ({title, elements: [{question: `${title} question`, type: 'textarea'}]})),
                users: [u('r', 'mg', ['manager'], 'Mia', 'Manager'), u('r', 'se', ['sectionEditor'], 'Sam', 'Section'), u('r', 'rv', ['externalReviewer'], 'Rex', 'Reviewer'), u('r', 'sp', ['externalReviewer'], 'Rob', 'Spare'), u('r', 'au', ['author'], 'Amy', 'Author')]});
            for (const [k, s] of [['rA', 'QZART'], ['rF', 'QZFRM'], ['r2', 'QZFR2']]) await sub('r', k, 'au', {section: s, title: `Review item ${k}`, decisions: ['sendExternalReview'], participants: [{username: `${t}rse`, role: 'sectionEditor'}]});
            await sub('r', 'rU', 'au', {section: 'QZART', title: 'Review item with a request', decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${t}rrv`, status: 'accepted', reviewForm: 'Form Two'}]}]});
            const g = {issue: ISS, published: true, decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: [{reviewers: [{username: `${t}grv`, status: 'completed'}]}]};
            await mk('g', {...issues, sections: [sec('QZART', 'Articles'), sec('QZNPR', 'Not Reviewed')], users: [u('g', 'mg', ['manager'], 'Mia', 'Manager'), u('g', 'rv', ['externalReviewer'], 'Rex', 'Reviewer'), u('g', 'au', ['author'], 'Amy', 'Author')]});
            await sub('g', 'gA', 'au', {section: 'QZART', title: 'Reviewed section item', ...g}); await sub('g', 'gN', 'au', {section: 'QZNPR', title: 'Not reviewed section item', ...g});
            await mk('i', {users: [u('i', 'mg', ['manager'], 'Ida', 'Manager')]});
        }
        S.seeded = true; save(); record('seed', S); console.log('[k3] seeded', Object.entries(S.subs).filter(([, v]) => v.error).map(([k, v]) => `${k}: ${v.error}`));
    }
    if (!S.seeded) { console.log('[k3] no state; run PART=seed first'); return; }
    if (PARTS.length === 1 && PARTS[0] === 'seed') return;
    const t = S.t;

    // ================================================================== browser and helpers
    const watch = (page) => {
        const w = {dialogs: [], bad: []};
        page.on('dialog', (d) => { w.dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)}); d.accept().catch(() => {}); });
        page.on('response', async (r) => { if (r.status() < 400) return; const o = {at: Date.now(), status: r.status(), url: `${r.request().method()} ${strip(r.url()).slice(0, 200)}`}; w.bad.push(o); if (/api\/v1/.test(r.url())) o.body = await r.text().then((x) => x.slice(0, 500)).catch(() => undefined); });
        return w;
    };
    let {page, close} = await launch(app); const W = watch(page); const since = (arr, s) => arr.filter((x) => x.at >= s).map(({at, ...x}) => x);
    await page.context().addInitScript(() => { window.__n = []; const seen = new WeakSet(); new MutationObserver(() => document.querySelectorAll('.pkpNotification, .pkpFormPage__status').forEach((e) => { const x = (e.innerText || '').replace(/\s+/g, ' ').trim(); if (x && !seen.has(e)) { seen.add(e); window.__n.push({t: x.slice(0, 300), at: Date.now()}); } })).observe(document, {subtree: true, childList: true, characterData: true}); });
    const notices = (s) => page.evaluate((x) => (window.__n || []).filter((n) => n.at >= x).map((n) => n.t), s).catch(() => []);
    async function snap(name, extra = {}, png = false, p = page) { let s; try { s = await screen(p); } catch (e) { s = {url: p.url(), error: flat(e.message, 200)}; } record(name, Object.assign(s, extra)); if (png) await shot(p, name).catch(() => {}); return s; }
    async function part(name, fn) {
        if (!on(name)) return; const t0 = Date.now(); const out = {}; if (process.env.STEP) name += ' (steps)'; const step = async (k, f) => { if (process.env.STEP && !new RegExp(process.env.STEP).test(k)) return undefined; try { out[k] = await f(); } catch (e) { out[k] = {ERROR: flat(e.stack || e, 600)}; console.log(`[k3 ${name} › ${k} FAILED]`, flat(e.message, 300)); await snap(`zz-${name}-${k.replace(/\W+/g, '-')}`, {}, true).catch(() => {}); } fact(name, out); return out[k]; };
        try { await fn(out, step); } catch (e) { out.FAILED = flat(e.stack || e, 800); console.log(`[k3 ${name} FAILED]`, out.FAILED); await snap(`zz-${name}`, {}, true).catch(() => {}); }
        await signOut(page).catch(() => {}); out.seconds = Math.round((Date.now() - t0) / 1000); fact(name, out);
    }
    const as = async (c, k) => { await signIn(page, k === 'admin' ? 'admin' : `${t}${c}${k}`, {contextPath: S[c].path}); await idle(page).catch(() => {}); }; const visitor = () => signOut(page).catch(() => {});
    const cu = (c, p) => app.url(`/index.php/${S[c] ? S[c].path : c}/en${p}`); const go = async (url) => { const r = await page.goto(url, {waitUntil: 'domcontentloaded'}).catch((e) => ({status: () => flat(e.message, 160)})); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const grid = () => page.locator(GRIDSEL).first(); const readGrid = () => page.evaluate(GRID, GRIDSEL); const form = () => page.locator(FORMSEL).first(); const readForm = () => page.evaluate(FORM, FORMSEL); const box = (n) => form().locator(`input[name="${n}"]`).first(); const top = () => page.locator('[role="dialog"]:visible').last();
    async function openTab(c) { await go(app.url('/index.php/index/about/aboutThisPublishingSystem')); await go(cu(c, '/management/settings/context')); await page.getByRole('tab', {name: TAB, exact: true}).first().click(); await grid().locator('tr.gridRow, tbody.empty').first().waitFor({state: 'attached', timeout: T}); await idle(page); await sleep(500); }
    const waitForm = async () => { await form().locator('input[name^="title"]').first().waitFor({timeout: T}); await page.waitForFunction((s) => [...document.querySelectorAll(`${s} textarea`)].every((e) => { const x = window.tinymce && window.tinymce.get(e.id); return !x || x.initialized; }), FORMSEL, {timeout: T}).catch(() => {}); await idle(page); await sleep(700); };
    async function openEdit(title) { const row = grid().locator('tr.gridRow').filter({hasText: new RegExp(`(^|\\s)${title}\\s`)}).first(); const a = row.locator('a.show_extras').first(); if (await a.isVisible().catch(() => false)) { await a.click(); await sleep(400); } await page.locator(`tr#${await row.getAttribute('id')} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); await waitForm(); }
    async function pressSave() { const t0 = Date.now(); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-?(section|series)/i.test(r.url()), {timeout: T}).catch(() => null); await form().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(1500); await idle(page).catch(() => {}); return {status: r && r.status(), windowOpen: await form().isVisible().catch(() => false), notices: await notices(t0), failed: since(W.bad, t0), dialogs: since(W.dialogs, t0)}; }
    const cancel = async () => { if (await form().isVisible().catch(() => false)) await form().getByRole('link', {name: 'Cancel', exact: true}).first().click().catch(() => {}); await sleep(800); };
    async function setSection(c, title, label, fn) { await openTab(c); await openEdit(title); const before = await readForm(); await fn(); const saved = await pressSave(); await cancel(); const row = (await readGrid()).find((r) => r[0] === title || r[0].endsWith(title)); await openTab(c); await openEdit(title); const after = await readForm(); await snap(`w-${label}`, {form: after}); await cancel(); const changed = {}; for (const k of Object.keys(after)) if (JSON.stringify(after[k]) !== JSON.stringify(before[k])) changed[k] = [before[k], after[k]]; return {saved, row, changed}; }
    async function gotoWizard(c, id) { const st = await go(cu(c, `/submission?id=${id}`)); await page.locator('.pkpSteps, h1').first().waitFor({timeout: T}).catch(() => {}); await idle(page); await sleep(1000); return st; }
    async function toReview(id) { // "Continue" until the last step; what Review says; the state of "Submit"
        const foot = page.locator('.submissionWizard__footer'); const cont = foot.getByRole('button', {name: 'Continue', exact: true}); const checked = page.waitForResponse((r) => r.url().includes(`/submissions/${id}/submit`), {timeout: 60_000}).catch(() => null); const o = {steps: []};
        for (let i = 0; i < 7; i++) { o.steps.push(flat(await page.locator('h1').first().innerText().catch(() => ''), 60)); if (!(await cont.count())) { await sleep(2500); if (!(await cont.count())) break; } await cont.click(); await sleep(1500); await idle(page); }
        const r = await checked; o.checkStatus = r && r.status(); await page.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: 20_000}).catch(() => {}); await sleep(1200);
        const text = flat(await page.locator('.submissionWizard, main').first().innerText().catch(() => ''), 6000); const i = text.lastIndexOf('Abstract'); o.abstractLine = text.slice(i, i + 220); o.banner = (text.match(/There are one or more problems[^.]*\.[^.]*\./) || [])[0] || null; o.long = text.match(/The abstract is too long\.[^.]*\.[^.]*\./g);
        const s = foot.getByRole('button', {name: 'Submit', exact: true}); o.submit = (await s.count()) ? ((await s.isEnabled()) ? 'enabled' : 'disabled') : 'absent'; return o;
    }
    // the seeder gives a draft "Seeded abstract for …" where none is asked for, so an abstract is taken out on screen
    async function emptyDraft(c, id) { await gotoWizard(c, id); await page.locator('#titleAbstract-abstract-control-en_ifr').waitFor({state: 'visible', timeout: T}); await typeRich('abstract', ''); }
    async function submitDraft(c, id, label, empty) { await (empty ? emptyDraft(c, id) : gotoWizard(c, id)); const o = await toReview(id); await snap(`${label}-review`, {facts: o}); if (o.submit !== 'enabled') return o; await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: 'Submit', exact: true}).click(); await page.getByRole('heading', {name: /Submission complete/}).waitFor({timeout: 45_000}); o.after = flat(await page.locator('h1').first().innerText(), 80); return o; }
    const wf = () => page.locator('[role="dialog"]:visible').first();
    async function openWorkflow(c, id) { await go(app.url('/index.php/index/about/aboutThisPublishingSystem')); await go(cu(c, `/dashboard/editorial?workflowSubmissionId=${id}`)); await wf().waitFor({timeout: T}); await sleep(1500); await idle(page); }
    async function openTA(c, id) { await openWorkflow(c, id); await wf().getByRole('link', {name: 'Title & Abstract', exact: true}).last().click(); await page.waitForFunction(() => { const e = [...document.querySelectorAll('[role=dialog] textarea, [role=dialog] iframe')].find((x) => /abstract-control/.test(x.id)); const i = e && e.id.replace(/_ifr$/, ''); return i && window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized; }, null, {timeout: 20_000}).catch(() => {}); await idle(page); await sleep(800); }
    const taRead = async () => ({counter: (await wf().locator('.pkpFormField--richTextarea__wordLimit').allInnerTexts().catch(() => [])).map((x) => flat(x)), errors: [...new Set((await wf().locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x)).filter(Boolean))], title: await page.evaluate(() => { const e = window.tinymce && window.tinymce.get().find((x) => /titleAbstract-title-control/.test(x.id)); const i = document.querySelector('[role=dialog] input[id*="titleAbstract-title"]'); return e ? e.getContent({format: 'text'}) : i ? i.value : null; }), abstract: await page.evaluate(() => { const e = window.tinymce && window.tinymce.get().find((x) => /titleAbstract-abstract-control/.test(x.id)); return e ? e.getContent({format: 'text'}).slice(0, 60) : null; }), abstractLabel: flat(await wf().locator('.pkpFormField').filter({hasText: /^\s*Abstract/}).first().innerText().catch(() => null), 40)});
    async function typeRich(which, text) { const id = await page.evaluate((w) => (window.tinymce.get().find((x) => x.id.includes(`titleAbstract-${w}-control`)) || {}).id, which); await page.frameLocator(`#${id}_ifr`).locator('body').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(700); }
    async function taSave() { const t0 = Date.now(); const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await wf().getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await sleep(1500); await idle(page); return {status: r && r.status(), ...(await taRead()), notices: await notices(t0), refused: since(W.bad, t0)}; }
    const participants = async (c, id, label) => { await openWorkflow(c, id); await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] h1,[role=dialog] h2,[role=dialog] h3')].some((x) => /^participants$/i.test(x.textContent.trim())), null, {timeout: 15_000}).catch(() => {}); await sleep(1200); const p = await page.evaluate(PARTICIPANTS); await snap(label, {participants: p}, true); return p; };
    const inbox = async (c, keys, from) => { await sleep(3000); const o = {}; for (const k of keys) { const r = await app.mail._search({to: `${t}${c}${k}@mail.test`, since: from}); o[k] = (r.messages || []).map((m) => flat(m.Subject, 140)); } return o; };

    // ================================================================== window
    await part('window', async (o, step) => {
        await as('a', 'mg'); await openTab('a'); o.table = await readGrid();
        const set = (title, label, fn) => step(title, () => setSection('a', title, label, fn));
        if (isOMP) {
            await set('Closed Series', 'closed', () => box(RESTRICT).check());
            return;
        }
        await set('Restricted', 'restricted', () => box(RESTRICT).check()); await set('Words', 'words', () => box('wordCount').fill('5')); await set('Negative', 'negative', () => box('wordCount').fill('-5'));
        await set('Negative Optional', 'negative-optional', async () => { await box('wordCount').fill('-5'); await box('abstractsNotRequired').check(); }); await set('No Abstract', 'no-abstract', () => box('abstractsNotRequired').check());
        await set('Not Indexed', 'not-indexed', () => box('metaIndexed').check()); await set('Identify', 'identify', () => box('identifyType[en]').fill(TYPE));
        if (isOJS) { await set('Hide Title', 'hide-title', () => box('hideTitle').check()); await set('Hide Author', 'hide-author', () => box('hideAuthor').check()); }
        await step('a section made on screen', async () => { // never given a type, for the harvested records
            await openTab('a'); await grid().getByRole('link', {name: /Create Section/}).first().click(); await waitForm(); const arrives = await readForm(); await snap('w-create', {form: arrives}, true); await box('title[en]').fill('Made Here'); await box('abbrev[en]').fill('QZMDE'); if (isOPS) await box('path').fill('qzmde'); const saved = await pressSave(); await cancel(); return {arrives, saved};
        });
        for (const [d, l] of [['wordCount', '"Word Count"'], [RESTRICT, 'the editor-only box'], ['metaIndexed', '"Will not be included in the indexing…"'], ['abstractsNotRequired', '"Do not require abstracts"']]) { if (d === 'wordCount') { await openTab('a'); await openEdit('Plain'); } await loc(page, `section window: ${l}`, box(d)); }
        await cancel();
    });
    await part('pkread', async (o) => {
        await signIn(page, 'manager.maya', {contextPath: 'publicknowledge'}); await openTab('publicknowledge'); o.table = await readGrid(); await snap('k-table', {table: o.table}, true);
        for (const r of o.table) { await openEdit(r[0]); o[r[0]] = await readForm(); await snap(`k-${r[0]}`, {form: o[r[0]]}); await cancel(); }
    });

    // ================================================================== closed: the editor-only box (Actors row 3, Settings 2)
    await part('closed', async (o, step) => {
        const about = async (label) => { const s = await go(cu('a', '/about/submissions')); const p = await page.locator('.section_policy h2').allInnerTexts(); await snap(label, {policies: p}); return {status: s, policies: p.map((x) => flat(x))}; };
        if (!isOMP) await step('visitor', async () => { await visitor(); return about('x-visitor-about'); });
        for (const k of S.held) await step(k, async () => {
            const r = {}; await as('a', k);
            if (isOMP) { const d = S.subs[`w${k}`]; if (d) { await gotoWizard('a', d.id); await page.locator('.pkpSteps').getByRole('button', {name: /For the Editors$/}).first().click().catch(() => {}); await sleep(1500); r.offered = (await page.locator('input[type=radio][name="seriesId"]').evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim()))); await snap(`x-${k}-wizard`, {offered: r.offered}); } } else r.about = await about(`x-${k}-about`);
            const h = S.subs[`h${k}`]; if (h && h.id) { r.draftStatus = await gotoWizard('a', h.id); r.draft = flat(await page.locator('h1').first().innerText().catch(() => null), 80); r.says = flat(await page.locator('.pkp_structure_main, main, body').first().innerText().catch(() => ''), 500); await snap(`x-${k}-draft`, {facts: r}, k === 'au'); }
            if (!isOMP) { await go(cu('a', '/submission')); await page.locator('input[type=radio][name="sectionId"]').first().waitFor({timeout: 15_000}).catch(() => {}); r.offered = await page.locator('input[type=radio][name="sectionId"]').evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim())); await snap(`x-${k}-start`, {offered: r.offered}); }
            return r;
        });
    });

    // ================================================================== words, ta: "Word Count" (Settings 4, A2, td3)
    if (!isOMP) await part('words', async (o, step) => {
        await as('a', 'au');
        for (const k of ['d6', 'd5', 'd600', 'n3', 'n1', 'n0', 'o3', 'o0']) await step(k, async () => { const s = S.subs[k]; if (!s.id) return s; await gotoWizard('a', s.id); const details = flat(await page.locator('.submissionWizard, main').first().innerText(), 5000); const r = {section: s.title, detailsCounter: await page.locator('.pkpFormField--richTextarea__wordLimit').allInnerTexts().catch(() => []), wordsOnDetails: details.match(/Word Count[^A-Z]*/g), stored: sql(app, `select coalesce(setting_value,'NULL') from publication_settings where publication_id=${s.pub} and setting_name='abstract'`).slice(0, 60), ...(await toReview(s.id))}; await snap(`d-${k}-review`, {facts: r}, ['d6', 'n3'].includes(k)); return r; });
        // the abstract typed and taken out again in the section with -5 and no abstract asked for
        await step('o3 emptied on screen', async () => { const s = S.subs.o3; await emptyDraft('a', s.id); const r = await toReview(s.id); r.stored = sql(app, `select coalesce(setting_value,'NULL') from publication_settings where publication_id=${s.pub} and setting_name='abstract'`); await snap('d-o3-emptied-review', {facts: r}); return r; });
        await step('n0 emptied on screen', async () => { const s = S.subs.n0; await emptyDraft('a', s.id); const r = await toReview(s.id); await snap('d-n0-emptied-review', {facts: r}); return r; });
        await step('d6 cut to five words', async () => { const s = S.subs.d6; await gotoWizard('a', s.id); await page.locator('#titleAbstract-abstract-control-en_ifr').waitFor({state: 'visible', timeout: T}); await typeRich('abstract', N(5)); const r = await toReview(s.id); await snap('d-d6-cut-review', {facts: r}); return r; });
    });
    if (!isOMP) await part('ta', async (o, step) => {
        await as('a', 'mg');
        const visit = async (k, change) => { const s = S.subs[k]; await openTA('a', s.id); const r = {opens: await taRead()}; await snap(`t-${k}-opens`, {facts: r.opens}, k === 's6'); if (change) await change(); r.typed = await taRead(); r.save = await taSave(); await snap(`t-${k}-saved`, {facts: r.save}, true); await openTA('a', s.id); r.reloaded = await taRead(); return r; };
        await step('limit 5: six words, "Save" untouched', () => visit('s6')); await step('limit 5: five words', () => visit('s6', () => typeRich('abstract', N(5))));
        await step('limit -5: title corrected', () => visit('sn', () => typeRich('title', 'Corrected title'))); await step('limit -5: abstract emptied, abstract asked for', () => visit('sn', () => typeRich('abstract', '')));
        await step('limit -5: abstract kept, none asked for', () => visit('so', () => typeRich('title', 'Corrected optional'))); await step('limit -5: abstract emptied, none asked for', () => visit('so', () => typeRich('abstract', '')));
        await step('limit 0: 600 words', () => visit('sp', () => typeRich('title', 'Plain corrected')));
        await step('left with a change unsaved', async () => { await openTA('a', S.subs.s6.id); await typeRich('abstract', N(3)); const t0 = Date.now(); const r = {typed: await taRead()}; await wf().getByRole('link', {name: 'Contributors', exact: true}).last().click(); await sleep(1800); r.asked = [since(W.dialogs, t0), flat(await top().innerText(), 200)]; await wf().getByRole('link', {name: 'Title & Abstract', exact: true}).last().click(); await sleep(2500); await idle(page); r.back = await taRead(); await snap('t-left-unsaved', {facts: r}); return r; });
        await loc(page, '"Title & Abstract": the abstract\'s counter .pkpFormField--richTextarea__wordLimit', wf().locator('.pkpFormField--richTextarea__wordLimit'));
        // a new server's own first section, no number stored (td20); a journal's as the control
        await step('first section, nothing stored', async () => { await as('b', 'mg'); await openWorkflow('b', S.subs.bs.id); const t0 = Date.now(); await wf().getByRole('link', {name: 'Title & Abstract', exact: true}).last().click(); await sleep(3000); await idle(page); const r = {top: flat(await top().innerText(), 330), stored: sql(app, `select coalesce(abstract_word_count::text,'NULL') from sections where ${isOJS ? 'journal' : 'server'}_id=${S.b.id}`), failed: since(W.bad, t0)}; await snap('t-first-opens', {facts: r}, true); const ok = top().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await sleep(1000); r.afterOk = await taRead(); } return r; });
    });

    // ================================================================== abstract: "Do not require abstracts" (Settings 5, td27)
    if (!isOMP) await part('abstract', async (o, step) => {
        await as('a', 'au');
        await step('unticked, no abstract: Review', async () => { await emptyDraft('a', S.subs.p0.id); const r = await toReview(S.subs.p0.id); await snap('n-unticked-review', {facts: r}, true); return r; });
        await step('ticked, no abstract: submitted', () => submitDraft('a', S.subs.b0.id, 'n-ticked', true));
        await as('a', 'mg');
        const publish = async (k, label) => {
            const r = {}; const s = S.subs[k]; await openWorkflow('a', s.id); if (isOJS) { await wf().getByRole('link', {name: 'Title & Abstract', exact: true}).last().click(); await sleep(1500); await idle(page); }
            if (isOPS) { const {openPostWindow, confirmPost} = require(path.join(LINE, 'apps/ops/playwright/pages/PublicationPages.js')); const t0 = Date.now(); const w = await openPostWindow(page); r.asks = flat(await w.innerText(), 700); await snap(`${label}-asks`, {facts: r}, true); await confirmPost(page); r.controls = (await wf().getByRole('button').allInnerTexts()).map((x) => flat(x, 40)).filter((x) => /post/i.test(x)); r.failed = since(W.bad, t0); return r; }
            const name = /^(Schedule For Publication|Publish)$/; const t0 = Date.now(); await wf().getByRole('button', {name}).first().click(); await sleep(2000); await idle(page);
            const iss = top().locator('select[name="issueId"]'); if (await iss.isVisible().catch(() => false)) { await iss.selectOption({label: 'Vol. 1 No. 1 (2026)'}); await top().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await idle(page); }
            r.asks = flat(await top().innerText(), 700); await snap(`${label}-asks`, {facts: r}, true); const b = top().getByRole('button', {name: 'Publish', exact: true}).last(); r.offered = await b.count(); if (r.offered) { const w = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await b.click(); const x = await w; r.status = x && x.status(); await sleep(2000); await idle(page); }
            r.controls = (await wf().getByRole('button').allInnerTexts()).map((x) => flat(x, 40)).filter((x) => /publish|post/i.test(x)); r.failed = since(W.bad, t0); return r;
        };
        const empty = async (k, label) => { await openTA('a', S.subs[k].id); const r = {opens: await taRead()}; await typeRich('abstract', ''); r.save = await taSave(); await snap(`${label}-emptied`, {facts: r.save}, true); await openTA('a', S.subs[k].id); r.reloaded = await taRead(); return r; };
        await step('ticked: abstract emptied', () => empty('rb', 'n-ticked')); await step('ticked: published', () => publish('rb', 'n-ticked')); await step('ticked: the one submitted without, published', async () => (isOPS ? publish('b0', 'n-submitted') : 'OJS: at Submission, not publishable')); await step('unticked: abstract emptied', () => empty('rp', 'n-unticked'));
        await step('the page of the item', async () => { await visitor(); const st = await go(cu('a', `/${isOPS ? 'preprint' : 'article'}/view/${S.subs.rb.id}`)); const h = (await page.locator('h2').allInnerTexts()).map((x) => flat(x, 40)); await snap('n-public-page', {headings: h}); return {st, h}; });
    });

    // ================================================================== toc: "Omit the title…", "Omit author names…" (Settings 9, 10)
    if (isOJS) await part('toc', async (o, step) => {
        await step('issue page', async () => { await go(cu('a', '/issue/current')); const r = await page.evaluate(TOC); await snap('c-issue', {toc: r}, true); await loc(page, 'issue page: a section block', page.locator('.sections > .section')); return r; });
        await step('home page', async () => { await go(cu('a', '/index')); const r = {current: flat(await page.locator('.current_issue h2, .current_issue .current_issue_title').allInnerTexts().then((x) => x.join(' | '))), toc: await page.evaluate(TOC)}; await snap('c-home', {toc: r}, true); return r; });
        for (const k of ['vART', 'vHTT', 'vHAU']) await step(`article ${k}`, async () => { await go(cu('a', `/article/view/${S.subs[k].id}`)); const r = {authors: flat(await page.locator('.item.authors').innerText().catch(() => null), 120), side: (await page.locator('.entry_details .item').allInnerTexts()).map((x) => flat(x, 160)).filter((x) => /Section|Issue|Cite/i.test(x))}; await snap(`c-${k}`, {facts: r}); return r; });
        await step('before the boxes: a control journal', async () => { await go(cu('b', '/issue/current')); return page.evaluate(TOC); });
    });

    // ================================================================== export: the manager's Native XML file (A3's last clause)
    if (!isOMP) await part('export', async (o, step) => {
        await as('a', 'mg');
        await step('file', async () => {
            const r = {}; await go(cu('a', '/management/importexport/plugin/NativeImportExportPlugin')); r.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x)); await page.getByRole('tab', {name: isOJS ? 'Export Issues' : /^Export/}).first().click(); await idle(page); await sleep(1500);
            const boxes = page.locator(isOJS ? '#exportIssues-tab input[type=checkbox]:visible, #issuesListGridContainer input[type=checkbox]:visible' : '#exportSubmissions-tab input[type=checkbox]:visible'); r.boxes = await boxes.count(); for (let i = 0; i < r.boxes; i++) if (await boxes.nth(i).isVisible()) await boxes.nth(i).check().catch(() => {}); await snap('e-ticked', {}, true);
            await page.getByRole('button', {name: isOJS ? 'Export Issues' : /^Export/}).last().click(); const dl = page.getByRole('button', {name: 'Download Exported File'}).or(page.getByRole('link', {name: 'Download Exported File'})).first(); await dl.waitFor({state: 'visible', timeout: 60_000}); await snap('e-results'); const d = page.waitForEvent('download', {timeout: 60_000}); await dl.click(); const f = outFile('export.xml'); await (await d).saveAs(f); const xml = fs.readFileSync(f, 'utf8'); S.exportFile = f; save();
            r.size = xml.length; r.sections = [...xml.matchAll(/<section [^>]*>[\s\S]*?<\/section>/g)].map((m) => `${(m[0].match(/<abbrev[^>]*>([^<]*)/) || [])[1]}: ${(m[0].match(/meta_indexed="\d"/) || ['no meta_indexed'])[0]} ${(m[0].match(/meta_reviewed="\d"/) || [''])[0]}`); r.sectionRefs = [...new Set([...xml.matchAll(/section_ref="([^"]*)"/g)].map((m) => m[1]))]; r.anyIndexWord = [...new Set(xml.match(/[a-z_]*index[a-z_]*/gi) || [])]; return r;
        });
    });

    // ================================================================== oai: harvested records (Settings 5, 8, 11, 12; A3, OPS2, td16)
    if (!isOMP) await part('oai', async (o, step) => {
        await visitor();
        const oai = async (c, q, label) => { const url = app.url(`/index.php/${S[c].path}/oai?${q}`); await go(url); await snap(`o-${label}`); const r = await page.request.get(url); const xml = await r.text(); fs.writeFileSync(outFile(`o-${label}.xml`), xml); return {status: r.status(), ...parseOai(xml)}; };
        const brief = (r) => ({status: r.status, error: r.error, records: r.records.map((x) => `${x.title} | ${x.sets.map((y) => y.replace(/^[^:]*:/, '')).join(',')} | ${x.types.join(' ; ')} | description: ${x.descriptions.length ? 'yes' : 'none'}`)});
        await step('sets', async () => { const r = await oai('a', 'verb=ListSets', 'sets'); return r.sets.map((x) => x.replace(t, '')); }); await step('records', async () => brief(await oai('a', 'verb=ListRecords&metadataPrefix=oai_dc', 'records')));
        for (const ab of ['QZART', 'QZNIX', 'QZIDT', 'QZNAB']) await step(`set ${ab}`, async () => brief(await oai('a', `verb=ListRecords&metadataPrefix=oai_dc&set=${S.a.path}:${ab}`, `set-${ab}`)));
        await step('first section, never saved', async () => brief(await oai('b', 'verb=ListRecords&metadataPrefix=oai_dc', 'first-before')));
        await step('first section saved unchanged', async () => { await as('b', 'mg'); const r = await setSection('b', FIRST, 'b-first', async () => {}); await visitor(); return r; });
        await step('first section, saved', async () => brief(await oai('b', 'verb=ListRecords&metadataPrefix=oai_dc', 'first-after')));
        if (isOJS) {
            await step('import', async () => { const r = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'import', S.exportFile, S.i.path, 'admin']); return {code: r.code, out: flat(r.stdout, 900), err: flat(r.stderr, 400), sections: sql(app, `select s.section_id, max(case when ss.setting_name='abbrev' then ss.setting_value end) from sections s left join section_settings ss using (section_id) where journal_id=${S.i.id} group by 1 order by 1`).split('\n')}; });
            await step('imported, never saved', async () => brief(await oai('i', 'verb=ListRecords&metadataPrefix=oai_dc', 'import-before')));
            await step('one imported section saved', async () => { await as('i', 'mg'); await openTab('i'); const g = (await readGrid()).map((x) => x[0]); const r = await setSection('i', 'Not Indexed', 'i-saved', async () => {}); await visitor(); return {g, r}; }); await step('imported, one saved', async () => brief(await oai('i', 'verb=ListRecords&metadataPrefix=oai_dc', 'import-after')));
        }
    });

    // ================================================================== pages: neither the type words nor an abbreviation, the not-indexed item's page (Settings 8, 11, 12)
    if (!isOMP) await part('pages', async (o, step) => {
        const W1 = isOPS ? 'preprint' : 'article'; const look = async (url, label, text = false) => { const st = await go(url); const body = await page.locator('body').innerText().catch(() => ''); const html = await page.content(); await snap(`p-${label}`); return {st, typeOnPage: body.includes(TYPE), abbrevOnPage: [...new Set(body.match(/\bQZ[A-Z0-9]+\b/g) || [])], typeInSource: html.includes(TYPE), abbrevInSource: [...new Set(html.match(/\bQZ[A-Z0-9]+\b/g) || [])], ...(text ? {text: flat(body, 300)} : {})}; };
        await visitor(); const pubs = [['home', '/index'], ['submissions', '/about/submissions'], ['search', '/search?query=item'], ['typed item', `/${W1}/view/${S.subs.vIDT.id}`], ['not indexed item', `/${W1}/view/${S.subs.vNIX.id}`], ...(isOJS ? [['issue', '/issue/current'], ['archive', '/issue/archive']] : [['archives', '/preprints'], ['section page', '/preprints/section/qzidt']])];
        for (const [k, p] of pubs) await step(k, () => look(cu('a', p), k.replace(/ /g, '-')));
        await step('head data', async () => { const r = {}; for (const k of ['vART', 'vNIX']) { await go(cu('a', `/${W1}/view/${S.subs[k].id}`)); r[k] = await page.locator('head meta[name]').evaluateAll((els) => els.map((e) => e.name)); r[`${k} robots`] = await page.locator('head meta[name="robots"]').count(); } r.sameNames = JSON.stringify(r.vART) === JSON.stringify(r.vNIX); r.count = r.vART.length; delete r.vART; delete r.vNIX; return r; });
        await step('site map', async () => { const x = await (await page.request.get(app.url(`/index.php/${S.a.path}/sitemap`))).text(); return Object.fromEntries(['vART', 'vNIX'].map((k) => [k, x.includes(`/${W1}/view/${S.subs[k].id}<`)])); });
        await step('robots.txt of the item pages', async () => { const r = {}; for (const k of ['vART', 'vNIX']) { const x = await page.request.get(cu('a', `/${W1}/view/${S.subs[k].id}`)); r[k] = x.headers()['x-robots-tag'] || 'no X-Robots-Tag'; } return r; });
        await as('a', 'mg'); for (const [k, p] of [['dashboard', '/dashboard/editorial'], ['start form', '/submission'], ['statistics', '/stats/publications/publications'], ['DOIs', '/dois'], ...(isOJS ? [['issues', '/manageIssues']] : [])]) await step(`manager: ${k}`, () => look(cu('a', p), `mg-${k.replace(/ /g, '-')}`));
        await step('manager: the sections interface', async () => { const r = await page.goto(app.url(`/index.php/${S.a.path}/api/v1/sections`)); const j = await r.json(); const i = (j.items || []).find((x) => JSON.stringify(x.title || '').includes('Identify')); record('p-api', {item: i || j}); return {status: r.status(), keys: Object.keys(i || {}), identifyType: i && i.identifyType}; });
        await step('manager: the item', async () => { await openWorkflow('a', S.subs.vIDT.id); await wf().getByRole('link', {name: isOPS ? /Preprint Entry/i : /^\s*Issue\s*$/}).last().click(); await sleep(2500); const b = await wf().innerText(); await snap('p-mg-item'); return {type: b.includes(TYPE), abbrev: [...new Set(b.match(/\bQZ[A-Z0-9]+\b/g) || [])], section: await wf().locator('select[name="sectionId"] option').allInnerTexts()}; });
    });

    // ================================================================== search (Settings 8, A3)
    if (!isOMP) await part('search', async (o, step) => {
        await step('jobs', async () => { const d = await drainJobs(app); return d.counts; }); await visitor();
        for (const q of ['Zirconium', 'Palladium', 'Rhodium']) await step(q, async () => { await go(cu('a', '/search')); await page.locator('input[name="query"]').first().fill(q); await page.locator('input[name="query"]').first().press('Enter'); await page.waitForLoadState('domcontentloaded'); await idle(page); await sleep(600); const r = (await page.locator('.search_results .title, .obj_article_summary .title, .obj_preprint_summary .title').allInnerTexts()).map((x) => flat(x, 80)); await snap(`s-${q}`, {results: r}); return [...new Set(r)]; });
    });

    // ================================================================== reviewer: "Review Form" (Settings 6, A11, td26)
    if (isOJS) await part('reviewer', async (o, step) => {
        const {ReviewSettingsPage} = require(path.join(LINE, 'shared/playwright/pages/ReviewSettingsPages.js')); const settings = new ReviewSettingsPage(page, S.r.path);
        const formsTab = async () => { await go(app.url('/index.php/index/about/aboutThisPublishingSystem')); await settings.goto('Review Forms'); await idle(page); return settings.forms; };
        const toggle = async (title) => { const f = await formsTab(); await f.activeBox(f.row(title).first()).click(); const q = flat(await f.confirmWindow(/activate this review form/i).innerText(), 300); const t0 = Date.now(); await f.answerConfirm(/activate this review form/i, 'OK'); await sleep(1000); await idle(page); const n = await notices(t0); const g = await formsTab(); return {question: q, notices: n, active: await g.activeBox(g.row(title).first()).isChecked()}; };
        const addReviewer = async (k, label) => {
            await openWorkflow('r', S.subs[k].id); const b = page.getByRole('button', {name: 'Add Reviewer', exact: true}); if (!(await b.first().isVisible().catch(() => false))) { await wf().getByRole('link', {name: /Round 1/}).first().click().catch(() => {}); await sleep(1500); await idle(page); } await b.first().click();
            const d = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')}).last(); const item = d.locator('.listPanel--selectReviewer .listPanel__item').filter({hasText: 'Rob Spare'}).first(); await item.waitFor({timeout: T}); await page.waitForFunction(() => { const x = document.querySelector('textarea[name="personalMessage"]'); return x && window.tinymce && window.tinymce.get(x.id) && window.tinymce.get(x.id).initialized; }, null, {timeout: T}).catch(() => {}); await item.getByRole('button', {name: /Select/}).first().click(); await d.locator('#regularReviewerForm').waitFor({state: 'visible', timeout: T}); await sleep(900);
            const r = await d.locator('#regularReviewerForm').evaluate((x) => { const s = x.querySelector('select[name="reviewFormId"]'); return s ? {chosen: s.options[s.selectedIndex].text.trim(), options: [...s.options].map((y) => y.text.trim())} : 'no "Review Form" list'; }); await snap(`v-${label}`, {list: r}, true); return r;
        };
        const editRequest = async (label) => {
            await openWorkflow('r', S.subs.rU.id); await wf().getByRole('link', {name: /Round 1/}).first().click(); await sleep(1500); await idle(page); const row = wf().locator('tr').filter({hasText: 'Rex Reviewer'}).first(); await row.waitFor({timeout: T}); const st = flat(await row.innerText(), 160); await row.getByRole('button', {name: /More Actions|Options/}).last().click(); await page.getByRole('menuitem', {name: /^\s*Edit\s*$/}).first().click();
            const s = page.locator('select[name="reviewFormId"]').last(); await s.waitFor({timeout: T}); await idle(page); const r = {row: st, chosen: flat(await s.locator('option:checked').innerText()), options: (await s.locator('option').allInnerTexts()).map((x) => flat(x))}; await snap(label, {list: r}, true); return r;
        };
        await as('r', 'mg');
        for (const s of ['Form Saved', 'Form Kept']) await step(`${s} given Form Two`, () => setSection('r', s, `r-${s.replace(' ', '-')}`, () => form().locator('select[name="reviewFormId"]').selectOption({label: 'Form Two'})));
        await step('Add Reviewer, manager, section with the form', () => addReviewer('rF', 'mg-form')); await loc(page, 'Add Reviewer: the "Review Form" list', page.locator('#regularReviewerForm select[name="reviewFormId"]')); await step('Add Reviewer, manager, another section', () => addReviewer('rA', 'mg-none'));
        await as('r', 'se'); await step('Add Reviewer, Section Editor, section with the form', () => addReviewer('rF', 'se-form')); await step('Add Reviewer, Section Editor, another section', () => addReviewer('rA', 'se-none'));
        await as('r', 'mg'); await step('a form a request carries: its row', async () => { const f = await formsTab(); const r = {}; for (const x of ['Form One', 'Form Two']) { const c = await f.rowControls(f.row(x).first()); r[x] = (await c.locator('a:visible').allInnerTexts()).map((y) => flat(y)); } await snap('v-forms-rows', {rows: r}, true); return r; });
        await step('the request that carries it, form active: "Edit"', () => editRequest('v-request-edit-active'));
        await step('Form Two made inactive', () => toggle('Form Two')); await step('inactive: Add Reviewer', async () => ({saved: await addReviewer('rF', 'inactive-saved'), kept: await addReviewer('r2', 'inactive-kept')}));
        await step('the request that carries it: "Edit"', () => editRequest('v-request-edit'));
        await step('Form Saved: window, "Save" unchanged', async () => { await openTab('r'); await openEdit('Form Saved'); const f = (await readForm()); const k = Object.keys(f).find((x) => /^reviewFormId/.test(x)); await snap('v-window-inactive', {form: f}, true); return {list: k ? f[k] : 'no list', text: flat(await form().innerText(), 1500).match(/Review Form.{0,120}/), saved: await pressSave()}; });
        await step('Form Two active again', () => toggle('Form Two')); await step('active again: Add Reviewer', async () => ({saved: await addReviewer('rF', 'again-saved'), kept: await addReviewer('r2', 'again-kept')}));
        await step('active again: the windows', async () => { const r = {}; for (const s of ['Form Saved', 'Form Kept']) { await openTab('r'); await openEdit(s); const f = await readForm(); r[s] = f[Object.keys(f).find((x) => /^reviewFormId/.test(x))]; await snap(`v-window-again-${s.replace(' ', '-')}`, {form: f}); await cancel(); } return r; });
        await step('the request that carries it: "Edit" saved unchanged while the form is inactive', async () => { // last: the request loses its form
            const f = await formsTab(); const r = {off: (await f.activeBox(f.row('Form Two').first()).isChecked()) ? (await toggle('Form Two')).active : 'was off'}; r.window = await editRequest('v-request-edit-before-save'); const t0 = Date.now(); const w = page.waitForResponse((x) => x.request().method() === 'POST' && /reviewer-grid\/update-review$/.test(x.url().split('?')[0]), {timeout: T}).catch(() => null);
            await page.locator('form#editReviewForm').getByRole('button', {name: /^(Save|OK)$/}).click(); const x = await w; r.save = x && x.status(); await sleep(1500); await idle(page); r.notices = await notices(t0); r.on = (await toggle('Form Two')).active; r.after = await editRequest('v-request-edit-after-save'); return r;
        });
    });

    // ================================================================== pfl: "Will not be peer-reviewed" (Settings 7)
    if (isOJS) await part('pfl', async (o, step) => {
        const stubFile = path.join(LINE, 'shared/playwright/checks/U13-stable-3_5_0/K5/pfl-stub.js'); const dir = outFile('pfl-ca'); const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const n = s.address().port; s.close(() => r(n)); }); });
        const stub = spawn('node', [stubFile, '--port', String(port), '--dir', dir, '--json', outFile('pfl-stub.jsonl')], {stdio: ['ignore', 'pipe', 'ignore']}); process.once('exit', () => stub.kill()); await new Promise((r, j) => { stub.stdout.once('data', r); stub.once('exit', (c) => j(new Error(`stub left with ${c}`))); });
        const scan = process.env.PHP_INI_SCAN_DIR; const main = {page, app}; let own; let b;
        try {
            process.env.PHP_INI_SCAN_DIR = `:${dir}/php`; own = await ownServer(app, {config: [['proxy', 'http_proxy', `"http://127.0.0.1:${port}"`], ['proxy', 'https_proxy', `"http://127.0.0.1:${port}"`]]}); app = own.app; b = await launch(app); page = b.page; watch(page);
            const read = async (k, label) => { await go(cu('g', `/article/view/${S.subs[k].id}`)); await page.waitForFunction(() => { const e = document.querySelector('publication-facts-label'); return e && e.shadowRoot && e.shadowRoot.querySelector('#pfl-button-open-facts'); }, null, {timeout: 6000}).catch(() => {}); const r = await page.evaluate(() => { const e = document.querySelector('publication-facts-label'); const x = e && e.shadowRoot && e.shadowRoot.querySelector('#pfl-button-open-facts'); return x ? x.innerText.replace(/\s+/g, ' ').trim() : 'no box'; }); await snap(`f-${label}-${k}`, {box: r}, true, page); return r; };
            const both = async (label) => { await signOut(page).catch(() => {}); return {Articles: await read('gA', label), 'Not Reviewed': await read('gN', label)}; };
            const plugin = async (want) => { await as('g', 'mg'); await go(cu('g', '/management/settings/website')); await page.locator('#plugins-button').first().click(); const x = page.locator('#pluginGridContainer tr.gridRow[id$="-row-pflplugin"]').getByRole('checkbox').first(); await x.waitFor({timeout: T}); await idle(page); if ((await x.isChecked()) !== want) { const w = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}); await x.click({noWaitAfter: true}); await sleep(700); const d = page.locator('[role="dialog"]:visible'); if (await d.count()) await d.last().getByRole('button', {name: /^(OK|Yes)$/}).first().click(); await w; await sleep(900); } return page.locator('#pluginGridContainer tr.gridRow[id$="-row-pflplugin"]').getByRole('checkbox').first().isChecked(); };
            await step('plugin off, box unticked', () => both('off')); await step('plugin on', () => plugin(true)); await step('plugin on, box unticked', () => both('on')); await step('box ticked on "Not Reviewed"', async () => { await as('g', 'mg'); return setSection('g', 'Not Reviewed', 'g-ticked', () => box('metaReviewed').check()); }); await step('plugin on, box ticked', () => both('ticked'));
            await step('box unticked again', async () => { await as('g', 'mg'); const r = await setSection('g', 'Not Reviewed', 'g-unticked', () => box('metaReviewed').uncheck()); return {r, pages: await both('unticked')}; }); await step('box ticked, plugin off', async () => { await as('g', 'mg'); await setSection('g', 'Not Reviewed', 'g-ticked-again', () => box('metaReviewed').check()); await plugin(false); return both('ticked-off'); });
        } finally { page = main.page; app = main.app; if (scan === undefined) delete process.env.PHP_INI_SCAN_DIR; else process.env.PHP_INI_SCAN_DIR = scan; if (b) await b.close().catch(() => {}); if (own) own.close(); stub.removeAllListeners('exit'); stub.kill(); }
    });

    // ================================================================== issueorder: the per-issue order of the headings (Cross-feature, Issues)
    if (isOJS) await part('issueorder', async (o, step) => {
        const MAIN = path.resolve(LINE, '../..'); const {IssuesAdmin} = require(path.join(MAIN, 'shared/playwright/pages/IssuesPages.js')); const lib = require(path.join(MAIN, 'shared/playwright/checks/issues/issue-section-order-changes-with-journal/lib.js'));
        const read = async (label) => { await go(cu('a', '/issue/current')); const p = (await page.evaluate(TOC)).map((x) => x.heading || `(no heading) ${x.items[0].title}`); await openTab('a'); const g = (await readGrid()).map((x) => x[0]); await snap(label, {issuePage: p, table: g}); return {issuePage: p, table: g}; };
        await as('a', 'mg'); await step('before', () => read('i-before'));
        await step('"Not Indexed" dragged to the end of the issue\'s "Table of Contents"', async () => { const admin = new IssuesAdmin(page, S.a.path); await admin.goto('Back Issues'); const win = await admin.openManagement('Back Issues', 'Vol. 1 No. 1 (2026)'); await win.openTab('Table of Contents'); const r = await lib.orderToc(page, win, 'Not Indexed'); await snap('i-ordered', {order: r}, true); return r; });
        await step('after', () => read('i-after'));
    });

    // ================================================================== endrole: a ticked user's role ended (Rule 8, td4)
    await part('endrole', async (o, step) => {
        await as('c', 'mg');
        await step('ticked', () => setSection('c', FIRST, 'c-ticked', async () => { for (const n of ['Tia Twin', 'Oli Other']) await form().getByRole('checkbox', {name: new RegExp(`${n} as ${SUBED}`)}).first().check(); }));
        const end = async (who) => { await go(cu('c', '/management/settings/access')); const row = page.locator('tr').filter({hasText: who}).first(); await row.waitFor({timeout: T}); await row.getByRole('button').last().click(); await page.getByRole('menuitem', {name: 'Edit'}).first().click(); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await idle(page); await sleep(1000); await page.locator('tr').filter({hasText: new RegExp(`^\\s*${SUBED}`)}).getByRole('button', {name: /Remove Role/}).first().click(); await sleep(900); const q = flat(await top().innerText(), 250); await top().getByRole('button', {name: 'Remove Role', exact: true}).click(); await sleep(1500); await idle(page); await snap('g-role-ended', {}, true); return q; };
        const tell = async (label) => { await openTab('c'); const table = (await readGrid()).map((r) => r.slice(0, isOMP ? 3 : 2)); await openEdit(FIRST); const f = await readForm(); await snap(label, {table, form: f}, true); return {table, boxes: Object.entries(f).filter(([k]) => /^Assign/.test(k)).map(([k, v]) => `${v ? 'x' : '-'} ${k}`)}; };
        await step('role ended', () => end('Tia Twin')); await step('table and window after', async () => { const r = await tell('g-after-end'); await cancel(); return r; });
        const from = new Date(); await step('a submission arrives', async () => { await as('c', 'au'); const r = await submitDraft('c', S.subs.cd.id, 'g-arrives'); await as('c', 'mg'); return {after: r.after, submit: r.submit, participants: await participants('c', S.subs.cd.id, 'g-participants'), mail: await inbox('c', ['mg', 'tw', 'ot', 'au'], from)}; });
        await step('window saved unchanged', async () => { const before = await tell('g-before-save'); const saved = await pressSave(); const samePage = (await readGrid()).map((r) => r.slice(0, isOMP ? 3 : 2)); await openTab('c'); return {before, saved, samePage, reloaded: (await readGrid()).map((r) => r.slice(0, isOMP ? 3 : 2))}; });
        await step('the other left too', async () => { const r = await setSection('c', FIRST, 'c-none', () => form().getByRole('checkbox', {name: /Oli Other/}).first().uncheck()); return r; });
    });

    // ================================================================== assign: a submission arriving (Actors row 2, Rule 8, Side effects, td25)
    for (const c of ['e', 'f']) await part('assign', async (o0, step0) => {
        const step = (k, f) => step0(`${c}: ${k}`, f); if (c === 'f') Object.assign(o0, S.assignE || {}); const keys = ['mg', 'se', 'tw', 'bo', 'di', 'un', 'au']; const other = isOPS ? 'Preprint Server manager' : 'Funding coordinator';
        await as(c, 'mg');
        await step('ticked', () => setSection(c, FIRST, `${c}-ticked`, async () => { const tick = (n, r) => form().getByRole('checkbox', {name: new RegExp(`${n} as ${r}`)}).first().check(); await tick('Sam Section', SUBED); await tick('Tod Twin', other); await tick('Bo Both', SUBED); await tick('Bo Both', other); await tick('Dis Abled', SUBED); }));
        await step('Dis Abled disabled', async () => { const {UsersListPage} = require(path.join(LINE, 'shared/playwright/pages/UsersManagementPages.js')); const list = new UsersListPage(page, S[c].path); await list.goto(); await list.search(`${t}${c}di`); await list.chooseAction(list.row('Dis Abled'), 'Disable User'); await sleep(1500); await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await idle(page); return sql(app, `select disabled from users where username='${t}${c}di'`).trim(); });
        await step('table and window after', async () => { await openTab(c); const table = await readGrid(); await openEdit(FIRST); const f = await readForm(); await snap(`a-${c}-window`, {form: f}); await cancel(); return {table, boxes: Object.entries(f).filter(([k]) => /^Assign/.test(k)).map(([k, v]) => `${v ? 'x' : '-'} ${k}`)}; });
        for (const [k, what] of [['t', 'the ticked section'], ['b', 'the section with nobody ticked'], ...(isOMP ? [['n', 'no series']] : [])]) await step(`arriving in ${what}`, async () => { const from = new Date(); const s = S.subs[`${c}${k}`]; await as(c, 'au'); const r = await submitDraft(c, s.id, `a-${c}${k}`); const mail = await inbox(c, keys, from); await as(c, 'mg'); return {submit: r.submit, after: r.after, participants: await participants(c, s.id, `a-${c}${k}-participants`), mail}; });
        await step('moved into the ticked section afterwards', async () => { const from = new Date(); const s = S.subs[`${c}b`]; await openWorkflow(c, s.id); await wf().getByRole('link', {name: isOJS ? /^\s*Issue\s*$/ : isOMP ? 'Catalog Entry' : /Preprint Entry/i}).last().click(); const sel = wf().locator(`select[name="${isOMP ? 'seriesId' : 'sectionId'}"]`).first(); await sel.waitFor({timeout: T}); await idle(page); await sel.selectOption({label: FIRST}); const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await sel.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await sleep(1500); return {status: r && r.status(), participants: await participants(c, s.id, `a-${c}-moved-participants`), mail: await inbox(c, keys, from)}; });
        await step(c === 'e' ? 'Dis Abled enabled again, the window not saved meanwhile' : 'the window saved, then Dis Abled enabled again', async () => {
            const r = {}; if (c === 'f') r.saved = (await setSection(c, FIRST, `${c}-saved-while-disabled`, async () => {})).saved.notices;
            const {UsersListPage} = require(path.join(LINE, 'shared/playwright/pages/UsersManagementPages.js')); const list = new UsersListPage(page, S[c].path); await list.goto(); await list.search(`${t}${c}di`); await list.chooseAction(list.row('Dis Abled'), 'Enable User'); await sleep(1500); await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await idle(page); r.disabled = sql(app, `select disabled from users where username='${t}${c}di'`).trim();
            await openTab(c); r.table = await readGrid(); await openEdit(FIRST); const f = await readForm(); await snap(`a-${c}-window-enabled-again`, {form: f}); await cancel(); r.boxes = Object.entries(f).filter(([k]) => /^Assign/.test(k)).map(([k, v]) => `${v ? 'x' : '-'} ${k}`); return r;
        });
        if (c === 'e' && !process.env.STEP) { S.assignE = {...o0}; save(); }
    });
    // ================================================================== assistant: only an assistant role ticked
    if (!isOPS) await part('assistant', async (o, step) => {
        if (!S.h) {
            const p = `${t}h`; const person = (k, roles, g, f) => ({username: `${p}${k}`, roles, givenName: g, familyName: f}); const files = {files: [{file: PDF}]};
            const c = await app.api.createContext({tag: p, context: {name: `K3 h ${t}`, acronym: 'KTH', contactName: 'K3 Contact', contactEmail: `${p}pc@mail.test`}, users: [person('mg', ['manager'], 'Max', 'Manager'), person('fc', ['funding'], 'Fay', 'Funding'), person('au', ['author'], 'Ann', 'Author')], ...(isOMP ? {series: [{path: 'mono', title: 'Monographs'}, {path: 'bare', title: 'Bare'}]} : {sections: [{abbrev: 'QZART', title: FIRST}, {abbrev: 'QZBAR', title: 'Bare'}]})});
            S.h = {path: c.path || p, id: c.contextId}; for (const [k, sec] of [['ht', isOMP ? {series: 'mono'} : {section: 'QZART'}], ['hb', isOMP ? {series: 'bare'} : {section: 'QZBAR'}]]) { const x = await app.api.createSubmission({tag: `${t}${k}`, context: S.h.path, submitter: `${p}au`, ...files, title: k === 'ht' ? 'Only an assistant ticked' : 'Nobody ticked', submitted: false, ...sec}); S.subs[k] = {id: x.submissionId}; } save();
        }
        await as('h', 'mg'); await step('ticked', () => setSection('h', FIRST, 'h-ticked', () => form().getByRole('checkbox', {name: /Fay Funding as Funding coordinator/}).first().check()));
        for (const k of ['ht', 'hb']) await step(k === 'ht' ? 'arriving where only the Funding coordinator is ticked' : 'arriving where nobody is ticked', async () => { const from = new Date(); await as('h', 'au'); const r = await submitDraft('h', S.subs[k].id, `h-${k}`); const mail = await inbox('h', ['mg', 'fc', 'au'], from); await as('h', 'mg'); return {after: r.after, participants: await participants('h', S.subs[k].id, `h-${k}-participants`), mail}; });
        await step('the manager\'s "Tasks"', async () => { await go(cu('h', '/dashboard/editorial')); await page.getByRole('button', {name: /^Tasks/}).first().click(); await sleep(2500); await idle(page); const x = flat(await top().innerText(), 900); await snap('h-tasks', {tasks: x}, true); return x; });
    });
    await close();
});
