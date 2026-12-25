// U03 "User profile": maintenance check I1225a (2026-12-25), the statements the 3.5 build-out's check found beside or against
// main's text, driven on main: Fields; Rules 2, 3, 5, 6, 7, 8, 9a, 10, 11, 12, 14; register A2, A4, A6, A7, A11, A14, A17, A19 to
// A22. OJS, OMP, OPS. Ported from lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/ (K1 to K4, T1).
//
// THE PART `own` STARTS ITS OWN SERVER: a `php -S` on basePort + 79 (12079, 12179, 12279 in slot 3) over a copy of the app's
// files, of the fleet's database and of its configuration, all under the output folder and all removed at the end (own.js).
// One at a time: run it for one app after another, never two at once.
//
// Re-run, from the repo root (probe servers up), twice (r1, then r2), per app:
//   PROBE_FEATURE=U03 PROBE_AGENT=ccI1225a PROBE_RUN=r1 [PART=names,forms] bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U03/I1225a/i1225a.js
//   PART=own with `ojs,omp,ops` as the lock's apps and `all` as the script's app.
//
// PART (default: all but `own`), each with scratch contexts of its own (tags u03aia… to u03aie…):
//  profile.js  names      A22: the boxes' accessible names, tab by tab; the masthead's affiliation
//              privacy    a journal whose "Privacy Statement" its manager emptied: the sentence and its link (Rule 14, A14)
//              forms      a journal whose primary language is not the site's; the second language's pop-up panels
//              checks     addresses and names the browser lets through; initials before and after the next load
//              feedback   where a save's message shows at window heights 500, 900, 2400 (Rules 2a, 2b)
//              leave      another tab with one unsent change on every tab; after a refused save; a link out (Rules 2c to 2e)
//              linkInterest  the context's name pressed with only an interest added; "Phone" as the control (Rule 2e) {OJS OMP}
//              sig        "Notify" and its predefined messages with a signature saved and with none (Fields "Signature")
//  email.js    clash      two accounts, one new address; the account's own address in capitals (Rule 6)
//              tab        the pending tab: Phone saved and unsaved, "Cancel" beside the notice (Rule 6e)
//              links      "reject" and "confirm" opened by another account, and what the owner sees next (A21)
//  roles.js    press      a word still being typed at "Save", its tag filling the line {OJS OMP}
//              suggested  a word the site holds, still being typed at "Save" {OJS OMP}
//              interests  suggestions by part, in full, in capitals; kept, removed, left unsent (Rules 2c, 2e, 8d) {OJS OMP}
//              register   A20: copies of an interest made on the Register pages
//              roles      "Allow user self-registration" on role windows and a new role; a journal not public; a reviewer with
//                         an open request who gives the role up (A6)
//              public     pictures by shape, the refused .gif over a .gif and a .png (A2), unsaved text with an upload or "Delete"
//  keys.js     pw         Password: every pair of failing checks, spaces, one box empty, what a save leaves (A7, A11)
//              api        the key in two windows, on another journal and at the site level (Rule 12)
//              notif      "Enable…" ticked again before the save (Rule 11)
//  own.js      own        no API secret (12d); the site's Privacy Statement written (A14); one journal open to registrations
//                         (A4); one journal, then one language, on the site (Rules 3, 7)
// Facts: <part>-facts-<run>-<app>.json; screens beside them. STEPS=<regex> narrows keys.js's parts. No assertions.
const {forEachApp, note} = require('../../../probe');

const DEFAULT = 'names,privacy,forms,checks,leave,linkInterest,feedback,sig,clash,tab,links,press,suggested,interests,register,roles,public,pw,api,notif';
const PARTS = (process.env.PART || DEFAULT).split(',');
const RUN = process.env.PROBE_RUN || 'r1';

forEachApp(async (app) => {
    const all = {...require('./profile.js'), ...require('./email.js'), ...require('./roles.js'), ...require('./keys.js'), ...require('./own.js')};
    for (const p of PARTS) {
        const t0 = Date.now();
        let how = 'done';
        try { await all[p](app); } catch (e) { how = `FAILED ${String(e.stack || e).split('\n').slice(0, 5).join(' | ')}`; }
        console.log(`[${app.name} ${p} ${RUN}] ${how} ${Math.round((Date.now() - t0) / 1000)}s`);
    }
    note(`i1225a.js (${RUN}, ${app.name}): PART ${PARTS.join(',')}; facts in ccI1225a/<part>-facts-${RUN}-${app.name}.json`);
});
