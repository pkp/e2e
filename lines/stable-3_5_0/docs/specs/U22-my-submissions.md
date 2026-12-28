---
name: my-submissions
status: verified
---

# My Submissions (author dashboard)

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

My Submissions is the author's home in the editorial backend. It is one
list, per journal, of every submission the signed-in account is an author
on: drafts still being written, submissions under editorial consideration,
and finished ones, whether published or declined. From here the author sees
where each submission stands and answers what the journal asks of them, such
as finishing an incomplete draft or submitting requested revisions. The
author can also delete drafts they have abandoned, and open any submitted
submission's workflow to follow it in detail. The list is the author's way
into the workflow. Everything behind the "View" action, meaning the workflow
screen itself with its stages and panels, belongs to *Workflow screen &
stage access* and the stage features. The editorial team's own submission
lists are a separate feature (*Submissions dashboard*), and a reviewer's
assignment list is a third. This spec covers only the author-facing list.

## Actors & permissions

**The author** below means a signed-in account holding the journal's Author
role or another role whose permission level on Settings › Users & Roles ›
"Roles" is "Author": Translator {OJS OMP}, Volume editor and Chapter Author
{OMP}. The list is personal and per-journal: it shows only submissions in
this journal on which this account is assigned as an author. A **draft**,
also called an *incomplete submission*, counts from the moment it is started
(see *[Submission wizard](U21-submission-wizard.md)*). Holding other roles
alongside Author changes nothing here. A Journal Manager who also authors
sees their authored submissions on this list like any author. The
exceptions follow the account's roles:
- the Filters panel (Rule 5);
- the deletion of a draft on a preprint server (Rule 9b);
- two addresses, the old author-dashboard link (Rule 3) and the
  submission's My Submissions address (Rule 8). They open another author's
  submission for some accounts that also hold an editorial role.

What a row *offers* depends on the submission's state (Rules 6–8), not on
the author's other roles.

| Action | Who may — and when |
|--------|--------------------|
| **Open My Submissions** | • the author: from the sidebar menu group or by its direct address<br>• any signed-in user *without* such a role typing the address: the access-denied page <sup>a</sup> |
| **See a submission listed** | • the author: their own submissions only, in every state (draft, under consideration, scheduled, published, declined) <sup>b</sup> |
| **Open a submission's workflow ("View")** | • the author: any of their submitted submissions. A draft has no "View" until it is submitted (Rule 6) <sup>e</sup> |
| **Re-enter a draft ("Complete submission")** | • the author: their own drafts (Rule 6) <sup>f</sup> |
| **Submit revisions from the list** | • the author: while the submission's current review round awaits their revisions (Rule 7) {OJS OMP} <sup>g</sup> |
| **Delete incomplete submissions** | • the author: their own drafts only. A submitted submission can never be deleted here (Rule 9a). On a preprint server deletion is offered, but confirming fails unless the author is also a Preprint Server Manager ⚠ [OPS2](#ops2) <sup>i</sup> |

## Fields & validation

N/A. The list collects no data. Its search box and Filters panel are shared
by all submission lists and are owned by *Submissions dashboard*. The
revision upload it can open is owned by *[Review stage & rounds](U26-review-stage-and-rounds.md#revisions)*.

## Rules & state

1. **Where it lives.** The backend sidebar shows a **"My Submissions as
   Author"** menu group to every author (as defined under Actors). Its
   entries are the list's *views*: named slices of the author's submissions,
   each with a live count badge. Choosing one opens the list filtered to
   that view. The page heading names the current view with its total, for
   example "Active submissions (2)". While the journal accepts submissions, the group's last
   line is "Start A New Submission", which opens the submission wizard
   (owned by *[Submission wizard](U21-submission-wizard.md#ways-in)*). For
   an account that also has the "Editor Dashboard" group, that group holds
   the line instead. <sup>a</sup> <sup>v1</sup>
2. **The views.** Which views exist depends on the app. A preprint server
   has no review stage, so it has fewer: <sup>b</sup>

   | View | OJS | OMP | OPS |
   |------|:---:|:---:|:---:|
   | Active submissions | ✓ | ✓ | ✓ |
   | Revisions requested | ✓ | ✓ | — |
   | Revisions submitted | ✓ | ✓ | — |
   | Incomplete submissions | ✓ | ✓ | — ⚠ [OPS1](#ops1) |
   | Scheduled for publication | ✓ | ✓ | ✓ |
   | Published | ✓ | ✓ | ✓ |
   | Declined | ✓ | ✓ | ✓ |

   "Active submissions" holds every submission still awaiting an outcome,
   drafts included. The other views slice by what happened: revisions asked
   for or delivered, not yet finished, scheduled for publication,
   published, or declined. One submission can appear in several views. On
   a journal a submission is scheduled by publishing it into an issue not
   yet published (Rule 7d). On a press or preprint server it is scheduled
   by a future "Date Published" (the press's Catalog Entry page) or "Date
   Posted" (the preprint server's Preprint Entry page), saved before
   "Publish" or "Post" is pressed
   ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
   Rule 6). Its row then sits under "Scheduled for publication" and no
   longer under "Active submissions", with the "Scheduled" bubble. Its
   Editorial Activity cell depends on the stage it was scheduled from
   (Rules 7c, 7e). <sup>v2</sup>
3. <a id="landing"></a> **Landing.** An author who holds no other role in
   the journal, or only the Reader role beside it, lands on My Submissions
   after signing in on the journal's own login page. On a multi-journal
   site, the site-wide login page leads to the site index instead. On a site
   with one enabled journal it leads to that journal's home page. The
   editorial roles (Journal Manager, Section Editor, Assistant)
   and the Reviewer role take precedence: an account holding one of those
   lands on that role's list instead, meaning the Dashboard or the reviewer
   dashboard. An account holding both an editorial role and Reviewer lands
   on the Dashboard. A Site Administrator lands by the roles they hold in
   this journal, like any other account: with only Author there, on My
   Submissions; with only Reader, on the journal's home page. Any account
   holding a single Reader-level role and nothing else lands on the
   journal's home page too, as does one holding no role in the journal. A
   Reader-level role is the Reader role or a role whose permission level on
   Settings › Users & Roles › "Roles" is "Reader". An account holding two
   Reader-level roles and nothing else lands on the access-denied page
   instead ⚠ [A7](#a7) <sup>v9</sup>. Whoever holds Author keeps the author group in
   the sidebar. On another role's list it is folded: pressing it shows its
   views, and pressing a view opens My Submissions. The retired
   submission-list address from older versions
   (`{journal path}/submissions`) forwards the same way for an account
   holding Author, an editorial role or Reviewer, and for a Site Administrator. Any other
   account, one holding only Reader-level roles or no role in the
   journal, gets the access-denied page at that address.

   An old bookmarked author-dashboard link for a specific submission
   (the address itself: [→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses))
   leads, depending on who follows it:
   - the submission's own author: to My Submissions with that
     submission's workflow panel already open;
   - another author, or a Section Editor who also holds Author and is not
     assigned to the submission: to an access-denied page reading "You don't
     currently have access to that stage of the workflow.";
   - an account without the Author role: to an access-denied page reading
     "You do not currently have sufficient privileges to view the
     submission. Please edit your profile to ensure that you have been
     granted the appropriate roles under "Register As".";
   - a Journal Manager, Editor or Production editor who also holds Author,
     or a Section Editor who does and is assigned to the submission: to
     their own My Submissions with that submission's workflow panel
     open, though they are not its author; while the submission is in
     Review (External Review on a press) an "Error" window sits over the
     panel ([→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses)).

   The same forward works for the author's link to a still-incomplete
   draft. It opens a workflow panel the list itself never offers for a
   draft, and the panel's "Title & Abstract", "Metadata" and "References"
   pages answer with an "Error" dialog ⚠ [A5](#a5). <sup>c</sup>
4. **The row.** The columns are **ID** (sortable), **Submissions** (the
   authors-and-title line), **Stage**, **Editorial Activity** (Rules 6–8),
   and **Actions**. The Stage column shows, in a colored bubble, the
   submission's current stage ("Submission", the review stage with its
   round such as "Review (Round 1)", on a press "Internal Review (Round 1)"
   or "External Review (Round 1)", "Copyediting", "Production") or its
   outcome ("Scheduled", "Published", "Declined"). A draft's bubble
   reads "Incomplete", except on a preprint server, where it reads
   "Production" [OPS1](#ops1). Sorting, paging and the empty view
   ("No Items") are the shared table behavior of *Submissions dashboard*.
   This list uses them unchanged. <sup>d</sup>
5. **Search and filters.** The search box above the list finds the author's
   own submissions within the current view. When several words are typed, a
   submission is listed if any one of them matches, so two titles that share
   a word both stay on the list. <sup>v4</sup> While a search or a filter is
   on, the heading keeps the view's name, and its number becomes the count
   of submissions found: "Active submissions (3)" turns into "Active
   submissions (1)". The view's badge in the sidebar keeps the whole view's
   count.

   The "Filters" button opens the journal's filter panel, which offers up to
   four filters:
   - section {OJS OPS}, only when the journal has more than one section,
     inactive sections and sections restricted to editors counted (see
     *[Sections](U17-sections.md)*). The filter lists every section,
     including those two kinds, and choosing one narrows the list to the
     author's submissions in that section. A press offers no series filter
     here, however many series it has ⚠ [OMP1](#omp1);
   - categories, only when any exist;
   - issues {OJS}, always. An author finds only published issues in it
     ⚠ [OJS1](#ojs1), so on a journal with no published issue the
     field is there and finds nothing <sup>v3</sup>;
   - days since last activity, always.

   The editors' "Assigned To Editor" filter ("Assigned to Moderator" on a
   preprint server {OPS}) follows the account's roles, not the page. An
   author-only account never sees it, but a Journal Manager, Editor,
   Production editor or Site Administrator who also authors finds it on
   their own list too ⚠ [A4](#a4). Both controls are shared with
   *Submissions dashboard*. <sup>j</sup>
6. **Drafts vs submitted.** A submitted submission's Actions cell offers
   **"View"**, which opens the workflow (Rule 8). A draft's Actions cell is
   empty: no "View", no button at all. Its Editorial Activity cell instead
   carries **"Complete submission"**, which reopens the submission wizard.
   A draft put aside with "Save for Later" reopens at the furthest step it
   had reached by then. A draft never saved that way reopens at the first
   step, "Details": a step the author merely continued past is not
   remembered (*[Submission wizard](U21-submission-wizard.md)*).
   <sup>e</sup> <sup>f</sup> <sup>v5</sup>
7. **The Editorial Activity cell** tells the author what is happening, and
   what is asked of them, without opening the workflow: <sup>f</sup>
   - 7a. **Revision requested** {OJS OMP}: while the current review round
     awaits the author's revisions, whether for this round or for a new one,
     the cell shows "Revision requested" with a **"Submit revisions"**
     button. Pressing it opens the upload dialog directly. The dialog has
     three steps, "Upload File", "Review Details" and "Confirm", and no title
     of its own. The file lands in that round's revisions, exactly as if it
     had been uploaded on the workflow's review stage
     ([→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions)).
     A new file counts as delivered as soon as it is attached in the first
     step. The submission then leaves "Revisions requested", and its
     activity cell shows the review progress counter (7b), not a "revisions
     submitted" message. Where the submission is listed next depends on
     what was asked and delivered:
     - revisions for the same round: under "Revisions submitted";
     - revisions toward a new round: under "Active submissions" only;
     - a new version of a file already uploaded, sent when the editor has
       requested revisions a second time: the cell shows the counter too,
       but the submission stays under "Revisions requested".

     Leaving the dialog before its last step does one of three things:
     - with nothing attached, it changes nothing;
     - with a file attached, "Close", or Escape on the first step, keeps the
       file, and the submission has moved as above. On the first step the
       browser asks a question before the dialog closes
       (*[Review stage & rounds](U26-review-stage-and-rounds.md)*, "Side
       effects"); "OK" keeps the file all the same;
     - with a file attached, "Cancel" removes the file, yet the submission
       stays listed under "Revisions submitted" ⚠ [A10](#a10).
       <sup>g</sup> <sup>v6</sup>
   - 7b. **Under review, nothing asked** {OJS OMP}: the cell shows the
     review progress counter, "Review update {completed}/{total}": the
     current round's submitted reviews, confirmed by an editor or not, over
     its reviewers, a declined or cancelled request not counted
     ⚠ [A1](#a1). A round with no reviewer yet reads "Review update 0/0".
     Each *open* review adds its reviewer's avatar to a "Reviewers
     assigned:" row as soon as the reviewer submits it; an editor's
     confirmation ("Read Review" › "Confirm") changes nothing here. The
     avatar's popover names the reviewer and the review type. An open review
     not yet submitted, and other review types, never show a reviewer here
     ([→ reading reviews as the author](U26-review-stage-and-rounds.md#author-read-review)).
     In a press's External Review the counter and the avatars also take in
     the Internal Review round of the same number {OMP} ⚠ [OMP2](#omp2).
     <sup>h</sup> <sup>v7</sup>
   - 7c. **Copyediting** {OJS OMP}: "Copyedited Files Uploaded: {count}",
     counting the workflow's "Copyedited Files" list, shown even at 0. A
     submission scheduled or published straight from Copyediting keeps this
     reading. <sup>f</sup> <sup>v2</sup>
   - 7d. **Scheduled into an issue from Production** {OJS}: "To be published
     in issue {issue}". <sup>f</sup> <sup>v2</sup>
   - 7e. Otherwise the cell is empty. In particular it is empty while a new
     submission awaits the editorial team's first move, for a submission
     published from Production, and, on a press or preprint server, for one
     scheduled from Production. One exception: a submission declined during
     review keeps showing the review counter, and any "Reviewers assigned:"
     avatars, in its row ⚠ [A2](#a2). <sup>f</sup> <sup>v2</sup>
8. **"View" opens the workflow in place.** The workflow opens as a panel
   over the list. The page address records the open submission and the
   selected entry of the workflow's left-hand menu (for example "Review"),
   so the open state can be bookmarked or shared. This is the submission's
   My Submissions address. Closing the panel with
   "Close" returns to the list at the exact address it left. The browser's
   Back button, with the panel open or not, leaves the list: it goes to the
   page opened before My Submissions, whatever views were opened in the
   sidebar since
   ([→ deep links](U24-workflow-screen-and-stage-access.md#deep-link)).
   The panel's contents are
   [→ the workflow screen](U24-workflow-screen-and-stage-access.md#workflow-entry)
   and the stage features
   ([submission stage](U25-submission-stage.md#author-view),
   [review stage](U26-review-stage-and-rounds.md#author-view)).

   An author who types that address for a submission they are not an author
   of gets an empty panel under an "Error" window, "The current role does not have
   access to this operation." A Journal Manager who also holds Author gets
   the submission's panel over their own My Submissions, as with the old
   author-dashboard link (Rule 3;
   [→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses)).
   <sup>e</sup>
9. **Deleting drafts.** "More Actions" (the "…" button above the list)
   offers **"Delete Incomplete Submissions"**. The selection behavior is
   shared with the editorial list (*Submissions dashboard*); here every
   author gets it, over their own drafts. <sup>i</sup> <sup>v8</sup>
   - 9a. **Selecting.** The entry is grayed out while the current page of
     the list has no draft rows. Choosing it puts the list in selection
     mode: a checkbox appears on each draft row (only drafts; submitted rows
     get none), with **"Delete Incomplete Submissions"** and **"Cancel"**
     buttons above. The delete button stays disabled until something is
     selected.
   - 9b. **Confirming.** Pressing the delete button opens the "Confirm
     Delete of Incomplete Submissions" dialog ("Are you sure you want to
     delete the selected items? This action cannot be undone…") with
     **"Confirm"** and **"Cancel"** buttons. Confirm deletes the selected
     drafts permanently. When that empties the last page of a longer list,
     the author is left on the empty page ⚠ [A11](#a11). On a preprint
     server the same flow is offered end to end, but confirming fails with
     an error dialog and the draft survives, unless the author is also a
     Preprint Server Manager ⚠ [OPS2](#ops2).
   - 9c. **A ticked draft that is gone.** When one of the ticked drafts was
     deleted elsewhere meanwhile, or submitted {OJS OMP}, "Confirm" answers
     with an "Error" window, "The requested resource was not found.", and
     deletes none of the ticked drafts. The list then refreshes with nothing
     ticked.
   - 9d. **Leaving selection mode.** Cancel, in the dialog or above the
     list, leaves selection mode and deletes nothing. The dialog's Cancel
     also drops the ticks, as does changing the view, the search, the
     filters or the sorting, or reloading the page. The "Cancel" above the
     list keeps them: entering selection mode again on the same view shows
     the same drafts still ticked ⚠ [A9](#a9).
   - 9e. **What leaves the ticks alone.** Escape, or a press beside the
     dialog, only closes the dialog: the list is still in selection mode and
     the drafts are still ticked. Opening and closing a submission's panel,
     going to another page of the list, and pressing the sidebar entry of
     the view already open keep both too.
10. **Counts stay current.** After anything done from this screen that
    changes them, for example deleting drafts or submitting revisions, the
    heading's total and the rows update at once, and the sidebar view badges
    within about five seconds, all without a reload. A change someone else
    makes meanwhile, for example an editor removing a copyedited file
    (Rule 7c), shows the next time the list loads: when the author opens
    another view, searches, sorts, applies filters, closes a workflow panel
    or reloads the page. Until then the row keeps its old reading. Pressing
    the sidebar entry of the view already open does not refresh the list,
    nor does closing the "Filters" panel without applying. <sup>e</sup>

## Side effects

- Deleting incomplete submissions removes them permanently. There is no
  email and no undo. They vanish from every view, and a bookmarked link back
  into a deleted draft's wizard shows "404 Not Found". What the
  draft's other old addresses show is in
  *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*,
  Rules 3 and 19. <sup>i</sup>
- "Submit revisions" has the same side effects as uploading revisions on the
  review stage. Those belong to *[Review stage & rounds](U26-review-stage-and-rounds.md#revisions)*.
- The list itself sends nothing and logs nothing. It only shows information
  and opens other screens.

## Settings that modify behavior

None found on the list itself. The "Start A New Submission" line of the
menu group and the setting that closes the journal to submissions belong to
*[Submission wizard](U21-submission-wizard.md)* (see "Settings that modify
behavior" there).

## Cross-feature interactions

- *[Submission wizard](U21-submission-wizard.md)* creates the drafts and
  submissions this list shows. "Complete submission" and draft deletion act
  on its drafts. "Start A New Submission" is the last line of this list's
  menu group (Rule 1).
- *[Submissions dashboard](U23-submissions-dashboard.md)* (the editorial
  lists) owns the shared
  list behavior this feature uses: the table (sorting, paging, empty state),
  search, the Filters panel, and the incomplete-submissions selection mode.
  This spec owns only their author-facing configuration.
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#workflow-entry)*
  owns everything behind "View". This spec owns only the entry route.
- *[Submission stage](U25-submission-stage.md#author-view)* and
  *[Review stage & rounds](U26-review-stage-and-rounds.md#author-view)* own
  the stage states this list's Stage and Editorial Activity cells report,
  and the review anonymity rules that gate Rule 7b.

## Canonical scenarios

Scenario 1 runs on the seeded journal as a ready account holding only the
Author role, with scratch submissions; scenarios 2, 4 and 5 run on
scratch journals of their own with throwaway accounts, and scenario 3 with
throwaway accounts, on the seeded journal where its issues are needed {OJS}
and on a scratch journal otherwise. The accounts, the submissions' titles,
the mail catcher's address and the tooling recipe are in each scenario's
footnote.

1. **Track and open a submission**

   Given: an account holding only the Author role, with one submitted
   submission on the seeded journal, on the journal's login page.
   <sup>s1</sup>

   - **The journal's login page**: sign in: you land on My Submissions in
     the "Active submissions" view, and the sidebar shows the "My
     Submissions as Author" group (Rules 1, 3).
   - **The retired submission-list address**: open
     `{journal path}/submissions`: it forwards to the same list (Rule 3).
   - **The row**: shows the submission's ID, its authors and title, and its
     current stage in a bubble; its Editorial Activity cell is empty, the
     submission awaiting the editorial team's first move (Rules 4, 7e).
   - **"View"**: press it: the submission's workflow opens as a panel over
     the list, and the page address now records which submission is open
     (Rule 8).
   - **Closing the panel**: press "Close": the list is back, at the exact
     address it left (Rule 8).
   - **The browser's Back button**: open your profile ("Edit Profile"
     under your initials in the header), then the list's address
     `{journal path}/dashboard/mySubmissions`. Open "Declined" in the
     sidebar, then "Active submissions"; press "View" on the submission's
     row, then the browser's Back button: the panel is gone and the Profile
     page, opened before the list, is back (Rule 8).
   - **The old author-dashboard link**: open
     `{journal path}/authorDashboard/submission/{id}` with the
     submission's ID: My Submissions opens with that submission's workflow
     panel already open (Rule 3).
   - **The same link in a second author's browser**: a second account
     holding only the Author role, signed in, opens it: an access-denied
     page reading "You don't currently have access to that stage of the
     workflow." (Rule 3).
   - **The same link for an account without the Author role**: a Journal
     Manager who does not author, signed in, opens it: an access-denied
     page reading "You do not currently have sufficient privileges to view
     the submission. Please edit your profile to ensure that you have been
     granted the appropriate roles under "Register As"." (Rule 3).
   - **Control**: a signed-in account holding no Author role, a Journal
     Manager who does not author, types the list's address
     `{journal path}/dashboard/mySubmissions`: the access-denied page
     (Actors row 1).

2. **Resume and clean up drafts**

   Given: an account holding only the Author role on a scratch journal,
   with two drafts, the first saved on the "Contributors" step with "Save
   for Later", the second never saved that way; a third draft that lacks
   nothing but its "Submit" {OJS OMP}; and one submitted submission. On a
   preprint server also an account holding the Author and Preprint Server
   Manager roles, with a draft of its own {OPS}. <sup>s2</sup>

   - **"Incomplete submissions"**: open the view: it lists the drafts and
     not the submitted submission. On a preprint server the drafts sit
     under "Active submissions" instead [OPS1](#ops1). Each draft row shows
     the "Incomplete" stage bubble ("Production" on a preprint server
     [OPS1](#ops1)), offers "Complete submission", and has no "View"
     (Rules 2, 4, 6).
   - **"Complete submission" on the first draft**: press it: the
     submission wizard reopens at "Contributors", the step it was saved on
     (Rule 6). Return to the list.
   - **"Complete submission" on the second draft**: press it: the wizard
     reopens at its first step, "Details" (Rule 6). Note the address it
     opens at, and return to the list.
   - **"Active submissions"**: switch to it: draft and submitted rows sit
     together, the drafts listed here as well as under "Incomplete
     submissions", one submission appearing in several views (Rule 2).
   - **"More Actions" → "Delete Incomplete Submissions"**: choose it: a
     checkbox appears on each draft row and none on the submitted row
     (Rule 9a). Tick the second draft's checkbox.
   - **What keeps the tick**: press "Delete Incomplete Submissions" above
     the list, then Escape in the "Confirm Delete of Incomplete
     Submissions" dialog: the dialog closes, the checkboxes are still there
     and the second draft is still ticked. Press "View" on the submitted
     row and "Close" in the panel, then "Active submissions" in the
     sidebar: after each, the draft is still ticked (Rule 9e).
   - **What drops the tick**: press the "ID" column heading: the checkboxes
     are gone. Choose "More Actions" → "Delete Incomplete Submissions"
     again: no draft is ticked. Tick the second draft and reload the page:
     the checkboxes are gone; choose the entry again: no draft is ticked
     (Rule 9d).
   - **A ticked draft submitted meanwhile** {OJS OMP}: tick the second and
     the third draft. In a second browser tab the same author presses
     "Complete submission" on the third draft, then "Continue" until
     "Review", then "Submit", and confirms. Back in the first tab, press
     "Delete Incomplete Submissions" above the list, then "Confirm": an
     "Error" window reads "The requested resource was not found." Close it:
     both submissions are still listed, the third now offering "View", and
     nothing is ticked (Rules 6, 9c).
   - **"Delete Incomplete Submissions", then "Confirm"**: reload the page,
     choose "More Actions" → "Delete Incomplete Submissions" and tick the
     second draft alone. Press the button above the list, then "Confirm" in
     the dialog: the draft is gone at once, and the sidebar counts drop
     within about five seconds, without a reload (Rules 9b, 10). On a
     preprint server the confirm step fails instead: an error dialog
     reports that the deletion is not permitted, and the draft stays
     [OPS2](#ops2).
   - **The deleted draft** {OJS OMP}: it is listed under neither "Active
     submissions" nor "Incomplete submissions", nothing on the list offers
     to restore it, and no email about it arrives in the author's mailbox
     (Side effects).
   - **Its wizard address** {OJS OMP}: open the address noted above: it
     shows "404 Not Found" (Side effects).
   - **A Preprint Server Manager who also authors** {OPS}: signed in as
     that account, open "Active submissions" under "My Submissions as
     Author", choose "More Actions" → "Delete Incomplete Submissions", tick
     the account's own draft, press the button above the list, then
     "Confirm": the draft is gone (Rule 9b).
   - **Control**: the submitted row had no checkbox and is still listed
     after the delete: a submitted submission is never deleted here
     (Actors row 6, Rule 9a).

3. **Browse the views and search**

   Given: an account holding only the Author role with two published
   submissions, "Quokka habitat survey", published from Production, and
   "Lichen growth record", published from Copyediting (on a preprint server
   from Production too), one declined at the Submission stage, one in
   Copyediting {OJS OMP}, one scheduled into an issue from Production {OJS}
   and one at Production {OMP OPS}, beside another author's submitted
   submission on the same journal, which on a press holds no categories
   {OMP}, no two of the titles sharing a word, and the press's Press Manager
   (the preprint server's Preprint Server Manager) {OMP OPS}.
   <sup>s3</sup>

   - **The sidebar's view entries**: walk them: each opens the list under
     that view's heading with its count, and the entry's badge carries the
     same number (Rules 1, 2).
   - **"Active submissions"** {OJS OMP}: the submission in Copyediting is
     listed here, its Editorial Activity cell reading "Copyedited Files
     Uploaded: 0" (Rules 2, 7c).
   - **"Scheduled for publication"** {OJS}: the submission scheduled into
     an issue is listed here, its Editorial Activity cell reading "To be
     published in issue {issue}" (Rules 2, 7d).
   - **"Published"**: the two published submissions are listed here
     (Rule 2). The Editorial Activity cell of "Quokka habitat survey" is
     empty (Rule 7e); that of "Lichen growth record" reads "Copyedited Files
     Uploaded: 0" (Rule 7c), on a preprint server it is empty too.
   - **"Declined"**: the declined submission is listed here with its
     "Declined" stage bubble and an empty Editorial Activity cell (Rules 2,
     4, 7e).
   - **A view holding nothing**: open one none of the seeded submissions
     falls under (the footnote names one per app): it shows "No Items"
     (Rule 4).
   - **The search box on "Published"**: type Quokka habitat survey: the
     list narrows to that submission alone, and the heading count follows,
     "Published (1)", while the badge beside "Published" in the sidebar
     still reads 2 (Rule 5).
   - **One word of each title**: type habitat Lichen in its place: both
     submissions are listed, "Published (2)", each matching one of the two
     words (Rule 5).
   - **"Filters"**: press it: on the journal, which has more than one
     section and has categories, the panel offers the
     days-since-last-activity, section, categories and issue filters
     {OJS}; on the preprint server, which has one section and no
     categories, the days-since-last-activity filter alone {OPS} (a
     press: the next bullet). "Assigned To Editor" ("Assigned to
     Moderator" on a preprint server) is not among them (Rule 5).
   - **"Filters" on a press** {OMP}: the same panel offers "Days since last
     activity" alone: no section, series, issue or categories filter
     (Rule 5) [OMP1](#omp1).
   - **The author's mailbox**: no email has arrived through any of the
     above: the list sends nothing (Side effects).
   - **The submission at Production** {OMP OPS}: under "Active
     submissions" the author's submission at Production is listed with
     the "Production" stage bubble (Rules 2, 4).
   - **The Press Manager schedules it** {OMP OPS}: the Press Manager (on
     a preprint server, the Preprint Server Manager) opens the
     submission's workflow from the Dashboard, types 2030-01-01 in "Date
     Published" on its
     Catalog Entry page ("Date Posted" on its Preprint Entry page),
     presses "Save", then presses "Publish" ("Post") and confirms in the
     window that opens
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     Rule 6).
   - **"Scheduled for publication" after the future date** {OMP OPS}: the
     author reloads My Submissions: the submission is listed under
     "Scheduled for publication" with the "Scheduled" stage bubble and an
     empty Editorial Activity cell, and "Active submissions" no longer
     lists it (Rules 2, 10).
   - **Control**: the other author's submission is listed under none of
     the views, and searching its title on "Active submissions" finds no
     row (Actors row 2, Rule 5).

App-specific:

4. **Act on a revision request** {OJS OMP}

   Given: an account holding only the Author role on a scratch journal at
   its default review type, with two submissions whose review round has
   revisions requested and one assigned reviewer who has not yet completed
   a review (on a press, either of its review stages qualifies, and a
   further submission sits in its Internal Review round with revisions
   requested); a submission under review with three reviewers, one of whom
   has completed, one accepted and one declined the request; a submission
   just sent to review, with no reviewer yet; and a submission whose review
   round an editor answered with "Resubmit for Review" (revisions toward a
   new round), its one reviewer having completed. On a second scratch
   journal, whose default review type is Open, an Editor and an author with
   two submissions under review, one whose single reviewer has completed and
   one whose single reviewer has only accepted. <sup>s4</sup>

   - **"Revisions requested"**: the first submission is listed here; its
     row's Editorial Activity cell reads "Revision requested" with "Submit
     revisions" (Rules 2, 7a).
   - **The Stage bubble under review**: that row's bubble reads the review
     stage with its round, "Review (Round 1)"; on a press "External Review
     (Round 1)" or "Internal Review (Round 1)", by the review stage the
     submission is in. The row of the submission under review, under
     "Active submissions", and, on a press, the further submission's row
     read the same way (Rule 4).
   - **The dialog cancelled with nothing attached**: under "Revisions
     requested" press the first submission's "Submit revisions", then
     "Cancel" in the dialog: the submission is still listed here, its cell
     unchanged (Rule 7a).
   - **"Submit revisions"**: press it again: the upload dialog opens
     directly, with three steps, "Upload File", "Review Details" and
     "Confirm", and no title of its own; upload a file (the footnote names
     it) through them (Rule 7a).
   - **Back on the list**: the submission now sits under "Revisions
     submitted", the sidebar badges have moved with it without a reload,
     and its Editorial Activity cell shows the review progress counter,
     "Review update 0/1", not a "revisions submitted" message (Rules 7a,
     7b, 10) [A1](#a1).
   - **The dialog closed after a file is attached**: under "Revisions
     requested" press "Submit revisions" on the second submission with
     revisions requested, attach a file in the first step and press
     "Close"; answer the browser's question with "OK": the file counts as
     delivered all the same, the submission sitting under "Revisions
     submitted" with "Review update 0/1" (Rules 7a, 7b).
   - **A press's Internal Review round** {OMP}: the further submission is
     listed under "Revisions requested" with the same "Revision requested"
     cell and "Submit revisions"; uploading a file the same way moves it
     under "Revisions submitted" with the counter (Rule 7a).
   - **A request toward a new round**: the submission answered "Resubmit
     for Review" is listed under "Revisions requested" with the same
     "Revision requested" cell and "Submit revisions"; uploading a file
     the same way takes it out of "Revisions requested". "Revisions
     submitted" does not list it; "Active submissions" does, its cell
     reading "Review update 1/1" (Rules 7a, 7b).
   - **Under review, nothing asked**: under "Active submissions" the cell
     of the submission under review reads "Review update 1/2", the reviewer
     who declined not counted, and shows no "Reviewers assigned:" row: a
     review that is not open never shows its reviewer (Rule 7b).
   - **A round with no reviewer yet**: under "Active submissions" the cell
     of the submission just sent to review reads "Review update 0/0"
     (Rule 7b).
   - **A submitted open review**: on the journal whose default review type
     is Open, no editor having confirmed the completed review, its author's
     cell reads "Review update 1/1" with a "Reviewers assigned:" row of one
     avatar (Rule 7b).
   - **The avatar's popover**: open it: it names the reviewer and, in a
     label of its own whose whole text is "Open", the review type, so the
     reviewer's name alone does not satisfy it (Rule 7b).
   - **An open review not yet submitted**: the other submission's cell on
     that journal reads "Review update 0/1" and shows no "Reviewers
     assigned:" row (Rule 7b).
   - **The Editor confirms the open review**: the Editor confirms the
     completed review ("Read Review" › "Confirm"); the author reloads My
     Submissions: the cell still reads "Review update 1/1" with the row of
     one avatar (Rules 7b, 10).
   - **Control**: the delivered submission's row no longer offers "Submit
     revisions", which shows only while the round awaits the author's
     revisions (Rule 7a).

   A preprint server has no review stage, so this scenario has no analogue
   there: its author sidebar carries only "Active submissions", "Scheduled
   for publication", "Published" and "Declined" (Rule 2), and no row ever
   offers "Submit revisions".

5. **Landing for an account holding other roles too** {OJS OMP OPS}

   Given: a scratch journal with throwaway accounts, each on the journal's
   login page: five holding two roles each, Author and Reviewer {OJS OMP},
   Author and Section Editor, Section Editor and Reviewer {OJS OMP},
   Journal Manager and Author, and Author and Reader; one holding only the
   Translator role {OJS OMP}, one only Volume editor and one only Chapter
   Author {OMP}; one only the Reader role; one only the Author role, with
   two submitted submissions, the Author and Section Editor account being
   assigned to the second as its Section Editor and not to the first; and
   one with no role in the journal. <sup>s5</sup>

   - **Author and Reviewer** {OJS OMP}: sign in: the browser lands on the
     reviewer dashboard, with the "My Submissions as Author" group still in
     the sidebar (Rule 3).
   - **Author and Section Editor**: sign in: the browser lands on the
     Dashboard, with the "My Submissions as Author" group still in the
     sidebar (Rule 3).
   - **The author group on the Dashboard**: as the same account, press "My
     Submissions as Author", which is folded: its views show under it.
     Press "Active submissions" there: My Submissions opens (Rule 3).
   - **Author and Section Editor, the old author-dashboard link**: as the
     same account, open `{journal path}/authorDashboard/submission/{id}`
     with the ID of the Author-only account's first submission: an
     access-denied page reading "You don't currently have access to that
     stage of the workflow." Open it with the ID of the second, which the
     account is assigned to: the account's own My Submissions opens with
     that submission's workflow panel open (Rule 3).
   - **Section Editor and Reviewer** {OJS OMP}: sign in: the browser lands
     on the Dashboard (Rule 3).
   - **Author and Reader**: sign in: the browser lands on My Submissions
     (Rule 3).
   - **Translator only** {OJS OMP}: sign in: the browser lands on My
     Submissions, with the "My Submissions as Author" group in the sidebar
     (Rules 1, 3). On a press the same holds for the account holding only
     Volume editor and the one holding only Chapter Author {OMP}.
   - **Reader only**: sign in: the browser lands on the journal's home
     page (Rule 3). Open the retired submission-list address
     `{journal path}/submissions`: the access-denied page (Rule 3).
   - **No role in the journal**: sign in: the browser lands on the
     journal's home page (Rule 3). Open `{journal path}/submissions`: the
     access-denied page (Rule 3).
   - **Journal Manager and Author, the old author-dashboard link**: sign
     in, then open `{journal path}/authorDashboard/submission/{id}` with
     the ID of the Author-only account's first submission: the account's
     own My Submissions opens with that submission's workflow panel open,
     though the account is not its author (Rule 3).
   - **Control**: the Author-only account signs in: the browser lands on
     My Submissions (Rule 3).

   A preprint server has no Reviewer, Translator, Volume editor or Chapter
   Author role, so the accounts holding one of them do not run there.

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a change someone else makes showing on the list only when the list
    loads again, and not after pressing the open view's sidebar entry or
    closing the "Filters" panel without applying (Rule 10)
  - a new version of a file already uploaded, sent after a second request
    for revisions, leaving the submission under "Revisions requested"
    (Rule 7a) {OJS OMP}
  - a draft ticked on one page of a list long enough for two, still ticked
    after going to the other page (Rule 9e)
  - the "Issues" filter on a journal with no published issue, there and
    finding nothing (Rule 5) {OJS}
  - the "Error" window over the panel when an old author-dashboard link
    opens another author's submission in Review (Rule 3) {OJS OMP}
  - a Site Administrator holding only Author in the journal landing on My
    Submissions, and one holding only Reader landing on the journal's home
    page (Rule 3)
- **Nothing new to test**:
  - the list logging nothing (Side effects): the body names no screen where
    a log of the list's own use would be read; scenario 3 reads the mailbox
  - the section filter counting and listing inactive sections and sections
    restricted to editors (Rule 5)
  - a Journal Manager who also authors seeing their authored submissions
    like any author (Actors preamble; scenario 1's Author sees the same
    list)
  - reopening the open panel's recorded address from a bookmark (Rule 8):
    scenario 1's old author-dashboard link opens the panel from an address
  - an account holding only a role created at the "Reader" permission
    level (Rule 3): it lands and is refused as scenario 5's Reader-only
    account is
  - the sidebar badges following up to five seconds after the heading
    (Rule 10): scenarios 2 and 4 read the badges after a deletion and an
    upload
  - the browser's Back button with no panel open (Rule 8): it leaves the
    list for the page opened before it, as scenario 1's Back does
  - the heading's number under a filter (Rule 5): it follows as it does
    under scenario 3's search
  - an article or monograph scheduled straight from Copyediting keeping
    "Copyedited Files Uploaded" (Rule 7c) {OJS OMP}: the reading scenario
    3's submission published from Copyediting shows
  - the other ways out of the upload dialog (Rule 7a) {OJS OMP}: "Close" or
    Escape with nothing attached changes nothing, as scenario 4's "Cancel"
    does; Escape on the first step or "Close" on the second, with a file
    attached, keeps the file, as scenario 4's "Close" does
  - a cancelled review request left out of the counter (Rule 7b) {OJS OMP}:
    as scenario 4's declined one is
  - a ticked draft deleted elsewhere before "Confirm" (Rule 9c): the
    "Error" window and the outcome of scenario 2's submitted one
  - a press beside the confirm dialog (Rule 9e): it closes the dialog as
    scenario 2's Escape does
  - an Editor or Production editor who also holds Author following the old
    author-dashboard link (Rule 3), and a Journal Manager who does typing
    the submission's My Submissions address (Rule 8): the panel scenario 5's
    Journal Manager and Author gets
- **Register carries it**:
  - A2 (a submission declined during review keeping the review counter and
    the avatars; Rule 7e)
  - A4 (the editors' assignment filter on the own list of a Journal Manager,
    Editor, Production editor or Site Administrator who also authors;
    Rule 5)
  - A5 (an old link to a draft opening the workflow panel the list never
    offers, its "Title & Abstract", "Metadata" and "References" pages
    answering with an "Error" dialog; Rule 3)
  - A7 (an account holding two Reader-level roles, or on a journal a
    Subscription Manager alone, landing on the access-denied page after
    sign-in; Rule 3)
  - A9 (the "Cancel" above the list leaving the drafts ticked; Rule 9d)
  - A10 (the upload dialog's "Cancel" leaving the submission under
    "Revisions submitted"; Rule 7a)
  - A11 (the empty last page after a deletion; Rule 9b)
  - OJS1 (the "Issues" filter offering an author no unpublished issue;
    Rule 5)
  - OMP1 (no series filter on a press; Rule 5; scenario 3 marks it)
  - OMP2 (the Internal Review round counted in External Review; Rule 7b)
- **No seed**:
  - the site-wide login page of a site with one enabled journal (Rule 3)
- **Owned by another feature**:
  - "Start A New Submission" as the last line of the menu group, or of
    "Editor Dashboard" (Rule 1; *Submission wizard*, scenario 1)
  - the site-wide login page of a multi-journal site leading to the site
    index (Rule 3; *Login & sessions*, scenario 1)
  - sorting and paging (Rule 4; *Submissions dashboard*, scenario 7)
  - a wizard step merely continued past not being remembered (Rule 6;
    *Submission wizard*, scenario 3)
  - the uploaded file landing in the round's revisions, and the upload's
    side effects (Rule 7a, Side effects; *Review stage & rounds*,
    scenario 4)
  - the grayed-out "Delete Incomplete Submissions" entry, the button
    disabled until a selection, and the dialog's Cancel or a changed view,
    search or filter dropping the selection (Rules 9a, 9d; *Submissions
    dashboard*, scenario 12)
  - the submission's My Submissions address typed by an author who is not on
    it (Rule 8; *Workflow screen & stage access*, scenario 7)
  - the drafts' wizard, the workflow behind "View", and the stage states
    and review anonymity rules the cells report (Cross-feature;
    *Submission wizard*, *Workflow screen & stage access*, *Submission
    stage*, *Review stage & rounds*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-28), unreviewed unless
an entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [OPS2](#ops2) | A preprint server author is offered draft deletion, but confirming fails with a permission error unless they are also a Preprint Server Manager | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A7](#a7) | An account whose only roles are two Reader-level roles, or only Subscription Manager, lands on an access-denied page after every sign-in | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A9](#a9) | "Cancel" above the list leaves the drafts ticked, so a later deletion can take a draft the author does not see ticked | 🐞 | user-visible | — |
| [A10](#a10) | "Cancel" after attaching a revision leaves the submission under "Revisions submitted" with no revision delivered | 🐞 | user-visible | — |
| [A11](#a11) | After the last drafts on page 2 are deleted, the list stays on an empty page with no page buttons | 🐞 | minor | — |
| [OMP2](#omp2) | In External Review a press author's review counter also counts the Internal Review round's reviewers | 🐞 | minor | — |
| [A1](#a1) | The author sees the review progress count ("Review update 1/2") for their submission under review | ❓ | user-visible | — |
| [A2](#a2) | A declined submission's row keeps showing the review progress counter and the reviewers' avatars | ❓ | minor | — |
| [OPS1](#ops1) | A preprint server author gets no "Incomplete submissions" view; drafts hide inside "Active submissions" labeled "Production" | ❓ | minor | — |
| [A4](#a4) | A Journal Manager, Editor, Production editor or Site Administrator who also authors gets the editors' assignment filter on their personal list | ❓ | minor | — |
| [A5](#a5) | An old author-dashboard link to a still-incomplete draft opens the draft's workflow panel, a screen the list never offers for a draft, three of whose pages answer with an "Error" dialog | ❓ | minor | — |
| [OJS1](#ojs1) | The "Issues" filter offers an author no unpublished issue, not even the one their article is scheduled into | ❓ | minor | — |
| [OMP1](#omp1) | A press author cannot filter the list by series, even when the press has several | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Review progress disclosed to the author** · ❓ · user-visible.
While their submission is under review with nothing asked of them, the
author's row shows "Review update {completed}/{total}". That tells the
author how many reviewers the round has and how many have finished.
Reviewer *identities* stay protected, because only open-type completed
reviews show an avatar (Rule 7b). The count itself, however, is information
journals have traditionally kept from authors.
Question: is the completed/total review counter meant to be author-visible?
Lean: intended. The counter was built specifically for this list's author
view and leaks no identity. A product ruling is still worth having.
Basis: probe, 2026-12-28, and judgment. <sup>a1</sup>

<a id="a2"></a>
**A2 — A declined submission's row still shows the review counter** · ❓ ·
minor.
A submission declined during review keeps "Review update
{completed}/{total}" in its Editorial Activity cell on the Declined view.
An open review already submitted keeps its reviewer's avatar in the row, and
a round that had no reviewer reads "Review update 0/0". The same holds when
the submission is declined after revisions were requested. The row reads as
if review were still running on a submission whose outcome is settled.
Question: should a declined submission's activity cell be cleared instead?
Lean: oversight. The editorial list's equivalent cell has a declined state,
and this one does not.
Basis: probe, 2026-12-28. <sup>a2</sup>

<a id="a4"></a>
**A4 — Editors' filter on the manager-author's own list** · ❓ · minor.
An account holding Journal Manager, Editor, Production editor or Site
Administrator alongside Author opens the Filters panel on their own My
Submissions and finds the editors' "Assigned To Editor" filter there
("Assigned to Moderator" on a preprint server). An author-only account never
does, nor does a Section Editor, Assistant or Guest editor who also
authors.
Question: should the personal list suppress the editors' filter regardless
of the account's other roles? Lean: intended and harmless. The filter
follows the account's roles through shared code, and it discloses nothing a
manager cannot already see on the editorial list.
Basis: probe, 2026-12-28. <sup>a4</sup>

<a id="a5"></a>
**A5 — An old link to a draft opens the draft's workflow panel** · ❓ ·
minor.
Following an old author-dashboard link that points at a still-incomplete
draft lands its author on My Submissions with the draft's workflow panel
open. The list never offers that panel for a draft, because a draft row has
no "View" (Rule 6). The panel is only partly usable: its "Title &
Abstract", "Metadata" and "References" pages answer with an "Error" dialog
reading "Workflow access for incomplete submission is restricted."; its
other pages open. On a journal or press the panel opens on the
Submission stage and the dialog comes when the author presses "Title &
Abstract"; on a preprint server the panel opens on "Title & Abstract", so
the dialog comes at once
(*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#ops4)*
describes the panel). A Journal Manager, Editor or Production editor who also
holds Author reaches another author's draft the same way. Another author
following the link gets the access-denied page.
Question: should the forward refuse, or hand off to the wizard, for a
submission that was never submitted? Lean: oversight, harmless. An author
following another author's draft link is refused.
Basis: probe, 2026-12-28. <sup>a5</sup>

<a id="a7"></a>
**A7 — An account whose only roles are two Reader-level roles, or only Subscription Manager, lands on an access-denied page after every sign-in** · 🐞 · low.
An account whose only roles in the journal are two Reader-level roles
(the built-in Reader role and a custom role at the "Reader" permission
level) signs in on the journal's login page and lands, every time, on a
page reading "The current role does not have access to this operation."
instead of the journal's home page. Holding either role alone, the
account lands on the home page. On a journal, an account whose only role
is Subscription Manager lands on the same page after every sign-in.

The user is signed in, and the page's "Home" link opens the journal. The
fault is in where sign-in sends an account that holds no back-office
role.
*[Subscriptions](U51-subscriptions.md)* describes the Subscription Manager's landing.
Basis: probe, 2026-12-28. <sup>a7</sup> <sup>v9</sup>

<a id="a9"></a>
**A9 — "Cancel" above the list leaves the drafts ticked** · 🐞 · user-visible.
The author opens "Delete Incomplete Submissions", ticks a draft and presses
"Cancel" above the list. The checkboxes go away. When the author opens
"Delete Incomplete Submissions" again on the same view, that draft is
already ticked and the delete button is enabled. A draft ticked on another
page of the list stays selected the same way, out of sight, so confirming
deletes it along with the drafts chosen this time, for good. The dialog
names no number and no title, so nothing warns the author. A tick also stays
when the author changes page without pressing "Cancel". Expected: "Cancel"
drops the selection, as the confirm dialog's "Cancel" does.
Basis: probe, 2026-12-28. <sup>a9</sup>

<a id="a10"></a>
**A10 — "Cancel" after attaching a revision leaves the submission under "Revisions submitted"** · 🐞 · user-visible.
{OJS OMP} The author presses "Submit revisions", attaches a file and presses
the dialog's "Cancel", on the first step or the second. The dialog closes
without a question and the file is removed: the round is back to "Revisions
have been requested." with "Revisions Uploaded" at "No Items". The submission
is no longer under the author's "Revisions requested", though. It is listed
and counted under "Revisions submitted", after a reload too, while its cell
there still reads "Revision requested" with "Submit revisions". The editor's
Dashboard lists it under "Author revisions submitted" with the activity
"Revisions requested from author". Expected: the submission is listed under
"Revisions requested" again. The email the editors got when the file was
attached is
[Review stage & rounds](U26-review-stage-and-rounds.md#a11)'s finding.
Basis: probe, 2026-12-28. <sup>a10</sup>

<a id="a11"></a>
**A11 — Deleting the last drafts on page 2 leaves an empty page with no way back** · 🐞 · minor.
{OJS OMP} The author's "Active submissions" runs to a second page whose only
rows are drafts, and the author deletes them there. The list stays on that
page and reads "No Items" and "Showing 31 to 30 of 30" under the heading
"Active submissions (30)", with no page buttons to go back. Pressing "Active
submissions" in the sidebar again does not help; opening another view and
coming back, or a reload, does. Expected: the list shows the last page that
has rows. The table is shared with *Submissions dashboard*.
Basis: probe, 2026-12-28. <sup>a11</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — The "Issues" filter offers an author no unpublished issue** · ❓ · minor.
An author's article is scheduled, and its row reads "To be published in issue
Vol. 2 No. 1 (2027)" (Rule 7d). Typing "Vol. 2" or "2027" in the "Issues"
filter of My Submissions finds nothing, because the filter offers an author
published issues only. A Journal Manager who also holds Author is offered
that issue on their own list.
Question: should an author be able to filter by the issue their article is
scheduled into? Lean: harmless. The row already names the issue, and
"Scheduled for publication" lists the article.
Basis: probe, 2026-12-28. <sup>ojs1</sup>

### OMP

<a id="omp1"></a>
**OMP1 — No series filter on a press** · ❓ · minor.
A press author's Filters panel never offers a series filter, even when the
press has several series. Only the other filters appear. On a journal or
preprint server with more than one section, the same panel lists the
Section filter (Rule 5).
Question: is the missing series filter a product choice? Lean: intended.
The press omits the field across its whole dashboard, and a series, unlike
a section, is an optional shelf that not every submission has. A ruling is
still worth having, since the shared code supports the filter.
Basis: probe, 2026-12-28. <sup>omp1</sup>

<a id="omp2"></a>
**OMP2 — In External Review the author's review counter also counts the Internal Review round** · 🐞 · minor.
A press submission that went through Internal Review and is now in External
Review Round 1 shows its author one counter over the reviewers of both
Round 1s. With two internal reviews submitted and one external reviewer who
has not answered, the row reads "Review update 2/3" where the external
round alone is "0/1". A submitted open review of the internal round also
keeps its avatar in the "Reviewers assigned:" row. Before any external
reviewer is invited, the row already reads "External Review (Round 1)" with
the internal round's "Review update 2/2" and its avatars. After two Internal
Review rounds only the first one's reviewers are mixed in. Expected: the counter and
the avatars cover the current round of the current review stage only, the
round the Stage bubble names.
Basis: probe, 2026-12-28. <sup>omp2</sup>

### OPS

<a id="ops1"></a>
**OPS1 — No "Incomplete submissions" view on a preprint server** · ❓ ·
minor.
An OPS author's sidebar offers Active / Scheduled / Published / Declined
only. Their unfinished drafts appear solely inside "Active submissions",
where a draft's Stage bubble reads "Production" rather than "Incomplete".
Nothing marks a row as a draft except its "Complete submission" button.
Question: is the missing view (and the unlabeled draft state) a deliberate
simplification or an oversight?
Lean: oversight. The reduction does not follow from any concept OPS lacks,
since drafts exist there, and the draft-cleanup tool that pairs with the
view was kept (itself broken, [OPS2](#ops2)).
Basis: probe, 2026-12-28. <sup>ops1</sup>

<a id="ops2"></a>
**OPS2 — Draft deletion offered but refused** · 🐞 · medium.
The OPS author gets the whole cleanup flow: an enabled "Delete Incomplete
Submissions" menu item, draft checkboxes, and the confirm dialog. Pressing
"Confirm" ends in an error dialog ("You do not have permission to delete
this submission.") and the draft stays, for every author who is not also a
Preprint Server Manager. Expected: their own drafts delete, as they do on a
journal. Only a Preprint Server Manager can delete the draft for the
author. Rationale for 🐞: the server's check wants an author
assignment on the Submission stage, which no preprint has, while the
list's own check accepts one on any stage, so the screen offers what the
server refuses. The wizard's "Cancel" fails on the same check, silently
([Submission wizard](U21-submission-wizard.md#ops3)).
Basis: probe, 2026-12-28. <sup>ops2</sup>

### Retired

<a id="a3"></a>
**A3 — "Scheduled for publication" has no feeder on a press or preprint server** · ✅ · retired. Overturned: a future publication date feeds the view (Rule 2).

<a id="a6"></a>
**A6 — In French the review counter and the "…" button show raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a8"></a>
**A8 — Deleting an unpublished submission through the REST API answers a server error, though it is deleted** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-28: OJS
`f773b2bdae` and OMP `2b54ca0344` (both lib/ui-library `0f33b2fca9`), OPS
`a01504111a` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`f8d3de8bd3`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. Live probes are dated where
they stand. A note dated 2026-12-28 was driven on that code, on scratch
contexts with throwaway accounts unless it says otherwise, two runs per app
with the same answer; "three apps" in it means OJS, OMP and OPS. The scripts
are kept as `k1.js` to `k3.js` in
`lines/stable-3_5_0/shared/playwright/checks/U22-stable-3_5_0/K1/` to `K3/`.
Unless a note names this version, a probe with an earlier date was driven on
the apps' development line, and the code it exercised reads the same here.
Where the code differs, the claim has a note driven on this version (v1 to
v9, a9, omp2).

<a id="fn-a"></a>
**a — page, menu and access.** Page `dashboard`, op `mySubmissions`:
`PKP\pages\dashboard\PKPDashboardHandler` (role assignment
`ROLE_ID_AUTHOR` → `mySubmissions`; other roles get `editorial` /
`reviewAssignments`). The sidebar group is built in
`PKPTemplateManager::setupBackendPage()` (`$menu['mySubmissions']`, label
`navigation.mySubmissions`) for users holding `ROLE_ID_AUTHOR` in the
context, one submenu entry per view with count badges fetched from the
`_submissions/viewsCount` API (`SideNav.vue`). "Start A New Submission"
(`dashboard.startNewSubmission`) is `$viewsData['newSubmission']`, appended
to the views of the "Editor Dashboard" group for an account that has it,
else to this group's, and only while the journal's `disableSubmissions` is
off. The separate `$menu['submit']` entry, "New Submission", is for an
account whose only role is Reader. App subclasses
(`APP\pages\dashboard\DashboardHandler`) override only
`setupIndex()`/`getSubmissionFiltersForm()` — the op roster and role gates
are uninherited-shared. Live-probed 2026-08-26 on all three apps: group
label verbatim "My Submissions as Author"; heading "Active submissions
(N)"; a signed-in reviewer-only or manager-only account typing the address
gets the access-denied page, verbatim "The current role does not have
access to this operation." (the reviewer control is inapplicable on OPS —
the app has no reviewer role). A Site Administrator whose only role in the
journal is Reader, typing the address, gets the same page (2026-09-28, all
three apps). A signed-out visitor typing the list's
address is sent to the login page with the list carried as the return
destination (probed 2026-08-26, OJS). The return trip probed 2026-11-17
(all three apps, two runs): `login?source=…/dashboard/mySubmissions`, and
signing in there landed on `dashboard/mySubmissions?currentViewId=active`.
Live-probed 2026-12-28 (Actors preamble and row 1; Rule 1): an account holding only
Translator (OJS, OMP), Volume editor or Chapter Author (OMP), each a group of
`ROLE_ID_AUTHOR`, got the group, landed on My Submissions and opened it by
its address; OPS has no other default group at that level, and a role created
at the "Author" level was not driven. The address typed by a Journal Manager,
Editor, Section Editor, Assistant, Reviewer, Reader, Subscription Manager
(OJS) and an account with no role gave the access-denied page.

<a id="fn-b"></a>
**b — the view roster.** `PKP\submission\Repository::mapDashboardViews()`;
author-visible views are those whose role list includes `ROLE_ID_AUTHOR`:
`TYPE_ACTIVE`, `TYPE_REVISIONS_REQUESTED` (author-only),
`TYPE_REVISIONS_SUBMITTED` (author label `submission.list.revisionsSubmitted`),
`TYPE_INCOMPLETE_SUBMISSIONS` (author-only), `TYPE_SCHEDULED`,
`TYPE_PUBLISHED`, `TYPE_DECLINED`. The OMP override removes only the
editorial-only external-review view and adds an editorial-only review-all
view — the author roster is identical to OJS; the OPS override reduces the
type list, hence no author Incomplete or Revisions views (OPS1).
Live-probed 2026-08-26: OJS and OMP sidebars carry the seven views in the
Rule 2 order verbatim; OPS carries exactly four (Active submissions /
Scheduled for publication / Published / Declined). Drafts listed under both
"Active submissions" and "Incomplete submissions" on OJS/OMP (submitted
rows absent from the latter); on OPS under "Active submissions" only. The
editorial dashboard's search *view* is editorial-only (`getViews()` adds
`VIEW_SEARCH` only for `DashboardPage::EditorialDashboard`); the author
keeps the in-page search box. "Assigned as an author" is wider than the
submitter: a co-author account holding an author assignment on the
submission — not the account that started it — sees it on their own list
with "View" (probed 2026-08-26, OJS).
Scheduling on a press or preprint server:
`APP\publication\Repository::setStatusOnPublish` on OMP and OPS sets
`STATUS_SCHEDULED` for a future `datePublished` (mechanism owned by
*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*).
Live-probed 2026-11-17 (OMP and OPS, two runs, scratch press and server):
the Press Manager (OMP) or Preprint Server Manager (OPS) saved 2030-01-01 in "Date Published" on the
Catalog Entry page (OMP) or "Date Posted" on the Preprint Entry page
(OPS), the save answering 200; "Publish" opened the window "Schedule For
Publication" ("…Are you sure you want to make this catalog entry
public?"), "Post" the window "Post the preprint" ("…Are you sure you want
to post this?"), neither with a date input; confirming answered 200 and
the publication read "Status: Scheduled" with "Unschedule". The author's
sidebar then read "1 Scheduled for publication", the view "Scheduled for
publication (1)" listed the item with cells "Scheduled" · empty · "View",
and it was listed under neither "Active submissions" nor "Published". The
journal's issue route: fn-f. "Published" filters on the submission's status
`STATUS_PUBLISHED`; a scheduled or published submission keeps the stage it
stood in, and its bubble reads the status (fn-d).
Live-probed 2026-12-28 (Actors row 2; Rule 2), three apps: the seven views on OJS and OMP
and the four on OPS in the Rule 2 order; the same author's other journal
listed its own submission alone; another author's submission was found by no
view and no search; a co-author saw the submission they are assigned to; a
draft and a submission with revisions requested each stood in two views.

<a id="fn-c"></a>
**c — landing and forwards.** `PKPPageRouter::getHomeUrl()` reads only the
account's active user groups in the current journal (`context_id` of the
journal): none, or Reader alone → the journal's `index` (`count() == 1`:
a second Reader-level group falls through every branch, fn-a7; one
Reader group, a created Reader-level group alone, or no group → `index`,
live-probed 2026-10-13, all three apps, five runs); manager /
sub-editor / assistant / admin → `dashboard/editorial`; else reviewer →
`dashboard/reviewAssignments`; else author → `dashboard/mySubmissions`;
else (no branch matched: two Reader-level groups, or on OJS a
Subscription Manager alone) → `{journal}/submissions`, which refuses the
account (A7).
The Site Administrator group belongs to the site, not the journal, so the
admin branch never matches a site-level administrator; they land by their
journal roles. Live-probed 2026-09-28 (all three apps, two runs; Rule 3):
`admin` on a scratch journal with Journal Manager ended on its own Users &
Roles › Edit page, then a fresh sign-in on the journal's login page — with
Author left, `dashboard/mySubmissions?currentViewId=active`, "Active
submissions (1)", listing the administrator's own submission and not
another author's; with Reader left, the journal's `index`; the retired
`{journal}/submissions` address forwards the same way in both cases (the
administrator passes that page's role check by the site role; a plain
Reader, a created Reader-level role alone, two Reader-level roles or an
account with no role in the journal typing `{journal}/submissions` gets
`user/authorizationDenied`, "The current role does not have access to
this operation.", live-probed 2026-10-13, all three apps, five runs; an
Author alone typing it is forwarded to My Submissions).
Control: with Journal Manager and Author, `dashboard/editorial` ("Assigned
to me").
Landing precedence live-probed 2026-08-26 with scratch combo accounts on
every constructible app (OPS has no reviewer role): Author+Reviewer lands
on the reviewer list, Author+Section Editor on the editorial dashboard,
with the "My Submissions as Author" group still in the sidebar. The
editorial-beats-Reviewer leg probed 2026-08-26 (OJS and OMP, scratch
Section Editor+Reviewer account, no Author role): both apps landed on
`dashboard/editorial` ("Assigned to me" view), the "My Assignments as
Reviewer" group still in the sidebar — matching the `getHomeUrl()` order
above. Legacy
`submissions` page (`PKP\pages\dashboard\DashboardHandler::index`)
redirects through the same home logic — probed on all three apps — for
an account its role assignment admits (site admin, manager, sub-editor,
author, reviewer, assistant); any other account is refused before the
redirect. Old
author-dashboard links: `PKPAuthorDashboardHandler::submission()` redirects
to `dashboard/mySubmissions?workflowSubmissionId={id}`; the OMP subclass
overrides `submission()` but ends in the same parent redirect; OJS/OPS
subclasses add nothing (chain check clean). Probed 2026-08-26 on all three
apps: the submission's own author lands with the workflow panel already
open; a different signed-in author following the same link gets the
authorization-denied page, verbatim "You don't currently have access to
that stage of the workflow." The store auto-opens the panel for a
`workflowSubmissionId` URL param (`dashboardPageStore.js`). Who passes:
the handler's role assignment admits only `ROLE_ID_AUTHOR`
(`SubmissionAccessPolicy`, refused with
`user.authorization.authorRoleMissing`); an Author holder then needs to be
the submission's author or to have any accessible workflow stage on it
(`SubmissionAuthorPolicy` / `UserAccessibleWorkflowStageRequiredPolicy`,
also in `AuthorDashboardAccessPolicy`), refused otherwise with
`user.authorization.accessibleWorkflowStage`; a Journal Manager has every
stage of every submission. Re-driven 2026-11-17 (all three apps, two runs,
scratch journal, an author-only account's submitted submission): another
author and a co-author of a different submission got
`user/authorizationDenied?message=user.authorization.accessibleWorkflowStage`,
"You don't currently have access to that stage of the workflow."; a
Journal Manager, a Section Editor and a Reader, none holding Author, got
`…?message=user.authorization.authorRoleMissing`, "You do not currently
have sufficient privileges to view the submission. Please edit your
profile to ensure that you have been granted the appropriate roles under
"Register As"."; a Journal Manager + Author account landed on
`dashboard/mySubmissions?workflowSubmissionId={id}&currentViewId=active`
with the panel open ("WORKFLOW: SUBMISSION"; OPS "PREPRINT: TITLE &
ABSTRACT") on that submission, which it is not an author of. Further combos
probed 2026-08-26 (OJS, scratch journal): Manager+Author and
Author+Copyeditor (an Assistant role) both land on the editorial
dashboard, the author group still in the sidebar. The landing claim is
journal-login behavior: on a multi-journal install the SITE login page
landed the same author-only account on the site index, while the journal's
own login page landed on My Submissions (probed 2026-08-26, OJS). The
forward-and-auto-open chain applies to drafts too — fn-a5. The manager who
also holds Author, on another author's submission in review, was driven on
this version 2026-12-23 with the "Error" window over the panel
(*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#workflow-addresses)*,
Rule 2b).
Live-probed 2026-12-28 (Rule 3), three apps unless said. Landing: Author with the default
Reader role landed on My Submissions like Author alone; on a copy of the
install with a single journal enabled, the site-wide login page led an author
to `{journal}/en`, the journal's home page, and the journal's own login page
to My Submissions; with several enabled, the site-wide one led to
`index/en/index`. On another role's list the author group stood closed: the
first press opened its views and left the page as it was, a press on a view
opened My Submissions (Author with Journal Manager, Section Editor,
Assistant, Reviewer, Editor). Old author-dashboard link: Section Editor +
Author, assigned to another author's submission as its Section Editor
(Moderator on OPS), landed on My Submissions with the panel open, in Review
(OJS) and External Review (OMP) under "Error", "You are not authorized to
access the requested resource."; unassigned, the same account got the "You
don't currently have access to that stage of the workflow." page, and so did
unassigned Assistant + Author and Author + Reviewer. A press's Internal
Review opened without the window. An assigned assistant was not driven.

<a id="fn-d"></a>
**d — columns.** `useDashboardConfig.js` `getColumns()` `MY_SUBMISSIONS`
branch: `id` (sortable, "ID"), `title` ("Submissions"), `stage` ("Stage",
`DashboardCellSubmissionStage` — stage bubble via `getExtendedStageLabel`),
`activity` ("Editorial Activity"), `actions` ("Actions"). No "Days" column
(editorial-only). Live-probed 2026-08-26: header order verbatim ID ·
Submissions · Stage · Editorial Activity · Actions on all three apps; a
draft's Stage bubble reads "Incomplete" on OJS/OMP but "Production" on OPS
(every preprint, drafts included, sits at the Production stage —
fn-ops1); an empty view renders one full-width "No Items" row. Stage
bubbles read 2026-11-17 (all three apps, two runs, the author's rows in
every view): "Submission", "Review (Round 1)" (OJS), "External Review
(Round 1)" and "Internal Review (Round 1)" (OMP), "Copyediting" (OJS
OMP), "Production" (OMP; OPS, drafts included), "Scheduled", "Published",
"Declined", "Incomplete" (OJS OMP). ID sorting
probed live 2026-08-26 (OJS): each header click toggles the direction, the
address gains `sortColumn=id&sortDirection=…`, the rows reorder, and a URL
carrying the sort parameters is honored on load. Table
mechanics: `DashboardTable.vue`, owned by *Submissions dashboard*. The
dashboard's client code is the same in the three apps (the note above), so a
client-side claim driven on one holds on the others.
Live-probed 2026-12-28 (Rule 4), three apps: the same columns, "ID" alone sorting
(descending, ascending, then the default order), the same bubbles, a draft's
"Incomplete" ("Production" on OPS); 31 submissions made two pages of 30 and 1;
an empty view read "No Items".

<a id="fn-e"></a>
**e — the View action and workflow panel.**
`DashboardCellSubmissionActions.vue`: the "View" (`common.view`) button is
hidden while `submissionProgress` is set (a draft); the
editorial-dashboard-only author/reviewer suppression branch does not apply
on My Submissions. Press → `dashboardPageStore.openWorkflowModal()`: side
modal `WorkflowPage`; `onClose` refetches the list. Live-probed 2026-08-26
on all three apps: the panel opens as a dialog over the list (no
navigation); the address gains `workflowSubmissionId` and a
`workflowMenuKey` menu-position parameter; Close removes both, restoring
the exact pre-View address. A draft row's Actions cell holds no button at
all (probed 2026-08-26 on all three apps — the OMP draft rows and its
submitted row's "View" verified live). The OPS panel opens on the preprint's publication
tabs with no stage menu — the workflow feature's territory.
Rule 10's changes made by someone else, live-probed 2026-09-28 (OJS and
OMP, two runs, the assigned Section Editor uploading and then deleting a
copyedited file in a second browser): with the author's "View" panel open
during the delete, the row behind it still read "Copyedited Files
Uploaded: 1"; the panel's "Close" refetched the list (`_submissions/assigned`
and `viewsCount`) and the row read "…: 0" at 0.5 s, 2 s and 6 s. With
the list open and no panel, the row kept "…: 1"; pressing the sidebar's
"Active submissions" entry (the view already open) sent no request and the
row stayed at 1 for 6 s; a reload showed 0. The editor's own list behaved
the same. Live-probed 2026-12-28 (Rule 10), three apps: with a submission published or
added by someone else while the list stood open, the row or the count changed
on another view and back, a search, a sort, "Apply Filters", the panel's
"Close" and a reload; the open view's own entry sent no request, and the
"Filters" panel closed without applying changed nothing. OJS and OMP: right
after a deletion the heading read "Active submissions (3)" over the right
rows while the badge still read 4, and 3 when read again after 6 s; the same after
"Submit revisions". `src/stores/appStore.js` reloads the counts at most once
in 5000 ms (`useThrottleFn`).
Live-probed 2026-12-28 (Rule 8), three apps: "Close" returned to the identical address
from a plain list, from one searched and sorted and from "Declined" sorted.
An author not on the submission who typed
`dashboard/mySubmissions?workflowSubmissionId={id}` got the empty panel under "Error", "The current role does not have access to this
operation."; Journal Manager + Author got the submission's panel (a submission
not in review). The assigned Section Editor + Author at the typed address was
not driven.
The browser's Back (Rule 8), test run 2026-12-28 (scenario 1) and driven by
hand the same day, both on the three apps: the profile, then the list
by its address, "Declined", "Active submissions", "View", Back: `user/profile`
under the heading "Profile", no panel. The same with no panel open, and after
"Contributors" was pressed in the panel. `history.length` stayed the same from
the list's opening to the open panel. On OPS, Back straight after signing in
showed "Active submissions" though "Declined" had been opened just before: the
page before the list is the login page, which forwards a signed-in account
there. Code: the views, the search and the
panel write the address through `useQueryParams.js` (`useUrlSearchParams()`
of `@vueuse/core`), which calls `history.replaceState()` and adds no history
entry.

<a id="fn-f"></a>
**f — the activity cell.**
`useDashboardConfigEditorialActivity.js::getEditorialActivityForMySubmissions()`:
`submissionProgress` → "Complete submission"
(`submission.list.completeSubmission`) → redirect `submission?id={id}`
(the wizard; landing on the wizard's file step live-probed 2026-08-26 on
OJS and OPS). Resume position probed 2026-08-26 (OJS): a draft walked
forward with "Continue" alone re-entered at its earlier saved step. On this
version the wizard's steps are "Details", "Upload Files", "Contributors",
"For the Editors" and "Review", and "Save for Later" records the furthest
step reached in `submissionProgress` (mechanism owned by
*[Submission wizard](U21-submission-wizard.md)*, Rule 6a; v5). Review stage (internal or external): round status
revisions-requested or resubmit-for-review → Rule 7a; otherwise Rule 7b.
`WORKFLOW_STAGE_ID_EDITING` → `dashboard.copyEditedFilesUploaded` — probed
2026-08-26, verbatim "Copyedited Files Uploaded: 0" (OJS and OMP); after
an editor uploaded one file into the workflow's Copyedited files list, the
same cell read verbatim "Copyedited Files Uploaded: 1" (OJS, 2026-08-26) —
the count counts that list. Re-driven 2026-09-28 (OJS and OMP, two runs):
"…: 0", then "…: 1" after the assigned Section Editor (Series Editor on
OMP) uploaded one file to "Copyedited Files", then "…: 0" after it was
deleted (read after a reload); the editor's own dashboard row carries the
same string.
This branch comes before the scheduled one and tests no status, so an item
scheduled or published while its stage is Copyediting stays on it (v2).
Production + `STATUS_SCHEDULED` + an issue label →
`dashboard.toBePublishedInIssue` — probed, verbatim "To be published in
issue Vol. 2 No. 1 (2015)"; the issue condition makes 7d OJS-only in
practice. Everything else → empty — probed: a queued Submission-stage OJS
row and fresh OPS preprints (at Production) both show an empty cell. No
declined branch exists here (unlike the editorial cell): a submission
declined during review still shows the Rule 7b counter (A2, fn-a2).
Live-probed 2026-12-28 (Rules 6, 7): a draft's Actions cell was empty in the page itself,
and "Complete submission" opened the wizard for the draft's author and for a
co-author (three apps); the dialog's three steps, its missing title and the
file's place in the round's "Revisions Uploaded" (OJS, OMP; the internal
round's on a press); "Copyedited Files Uploaded: 0", 1 after an editor's
upload, 0 after the delete (OJS, OMP); an empty cell for a new submission and
for one at Production (three apps).

<a id="fn-g"></a>
**g — Submit revisions.** Same composable, revisions branch: alert
`dashboard.revisionRequested` ("Revision requested"), action
`dashboard.submitRevisions` ("Submit revisions") → file-manager upload
(`FileManagerActions.FILE_UPLOAD`) into
`SUBMISSION_FILE_REVIEW_REVISION` (or `_INTERNAL_REVIEW_REVISION` on OMP's
internal stage) for the current round. Live-probed 2026-08-26 on OJS
(revisions-requested AND resubmit round states) and OMP (internal
revisions-requested; external both states): identical cell in every case;
the dialog is the three-step upload wizard ("1. Upload File · 2. Review
Details · 3. Confirm") whose header shows only a back chevron — the
configured title string (`editor.submissionReview.uploadFile`) never
renders. After Complete, the file appeared in that round's "Revisions
Uploaded" grid on the editor's workflow panel (an internal-round upload
landed in the internal round); the row's cell flipped to "Review update
0/1" and the sidebar badges moved without a reload (Rule 10). OMP offers
no internal-stage resubmit decision, so that combination cannot arise.
"Revisions submitted" takes one kind of request: its filter
(`revisionsSubmitted`) takes rounds whose stored status is
`REVIEW_ROUND_STATUS_REVISIONS_SUBMITTED` (11), the round box's "Revisions
have been submitted and a decision is needed.". A round answered toward a
new round is stored as `REVIEW_ROUND_STATUS_RESUBMIT_FOR_REVIEW_SUBMITTED`
(15), "Revisions submitted. A new review round needs to be created.", which
no author view but "Active submissions" lists. The stored status is
refreshed when a file is added (`PKP\submissionFile\Repository::add()` →
`ReviewRoundDAO::updateStatus()`), not when a new version replaces a listed
file (`edit()`). The cell reads `ReviewRound::determineStatus()`, worked out
on each request from the files' dates, so after a new version the cell and
the view disagree. Driven 2026-12-09 on code with the same filter and the
same `edit()` (OJS and OMP, pkp-lib `fdc4d352a9`; kept script
`shared/playwright/checks/sync/pkp-lib-14005/ac.js` at the repo root):
"Revisions submitted" read "No Items" after the resubmit upload and after
the new version. On this version: v6.
When the round already holds a file, the dialog's first step also shows "If
you are uploading a revision of an existing file, please indicate which
file.", preset to "This is not a revision of an existing file"; choosing the
listed file is what makes the upload a new version (Live-probed 2026-12-28, OJS and OMP).
Leaving the dialog (Rule 7a), live-probed 2026-12-28, OJS and OMP: with a file attached
in the first step, "Close" and Escape each raised the browser's question "The
data on this form has changed. Do you wish to continue without saving?", and
after "OK" the file was in "Revisions Uploaded" and the submission under
"Revisions submitted"; "Close" on "Review Details" asked nothing and ended
the same; "Close", Escape and "Cancel" with nothing attached asked nothing
and left the submission under "Revisions requested". "Cancel" with a file
attached: fn-a10.

<a id="fn-h"></a>
**h — review progress cells.**
`DashboardCellSubmissionActivityReviewsUpdate.vue`:
`dashboard.reviewUpdateCounts` = "Review update
{$reviewsCompletedCount}/{$reviewsTotalCount}", completed = completed
statuses (`useSubmission.js::CompletedReviewAssignmentStatuses`: received,
viewed, complete, thanked, so a submitted review counts before an editor
marks it complete; read 2026-09-30), total = active (declined/cancelled
excluded). The declined end re-driven 2026-11-17 (OJS and OMP, two runs):
one accepted, one completed and one declined request read "Review update
1/2". Live-probed 2026-12-28 (Rule 7b), OJS and OMP: an editor's "Cancel Reviewer" took
the cell from "Review update 3/4" to "3/3"; a first and a second round with
no reviewer read "Review update 0/0".
`DashboardCellSubmissionActivityReviewsOpen.vue`: renders only completed
assignments whose `reviewMethod` is `SUBMISSION_REVIEW_METHOD_OPEN`,
avatar popover = reviewer full name + review method. Live-probed
2026-08-26 (OJS and OMP): verbatim "Review update 2/2" / "1/1" / "0/2";
with one open-completed and one anonymous-completed review in the same
round, exactly one avatar renders; an anonymous-only round shows no
"Reviewers assigned:" row at all; the avatar's click-popover carries the
reviewer's full name and review type ("Open"), nothing else. The author's
own list data carries blanked reviewer identity fields (empty name and
initials) for anonymous assignments — identity is withheld at the source,
not merely hidden by the cell.
Confirmation plays no part: the cell lists
`getOpenReviewAssignments(getCompletedReviewAssignments())`, and
`AnonymizeData::reviewsToAnonymize()` blanks the reviewer's fields for
reviews that are not open, whatever an editor has done with them. The
workflow's list for the author behaves the same way
(*[Review stage & rounds](U26-review-stage-and-rounds.md#author-read-review)*,
Rule 15). The press's External Review count: fn-omp2.

<a id="fn-i"></a>
**i — draft deletion.** `useDashboardBulkDelete.js`: availability =
unconditional for `MY_SUBMISSIONS` (`bulkDeleteIsAvailableForUser`);
per-row deletability (`canBeDeleted`) = `submissionProgress` AND (site
admin / manager OR assigned author) — on this list, every draft row.
Entry: `DashboardControlBulkActions.vue` ("More Actions" ellipsis, item
`dashboard.submissions.incomplete.bulkDelete.button` = "Delete Incomplete
Submissions"); selection-mode buttons `DashboardControlBulkDeleteButton.vue`;
DELETE to the `_submissions` API; selection reset on any query change
(view/search/filter watcher). The "Cancel" above the list runs
`bulkDeleteSelectionDisable()`, which keeps the selected items (fn-a9); the
dialog's "Cancel" runs `bulkDeleteResetSelection()`, which empties them. Live-probed 2026-08-26 on OJS: the menu item
is disabled on a page with no draft rows and again once the last draft is
gone; checkboxes appear only on draft rows; the confirm dialog's buttons
are verbatim "Confirm" / "Cancel"; dialog Cancel exits selection mode with
ticks dropped; confirming deleted both drafts, with list, heading and
badges updating without a reload. Further probes 2026-08-26: the per-page
qualifier held against pagination (OJS — with every draft on page 2 of the
view, the menu item is disabled on page 1 and enabled on page 2); after
ticking, changing view, submitting a search, or applying a filter each
exits selection mode live, ticks lost and nothing deleted (OJS); and the
flow ran end-to-end on OMP — dialog verbatim "Confirm Delete of Incomplete
Submissions" / "Are you sure you want to delete the selected items? This
action cannot be undone. Please confirm to proceed." / "Confirm" ·
"Cancel"; confirming deleted both drafts, the heading and sidebar badges
moving without a reload, checkboxes appearing only on draft rows on its
Active view. The identical OPS surface refuses the
confirmation — fn-ops2. Re-driven 2026-10-19 (OJS, OMP, OPS, `main` and
`stable-3_5_0`, two runs each, PKP's default dataset): the list's
`DELETE _submissions?ids[]={id}` answered 200 and the draft was gone
from the list at once, after a reload and from the database, with no
other dialog or notice (OJS, OMP; OPS refused, fn-ops2); leaving the
page with a draft ticked raised no leave-page question and the list came
back out of selection mode. The REST API's own delete endpoint,
`DELETE {context}/api/v1/submissions/{id}`, which nothing on screen sends, answered
200 with the record on this version for drafts, submitted and published
submissions (2026-10-19, 3.5.0.5, all three apps, two runs).
Live-probed 2026-12-28 (Rule 9; Side effects), three apps unless said. Ticks dropped and
selection mode ended: the dialog's "Cancel", another view, a search, "Apply
Filters" with a filter and with none, a sort, a reload. Both kept: Escape and
a press beside the dialog, a panel opened and closed, the open view's own
entry, the list's second page. With a ticked draft deleted in another session,
or submitted in one (OJS, OMP), "Confirm" got 404 and the "Error" window "The
requested resource was not found."; the other ticked draft was still in the
database and the refreshed list had no box ticked. A deleted draft's wizard
address and old author-dashboard link each answered "404 Not Found", and its
My Submissions address an empty panel under "Error", "Invalid submission."
(OJS, OMP). No email came of a deletion.

<a id="fn-j"></a>
**j — search and filters.** `useDashboardConfig.js` `getLeftControls` /
`getRightControls` are view-agnostic: "Filters" button + search box on
every dashboard page including My Submissions. Filter fields
(`APP\components\forms\dashboard\SubmissionFilters`) are data-driven: the
section list is skipped for a single-section journal and categories when
none exist; days-since-activity always renders, and so does OJS's issue
field, `SubmissionFilters::addIssues()` having no existence check (v3).
`PKPSubmissionFilters::addSectionFields()` counts and lists every section
of the journal, with no active or editor-only condition. Live-probed
2026-09-28 (OJS and OPS, two runs, scratch journals): with three sections,
"Active", "Inactive" (marked inactive) and "EdOnly" (restricted to
editors), one author submission in each, the author's "Section" field
listed all three, and applying any one narrowed the list to that section's
submission, "Active submissions (1)", with the chip "Section: {title}";
with one active section "Open" and one inactive "Shut", the field was
offered with both, and "Shut" showed the author's submission there; with
one section, only "Days since last activity". The Journal Manager's
dashboard panel listed the same sections.
Live-probed 2026-08-26: on the seeded journal the author's panel offered
Section, Issues, Categories and "Days since last activity"; on a
one-section journal with no categories or issues, only the activity
slider (on this version OJS adds "Issues", v3). "Assigned To Editor" ("Assigned to Moderator" on OPS; manager/admin-only) appeared for an editor
on the editorial dashboard (positive control) and never for an author-only
account — but it follows roles, not the page: a Manager+Author account's
own My Submissions panel offers it (fn-a4). The press's missing series
filter: fn-omp1.
Search: typing part of a title narrowed the current view, heading and
count following ("Active submissions (1)"); clearing restored the rows.
The search phrase is split into words and the words are joined with OR
(`PKP\submission\Collector`, `SubmissionSearchIndex::filterKeywords()`):
each is looked for in the indexed text, the title, the author names and the
submission ID (v4). Mechanics owned by *Submissions dashboard*.
Live-probed 2026-12-28 (Rule 5), three apps: under a search and under a filter the
heading's number was the count of rows found, and the sidebar badge kept the
view's own.

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** The seeded journal `publicknowledge`. The
Author is the roster's `author.alex` (Author only on all three apps), with
one scratch submission from `POST scenarios/submission` (`submitted` at its
default, no decisions: the Submission stage keeps the activity cell empty,
Rule 7e; on OPS the preprint sits at Production, fn-d). The second author
is `author.bea` (Author only); the control's Journal Manager is
`manager.maya` (Journal Manager only, fn-a's manager-only probe), who also
follows the old author-dashboard link as the account without the Author
role.
Addresses: the list `{journal path}/dashboard/mySubmissions`; the retired
list address `{journal path}/submissions` (the suites reach the landing
through it, since the sign-in fixture caches cookies at the site login and
asserts nothing about where sign-in lands); the old author-dashboard link
`{journal path}/authorDashboard/submission/{id}`. Denial wording per fn-a
(the address, "The current role does not have access to this operation.")
and fn-c (the other author's link, "You don't currently have access to that
stage of the workflow."; the Journal Manager's, "You do not currently have
sufficient privileges to view the submission. …").
The Back button per fn-e: the profile is `{journal path}/user/profile`, opened
by address in the three suites; `author.alex`'s "Declined" view may be empty,
which its heading does not depend on. On OPS the seeded server's section
stores no abstract word limit, so the panel opens on "Title & Abstract"
under an "Error" window
(*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*,
Rule 11): "OK" is pressed before "Close" or Back.

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** A scratch journal from `POST scenarios/context`
with one throwaway `author`, the drafts (`submitted: false`) and one
submitted submission as the no-checkbox control. The third draft (OJS, OMP)
carries `files: [{file: 'article.pdf'}]`, which a draft takes, so its wizard
needs only "Continue" and "Submit"; OPS refuses the key and has no third
draft. On OPS the context is seeded with
`sections: [{title: 'Preprints', abbrev: 'PRE'}]`, whose entry stores an
abstract word limit of 0: without it "View" opens the panel under an
"Error" window (fn-s1); a further user with
`roles: ['manager', 'author']` holds a draft of its own (driven 2026-12-28,
fn-ops2), and lands on the Dashboard, so it opens its list from the sidebar.
The scenario API has no saved-step key: the suite opens the first draft's
wizard, continues to "Contributors" and presses "Save for Later" there
before the list is opened (v5: it reopened at "Contributors"). The second
draft is left as seeded, hence "Details". The wizard address is
`{journal path}/submission?id={id}` (fn-f). The selection and deletion legs
run on "Active submissions" because the "Incomplete submissions" view never
lists a submitted row: the no-checkbox control is unobservable there;
checkboxes-only-on-drafts verified on the Active view of all three apps
(2026-08-26). On this version the submitted row in selection mode holds a
disabled checkbox hidden from view, which a count by role includes: the
suite asserts that the row has no enabled checkbox (v8). The confirm dialog
and the ticks per fn-i and v8; "Cancel" above the list is not pressed (A9).
The second tab shares the author's session. The mailbox is the mail catcher,
Mailpit at `http://127.0.0.1:8025`, read for the author's address with the
deleted draft's title as the content marker: the third draft's submit sends
the author its own acknowledgement
(*[Submission wizard](U21-submission-wizard.md)*, scenario 2), which is the
control that mail arrives. OPS: the drafts sit under "Active submissions"
with "Production" bubbles (probed 2026-08-26), and the author's deletion
leg ends at the OPS2 error dialog: the suite must not assert successful deletion there (and must not pin the refusal as contract;
it is a 🐞), so the {OJS OMP} bullets do not run there.

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A throwaway `author` from `POST
scenarios/context` (on OJS minted in a helper context, the submissions then
seeded in `publicknowledge`, whose issues feed the scheduled view; on OMP
and OPS on the scratch context itself), with scratch submissions from
`POST scenarios/submission`: two published (`published: true`; on OJS
`issue` Vol 1 No 2 (2014), the published one), "Quokka habitat survey" with
`decisions: ['skipExternalReview', 'sendToProduction']` and "Lichen growth
record" with `['skipExternalReview']` alone, so that it is published from
Copyediting (v2; on OPS neither carries `decisions`), one declined from the
Submission stage (`decisions: ['initialDecline']`, on OPS `['decline']`;
not mid-review, so its activity cell stays clear of A2's counter: probed 2026-08-26, OJS, stage
bubble "Declined" and an empty cell), on OJS and OMP one in Copyediting
(`decisions: ['skipExternalReview']`, no copyedited file uploaded, hence
"0"), and on OJS one scheduled into the unpublished issue Vol 2 No 1
(2015) (`decisions: ['skipExternalReview', 'sendToProduction']`, since one
scheduled from Copyediting reads "Copyedited Files Uploaded: 0", v2;
`published: true` with that `issue`: fn-f, the row
reading "To be published in issue Vol. 2 No. 1 (2015)"), and on OMP and
OPS one at Production, not published (on OMP
`decisions: ['skipExternalReview', 'sendToProduction']`; on OPS a plain
submitted seed, every preprint sitting at Production, fn-d). The other
author's submission is one submitted by `author.alex` on `publicknowledge`
or by a second throwaway author on the scratch context. Two published rows
make the search step's narrowing observable ("Published (2)" → "Published
(1)"). The search finds a submission when any one typed word matches its
title, its authors' names or its ID (v4), so no two titles share a word: a
run's tag is glued to each word of a title ("Quokka{tag}
habitat{tag} survey{tag}"), never added as a word of its own, and the
accounts' names hold none of the words. The empty view: "Revisions
requested" on OJS and OMP, "Scheduled for publication" on OPS (read before the scheduling leg; the
submission at Production fills "Active submissions"). The Filters panel
on `publicknowledge` (OJS) offers Section, Issues, Categories and "Days
since last activity" (fn-j); a scratch context carries its one default
section and no categories (the request seeds none), so on OMP and OPS the
panel is expected to offer "Days since last activity" alone. The mail
catcher, Mailpit at `http://127.0.0.1:8025`, is read for the author's
address before and after the walk, before the scheduling leg. The
scheduling leg runs on screen: a throwaway `manager` on the scratch
context (Press Manager on OMP, Preprint Server Manager on OPS) saves
2030-01-01 in "Date Published" (Catalog Entry, OMP) or "Date Posted"
(Preprint Entry, OPS), then presses "Publish" / "Post" and confirms in the
window (fn-b); the author's list is read after a reload (Rule 10).

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** {OJS OMP} A scratch journal from `POST
scenarios/context` with a throwaway `author` and three `externalReviewer`s
(OMP: plus an `internalReviewer`), at the default review type
(double-anonymous while `review.defaultReviewMode` is unset). Submissions
from `POST scenarios/submission`: the two revision-request ones, each with
`decisions: ['sendExternalReview', 'requestRevisions']` and one
`reviewRounds[]` reviewer at `status: 'accepted'` (revisions not yet
uploaded; expected cell after the upload "Review update 0/1"); the
under-review one with `decisions: ['sendExternalReview']` and three
reviewers, one `accepted`, one `completed` and one `declined` (OMP takes no
`recommendation` key); the one just sent to review with
`decisions: ['sendExternalReview']` and no `reviewRounds` ("0/0", fn-h); on
OMP the internal-round one with
`decisions: ['sendInternalReview', 'requestRevisionsInternal']` and a
`reviewRounds[]` entry with `stage: 'internal'` and the internal reviewer `accepted` (fn-g:
the upload lands in the internal round); the "Resubmit for Review" one
with `decisions: ['sendExternalReview', 'resubmit']` (OMP:
`['skipInternalReview', 'resubmit']`, its `reviewRounds[]` entry
`stage: 'external'`: a press offers no internal-stage resubmit, fn-g)
and one `reviewRounds[]` reviewer at `status: 'completed'` (expected cell
after the upload "Review update 1/1", fn-g; the recipe is the kept
script `shared/playwright/checks/sync/pkp-lib-14005/ac.js`'s, which
uploads through the workflow panel where the scenario presses the
list's "Submit revisions", the same upload by Rule 7a; pressed from
the list on this version with a reviewer who had only accepted, it read
"0/1", v6). The second
journal is a further scratch context created with
`review: {defaultReviewMode: 'open'}`, its own
throwaway author, reviewer and `editor`, and two submissions with
`decisions: ['sendExternalReview']`, the reviewer `completed` on one and
`accepted` on the other (v7; the editor a participant of the first): the
review method is stamped from the context's default at assignment time (scenarios.md), which
is why the open and the anonymous completed reviews sit on different
journals. The uploaded file is a small text file named after the run's
tag, walked through the shared three-step upload helper. The two ways of
leaving the dialog per fn-g: "Close" on the first step with a file attached
raises the browser's own question, which the test accepts; "Cancel" is
pressed only with nothing attached (A10). A sidebar badge can stand up to
five seconds behind the rows (fn-e). The review is confirmed through "Read
Review" › "Confirm", and the author's list is read before it and after it
(v7). Counter and
popover wording per fn-h; stage bubbles per fn-d (OMP: the revision-request
submission, the under-review one and the "Resubmit for Review" one in
External Review, the further one in Internal Review).

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** A scratch journal from `POST scenarios/context`
with throwaway accounts: `roles: ['author', 'externalReviewer']`,
`['author', 'sectionEditor']`, `['sectionEditor', 'externalReviewer']`,
`['manager', 'author']`, `['author', 'reader']`, `['translator']` (OJS,
OMP), `['volumeEditor']` and `['chapterAuthor']` (OMP), `['reader']` and
`['author']` (the control). On OPS, which has no reviewer, translator,
volume editor or chapter author key, the others run (its Section Editor is
the Moderator group), and the context is seeded with
`sections: [{title: 'Preprints', abbrev: 'PRE'}]` for the panels the old
links open (fn-s2). The control holds two submissions from `POST scenarios/submission` (`submitted`
at its default, so no "Error" window sits over the panel, which only Review
brings), the second with `participants: [{username, role: 'sectionEditor'}]`
naming the `['author', 'sectionEditor']` account. That account is seeded
with no `sections` or `series`, so no submit assigns it to the first. The
old author-dashboard link is `{journal path}/authorDashboard/submission/{id}`
(forward per fn-c). The
account with no role in the journal is a throwaway minted with
`roles: ['reader']` in a helper context from a second
`POST scenarios/context` and never enrolled in the scratch journal (fn-c's
"account with no role in the journal", live-probed 2026-10-13). Landings
per fn-c: the reviewer dashboard is `dashboard/reviewAssignments`, the
Dashboard `dashboard/editorial` (its "Assigned to me" view), My
Submissions `dashboard/mySubmissions`, the journal's home page
`{journal path}/index`; the suites may reach each of the first three
through the retired `{journal path}/submissions` address, which forwards
the same way (Rule 3), as scenario 1's does. The Reader-only and no-role
accounts are refused at that address, so their landing is read by
signing in on the scratch journal's own login page; the refusal reads
"The current role does not have access to this operation." (fn-c).

<a id="fn-a1"></a>
**a1 — A1 evidence.** `dashboard.reviewUpdateCounts` and the
`DashboardCellSubmissionActivityReviewsUpdate` component are wired only
into `getEditorialActivityForMySubmissions` (this list's author cell) and
the review-stage author surfaces — purpose-built, not leakage from the
editorial cell; hence the "intended" lean. Live-probed 2026-08-26: the
counter renders for the author on OJS and OMP, including "0/2" with
nothing yet completed. Live-probed 2026-12-28, OJS and OMP: the same from the first
request on, and no reviewer of a review that is not open was named in the
cell.

<a id="fn-a2"></a>
**a2 — A2 evidence.** `getEditorialActivityForMySubmissions()` has no
declined branch (the editorial-dashboard cell composable does). Live-probed
2026-08-26 on OJS: a submission declined during review round 1 (two
reviewers assigned, none completed) shows, on the "Declined" view, stage
bubble "Declined" with activity cell "Review update 0/2". Cell logic
shared by OJS and OMP (fn-d). Live-probed 2026-12-28, OJS and OMP (a press's Internal
Review too): "Review update 0/2" again; a submitted open review kept its
avatar; "0/0" where the round had no reviewer; the same after a decline that
followed a request for revisions. Declined at the Submission stage, the cell
was empty. The editorial list reads "Declined during the Review stage." (on
OMP "External Review" or "Internal Review").

<a id="fn-a4"></a>
**a4 — A4 evidence.** `PKPSubmissionFilters::addAssignedTo()` is gated by
`isManagerOrAdmin()` — a role check with no page condition and no app
override, so the field rides into the filter form of any dashboard page,
the personal author list included, for manager/admin accounts. Live-probed
2026-08-26 (OJS, scratch journal): a Manager+Author account's My
Submissions Filters panel offered "Assigned To Editor" alongside "Days
since last activity"; author-only accounts never got the field (fn-j's
positive and negative controls). Live-probed 2026-09-28 on all three apps
(two runs, scratch journals): a Site Administrator holding only Author in
the journal, Journal Manager ended, found the field on their own My
Submissions beside "Days since last activity", labelled "Assigned To
Editor" on OJS and OMP and "Assigned to Moderator" on OPS (the Journal
Manager's dashboard panel carries the same OPS label); author-only accounts
never got it. Live-probed 2026-11-17 (all three apps, two runs, scratch
journals): a Journal Manager + Author account's own My Submissions Filters
offered "Assigned To Editor" ("Assigned to Moderator" on OPS) and "Days
since last activity" (on the OJS journal, which had issues, "Issues" too);
a Section Editor + Author account on the same journal did not get the
field. Live-probed 2026-12-28: Editor + Author and Production editor + Author (OJS, OMP)
found "Assigned To Editor" on their own My Submissions, as Journal Manager +
Author did on the three apps; Section Editor, Assistant and Guest editor
(OJS) + Author did not.

<a id="fn-a5"></a>
**a5 — A5 evidence.** The forward and the panel auto-open are fn-c's
shared chain; nothing in it checks `submissionProgress`. Live-probed
2026-08-26 (OJS): the draft's own author following the old
author-dashboard address for their draft landed on the list with the
draft's workflow panel open (full stage menu and publication tabs); a
different signed-in author got the authorization-denied page. Live-probed
2026-11-17 (all three apps, two runs each): on OJS and OMP the
draft's panel opened on the Submission stage ("WORKFLOW: SUBMISSION",
address `workflowMenuKey=workflow_1`), and pressing "Title & Abstract"
opened "PUBLICATION: TITLE & ABSTRACT" with an "Error" dialog on top,
"Workflow access for incomplete submission is restricted." / "OK", its
request `GET submissions/{id}/publications/{id}/_components/titleAbstract`
answering 401 (`SubmissionCompletePolicy`,
`user.authorization.submission.incomplete.workflowAccessRestrict`); on OPS
the panel opened on "PREPRINT: TITLE & ABSTRACT" with the same dialog and
the same 401 at once. No server error or page error. Driven on this version
2026-12-23 with the same results
(*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#fn-ops4)*,
note f-ops4). Live-probed 2026-12-28, three apps: as the draft's own author, "Title &
Abstract", "Metadata" and "References" each raised the dialog, their three
requests answering 401, and the panel's other pages opened. Journal Manager +
Author, Editor + Author and Production editor + Author (OPS: Preprint Server
Manager + Author alone) landed in the panel of another author's draft; its
pages were not pressed under those accounts.

<a id="fn-a7"></a>
**a7 — A7 evidence.** `PKPPageRouter::getHomeUrl()` returns the journal's
`index` only on `isEmpty() || (count() == 1 && role_id == ROLE_ID_READER)`;
two Reader-level groups (`ROLE_ID_READER`) match neither that nor the
manager, reviewer or author branches and fall through to the final
`{journal}/submissions`, whose `PKP\pages\dashboard\DashboardHandler`
role assignment (site admin, manager, sub-editor, author, reviewer,
assistant) has no Reader, so the request ends at
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`.
A Subscription Manager alone (`ROLE_ID_SUBSCRIPTION_MANAGER`, OJS) falls
through the same way. On this version: v9. Live-probed 2026-10-13 (Rule 3; OJS, OMP, OPS
`main`, five runs per app, scratch journals): the second role was created
in Settings › Users & Roles › "Roles" › "Create New Role" at permission
level "Reader" and given to the scratch account alongside the default
Reader by a `user_user_groups` row (the Users & Roles screens give an
existing account a created role only through an emailed invitation).
That account, signing
in on the journal's login page, went `login/signIn` → `{journal}/submissions`
→ `user/authorizationDenied`, a page with the breadcrumb "Home /" and
"The current role does not have access to this operation.", on every
sign-in including a second one; its "Home" link opened the journal home.
Controls on the same journals: the default Reader alone, the created
Reader-level role alone and an account with no role in the journal each
landed on `{journal}/index`; an Author alone on
`dashboard/mySubmissions?currentViewId=active`. On OJS a Subscription
Manager alone signing in on the journal's login page landed on the same
access-denied page in all five runs. No server error, page error or
dialog in any run.
Issue report: [pkp-e2e#994](https://github.com/pkp/e2e/issues/994) ([docs/issues/U22-A7-two-reader-roles-sign-in-access-denied.md](../../../../docs/issues/U22-A7-two-reader-roles-sign-in-access-denied.md)).

<a id="fn-a9"></a>
**a9** — Live-probed 2026-12-28 (A9; Rules 9d, 9e), three apps: after a tick and the
"Cancel" above the list the boxes were gone, and on entering selection mode
again the draft was ticked and the delete button enabled. Controls: after the
dialog's "Cancel", and after another view and back, it was not ticked and the
button was disabled. With 32 submissions, a draft ticked on page 1 without
leaving selection mode left the delete button enabled on page 2. A draft
ticked on page 1, "Cancel", then selection mode entered on page 2 and the
draft there ticked: the dialog read as always, with no number and no title,
and "Confirm" sent both ids; OJS and OMP deleted both, OPS refused both
(OPS2). Code: `useDashboardBulkDelete.js`, `bulkDeleteSelectionDisable()`
sets only `bulkDeleteSelectionEnabled`; the selection is emptied by a watcher
on the list's query, which the page number is not part of.

<a id="fn-a10"></a>
**a10 — A10 evidence.** Live-probed 2026-12-28, OJS and OMP, submissions with
"Request Revisions" for the same round: "Cancel" after an attached file, on
the first step and on "Review Details", raised no question; the author's
sidebar then read one less under "Revisions requested" and one more under
"Revisions submitted", right after, 6 s later and after a reload; the row's
cell read "Revision requested · Submit revisions"; the editor's round box read
"Revisions have been requested." and "Revisions Uploaded" "No Items". The
editor's "Author revisions submitted" listed it with "Revisions requested from
author", beside the delivered ones' "Revisions submitted". The views filter on
the round's stored status and the cell works the status out on each request
(fn-g). `PKP\submissionFile\Repository::delete()` calls
`ReviewRoundDAO::updateStatus()` after the file is removed; why the stored
status does not go back was not traced.

<a id="fn-a11"></a>
**a11 — A11 evidence.** Live-probed 2026-12-28, OJS and OMP: 32 submissions, 30 rows to a
page, both drafts deleted from page 2 (fn-a9's last case). The list was
fetched again with `page=2`, `offset=30`; it read "No Items" and "Showing 31 to
30 of 30" with no pager, also 3 s later and after "Active submissions" was
pressed; "Active submissions" after another view, and after a reload, showed
the 30 rows. Not driven on OPS, where an author's deletion is refused.

<a id="fn-ojs1"></a>
**ojs1 — OJS1 evidence.** Live-probed 2026-12-28, OJS, a journal with Vol. 1 No. 1 (2025)
published and Vol. 2 No. 1 (2027) not: the author's "Issues" field offered
the first for "Vol. 1" and "2025" and nothing for "Vol. 2" and "2027"; a
Journal Manager + Author was offered both. The field asks `api/v1/issues`,
whose `IssueController::getMany()` leaves unpublished issues to managers and
Site Administrators.

<a id="fn-omp1"></a>
**omp1 — OMP1 evidence.** OMP's filter form
(`APP\components\forms\dashboard\SubmissionFilters`) never calls
`addSectionFields()` — the omission is dashboard-wide, not specific to the
author list. Live-probed 2026-08-26: on a press with two series the
author's panel offered only Categories and "Days since last activity";
positive controls the same day — a two-section journal and a two-section
preprint server both listed the Section field. Re-driven 2026-09-28 (two
runs) on a press with three series: the author's panel offered "Days since
last activity" alone, and the Press Manager's dashboard panel "Assigned To
Editor" and "Days since last activity", no series field either. Live-probed 2026-12-28,
a press with two series: the same for the author, for Press Manager + Author
and on the Press Manager's dashboard.

<a id="fn-omp2"></a>
**omp2 — OMP2 evidence.** Live-probed 2026-12-28, OMP. Two internal reviewers on "Open"
reviews, both submitted: "Internal Review (Round 1)", "Review update 2/2" and
both avatars; after "Send to External Review", with nobody invited there,
"External Review (Round 1)" with the same counter and avatars; with one
external reviewer who had not answered, "Review update 2/3" and still both
avatars, their popovers naming the internal reviewers. After two Internal
Review rounds with one submitted review each, External Review read "1/1", then
"1/2" with a reviewer invited, the avatar being the first round's reviewer.
Control: a submission sent straight to External Review with one unanswered
reviewer read "Review update 0/1" and had no avatar row. Code:
`useSubmission.js::getCurrentReviewAssignments()` keeps the assignments whose
`round` equals the current round's number and does not compare the stage; the
submission's `reviewAssignments` hold every stage's.

<a id="fn-ops1"></a>
**ops1 — OPS1 evidence.** OPS `APP\submission\Repository::mapDashboardViews()`
passes a reduced type list (Assigned, Active, Production, Scheduled,
Published, Declined) to the shared mapper; `TYPE_INCOMPLETE_SUBMISSIONS`
and both revisions types are simply absent from it. The revisions views
follow from OPS having no review stage; the incomplete view does not
follow from anything absent. Live-probed 2026-08-26: the author sidebar
carries exactly four entries; a draft appears only under "Active
submissions", Stage bubble "Production" (every OPS submission, drafts
included, is created at the Production stage), activity cell "Complete
submission", Actions empty. Live-probed 2026-12-28: the same.

<a id="fn-ops2"></a>
**ops2 — OPS2 evidence.** The delete gate
(`Repository::canCurrentUserDelete()`) requires, for an author, an author
stage assignment on the entry (Submission) stage; every OPS submission
lives on the Production stage, so the author branch can never match. The
UI-side availability check (`useDashboardBulkDelete.js::canBeDeleted`) has
no stage condition — hence the offer-then-refusal mismatch. Live-probed
2026-08-26: confirming fires the browser's own delete request, refused
with a permission error ("You do not have permission to delete this
submission."); the screen shows an error dialog, verbatim "Error / You do
not have permission to delete this submission. / OK", and the draft is
still listed after a reload. Reproduced with a draft created live through
the OPS wizard (not a seeding artifact); the identical flow on OJS deleted
its drafts (positive control). `canCurrentUserDelete()` reads the same on
this version. Re-driven 2026-10-19 (OPS `main` and
`stable-3_5_0`, PKP's default dataset, four runs): the author's confirm
answered 403 with the same dialog and the draft stayed after a reload;
the Preprint Server Manager deleting the same kind of draft from the
Dashboard's "Active submissions" › "More Actions" › "Delete Incomplete
Submissions" › "Confirm" got 200 and the draft was gone (OJS and OMP the
same, as controls).
Live-probed 2026-12-28: the author, and a co-author of the draft, got the same dialog and
the draft stayed; a Preprint Server Manager + Author deleted their own draft
from My Submissions, the request answering 200 with no dialog after "Confirm".
Issue report: [pkp-e2e#331](https://github.com/pkp/e2e/issues/331) ([docs/issues/U21-OPS3-author-cancel-draft-does-nothing.md](../../../../docs/issues/U21-OPS3-author-cancel-draft-does-nothing.md)).

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-28 (Rule 1; Settings), three apps. An account holding only
Author: "Start A New Submission" was the group's last line and stood nowhere
else in the sidebar; pressed, it opened `{journal}/submission`, "Make a
Submission". The same for Author + Reviewer (OJS, OMP). Journal Manager,
Section Editor and Assistant, each with Author, and Editor, Production editor
(OJS, OMP) and Guest editor (OJS) with Author: it was the last line of "Editor
Dashboard" and absent from the author group. After "Disable Submissions" was
ticked and saved in Settings › Workflow › Submission, a reload showed it in
neither group. Code in note a.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-28 (Rules 2, 7c to 7e). None of these stood under "Active
submissions"; each was scheduled or published on screen by the Journal, Press
or Preprint Server Manager.

| Submission | OJS | OMP | OPS |
|---|---|---|---|
| Scheduled from Copyediting | "Scheduled", "Copyedited Files Uploaded: 0" | the same | — |
| Scheduled from Production | "Scheduled", "To be published in issue Vol. 2 No. 1 (2027)" | "Scheduled", empty cell | "Scheduled", empty cell |
| Published from Copyediting | "Published", "Copyedited Files Uploaded: 0" | the same | — |
| Published from Production | "Published", empty cell | the same | the same |

Code in note f.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-28 (Rule 5): an author's "Filters" on an OJS journal with
one section, no categories and no issue offered "Issues" and "Days since last
activity", and the same once an unpublished issue existed; typing in "Issues"
found nothing either time. OMP and OPS as the control: "Days since last
activity" alone. Code in note j; what the field finds, fn-ojs1.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-28 (Rule 5), three apps: two titles sharing "Quokka" and a
third with "Lichen". "Quokka" and one full title, "Quokka habitat survey",
each listed the two; "Lichen" the third alone; "habitat Lichen" one title for
each word; "Zeppelin" read "No Items". A declined title with the word was not
found from "Active submissions". Code in note j.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-28 (Rule 6), three apps. The steps are "Details", "Upload
Files", "Contributors", "For the Editors" ("For Readers" on OPS) and
"Review". "Complete submission" reopened at "Contributors" for a draft saved
there, and for one continued to "Contributors" and saved on "Upload Files"; at
"For the Editors" for one saved there, reopened and saved on "Upload Files";
at "Details" for one saved on "Details", and for one continued to
"Contributors" and left by the sidebar without saving, which asked nothing.
Code in note f.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-28 (Rule 7a), OJS and OMP. Before an upload, a submission
answered "Request Revisions" and one answered "Resubmit for Review" both stood
under "Revisions requested" with "Revision requested" and "Submit revisions".
After a new file on each: the first under "Revisions submitted", the second
under "Active submissions" and not "Revisions submitted", both reading "Review
update 0/1", right after and after a reload. After a second "Request
Revisions" on the first, a new version of the listed file gave the counter in
the cell and left it under "Revisions requested"; the same after a second
request toward a new round. Control: "This is not a revision of an existing
file" put it under "Revisions submitted". Code in note g.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-28 (Rule 7b), OJS and OMP, one reviewer on an "Open" review:
"Review update 0/1" with no avatar row while accepted; "1/1" with one avatar,
its popover the reviewer's name and "Open", once submitted; unchanged after
the editor's "Read Review" › "Confirm". Control, a double-anonymous review
through the same steps: the counter alone. In a mixed round, an open and two
anonymous reviews submitted and an open one not answered read "Review update
3/4" with one avatar. Code in note h.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-28 (Rule 9a), three apps: in selection mode the submitted
row showed no checkbox on screen; the page holds a disabled one there, hidden
from view, which a screen reader is still given, without a name. The draft's
box has no name either, only the title as its description. A test that counts
checkboxes by role counts the hidden one; that it is disabled states the same
fact. The table is *Submissions dashboard*'s.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-28 (Rule 3; A7), sign-in on the journal's own login page,
three apps: the default Reader role with a created role at the "Reader"
permission level, on two sign-ins, and on OJS Subscription Manager alone, got
the access-denied page, "The current role does not have access to this
operation.", whose "Home" link opened the journal; the default Reader alone,
the created role alone and an account with no role got the journal's home
page. Code in note a7.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| My Submissions page | `{journal}/dashboard/mySubmissions` (sidebar "My Submissions as Author") | rider on ROUTE-008 (owned by *Submissions dashboard*) |
| My Submissions columns | in-page | AFFW-027 |
| Submit revisions action | row activity cell | AFFW-040 |
| Open reviewers avatars | row activity cell | AFFW-048 |
| Review progress counter | row activity cell | AFFW-049 |
| Draft selection & deletion | "More Actions" above the list | riders on AFFW-020, 021, 023, 026 (owned by *Submissions dashboard*) |
| Legacy submissions address | `{journal}/submissions` → forwards home | rider on ROUTE-007 (owned by *Submissions dashboard*) |
| Old author-dashboard link | `{journal}/authorDashboard/submission/{id}` → forwards here with the workflow panel open | ROUTE-005 (owned by [→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses)) |

## Reference — code anchors

- `lib/pkp/pages/dashboard/PKPDashboardHandler.php` — op roster, role
  gates, page state (`DashboardPage::MySubmissions`); app subclasses
  override `setupIndex()` / `getSubmissionFiltersForm()` only.
- `lib/pkp/classes/submission/Repository.php::mapDashboardViews()` — view
  roster + per-app overrides (OMP's and OPS's own
  `classes/submission/Repository.php`);
  `::canCurrentUserDelete()` — the draft-deletion gate (OPS2).
- `lib/ui-library/src/pages/dashboard/` — `dashboardPageStore.js`,
  `composables/useDashboardConfig.js`,
  `composables/useDashboardConfigEditorialActivity.js`,
  `composables/useDashboardBulkDelete.js`,
  `components/DashboardTable/*` (same source in all three apps).
- `lib/ui-library/src/stores/appStore.js` — the sidebar badges' reload.
- `lib/pkp/classes/core/PKPPageRouter.php::getHomeUrl()` — landing rule.
- `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php::submission()`
  — old-link forward.
- `lib/pkp/classes/template/PKPTemplateManager.php::setupBackendPage()` —
  sidebar menu construction.
