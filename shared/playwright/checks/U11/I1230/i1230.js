// U11 claim check, chunk I1230 (the incidentals rows of 2026-12-25): what `main` shows of what the 3.5
// build-out saw beside docs/specs/U11-highlights.md. Entry script; panel.js and pages.js beside it are its parts.
//
//   PART=<part> PROBE_RUN=r1 PROBE_FEATURE=U11 PROBE_AGENT=ccI1230 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U11/I1230/i1230.js
//   (ojs, omp, ops; then PROBE_RUN=r2; several at once through bin/par.sh.) One PART a process, each on a scratch
//   context of its own; needs a fleet of `npm run fleet-prep -- --feature U11`.
// PART:
//   broken    A11: a highlight whose replacement picture was refused: another box saved, "Save Order", put right
//   site      A11 on the site's own list; Rules 2, 12, 13: the site's home page with several, one and no public
//             journal (a copy of the install, the kit's ownServer; `enabled` set in its database)
//   closeedit A4, Rule 6: every box changed and closed unsaved, reopened, the next "Save"; a refused save closed
//   image     A9, A11, Rule 10, Fields "Image": .txt then PNG, "Remove", "Restore Original", a JPEG over a PNG, a PDF,
//             a file over the limit; photo.jpg (a PNG), BMP, WebP and SVG at "Save"; a refused picture on "Add Highlight"
//   gif       a real GIF added, then saved over a PNG
//   fields    Fields: the globe icons, the error summary, "Jump to next error" and "Go to …", the page notice
//   jump      Fields: "Jump to next error" with "Title" flagged and out of view, two window sizes, with and without motion
//   roles     Actors rows 1 and 4: who works the tab; a manager-level role without "Permit changes to Settings"
//   home      Rule 2: the home page's blocks with every one on, and none
//   blocks    Rule 2: the homepage image as the header's background, additional content, OJS's content boxes all ticked
//   many      A12: 100 highlights through the interface, the 101st and 102nd through the panel, "Save Order"
// OMP1 and Rule 16 are ../I1218/i1218.js with IMAGES=1 and PRESS=one, then PRESS=french, on a dataset fleet (its header).
const PAGES = ['home', 'blocks', 'roles'], PANEL = ['broken', 'site', 'closeedit', 'image', 'gif', 'fields', 'jump', 'many'];
const part = process.env.PART;
if (!PAGES.includes(part) && !PANEL.includes(part)) throw new Error(`PART= one of ${[...PANEL, ...PAGES].join(', ')}`);
require(PAGES.includes(part) ? './pages.js' : './panel.js');
