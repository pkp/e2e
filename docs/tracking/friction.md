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
2026-12-29 · U28 (3.5) · checker K2 (ccK2) · three stretches run again and about ten calls: `cancelReviewer` and the date typing of `ReviewStagePages.js` wait for `main`'s windows on 3.5, and the kit's closing line said parts "not run" that had run · 3.5 forms (`unassignReviewerForm`, two date boxes on one calendar) in the line's page objects, and a line in `claim-check.md` that the kit finds `PART` names only as quoted strings
2026-12-29 · U28 (3.5) · claim checker K1 (ccK1) · one lost part run per app and two extra runs of another part: an `ownServer()` in a time zone west of UTC refuses every seeded role (their start date is still to come there), and the "Issues" filter box finds an issue by "Vol. 3" but not "Vol" or "vol. 3" · a line on role start dates at `ownServer()` in patterns.md "Probe kit", and the U23 footnote v9 phrase rule in patterns.md "UI realities"
2026-12-29 · U28 (3.5) · claim checker K3 (ccK3) · one part run again per app: the Password tab refused a scratch user's current password as "incorrect" because `trySave` of `checks/U03-stable-3_5_0/K4/lib.js` types into boxes cut at 32 characters · a line at `trySave` that a scratch user's boxes need the `maxlength` removal of users.md "Maxlength trap" first
2026-12-29 · U28 (3.5) · claim checker K5 (ccK5) · one lost part run, and `main`'s kept K5 script void on half its lines with exit 0: `tasks[].stage` wants `review` for a press's External Review where every other key says `external`, and the kept script stops on `#reviewerRecommendationId` and `form#cancelReviewForm`, which 3.5 has not · the stage words listed at `tasks[]` itself in scenarios.md (it points to `taskTemplates[]`), and a kept script that exits non-zero when a stretch stopped
2026-12-29 · U28 (3.5) · claim checker K6 (ccK6) · about five minutes of waiting and one run queue restarted: a wait loop on `pgrep -f "bin/probe.js omp .*K6/k6.js"` matched another slot's run of its own K6 (U27) · a line in patterns.md "Probe kit": chain an agent's runs in one background command, or match the feature's folder name as well, never the chunk's name alone
2026-12-29 · U28 (3.5) · probe sec2 · one clean-up call: `ownServer()` left its database, config, cache and files folder behind when `dropdb --force` was refused ("permission denied to terminate process", most likely an autovacuum worker on the fresh copy), and the run ended as FAILED after every line had passed · `close()` in `own-server.js` tries the drop again after a second or two, and removes the files whether or not it succeeds
2026-12-29 · U28 (3.5) · test author OPS (tops) · one red run of S17: `ProfilePage.usernameText()` is documented as "the username, shown as plain text" but returns the whole `#userNameInfo` block, the label "Username" included, so `toHaveText(username)` fails · the locator narrowed to the value, or its comment saying the label is in it
2026-12-29 · U28 (3.5) · test author ojs (tojs) · one red run of S6: `EditFileWindow.cancel()` returned as soon as the window was gone, while the "Edit" link behind it is disabled for another 300 ms, so the next press was lost and the test waited 30 s for a window that never opened · a page object whose window opens from a legacy link waits out `pastLegacyModalCleanup` in its own close, save and cancel (done here for `EditFileWindow`)
2026-12-29 · U28 (3.5) · test author OMP (tomp) · two red runs of S11: footnote s says the round-2 reviewer is added by the "Reassign" entry, which shows only once the round-1 review is confirmed, and the copied `main` test's check for no "Type" reads a label without its colon and could never fail (its monograph was in a series all along) · the recipe's entry checked on screen, and an absence in a copied suite tried against a case that shows the thing before it is trusted
