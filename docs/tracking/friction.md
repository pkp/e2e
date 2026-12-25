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
2026-12-25 · U07-stable-3_5_0 · claim checker K2 · `main`'s kept SW2 `mail` died on all three apps, and the chunk script's own mail part on OPS, at the wizard's first step, since the kit's `app.suiteDir` names `main`'s page objects on every line; a new seed and one more run on OPS · `app.suiteDir` (or a new `app.pagesDir`) pointing at `lines/<branch>/apps/<app>/playwright` when `PKP_E2E_LINE` names a version line
2026-12-25 · U07-stable-3_5_0 · claim checker K1 · two restarts of one app's run and two parts driven again: `innerText()` on an element that is absent by design (the Information block on a preprint server, any block on a 404 page) waits 30 s a page, and `page.setDefaultTimeout()`, set to cut that, also cut the kit's 90 s navigations to 12 s · a line in `patterns.md` "Probe kit" › "Gotchas": count before reading an element that may be absent, and set `setDefaultNavigationTimeout(90_000)` beside any `setDefaultTimeout()`
2026-12-25 · U07-stable-3_5_0 · claim checker K4 · `main`'s kept SW2 `masthead` (step `cancel`) and SW3 `team` (step `s9`) stop on OJS and OMP at "Cancel Reviewer": `stable-3_5_0` opens `form#unassignReviewerForm` where they wait for `form#cancelReviewForm`; the entry (A10) needed a part of its own · both scripts waiting for either form, as part `cancel` of `checks/U07-stable-3_5_0/K4/k4.js` does
2026-12-25 · U07-stable-3_5_0 · claim checker K4 · a French-primary scratch context lists its members with no name on its English pages, and it took a read of the app's code to tell a defect from the seed: `users[].givenName` as plain text is stored in the context's primary language alone, while the app itself, when an invitation is accepted, copies the name into the site's primary language too · `UserSeeder` copying the names into the site's primary language, or a line at `givenName` in `scenarios.md`
2026-12-25 · U07-stable-3_5_0 · claim checker K3 · about half an hour of waiting per app for the exclusive lock behind another checker's shared run, for one short part that un-enables every other context (OMP2's "with one, the site's address opens that press"), and each later shared run queued behind it · the chunk plan naming the lines that need the exclusive lock, so one agent runs them before the shared drives start
