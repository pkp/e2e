# Progress, `stable-3_5_0` — the build-out's queue and state

One row per feature, in build order: the pilot, the features whose
screens most others use, then FEATURE-MAP order. Read it with
`docs/process/VERSIONS.md`. A build-out session finishes a row a session
left `in_progress`, or else takes the first pending one (`VERSIONS.md`
"Which row a session takes"). **One at a time: U37, U08, U21, U24 and U49.** After them several
sessions may build at once. Status is pending / in_progress / done
/ absent (3.5 has no such feature) / parked; "Apps" is `main`'s badge
until the feature is built. Finding detail lives in each spec's
register, never here.

Before the first feature, `lines/stable-3_5_0/NOTES.md`: what every
feature meets on 3.5.

The 3.5 suite runs in CI every night and on request, with no hook on the
app repos: a feature's second green is a run on request (`VERSIONS.md`
step 8).

| Row | Feature | Apps | Scenarios | Status | Note |
|---|---|---|---|---|---|
| U26 | Review stage & rounds | OJS OMP | 15 | done | 13 OJS · 14 OMP · 1 OPS (+setup; S1–S12 common, S13 {OMP}, S14 the {OPS} absence, S15 {OJS OMP}). 5🐞+11❓+1✅. Headliner A1. 1 sighting on an existing entry of the private file. Rarely met: 4 states; nothing new to test: 6; No seed: an overdue review, a day-old "Revised Version Uploaded" notice. Built 2026-11-12. |
| U37 | Tasks & discussions | OJS OMP OPS | 12 | done | 11 OJS · 12 OMP · 9 OPS (+setup; S1–S9 common, S10–S11 {OJS OMP}, S12 {OMP}; S4, S8 and S9 state what 3.5 lacks). 0🐞+4❓. Titled "Discussions": no tasks, templates or History. Headliner A12. The faults only 3.5 shows: 1 high and 10 medium, reports owed (ci-triage). Rarely met: 22 states; nothing new to test: 14; No seed: an edit after the hour. `tasks[]` seeds discussions. Built 2026-12-23. |
| U08 | Navigation menus & site chrome | OJS OMP OPS | 13 | done | 12 OJS · 13 OMP · 12 OPS (+setup; S8, the site's own Navigation tab, in each app's solo project; S1–S12 common, S13 {OMP}). 14🐞+5❓. Headliner OPS2. The older menu window and no "Query Parameters", "Home" item, side-menu search or "Content" group. 1 sighting on an existing entry of the private file. Rarely met: 12 states, 5 of them low faults the rules state (3 in the older menu window alone); nothing new to test: 19; No seed: a site with no journal, a principal contact with no name, another theme. Low-confidence: A10 (seen on PostgreSQL only). Built 2026-12-23. |
| U21 | Submission wizard | OJS OMP OPS | 19 | done | 15 OJS · 17 OMP · 17 OPS (+setup; S1–S11, S16, S17 common, S12 {OJS OPS} with OMP's absence, S13 {OJS OMP}, S14 and S18 {OMP}, S15 and S19 {OPS}; OPS has one absence test for S13 and S14). 31🐞+13❓+3✅. Headliner A19. The steps start with "Details"; no plain language summary. The fault only 3.5 shows: 1 medium {OMP} (Rule 7b), report owed (ci-triage). Rarely met: 5 states; nothing new to test: 14; No seed: the site's privacy statement, the start guidance. `users[].categories` seeds a category's editor, on 3.5 alone. Low-confidence: Rule 5b, A32, A33 (read in the code: no 3.5 install on MySQL or MariaDB), A12 (the upgraded state written by SQL). Built 2026-12-23. |
| U24 | Workflow screen & stage access | OJS OMP OPS | 21 | done | 18 OJS · 18 OMP · 13 OPS (+setup; S1, S5–S8, S11, S14, S16–S18, S20 common, S2–S4, S12, S13, S19 {OJS OMP}, S9 {OMP}, S10 and S21 {OPS}, S15 {OJS}). 11🐞+8❓+2✅. Headliner A13. No Done stage: a published submission keeps its stage; no version nodes in the side menu. The faults only 3.5 shows: 2 medium (Rules 3 and 18e), and U40's 1 high on this screen, reports owed (ci-triage). 1 sighting on an existing entry of the private file. Rarely met: 6 states; nothing new to test: 7; No seed: the deletion refused behind its dialog. Low-confidence: none. Built 2026-12-23. |
| U49 | Publish, schedule & versions | OJS OMP OPS | 21 | done | 18 OJS · 15 OMP · 13 OPS (+setup; S1–S7, S9, S10, S19, S21 common, S8, S17, S18 {OJS OMP}, S11–S13 and S20 {OJS}, S14 {OMP} in the solo project, S15 and S16 {OPS}). 10🐞+7❓. Headliner A6. An article is published only in an issue, chosen in a window of its own; a version has a number and no kind. The faults only 3.5 shows: 1 medium (a scheduled article that silently loses its way to publication, Rules 14b and 14c), report owed (ci-triage), `test.fixme` in OJS S12. Rarely met: 3 states; nothing new to test: 11; No seed: none. Low-confidence: none. Built 2026-12-24. |
| U01 | Login & sessions | OJS OMP OPS | 13 | done | 13 OJS · 13 OMP · 13 OPS (+setup; S1–S5 and S7–S13 common, S6 {OJS OMP} with OPS's absence; S10 states what 3.5 lacks; none is serial). 13🐞+4❓. Headliner A2. No "Confirm Access", no limit on failed sign-ins, no audit log. 1 in the private file, verified. Rarely met: 3 states; nothing new to test: 9; No seed: 7, among them a second site administrator, the reset link's clock, an address change, the configuration file's keys. Low-confidence: A15's reach on installs upgraded from 3.5.0-1 or earlier (read in the code), A23's half on a second Site Administrator (one made in the database). Built 2026-12-24. |
| U02 | Registration & account validation | OJS OMP OPS | 8 | done | 8 OJS · 8 OMP · 8 OPS (+setup; S1, S2, S4–S8 common, S3 {OJS OMP} with OPS's absence). 11🐞+3❓. Headliner A6. A password that is too short is refused on that alone; the site's minimum length is on Site Setup › "Settings". Faults only 3.5 shows: none known; A11 (the privacy statement behind the sign-in) is to be driven on `main`. Rarely met: none; nothing new to test: 4; No seed: 10, every journal closed to registration among them. Low-confidence: Rule 2's all-closed state (read in the code: the seeded journal stays open), the cause of the page opening short of the error list (an inference). Built 2026-12-24. |
| U03 | User profile | OJS OMP OPS | | in_progress | Claimed 2026-12-24 (slot 2, first session). |
| U04 | ORCID integration | OJS OMP OPS | | in_progress | Claimed 2026-12-24 (slot 3, first session). |
| U05 | Notifications center & email preferences | OJS OMP OPS | | pending | To drive (seen in U08's build, 2026-12-23): `main`'s A15 shows (`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K1/k1.js`). Seen in U24's build, 2026-12-23: `main`'s OPS3 shows (`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K1/k1.js`, `PART=links`). |
| U06 | User invitations | OJS OMP OPS | | pending |  |
| U07 | Journal identity & about pages | OJS OMP OPS | | pending | Seen in U03's build, 2026-12-24: a journal whose "Privacy Statement" was emptied answers "404 Not Found" at its address (`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K3/k3.js`, part `own`). |
| U09 | Custom pages & blocks | OJS OMP OPS | | pending |  |
| U10 | Appearance & theming | OJS OMP OPS | | pending | To drive (seen in U49's build, 2026-12-24): `main`'s A16 and A22 show, on a version's "Cover Image" (`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K5/k5.js`). |
| U11 | Highlights | OJS OMP OPS | | pending |  |
| U12 | Announcements | OJS OMP OPS | | pending |  |
| U13 | Article landing page & reading | OJS OPS | | pending | To drive (seen in U08's build, 2026-12-23): the XML reader's script fails, "Cannot read properties of undefined (reading 'Queue')"; compare `main`'s OJS9 (`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K3/check.js`). Also the return arrow over a preprint's PDF, spoken as "##article.return##" (`main`'s OPS5; same script). Seen in U49's build, 2026-12-24: `main`'s OPS1 (on OMP and OPS) and A12 show; with "License URL" empty an article's or a preprint's page prints no copyright line though holder and year are filled, a press's prints one (`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K4/k4.js`, `lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K6/k6.js`). |
| U14 | Reader comments & moderation | OJS | | pending | `main` also has 9 OMP and 9 OPS tests for it. |
| U15 | Search | OJS OMP OPS | | pending |  |
| U16 | Categories | OJS OMP OPS | | pending | To drive (seen in U49's build, 2026-12-24): a category's picture whose name has the wrong ending is stored under it; on OPS the "Categories" list of a preprint shows a subcategory without its parent (`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K5/k5.js`). |
| U17 | Sections | OJS OMP OPS | | pending |  |
| U18 | Web feeds | OJS OMP OPS | | pending |  |
| U19 | OAI-PMH | OJS OMP OPS | | pending |  |
| U20 | Search-engine metadata & analytics | OJS OMP OPS | | pending |  |
| U22 | My Submissions (author dashboard) | OJS OMP OPS | | pending | To drive (seen in U08's build, 2026-12-23): the Subscription Manager lands on the access-denied page at sign-in (`main`'s A7; `lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K3/check.js`). Seen in U24's build, 2026-12-23: `main`'s OPS2 shows (`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K5/k5.js`). |
| U23 | Submissions dashboard (editorial) | OJS OMP OPS | | pending |  |
| U25 | Submission stage | OJS OMP OPS | | pending |  |
| U27 | Reviewer assignment & management | OJS OMP | | pending |  |
| U28 | Reviewer's review | OJS OMP | | pending | To drive (seen in U26's build, 2026-11-12): on OMP the reviewer's past-round window "Round 1 Review submitted by you for {title}" heads the book's details "Article Metadata" (`lines/stable-3_5_0/shared/playwright/checks/U26-stable-3_5_0/K3/k3.js`). Seen in U37's build, 2026-12-23: a comment typed on step 3 is lost without a question when the page is left after a discussion was saved there (`main`'s A15; `lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K6/check.js`, `PART=types`); on OMP a reviewer asked on both review stages gets the External Review's form (same script, `PART=press`). Seen in U03's build, 2026-12-24: after a password change in another browser, "Save for Later" and "Submit Review" on an open review turn their spinner, say nothing and store nothing (`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K4/k4.js`, part `stale`). |
| U29 | Review setup & review forms | OJS OMP | | pending |  |
| U30 | Author response to reviews | OJS | | pending |  |
| U31 | Reviewer suggestions | OJS OMP | | pending |  |
| U32 | Copyediting stage | OJS OMP | | pending |  |
| U33 | Production stage | OJS OMP OPS | | pending | Seen in U24's build, 2026-12-23: `main`'s OMP2 shows, the "Catalog Management" notice staying on "Production" after "Unpublish" (the OMP test run). |
| U34 | Editorial decision recording | OJS OMP OPS | | pending | Seen in U03's build, 2026-12-24: after a password change in another browser, "Record Decision" on an open page says "Submission Declined" and that the emails were sent; nothing is recorded or sent (`main`'s U03 A25; `lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K4/k4.js`, part `stale`). |
| U35 | Stage participants | OJS OMP OPS | | pending | To drive (seen in U37's build, 2026-12-23): on OPS "Notification sent to users." did not show after "Notify"; undetermined (`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K5/check.js`, `PART=notify`). Seen in U49's build, 2026-12-23: a Section Editor's "OK" on an assignment's "Permissions" box saves nothing and says nothing (`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K1/k1.js`). Seen in U03's build, 2026-12-24: on OPS the predefined message "Editor Assigned" ends with the server's automated footer, neither signature nor name (compare `main`'s A15; `lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js`, part `sig`). |
| U36 | Submission files | OJS OMP OPS | | pending |  |
| U38 | Submission activity log & notes | OJS OMP OPS | | pending |  |
| U39 | Submission & Publisher Libraries | OJS OMP OPS | | pending |  |
| U40 | Publication metadata | OJS OMP OPS | | pending | To drive (seen in U26's build, 2026-11-12): on OPS a preprint's Author opening the workflow lands on "Title & Abstract", whose request answers 500 and an Error window covers the workflow, on the seeded server and scratch ones, whose section stores no abstract word limit; check first whether a section made on screen does the same (`lines/stable-3_5_0/shared/playwright/checks/U26-stable-3_5_0/K2/k2.js`, `old.js`). The cause, read in the code: `TitleAbstractForm::__construct()` takes `$section->getData('wordCount')` uncast from `api/v1/submissions/SubmissionController.php`; `main` has the `(int)` cast since `12c625bd7e` (pkp/pkp-lib#13227), stable-3_5_0 does not (seen again in the pkp-lib#13993 PR review, 2026-12-08). Seen in U21's build, 2026-12-23, for a Preprint Server Manager too; by the code a new server's own default section stores no limit (`ContextService::afterAddContext()`), so every such server has it. Seen in U24's build, 2026-12-23: the same 500 on "Title & Abstract", now for Author, manager and Moderator, has a ci-triage row (rated high, report owed); text typed on a publication page and not saved is lost unasked when another version or page is chosen, at "Close" and on a reload (`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K4/k4.js`; `lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K3/k3.js`, `PHASES=leave`). |
| U41 | Contributors & affiliations | OJS OMP OPS | | pending | Seen in U03's build, 2026-12-24: an ORCID iD on the profile that is not verified is copied to a new submission's first contributor, shown "(unauthenticated)" (`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js`, part `contrib`). |
| U42 | Citations & references | OJS OMP OPS | | pending |  |
| U43 | Funding | OJS OMP OPS | | pending |  |
| U44 | Identifiers (publisher IDs & URN) | OJS OMP OPS | | pending | Seen in U24's build, 2026-12-23: `main`'s OMP2 shows, "other::urn" on the book page (`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K6/k6.js`, `PHASES=urn`). |
| U45 | DOIs | OJS OMP OPS | | pending | To drive (seen 2026-12-22, in Chromium and Firefox, not on `main`): on Settings › Distribution › "DOIs" › "Registration" with an agency saved, choosing another can draw its boxes twice or leave the saved agency's beside them, and "Save" sends them all, an empty "Username" among them; save Crossref with a depositor and an account, reload, choose "DataCite", then "Crossref" again (`checks/issues/crossref-settings-browser-fills-saved-login/walk.js` reads the first pair for this reason). |
| U46 | Galleys | OJS OPS | | pending |  |
| U47 | Media files | OJS OMP OPS | | pending |  |
| U48 | JATS & Body Text | OJS | | pending |  |
| U50 | Issues | OJS | | pending |  |
| U51 | Subscriptions & open access control | OJS | | pending |  |
| U52 | Payments & APCs | OJS | | pending |  |
| U53 | Users management | OJS OMP OPS | | pending |  |
| U54 | Roles configuration | OJS OMP OPS | | pending | To drive (seen in U08's build, 2026-12-23): the manager role's own window opens, and its "OK" with nothing changed takes the Settings pages from every Journal Manager (`main`'s A11; `lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K5/k5.js`, `PART=roles`). |
| U55 | Notify users (bulk email) | OJS OMP OPS | | pending |  |
| U56 | Emails management | OJS OMP OPS | | pending | To drive (seen in U37's build, 2026-12-23): with French ticked for the interface only, "Edit Template" has no French box, so a changed predefined message keeps its old French text for someone working in French (`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K3/check.js`, `PART=french`). Seen in U03's build, 2026-12-24: a journal's reworded "Change Email Address Invitation" reaches only requests made on that journal's own profile; on a press "Galleys Complete" and "Index Completed" end with the editor's name though a signature is saved (`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K2/k2.js`, part `template`; `lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js`, part `sig`). |
| U57 | Languages & locales | OJS OMP OPS | | pending | Seen in U03's build, 2026-12-24: `main`'s A5 shows, five page script errors each time "Forms" is ticked for a language (`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js`, part `forms`). |
| U58 | Submission intake configuration | OJS OMP OPS | | pending |  |
| U59 | Hosted journals (site admin) | OJS OMP OPS | | pending |  |
| U60 | Site settings | OJS OMP OPS | | pending |  |
| U61 | System administration & jobs | OJS OMP OPS | | pending |  |
| U62 | Plugins management | OJS OMP OPS | | pending |  |
| U63 | Import & export | OJS OMP OPS | | pending |  |
| U64 | Statistics — usage | OJS OMP OPS | | pending |  |
| U65 | Statistics — editorial activity & reports | OJS OMP OPS | | pending |  |
| U66 | Institutions | OJS OMP OPS | | pending |  |
| U67 | Archiving & preservation | OJS | | pending |  |
| U68 | Catalog browse | OMP | | pending |  |
| U69 | Monograph landing page | OMP | | pending | To drive (seen 2026-12-23, `main` guards the spot): a chapter whose only contributor has the role "Author", not "Chapter Author": its page shows no "How to Cite" and the citation addresses answer 500 (`CitationStyleLanguagePlugin::setBookChapterAuthors()`, `array_udiff()` with `$citationData->author` null, line 1045 at `6d955e15e0`; the role was set in the database). To drive (seen in U08's build, 2026-12-23): the PDF page's script error, `main`'s A9; a server error for each file an HTML book file names that nobody uploaded, 404 on `main` (`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K3/check.js`). Also the return arrow over a book's HTML file, spoken as "##monograph.return##" (`main`'s A10; same script). |
| U70 | Catalog management | OMP | | pending | Seen in U49's build, 2026-12-24: `main`'s A6 shows (`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K6/k6.js`). |
| U71 | Internal Review stage | OMP | | pending | Seen in U24's build, 2026-12-23: on a press's Internal Review "Request Revisions" opens the decision page without its window first, for every manager; compare *Review stage & rounds* (`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K5/k5.js`, `PHASES=press`). |
| U72 | Chapters & work type | OMP | | pending |  |
| U73 | Publication formats & proof terms | OMP | | pending |  |
| U74 | ONIX metadata & export | OMP | | pending |  |
| U75 | Preprint relations | OPS | | pending | Seen in U24's build, 2026-12-23: `main`'s A1 and A2 show (`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K4/k4.js`). |
| U76 | The Eidos theme | OJS | | absent | 3.5 ships the default theme only. |
