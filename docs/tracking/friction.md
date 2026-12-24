# Friction — what made an agent's task harder than it needed to be

What cost a screen-driving agent calls, time or retries that a better
brief, doc, kit, seed or fixture would have saved; that agent appends a row
at the end of its task. The housekeeping session folds the rows and
deletes them under MAINTENANCE "The housekeeping session".

One line per entry, appended at the end, in this shape:

`YYYY-MM-DD · U<nn>, sync or issues · <role and agent id> · <what cost you calls, time or retries> · <what would have helped>`

Facts only, the same quarantine as everywhere else (nothing
security-shaped, no credentials).

## Entries
2026-12-24 · U02 · claim checker K2 · the spec carried "mail failure" as code reading for months because the fleet has no failing mail transport; finding a lever took a search through Mailpit and the mailer · a line in harness.md: on the validation variant, saving `"a>b"@mail.test` as the technical support contact makes Mailpit answer 501, which the app sees as a TransportException
2026-12-24 · U02 · claim checker K1 · the td7 drive (minimum password length) failed twice per app: "Save" on Site Setup › Settings sends nothing while "Site Name" is empty, which every fleet starts with · a line in the brief or the spec note td7 pointing at scenarios.md `POST site` (fill a name, save, then `setSite({title: ""})`)
2026-12-24 · U02 · test author OJS (tojs) · one red run: `toBeHidden()` on the Register page's "Reviewing interests" box fails although it is out of sight, because the theme folds its group to no height and clips it · a line in patterns.md pitfall 5: a control inside a group folded by `max-height: 0; overflow: hidden` reads as visible; read the group, or the control with `not.toBeInViewport()`
2026-12-24 · U02 · test author tomp · the existing "error list at the window's top" read is red in some loads under a parallel run (list at 40 px, about one in five on OMP's repeated refusals), which took repeated runs and a probe to tell from a new-step fault · a line in patterns.md: a fragment jump made by an inline script while the page still loads can land short; assert its exact position only where the scenario claims it
2026-12-24 · U01 · claim checker ccK1 (stable-3_5_0) · one extra drive phase and two re-runs: on 3.5 the public header's username is a link, so `main`'s `i07a.js` timed out on three sections, and the Language block's links lack the fleet's port, so pressing one left the server · both facts in `lines/stable-3_5_0/NOTES.md`, and a kit helper that opens a Language link with the port (`withPort()` in the U01 `K1/k1.js`)
2026-12-24 · U01 · claim checker ccK2 (stable-3_5_0) · 15 steps driven again in later runs, most of them after timeouts while both checkers' drives ran at once (load over 30); the "Settings" tab of a site with exactly one journal has no fleet, so the script copies a database and renders the page through the PHP CLI · start the second checker when the first one's long drives are done, or cap parallel drives by load; a one-journal dataset fleet for the version
2026-12-24 · U01 · claim checker ccK3 (stable-3_5_0) · the first OPS drive was stopped and run again after about 15 minutes: `closeMenu()` in `support/menus.js` waits its full 30 s for every row menu on 3.5, and reading who is offered "Login As" opens some 20 menus per viewer · on `stable-3_5_0`, a `closeMenu()` that presses the row's own button again (`fold()` in the U01 `K3/k3.js`)
2026-12-24 · U01 · claim checker ccK4 (stable-3_5_0) · most of the first context went into a server of its own per configuration key (copied database, copied configuration, http and https on one port, a visitor's address that changes), because the kit has none and a key on the fleet would end the other checker's sessions · `ownServer()` of the U01 `K4/lib.js` moved into the probe kit, beside the one in harness.md
2026-12-24 · U01 · verification probe (stable-3_5_0) · one re-run of two apps on `main`: driven side by side with the seeded accounts, they read each other's email from the shared Mailpit; `main` also had no probe server up, so the script had to work around the kit's check · the brief says to run apps one at a time when a check reads mail for a seeded account, and which lines have probe servers up
2026-12-24 · U01 · test author OPS (stable-3_5_0) · one extra run of the suite: a mail count read 2 for 1, because Mailpit's `to:` search matches part of an address and one test address contained the other · a line in `scenarios.md` "Mailpit" saying so, or a mail helper that compares the whole address
2026-12-24 · U01 · test author OJS (stable-3_5_0) · one red S7 in the first run of the copied suite: the Users & Roles search did not wait for its answer, so the row menu opened on the old table closed when the new rows were drawn; and one call lost on the brief's `configs/ojs.config.js`, which finds no test of a version's folder · the wait in `main`'s `UsersRolesMenu.search()` too (done in the version's copy); `lines/<branch>/<app>.config.js` in the run command of the test author's brief for a build-out
