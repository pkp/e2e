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
2026-12-31 · issues · issue reporter lt31i · about 10 min, the walks started twice: `AssignParticipantWindow.root` finds the window by its role list, which arrives by a second request, so a press on `closeControl()` under a slowed network waits past the moment being tested · in `StageParticipantsPages.js`, `root` found by the window's title, or a comment there saying that it resolves only once the people grid has loaded
2026-12-31 · issues · issue reporter lt31l · about 2 min: the fix's unit test (`PKPPageRouterTest`, no separate processes) was run in the checkout with harness.md's command and errored on the absent `config.inc.php` in 16 of 25 tests, fix in and out, then ran at once in a `/tmp` copy with the dataset fleet's config as `config.inc.php` (as lt31h found) · harness.md "Trying a fix" giving the copy as the way for every unit test that builds an `Application`
2026-12-31 · issues · issue reporter ir1231a · one lost walk per app on `main`: `workflowMenuKey=publication_contributors` opens "Contributors" on 3.5, while `main` carries the publication id in the key (`publication_<id>_contributors`) and falls back to "Title & Abstract"; and one lost walk on a site upgraded from 3.3: `RolesTab.openCreate()` waits for "Consider role in masthead list", which that site does not show · a line on the two menu keys in patterns.md "Probe kit" gotchas; `RoleWindow.expectReady()` waiting for the name box instead
2026-12-31 · issues · issue reporter ir1231b · about five calls sorting out which paragraphs of the brief applied: a refresh brief carries the environment, regression and pkp-lib paragraphs whole, their slots filled with the unit's own words ("When two refreshes, worked one after the other … says the unit is a regression"), and the step 5 slot reads "on each line in stable-3_5_0: feature … 3.4 and 3.3: none" · `issue-report.md` rendered per unit kind, the paragraphs of the other kinds left out; and a refresh of an entry whose report covers two entries naming both `Report:` lines
2026-12-31 · flakes · flake diagnostician u28s5 · about 6 calls: the brief asks for the fix verified on `main` and `ore` "when their copy carries the same mechanism", and its line section forbids editing the root's copies, so the same fix went into a patch file and was run on `main` through an in-memory hook · one sentence in the flake brief saying who applies a line fix to `main` and `ore`, and that a patch file is the hand-over
2026-12-31 · U26 · flake diagnostician fl-u26s12 · the brief named `.reports/cfg-mariadb/fleet.json`, which does not exist (only the reset and setup logs), so the line's probe server was found by `probe-servers -- --status` · a brief that names the `mariadb` probe port (18050), or `fleet-prep` writing `fleet.json` on that line
2026-12-31 · U13, U15, U16 · claim checker ccIK2 · about 45 min of waiting: 29 one-part jobs through `bin/par.sh` each queued again for the load limit and the app lock (one held 9 minutes by a fix trial), and the rest finished in about 25 minutes once regrouped as five jobs, one process per app and script · a line in the claim-check brief: on a busy slot, one job per app holding all its parts, not one job per part
