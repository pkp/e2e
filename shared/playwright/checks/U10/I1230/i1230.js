// U10, claim check, chunk I1230: the incidentals the 3.5 spec raised against main's text (Actors, Fields, Rules 3c-33b,
// Settings 19, register A2-A30; U12 Rule 18, U63 A24), driven on main's screens. One part a run:
//
//   PART=<part> PROBE_RUN=r1 PROBE_FEATURE=U10 PROBE_AGENT=ccI1230 node bin/probe.js <app> shared/playwright/checks/U10/I1230/i1230.js
//   (then PROBE_RUN=r2; outputs in .reports/U10/ccI1230/, named <name>-<run>.<part>-<app>)
//
// No `bin/app-lock.sh` in front: every part but "themes" takes the app's shared lock itself, lets a waiting fix trial in
// after a screen() once it has held it 150 s, and gives it up once an ownServer() copy stands.
// Parts and the scripts they run (3.5's under lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/, unchanged):
//   K3/k3.js   boxes, refuse, server (Fields, A7, A15, A16), remove (A20, A22), sidebar (Rules 23, 24, A3), rule25 (A4),
//              french (A12; its cover and category steps look for 3.5's windows: see cover, french2), site (A3, A16, A22 on
//              the site), reach (A16 signed out, every box; its cover step likewise), feedblock, limits, signedout
//   K4/k4.js   sheet (Rule 26, A5), favicon (Rule 27; put `xvfb-run -a` in front: it opens a headed browser),
//              covers {OMP} (Settings 19; its category step looks for 3.5's window)       K4/site-sheet.js   sitesheet (A5)
//   K1/k1.js   themetab (Rules 5, 6), chart (Rule 9)                                     K5/k5.js   admin (Actors)
//   K2/theme.js  themes (A23, A25, A26, A30): uploads theme folders into the checkout, so its caller holds the lock,
//              `bin/app-lock.sh exclusive <app> --` in front, a few minutes a piece: THEME_PART=colour REPS=1 (2 min),
//              other,delete REPS=2, site REPS=1, cycles REPS=3
//   beside this file: masthead.js  masthead (Rule 28, A3, A14; its header has MASTHEAD=order)    dates.js  dates (Rules 3c, 31-33b, A8, A9, A18, A34; DATE_STEPS=seed,more for
//              Statistics and a reviewer's "History" alone)
//              more.js  feedname {OJS} (Rule 24), pages (Rules 29, 30, U63 A24), latest {OJS} (U63 A24), leftover (A22), cover (A7, A12, A16 on a
//              publication's cover), french2 (A12: category window, submission wizard)
// Facts, no assertions: k3-facts-*, facts-*, facts-theme-*; the run record's `crashes` lists what the server failed on.
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const kit = require('../../../probe');

const OLD = path.join(__dirname, '../../../../../lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0');
const K1 = [`${OLD}/K1/k1.js`], K3 = [`${OLD}/K3/k3.js`], K4 = [`${OLD}/K4/k4.js`], K5 = [`${OLD}/K5/k5.js`];
const same = (file, names) => Object.fromEntries(names.map((n) => [n, [...file, n]]));
const JOBS = {
    ...same(K3, ['boxes', 'refuse', 'server', 'remove', 'sidebar', 'rule25', 'french', 'site', 'reach', 'feedblock']),
    limits: [...K3, 'request', 'limits'],
    signedout: [...K3, 'request', 'signed-out'],
    ...same(K4, ['sheet', 'favicon', 'covers']),
    masthead: [`${__dirname}/masthead.js`],
    sitesheet: [`${OLD}/K4/site-sheet.js`],
    themetab: [...K1, 'seed,fonts,picker'],
    chart: [...K1, 'seed,chart'],
    dates: [`${__dirname}/dates.js`, process.env.DATE_STEPS || 'seed,base,short,time,custom,empty,ready,more'],
    ...same(K5, ['admin']),
    ...Object.fromEntries(['feedname', 'leftover', 'pages', 'latest', 'cover', 'french2'].map((n) => [n, [`${__dirname}/more.js`, n]])),
    themes: [`${OLD}/K2/theme.js`, process.env.THEME_PART || 'cycles,colour,other,site,delete'],
};
const name = process.env.PART;
if (!JOBS[name]) throw new Error(`PART= one of ${Object.keys(JOBS).join(', ')}`);
// every scratch context of the chunk carries the prefix u10i30, whatever the older script asks for
kit.tag = (p) => `u10i30${String(p).slice(-2)}${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`;

// The app lock. "themes" is run under `bin/app-lock.sh exclusive` by its caller. Every other part takes the shared lock
// itself: it gives it up and asks again after a screen() once it has held it for HOLD seconds, so that a waiting fix trial
// gets its turn, and a part on an ownServer() gives it up for good once the copy stands.
const HOLD = 150;
let holder = null, heldSince = 0, appName = null, never = name === 'themes';
const take = () => new Promise((resolve, reject) => {
    if (never || holder) return resolve();
    const asked = Date.now();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.join(__dirname, '../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); console.log(`[i1230] ${appName}: lock held after ${Math.round((heldSince - asked) / 1000)} s`); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const {forEachApp, screen, ownServer} = kit;
kit.forEachApp = (fn) => forEachApp(async (app) => { appName = app.name; await take(); try { await fn(app); } finally { await give(); } });
kit.screen = async (...a) => { const s = await screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };
kit.ownServer = async (app, ...a) => {
    const o = await ownServer(app, ...a);
    if (never) return o;
    await give(); never = true;
    // the copy runs the checkout's code: say so when a fix trial changes that code meanwhile
    const state = () => ['.', 'lib/pkp', 'lib/ui-library'].map((d) => { try { return execFileSync('git', ['-C', path.resolve(app.root, d), 'diff', '--stat', 'HEAD'], {encoding: 'utf8'}); } catch { return ''; } }).join('');
    const first = state(); const t = setInterval(() => { if (state() !== first) console.log(`[i1230] CHECKOUT CHANGED under the copy ${new Date().toISOString()}`); }, 10_000); t.unref();
    return o;
};

const [file, part, steps] = JOBS[name];
process.env.PART = part || '';
if (steps) process.env.STEP = steps;
// the part goes into the run id, so parts of one app run side by side without sharing a file or an ownServer copy
process.env.PROBE_RUN = `${process.env.PROBE_RUN || 'r1'}.${name}`;
require(file);
