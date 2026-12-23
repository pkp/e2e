// U36 claim check, chunk I2 of incid-1223 (2026-12-23): three incidentals rows, on `main`.
//   U36 Rule 3    a file whose name has a space, downloaded                          PART=space
//   U27 Rule 9    the proposed due dates on a site whose `time_zone` is not UTC      PART=zone
//   U36 Rule 16   the dates of the older windows' file lists, same axis              PART=zone
//   U35 3,6,8,11  a refused "OK" in the older form windows: where the reason shows,  PART=windows
//                 how long it stays, and with the window's top scrolled out of sight
// Run per app, one part per call, twice (PROBE_RUN=r1, then r2), under the slot's lock:
//   PART=space|zone|windows PROBE_RUN=r1 PROBE_FEATURE=incid-1223 PROBE_AGENT=ccI2 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U36/I2-1223/check.js
// Files here: lib.js (helpers), space.js, zone.js, windows.js (one per part). No other script is needed and no
// file of an earlier run is read. PART=zone starts servers of its own on ports 17801 to 17804 (ojs), 17811 to
// 17814 (omp), 17821 to 17824 (ops) with a copy of the fleet's config in the output folder, and stops them.
// ZONES=near runs PART=zone on America/Sao_Paulo alone (zone.js says when).
// Each part seeds scratch contexts of its own (tag i23i2). Outputs: outFile('<part>-facts.json') and the
// numbered snapshots <part>-NN-…. No assertions: the script records, the reader judges.
const {forEachApp} = require('../../../probe');

const PART = process.env.PART;
if (!['space', 'zone', 'windows'].includes(PART)) throw new Error('set PART=space, zone or windows');
forEachApp((app) => require(`./${PART}.js`)(app));
