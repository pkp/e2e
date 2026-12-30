// U09 claim check, chunk I1230 (housekeeping 2026-12-30): three incidentals rows seen on
// `stable-3_5_0`, driven on `main` against docs/specs/U09-custom-pages-and-blocks.md: Fields (the
// static page window, the block window), Rules 3, 6a, 7, 15, 18, 24, 25a, 26, 27 to 30, register A2,
// A4, A5, A7, A10, A11, A13, A15 to A19, A21, and the site's own Profile page (U03).
//
// Every part seeds its own scratch contexts (tag prefix u09i30), so parts run side by side; nothing on
// `publicknowledge` or on the site is changed (what is site-wide runs on the kit's ownServer()).
//   blocks.js   place    A2: a placed block deleted, then "Setup" saved untouched, or with "Sidebar"
//                        changed, or a block of the same name added at once
//               bleave   Rule 30a, A19, A21: the block window's ways out × what was changed × the caret
//               names    Rules 18a, 18b, 26, A13, A4: twenty names, "Edit", "Delete", "Sidebar" each
//               length   a "Block Name" of 80, 81 and 120 characters
//               iface    Rule 26a: a manager in French, French under "Forms" and not
//               off      Rule 25a, A15: the refused save, its notices, what a reload holds
//               closed   Actors "See a custom block": the closed journal's Login and Register pages
//               effects  Side effects: a block added, edited, deleted: mail, notifications, logs
//               site     Rules 8, 24, 27, 28, A2, A10: the site's blocks and custom pages, on an own server
//   pages.js    typedprev A7: the preview addresses typed at every permission level; a full Chromium, Firefox
//               langs    Rules 3, 7, Fields: pages half in each language, the boxes shown, the bars, an
//                        empty "Preview"
//               search   Rule 6a: a custom page at "search" and the search boxes left on the public pages
//               slashes  A10: "Custom Page" items at "/lead", "trail/", "a//b" and one valid control
//   statics.js  sleave   Rule 30, A19, A21: the static page window's ways out                  {OJS OMP}
//               shapes   Fields "Path" and "Title" at their edges                             {OJS OMP}
//               stale    Rule 15: the tab left open after the untick: "Add", "Edit", "Delete" {OJS OMP}
//               file     A11: a submission file's "Edit" window, a "Name" of spaces, empty    {OJS OMP}
//               wizard   A11: the upload window's "Review Details" step                       {OJS OPS}
//               assign   A11: "Assign Participant" with nobody chosen, then a good save
//               token    A11: the plugins' settings windows saved after signing in again elsewhere
//   pics.js     kinds    Rule 29, A16: ten kinds of file browsed and dropped in the picture window; the link window
//               clip     Rule 29c, A5, A17: pictures of each kind pasted, dropped and browsed
//               dropsave A17, A18: a photo over the file limit dropped, saved, read; the logo's own words
//               boxes    A16: every form with formatted boxes: the picture button, an SVG, a PNG
//               profile  A16, A19: the Profile's three boxes; left by a tab, a reload, another address
//               site2    the site's own Profile page, roles in two journals; all three boxes
//               review   A16, A19: the reviewer's step 3                                      {OJS OMP}
//               emails   A19: the windows that write to a reviewer                            {OJS OMP}
//
// Run, one part per command (twice: PROBE_RUN=r1, then r2), side by side through bin/par.sh:
//   PART=place PROBE_RUN=r1 PROBE_FEATURE=U09 PROBE_AGENT=ccI1230 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U09/I1230/i1230.js
// PART: a comma list; default every part the app has. No state file passes between parts or runs.
// Facts: <part>-facts-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, serverLog} = require('../../../probe');
const H = require('./lib');

const {sleep, ctxUrl} = H;
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/csrfToken=[^&]+/, 'csrfToken=…');
const GROUPS = {blocks: require('./blocks'), pages: require('./pages'), statics: require('./statics'), pics: require('./pics')};
const PARTS = Object.assign({}, ...Object.values(GROUPS));

forEachApp(async (app) => {
    const wanted = process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS);
    for (const name of wanted) {
        const def = PARTS[name];
        if (!def) throw new Error(`no part "${name}"`);
        if (def.apps && !def.apps.includes(app.name)) { console.log(`[i1230 ${app.name}] ${name}: not on this app`); continue; }
        H.setPart(name);
        const {page, close} = await launch(app);
        const {page: vis, close: closeVis} = await launch(app);
        const E = {app, page, vis, flat, rel, sleep, H, isOJS: app.name === 'ojs', isOMP: app.name === 'omp', isOPS: app.name === 'ops', hasStatic: app.name !== 'ops', log: serverLog(app)};
        // what the browser asks: `answers` in order, then "accept"; a page-leave question follows them too
        let asked = [];
        E.answers = [];
        page.on('dialog', (d) => {
            const a = E.answers.length ? E.answers.shift() : 'accept';
            asked.push(`${d.type()}: ${flat(d.message(), 200)} -> ${a}`);
            (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
        });
        E.took = () => { const a = asked; asked = []; return a; };
        E.errs = [];
        page.on('pageerror', (e) => E.errs.push(flat(e.message, 220)));
        E.bad = [];
        page.on('response', (r) => { if (r.status() >= 400) E.bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
        E.fact = (k, v) => { record(`${name}-facts`, {[k]: v}, {merge: true}); console.log(`[i1230 ${app.name} ${name}]`, k, JSON.stringify(v)); };
        E.snap = (p, n, extra = {}) => H.snap(p, n, extra).catch((e) => ({error: String(e.message || e)}));
        E.step = async (k, fn) => {
            try { return await fn(); } catch (e) {
                E.fact(`FAILED ${k}`, flat(e.stack || e, 900));
                await shot(page, `${name}-failed-${k.replace(/\W+/g, '-')}`, {viewport: true}).catch(() => {});
                return null;
            }
        };
        E.as = async (user, ctx, p = page) => { await signIn(p, user, ctx ? {contextPath: ctx} : undefined); await idle(p); };
        E.url = (ctx, p = '', l = '') => ctxUrl(app, ctx, p, l);
        /** A scratch context; `users` as {key: role}: the account is `${path}${key}`. */
        E.mk = async (k, {users = {m: 'manager'}, more = [], ...spec} = {}) => {
            const t = tag(`u09i30${k}`);
            const r = await app.api.createContext({tag: t, ...spec, users: [...Object.entries(users).map(([u, role]) => ({username: `${t}${u}`, roles: [role], givenName: u.toUpperCase().padEnd(3, 'x'), familyName: 'Person'})), ...(typeof more === 'function' ? more(t) : more)]});
            return {path: r.path || t, id: r.contextId, m: `${t}m`, u: (x) => `${t}${x}`, raw: r};
        };
        E.PLUGINS = {customblockmanagerplugin: {enabled: true}, ...(E.hasStatic ? {staticpagesplugin: {enabled: true}} : {})};
        /** Do `fn`, then the page notices of the next 2.5 s. */
        E.noticed = async (fn) => { await screen(page); const r = await fn(); await idle(page).catch(() => {}); await sleep(2500); return {...(r && typeof r === 'object' ? r : {}), notices: (await screen(page)).notices}; };
        const from = Date.now();
        await E.step(name, () => def.run(E));
        E.fact('done', {minutes: Math.round((Date.now() - from) / 6000) / 10, dialogsLeft: E.took()});
        await closeVis(); await close();
    }
});
