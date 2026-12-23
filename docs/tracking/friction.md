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
2026-12-23 · U08 · claim checker K3 (stable-3_5_0) · three trials of the menu-window drag and one stopped kept phase (`search`): the 3.5 menu window is another form than `main`'s, and `hasText: 'About'` also matches the hidden text of every eye button, so the drag took "Announcements" · the 3.5 locators (`#navigationMenuForm`, `#pkpNavAssigned`, exact `.item_title`) in `lines/stable-3_5_0/NOTES.md`
2026-12-23 · U08 · claim checker ccK1 (stable-3_5_0) · two trial runs of the drag phase: nothing says how to drive a jQuery UI sortable (3.5's menu window), whose 250 ms delay and late re-measuring make a straight move miss a visible slot · a line in patterns.md "Locator pitfalls" pointing at `drag()` of `lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K1/lib.js`
2026-12-23 · U08 · claim checker ccK4 (stable-3_5_0) · one stopped OPS phase and three more seeds for A22: opening "Make a Submission" on a preprint server makes a Reader an Author at once, so later reads of that account are another role's, and f-a22 does not say that its script error needs a submission with a reviewer assigned · a line in `docs/process/users.md` that on OPS the wizard's address is visited last with a Reader, and in the claim-check brief that a register entry's crash word names the state it needs
2026-12-23 · U08 · claim checker K2 (stable-3_5_0) · two trial rounds of the item window: every box there carries `aria-invalid="false"`, so a check for the attribute marked them all, and the browser's back button first steps through the Settings tabs' own addresses with the window still open, so one press proves nothing about leaving · two lines in `lines/stable-3_5_0/NOTES.md`: a legacy box is marked only by `aria-invalid="true"` or the "error" class, and going back is pressed until the page changes
2026-12-23 · U08 · claim checker ccK5 (stable-3_5_0) · the OMP `roles` part run again: "OK" in the manager role's own window shut the signed-in manager out of Settings, so the five steps after it failed, and U54 A11 names that trap for the Editor's role alone; `[role="status"]:has-text("Saved")` also matched "The form was not saved…", so a refused save read as saved · a line in patterns.md "Locator pitfalls": match the settings forms' "Saved" as a whole string, and press "OK" in one's own role window only as the last step on a journal of its own
2026-12-23 · U08 · test author tomp (stable-3_5_0) · one run of S10 that hung to the four-minute test timeout: the book page's "PDF" link has an icon glyph at the front of its accessible name, so a whole-name match never finds it, and the press's PDF page has another bar than a journal's · a line in patterns.md "Locator pitfalls": the public pages' download links (`a.cmp_download_link`, `a.obj_galley_link`) are matched by class and text, never by an anchored role name
2026-12-23 · U08 · test author tops (stable-3_5_0) · one run of S10 that hung to the four-minute test timeout on the preprint page's "PDF" link, whose accessible name starts with an icon glyph: the OJS and OMP authors lost a run to the same link, and `screen-notes.md` named it only after the first of them had finished · a line in patterns.md "Locator pitfalls" (a public page's file link is found by its text, `a.obj_galley_link`, never by an anchored role name), or a reader for it in the shared `PublicChrome`
