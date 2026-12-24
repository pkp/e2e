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
