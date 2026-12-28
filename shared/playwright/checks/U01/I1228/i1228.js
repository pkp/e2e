// U01 claim check, chunk I1228 (housekeeping 2026-12-28): the eight U01 rows of docs/tracking/incidentals.md that were
// driven on stable-3_5_0 only (its scripts: lines/stable-3_5_0/shared/playwright/checks/U01-stable-3_5_0/K1 to K4),
// settled on `main` in OJS, OMP and OPS. Spec: docs/specs/U01-login-and-sessions.md — Rules 1 to 6, 11, 14, 15, 15a, 18;
// the Login, lost-password and forced-change Fields; Settings "forced https", spam checks, registration closed; A2, A11,
// A15, A16.
//
//   PART=<part> PROBE_RUN=r1 [STEPS=<regex>] PROBE_FEATURE=U01 PROBE_AGENT=ccI1228 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U01/I1228/i1228.js
//   One part per call; PROBE_RUN=r2 for the second run. STEPS runs only the steps whose name matches. The parts of
//   loginpage.js and loginas.js share a seed per run (login-state, loginas-state; RESEED=1 seeds again); the others seed
//   their own scratch context each time. Every part records <part>-facts (login-facts, loginas-facts) and its screens.
//   PART=all runs every part, one after the other (about three hours an app).
//
// Beside this file: lib.js (the browser toolkit; relayServer(), the kit's ownServer() behind a relay that speaks http and
// https and can change the visitor's address; needs openssl), and one file per group of parts:
//   sessions.js   each on an installation of its own, PKP's own session values:
//     idle      per level, ticked and unticked, 6.9 and 8 days without a visit; "Login As" on the return; what ends a ticked
//               sign-in in this browser and another; what moves its 30 days (a password change, an email change)
//     clock     the same with real waiting: one minute's idle limit, four minutes' window
//     search    A16: a search, a second one, a link and a reload on Users & Roles, "Plugins" and the Dashboard left open
//               after each end of the session, a password change in another browser among them
//     address   the same after a change of network address, session_check_ip On and Off
//     close     a browser closed and started again, session_expire_on_close Off and On
//     ssl       force_login_ssl and force_ssl: pages, held addresses, addresses with a query, a reset link mailed before
//     spam      ALTCHA on for the Login and lost-password pages, with and without JavaScript
//     language  the Language block after a refused sign-in, with an address held and without
//   loginpage.js  refuse, landing, held, regoff, signout: refusals, where a sign-in lands, the held address and its
//               "#…" part, registration closed, "Logout" from the public header
//   loginas.js    rows, deny, enter, flow, outaddr, wizard, second, rehash, history: who is offered "Login As" and what it
//               does; where "Logout as" lands; A15's saves; what the browser's history keeps
//   forced.js     forced, refusals: "Change Password" per level, its refusals, a held address, "Keep me logged in";
//               "Reset Password"'s refusals (A11)
// publicknowledge and the roster are read only. No assertions: the script records, the reader judges.
const {forEachApp} = require('../../../probe');

const FILES = [require('./sessions.js'), require('./loginpage.js'), require('./loginas.js'), require('./forced.js')];
const ALL = FILES.flatMap((f) => f.PARTS);
const wanted = process.env.PART === 'all' ? ALL : (process.env.PART || '').split(',');
if (!wanted.every((p) => ALL.includes(p))) throw new Error(`PART=${ALL.join('|')}|all`);

forEachApp(async (app) => {
    for (const p of wanted) await FILES.find((f) => f.PARTS.includes(p)).run(app, p);
});
