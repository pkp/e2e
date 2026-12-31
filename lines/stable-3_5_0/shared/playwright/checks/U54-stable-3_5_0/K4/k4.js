// U54 on stable-3_5_0, claim check K4: "Site Access Options" (Settings › Users & Roles) and what the role settings change on
// other screens. Spec lines/stable-3_5_0/docs/specs/U54-roles-configuration.md: Fields (the tab), Rules 19, 22 to 24, Side
// effects but the stage-change bullet, Cross-feature, register A14, OPS1; notes r to v, td13, td14, td15.
// No assertions: the script records, the reader judges. Every part seeds its own scratch contexts (tag prefix u54vk4).
//
//   for R in s1 s2; do for A in ojs omp ops; do for P in access screens author submitas enrol register rename meta doors files; do
//     PKP_E2E_LINE=stable-3_5_0 PART=$P PROBE_RUN=$R PROBE_FEATURE=U54-stable-3_5_0 PROBE_AGENT=ccK4 \
//       node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U54-stable-3_5_0/K4/k4.js
//   done; done; done
// (one chain per app through bin/par.sh). The script takes the app's shared lock itself and gives it up between screens, so it
// is started without bin/app-lock.sh. STEPS=a,b narrows a part of own.js to those steps, PH=a,b one of carried.js to those phases.
// Facts: k4-<PART>-facts-<run>-<app>.json (access, screens), <PART>-facts-<run>-<app>.json (the others); snapshots
// <PART>-<nn>-<name>-<run>-<app>.json and .png, all in the agent's folder. carried.js also keeps its seed in
// k4-<PART>-state-<run>-<app>.json: delete it to seed again.
//
// Files read: carried.js and own.js beside this one; ../../U41-stable-3_5_0/K5/lib.js (contributors, reader pages, the lock),
// ../../U06-stable-3_5_0/K1/lib.js (the invitation wizard), the line's page objects.
//
// PART:
//   access    (carried.js) the tab as it opens, each option saved both ways, what a signed-out visitor then gets
//   screens   (carried.js) a stage change and the member's submissions, a created role offered and removed, a rename, recommend-only and
//             metadata in "Assign", "Permit changes to Settings", the "Notify" tab, mail and notifications, a section's assignments
//   author    td13: a created Author-level role in "Contributor's role", its title box unticked and ticked, renamed: listings, the
//             item's page, RSS 2.0, the copyright holder's sentence; an Assistant-level role with the box ticked; an unheld role removed
//   submitas  td14: an Author-level role with no stage, then with stages: "Submit As", "Begin Submission", the list; a user with no
//             submitting role while "Allow user self-registration" is ticked and unticked on the author roles
//   enrol     the role a Reader who starts a submission is given, before and after the "Author" role is saved again, with a created
//             no-stage Author-level role beside it (three contexts)
//   register  td15: the Register page's reviewer offer with one, two, another one and no self-registering Reviewer-level role
//   rename    A14: the "Users" tab, "Invitations" and "Disable User" before a reload; "Editorial History" and the masthead box
//   meta      Rule 19: the "Permissions" box of existing assignments, one set by hand included; recommend-only at the manager level
//   doors     Rules 23, 24: PDF, HTML and issue galleys, the ways to a file, the other addresses of a closed site, a context made on
//             "Create Journal", the tab left unsaved
//   files     Rule 22, first row: a member's files and library files while the role's stage box is off and on
const OWN = ['author', 'submitas', 'enrol', 'register', 'rename', 'meta', 'doors', 'files'];
const PART = process.env.PART;
if (['access', 'screens'].includes(PART)) require('./carried.js');
else if (OWN.includes(PART)) require('./own.js');
else throw new Error(`PART= one of access, screens, ${OWN.join(', ')}`);
