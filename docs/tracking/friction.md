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
2026-12-29 · U19, sync or issues · claim checker ccSW19 (drift sweep) · The kept checks of U19 (some two hours of runs for two rounds on three apps) got the campaign fleet at 06:54 and lost it again to other checkers' runs and a fix trial from 07:18, so OJS's K1 to K4 and nearly every second round were not run; the checks could not move to the sweep's own dataset fleet, because they build the repository id from the database name and answer "Identifier is not in a valid format" there (a preload that maps the id got two of them through) · The kept checks reading the repository id from Identify, so that a sweep can run them on its own dataset fleet from the start; the K scripts' `raw-*.xml` files named with `PROBE_RUN`, since a second run overwrites the first's
2026-12-29 · U27 (3.5) · claim checker ccK1 · an OMP pilot run and one OJS part (about 10 min of 20 s waits) driven again: OMP's 3.5 `ReviewStagePages.js` has no `pickDate`, and a sweep that pressed the "Reviewers" rows by index lost them, because the rows change places after a save and Escape on an open row menu closes the workflow window · the window helpers of the two `ReviewStagePages.js` in one shared page object, and a line in patterns.md "Probe kit": a table row is found again by its text before every press
2026-12-29 · U27 (3.5) · claim checker ccK2 · two OMP parts and one OJS part driven again (about 12 min): the seed refused `customRoles` with `stages: ['externalReview']` on both apps (the key is `review`, on a press too), and the OMP `ContributorPages.js` exports `ContributorsScreen` with `fillPersonFields` where the OJS file has `ContributorsPanel` with `fillPerson` · the stage words of `customRoles` per app in `docs/process/scenarios.md`, and one class name in both page objects
2026-12-29 · U27 (3.5) · claim checker ccK3 · the reruns of `main`'s kept `U27/I28/i28.js` and `U27/I29/i29.js` gave almost nothing on 3.5 (they wait for the public-visibility box and the "Review Details:" window, which this version does not have), so the Edit window's ways out and the typed dates were scripted anew (about 25 min of drives) · the version's first run marking a kept script "needs main's window" from its locators, so the brief does not count it as a run
2026-12-29 · U27 (3.5) · claim checker ccK6 · about 15 min of an idle fleet: a second run chained behind the first with `pgrep -f "ccK6/run.sh ojs s1"` waited on another slot's checker of the same name · a kit way to chain two runs (`PROBE_RUN=s1,s2`), or a line in patterns.md that a wait on a process must name the slot's own full path
2026-12-29 · U27 (3.5) · claim checker ccK5 · one leg on each app scripted twice and a run more for it: the page helper listed the reviewer's buttons by their text only, so "Save and continue", "Save for Later" and "Submit Review" on a closed request read as live until a press timed out after 30 s on a greyed button · the kit's `screen()` recording each visible button with its disabled state, so a snapshot answers whether a control can be pressed
2026-12-29 · U27 (3.5) · test author tojs · one failed run of four scenarios (about 3 min): footnote s has S6 upload its two files after the reviewer is seeded, and such a request is given neither, so "the files are ticked as before" had nothing ticked; and the "Locate a Reviewer" search box, which sends nothing on a `fill()` · the footnote naming `reviewRounds[].files[]` for S6, and a line in patterns.md that the ListPanel "Search" box searches on keyup alone
2026-12-29 · U27 (3.5) · test author tomp · about 400 lines of review-window helpers written in the OMP page object and then deleted (no run lost): the shared `ReadReviewWindow` appeared in the clone while the OMP author, briefed at the same time, was writing its own · when two authors are briefed together on one window, name in both briefs the shared class to come and who writes it
