---
name: submissions-dashboard
status: verified
---

# Submissions dashboard (editorial)

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

The editorial dashboard is the editorial team's home in the backend. It is
one page per journal that lists the journal's submissions in named *views*,
such as "Active submissions", "Reviews overdue" and "Published". It has a
search box, a filter panel, and one row per submission showing where the
submission stands and what needs doing next. From here a Journal Manager,
Section Editor or assistant can find a submission, read its state at a
glance (stage, days since anything happened, review progress), take the most
common next step right from the row (assign an editor, assign reviewers) and
open the full workflow in place. A Journal Manager can also delete abandoned
incomplete submissions in bulk.

This spec also owns the list machinery every backend submission list shares:
the table, the search, the filter panel, the selection mode for deleting
incomplete submissions, and the open-in-place workflow panel. The author's
own list (*[My Submissions](U22-my-submissions.md)*) and the reviewer's
assignment list ([Reviewer's review](U28-reviewers-review.md)) are separate
features that use this machinery. Their rows, views and permissions are
specified there, not here.

## Actors & permissions

**The editorial roles** on this page are **Site Administrator**, **Journal
Manager**, **Section Editor**, and the assistant-level roles, called "an
assistant" below: **Copyeditor**, **Layout Editor**, **Proofreader**,
**Funding Coordinator**, **Designer**, **Indexer**, **Marketing and sales
coordinator** and **Editorial Board Member** (on a preprint server the last
alone). **Guest editor** {OJS} has the Section Editor's dashboard; **Editor**
and **Production editor** {OJS OMP} have the Journal Manager's.
<sup>b</sup>

Two scopes run through everything (Rule 3). Journal Managers work
**journal-wide**: they see every submission in the journal.
A Site Administrator works journal-wide only while also holding Journal
Manager there (otherwise, Rule 3). Section Editors and assistants work
**by assignment**: the submissions they are assigned to through one of these
roles are listed for them. An account that also holds Author or Reviewer
can meet the conflict rows of Rule 9a. <sup>b</sup> <sup>c</sup>

| Action | Who may — and when |
|--------|--------------------|
| **Open the editorial dashboard** | • the editorial roles: from the sidebar's "Editor Dashboard" group or by its direct address<br>• a Site Administrator without Journal Manager in the journal: the address opens, scoped as Rule 3 says ⚠ [A9](#a9)<br>• any other signed-in user who types the address: the access-denied page <sup>a</sup> |
| **See a submission listed** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal: every submission in the journal, in whichever views match its state<br>• Section Editor and assistants: the submissions they are assigned to (Rule 3)<br>• a Site Administrator with no other editorial role in the journal than these: the same, five review views aside [A9](#a9) <sup>c</sup> |
| **See the "Needs editor" view** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal, only {OJS OMP} <sup>b</sup> |
| **See the "Declined" view** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal, only. Section Editors and assistants have no view that lists declined submissions ⚠ [A1](#a1) <sup>b</sup> |
| **Open a submission's workflow ("View")** | • every editorial role but Editorial Board Member, on any row listed for them, except a conflict row (Rule 9a) or an incomplete submission's row (Rule 9c)<br>• an Editorial Board Member, whose role has no workflow stage, is offered "View", but it and the typed address end on an empty panel under an "Error" window, "The current role does not have access to this operation.", "OK" ([→ OPS1](U24-workflow-screen-and-stage-access.md#ops1)) <sup>l</sup> <sup>v3</sup> |
| **Filter by "Assigned To Editor"** | • Journal Manager, Site Administrator: the field appears in their Filters panel only (Rule 8). A Site Administrator gets it whatever their role in the journal [A9](#a9). On "Assigned to me" and on the views of review progress the field changes nothing ⚠ [A22](#a22) <sup>i</sup> |
| **Delete incomplete submissions in bulk** | • Journal Manager, Editor and Production editor {OJS OMP}, and a Site Administrator who also holds Journal Manager in the journal: over any incomplete submission in the journal (Rule 12)<br>• a Site Administrator without Journal Manager there: still offered "More Actions", over whatever list they get [A9](#a9)<br>• Section Editors and assistants get no "More Actions" control here at all. Authors get it on their own list ([→ deleting drafts](U22-my-submissions.md)) <sup>m</sup> |
| **Receive the monthly outstanding-tasks email** | • Journal Manager, Section Editor: active accounts with at least one outstanding item, unless they opted out {OJS OMP} (Side effects) <sup>n</sup> |

## Fields & validation

The page collects no data of its own. Its one form is the **Filters** panel
(Rule 8). Which fields the panel offers depends on the journal's setup and
the account's roles, never on which dashboard page it opens from:

| Field (UI label) | Appears when | Rules |
|------------------|--------------|-------|
| Section {OJS OPS} | the journal has more than one section, inactive ones and those restricted to editors counted ([→ Sections](U17-sections.md#inactive)) | tick one or more sections. All are listed, the inactive and editor-only ones unmarked. Applying one narrows the view to its submissions. A press never offers a series filter ⚠ [OMP1](#omp1) <sup>i</sup> |
| Assigned To Editor (labelled "Assigned to Moderator" on a preprint server {OPS}) | the account holds Journal Manager or Site Administrator | pick one or more people from a suggest list of the journal's Journal Managers and Section Editors. The list offers nothing until something is typed: a name, a username or the name of a role ("Section Editor"). Letters typed there and left choose the first suggestion at "Apply Filters" <sup>i</sup> |
| Categories | the journal has at least one category | with up to 7 categories, one tick box each; with 8 or more, a box that suggests categories as a name is typed ([→ the picker](U16-categories.md)). Letters typed there and left choose the first suggestion at "Apply Filters" ([→ finding](U16-categories.md#a30)) <sup>v8</sup> |
| Issues {OJS} | always, on a journal without issues too | pick one or more issues from a list that suggests them as part of the title, a year, or a volume or number written as the issue shows it is typed ("Vol. 1", "No. 1"); "Vol" or "1" alone, or "vol. 1" in small letters, offers nothing. A Journal Manager is offered published and unpublished issues; a Section Editor or assistant only published ones, as an author is ([→ finding](U22-my-submissions.md#ojs1)) <sup>v9</sup> |
| Days since last activity | always | a slider from 0 to 180 days with its value shown in a box beside it, 0 while no value is applied. The box only shows the value: a number cannot be typed. The slider moves one day per arrow key, and per Page Up or Page Down; Home and End go to 0 and 180. The field keeps only submissions idle for at least that many days; 0 means no restriction <sup>i</sup> <sup>v7</sup> |

## Rules & state

<a id="views-sidebar"></a>
1. **Where it lives.** The backend sidebar shows an **"Editor Dashboard"**
   menu group to every holder of an editorial role. Its entries are the
   dashboard's views, each with a live count badge. Choosing one opens the
   list filtered to that view. While the journal accepts submissions, the
   group's last line is "Start A New Submission" (owned by
   *[Submission wizard](U21-submission-wizard.md#ways-in)*).
   <sup>v1</sup> The count badge of "Reviews
   overdue" is colored to draw attention, whatever it counts, zero
   included; the other badges are plain {OJS OMP}. Accounts that also hold
   Reviewer or Author see that role's own sidebar group beside this one
   (owned by [Reviewer's review](U28-reviewers-review.md) and
   *[My Submissions](U22-my-submissions.md)*); "Start A New Submission"
   then stands in this group alone. <sup>a</sup> <sup>d</sup>
2. **The views.** A view is a named slice of the journal's submissions. One
   submission can sit in several views at once. Which views exist depends
   on the app. A preprint server has no review or copyediting, so it has
   far fewer: <sup>b</sup>

   | View | Lists | OJS | OMP | OPS |
   |------|-------|:---:|:---:|:---:|
   | Assigned to me | submissions still in progress that the signed-in account is assigned to | ✓ | ✓ | ✓ |
   | Active submissions | every submission still awaiting an outcome, incomplete ones included | ✓ | ✓ | ✓ |
   | Needs editor | active submissions with no editor assigned yet (journal-wide accounts only, Rule 3) | ✓ | ✓ | — |
   | All in submission stage | active submissions sitting on the Submission stage | ✓ | ✓ | — |
   | Needs reviews | submissions in review with fewer confirmed reviews than the journal requires, or none where it sets no minimum | ✓ | ✓ | — |
   | Awaiting reviews | submissions in review with reviews still outstanding | ✓ | ✓ | — |
   | Reviews submitted | submissions in review with at least one review submitted in the current round | ✓ | ✓ | — |
   | Reviews overdue | submissions in review with an overdue review request or review, one due today included <sup>v14</sup> | ✓ | ✓ | — |
   | Author revisions submitted | submissions whose authors have delivered revisions requested for the same review round (see below) <sup>p</sup> | ✓ | ✓ | — |
   | All in review stage | active submissions on the Review stage; on a press, both of its review stages under the one entry | ✓ | ✓ | — |
   | All in copyediting stage | active submissions on the Copyediting stage | ✓ | ✓ | — |
   | All in production stage | active submissions on the Production stage | ✓ | ✓ | ✓ |
   | Scheduled for publication | submissions scheduled but not yet published | ✓ | ✓ | ✓ |
   | Published | published submissions | ✓ | ✓ | ✓ |
   | Declined | declined submissions (journal-wide accounts only, Rule 3 ⚠ [A1](#a1)) | ✓ | ✓ | ✓ |

   "All in submission stage" for a Section Editor means *their* submissions
   on that stage (Rule 3). "Assigned to me" is the landing view. It differs
   from "Active submissions" even for a Journal Manager, because it lists
   only submissions the account is itself assigned to. <sup>b</sup>
   <sup>c</sup>

   "Author revisions submitted" {OJS OMP} takes one kind of delivery: a new
   file answering a request for revisions in the same round. Two others
   stay out of it, and are found under "Active submissions", "All in review
   stage" and any review view their reviewers still put them in ("Needs
   reviews", "Awaiting reviews"), their rows reading as Rule 9e says:
   <sup>p</sup> <sup>v2</sup>
   - revisions toward a new review round;
   - a new version of a file the author had already uploaded, sent after a
     second request.

   A submission whose author attached a revision and then cancelled the
   upload is listed there all the same
   ([→ finding](U22-my-submissions.md#a10)).
<a id="scope"></a>
3. **Scope.** Journal Managers see the whole journal. A Site
   Administrator does so only while also holding Journal Manager there;
   creating a journal makes its creator one, and one with no role there
   cannot be arranged on a test install. Section Editors and assistants
   see the submissions where they are listed as a participant through
   that editorial role. So does a Site Administrator whose editorial roles
   there are only these, five review views aside [A9](#a9), and with no
   "Needs editor" or "Declined" view.
   A Site Administrator left with Reader, Author or, {OJS OMP}, Reviewer
   alone gets a page without views, headed "undefined ({total})", that
   lists the whole journal [A9](#a9). A submission someone is on as its
   Author or Reviewer is listed for them on My Submissions or the reviewer's
   list. <sup>c</sup>
4. **Addresses.** The page's address records the current state: the view,
   the search phrase, any filters, the sort, and an open workflow panel. So
   the page can be bookmarked, shared or reloaded as it was, with two
   exceptions: <sup>e</sup>
   - the pager's current page is never recorded (page 2 cannot be
     bookmarked);
   - an address that names no view, or a view the account's sidebar does
     not offer (a Journal Manager's "Needs editor" opened by a Section
     Editor), opens the landing view, "Assigned to me", and drops the
     search phrase: the search box is empty. The filters stay on, with
     their chips (Rule 8a), when the address names a view the account
     lacks; when it names no view at all they are dropped with the phrase.
     A sort stays on in both ⚠ [A18](#a18). <sup>a18</sup>

   An address whose filter names a category deleted since opens an empty
   view, with no chip to drop the filter with ⚠ [A24](#a24).

   The retired submission-list address from older versions,
   `{journal path}/submissions`, forwards to the signed-in account's home
   list. The precedence is owned by
   *[My Submissions](U22-my-submissions.md)*, "Landing". <sup>e</sup>
<a id="table"></a>
5. **The heading and the table.** The heading names the current view with
   its total, for example "Active submissions (10)", and shows a spinner
   while the list loads. The columns are **ID** (sortable), **Submissions**
   (the authors-and-title line), **Stage** (the current stage, or the
   outcome such as "Declined", named in plain text with a small colored dot
   beside it; a review stage adds its round: "Review (Round 1)" on a
   journal, "External Review (Round 1)" or "Internal Review (Round 1)" on
   a press), **Days** (days since the submission's last activity;
   sortable), **Editorial Activity** (Rule 9) and **Actions** ("View",
   Rule 11). An incomplete submission's Stage cell reads "Incomplete". The
   exception is a preprint server, which has no "Incomplete" label: there
   it reads "Production" {OPS}. A sortable header cycles through three
   states as it is clicked: descending, ascending, then unsorted. On
   "Days" the first press puts the fewest days on top and the second the
   most, although the address says descending, then ascending. The
   address records the sort while it is on, descending or ascending. The
   third click, which switches the sort off, takes it out of the address
   and leaves the view and a search phrase there, so a reload then shows
   the default order. <sup>a5</sup> Choosing another view keeps the sort,
   as it keeps the filters. A screen reader is never told
   which of these states a header is in ⚠ [A15](#a15). The list pages at
   30 rows; paging a view whose submissions share a submission date and
   time repeats some and skips others ⚠ [A16](#a16). Under
   it a line reads "Showing {first} to {last} of {total}": "Showing 1 to
   30 of 31", on page 2 "Showing 31 to 31 of 31", on an empty view
   "Showing 0 to 0 of 0". Beside that line, a view holding more than 30
   rows has pager buttons: "Previous", the page numbers ("1", "2") and
   "Next". "Previous" cannot be pressed on the first page, nor "Next" on
   the last. A screen reader announces "Go to Previous"
   and "Go to Page {n}", but plain "Next" ⚠ [A10](#a10). Which page is
   showing is never part of the address (Rule 4). Sorting from page 2
   stays on page 2; a search or another view starts at page 1. An empty
   view shows a single "No Items" row. A screen reader hears "Loaded" after
   a search, a filter, a sort, another page or a view chosen in the
   sidebar, before the rows arrive ⚠ [A19](#a19). At an address with no
   view, as signing in opens, it is heard by a Journal Manager on every app
   and by everyone on a journal; on a press or a preprint server a Section
   Editor, an author and {OMP} a reviewer hear nothing, unless the press or
   server has eight or more categories. Nothing is heard when the page
   opens at an address that names its view, as every reload does. The word
   never shows on screen.
   The author's and reviewer's lists reuse this table with their own
   columns (theirs have no "Days"). <sup>f</sup>
<a id="search"></a>
6. **Search within a view.** The search box above the list ("Search
   submissions, ID, authors, keywords, etc.") narrows the *current view* as
   the phrase is typed, a moment after the last key; Enter is not needed.
   The heading keeps the view's name and the count follows. A phrase that
   arrives without a key press, as a paste with the mouse does, stands in
   the box over the full list until a key is pressed there. <sup>g</sup>
   <sup>v4</sup>
   - **Several words.** A submission is listed when any one of the words
     matches, so a second word can only lengthen the list. Common words
     such as "the" are left out of the search, and a phrase of nothing but
     common words or punctuation lists nothing. A single letter counts as a
     common word: typing "L" empties the list until the second letter.
     <sup>v4</sup>
   - **Where it looks.** A word matches any part of a title, of an author's
     given or family name, or of an author's ORCID iD, and an ID in full. In
     the abstract, the keywords and the rest of the text it must match a
     whole word, and only once the site's waiting jobs have run after the
     text was saved. A word of the abstract is found from three letters up.
     <sup>v5</sup>
   - **Author names, for some accounts.** On a list of the account's own
     assignments (any view of a Section Editor or an assistant, "Assigned
     to me" for everyone), an account that is or was a reviewer of any
     submission finds nothing by an author's name ⚠ [A23](#a23).
   - **A number** lists the submission with that ID, and also every
     submission whose title, or an author's ORCID iD, contains those
     digits, even inside a longer number: for example, "116" lists
     submission 116, "Report number 116 on lakes" and "Code 1167 river
     notes". A number that stands only in an abstract is not found.
     <sup>v5</sup>
   - **Clearing.** The phrase shows in the box alone; no chip appears for
     it above the table. The X in the box ("Clear search phrase" to a
     screen reader), or emptying the box, brings the full view back.
     "Clear Filters" (Rule 8b) leaves the phrase alone. <sup>v4</sup>
   - **Switching views** clears the search: the box empties and the next
     view shows without it. <sup>v6</sup>
<a id="search-view"></a>
7. **No search across the views.** Nothing on the dashboard or in the
   sidebar searches all the submissions at once: the box of Rule 6 looks in
   the open view only. A submission in an unknown state is looked for view
   by view; "Active submissions" holds every one still in progress. A
   Section Editor's or an assistant's declined submission is in none of
   their views, so no search finds it; only its address opens it, and for
   an Editorial Board Member not even that [A1](#a1). <sup>h</sup>
   <sup>v3</sup>
<a id="filters"></a>
8. **Filters.** The "Filters" button opens a side panel titled "Filters":
   "Close" at its top, the Fields table's fields, and "Clear Filters" and
   "Apply Filters" at its foot. <sup>i</sup>
   - 8a. **Applying.** "Apply Filters" closes the panel, narrows the
     current view, and puts one chip per chosen value above the table,
     each with an X that drops that value alone. Two sections ticked list
     the submissions of both under two chips, "Section: Archive" and
     "Section: Main"; pressing the X on "Section: Archive" leaves only the
     "Section: Main" chip, and the list narrows to that section's
     submissions. Reopening "Filters" shows the applied choices in their
     fields. Filters combine
     with the search phrase. Switching views keeps them: the next view
     opens narrowed by the same filters, under the same chips, and so does
     the first view on return. <sup>v6</sup> Applied from page 2 of a view,
     a filter whose matches fit on one page shows "No Items" under a
     heading that counts them ⚠ [A25](#a25).
   - 8b. **Clearing and closing.** The panel's own "Clear Filters" only
     empties its fields: the panel stays open, and the list keeps its
     chips and count. "Apply Filters" then drops every filter; "Close"
     keeps them, and the panel reopens showing them. The "Clear
     Filters" beside the chips drops every filter at once and keeps the
     search phrase in its box. <sup>v6</sup>
   - 8c. **Unapplied changes.** Closing the panel without "Apply Filters"
     drops the changes made in it without asking: the list stays as it
     was and the panel reopens without them.
<a id="activity"></a>
9. **The Editorial Activity cell** tells the team what state the submission
   is in, and offers the next step where there is an obvious one. Exactly
   one of the following renders, checked in this order: <sup>j</sup>
   - 9a. **Conflict rows.** When the signed-in user is on the submission as
     an author (and not through any editorial role), the cell reads "You
     cannot access this submission as a Journal Manager since you are the
     author. To view it, go to \"My Submissions\"". The wording says
     "Journal Manager" whoever is looking, on every app ⚠ [A3](#a3). The
     row offers no buttons at all: no "View", and no activity-cell action
     such as "Assign Editor". The same applies when they are on it as a
     reviewer; the notice then points to "Review Assignments" instead
     {OJS OMP}. A reviewer who refused the request gets the ordinary row;
     someone who is author and reviewer reads the author's sentence
     {OJS OMP}. In selection mode (Rule 12) a Journal Manager's own
     incomplete submission still gets a checkbox, and can be deleted.
     <sup>j</sup>
   - 9b. **Declined**: "Declined during the {stage} stage." A decline on
     the Submission stage reads "Declined during the Submission stage."
     On a preprint server, where the decline is taken on Production, it
     reads "Declined during the Production stage." A review-stage decline
     reads "Declined during the Review stage." on a
     journal, and "Declined during the External Review stage." or
     "Declined during the Internal Review stage." on a press. This shows
     on the "Declined" view, and the row keeps its "View". <sup>j</sup>
   - 9c. **Incomplete submission**: a **"Complete submission"** button. It
     takes the editor into the *author's* submission wizard for that draft
     ⚠ [A2](#a2). What follows is owned by
     *[Submission wizard](U21-submission-wizard.md)*. The row has no
     "View", but typing the address that records a panel open on the
     draft (Rule 11) still opens it; what that panel offers a draft belongs to
     [→ the workflow screen](U24-workflow-screen-and-stage-access.md#workflow-addresses). <sup>l</sup>
   - 9d. **Submission stage, no editor assigned** {OJS OMP}: an **"Assign
     Editor"** button that opens the "Assign Participant" window (the form
     is owned by [Stage participants](U35-stage-participants.md)). Once an
     editor who may decide is assigned, the cell goes quiet. With only a
     recommending editor the button stays, on that editor's own row too,
     though "Needs editor" no longer lists the submission; with only an
     assistant it stays and the view lists it. An assistant's own row has
     the button as well, and pressing it only says that they may not
     ⚠ [A26](#a26). <sup>j</sup>
   - 9e. **In review** {OJS OMP}: the review-round states, in the round's
     own vocabulary. See Rule 10 for the per-reviewer indicators that
     accompany most of them:
     - no reviewers on the current round yet: an **"Assign Reviewers"**
       button that opens the Add Reviewer window
       ([→ finding a reviewer](U27-reviewer-assignment-and-management.md#search));
     - revisions asked of the author: "Revisions requested from author"
       (this round) or "Revisions requested from the author to be taken to
       a new review round" (resubmit). The "Request Revisions" decision's
       "Require New Review Round" choice picks between the two
       ([→ decisions](U26-review-stage-and-rounds.md#decisions));
     - revisions delivered: "Revisions submitted", plus "New review round
       to be created" when they answer a resubmit decision;
     - all reviews confirmed, with no minimum set: "All reviews are
       confirmed and a decision is needed." A round the submission has
       returned to from Copyediting shows the indicators without the
       sentence. A round whose every reviewer was cancelled or declined
       reads the sentence too, though it holds no review ⚠ [A20](#a20);
     - a minimum of confirmed reviews set ("Minimum Confirmed Reviews
       Required", Settings bullet 1): "Minimum required number of reviews
       have been confirmed. A decision is needed." as soon as that many of the
       round's reviews are confirmed, even with other reviewers still
       outstanding. Below the minimum the cell shows the per-reviewer
       indicators alone, even when every review of the round is confirmed
       or its only reviewer declined;
     - otherwise: the per-reviewer indicators alone.
   - 9f. **In review, with recommending editors on board** {OJS OMP},
     checked before 9e, except 9e's revision sentences, which win.
     - A deciding editor assigned to the submission reads "Recommending
       Editors are tasked to advise the next steps for this submission"
       where 9e would show "Assign Reviewers", the reviewers' indicators,
       the all-confirmed or the minimum sentence. As recommendations land
       it becomes "An editorial recommendation has been received", then
       "All editorial recommendations have been received, and a decision
       is required." A new round goes back to the "Recommending Editors…"
       sentence.
     - A Journal Manager not assigned to the submission reads the
       "Recommending Editors…" sentence too, also with no indicators, and
       then, as recommendations land, the same two sentences as a deciding
       editor. Only while the first round has no reviewer does their cell
       offer "Assign Reviewers" instead.
     - A recommending editor reads the round as 9e until they record
       theirs: "Assign Reviewers" while it has no reviewers, 9e's
       sentences and indicators otherwise. Once they have recorded it, the
       cell reads "Recommendation has been made by you."
       ([→ recording one](U26-review-stage-and-rounds.md#recommendations)).
       The line stays when revisions are then requested, which the row
       does not say, and goes when a new round opens ("Assign Reviewers").
     - An assigned Funding Coordinator reads 9e while the round has no
       reviewer or a review is open or unconfirmed (the minimum sentence
       included), the "Recommending Editors…" sentence with no indicator
       once all are confirmed or declined, and the two "received"
       sentences as recommendations land. <sup>j</sup>
   - 9g. **In copyediting** {OJS OMP}: "Copyedited Files Uploaded: {count}".
     A submission scheduled or published straight from Copyediting keeps
     this line, though its Stage cell reads "Scheduled" or "Published".
     <sup>v10</sup>
   - 9h. **Scheduled into an issue from Production** {OJS}: "To be published
     in issue {issue}". <sup>v10</sup>
   - 9i. Otherwise the cell is empty. That is the case for a
     Submission-stage row with its editor assigned, for a submission
     published from Production, for a book or preprint scheduled from there
     by a future date {OMP OPS}, and for most rows on a preprint server. <sup>v10</sup>
<a id="review-indicators"></a>
10. **Per-reviewer activity indicators** {OJS OMP}. Wherever Rule 9e shows
    them, the cell carries one small round indicator per reviewer on the
    current round, declined and cancelled ones included ⚠ [OMP2](#omp2).
    For requests and ongoing reviews it is a countdown ring with the days
    left (or overdue).
    An overdue request's ring turns the attention color, the one the
    "Reviews overdue" badge carries (Rule 1); an overdue review shows
    instead as a disc filled with that color, its days inside. A review
    due today already counts as overdue: a filled disc with 0, "Review
    overdue by 0 days". A response due today does not: an ordinary ring at
    0, "Awaiting response in 0 days on {date}", though "Reviews overdue"
    lists both (Rule 2). The days
    are calendar days in the site's time zone, the one the installation's
    configuration file sets (no screen changes it; Administration ›
    "System Information" shows it as "time_zone"): a date due
    tomorrow reads 1 whatever the browser's time zone, and at any hour of
    the site's today. Once there is an outcome (submitted,
    confirmed, declined, cancelled) it is an icon. Clicking one opens a
    popover with the reviewer's name, the review type as a pair of icons,
    whose name ("Anonymous Reviewer/Anonymous Author", "Anonymous
    Reviewer/Disclosed Author" or "Open") shows in a small box when they
    are pressed, a status sentence, and up to three buttons: <sup>k</sup>

    | Reviewer status (popover headline) | Buttons offered |
    |------------------------------------|-----------------|
    | "Awaiting Response from the reviewer" (first request or resent) | "Edit Due Date" · "View details" · "Unassign" |
    | "Review Request overdue by {days} days" | "Edit Due Date" · "View details" · "Unassign" |
    | "Ongoing review - request accepted" | "Edit Due Date" · "View details" · "Cancel Reviewer" |
    | "Review overdue by {days} days" | "Edit Due Date" · "View details" · "Cancel Reviewer" |
    | "Review completed on {date}" | "View unread recommendation" (then "View recommendation" once that reviewer's "Review Details: {title}" window has been opened, even if only before the review came ⚠ [A29](#a29)) <sup>v11</sup> |
    | "Review was confirmed by editor" (confirmed, or thanked by a decision's "Notify Reviewers" step) | "View recommendation" |
    | "Review Request declined on {date}" | "Resend Review Request" · "View details" · "Cancel Reviewer" |
    | "Review request cancelled by editor" | "Reinstate Reviewer" (it opens the window the Reviewers panel's "Reinstate Reviewer" opens) |

    On a journal the completed-review popover also names the reviewer's
    recommendation. A press shows the completed sentence without one.
    An assigned Section Editor gets the same indicators, popovers and
    working buttons as a Journal Manager, and so does an assigned
    assistant whose role has the review stage, declined and cancelled
    reviewers included. From "Assign Reviewers" (Rule 9e) an assigned
    Funding Coordinator can select a listed reviewer in the Add Reviewer
    window, but a search there opens "Error", "The current role does not
    have access to this operation."
    ([→ finding](U27-reviewer-assignment-and-management.md#a51)).
    Every button opens the same window it would open from the workflow's
    Reviewers panel [OMP2](#omp2), and the list refreshes afterwards. "View
    details", "View unread recommendation" and "View recommendation" open
    the review under the heading "Review Details: {title}"; "Confirm" there
    confirms a completed review. On a journal it also confirms a request
    nobody has answered, without a question: the popover reads "Review was
    confirmed by editor" and the row "All reviews are confirmed and a
    decision is needed." {OJS}. On a press the window stays open under "No
    Files Uploaded", "You have not uploaded any review files." {OMP}.
    <sup>v11</sup> The
    flows themselves are owned by *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*
    ([deadlines](U27-reviewer-assignment-and-management.md#due-dates),
    [reading and confirming](U27-reviewer-assignment-and-management.md#read-review),
    [unassign vs cancel](U27-reviewer-assignment-and-management.md#unassign)). <sup>k</sup>
<a id="open-in-place"></a>
11. **"View" opens the workflow in place.** The submission's workflow opens
    as a panel over the list. The address records which submission, and
    which of its panels, is open, so the state can be bookmarked or shared,
    and reloading such an address reopens the panel. Closing it returns to
    the list exactly as it was left, refreshed. What the panel contains
    belongs to
    [→ the workflow screen](U24-workflow-screen-and-stage-access.md#workflow-entry)
    and the stage features. <sup>l</sup>
<a id="bulk-delete"></a>
12. **Bulk cleanup of incomplete submissions.** "More Actions" (the "…"
    button above the list) offers **"Delete Incomplete Submissions"** to
    the accounts Actors row 7 names. It is grayed out while the current
    page of the list has no incomplete rows. Choosing it puts the list in
    selection mode: a checkbox appears on each incomplete row (only those),
    with **"Delete Incomplete Submissions"** and **"Cancel"** buttons above.
    The delete button stays disabled until something is ticked. Pressing it opens the
    "Confirm Delete of Incomplete Submissions" dialog ("Are you sure you
    want to delete the selected items? This action cannot be undone. Please
    confirm to proceed.") with **"Confirm"** and **"Cancel"**. Confirm
    deletes the ticked submissions permanently. When that empties the last
    page of a longer list, the page stays open and empty, without page
    buttons ([→ finding](U22-my-submissions.md#a11)). If one of the ticked
    submissions was deleted or submitted elsewhere meanwhile, "Confirm"
    answers with an "Error" window, "The requested resource was not
    found.", and deletes none. Cancel, in the dialog or above the list,
    leaves selection mode with nothing deleted. The dialog's Cancel drops
    the ticks; the one above the list keeps them, so the next "Delete
    Incomplete Submissions" on that view opens with the same submissions
    ticked ([→ finding](U22-my-submissions.md#a9)). Changing
    the view, the search, the filters or the sort leaves selection mode
    too: the checkboxes and both buttons go, the ticks with them, and
    nothing is deleted. Going to another page of the list keeps the mode
    and the ticks. Escape, a press beside the dialog, a submission's panel
    opened and closed, and the open view's own entry in the sidebar leave
    the ticks alone too; a reload drops them. <sup>v12</sup> The same
    machinery serves the author's own list with its own permissions
    ([→ deleting drafts](U22-my-submissions.md)). <sup>m</sup>
13. **Counts stay current.** The sidebar badges and the heading's total
    update in place, without a reload, after anything done from this screen
    that changes them: a bulk deletion of incomplete submissions from the
    list (Rule 12), an assignment made from a row {OJS OMP}, and a
    submission deleted from inside its workflow panel. The heading's total
    changes as soon as the list does; the badges follow within a few
    seconds. A decision opens a page of its own. "View Submission Summary"
    in the window that closes it brings the dashboard back with the panel
    open, and the heading, the rows and the badges behind it already count
    the decision. <sup>d</sup>

## Side effects

- The dashboard itself is a read-and-launch surface. Listing, searching and
  filtering send nothing and log nothing. <sup>o</sup>
- Deleting incomplete submissions removes them permanently. There is no
  email and no undo; they vanish from every list, including the authors'
  own.
- Actions launched from rows and popovers (assign editor, assign reviewers,
  edit due date, cancel…) carry the side effects of their owning features
  (*Stage participants*, *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*).
- **The monthly outstanding-tasks email** {OJS OMP}. On the first of each
  month, every active Journal Manager and Section Editor with outstanding
  work gets one email, "Outstanding editorial tasks for {journal}", sent
  from the journal's principal contact. It opens with "You are currently
  assigned to {n} submissions in {journal}.", every open assignment
  counted, and closes with a link, "submission dashboard", and the contact
  to ask. It lists their assigned submissions that are waiting on them
  ⚠ [A27](#a27), each linking into this dashboard:
  - a new submission awaiting first review, an incomplete one included
    ⚠ [A28](#a28);
  - review rounds needing reviewers, awaiting reviews, with reviews ready
    or overdue, with every review confirmed, or with revisions submitted; a
    round whose revisions are requested and not in is not listed;
  - submissions idle for more than 30 days in copyediting or production.

  Nothing shows in the backend beside the email: the Tasks panel lists no
  task for it. Nothing is sent to editors with nothing outstanding, to
  accounts that opted out of this notification ⚠ [A8](#a8) (the email carries an unsubscribe link), or to
  accounts whose role was removed in the meantime. Assistants and Site
  Administrators (as such) never receive it. A preprint server sends no
  such email, because the monthly task is not scheduled there. <sup>n</sup>

## Settings that modify behavior

- **Minimum Confirmed Reviews Required** {OJS OMP} (set in
  [Review setup & review forms](U29-review-setup-and-review-forms.md)) drives
  the "Needs reviews" view (Rule 2) and the "Minimum required number of
  reviews…" message (Rule 9e).
- **Notification opt-out**: each editor can block the monthly
  outstanding-tasks email in their profile's notification settings. The
  setting there is labelled "Weekly email of outstanding tasks", though the
  email is monthly, and every account has it, on a preprint server too
  ⚠ [A8](#a8). Unticking "Enable these types of notifications." or ticking
  "Do not send me an email for these types of notifications." stops the
  email. <sup>a8</sup>

  The email's unsubscribe link opens the
  [Unsubscribe page](U05-notifications-center-and-email-preferences.md),
  which stops every email left ticked there, this one among them; no screen
  sends that email on demand {OJS OMP}. <sup>n</sup>
- **Journal setup**: whether sections and categories exist, and how many,
  decides which filter fields appear and how (Fields table). "Disable
  Submissions" takes "Start A New Submission" out of the "Editor
  Dashboard" group (Rule 1; the setting is owned by
  *[Submission wizard](U21-submission-wizard.md)*). <sup>v1</sup>

## Cross-feature interactions

- *[My Submissions](U22-my-submissions.md)*: the author's list uses this
  feature's table, search, filters and selection machinery. It owns its own
  views, columns and permissions. Landing precedence and the forward from
  the old address are specified there ("Landing").
- [Reviewer's review](U28-reviewers-review.md): the reviewer's assignment list
  is the page's third face. It uses the same machinery with its own views and
  columns.
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#workflow-entry)*:
  owns everything behind "View". This spec owns only the open-in-place mechanism (Rule 11).
- *[Submission stage](U25-submission-stage.md)*, *[Review stage & rounds](U26-review-stage-and-rounds.md)*,
  *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*:
  the states the Stage and Editorial Activity cells report, and the windows
  the row and popover buttons open.
- *[Submission wizard](U21-submission-wizard.md)*: creates the incomplete
  submissions this dashboard lists and cleans up. "Complete submission"
  re-enters it.
- [Stage participants](U35-stage-participants.md): the "Assign Editor" window.

## Canonical scenarios

Scenarios 6, 13, 15 and 16, and scenario 9 on a journal, run on the seeded
journal with ready accounts; the rest run on a scratch journal with
throwaway accounts and scratch submissions (scenario 17 on three, one
per value of the setting), so the view counts hold only what the
scenario built. The accounts, passwords, mail catcher's address, tooling
recipe and each scenario's starting state are in its footnote.

1. **Land and walk the views**

   Given: Journal Manager, on the journal's login page, the journal holding
   one new submission, one in copyediting {OJS OMP}, one in production, one
   scheduled from production by a future date {OMP OPS} and one published
   one, on a journal or press published straight from copyediting.

   - **Landing**: sign in: the editorial dashboard opens in the "Assigned
     to me" view, under the sidebar's "Editor Dashboard" group, which has
     one entry per view with a count badge and "Start A New Submission" as
     its last line.
   - **"Loaded"**: on the landing, a screen reader hears "Loaded" (when
     it is heard: [A19](#a19)); the word shows nowhere on the page.
   - **The "Reviews overdue" badge** {OJS OMP}: its count badge is colored
     while it reads 0; the other badges are plain.
   - **The table**: the heading names the view with its count ("Published
     (1)") over the columns "ID", "Submissions", "Stage", "Days",
     "Editorial Activity" and "Actions"; a Stage cell names the stage in
     plain text with a small colored dot beside it.
   - **The views**: open each entry in turn: each opens the list under its
     own heading with its count, the published submission under "Published"
     ("Published (1)"), and the new one, the one in copyediting and the one
     in production under "Active submissions".
   - **The stage views**: the copyediting submission lists under "All in
     copyediting stage", its activity cell reading "Copyedited Files
     Uploaded: {count}" {OJS OMP}; the production one lists under "All in
     production stage" with an empty activity cell.
   - **"Published"** {OJS OMP}: the published submission's Stage cell reads
     "Published", and its activity cell still "Copyedited Files Uploaded:
     {count}".
   - **"Scheduled for publication"** {OMP OPS}: the scheduled submission's
     Stage cell reads "Scheduled", and its activity cell is empty.
   - **Control**: a view whose badge reads 0 shows a single "No Items" row
     under its heading. <sup>s1</sup>

2. **Scope by assignment**

   Given: Section Editor assigned to one submission, titled "Listed study",
   in a journal holding a second, unassigned one titled "Unassigned study",
   a third titled "Authored study" that they submitted as an author, and,
   on a journal or press, a fourth titled "Reviewed study" that they are on
   as a reviewer only.

   - **Every view**: walk the "Editor Dashboard" entries: the assigned
     submission is listed under the views its state matches; the unassigned
     one appears in no view.
   - **The search box**: on "Active submissions", type Unassigned into the
     box above the list: "Active submissions (0)"; type Listed in its
     place: "Active submissions (1)", "Listed study".
   - **The submission they authored**: it appears in no view either, and
     typing Authored into the same box gives "Active submissions (0)";
     their "My Submissions as Author" sidebar group lists it.
   - **The submission they review** {OJS OMP}: no entry's badge counts it,
     and typing Reviewed into the box gives "Active submissions (0)".
   - **Control**: Journal Manager: "Active submissions" lists all four
     (three on a preprint server), and "Assigned to me" only the
     submissions they are themselves assigned to. <sup>s2</sup>

3. **Search within a view**

   Given: Journal Manager, on "Active submissions" of a journal with one
   section and no category, holding three active submissions, "Search
   target", "Quokka habitat" by an author with the family name Zephyrine,
   and "Lichen growth", whose abstract alone holds the word wolverine, and
   one published submission titled "Published study"; the site's waiting
   jobs have run since they were submitted.

   - **The first letter**: type t into the box labelled "Search
     submissions, ID, authors, keywords, etc.": a single letter lists
     nothing, "Active submissions (0)" over "No Items".
   - **The search box**: type on until the box reads target, and do not
     press Enter: the list narrows to "Search target", the heading keeps
     the view's name and its count follows ("Active submissions (1)"), and
     no chip shows above the table.
   - **The X in the box** ("Clear search phrase" to a screen reader): press
     it: the full view is back, the count with it ("Active submissions
     (3)").
   - **Two words of two titles**: type target Quokka: both "Search target"
     and "Quokka habitat" are listed, "Active submissions (2)".
   - **Part of an author's name**: type Zephyr in its place: "Quokka
     habitat" alone is listed.
   - **A word of the abstract**: type wolverin in its place: "Active
     submissions (0)"; type the last letter, e: "Lichen growth" alone is
     listed.
   - **A filter on top of the search**: type target in its place, press
     "Filters": the panel has no "Categories" field and, on a journal or a
     preprint server, no "Section" field; set "Days since last activity" to
     30 and press "Apply Filters": the filter's chip shows above the table
     with "Clear Filters" beside it, target still stands in the box, and
     the list holds only the rows matching both.
   - **"Clear Filters" beside the chip**: press it: the filter's chip goes,
     target stays in the box, and the list holds "Search target" again
     ("Active submissions (1)").
   - **Switching views**: apply "Days since last activity" at 30 again and
     open "Published": the search box is empty, and the filter's chip is
     still there; press "Clear Filters": "Published (1)"; back on "Active
     submissions", the full view shows.
   - **Mailbox**: none of the above sent an email; the mail catcher holds
     nothing new.
   - **Control**: type Published study into the box on "Active
     submissions": "Active submissions (0)"; the box narrows the current
     view and never reaches beyond it. <sup>s3</sup>

4. **No search across the views**

   Given: Journal Manager, on "Active submissions" of a journal holding one
   declined submission titled "Declined study" and four active ones: one
   titled "Lake survey", whose ID is written {n} below, two whose titles
   hold that ID, "Report number {n} on lakes" and "Code {n}7 river notes"
   (for ID 116, "Code 1167 river notes"), and one titled "Other study".

   - **The sidebar**: it has no search box; its "Editor Dashboard" group
     holds the views and "Start A New Submission".
   - **A declined submission from "Active submissions"**: type Declined
     into the box above the list: "Active submissions (0)".
   - **The same word on its own view**: open "Declined": the box is empty;
     type Declined: "Declined study" is listed, its Stage cell reading
     "Declined".
   - **A number**: back on "Active submissions", type {n} into the box:
     "Active submissions (3)" lists "Lake survey", "Report number {n} on
     lakes" and "Code {n}7 river notes", and "Other study" is gone; press
     the X in the box: the full view is back.
   - **Control**: type survey into the same box: "Active submissions (1)"
     lists "Lake survey". <sup>s4</sup>

5. **Filter the list**

   Given: Journal Manager, on "Active submissions" of a journal where one
   submission has been idle for 30 days or more and the others are fresh,
   with three sections {OJS OPS}: the default one, "Archive", marked
   inactive and holding one submission, and "Editorials", restricted to
   editors; two categories, "Cat One" and "Cat Two", each holding one
   submission; the journal's one Section Editor, assigned to one new
   submission.

   - **"Filters"**: press it: a side panel titled "Filters" opens with
     "Days since last activity", "Clear Filters" and "Apply Filters"; set
     "Days since last activity" to 30 and press "Apply Filters": the panel
     closes, the list narrows to the idle submission, the heading count
     follows, and a chip for the filter shows above the table with "Clear
     Filters" beside it.
   - **The days box and the slider's keys**: press "Filters": the box
     beside the slider of "Days since last activity" shows 30; press it and
     type 9: it still shows 30. On the slider, press Page Up: 31; End: 180;
     Home: 0; press "Close".
   - **"Clear Filters"**: press it: the full view is back.
   - **Inactive and editor-only sections** {OJS OPS}: press "Filters":
     "Section" lists all three sections, each with its checkbox and
     nothing beside the inactive or the editor-only one to mark it; press
     "Close".
   - **"Section"** {OJS OPS}: press "Filters", tick "Archive" in
     "Section" and press "Apply Filters": the list narrows to the
     submission in that section, with a chip for the filter above the
     table; press "Clear Filters".
   - **"Categories"**: press "Filters", tick "Cat One" in "Categories" and
     press "Apply Filters": the list narrows to the submission in that
     category, with a chip for it above the table.
   - **Two values in one field**: press "Filters", tick "Cat Two" as well,
     and press "Apply Filters": the submissions of both categories are
     listed, under two chips, one per category; press the X on the "Cat
     One" chip: the "Cat Two" chip alone stays, and the list narrows to
     the submission in "Cat Two"; press "Clear Filters".
   - **"Assigned To Editor"**: the manager's panel lists the field (labelled
     "Assigned to Moderator" on a preprint server); its suggest list offers
     nothing until something is typed; type the Section Editor's username:
     the list offers them; type their name in its place, pick them from the
     list and press "Apply Filters": the list narrows to the submission
     they are assigned to, with a chip for the filter above the table.
   - **A role's name, left typed**: press "Clear Filters", then "Filters",
     and type Section Editor in the same field: the list offers the Section
     Editor; type their name after it ("Section Editor Sela" for a Section
     Editor named Sela), pick nothing and press "Apply Filters": the first
     suggestion is chosen: the Section Editor's chip shows and the list
     narrows to their submission.
   - **A chip's X**: with that filter still active, set "Days since last
     activity" to 30 and press "Apply Filters", then press the Days chip's
     X: that chip alone goes, the "Assigned To Editor" chip stays, and the
     list shows the Section Editor's submission again.
   - **Switching views**: with that chip still active, open "All in
     submission stage" ("All in production stage" on a preprint server):
     the same chip shows, and the list holds the Section Editor's
     submission alone; back on "Active submissions", the chip and the
     narrowed list are still there.
   - **The panel's own "Clear Filters", "Close" and unapplied changes**:
     press "Filters": the Section Editor shows chosen in the field; press
     the panel's "Clear Filters": the field empties, the panel stays open,
     and the list behind it keeps its chip and its count; press "Close":
     the chip and the count stay, and "Filters" reopens with the Section
     Editor chosen. Set "Days since last activity" to 30 and press "Close"
     without "Apply Filters": nothing asks, the list stays as it was with
     the "Assigned To Editor" chip alone, and "Filters" reopens with the
     slider not at 30. Press the panel's "Clear Filters", then "Apply
     Filters": the chip goes and the full view is back.
   - **Control**: Section Editor: open the same panel: there is no
     "Assigned To Editor" field, while "Days since last activity" is there.
     <sup>s5</sup>

6. **Open a submission in place**

   Given: any editorial role but Editorial Board Member, on a view listing
   a submission.

   - **"View"**: press it on the row: the submission's workflow opens as a
     panel over the list, and the address changes to record which
     submission is open.
   - **Reload**: reload that address: the panel reopens on the same
     submission.
   - **Close**: close the panel: the list is back as it was left, reloaded,
     at the address it had before "View".
   - **Control**: reloading the address after closing brings the bare list,
     no panel. <sup>s6</sup>

7. **Sort and page**

   Given: Journal Manager, on "Active submissions" holding more than 30
   submissions, all of them new and with the word Paged in their titles.

   - **"ID"**: click the header: the rows reorder by ID, descending, and
     the address records the sort; click again: ascending, the address
     following.
   - **A third click on "ID"**: click it once more: the sort is off, and
     the address no longer records it but keeps the view; reload: the rows
     stand in the default order, the one the view showed before the first
     click.
   - **"Days"**: click it twice: the address follows each click as it did
     for "ID", descending, then ascending; every row reads 0 days, so
     order is not judged.
   - **The sort on another view**: open "All in submission stage" ("All in
     production stage" on a preprint server): the address names that view
     and still records the sort by "Days", ascending; return to "Active
     submissions" and click "Days" once more: the sort is off.
   - **Paging**: pager controls sit under the list; page 2 reads "Showing
     31 to {last} of {total}" (which rows: [A16](#a16)); the address does
     not record the page.
   - **Sorting from page 2**: on page 2, click "ID": the address records
     the sort, and the line under the list still reads "Showing 31 to
     {last} of {total}".
   - **Searching from page 2**: type Paged into the search box: the list
     starts at page 1, "Showing 1 to 30 of {total}"; press the X in the
     box.
   - **Another view from page 2**: go to page 2 again and open "All in
     submission stage" ("All in production stage" on a preprint server):
     it starts at page 1, "Showing 1 to 30 of {total}"; return to "Active
     submissions".
   - **Control**: click "ID" until the rows stand by ID, highest first,
     with the address recording the sort, and reload: the rows come back
     in the same order. <sup>s7</sup>

8. **Triage a new submission** {OJS OMP}

   Given: Journal Manager, on a journal with three submissions on the
   Submission stage: "Fresh study", which nobody is assigned to;
   "Recommended study", assigned to a Section Editor who may only
   recommend; and "Assisted study", assigned to a Funding Coordinator
   alone.

   - **"Needs editor"**: "Fresh study" and "Assisted study" list there,
     "Needs editor (2)", and "Recommended study" does not; all three list
     under "All in submission stage".
   - **Only a recommending editor, or only an assistant**: on "All in
     submission stage", the activity cells of "Recommended study" and
     "Assisted study" offer "Assign Editor", as "Fresh study"'s does.
   - **"Assign Editor"**: on "Needs editor", "Fresh study"'s activity cell
     offers the button; press it: the "Assign Participant" window opens;
     assign a Section Editor through it and confirm.
   - **Back on the list**: "Fresh study" has left "Needs editor", whose
     heading reads "Needs editor (1)" and whose badge has moved with it,
     without a reload.
   - **The assigned row**: on "All in submission stage", "Fresh study"'s
     "Assign Editor" button is gone and its activity cell is empty.
   - **Control**: "Fresh study" still lists under "Active submissions" and
     "All in submission stage". <sup>s8</sup>

9. **Review activity at a glance** {OJS OMP}

   Given: Journal Manager, on "Active submissions"; no "Minimum Confirmed
   Reviews Required" set; seven submissions in review, every request of the
   type "Anonymous Reviewer/Anonymous Author", the first six in their
   first round: "Bare study", whose round has no
   reviewers yet; "Pending study", whose round has two review requests out,
   unanswered, and a third reviewer who declined; "Revise study", whose
   author was asked for revisions this round; "Resubmit study", asked for
   revisions to be taken to a new review round, its one review request
   still unanswered; "Accepted study", whose single reviewer has accepted;
   "Overdue study", whose round has one review request out, unanswered, and
   one reviewer who has accepted; and "Second round study", in its second
   round, which has no reviewers yet, its first round's review submitted; a
   Funding Coordinator assigned to "Pending study" and "Accepted study".

   - **No reviewers yet**: "Bare study"'s cell offers "Assign Reviewers";
     press it: the Add Reviewer window opens; close it.
   - **The Stage cell**: "Bare study"'s Stage cell names its round,
     "Review (Round 1)" ("External Review (Round 1)" on a press), and
     "Second round study"'s the second, "Review (Round 2)" ("External
     Review (Round 2)").
   - **Two requests out**: "Pending study"'s cell shows two countdown
     indicators and an icon for the declined reviewer, and the submission
     lists under "Awaiting reviews".
   - **A popover**: click one countdown indicator: it names the reviewer
     and reads "Awaiting Response from the reviewer", with "Edit Due Date",
     "View details" and "Unassign". The review type stands there as a pair
     of icons: press them: a small box reads "Anonymous Reviewer/Anonymous
     Author".
   - **The declined reviewer's popover**: click the icon: "Review Request
     declined on {date}", with "Resend Review Request", "View details" and
     "Cancel Reviewer".
   - **"View details"**: press it in the declined reviewer's popover: the
     "Review Details: {title}" window opens, the one the workflow's
     Reviewers panel opens for that reviewer; close it.
   - **Reviewer**: one of the two accepts the request.
   - **The accepted request**: back on the list, that reviewer's indicator
     is still a countdown ring; its popover reads "Ongoing review - request
     accepted", with "Edit Due Date", "View details" and "Cancel Reviewer".
   - **Reviewer**: the same reviewer submits their review.
   - **The completed review**: that reviewer's indicator is now an icon;
     its popover reads "Review completed on {date}" (on a journal it
     also names the reviewer's recommendation; a press shows the sentence
     without one) with "View unread recommendation"; press it, read the
     review in the "Review Details: {title}" window that opens, and close
     it: reopened, the popover offers "View recommendation".
   - **"Reviews submitted"**: open it: "Pending study" now lists there too;
     "Second round study", whose only submitted review is its first
     round's, does not. Return to "Active submissions".
   - **Revisions asked**: "Revise study"'s cell reads "Revisions requested
     from author" and "Resubmit study"'s "Revisions requested from the
     author to be taken to a new review round".
   - **Author**: signed in as the Author of "Revise study" and "Resubmit
     study", open each from My Submissions, press "Upload revisions" on
     its review stage and upload a revised file in the window that opens
     ([→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions)).
   - **Revisions delivered**: Journal Manager: back on "Active
     submissions", "Revise study"'s cell reads "Revisions submitted", and
     "Resubmit study"'s "Revisions submitted" with "New review round to
     be created".
   - **"Author revisions submitted"**: open it: "Revise study" is listed
     and "Resubmit study" is not. Open "Needs reviews", then "Awaiting
     reviews": both list "Resubmit study", whose reviewer has not answered.
     Return to "Active submissions".
   - **A cancelled reviewer**: on "Accepted study", click the reviewer's
     countdown ring: its popover reads "Ongoing review - request
     accepted"; press "Cancel Reviewer": the window the workflow's
     Reviewers panel opens for cancelling that reviewer appears; cancel
     the reviewer there
     ([→ unassign vs cancel](U27-reviewer-assignment-and-management.md#unassign)):
     back on the list, the reviewer's indicator is an icon (the sentence
     the cell now shows above it: [A20](#a20)), and its popover reads
     "Review request cancelled by editor" with "Reinstate Reviewer" as its
     only action; press it: the window the Reviewers panel's "Reinstate
     Reviewer" opens appears; close it.
   - **Funding Coordinator**: signed in as the Funding Coordinator, on
     "Assigned to me", click "Pending study"'s declined reviewer's icon:
     "Review Request declined on {date}", with "Resend Review Request",
     "View details" and "Cancel Reviewer"; click "Accepted study"'s
     cancelled reviewer's icon (the sentence above it: [A20](#a20)):
     "Review request cancelled by editor", with "Reinstate Reviewer".
   - **Due tomorrow**: Journal Manager: back on "Active submissions", on
     "Overdue study", click the unanswered request's countdown ring and
     press "Edit Due Date": the window the workflow's
     Reviewers panel opens for editing that reviewer's assignment appears
     ([→ deadlines](U27-reviewer-assignment-and-management.md#due-dates));
     set its "Response Due Date" to tomorrow's date in the site's time
     zone, UTC on the test install (Rule 10), and save: back on the
     list, the ring reads 1.
   - **From other time zones**: sign in as the Journal Manager in a
     second browser set to a time zone 14 hours ahead of the site's
     (UTC+14, such as Pacific/Kiritimati), and in a third set to one 11
     hours behind it (UTC-11, such as Pacific/Pago_Pago), and open "Active
     submissions" in each: "Overdue study"'s unanswered request's ring
     reads 1 in both; close those two browsers.
   - **A request due today**: click that ring again, press "Edit Due Date",
     set "Response Due Date" to today's date in the same time zone and
     save: it is still an ordinary ring and reads 0, and its popover reads
     "Awaiting response in 0 days on {date}". Open "Reviews overdue":
     "Overdue study" is listed already; return to "Active submissions".
   - **A request overdue**: click that ring again, press "Edit Due Date",
     set "Response Due Date" to yesterday's date and save: the ring turns
     the attention color, the one the "Reviews overdue" badge carries, and
     its popover reads "Review Request overdue by {days} days", with "Edit
     Due Date", "View details" and "Unassign".
   - **A review due today**: on "Overdue study", click the accepted
     reviewer's countdown ring: its popover reads "Ongoing review - request
     accepted"; press "Edit Due Date", set both "Response Due Date" and
     "Review Due Date" to today's date and save: the indicator turns into a
     disc filled with the attention color, reading 0, and its popover reads
     "Review overdue by 0 days".
   - **A review overdue**: click that disc, press "Edit Due Date", set both
     dates to yesterday's date and save: the disc keeps the attention
     color, its days inside, and its popover reads "Review overdue by
     {days} days", with "Edit Due Date", "View details" and "Cancel
     Reviewer".
   - **"Reviews overdue"**: open it: "Overdue study" is listed.
   - **Control**: on "Pending study", the other reviewer's indicator is
     still a countdown ring whose popover reads "Awaiting Response from the
     reviewer".
     <sup>s9</sup>

10. **The conflict row**

    Given: Journal Manager who also holds the Author role and, on a journal
    or press, the Reviewer role, on "Active submissions", with one
    submission they authored, an incomplete submission of their own,
    another submission they did not author, and, on a journal or press, two
    in review by another author: one they are on as a reviewer, and one
    whose review request they refused.

    - **Their own submission's row**: the activity cell reads "You cannot
      access this submission as a Journal Manager since you are the author.
      To view it, go to \"My Submissions\"" [A3](#a3), and the row offers no
      button at all: no "View" and no "Assign Editor".
    - **"My Submissions as Author"**: that sidebar group lists the same
      submission.
    - **The submission they review** {OJS OMP}: its activity cell carries
      a conflict notice that sends them to "Review Assignments"; judge it
      by that phrase. The row offers no button either.
    - **The request they refused** {OJS OMP}: that submission's row carries
      no conflict notice and keeps its "View".
    - **Their own incomplete submission**: its row carries the author's
      notice and no button. Open the "…" button above the list ("More
      Actions") and choose "Delete Incomplete Submissions": the row has a
      checkbox; tick it, press "Delete Incomplete Submissions" above the
      list, then "Confirm": the row is gone.
    - **Control**: the other submission's row keeps its "View".
      <sup>s10</sup>

11. **Declined out of editors' sight**

    Given: Journal Manager, and a Section Editor assigned to two active
    submissions, "Declined study" and "Open study"; on a journal or press,
    a third submission, "Review declined study", declined on its review
    stage (on a press, on External Review, beside a fourth, "Internal
    declined study", declined on Internal Review).

    - **Journal Manager**: on "Active submissions", press "View" on
      "Declined study"'s row, note the address, and decline the submission
      from its stage inside the panel (the decision, which opens a page of
      its own, belongs to the stage features).
    - **"View Submission Summary"**: press it in the window that closes the
      decision: the dashboard is back with the panel open, and behind it
      the heading total and the "Declined" badge already count the
      decision; close the panel.
    - **"Declined"**: open it: "Declined study" is listed with its Stage
      cell reading "Declined" and its activity cell "Declined during the
      {stage} stage.", and it keeps "View".
    - **Declined on a review stage** {OJS OMP}: on "Declined", "Review
      declined study"'s activity cell reads "Declined during the Review
      stage." on a journal, "Declined during the External Review stage."
      on a press, and on a press "Internal declined study"'s reads
      "Declined during the Internal Review stage."; both rows keep "View".
    - **Section Editor**: "Assigned to me" and "Active submissions" list
      "Open study" and no longer "Declined study"; their "Editor Dashboard"
      group has, on a journal or press, no "Needs editor" entry. That no
      view of theirs lists the declined submission is [A1](#a1), and is not
      judged here.
    - **Its address, for the Section Editor**: type the address noted
      above: the panel opens on "Declined study".
    - **Deleted inside the panel**: Journal Manager: on "Declined", press
      "View" on "Declined study"'s row, press its stage's "Delete" and
      confirm (the dialog belongs to
      [→ the workflow screen](U24-workflow-screen-and-stage-access.md#delete-dialog)):
      the panel closes on the refreshed list, from which the row is gone,
      and the "Declined" badge and the heading total follow within a few
      seconds, without a reload.
    - **Control**: the Journal Manager's own group offers "Declined" and,
      on a journal or press, "Needs editor". <sup>s11</sup>

12. **Bulk-delete incomplete submissions**

    Given: Journal Manager, on "Active submissions" of a journal holding
    two incomplete submissions by two different authors, titled "Draft
    one" and "Draft two", and one submitted one, titled "Whole study".

    - **The incomplete rows**: both sit beside the submitted one; each has
      its Stage cell reading "Incomplete" ("Production" on a preprint
      server), offers "Complete submission" [A2](#a2) in its activity cell,
      and has no "View"; the submitted row has "View".
    - **"More Actions"**: open the "…" button above the list and choose
      "Delete Incomplete Submissions": the list enters selection mode, with
      a checkbox on the two incomplete rows only and "Delete Incomplete
      Submissions" and "Cancel" above; the delete button is disabled until
      a row is ticked.
    - **"Cancel" above the list**: tick one row and press it: selection
      mode ends with nothing deleted, both incomplete rows still listed.
      This "Cancel" keeps the tick
      ([→ finding](U22-my-submissions.md#a9)): reload the page, which drops
      it, before going on.
    - **"Cancel" in the dialog**: choose "Delete Incomplete Submissions"
      again, tick one row, press "Delete Incomplete Submissions" and then
      "Cancel" in the dialog: selection mode ends with nothing deleted,
      both incomplete rows still listed.
    - **A view switch in selection mode**: choose "Delete Incomplete
      Submissions" once more, tick one row and open "Published": selection
      mode has ended, with neither the "Delete Incomplete Submissions" nor
      the "Cancel" button above the list; return to "Active submissions":
      no checkbox shows, so no row is ticked, and both incomplete rows are
      still listed: nothing was deleted.
    - **A new search in selection mode**: choose "Delete Incomplete
      Submissions" again, tick one row and type Draft into the search box:
      the list holds "Draft one" and "Draft two" with no checkbox, and
      neither button shows above it: nothing was deleted; press the X in
      the box.
    - **Delete**: choose "Delete Incomplete Submissions" again, tick both
      and press "Delete Incomplete Submissions": the
      "Confirm Delete of Incomplete Submissions" dialog reads "Are you sure
      you want to delete the selected items? This action cannot be undone.
      Please confirm to proceed."; press "Confirm": both rows are gone, the
      heading total drops with them, and the sidebar badges follow within a
      few seconds, without a reload.
    - **"More Actions" afterwards**: with no incomplete row left on the
      page, "Delete Incomplete Submissions" is grayed out.
    - **The author's own list**: signed in as one of the drafts' authors,
      My Submissions no longer lists it, and no email about the deletion
      arrived in their mailbox.
    - **Control**: a Section Editor's dashboard shows no "More Actions"
      button at all. <sup>s12</sup>

App-specific:

13. **Issue filter and scheduled rows** {OJS}

    Given: Journal Manager, with a submission scheduled from Production
    into the unpublished issue "Vol. 2 No. 1 (2015)" and a second, active
    submission in no issue.

    - **The scheduled row**: its activity cell reads "To be published in
      issue Vol. 2 No. 1 (2015)" and its Stage cell "Scheduled".
    - **The views**: it lists under "Scheduled for publication" and no
      longer under "Active submissions".
    - **Finding the issue**: on "Active submissions", press "Filters" and
      type Vol in "Issues": nothing is offered; type vol. 2 in its place:
      nothing; type Vol. 2, then No. 1, then 2015, each in place of the
      last: each time "Vol. 2 No. 1 (2015)" is offered.
    - **"Issues"**: pick the issue and press "Apply Filters": the active
      submission, in no issue, drops out ("Active submissions (0)") under
      the issue's chip.
    - **The same filter on "Scheduled for publication"**: open the view:
      the issue's chip still shows, and the scheduled submission is listed.
    - **Control**: back on "Active submissions", still under the chip,
      press "Clear Filters" beside it: the active submission is back.
      <sup>s13</sup>

14. **One review view, two review stages** {OMP}

    Given: Press Manager; a monograph in Internal Review and one in
    External Review, no reviewers yet.

    - **"All in review stage"**: lists both.
    - **The internal one's activity cell**: offers "Assign Reviewers", like
      the external one's.
    - **The Stage cells**: the internal one's names its stage and round,
      "Internal Review (Round 1)", and the external one's "External Review
      (Round 1)".
    - **Control**: the sidebar offers no separate entry for either review
      stage. <sup>s14</sup>

15. **The reduced dashboard** {OPS}

    Given: Preprint Server Manager, with a fresh preprint and two
    incomplete ones by different authors.

    - **The sidebar**: the "Editor Dashboard" group offers exactly
      "Assigned to me", "Active submissions", "All in production stage",
      "Scheduled for publication", "Published" and "Declined", then "Start
      A New Submission": no review, copyediting or "Needs editor" views.
    - **The fresh preprint's row**: its activity cell is empty.
    - **Bulk cleanup**: the flow of scenario 12 runs the same, the
      incomplete rows' Stage cell reading "Production".
    - **Control**: the fresh preprint's row keeps "View". <sup>s15</sup>

16. **Refused at the address**

    Given: a signed-in user whose only role in the journal is Author.

    - **The address**: type the editorial dashboard's address (the one a
      Journal Manager's "Editor Dashboard" entries open): the access-denied
      page shows, "The current role does not have access to this
      operation."
    - **Control**: Journal Manager: the same address opens the dashboard.
      <sup>s16</sup>

17. **A review confirmed, with and without a minimum** {OJS OMP}

    Given: Journal Manager; three journals, one with "Minimum Confirmed
    Reviews Required" at its install default, no minimum set, one set
    to 1 and one to 2, each holding "Done study",
    in review, whose single reviewer has submitted their review; beside it,
    on the journal at the default, "Thanked study", in review the same way;
    on the journal set to 1, "Waiting study", whose round holds one
    submitted review and one review request out, unanswered; and on the
    journal set to 2, "Refused study", whose only reviewer declined.

    - **Before**: on each journal "Done study"'s activity cell shows the
      reviewer's indicator alone, no sentence, and the submission lists
      under "Reviews submitted"; on the journals set to 1 and to 2 it lists
      under "Needs reviews" too.
    - **Journal Manager confirms**: on the journal set to 1, click "Done
      study"'s indicator and press "View unread recommendation": the
      "Review Details: {title}" window opens; press "Confirm" in it
      ([→ reading and confirming](U27-reviewer-assignment-and-management.md#read-review)):
      the list refreshes.
    - **The confirmed review**: the indicator's popover now reads "Review
      was confirmed by editor", with "View recommendation".
    - **With a minimum set**: "Done study"'s activity cell reads "Minimum
      required number of reviews have been confirmed. A decision is
      needed."
    - **A reviewer still outstanding**: on the same journal, confirm
      "Waiting study"'s submitted review the same way: its activity cell
      reads "Minimum required number of reviews have been confirmed. A
      decision is needed.", though its other reviewer has not answered.
    - **Below the minimum**: on the journal set to 2, confirm "Done
      study"'s review the same way: its activity cell still shows the
      reviewer's indicator alone, no sentence, and the submission still
      lists under "Needs reviews". "Refused study"'s cell shows the
      declined reviewer's icon alone, no sentence either.
    - **At the default**: the same confirmation of "Done study" on the
      journal at the default ends with the activity cell reading "All
      reviews are confirmed and a decision is needed."
    - **Thanked by a decision**: on the same journal, press "View" on
      "Thanked study"'s row; inside the panel press "Request Revisions",
      choose "Revisions will not be subject to a new round of peer
      reviews." under "Require New Review Round" and complete the decision
      on the page it opens, without skipping its "Notify Reviewers" email
      ([→ decisions](U26-review-stage-and-rounds.md#decisions)); press
      "View Submission Summary" in the window that closes it, and close the
      panel the dashboard comes back with: the row's activity cell reads
      "Revisions requested from author", and the reviewer's indicator
      popover reads "Review was confirmed by editor", with "View
      recommendation".
    - **Control**: on the journal set to 1, "Needs reviews" no longer
      lists "Done study" once its review is confirmed.
      <sup>s17</sup>

18. **Recommending editors on board** {OJS OMP}

    Given: a Journal Manager assigned to neither of two submissions in
    review, each with an assigned deciding Section Editor and an assigned
    recommending Section Editor who has recorded nothing: "Recommend bare
    study", whose round has no reviewers, and "Recommend pending study",
    whose round has one review request out, unanswered, and which has a
    second recommending Section Editor, who has recorded nothing either.

    - **The recommending editor**: signed in as the first recommending
      Section Editor, on "Assigned to me": "Recommend bare study"'s
      activity cell offers "Assign Reviewers", and "Recommend pending
      study"'s shows the reviewer's countdown ring, whose popover reads
      "Awaiting Response from the reviewer".
    - **The deciding editor**: signed in as the deciding Section Editor,
      on "Assigned to me": both activity cells read "Recommending Editors
      are tasked to advise the next steps for this submission", with no
      "Assign Reviewers" button and no indicator.
    - **The Journal Manager**: on "Active submissions", "Recommend pending
      study"'s activity cell reads "Recommending Editors are tasked to
      advise the next steps for this submission" too, with no indicator.
    - **The first recommendation**: the first recommending Section Editor
      opens "Recommend pending study" with "View" and records a
      recommendation to accept it
      ([→ recording one](U26-review-stage-and-rounds.md#recommendations)):
      on their list its activity cell reads "Recommendation has been made
      by you."
    - **One of two in**: the deciding Section Editor and the Journal
      Manager each read "An editorial recommendation has been received" in
      that cell.
    - **Both in**: the second recommending Section Editor records the same
      recommendation: the deciding Section Editor and the Journal Manager
      each read "All editorial recommendations have been received, and a
      decision is required."
    - **Revisions requested**: the deciding Section Editor records "Request
      Revisions" on "Recommend pending study", without a new review round
      ([→ decisions](U26-review-stage-and-rounds.md#decisions)): their
      cell and the Journal Manager's read "Revisions requested from
      author"; the first recommending Section Editor's still reads
      "Recommendation has been made by you."
    - **A new round**: the deciding Section Editor records "Create New
      Review Round" on the same submission: their cell and the Journal
      Manager's read "Recommending Editors are tasked to advise the next
      steps for this submission" again; the first recommending Section
      Editor's offers "Assign Reviewers".
    - **Control**: on "Active submissions", "Recommend bare study"'s
      activity cell offers the Journal Manager "Assign Reviewers", its
      first round having no reviewer yet. <sup>s18</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a Funding Coordinator adding a listed reviewer from the row's "Assign Reviewers" {OJS OMP} (Rule 10)
  - an assigned Funding Coordinator's row beside recommending editors: Rule 9e's cell until every review is confirmed or declined, then the three recommendation sentences {OJS OMP} (Rule 9f)
  - a minimum of confirmed reviews reached while recommending editors are on board {OJS OMP} (Rule 9f)
  - a round the submission returned to from Copyediting showing the indicators without the sentence {OJS OMP} (Rule 9e)
  - a new version of a file the author had already uploaded, sent after a second request, staying out of "Author revisions submitted" {OJS OMP} (Rule 2)
  - a phrase pasted with the mouse standing in the box over the full list until a key is pressed there (Rule 6)
  - a number listing a submission by the digits of an author's ORCID iD (Rule 6)
  - a word of the abstract shorter than three letters, never found (Rule 6)
  - the author's sentence for someone who is author and reviewer of one submission {OJS OMP} (Rule 9a)
- **Nothing new to test**:
  - the "Showing {first} to {last} of {total}" line under the list, and "Previous" and "Next" that cannot be pressed at the ends of the pager (Rule 5)
  - Site Administrator holding Journal Manager in the journal, journal-wide like the Journal Manager (Actors row 2; the Journal Manager's views, scenario 2)
  - an Editor and a Production editor {OJS OMP}, with the Journal Manager's dashboard, "More Actions" and "Delete Incomplete Submissions" included (Actors & permissions, the opening; Actors row 7; scenarios 1 and 12)
  - a Site Administrator whose editorial roles in the journal are only Section Editor ones, working by assignment like the Section Editor (Rule 3; the Section Editor's views, scenario 2)
  - assistants, a preprint server's Editorial Board Member included, and a Guest editor {OJS}, working by assignment like the Section Editor (Actors & permissions, the opening; Actors row 2; the Section Editor's views, scenario 2)
  - an assigned Section Editor getting the same indicators, popovers and buttons (Rule 10; the Journal Manager's, scenario 9)
  - "Loaded" heard after a search, a sort, a view chosen in the sidebar, a pager button or "Apply Filters" (Rule 5; the same word in the same place as on the landing, scenario 1)
  - a phrase of nothing but common words or punctuation listing nothing (Rule 6; the empty list of scenario 3's single letter)
  - the search box emptied by hand bringing the full view back (Rule 6; as its X does, scenario 3)
  - "Categories" as a box that suggests names, on a journal with eight or more (Fields; it answers to typing as "Assigned To Editor" does, scenario 5)
  - the empty activity cell of a submission published from Production (Rule 9i; the cell of the one in production, scenario 1)
- **Register carries it**:
  - A1 (no view of a Section Editor's or an assistant's listing their declined submission; Rule 7)
  - A2 ("Complete submission" landing the editor in the author's wizard, and the confirmation email going to the author when the editor submits the draft)
  - A3 (the conflict notice saying "Journal Manager" whoever is looking)
  - A8 (the opt-out labelled "Weekly email of outstanding tasks", and offered to every account and on a preprint server)
  - A9 (a Site Administrator without Journal Manager in the journal, left with Reader, Reviewer, Author, Section Editor or an assistant role)
  - A10 (the pager's "Next" announced as plain "Next")
  - A15 (no sort state told to a screen reader; Rule 5)
  - A16 (paging repeats and skips submissions sharing one date and time; Rule 5)
  - A18 (a search address with no view, or one the account lacks, opening "Assigned to me" without its search, the filters kept in one case and dropped in the other, the sort kept in both; Rule 4)
  - A19 ("Loaded" heard before the rows arrive, not at all at an address naming its view, and at sign-in not by a Section Editor on a press or a preprint server; Rule 5)
  - A20 (a round whose every reviewer was cancelled or declined reading "All reviews are confirmed and a decision is needed."; Rule 9e)
  - A22 ("Assigned To Editor" changing nothing on some views and overruling "Needs editor"; Actors row 6)
  - A23 (no search by author name for an account asked to review; Rule 6)
  - A24 (a bookmarked filter on a deleted category opening an empty view with no chip; Rule 4)
  - A25 (a filter applied from page 2 showing "No Items" under a heading that counts a match; Rule 8a)
  - A26 (an assistant's "Assign Editor" opening a window that refuses them; Rule 9d)
  - A27 (the monthly email's limit of 20 not kept; Side effects)
  - A28 (the monthly email listing incomplete submissions; Side effects)
  - A29 (a review never marked unread once its window was opened before the review came {OJS OMP}; Rule 10)
  - OMP1 (no series filter on a press)
  - OMP2 (a book in External Review showing the Internal Review round's reviewers on its row, most of their buttons refused; Rule 10)
  - *My Submissions*, A9 (the ticks that outlive "Cancel" above the list), A10 (a cancelled upload listed under "Author revisions submitted" {OJS OMP}) and A11 (the empty last page after a deletion) (Rules 2, 12)
  - *My Submissions*, OJS1 (a Section Editor or an assistant offered published issues alone {OJS}; Fields, "Issues")
  - *Categories*, A30 (letters left typed in a long "Categories" list choosing the first suggestion; Fields)
  - *Reviewer assignment & management*, A51 (a Funding Coordinator's reviewer search refused {OJS OMP}; Rule 10)
- **No seed**:
  - the first press on "Days" putting the fewest days on top and the second the most (Rule 5): no seed makes a submission idle, so every row reads 0
  - an issue found by part of its title {OJS} (Fields): no seed gives an issue a title
  - a ring reading 1 for tomorrow in the first and the last hour of the site's day {OJS OMP} (Rule 10): no seed sets the site's clock
  - the monthly "Outstanding editorial tasks for {journal}" email: its recipients, its opening and closing lines, its list and links, and the Tasks panel showing no task for it {OJS OMP} (Actors row 8, Side effects): no seed runs the monthly task
  - nothing sent to editors with nothing outstanding, to accounts opted out by either box of the setting, to removed accounts, to assistants or to Site Administrators (Side effects, Settings)
  - a preprint server sending no monthly email (Side effects)
- **Owned by another feature**:
  - the Reviewer's and Author's sidebar groups beside the editorial one (Rule 1; *Reviewer's review*, scenario 1; *My Submissions*, scenario 3)
  - the old submissions address forwarding to the account's home list (Rule 4; *My Submissions*, "Landing")
  - the ticks that Escape in the dialog, a panel opened and closed and the open view's own entry keep, a reload dropping them, and the "Error" window for a ticked draft submitted meanwhile (Rule 12; *My Submissions*, scenario 2)
  - an Editorial Board Member's "View" and typed address ending on an empty panel under "Error" (Actors row 5, Rule 7; *Workflow screen & stage access*, OPS1)
  - the side effects of the row and popover actions (Side effects; *Stage participants*; *Reviewer assignment & management*, scenarios 1, 6, 11 and 12)
  - what "Reinstate Reviewer" does once confirmed in its window, the reviewer put back on the round (Rule 10; *Reviewer assignment & management*, scenario 11)
  - "Confirm" on a request nobody has answered, taken on a journal and refused on a press {OJS OMP} (Rule 10; *Reviewer assignment & management*)
  - the site's time zone on Administration › "System Information" (Rule 10; *System administration & jobs*)
  - disabling submissions hiding "Start A New Submission" (Settings; *Submission wizard*, scenario 7)
  - My Submissions and the reviewer's list reusing the table, search, filters and selection (Cross-feature; *My Submissions*, scenarios 2 and 3; *Reviewer's review*, scenario 1)
  - what "View" opens (Cross-feature; *Workflow screen & stage access*, scenario 1), the "Assign Editor" window (*Stage participants*) and the Add Reviewer window (*Reviewer assignment & management*, scenario 1)
  - an incomplete submission's workflow panel opened by its typed address, and what the panel offers a draft (Rule 9c; *Workflow screen & stage access*, scenario 6)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-26), unreviewed unless
an entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A10](#a10) | Paged lists: a screen reader announces the pager's "Next" as plain "Next", unlike its "Go to …" neighbours | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A15](#a15) | A screen reader is never told which column the submissions list is sorted by, or in which direction | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A16](#a16) | Paging a view whose submissions share a submission date and time shows some on several pages and others on none | 🐞 | medium | — |
| [A1](#a1) | Section editors and assistants have no "Declined" view, so their declined submissions vanish from the dashboard | 🐞 | high | issues (claude), 2026-12-07 — re-verified |
| [A19](#a19) | On the submissions dashboard a screen reader hears "Loaded" before the list arrives, and nothing on a reload | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [OMP2](#omp2) | A book in External Review shows the Internal Review round's reviewers on its dashboard row, most of their buttons refused | 🐞 | user-visible | — |
| [A22](#a22) | The "Assigned To Editor" filter changes nothing on "Assigned to me" and the review views, and turns "Needs editor" into a list of submissions that have one | 🐞 | minor | — |
| [A25](#a25) | A filter applied from page 2 shows "No Items" although the heading counts a match | 🐞 | minor | — |
| [A26](#a26) | An assistant's row offers "Assign Editor", and pressing it only says they may not | 🐞 | minor | — |
| [A27](#a27) | The outstanding-tasks email lists more than 20 submissions | 🐞 | minor | — |
| [A28](#a28) | The outstanding-tasks email lists incomplete submissions as new ones waiting for a decision | 🐞 | minor | — |
| [A2](#a2) | Editors are offered "Complete submission" on other people's incomplete submissions, landing them in the author's wizard | ❓ | minor | — |
| [A3](#a3) | The author/reviewer conflict notice always says "as a Journal Manager", whoever is looking, on presses and preprint servers too | ❓ | minor | — |
| [A8](#a8) | The profile's opt-out for the monthly outstanding-tasks email is labelled "Weekly email of outstanding tasks", and every account has it, on a preprint server, which sends no such email, too | ❓ | minor | — |
| [A9](#a9) | A Site Administrator without Journal Manager in the journal is let in without views: a page headed "undefined ({total})" over the whole journal's submissions, whose controls fail | ❓ | minor · crash: script | — |
| [A18](#a18) | An address with a search phrase but no view, or a view the account lacks, opens "Assigned to me" with the phrase dropped | ❓ | minor | — |
| [A20](#a20) | A round whose every reviewer was cancelled or declined reads "All reviews are confirmed and a decision is needed." on the dashboard row | ❓ | user-visible | — |
| [A23](#a23) | A Section Editor or assistant who has ever been asked for a review finds nothing on the dashboard by an author's name | ❓ | minor | — |
| [A24](#a24) | A bookmarked filter on a category deleted since shows an empty view with nothing saying a filter is on | ❓ | minor · crash: script | — |
| [A29](#a29) | A review is never marked unread on the dashboard if an editor opened "View details" while the request was still unanswered | ❓ | minor | — |
| [OMP1](#omp1) | A press's filter panel never offers a series filter, however many series exist | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Section editors and assistants have no "Declined" view, so their declined submissions vanish from the dashboard** · 🐞 · high.
A section editor (a press's series editor, a server's moderator), or a
user in an assistant-level role such as Funding coordinator, can be
assigned to a submission that is then declined. From then on the
submission is missing from every view of their editorial dashboard.
Their side menu has no "Declined" entry, while a journal manager's has
one and lists the submission there. They are not told of the decline
either: it notifies only the author, and the reviewers when it comes
after review.
Nothing on their dashboard brings the submission back, the search box
included (Rule 7); only its address opens it, and for an Editorial Board
Member not even that. Declines before and after review are both affected,
and so are submissions declined before an upgrade from 3.4.
Until 3.4 the "Archived" tab listed it for them (Rule 3): a regression, not a choice. Upstream:
`pkp/pkp-lib#13347`.
Basis: probe, 2026-12-07 and 2026-12-28. <sup>a1</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 found that an assigned Editorial Board Member, whose role has no workflow stage, cannot open the declined submission by its address either: an empty panel under "Error" (OJS, OMP, OPS, where it is the only assistant role); the report's Summary and Way round say that the address opens it; no class or method the report names is touched (2026-12-28)

<a id="a2"></a>
**A2 — "Complete submission" hands an editor the author's wizard** · ❓ ·
minor.
An incomplete submission's row on the editorial dashboard offers "Complete
submission", the same button the author gets. Pressing it opens the
author's submission wizard on someone else's draft, where the editor
can edit and submit it. The closing screen tells the manager "you've been
emailed a confirmation for your records" {OJS OMP}, but that email goes to
the author, who stays the submission's only participant. A preprint
server's closing screen reads "Thank you for submitting your preprint. You
can now post your preprint publicly." Expected: a control suited to a
manager, or none.
Question: is it intended that editors complete an author's draft? Lean:
intended but rough. Managers may legitimately finish a stuck draft, and the
page offers no other way in; the row otherwise has no "View" at all.
Basis: probe, 2026-12-28. <sup>a2</sup>

<a id="a3"></a>
**A3 — The conflict notice always says "Journal Manager"** · ❓ · minor.
The notice on a conflict row (Rule 9a) is a fixed sentence: "You cannot
access this submission as a Journal Manager since you are the author…". It
is shown unchanged to a Site Administrator, and on presses and preprint
servers where the role is called Press Manager or Preprint Server Manager.
The reviewer variant has the same fixed wording.
Question: should the notice name the viewer's actual role, or drop the role
mention? Lean: a wording oversight. It is a single shared sentence with no
app-level rewording; harmless, but it reads wrong outside OJS.
Basis: probe + code. <sup>a3</sup>

<a id="a8"></a>
**A8 — The outstanding-tasks opt-out says "Weekly"** · ❓ · minor.
The profile's notification settings name the opt-out for the
outstanding-tasks email "Weekly email of outstanding tasks", but the email
goes out monthly (Side effects). The email's Unsubscribe page has the same
words {OJS OMP}. Every account has the setting, under "Editors": authors,
readers, reviewers {OJS OMP}, assistants and Site Administrators too, whom
the email never reaches. A preprint server, which never sends the email,
offers it as well.
Question: which is wrong, the label or the schedule? Lean: the label. The
task is deliberately registered to run monthly on the 1st, so the label
reads like a leftover from an earlier cadence; on a preprint server the
control opts out of nothing.
Basis: probe, 2026-12-28. <sup>a8</sup>

<a id="a9"></a>
**A9 — A Site Administrator without Journal Manager is let in, then given no views** · ❓ · minor · crash: script.
The dashboard admits any Site Administrator but takes its views from their
roles in the journal. With Reader as their only role there, the page opens
under an "Error" dialog ("The current role does not have access to this
operation.", "OK"), headed "undefined ({total})": no view name, and the
count of a list that holds every submission in the journal. The sidebar's
"Editor Dashboard" holds "Start A New Submission" alone. With Author as
their only role, or with Reviewer {OJS OMP}, the page is the same without
the dialog.
The page fails at each press there. Searching, sorting and filtering
change the box, the chip and the address but not the rows, until a reload
applies them ("undefined (1)"); "Next" moves the line under the list over
the same rows. "View" opens an empty panel, under the "Error" window with
Reader or Reviewer left; with Author left, a panel with the title, the
stage and "Library" and nothing below. With Reader left, a bulk deletion
goes through, then an "Error" window says "The current role does not have
access to this operation.".
With Section Editor or an assistant role left instead, "More Actions" and
the "Assigned To Editor" filter stay over views that list by assignment
(Rule 3), except that the five views from "Needs reviews" to "Author revisions
submitted" {OJS OMP} list the whole journal's submissions beside badges
that count the assigned ones. Rows of submissions with a reviewer show no
editorial activity and no "View" {OJS OMP}
([→ finding](U08-navigation-menus-and-site-chrome.md#a22)): all of them on
the page without views, and the unassigned ones in the five review views.
Expected: the journal's submissions under named views, or the
access-denied page any Reader gets here.
Question: should the Site Administrator role count on this dashboard
without Journal Manager in the journal? Lean: one of the two gates is
wrong; the page and its lists admit the administrator while the views
leave them out.
Basis: probe, 2026-12-28. <sup>a9</sup>

<a id="a10"></a>
**A10 — Paged lists: a screen reader announces the pager's "Next" as plain "Next", unlike its "Go to …" neighbours** · 🐞 · low.
Under a list that runs to more than one page, a screen reader announces
the pager's buttons as "Go to Previous", "Go to Page 1", "Go to Page 2"
and plain "Next". Expected: "Go to Next", like its neighbours. Every
button works as labelled, so nothing is lost and no way round is needed;
only the announced name is out of line. The same pager sits under the
other paged lists of the back office, such as users and invitations, Jobs,
DOIs, Announcements, Institutions, the press's Catalog and "Add
Reviewer". The editorial dashboard shows it
past 30 submissions, the Users list past 25 users.
Basis: probe + code, 2026-10-04. <sup>a10</sup>

<a id="a15"></a>
**A15 — A screen reader is never told which column the submissions list is sorted by, or in which direction** · 🐞 · low.
On the submissions dashboard, a click on the "ID" header sorts the rows
by ID, highest first. A second click sorts them lowest first, and a
third returns the default order. "Days" cycles the same way, the fewest
days first. These are the only two columns that sort. A screen reader is
told none of this: in every state, no header says that the list is sorted
by it, or in which direction. A screen-reader user learns the order only by reading the
rows. The shared table header never sets the sort state, so every list
of the dashboard has it: the editors' views, an author's "My
Submissions" and a reviewer's list.
Basis: probe, 2026-10-21 and 2026-12-28. <sup>a15</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 found that the first press on "Days" puts the fewest days on top and the second the most, while the address says descending, then ascending; the report's Summary says that "Days" works the same way as "ID", and its Expected has "Days" announced as descending after the first press; the Cause, `aria-sort` in `TableColumn.vue`, is not touched (2026-12-28)

<a id="a16"></a>
**A16 — Paging a view repeats some submissions and skips others** · 🐞 · medium.
A person paging through a view expects to meet each submission once.
When submissions in the view share one submission date and time, as
Native XML imports dated on one day do, some show on two or more
pages and others on none, and nothing on screen says so. On a journal
whose "Active submissions" read "Showing 1 to 30 of 272", its 10 pages
showed 272 rows but only 234 different submissions, one of them on five
pages; on a press, 235 of 272; and on a preprint server, 70 preprints
made within seconds of each other showed 69 different ones on three pages.
An editor paging for a submission can miss it. The Native XML
tool's export list pages the same way
([Import & export A24](U63-import-export.md#a24)).
Basis: probe, 2026-10-04 and 2026-12-28. <sup>a16</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 saw the dashboard of a preprint server repeat one preprint and skip another in two of three runs, on 70 preprints seeded within seconds of each other, not imported; the report has the server's dashboard from the code alone; the Cause, `PKP\submission\Collector::getQueryBuilder()`, is not touched (2026-12-28)

<a id="a18"></a>
**A18 — A search address without a usable view opens a different list** · ❓ · minor.
A person who opens a dashboard address carrying a search phrase expects
that search. When the address names no view, or a view the account's
sidebar does not offer, the page opens "Assigned to me" instead and
drops the phrase without a message, the search box empty. The filters stay
on, with their chips, when the address names a view the account lacks;
when it names no view at all they are dropped with the phrase. A sort
stays on in both. A Journal Manager's "Needs editor" search link opened by
a Section Editor shows the Section Editor's own assigned submissions, with
nothing saying the search was dropped; a hand-typed address holding only a
phrase shows a Journal Manager "Assigned to me" in full. With a view the
account has, the same phrase is kept.
Question: should such an address keep its search on the landing view?
Lean: 🐞; the address is the page's record of a search (Rule 4), and
dropping it silently shows submissions the person did not ask for.
Basis: probe, 2026-10-05 and 2026-12-28. <sup>a18</sup>

<a id="a19"></a>
**A19 — On the submissions dashboard a screen reader hears "Loaded" before the list arrives, and nothing on a reload** · 🐞 · low.
A screen-reader user expects to hear "Loaded" once the list's rows are
on screen. After a search, a filter, a sort, another page or a view chosen
in the sidebar, the page says "Loaded" the moment it asks for the new
list, before the rows arrive, so the user is told the list is ready while
it is still loading.
When the page opens at an address that already names its view, as every
reload and every bookmarked view does, nothing is said once the list
arrives. At an address with no view, as signing in opens, "Loaded" is
heard, there too before the rows, by a Journal Manager on every app and by
everyone on a journal; on a press or a preprint server a Section Editor,
an author and {OMP} a reviewer hear nothing, unless the press or server
has eight or more categories. The same holds for an author's and a
reviewer's lists, which are built on the same page.
Basis: test run + code, 2026-11-16; probe, 2026-12-28. <sup>a19</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 adds two moments at which "Loaded" comes before the rows, a pager button and "Apply Filters", and narrows the third: at an address with no view only an account whose Filters panel holds a box that suggests names ("Issues", "Assigned To Editor", "Categories" from eight on) hears it, so on a press and a preprint server a Section Editor, an author and a reviewer hear nothing at sign-in; the report's Summary has it for everyone; the Cause, the `watch` in `dashboardPageStore.js`, is the same (2026-12-28)

<a id="a20"></a>
**A20 — A round with only cancelled reviewers claims confirmed reviews** · ❓ · user-visible.
With no "Minimum Confirmed Reviews Required" set, when every reviewer on
the current round has been cancelled, the submission's Editorial Activity
cell reads "All reviews are confirmed and a decision is needed." above the cancelled reviewer's icon, though
no review exists and none was confirmed. Expected, by Rule 9e: the
per-reviewer indicators alone. A round whose reviewers all declined
takes the same sentence, as on the review stage ([Review stage & rounds
A4](U26-review-stage-and-rounds.md#a4)). With a minimum set the row shows
the icons alone. Seen on a press and on a journal.
Question: what should the cell say for a round whose reviewers were all
cancelled or declined? Lean: as for A4 of the review stage, "a decision
is needed" can stand, "all reviews are confirmed" is wrong.
Basis: test run + probe + code, 2026-11-12 to 2026-12-28. <sup>a20</sup>

<a id="a22"></a>
**A22 — "Assigned To Editor" is ignored on some views and overrules another** · 🐞 · minor.
A Journal Manager picks an editor under "Assigned To Editor" and applies
it. On "Active submissions" and the stage views the list narrows to that
editor's submissions. On "Assigned to me", and on "Needs reviews",
"Awaiting reviews", "Reviews submitted", "Reviews overdue" and "Author
revisions submitted" {OJS OMP}, the chip appears and the list stays as it
was. On "Needs editor" {OJS OMP} the list changes to the chosen editor's
submissions, which have an editor. Expected: each view narrowed to the
chosen editor's submissions, and none under "Needs editor".
Basis: probe, 2026-12-28. <sup>a22</sup>

<a id="a23"></a>
**A23 — An editor who also reviews cannot search by author name** · ❓ · minor.
A Section Editor's search for an author's family name lists that author's
submissions. Once the same account has been asked to review any
submission, even a declined or finished request, the same search
lists nothing by that name, on every view, while words of the title still
work. "Assigned to me" does the same to a Journal Manager. A Journal
Manager who filters "Active submissions" by such an editor finds nothing
by author name either. Nothing on screen says why.
Question: should one review request switch off author names for all the
submissions an editor handles? Lean: too wide; the names need hiding only
for the submissions the person reviews.
Basis: probe, 2026-12-28. <sup>a23</sup>

<a id="a24"></a>
**A24 — A bookmarked filter on a category deleted since shows an empty view with nothing saying a filter is on** · ❓ · minor · crash: script.
A Journal Manager opens a bookmarked address whose filter names a category
that has been deleted since. The view reads "Active submissions (0)" over
"No Items", beside a sidebar badge of 1. The page fails where it should
show the filter: there is no chip and no "Clear Filters". Before the
deletion the same address showed "Categories: Birds". Expected: the filter
dropped, or a chip to drop it with.
Question: should an address that filters by something deleted since drop
that filter? Lean: 🐞; the person sees an empty journal and nothing on
screen says why.
Basis: probe, 2026-12-28. <sup>a24</sup>

<a id="a25"></a>
**A25 — A filter applied from page 2 shows "No Items" although the heading counts a match** · 🐞 · minor.
A Journal Manager on page 2 of "Active submissions (31)" applies a filter
that one submission matches. The list reads "Active submissions (1)" over
"No Items" and "Showing 31 to 1 of 1", with no pager to go back with. A
reload shows the submission. Expected: the match, on page 1.
Basis: probe, 2026-12-28. <sup>a25</sup>

<a id="a26"></a>
**A26 — An assistant's row offers "Assign Editor", and pressing it only says they may not** · 🐞 · minor.
{OJS OMP} An assistant assigned to a submission without a deciding editor
is offered "Assign Editor" on its row. For a Funding Coordinator or a
Copyeditor the "Assign Participant" window then holds only "The current
role does not have access to this operation."; for an Editorial Board
Member, "You don't currently have access to that stage of the workflow.".
Expected: no button for a role that cannot assign.
Basis: probe, 2026-12-28. <sup>a26</sup>

<a id="a27"></a>
**A27 — The outstanding-tasks email lists more than 20 submissions** · 🐞 · minor.
{OJS OMP} The monthly email is built to stop at 20 submissions, but keeps
to no one limit. A Section Editor with 23 new submissions gets all 23
listed; one with 23 submissions idle in copyediting gets 21. Expected: one
limit for all.
Basis: probe + code, 2026-12-28. <sup>a27</sup>

<a id="a28"></a>
**A28 — The outstanding-tasks email lists incomplete submissions as new ones waiting for a decision** · 🐞 · minor.
{OJS OMP} An incomplete submission the editor is assigned to stands in the
monthly email as "A new submission is waiting to be sent for review or
declined.", and its link opens the draft's panel, though its author has not
submitted it. Expected: not listed until it is submitted.
Basis: probe + code, 2026-12-28. <sup>a28</sup>

<a id="a29"></a>
**A29 — A review is not marked unread if its window was opened before the review came** · ❓ · minor.
A Journal Manager presses "View details" on a reviewer's unanswered request
and closes the window. The reviewer then accepts and submits the review.
The reviewer's popover on the dashboard then offers "View recommendation"
from the start, though no editor has opened the review. Expected: "View unread
recommendation" until one does. "Review completed on {date}" still shows
that the review is in. Seen on a journal.
Question: should opening the window before there is a review count as
reading it? Lean: 🐞; the button's words are about the recommendation, and
there was none to read.
Basis: test run, 2026-12-28. <sup>a29</sup>

### OMP

<a id="omp1"></a>
**OMP1 — No series filter on a press** · ❓ · minor.
A press's Filters panel never offers a series filter, even when the press
has several series. On a journal or preprint server with more than one
section, the same panel lists the Section field. The omission is
dashboard-wide; the author's list records the same fact
([→ My Submissions](U22-my-submissions.md)).
Question: is the missing series filter a product choice? Lean: intended. A
series, unlike a section, is an optional shelf not every submission has.
Worth a ruling since the shared machinery supports it.
Basis: probe + code. <sup>omp1</sup>

<a id="omp2"></a>
**OMP2 — A book in External Review shows the Internal Review round's reviewers on its dashboard row** · 🐞 · user-visible.
An editor expects a book's row to show the reviewers of the round its
Stage cell names. A book sent from Internal Review round 1 to External
Review round 1 shows, once the external round has a reviewer, an
indicator for every reviewer of Internal Review round 1 as well,
declined and cancelled ones included, each popover naming the internal
reviewer and that review's status. The External Review stage's
Reviewers panel lists only its own reviewers. The row adds the reviewers
of the internal round with the same number: External Review round 2 shows
its own alone only when there was no Internal Review round 2. Beside a
confirmed external review the row reads "All reviews are confirmed and a
decision is needed." over an unanswered internal reviewer's ring. From an
internal reviewer's
indicator every button, "View details" and "View unread recommendation"
included, opens a window reading "You have been denied access because you
do not seem to be a valid reviewer for this monograph."
The assigned Press Editor, Series Editor and Funding Coordinator and an
unassigned Press Manager all see it, on "Assigned to me" and "Active
submissions". Expected: the current round's reviewers alone, as a
journal's round 2 row shows.
Basis: probe, 2026-12-18 and 2026-12-28. <sup>omp2</sup>

### Retired

<a id="a4"></a>
**A4 — Cancelled-by-editor popover blames the reviewer** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13473, for pkp/pkp-lib#13472).

<a id="a6"></a>
**A6 — The overdue-review popover talks about a response** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13473, for pkp/pkp-lib#13472).

<a id="a5"></a>
**A5 — Submissions dashboard: a sort switched off stays in the address and comes back on reload** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12736).

<a id="a7"></a>
**A7 — Declined and cancelled reviewers vanish for assistants** · ✅ · retired. Fixed upstream (pkp/pkp-lib#14027, for pkp/pkp-lib#14025).

<a id="a12"></a>
**A12 — In French the dashboard shows raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a13"></a>
**A13 — The recommending editors' line may read a code in French** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a11"></a>
**A11 — One chip per field, or per value?** · ✅ · retired. Settled on screen: one chip per value, each X dropping its own.

<a id="a17"></a>
**A17 — With strict mode on, every global search fails** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — A recommending editor's row before they record** · ✅ · retired. Settled on screen: it reads as Rule 9e.

<a id="a21"></a>
**A21 — A countdown ring's days late in the site's day** · ✅ · retired. Settled on screen: tomorrow reads 1 in the site's last and first hour.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-28: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. Live probes are dated where
they stand. A probe dated 2026-12-28 was driven on that code, on scratch
contexts with throwaway accounts, two runs per app with the same answer
unless it says otherwise; "three apps" in it means OJS, OMP and OPS. The
scripts are kept as `k1.js` to `k4.js` in
`lines/stable-3_5_0/shared/playwright/checks/U23-stable-3_5_0/K1/` to `K4/`.
Unless a note names this version, a probe with an earlier date was driven on
the apps' development line, and the code it exercised reads the same here.
Where the code differs, the claim has a note driven on this version (v1 to
v12, v14, a9, a18, a22 to a29, omp2).

<a id="fn-a"></a>
**a — page, ops and role gates.** Page `dashboard`, op `editorial`:
`PKP\pages\dashboard\PKPDashboardHandler` — role assignment
`ROLE_ID_SITE_ADMIN | ROLE_ID_MANAGER | ROLE_ID_SUB_EDITOR |
ROLE_ID_ASSISTANT` → `editorial`; `reviewAssignments` (reviewer) and
`mySubmissions` (author) are the other faces of the same page (their
features' specs). The op sets `DashboardPage::EditorialDashboard` and
`selectedRoleIds` to the four editorial roles; the bare page address (no
op) redirects home. All three app subclasses
(`APP\pages\dashboard\DashboardHandler`) override only `setupIndex()`
(page-init payload: app forms, constants) and `getSubmissionFiltersForm()`
— the op roster, role gates and view logic are uninherited-shared (chain
check 2026-08-26). Client side: `DashboardPage.vue` mounted from
`lib/pkp/templates/dashboard/editors.tpl`; the three apps run identical
`src` files (preamble), positive shared-code evidence for the
client-side claims. Live-probed 2026-08-26 (author leg all three apps,
reviewer leg OJS + OMP): an author-only or reviewer-only account typing
the dashboard address gets the access-denied page — "The current role does
not have access to this operation." Live-probed 2026-09-28 (all three
apps, two runs; Actors row 1, A9): a Site Administrator whose only role in
the journal is Reader is let through the page gate (the site-wide
administrator role satisfies `ROLE_ID_SITE_ADMIN`); what the page then
shows on this version is fn-a9. A Site
Administrator with no role at all in a journal cannot be reached on a test
install: creating a journal enrols its creator as Journal Manager
(`PKPContextService::add()`), and the screens never end a Site
Administrator's last role in a journal.

<a id="fn-b"></a>
**b — the view roster.** `PKP\submission\Repository::getDashboardViews()`
→ `mapDashboardViews()`; a view's role list gates who gets it
(`filterViewsByUserRoles`). Editorial-relevant role lists:
`TYPE_NEEDS_EDITOR` = admin+manager; `TYPE_DECLINED` = admin+manager
(+author — the author's own list); every other editorial view = all four
roles. Labels: `submission.dashboard.view.*` — verbatim strings in the
Rule 2 table ("Assigned to me", "Active submissions", "Needs editor",
"All in submission stage", "Needs reviews", "Awaiting reviews", "Reviews
submitted", "Reviews overdue", "Author revisions submitted" (editorial
label of `revisionsSubmitted`), "All in review stage" (the `reviewAll`
string — rendered both for OJS's `TYPE_REVIEW_EXTERNAL` view and OMP's
`TYPE_REVIEW_ALL`; the `reviewExternal` key "All in peer review" is no
longer used by the map — live-probed 2026-08-26, OJS entry label read
"All in review stage"), "All in copyediting stage", "All in production
stage", "Scheduled for publication", "Published", "Declined"). Slice definitions: status queued
(active views), `isUnassigned` (needs-editor), stage filters,
`numReviewsConfirmedLimit` vs the context's required reviews
(needs-reviews), `awaitingReviews`, `reviewsSubmitted`, `reviewsOverdue`,
`revisionsSubmitted`, status scheduled / declined; the published view
filters by `PKPSubmission::STATUS_PUBLISHED`. OMP override
(`omp/classes/submission/Repository.php::mapDashboardViews()`): drops
`TYPE_REVIEW_EXTERNAL`, appends `TYPE_REVIEW_ALL` spanning
internal+external review — the sidebar nevertheless renders the entry in
stage order, between "Author revisions submitted" and "All in copyediting
stage" (live-probed 2026-08-26 on two presses; the sidebar orders entries
independently of the repository's collection order). OPS override passes
a reduced type list: assigned, active, production, scheduled, published,
declined. Roster, order and labels live-probed 2026-08-26 per app and
role: manager rosters match the Rule 2 table (OPS manager = the six
OPS-column entries); Section Editor / Series Editor / Moderator and
assistant rosters match too (the assistant's = the Section Editor's), with
no "Needs editor" and no "Declined" for any of them. View membership of an
incomplete draft, live-probed 2026-08-26: it lists under exactly "Active
submissions", "Needs editor" and "All in submission stage" (OJS + OMP) —
incomplete drafts count into "Needs editor" — and under "Active
submissions" + "All in production stage" on OPS. The review slices,
live-probed 2026-08-26 (OJS + OMP, identical three-state matrix): "Needs
reviews" keeps a submission while a submitted review awaits confirmation
and drops it only once reviews are confirmed; "Awaiting reviews" lists
only outstanding requests; a required-reviews setting of 0 behaves as a
floor of one.
Live-probed 2026-11-18 (OPS `main`, two runs, a scratch server; Actors
preamble): an Editorial Board Member (an assistant-level group, role id
`ROLE_ID_ASSISTANT`, the preprint server's only one in
`registry/userGroups.xml`, with no workflow stage of its own) landed on
`dashboard/editorial?currentViewId=assigned-to-me` with the group
"Assigned to me", "Active submissions", "All in production stage",
"Scheduled for publication" and "Published", each "(0)" with one "No
Items" row (it was assigned to nothing); its "Filters" panel held "Days
since last activity" alone; "More Actions" was absent; a typed
`?currentViewId=needs-editor` or `declined` opened "Assigned to me (0)".
The server's manager had the same five plus "Declined".
Live-probed 2026-12-28 (Actors preamble and rows; Rule 2), every role the
apps ship: Copyeditor, Layout Editor, Proofreader, Funding Coordinator,
Designer, Indexer, Marketing and sales coordinator and Editorial Board Member
(OJS, OMP; on OPS the last alone) got the Section Editor's group, as did
Guest editor (OJS); Editor and Production editor (OJS, OMP) the Journal
Manager's. In every view the Journal Manager's heading total, badge and rows
agreed. "Reviews submitted" left out a submission in round 2 whose only
completed review was round 1's; it stood under "Needs reviews" (OJS, OMP).
"Needs reviews" with no minimum set, the same day (OJS, OMP, two runs each):
on a journal at the install default (0) it listed every submission on the
review stage but the one with a confirmed review, those with no reviewer, a
refused, an unanswered or a submitted request included; with a minimum of 2
emptied on the settings screen it listed the submissions with no confirmed
review and left out those with one or more. Code, lib/pkp `8b5600c3fc`:
`Repository::mapDashboardViews()` passes `Context::REVIEWS_REQUIRED_COUNT`
(1) as the limit where `getNumReviewsPerSubmission()` is 0.

<a id="fn-c"></a>
**c — scope.** `getDashboardViews()` computes
`canAccessUnassignedSubmission` = user holds admin or manager among the
page's roles; every view collector then either spans the context or is
`assignedTo($userId, $editorialRoleIds)`. The `assigned` API op takes
the same (`_submissions/assigned`). `TYPE_ASSIGNED` is `assignedTo` even
for managers — hence "Assigned to me" ≠ "Active submissions".
Live-probed 2026-08-26 on all
three apps: an unassigned submission appeared in none of a Section
Editor's (Series Editor's / Moderator's) views, with a same-session
positive control on the
assigned one; a Section Editor who authored a submission with no editorial
assignment found it in no editorial view (OJS leg), while their "My Submissions as Author" group listed it;
a manager's "Assigned to me" stood empty while "Active submissions"
listed the whole journal. The roles read are the journal's own
(`RoleDAO::getByUserId($userId, $contextId)`), so the site-wide
administrator role never counts toward `canAccessUnassignedSubmission`:
live-probed 2026-09-28 (all three apps, two runs), a Site Administrator
left with only Section Editor (Series Editor, Moderator) in the journal,
their Journal Manager role ended on screen and signed in afresh, got
"Assigned to me (1)" and "Active submissions (1)" (the list from
`_submissions/assigned`), no "Needs editor" and no "Declined" entry; the same journal
before the role was ended showed "Active submissions (2)" and both entries.

<a id="fn-d"></a>
**d — the sidebar.** `PKPTemplateManager::setupBackendPage()`:
`$menu['dashboards']` (label `navigation.dashboards` = "Editor Dashboard",
one submenu entry per view) built for
admin/manager/sub-editor/assistant role holders; `$menu['reviewAssignments']`
/ `$menu['mySubmissions']` for reviewer/author. Count badges fetched
client-side from `_submissions/viewsCount` (`SideNav.vue`); the badge
color flips to the attention variant for view ids
`reviews-overdue` and `reviewer-action-required`
(`ViewsWithAttentionBadge`). Counts refresh via the app store's
`triggerReloadViewsCount` after each list refetch. Live-probed 2026-08-26:
the "Editor Dashboard" group label renders verbatim (all three apps); "Reviews overdue" shows the attention color at
a count of zero, and an overdue review lists under the view with "Review
overdue by {n} days" in its activity cell (OJS + OMP). Count refresh
live-probed 2026-08-26: within one session, no reload, the sidebar badges
and the heading total moved after a bulk delete and after an editor
assignment made from a row (OJS; the OMP badge movement rechecked and
confirmed the same day). Delete from inside the workflow panel, live-probed
2026-09-02 (OJS, OMP, OPS, `manager.maya`, a declined scratch submission):
`openWorkflowModal()`'s `onClose` calls `fetchSubmissions()`, which triggers
the count reload through a five-second trailing throttle (`appStore.js`);
the browser sent `_submissions/viewsCount` right after the delete and the
sidebar read "6 Declined" → "5 Declined" (OPS "8 Declined" → "7 Declined",
heading "Declined (8)" → "Declined (7)") before any reload. A badge read
inside the throttle window shows the old number for up to five seconds,
which an earlier same-day observation ("4 Declined" beside "Declined (3)")
had taken for a lag until reload. With Reader as a Site Administrator's
only journal role, `_submissions/viewsCount` answers 401 on every
dashboard load, both in the session that ended their Journal Manager role
and after a fresh sign-in (live-probed 2026-09-28, all three apps; fn-a9).
Live-probed 2026-12-15 (Rule 13; OJS, OMP, OPS `main`, two runs each, a
scratch journal, the Journal Manager, no reload throughout): after a
bulk delete of one draft, then of two, the heading total moved with the
list's refetch right after "Confirm", and the badges "Active
submissions", "Needs editor" and "All in submission stage" followed 1 to
3 seconds later; "Assign Editor" on a row, completed in the "Assign
Participant" window, showed "User added as a stage participant." and
took "Needs editor" from 2 to 1 within 2.5 seconds (OJS, OMP; no OPS row
offers "Assign Editor" or any other assignment control, its rows
offering only "View" or "Complete submission"); a
declined submission's "Delete" and "Confirm" inside the panel moved
"Declined (1)" to "(0)" and its badge from 1 to 0 within 2 seconds.
Live-probed 2026-12-28 (Rule 13), three apps: "Decline Submission" in the
panel opened the decision's own page; after "Record Decision" the "Submission
Declined" window's "View Submission Summary" loaded the dashboard anew with
the panel open, and the heading, the rows and the badges behind it already
counted the decline; closing the panel moved nothing more. After "Confirm" or
"OK" on the list the heading changed within 1.0 s and the badges within 5.6 s,
with no page load. A reviewer added from a row moved "Awaiting reviews" the
same way (OJS, OMP).

<a id="fn-e"></a>
**e — addresses.** URL query params: `currentViewId`, `searchPhrase`,
filter params, `sortColumn`/`sortDirection`, `workflowSubmissionId` (+
`workflowMenuKey`, the open panel's menu position) — `dashboardPageStore.js` treats the URL as
the source of truth (an unknown `currentViewId` falls back to the first
view, dropping the phrase; the filters go only when the address names no
view: fn-a18). Legacy page `submissions`
(`PKP\pages\dashboard\DashboardHandler::index`) redirects through the
role-home logic — live-probed 2026-08-26 on all three apps during the
My Submissions build and re-probed the same day from the editorial side:
signing in as a manager lands on "Assigned to me", and the legacy
`{journal}/submissions` address forwards to `dashboard/editorial`.

<a id="fn-f"></a>
**f — heading, table, columns.** Heading `{currentView.name}
({itemCount})` + spinner (`DashboardPage.vue`). Editorial columns
(`useDashboardConfig.js::getColumns()`, default branch): `id` ("ID",
sortable), `title` ("Submissions"), `stage` ("Stage", label via
`getExtendedStageLabel` with a stage-colored dot rendered beside the
plain-text label — a small `rounded-full` span with a per-stage
background class, live-inspected 2026-08-26: the label sits in no bubble,
and the OPS incomplete row carries the same dot, labelled "Production"), `lastActivity` ("Days", sortable —
`DashboardCellSubmissionDays.vue`, days between `dateLastActivity` and
today), `activity` ("Editorial Activity"), `actions` ("Actions"). Page
size 30 (`PKPDashboardHandler::$perPage`); empty text "No Items"
(`grid.noItems`), "Loading" while fetching. Live-probed 2026-08-26: the
six header labels render identically on all three apps with sort controls
on ID and Days only; the heading carried its count ("Active submissions
(31)"); an empty view kept the full header row over the one "No Items"
row; a 31-row view showed "Previous / 1 / 2 / Next" pager buttons while a
1-row view showed none. The Stage cell of an incomplete submission read
"Incomplete" (OJS + OMP, live-probed 2026-08-26); OPS has no "Incomplete"
label — an incomplete preprint's read "Production". A review row's Stage
cell read "Review (Round 1)" (OJS) and "External Review (Round 1)" /
"Internal Review (Round 1)" (OMP), live-probed 2026-11-18 (two runs,
scratch journal and press).
Live-probed 2026-12-28 (Rule 5), three apps: on "Days" the first press wrote
`sortDirection=descending` and put the most recently active submissions, the
fewest days, on top; the second, `ascending`, the longest idle. A view chosen
while a sort was on kept it. From page 2, a sort stayed on page 2; a search
and another view started at page 1.
Sort-cycle and paging address behavior: fn-a5 and
the Rule 4 exceptions (paging XHR carries `offset`/`page` params; the URL
never does). The line under the list is `TablePagination.vue`
(`common.showingXofX`), and the pager (`Pagination.vue`, nav label
`common.pagination.label` = "View additional pages") renders only when
there is more than one page, "Previous" disabled on page 1 and "Next" on
the last. Live-probed 2026-09-28 (all three apps, two runs, 31 active
submissions): "Showing 1 to 30 of 31", after "Next" "Showing 31 to 31 of
31" with the one remaining row, and "Showing 0 to 0 of 0" on an empty
view; "Next" and "Go to Page 2" fetched `offset=30`, "Previous" and "Go
to Page 1" `offset=0`; the address stayed `?currentViewId=active`
throughout and a reload returned to page 1 with 30 rows. The load
notice is `dashboardPageStore.js` calling `announce(t('common.loaded'))`
into the page's `aria-live="polite"` region as a new list is requested,
not once it arrives, and not for the first list (fn-a19).
Live-probed 2026-09-30 (all three apps, two runs): the region held
"Loaded" on arrival and after a search in English (Journal Manager), and
its code (fn-a12) on arrival for the Journal Manager and the Section
Editor and after a search or a sort in French; it was empty on later
reads, and the page's visible text never held it.

<a id="fn-g"></a>
**g — in-page search.** `DashboardControlSearch.vue` (the shared
`Search.vue`, which emits the phrase on `keyup`, debounced by 250 ms, or
when its X, `common.clearSearch` = "Clear search phrase", is pressed),
label `editor.submission.search` = "Search submissions, ID, authors,
keywords, etc."; sets the `searchPhrase` URL param and resets to page 1; the
phrase rides `submissionsQuery` alongside the view's own criteria — it
narrows, never widens. `DashboardActiveFilters.vue` renders chips for
filters only (`common.filterRemove`), with "Clear Filters"
(`common.filtersClear`). The store's view watcher runs
`resetSearchPhrase()`. Matching: `PKP\submission\Collector::getQueryBuilder()`
joins the words of `SubmissionSearchIndex::filterKeywords()` with OR, each
looked for in the indexed text (whole word), the title, the authors'
names and ORCID iD (part of a word) and, for a word of digits, the
submission ID. A phrase that begins as a DOI does is matched as a DOI. On
this version: v3 to v6. Live-probed 2026-08-26 (OJS): the placeholder
renders verbatim; the phrase matched a title, a numeric submission ID and
an author's family name.
Live-probed 2026-10-05 (Rule 6; OJS, OMP and OPS `main`, two runs each,
a scratch Journal Manager and a scratch Section Editor, Series Editor or
Moderator, the phrase committed with Enter there, on scratch journals whose titles and abstracts held no digit
except where named): the box's accessible name and placeholder read
"Search submissions, ID, authors, keywords, etc."; a submission's ID,
with no digit anywhere in its text, listed it alone ("Active submissions
(5)" → "(1)"), also through the address `?currentViewId=active&searchPhrase={ID}`;
another's ID listed it with "Report number {ID} on lakes" and "Code
{ID}7 river notes" ("Active submissions (3)"; OJS 116 / 1167, OMP 110 /
1107, OPS 67 / 677); "20", which no ID or text held, gave "Active
submissions (0)"; "Zephyr" listed only the one submission by that
author. Abstracts holding the digits were not tried. The phrase rode the
view's own criteria in the `_submissions` request (`status[]=1`,
`assignedWithRoles…`, `isUnassigned`): a declined submission's ID on
"Active submissions" gave (0); on "Needs editor" (OJS, OMP) an ID whose
submission had an editor gave "Needs editor (0)"; the Section Editor's
"Assigned to me" gave (1) for an assigned ID and (0) for another.
Committing "study" from page 2 of "Active submissions (32)" landed on
page 1 (30 rows, "1" `aria-current`, `offset=0&page=1`).
Live-probed 2026-12-28 (Rule 6), three apps: text put into the focused box
with no key event stood there over the full list, and was searched at the
next key pressed in the box. It was inserted by the script, not pasted from a
mouse menu.

<a id="fn-h"></a>
**h — no search across the views.** `PKPTemplateManager::setupBackendPage()`
gives the dashboards group its views and "Start A New Submission" only, and
`SideNav.vue` has no search item; `DashboardView` has no search view, and
`PKPDashboardHandler::getViews()` adds none. Every view of a Section Editor
or an assistant excludes the declined status (fn-b). On screen: v3.

<a id="fn-i"></a>
**i — filters.** `PKPSubmissionFilters` (shared):
`addSectionFields()` (skipped when the context has exactly one section;
it counts and lists every section, with no active or editor-only
condition; label `section.section`), `addAssignedTo()` (gated `isManagerOrAdmin()`,
label `editor.submissions.assignedTo` = "Assigned To Editor"; suggest list
from the users API restricted to manager+sub-editor role ids),
`addCategories()` (when any exist; `FieldOptions` up to `OPTIONS_MAX` = 7,
`FieldAutosuggestPreset` above; v8), `addDaysSinceLastActivity()`
(`FieldSlider` 0–180, label `submission.list.daysSinceLastActivity`; v7);
the slider's direction live-probed 2026-08-26 (OJS): a value N keeps only
rows with idle days at or above N — a value of 5 against an all-Days-0
list emptied it.
OJS subclass adds `addIssues()` (no existence check; label
`issue.issues`; v9); OMP subclass rebuilds the form *without* section fields
(OMP1); OPS subclass = shared set. The same form serves every dashboard
page — the role, not the page, decides the "Assigned To Editor" field
(probed 2026-08-26 on the author's list: a Manager+Author account gets it
there too — recorded in *My Submissions*). Modal
`DashboardModalFilters.vue`: title `common.filter` = "Filters", buttons
"Clear Filters" / "Apply Filters" (`dashboard.applyFilters`); apply emits
the form state into the URL params and closes. Live-probed 2026-08-26 on
the editorial dashboard: the seeded two-section journal's manager panel
listed Section / Assigned To Editor / Issues / Categories / Days since
last activity, labels verbatim; a one-section, no-categories
scratch journal reduced to Assigned To Editor + Days since last activity
(on this version OJS adds Issues, v9);
a Section Editor's panel had no "Assigned To Editor" (OJS). The suggest
list showed no options until a name was typed, then exactly the journal's
Journal Managers and Section Editors — a Site Administrator appears in it
only through the Journal Manager group it also holds; an assistant and a
reviewer name returned nothing. OPS renders the field's label as
"Assigned to Moderator" (both a two-section scratch server and the seeded
server); a two-series press's panel offered no series or section field
(OMP1, editorial-dashboard leg).
Live-probed 2026-12-28 (Fields "Assigned To Editor"; Actors row 6), three
apps: the list was empty until something was typed, and answered to part of a
name, to a username and to a role's name; letters left typed chose the first
suggestion at "Apply Filters". The field stood in the panel of the Journal
Manager, Editor and Production editor (OJS, OMP) and the Site Administrator,
and in no other role's.
Live-probed 2026-09-29 (Fields row "Section"; OJS and OPS, two runs on
scratch journals, the Journal Manager and an assigned Section Editor or
Moderator): one active section "Open" plus one inactive "Shut", and one
section plus one restricted to editors ("Items can only be submitted by
Editors and Section Editors."; OPS "Items can only be submitted by
Managers and Moderators."), each offered "Section" listing both titles as
plain checkboxes to both accounts; applying "Shut" narrowed "Active
submissions (2)" to its one submission with the chip "Section: Shut";
the default section alone offered no "Section" field. A two-series
press offered none to the Press Manager or the Series Editor (OMP1).
Live-probed 2026-09-29 (Rule 8; all three apps, two runs, the Journal
Manager and an assigned Section Editor, Series Editor or Moderator, each
read on the page and again after a reload): with "Section: Alpha" (OMP:
"Categories: Cat One") applied, reopening "Filters" showed it ticked (OMP:
a "Remove Cat One" chip in the field); the panel's "Clear Filters"
unticked it, sent no request and left the list behind with its chip and
narrowed count; "Close" then kept the chip, the count and the address
parameter (`sectionIds` / `categoryIds`), and the panel reopened ticked;
the panel's "Clear Filters" then "Apply Filters" restored the full view
with no chip and a clean address; the chips row's "Clear Filters" did the
same at once. A tick left unapplied, then "Close": no request, the list
unchanged ("Active submissions (2)", no chip), no browser dialog, and the
panel reopened empty; a reload read the same.
With a search beside a filter: v6.
Two values in one field (Rule 8a; formerly A11): `DashboardActiveFilters.vue`
renders one chip per entry of `activeFiltersList` (field label plus value
label), its X emitting `removeFilter(name, value)`. Live-probed 2026-11-18
(two runs, scratch contexts, the Journal Manager): "Archive" and "Main"
ticked in "Section" (OJS, OPS) read "Active submissions (3)" with the
chips "Section: Archive" and "Section: Main" (their X named "Clear filter:
Section: Archive" and "Clear filter: Section: Main") and both `sectionIds`
in the address; the X of "Section: Archive" left "Active submissions (2)",
the two "Main" submissions, the chip "Section: Main" alone and one
`sectionIds`. "Cat One" and "Cat Two" chosen in "Categories" (all three
apps) gave the two chips "Categories: Cat One" and "Categories: Cat Two".

<a id="fn-j"></a>
**j — the activity cell.**
`useDashboardConfigEditorialActivity.js::getEditorialActivityForEditorialDashboard()`,
branches in Rule 9's order: author-conflict alert
`dashboard.noAccessBeingAuthor` (assigned as author AND not assigned via
manager/sub-editor/assistant), reviewer-conflict
`dashboard.noAccessBeingReviewer`; declined status →
`dashboard.declinedDuringStage`; `submissionProgress` → "Complete
submission" (`submission.list.completeSubmission`) → redirect to the
wizard (`submission?id={id}`); Submission stage without `editorAssigned` →
"Assign Editor" (`submission.list.assignEditor`) →
participant-assign side modal; review stages → round-status branches
(strings quoted verbatim in Rule 9e; `REVIEW_ROUND_STATUS_*`), with
`dashboard.assignReviewers` = "Assign Reviewers" on
`PENDING_REVIEWERS`; the deciding-editor collapse to recommendation
messaging applies only when `isCurrentUserDecidingEditor` — true only
when the user is a deciding editor AND recommending editors are assigned
(`submission/maps/Schema.php::getPropertyStages()`) — the collapse maps
the reviewer-side round statuses (pending reviewers, pending / ready /
completed / overdue reviews, returned to review) to
`PENDING_RECOMMENDATIONS`, an alert with no indicators, ahead of the 9e
branches (revision statuses unmapped); recommend-only
branches per `currentUserCanRecommendOnly` / `currentUserRecommendation`
(a recommend-only editor without their own recommendation gets the
recommendation round statuses mapped back to reviews-completed or
pending-reviews, so the 9e branches render; code read 2026-09-30);
`WORKFLOW_STAGE_ID_EDITING` → `dashboard.copyEditedFilesUploaded`;
Production + scheduled + issue label → `dashboard.toBePublishedInIssue`
(the issue condition makes 9h OJS-only in practice); else empty. The
conflict branches suppress "View" and the cell's action buttons alike
(`DashboardCellSubmissionActions.vue::showButton` — editorial page only).
Live-probed 2026-08-26, branch by branch: conflict rows rendered both
fixed sentences verbatim, press included, with no buttons on the row
(OJS + OMP, author and reviewer variants; the Site Administrator's
rows: fn-a3); "Complete submission"
entered the author's wizard (fn-a2); "Assign Editor" opened the "Assign
Participant" window, and after assigning, the cell went quiet, the row
left "Needs editor" and its count dropped (OJS + OMP), while a fresh
preprint's cell stayed empty with no button (OPS control); declined rows
read "Declined during the Review stage." / "Declined during the
Production stage." (OPS) and kept "View"; the 9e revision and
confirmation strings rendered verbatim — a resubmit row stacks "Revisions
submitted" and "New review round to be created" as two lines in one
cell — and, with a required-reviews minimum set, the minimum-required
sentence showed in place of the all-confirmed one (OJS + OMP; the
confirmed-vs-minimum arc OJS; how the minimum counts: the 2026-12-18
probe below); the recommending-editor arc rendered its
five strings byte-identically on journal and press — the closing "All
editorial recommendations have been received…" sentence also shows to an
unassigned journal-wide Journal Manager, not only a deciding editor;
copyediting rows counted uploads (OJS + OMP); a scheduled OJS row read
"To be published in issue {issue}" with a "Scheduled" stage label and no
longer listed under "Active submissions"; production and published rows
on OMP and OPS kept an empty cell. On this version: v10.
Live-probed 2026-11-18 (two runs each, scratch journals, presses and
servers). Rule 9b: a decline seeded on the review stage read "Declined
during the Review stage." (OJS) and "Declined during the External Review
stage." (OMP), one seeded on OMP's internal review "Declined during the
Internal Review stage."; Submission-stage declines read "Declined during
the Submission stage." (OJS, OMP) and the preprint server's "Declined
during the Production stage."; every declined row kept "View". Rule 9f
(OJS, OMP; three submissions in review, each with an assigned deciding
Section Editor and a recommending Section Editor seeded through
`participants[].recommendOnly`, none recorded: "Recommend bare study" with
no reviewers, "Recommend pending study" with one open request, "Recommend
done study" with one completed review): the deciding Section Editor's
cell read "Recommending Editors are tasked to advise the next steps for
this submission", no indicator, on all three; the recommending one's read
"Assign Reviewers", one "Awaiting Response from the reviewer" ring and
one "Review completed on {date}" icon (formerly A14); an unassigned
Journal Manager's read "Assign Reviewers" on the first and the sentence,
no indicator, on the other two.
Live-probed 2026-12-18 (OJS and OMP `main`, lib/pkp `1053851c56`,
ui-library `e54cd430`, two runs, scratch journals and presses; Rule 9e).
The minimum: `checkMinimumConsideredReviews()` counts the round's
confirmed assignments against the context's minimum. With "Minimum
Confirmed Reviews Required" at 1, a round with one confirmed review read
"Minimum required number of reviews have been confirmed. A decision is
needed.", and so did one with a confirmed review and an unanswered
request, beside both indicators; at 2, a round whose one reviewer was
confirmed read no sentence, the indicator alone. The revision sentences
driven on screen: "Request Revisions" in the workflow panel with "Revisions
will not be subject to a new round of peer reviews." (preselected) gave
"Revisions requested from author", with "Revisions will be subject to a
new round of peer reviews." the "Resubmit for Review" wizard and
"Revisions requested from the author to be taken to a new review round";
after the author's "Upload revisions" the rows read "Revisions submitted"
and "Revisions submitted" over "New review round to be created", the
same after a reload.
Live-probed 2026-12-28 (Rules 9a, 9d; the bulk checkbox three apps, the rest
OJS and OMP): a refused request gave the ordinary row; an account that was
author and reviewer read the author's sentence; in selection mode a manager's
own draft had a checkbox and "Confirm" deleted it. With only a recommending
Section Editor assigned, "Assign Editor" stayed on the manager's row and on
that editor's own, where it opened the full form, and the submission was not
under "Needs editor"; with only an assistant assigned it stayed and the view
listed it.
Live-probed 2026-12-28 (Rules 9e, 9f; OJS, OMP; an assigned Editor and an
assigned Section Editor as deciding editors, two recommending Section
Editors). A round returned to from Copyediting, read right after the return
with nothing else done in it, showed the confirmed reviewer's indicator and no
sentence, for every reader. Both deciding editors read "Recommending Editors
are tasked…" with the minimum of 1 reached, "An editorial recommendation has
been received" after one of two recommendations and "All editorial
recommendations have been received, and a decision is required." after both,
or after the only one. The unassigned Journal Manager read the same, but
"Assign Reviewers" on a first round without reviewers; the Site Administrator
read as the Journal Manager before any recommendation and was not read after
one. A recommending editor with nothing recorded read "All reviews are
confirmed and a decision is needed." or the minimum sentence with the
indicators. The Funding Coordinator read as the fourth bullet says. After
"Request Revisions" with all recommendations recorded, the deciding editors,
the Journal Manager and the Funding Coordinator read "Revisions requested from
author" with the indicator, and both recommending editors still
"Recommendation has been made by you."; after "Create New Review Round" the
deciding editors and the Journal Manager read "Recommending Editors are
tasked…", the recommending editors and the Funding Coordinator "Assign
Reviewers".

<a id="fn-k"></a>
**k — review activity indicators.**
`DashboardCellSubmissionActivityReviews.vue` (one item per assignment
that ui-library `src/composables/useSubmission.js`
`getCurrentReviewAssignments()` keeps: every assignment whose round
number equals the current round's, `reviewAssignment.round ===
currentReviewRound.round`, declined and cancelled included, not the
round's own `roundId`; a press numbers its Internal and External rounds
each from 1, so the other review stage's round of that number comes too,
fn-omp2)
→ `ReviewActivityIndicator` + `ReviewActivityIndicatorPopover.vue`;
config per reviewer status in
`useDashboardConfigReviewActivity.js::ConfigPerStatus` — indicator
variant (`displayVariant`: `progress`, a ring with the day count; `fill`,
a filled disc with the day count, for `REVIEW_ASSIGNMENT_STATUS_REVIEW_OVERDUE`
alone; or an icon; `colorVariant` `attention` for the two overdue
statuses, negative for declined/cancelled, success for
received/viewed/complete/thanked), popover title/description keys
(`dashboard.reviewAssignment.status*`), and the three button slots
mapped to Reviewer-manager actions (resend request, edit due date, review
details, cancel, unassign, and reinstate on a cancelled request; "View
recommendation" / "View unread recommendation" open review details). Titles quoted verbatim in the
Rule 10 table; "Unassign" is the popover's label
(`dashboard.reviewAssignment.action.unassignReviewer`) for the same act
the Reviewers panel calls "Unassign Reviewer". The recommendation line in
the completed popover renders only when the journal supplies
recommendation options (OJS; OMP/OPS get the without-recommendation
description). Store handlers (`reviewerAddReviewer`,
`reviewerResendRequest`, `reviewerEditReview`, `reviewerReviewDetails`,
`reviewerCancelReviewer`, `reviewerUnassignReviewer`, `fileUpload`,
`participantAssign`) each refetch the list on close. Indicator looks and
popover texts live-probed 2026-08-26 (OJS + OMP, nine reviewer states per
app): headlines, descriptions, ring/icon variants and colors rendered per
the Rule 10 table, identical across the two apps except the completed
popover's recommendation line — the journal names the recommendation, the
press shows the completed sentence without one; the unread button flipped
to "View recommendation" once the recommendation had been viewed. Popover
buttons live-probed 2026-08-26 (OJS + OMP, every button pressed on each
app): each opened the same side window the workflow's Reviewers panel
opens — "Edit Review", "Review Details: {title}", "Unassign Reviewer",
"Cancel Reviewer", "Resend Review Request" — and the list refetched after
the window closed, including a close without saving. The review window is
the older form `PKPReviewerGridHandler::readReview()`, which stores
`REVIEW_ASSIGNMENT_VIEWED` while it builds the window, so the refetch at the
close already reads it; its "Confirm" calls `reviewRead()`: v11.
The days on the ring and in the sentences: until pkp/ui-library#1012
`getDays()` took `calculateDaysBetweenDates(new Date(), {the due date})`,
whole 24-hour periods from this moment to the start of the due date, one
short as soon as the day had begun; the PR passes `{ignoreTime: true}`,
which takes both sides as days of `pkp.context.timeZone` before
subtracting; it is in this version (ui-library `7e9eb1d8`). Driven 2026-10-08 on OJS and OMP at the PRs' heads
(ui-library `e5880958`, pkp-lib `09f80a196f`), before the merge, on
PKP's default test dataset freshly loaded (the kept check
`shared/playwright/checks/sync/pkp-lib-13473/popovers.js`): a response
due 10 days, 1 day and 0 days ahead read 10, 1 and 0 on the ring and in
"Awaiting response in {days} days", the same from browsers set to
UTC+14 and UTC-11; a review due 7 and 1 days ahead read 7 and 1; the
overdue counts (1, 3 and 7 days back) read as at the bases. Control at
the bases (ui-library `7f5e51ca`, pkp-lib `151e6e9d69`): 9, 0 and 0, and
6 and 0. With the fleet's `time_zone` set to "Pacific/Kiritimati" (the
site a day ahead of the machine), OJS: a response due on the site's
tomorrow read 1 at the heads and 0 at the bases, one due on the site's
today 0 at both, one due on the site's yesterday "overdue by 1 days" at
both. The dashboard's "Days" column calls the function without the
option and is unchanged.
Live-probed 2026-11-18 (OJS and OMP `main`, two runs, a scratch journal
and press, the Journal Manager): the popover's "Edit Due Date" opened
"Edit Review", which took past dates. A response due date set to
tomorrow read 1 on the ring. A response date set to yesterday
gave "Review Request overdue by 1 days" ("This reviewer has not
responded to the review request. A response was due on {date}", "Edit
Due Date" · "View details" · "Unassign"); a review date set to yesterday
on an accepted request gave "Review overdue by 1 days" ("This reviewer
has not completed their review. The review was due on {date}.", "Edit Due
Date" · "View details" · "Cancel Reviewer"); both read -1 in the
attention color, and both submissions listed under "Reviews overdue",
its badge at 2. Test run 2026-11-18 (OMP, scenario 9): the overdue
request's ring carried the attention color on its stroke, while the
overdue review's indicator, its day count inside, carried no ring
stroke in that color (no `stroke-attention`); the run went green once it
accepted `fill-attention` as well, the `fill` variant above. The mapping
file is identical in OJS's and OMP's lib/ui-library. The assigned Section Editor's row carried an indicator
for every reviewer, declined and cancelled ones included; the assigned
Funding Coordinator's then did not: `Schema::canSeeAllReviewAssignments()`
sends an assigned user the declined and cancelled assignments only when
their role on the submission at that stage is manager, sub-editor, site
admin or, since pkp/pkp-lib#14025's fix (pkp/pkp-lib#14027), assistant
(`pkp/pkp-lib#10076` had left assistants out; 3.4's reviewers grid
listed every reviewer to them). Driven at the PR head `92f9a63283`,
before its merge (2026-12-14, PKP's dataset, OJS and OMP; kept walks
`walk.js` and `vendor.js` in `shared/playwright/checks/sync/pkp-lib-10076/`,
deleted with the issue report at the 3.5 merge; in git):
a Funding Coordinator, and a Section Editor assigned to the submission
only in an all-stage assistant role, both read "Review request cancelled
by editor" and "Review Request declined on {date}" on the row, as
`dbarnes` did.
Live-probed 2026-12-18 (OJS and OMP `main`, lib/pkp `1053851c56`,
ui-library `e54cd430`, two runs, scratch journals and presses; the
assigned editor at manager level, an unassigned Journal Manager, the
assigned Section Editor and Funding Coordinator). The attention color:
the "Reviews overdue" badge's background, the overdue request's ring
stroke and the overdue review's disc fill all `rgb(208, 10, 10)`, the
other badges white. A declined reviewer's "Resend Review Request" sent
from the popover (notice "Request to reconsider the review assignment
was sent.") turned the icon into "Awaiting Response from the reviewer"
("Review request has been reshared with reviewer."), the same after a
reload. A reviewer thanked through "Request Revisions"' "Notify
Reviewers" step (list answer `statusId` 9,
`REVIEW_ASSIGNMENT_STATUS_THANKED`, which `ConfigPerStatus` maps to the
confirmed look) read "Review was confirmed by editor" ("The review was
accepted by the editor on {date}.") with "View recommendation". The
assigned Section Editor's and Funding Coordinator's popover buttons each
opened the manager's window, no refusal. The Reviewers panel's row menu
for a declined reviewer: "Review Details", "Edit", "Cancel Reviewer",
"Email Reviewer", "History", "Login As", "Editorial Notes", "Resend
Review Request"; every close, saved or not, refetched `_submissions` and
`_submissions/viewsCount`. A journal's Round 2 row listed only round 2's
reviewer (the control of fn-omp2).
The ring by time of day and browser zone (Rule 10; formerly A21).
Live-probed 2026-12-18 (OJS and OMP `main`, two runs, the site on UTC, between
13:45 and 14:30 UTC): browsers set to UTC, UTC+14 (`Pacific/Kiritimati`, its
clock already on 19 December) and UTC-11 (`Pacific/Pago_Pago`) read 1 for a
response due tomorrow and -1 for the overdue request and review. Live-probed
2026-12-28 (OJS, OMP), on servers whose site clock stood between 23:00 and
23:59 and between 00:00 and 00:59: requests and reviews due tomorrow read 1,
today 0, yesterday -1, from browsers in the site's zone, UTC, UTC+14 and
UTC-11.
Live-probed 2026-12-28 (Rule 10; OJS, OMP unless named). Due today: v14.
Administration › "System Information" listed the row "time_zone" with its
value and nothing to edit (three apps); Site Settings and the manager's
Website, Workflow and Journal pages did not show it. The review type stood in
the popover as a button of two icons; pressed, it opened a small box with the
type's name. The Funding Coordinator selected a listed reviewer from "Assign
Reviewers" and the ring appeared; a name typed in "Locate a Reviewer" with
Enter was answered 401 and opened "Error", and after "OK" the full list still
stood.

<a id="fn-l"></a>
**l — open in place.** `dashboardPageStore.js::openWorkflowModal()`: side
modal hosting the workflow page; sets `workflowSubmissionId` (+ menu-key
param) in the URL; `onClose` clears them and refetches; a URL carrying
`workflowSubmissionId` auto-opens on load. Live-probed 2026-08-26 on all
three apps from the editorial dashboard (and the same day from the
author's list — same store path): "View" opened the panel in place, the
address gained `workflowSubmissionId` + `workflowMenuKey`, reloading that
address reopened the panel, and closing restored the bare list address.
Live-probed 2026-12-15 (Rule 9c; OJS, OMP, OPS `main`, two runs each, a
scratch journal, the Journal Manager): `?workflowSubmissionId={draft id}`
typed on the dashboard opened an incomplete submission's panel, its
heading chip reading "Incomplete" ("Production" on OPS), though the row
offers no "View". What the panel offered there (the stage's decision
buttons, "Record Decision" in the "Decline Submission" window refused
with an "Error" window, "Workflow access for incomplete submission is
restricted.", the draft left incomplete, and no "Delete") is the
workflow screen's.

<a id="fn-m"></a>
**m — bulk delete.** `useDashboardBulkDelete.js`:
`bulkDeleteIsAvailableForUser` = editorial page AND (site admin or
manager); `canBeDeleted` per row = `submissionProgress` AND (admin /
manager, or assigned author — the author leg serves My Submissions).
Entry `DashboardControlBulkActions.vue` ("More Actions" ellipsis; item
disabled while no listed row is deletable), selection-mode buttons
`DashboardControlBulkDeleteButton.vue`, confirm dialog strings
`dashboard.submissions.incomplete.bulkDelete.*` (quoted verbatim in
Rule 12), request = bulk delete on the backend-submissions API
(`_submissions?ids[]`), then refetch; any query change resets the
selection (store watcher). Server side
(`PKPBackendSubmissionsController::bulkDeleteIncompleteSubmissions`):
role gate admin/manager/author, refuses non-incomplete ids, and re-checks
each submission via `Repository::canCurrentUserDelete()` — whose
manager/admin branch is role-only (no stage-assignment condition), so a
preprint-server manager is expected to succeed where the OPS author
cannot (the author-side 🐞 recorded in
*[My Submissions](U22-my-submissions.md)*). Live-probed 2026-08-26: the
full flow ran on OJS — dialog strings verbatim, checkboxes on incomplete
rows only, the delete button disabled until a tick, dialog-Cancel exiting
selection mode entirely, and changing view/search/filters dropping the
selection; the Confirm leg deleted on OMP and on OPS (the preprint-server
manager's delete succeeded, as the role-only branch predicts); a Section
Editor's and an assistant's dashboards rendered no "More Actions" button
at all (OJS + OMP, with the button row's neighboring controls as positive
controls). Live-probed 2026-11-18 (all three apps, two runs): in
selection mode, opening "Published" and returning to "Active submissions
(3)", or committing a search that listed the two drafts, left no checkbox
on any row and no "Delete Incomplete Submissions" button, with both
drafts still listed. Live-probed 2026-12-15 (Rule 12, Actors row 7, Side
effects; OJS, OMP, OPS `main`, two runs each, a scratch journal): moving
"Days since last activity" one step and pressing "Apply Filters" in
selection mode likewise left no checkbox and neither button, with
nothing deleted; "Confirm" on one draft, then on two, sent `POST
_submissions?ids[]=…` (DELETE override), each answering 200, the rows and
their database records gone, the heading "Active submissions (4)"
reading "(3)", then "(1)", with no notice
and no undo, and the same after a reload; the item was grayed on the
page of a 31-row list that held no draft, on "Published (0)" and after
the last draft on the page was deleted; no email reached the three
authors or the manager; the drafts were gone from
their authors' My Submissions, and the
deleted submission's panel address opened an "Error" dialog, "Invalid
submission.", over the list; the Section Editor and the assistant
(OPS's Editorial Board Member) again had no "More Actions" button, now
on all three apps. The workflow panel's "Delete", offered on a declined
submission and not on a draft, sends the same API's single-row delete
(`_submissions/{id}`, DELETE override), which answered 200 (fn-d). The
public REST API's `DELETE submissions/{id}` is sent by none of these
screens. Live-probed 2026-12-28, three apps: sent directly as the Journal
Manager, it answered 200 with the submission's data and deleted a draft and a
submitted submission alike; each submission deleted from the list queued one
`RemoveSubmissionFromSearchIndexJob`; Editor and Production editor (OJS, OMP)
had "More Actions" and selection mode, and a Production editor's deletion went
through. The ticks and the last page: v12.

<a id="fn-n"></a>
**n — the outstanding-tasks email.** Scheduled task
`PKP\task\EditorialReminders` — registered `monthlyOn(1)` in the OJS and
OMP schedulers (`APP\scheduler\Scheduler`); the OPS scheduler does not
register it (absence = install fact). The task queues one
`PKP\jobs\email\EditorialReminder` job per active manager/sub-editor per
enabled context. The job re-checks role and opt-out
(`NOTIFICATION_TYPE_EDITORIAL_REMINDER` blocked list), collects the
editor's assigned queued submissions, and builds the outstanding lines, with
no one limit (fn-a27): Submission stage, drafts included (fn-a28); the
review-stage round statuses pending reviewers / pending reviews / reviews
ready / reviews completed / reviews overdue / revisions submitted; copyediting
or production idle > 30 days. Mailable `PKP\mail\mailables\EditorialReminder`
(template key `EDITORIAL_REMINDER`): subject "Outstanding editorial tasks
for {$contextName}", body listing the tasks with links to
`dashboard/editorial`, from the context's principal contact, with an
unsubscribe link (`allowUnsubscribe`). Sent only when at least one line
exists; the scheduler alone starts the task.
Live-probed 2026-12-28 (Side effects, Settings; OJS and OMP, the task run from
the scheduler on a private copy of each). The scheduler lists it for the 1st
at 00:00; OPS's does not list it. One email each went to a Journal Manager and
three Section Editors, shown as sent by the journal with the principal
contact's address; none to a Section Editor with nothing assigned, two who had
opted out, a disabled one, one whose role ended after the job was queued, an
assigned Copyeditor or the Site Administrator. Its sentences: "A new
submission is waiting to be sent for review or declined.", "Waiting for
reviewers to be assigned.", "Awaiting responses from reviewers.", "New reviews
have been submitted.", "All reviews are confirmed and a decision is needed.",
"A review is overdue." (a late answer or a late review), "Revisions have been
submitted and a decision is needed.", "Inactive for more than 30 days in the
Copyediting stage." and "… in the Production stage.". A submission last active
29 or 30 days before was not listed, one 31 days before was. It closed with
"View all of your assignments in your submission dashboard." and "If you have
any questions about your assignments, please contact {contact} at
{address}.". Following a link opened the submission's panel over the list
(OJS, one run). Each recipient got a stored notification of level 2, where
"Tasks" lists level 3: "Tasks" had no number and read "No Items". The
"Unsubscribe" page listed the journal's emails, all ticked (10 on OJS, 8 on
OMP); its button gave "You have been unsubscribed", ticked "Do not send me an
email…" in the profile, and the next run sent that person nothing.

<a id="fn-o"></a>
**o — the read-and-launch claim.** The send-nothing leg live-probed
2026-08-26 (OJS): the Mailpit total stood at 500 before, during and after
a full session of listing, searching and filtering — nothing sent. The
listing ops are read-only queries on the backend submissions API (fn-a,
fn-m) with no logging step. Live-probed 2026-11-18 (all three apps, two
runs, a scratch context): the context's `event_log` rows for the listed
submissions stood at 14 before and after a pass of searches, a cleared
search, a filter and a view switch, and
Mailpit held nothing new for the Journal Manager or the author.

<a id="fn-p"></a>
**p — "Author revisions submitted" and the two kinds of request.** The
view's filter (`revisionsSubmitted`, note b; the collector filter of the
same name) takes rounds whose stored status is
`REVIEW_ROUND_STATUS_REVISIONS_SUBMITTED` (11), the round box's
"Revisions have been submitted and a decision is needed.". A round answered
toward a new round is stored as
`REVIEW_ROUND_STATUS_RESUBMIT_FOR_REVIEW_SUBMITTED` (15), its "Revisions
submitted. A new review round needs to be created.", which this filter
leaves out. The stored status is refreshed when a file is added, not when a
new version replaces a listed one
([→ My Submissions](U22-my-submissions.md#fn-g)). Driven 2026-12-09 on code
with the same filter (OJS and OMP, pkp-lib `fdc4d352a9`, scratch journals
and presses with a throwaway Editor assigned to the stage; kept script
`shared/playwright/checks/sync/pkp-lib-14005/ac.js` at the repo root): the
view listed the submission after the author's upload answering "Request
Revisions" and read "No Items" after the upload answering "Resubmit for
Review" and after a new version of a file under "Revisions Uploaded"
([→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions)). The
author's "Revisions submitted", the same filter, did the same on this
version on 2026-12-28 ([→ My Submissions](U22-my-submissions.md#fn-v6)). The
cancelled upload: [→ My Submissions](U22-my-submissions.md#fn-a10). The
editors' view: v2.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-28 (Rule 1, Settings bullet 3), three apps, every
role: the sidebar held no box. "Start A New Submission" was the last line of
"Editor Dashboard" while submissions were open; for Section Editor + Author
(+ Reviewer) and Journal Manager + Author it stood in that group alone, and an
Author alone had it in "My Submissions as Author". With "Disable Submissions"
ticked it was gone from both groups. The "Reviews overdue" badge was white on
`rgb(208, 10, 10)` at 0 and at 4, every other badge `rgb(0, 103, 152)` on
white. Code: `$viewsData['newSubmission']` in
`PKPTemplateManager::setupBackendPage()`, only while `disableSubmissions` is
off.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-28 (Rule 2, "Author revisions submitted"), OJS and
OMP, as the Journal Manager. The view listed the same-round upload and not the
upload toward a new round, nor a new version of the listed file after a second
request; its badge matched its rows. With a reviewer still at work those two
stood under "Active submissions", "All in review stage", "Needs reviews" and
"Awaiting reviews". A cancelled upload was listed, its row still reading
"Revisions requested from author".

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-28 (Rule 7, Actors row 5, A1), three apps,
submissions declined before and after review (OPS: from Production). A Section
Editor and assistants typed a word of the declined title in the box of each of
their views: 0 everywhere, while a control word found its submission; the
Journal Manager found it under "Declined" and not under "Active submissions".
Typed as an address, the panel opened for the Section Editor, a Copyeditor and
a Funding Coordinator. An Editorial Board Member, assigned the same way, was
listed their active submission; "View" and the typed address ended on an empty
panel under "Error".

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-28 (Rule 6), three apps, as the Journal Manager,
with "Quokka" and "Lichen" titles. Each letter narrowed the list, Enter sent
nothing more, the heading's count followed and the sidebar's badge did not.
"habitat Lichen" listed both titles, "the Lichen" the one; "the", "the and",
"?!" and a single letter listed nothing; spaces alone left the full list. No
chip and no "Clear Filters" stood for a phrase alone; the X and emptying the
box each brought the full view back, and "Clear Filters" beside a filter's
chip left the phrase.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-28 (Rule 6), three apps, as the Journal Manager. A
part of a title, of a given or family name and of an ORCID iD was found, in any
letter case; an ID only in full. A word of the abstract, a keyword and a
subject were found only whole, and only after the waiting jobs had run; "ox",
the one two-letter word tried, stayed unfound in the abstract after them. The
number of an abstract was not found before or after the jobs; "1825" and
"825", parts of an iD, listed that author's submission. Code: fn-g; the index
is written by the job behind the metadata-changed event.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-28 (Rules 6, 8a, 8b), three apps, as the Journal
Manager and a Section Editor: a section (OMP: a category), "Days since last
activity", a phrase, and all three together, then another view and back. The
filters and their chips stayed on both views and the phrase went. A chip's X
and the chips' "Clear Filters" dropped them for good, through another switch
too. Code: the store's view watcher runs `clearFiltersForm()`, which empties
the form and not the address, and the watcher on the address fills the form
again.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-28 (Fields, "Days since last activity"), three apps:
the box read 0 before anything was set and is no input. From 20, Page Up gave
21 and 22 and Page Down 21; an arrow, with Shift too, moved one; Home 0, End
180. Applied at 5, a submission idle for 4 days and 23 hours was left out and
one idle for 5 days kept; at 180, one idle for 179 days was left out; 0
dropped the filter. Code: `FieldSlider.vue` shows `displayedValue` in a plain
box; PrimeVue's `Slider` handles the keys.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-28 (Fields, "Categories"), three apps, as the Journal
Manager: with 7 categories, a sub-category counted, tick boxes; with 8, a box
with nothing under it until part of a name was typed. Two choices gave two
chips and the submissions of both, kept through a reload. "beet" left typed
chose "Beetles" at "Apply Filters"; letters matching nothing were dropped.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-28 (Fields, "Issues"), OJS. On a journal without
issues the field was there and offered nothing. The Journal Manager and an
Editor were offered published and unpublished issues, a Section Editor and a
Layout Editor published ones alone, as the author on My Submissions. "Vol. 1",
"No. 1", a four-digit year and part of a title each found the issue; "Vol",
"1" and "vol. 1" found none. Code: `IssueController::getMany()` leaves
unpublished issues to managers and Site Administrators.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-28 (Rules 5, 9g to 9i), three apps, as the Journal
Manager. None of these stood under "Assigned to me" or "Active submissions";
each stood under "Scheduled for publication" or "Published". Stage cell, then
Editorial Activity:

| From | OJS | OMP | OPS |
|---|---|---|---|
| Copyediting, scheduled | "Scheduled", "Copyedited Files Uploaded: 1" | the same | — |
| Copyediting, published | "Published", "Copyedited Files Uploaded: 0" | the same | — |
| Production, scheduled | "Scheduled", "To be published in issue Vol. 2 No. 1 (2027)" | "Scheduled", empty | "Scheduled", empty |
| Production, published | "Published", empty | the same | the same |

Code: the activity composable tests `WORKFLOW_STAGE_ID_EDITING` before the
scheduled status.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-28 (Rule 10), OJS and OMP. "View unread
recommendation" and "View details" opened "Review Details: {title}", the
heading and form the Reviewers panel's menu entries open; only that panel's
own "Read Review" button reads "Review: {title}". Closed without "Confirm",
the popover offered "View recommendation", also once another reader had opened
the window. "Confirm" on a completed review gave "Review was confirmed by
editor". On an unanswered request, nothing entered or uploaded, "Confirm" on a
journal asked and announced nothing and gave the same, "All reviews are
confirmed and a decision is needed." on the row, after a reload too; on a
press the window stayed open under "No Files Uploaded" and nothing changed.
Code: OJS's `readReview.tpl` attaches the plain form handler, OMP's the one
that checks for a file.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-28 (Rule 12), three apps, on the Journal Manager's
own list. After "Cancel" above the list the draft was still ticked on entering
selection mode again; after the dialog's "Cancel", another view and back, a
search, a filter, a sort and a reload it was not. Page 2 and back, Escape, a
press beside the dialog, a panel opened and closed and the open view's entry
kept the tick. Of two ticked drafts, one deleted or submitted in another
browser: "Error", "The requested resource was not found.", "OK", and the other
one survived. With 32 submissions, both drafts of page 2 deleted: "No Items",
"Active submissions (30)", "Showing 31 to 30 of 30", no page buttons; another
view and back, or a reload, showed the 30. Submitted rows hold a disabled
checkbox that is not shown and has no name.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-28 (Rule 2, "Reviews overdue"; Rule 10), OJS and
OMP, dates set by "Edit Due Date": a review and a response due today or
yesterday were listed, one due tomorrow was not. Due today, the review read
"Review overdue by 0 days" in a filled disc with 0, the response "Awaiting
Response from the reviewer", "Awaiting response in 0 days on {date}", in a
ring at 0. Code: `Collector`'s `reviewsOverdue` takes dates before tomorrow;
`ReviewAssignment::getStatus()` calls a review due today overdue, and a
response due today not until the day has ended.

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** A scratch journal (the suites' choice, so every
badge count is the scenario's own) with a throwaway Journal Manager
(`manager`) and Author (`author`; passwords = username doubled, as for
every throwaway account below), holding one submitted submission, one in
copyediting (`decisions: ['skipExternalReview']`, OJS and OMP), one in
production (`decisions: ['skipExternalReview', 'sendToProduction']` on
OJS and OMP; on OPS the submitted preprint already sits on Production, so
one seed serves both), one scheduled by a future date on OMP and OPS
(`published: true` with a future `datePublished` at the top level; on OMP
beside the two decisions that reach production) and one `published: true`
without `decisions`, which this version publishes from Copyediting on OJS
and OMP (v10), all by the author. Sign
in on the journal's own login page (`{path}/login`): landing on
`dashboard/editorial` "Assigned to me" is the landing rule in
*[My Submissions](U22-my-submissions.md)*, "Landing". The "Reviews
overdue" badge color is the attention variant (fn-d). The copyediting
cell's count is expected at 0, since a seeded submission carries no files
(scenarios.md); the suites match the label and read the number, on the
published row too. The
"No Items" control uses whichever view's badge reads 0. The "Loaded" leg
reads the page's polite live region right after the sign-in landing,
whose address names no view (an address naming one stays silent, fn-a19),
and the page's visible text for its absence (fn-f).

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** A scratch journal with a throwaway Journal
Manager, an Author and a Section Editor holding no section assignment (so
a submit auto-assigns nobody) and, on OJS and OMP, the `externalReviewer`
role too. Four submissions by the author: "Listed study" with
`participants: [{username: <se>, role: 'sectionEditor'}]`, one untouched
("Unassigned study"), one submitted by the Section Editor's own account
("Authored study"), and on OJS and OMP one moved to review with
`reviewRounds: [{reviewers: [{username: <se>, status: 'invited'}]}]`
("Reviewed study"). That the unassigned and the authored submission appear
in no view is checked across every sidebar entry; for the reviewed one the
entries' badges are read. All three are also looked for through the search
box of "Active submissions" by the one word no other title holds, since any
one word that matches lists a submission (Rule 6). The words are the titles',
never an author's name: this account was asked for a review (A23). Author
and reviewer legs live-probed 2026-08-26 (fn-c).

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A scratch journal, with the one section it is
created with and no `categories`; three active submissions and one
`published: true` ("Published study"), so narrowing is observable against
the heading count. "Quokka habitat" is by a second throwaway author with
`familyName: 'Zephyrine'`; "Lichen growth" has an `abstract` holding
"wolverine", and no other text of the journal holds that word. It is seeded
with a keyword too: a submission seeded with an abstract and no `keywords`,
`subjects` or `categories` queues no indexing job, and the words of its
abstract are never found (test runs, 2026-12-28). No typed word
may stand in another title, abstract or author name of the journal, a seed
tag added to the titles included. An abstract is searched only once the
queued jobs have run (v5), so the test drains the queue after the seeds
(`runJobs()`, the suites' serial project). The keys are pressed one by one:
a filled box is not searched (fn-g). The words, the single letter and the
part of a name: v4, v5.
The Days filter at 30 against rows created today keeps no row: the
combined bullet asserts the chip, "Clear Filters", the phrase in the box and
an empty list, and "Published" under the chip is empty until "Clear
Filters". What a view switch and "Clear Filters" keep and drop: v6.
The mailbox bullet reads the mail catcher (Mailpit, one shared instance
at `MAILPIT_URL`, default `http://127.0.0.1:8025`), scoped to the
scenario's own accounts and paired with a positive control the test sends
itself.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** A scratch journal; one submission declined
from the Submission stage (`decisions: ['decline']`) and four active ones:
"Lake survey" seeded first, its ID read from the seed's answer, then "Report
number {ID} on lakes" and "Code {ID}7 river notes", and "Other study" as the
row the number drops. No other title, abstract or author name holds a digit,
an author's ORCID iD included (Rule 6), and none but the declined one's holds
"Declined". That the sidebar holds no box: v1; the declined title found under
"Declined" and not under "Active submissions": v3; the number: fn-g, v5. The
sidebar's absence is read on its menu, beside the box above the list, which
the same read finds.

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** A scratch journal; the idle submission
cannot be seeded, because the scenario endpoints cannot backdate last
activity (checked 2026-08-26), so the suites set the slider to 30 against
fresh rows and assert the chip, the narrowing (to no rows) and the
restore; the slider keeps rows idle *at or above* the value (fn-i). The
days-box leg reopens the panel over the applied 30, presses the box and a
digit, then Page Up, End and Home on the slider, reads the box's text and the
slider's `aria-valuenow` after each, and closes the panel unapplied; the box
is no input (v7). The
"Section" legs (OJS and OPS) need a three-section scratch context,
`sections: [{abbrev: …}, {abbrev: …, isInactive: true}, {abbrev: …,
editorRestricted: true}]`, the first entry renaming the default section,
with one submission seeded under the second (`section: <abbrev>`). The
two keys are the section window's "Mark this section as inactive…" and
"Items can only be submitted by Editors and Section Editors." (OPS
"…Managers and Moderators.") boxes ticked (scenarios.md `sections[]`; a
probe of the same shape in fn-i, 2026-09-29). OMP seeds the same three
as `series[]` with the same two keys (the series window's boxes,
scenarios.md `series[]`) and one monograph in the inactive series, but
its panel has no series field (OMP1), so no leg reads them on screen.
The "Assigned To Editor" leg
needs the throwaway Section Editor assigned to one submission
(`participants: [{username: <se>, role: 'sectionEditor'}]`); the suggest
list is opened without typing first, then the username is typed and read,
then the name is typed and picked. The role leg types the app's own name of
the role ("Section Editor", "Series Editor", "Moderator") and reads that the
account is offered, then types the account's name with it ("Section Editor
Sela" in the OJS suite) and leaves that typed (fn-i, 2026-12-28).
The chip's-X leg adds the Days filter at 30 on top (the list empties)
and drops the Days chip: the editor's chip and its one row are back. The
"Switching views" bullet opens a stage view, which the filter narrows
(fn-a22), with the editor's chip still active (v6). The panel leg goes on
under that chip on
"Active submissions" and reads the panel, the chip and the heading count
after each press (fn-i, 2026-09-29); "not at 30" is the slider's value
read on reopening. The Section Editor's control leg reuses the same
account. The "Categories" legs (all three apps) seed the context's
two categories as
`categories: [{path: 'catone', title: 'Cat One'}, {path: 'cattwo', title: 'Cat Two'}]`
(scenarios.md `categories[]`) and place one fresh submission in each
through the submission's `categories` key, a list of category paths
(scenarios.md, the publication keys); two categories stand as tick boxes
(v8), and the two chips read "Categories:
Cat One" and "Categories: Cat Two" (fn-i, 2026-11-18).

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** The seeded journal: a scratch submission by
`author.alex`, viewed by `manager.maya` (OMP: `editor.diana`); assert the
address gains the open-panel parameter, survives reload, and is restored
exactly on close.

<a id="fn-s7"></a>
**s7 — scenario 7 seeding.** A scratch journal with 31 submitted
submissions (builder loop), "Paged" in every title, so that the search and
the stage view hold all of them. The legs from page 2, and the sort kept on
another view, were live-probed 2026-12-28 (fn-f). The Days-*ordering* leg has its own seeding constraint (checked
2026-08-26): the scenario endpoints cannot backdate last activity, so on a
same-day database every row ties at 0 days and reordering by idle time is
not observable — the test may limit the Days assertion to the address
recording the sort and the list refetching. The third-click leg reads the address (`currentViewId` alone,
no `sortColumn` or `sortDirection`) and, after a reload, compares the
rows with the order read on arrival (fn-a5). The "Days" leg reads the
address after each of its two clicks. The control re-sorts by "ID",
descending, and compares the whole row order before and after the
reload, on submissions seeded so that no two share a submission date and
time (A16).

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** {OJS OMP} A scratch journal; "Fresh study"
submitted with no participants beyond the author (`participants: []`),
"Recommended study" with
`participants: [{username: <recommender>, role: 'sectionEditor', recommendOnly: true}]`,
"Assisted study" with `participants: [{username: <fc>, role: 'funding'}]`,
and a second throwaway Section Editor to assign on screen. None of the
Section Editors holds a section assignment. On OMP the submission stage
precedes internal review as on OJS. "Assign Editor" is pressed on "Needs
editor", whose heading total is read in place, 2 then 1; the empty cell is
read on "All in submission stage", where the row stays listed. The
recommending and the assistant's submission: fn-j, 2026-12-28.

<a id="fn-s9"></a>
**s9 — scenario 9 seeding.** {OJS OMP} Seven submissions moved to review
(`decisions: ['sendExternalReview']`; "Overdue study" and "Second round
study" below): one with `reviewRounds:
[{reviewers: []}]`, one with two reviewers `invited` and a third
`status: 'declined'`, one with `decisions: ['sendExternalReview',
'requestRevisions']`, one with `decisions: ['sendExternalReview',
'resubmit']` and one reviewer `invited` (the "Request Revisions" decision
without and with a new review round), and one with a single reviewer `status: 'accepted'`
(a cancelled status has no key, scenarios.md, so the editor cancels on
screen). "Second round study" has `decisions: ['sendExternalReview',
'newExternalReviewRound']` with one `reviewRounds[]` entry, its reviewer
`completed`: the second round then holds no reviewer (scenarios.md); that
"Reviews submitted" leaves it out: fn-b, 2026-12-28. No context sets a
review type, so every request is of the default one, nor a minimum of
confirmed reviews (the install default, 0, seed-facts.md). OJS runs it on the seeded journal (`manager.maya`,
`author.alex`, `reviewer.julia` and `reviewer.paul` invited,
`reviewer.amara` declined, `reviewer.adam` accepted, `reviewer.paul` on
"Resubmit study" and `reviewer.julia` on "Second round study"); OMP on a scratch press with throwaway
reviewers, since the roster reviewers are not enrolled on a scratch
context. Seed the two open requests as invited, not accepted (observed
2026-08-26): the "Awaiting Response from the reviewer" popover belongs to
an open request — an already-accepted one shows the "Ongoing review -
request accepted" popover instead, which is what the "accepted request"
bullet reads after the reviewer's on-screen accept. The declined
reviewer's icon and popover are the declined row of the Rule 10 table
(fn-k). "View details" opens the "Review Details: {title}" window (fn-k); it
is pressed on the declined reviewer, because on the one who reviews later it
would leave "View recommendation" for "The completed review" (A29).
The cancel leg presses the popover's "Cancel Reviewer", confirms in the
"Cancel Reviewer" window (fn-k) and reads the cancelled row of the Rule 10
table after the list refetches; the "Reinstate Reviewer" window is opened
and closed unsubmitted (what a reinstatement does is *Reviewer assignment
& management*'s). "Its only action" counts the popover's action buttons:
every popover also renders the review type as a button of two icons (fn-k,
2026-12-28), so a count of all its buttons reads two. The cell's
sentence after the cancel is A20's (fn-a20) and is not asserted.
The Funding Coordinator rides on "Pending study" and "Accepted study" as
`participants: [{username: <fc>, role: 'funding'}]`, the default Funding
coordinator group, which has the review stage (OJS: `assistant.rita`;
OMP: a throwaway account with the `funding` role on the scratch press).
It signs in after the on-screen cancel, reads the two icons' popovers on
"Assigned to me" by the submissions' titles (other seeded rows may list
there too), and the Journal Manager signs in again for the due-date
legs; the evidence is note k's (pkp/pkp-lib#14027, driven at its head
before the merge).
The reviewer accepts and later completes through their own wizard
([reviewer flows](U28-reviewers-review.md)), the list reloaded after
each.
"Overdue study" holds one reviewer `invited` and one `accepted` (OJS:
`reviewer.paul` and `reviewer.adam`, each also on another submission of
the scenario; OMP: two more throwaway reviewers). No key seeds a due
date (`responseDue` and `reviewDue` are not built, scenarios.md), so the
editor sets the dates on screen in the "Edit Review" window the
popover's "Edit Due Date" opens (fn-k), typed as YYYY-MM-DD relative to
the site's today; the review due date may not precede the response due
date ([→ deadlines](U27-reviewer-assignment-and-management.md#due-dates)),
so the two review legs move both. The overdue legs, the ring at 1
and "Reviews overdue" were live-probed 2026-11-18 (fn-k), the two legs due
today 2026-12-28 (v14): today, tomorrow and yesterday are the site's, and
the legs must not run across its midnight. The round in
the Stage cell the same day (fn-f).
The revisions-delivered legs: the submitter of "Revise study" and
"Resubmit study" (OJS: `author.alex`; OMP: the scratch press's
throwaway author) signs in, opens each from My Submissions and uploads
one file through the review stage's "Upload revisions" window
([→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions)); the
Journal Manager signs in again and reads the rows on "Active
submissions" and on "Author revisions submitted" by the submissions'
titles, then "Resubmit study" on "Needs reviews" and "Awaiting reviews".
The two sentences after the upload were driven on screen
2026-12-18 (fn-j), the membership of the three views 2026-12-28 (v2).
The other time zones are two more browser contexts, each signed in as
the Journal Manager, with `timezoneId: 'Pacific/Kiritimati'` (UTC+14)
and `timezoneId: 'Pacific/Pago_Pago'` (UTC-11), on a site whose
configuration file sets `time_zone = "UTC"` (the fleets' setting); the
reads from those browsers were live-probed 2026-12-18 in the site's early
afternoon and 2026-12-28 in the first and last hour of its day (fn-k).

<a id="fn-s10"></a>
**s10 — scenario 10 seeding.** A scratch journal; a Manager+Author combo
account (`roles: ['manager', 'author']`, plus `'externalReviewer'` on OJS
and OMP) with one submission it submitted, a draft of its own
(`submitted: false`), an unrelated submission as the
positive "View" control, and on OJS and OMP one moved to review with
the combo account invited as its reviewer (`decisions:
['sendExternalReview'], reviewRounds: [{reviewers: [{username: <combo>,
status: 'invited'}]}]`) and one the same way with `status: 'declined'`,
whose row is the ordinary one; the draft's checkbox and its deletion, and
the refused request: fn-j, 2026-12-28. The reviewer notice is the second fixed sentence
of fn-j; the test matches it by "Review Assignments", not by its role
wording (A3).

<a id="fn-s11"></a>
**s11 — scenario 11 seeding.** A scratch journal with a throwaway Journal
Manager, Author and Section Editor; two submissions with
`participants: [{username: <se>, role: 'sectionEditor'}]`, "Open study",
which stays active as the control of the Section Editor's lists, and "Declined
study", seeded active and declined by the manager on screen, from its
current stage inside the workflow panel opened by "View". The decision's
page, and the heading and badges behind the panel that "View Submission
Summary" brings back: fn-d, 2026-12-28. The decision is
the "Decline Submission" wizard on every app: the Submission stage's on OJS
and OMP, the Production stage's on OPS, where a submitted preprint already
sits on Production ([→ Submission stage](U25-submission-stage.md)). Test
run 2026-09-12 on OPS: the wizard opened from inside the panel under the
heading "Decline Submission", and the row's activity cell then read
"Declined during the Production stage." (Rule 9b). The Section Editor checks:
on OJS and OMP no "Needs editor" entry (rosters live-probed 2026-08-26,
fn-b), the declined submission gone from the two views of submissions in
progress, and the panel at its address (v3), read before the deletion. The
suites assert neither the missing "Declined" entry nor the submission's
absence from every view: both are A1. The delete leg presses the declined stage's
"Delete" inside the panel and confirms the "Delete" dialog (fn-d,
live-probed 2026-09-02 on all three apps): the count reload runs through
a five-second trailing throttle, so the badge read allows up to five
seconds and never reloads the page. The review-stage declines are
seeded by the author (OJS and OMP): "Review declined study" with
`decisions: ['sendExternalReview', 'decline']` (OMP
`['skipInternalReview', 'decline']`) and, on OMP, "Internal declined
study" with `decisions: ['sendInternalReview', 'decline']`, the decline
resolved to the stage it is taken on (live-probed 2026-11-18, fn-j).

<a id="fn-s12"></a>
**s12 — scenario 12 seeding.** A scratch journal; two incomplete
submissions (`submitted: false`) by two throwaway authors plus one
submitted control. The author leg signs in as one of the two and reads My
Submissions ("Incomplete submissions"; "Active submissions" on OPS) and
the mail catcher (fn-s3 names it) scoped to that author's address, paired
with a positive control. The two "Cancel" legs and the view-switch leg
(fn-m, live-probed 2026-08-26: dialog-Cancel exits selection mode
entirely; a view change drops the selection) run before the delete, each
re-entering selection mode through "More Actions"; after each, both
incomplete rows are asserted still listed. The tick that the "Cancel" above
the list keeps is not asserted; the reload drops it (v12). A submitted row
holds a disabled checkbox that is not shown (v12), so its absence is read as
disabled, not as a count of 0. The view-switch and search
legs also read the checkboxes and both buttons gone (fn-m, live-probed
2026-11-18); the two drafts' titles are the ones the search leg types. The grayed entry is read by
reopening "More Actions" on the same page after the deletion. The Section Editor negative leg asserts the "More
Actions" button itself is absent — count 0, not a menu missing one entry
(positive control: the same account sees the button row's other
controls).

<a id="fn-s13"></a>
**s13 — scenario 13 seeding.** {OJS} The seeded journal (`manager.maya`)
and its unpublished issue, "Vol. 2 No. 1 (2015)" (seed-facts.md); a scratch
submission scheduled into it plus one active scratch
submission in no issue. Other tests' submissions share the journal, so the
suites search each view by the seed tag, again after every view switch,
which empties the box (Rule 6). What the "Issues" box answers to: v9. By
hand instead, creating the scratch issue: with the default show
volume/number/year/title checkboxes on, all four identification fields
are required (probed 2026-08-26). Seeding caveat (probed 2026-08-26,
deterministic): in the "Schedule For Publication" window, choosing "Assign
To Future Issue and Schedule Only" as the very first issue-assignment pick
produces the publish-immediately confirmation instead of the schedule one
— a defect of the publication-scheduling screens (production-stage
territory, no spec yet). To seed the scheduled state, pick "Assign To
Future Issue and Publish Immediately" first, then switch to "…Schedule
Only": the confirmation then reads "This will be published when {issue}
is published…" and the row schedules correctly. The suites seed the
scheduled article through the scenario tooling instead: `published: true`
into the unpublished issue with `decisions:
['skipExternalReview', 'sendToProduction']`. Without them this version
schedules it from Copyediting, whose row keeps "Copyedited Files Uploaded"
(v10).

<a id="fn-s14"></a>
**s14 — scenario 14 seeding.** {OMP} A scratch press; two monographs: one
sent to Internal Review (`decisions: ['sendInternalReview']`, the round's
`stage: 'internal'`), one to External Review (the skip-internal decision);
no reviewers on either round, so both activity cells offer "Assign
Reviewers" (the OMP suite's S14 asserts the button on both rows).

<a id="fn-s15"></a>
**s15 — scenario 15 seeding.** {OPS} The seeded server, `manager.maya`;
one fresh scratch preprint and two incomplete ones for the cleanup leg
(succeeds — fn-m; contrast with the author-side refusal recorded in
*[My Submissions](U22-my-submissions.md)*).

<a id="fn-s16"></a>
**s16 — scenario 16 seeding.** The seeded journal: `author.alex` (Author
only on every app) types `{journal path}/dashboard/editorial`; the control
is `manager.maya` at the same address. Live-probed 2026-08-26 on all three
apps (fn-a): the author-only account got "The current role does not have
access to this operation."

<a id="fn-s17"></a>
**s17 — scenario 17 seeding.** {OJS OMP} Three scratch journals, each
with a throwaway Journal Manager, Author and `externalReviewer`: one
created without a `review` key (the install default, "Minimum Confirmed
Reviews Required" 0, seed-facts.md), one with `review:
{numReviewsPerSubmission: 1}` and one with `review:
{numReviewsPerSubmission: 2}` (scenarios.md "Configuring a scratch
context"). Each holds "Done study", moved to review (`decisions:
['sendExternalReview']`; on OMP `skipInternalReview` reaches the
external stage the same way) with `reviewRounds: [{reviewers:
[{username: <reviewer>, status: 'completed'}]}]`: a submitted,
unconfirmed review, whose popover is the completed row of the Rule 10
table. The journal at the default also holds "Thanked study", seeded the
same way; the journal at 2 also holds "Refused study", its one reviewer
`declined` (fn-a20, 2026-12-28: no sentence below a minimum); the journal at
1 also holds "Waiting study", whose
`reviewers[]` holds the first reviewer `completed` and a second
throwaway `externalReviewer` `invited`. The minimum's counts (1 with a
confirmed review beside an unanswered request, 2 with one confirmed
review) were live-probed 2026-12-18 (fn-j). The thanked leg records
"Request Revisions" through its wizard in the workflow panel ("Require
New Review Round" › "Next", "Notify Authors", "Notify Reviewers",
"Record Decision", then "View Submission Summary", fn-d), which thanks the round's reviewer; its popover
("The review was accepted by the editor on {date}.") was live-probed
2026-12-18 (fn-k). Confirming is "Confirm" in
the "Review Details: {title}" window the popover's "View unread
recommendation" opens (v11;
[→ reading and confirming](U27-reviewer-assignment-and-management.md#read-review)).
The "Needs reviews" membership is asserted only on the journals with a
minimum; at the default the view keeps the row too (Rule 2, fn-b).
Message strings: fn-j (with a
minimum set, the minimum-required sentence once that many of the round's
reviews are confirmed, OJS + OMP).

<a id="fn-s18"></a>
**s18 — scenario 18 seeding.** {OJS OMP} A scratch journal (OMP: press)
with a throwaway Journal Manager, Author and `externalReviewer`, and three
throwaway Section Editors (Series Editors on OMP) holding no section
assignment, so a submit auto-assigns nobody. Two submissions by the
author, moved to review (`decisions: ['sendExternalReview']`; on OMP
`skipInternalReview`), each with
`participants: [{username: <decider>, role: 'sectionEditor'}, {username: <recommender>, role: 'sectionEditor', recommendOnly: true}]`
(scenarios.md `participants[]`: the Participants panel then reads "Only
allowed to recommend an editorial decision" under the recommender's
role): "Recommend bare study" with `reviewRounds: [{reviewers: []}]`,
"Recommend pending study" with the reviewer `status: 'invited'` and the
second recommender as a third entry of the same kind. No seed records a
recommendation: each recommender presses "Recommend Accept" on the review
stage and finishes the page it opens, as the kept `k4.js` does. The
deciding editor records "Request Revisions" with "Revisions will not be
subject to a new round of peer reviews.", then "Create New Review Round".
The sentences after one recommendation, after both, after the revisions and
on the new round were live-probed 2026-12-28 on OJS and OMP (fn-j), the
revisions and the new round there on two submissions. Each account signs in on the journal's
own login page; the Journal Manager reads "Active submissions". The
three reads before any recommendation were live-probed 2026-11-18 on OJS and OMP (fn-j), with a
third submission holding a completed review that read the same way.

<a id="fn-a1"></a>
**a1 — A1 evidence.** `TYPE_DECLINED`'s role list is
admin+manager+author; no editorial view type includes declined status for
sub-editor/assistant, and the published view's role list does include
them — the gap is specific to declined. No search reaches across the views
(fn-h). Live-probed 2026-08-26 on all three apps:
no Section Editor / Series Editor / Moderator or assistant sidebar
offered a "Declined" (or "Needs editor") entry. Re-walked
2026-10-28 on PKP's default dataset, `main` and `stable-3_5_0`, OJS, OMP
and OPS, with a Funding coordinator for the assistant (OJS, OMP): no
"Declined" entry for either, and no search box in the sidebar on this
version. On this version on 2026-12-28, the notices of a decline, the search
and the address: v3; the author got the one email and task, the reviewer an
email when the decline came after review, and a Section Editor, assistants and
an unassigned Editor none. Introduced by `pkp/pkp-lib#9469` (`aafa2d56e5`,
`0a492918f1`). Kept check
`shared/playwright/checks/sync/pkp-lib-8887/declined-view.js`, fix
`fix.diff` in the same folder. Tracked in ci-triage "Open regressions".
Issue report: [pkp-e2e#1149](https://github.com/pkp/e2e/issues/1149) ([docs/issues/2026-10-28-pkp-lib-8887.md](../../../../docs/issues/2026-10-28-pkp-lib-8887.md)).

<a id="fn-a2"></a>
**a2 — A2 evidence.** The `submissionProgress` branch of the editorial
activity composable is identical to the author's ("Complete submission" →
wizard redirect), with no role condition beyond seeing the row; managers
see every incomplete submission journal-wide (fn-c). Live-probed
2026-08-26 (OJS + OMP): a Journal Manager pressing "Complete submission"
on another author's draft landed in that draft's submission wizard and
advanced past its first step on both apps. Live-probed 2026-12-28, three apps:
the Journal Manager changed the title and submitted the draft; the author
stayed its only participant and got "Thank you for your submission to
{journal}", the manager the email that the submission needs an editor. A
Section Editor assigned to a draft was offered the same button and landed in
the same wizard.

<a id="fn-a3"></a>
**a3 — A3 evidence.** `dashboard.noAccessBeingAuthor` /
`dashboard.noAccessBeingReviewer` are single shared strings naming
"Journal Manager"; no OMP/OPS locale override exists (checked
`{omp,ops}/locale/en`, 2026-08-26). The misnaming shows to Site
Administrators and to OMP/OPS managers. Live-probed 2026-08-26 (OJS +
OMP, author and reviewer variants): both sentences rendered verbatim —
"as a Journal Manager" on the press too — with no trailing period and no
buttons on the row. Live-probed 2026-11-18 (two runs, `admin` holding
Journal Manager and Author, or Journal Manager and Reviewer, in a scratch
journal, press or server): the Site Administrator's own row read "You
cannot access this submission as a Journal Manager since you are the
author. To view it, go to "My Submissions"" (OJS, OMP, OPS) and the
reviewer variant "You cannot access this submission as a Journal Manager
since you are the reviewer. To view it, go to "Review Assignments"" (OJS,
OMP), with no button on the row.

<a id="fn-a5"></a>
**a5 — A5 evidence.** Live-probed 2026-08-26 (OJS, manager, 31-row view;
reproduced twice in separate runs): the third click on a sorted header
fired the list request with no ordering parameter and the rows reverted,
while the address kept `sortColumn`/`sortDirection` unchanged; reloading
that address re-applied the sort. The list client is shared across the
apps (pin evidence in fn-a), so the behavior was not marked per-app.
Retired 2026-10-08: ui-library `7f5e51ca` ("Remove the sort from the
dashboard URL when the sort is switched off", pkp/pkp-lib#12736, merged
into ui-library `main` that day) drops both parameters when the sort is
switched off. Walked 2026-10-08 on OJS, OMP and OPS (ojs `49515c6e3e`,
omp `084a19cc65`, ops `3a40dc2773`, `lib/ui-library` checked out at that
commit and the bundle rebuilt; PKP's default test dataset, freshly
loaded; one run per walk per app; the kept script
`shared/playwright/checks/issues/dashboard-unsort-keeps-sort-in-address/walk.js`).
As `dbarnes` on "Active submissions": the first click on "ID" put
`sortColumn=id&sortDirection=descending` in the address, the second
`ascending`; after the third the query was `currentViewId=active` alone,
the list request carried no ordering and the rows stood in the default
order (OJS 20, 19, 16 …; OMP 18, 17, 16 …), and a reload changed none of
it. On OPS that view held one preprint, so the rows could not change
order; the address and the requests read the same. On My Submissions
(`ccorino`; on OMP `afinkel`) and on the reviewer's list (`jjanssen`,
OJS and OMP) the address held `currentViewId` alone after the third
click and after a reload. A click on "Days" put `lastActivity` in the
address and a click on "ID" after it `id`, and a reload kept that sort;
with the phrase "the" searched, two more clicks on "ID" gave ascending
and then `currentViewId=active&searchPhrase=the`, the sort alone gone.
On that day the three apps' own `lib/ui-library` pointers stood at
`ea5061b0`, one commit before the fix, so an app built from its own
`main` still showed the old behavior. Walked again 2026-10-09 on OJS,
OMP and OPS `main`, their own `lib/ui-library` pointers at `38814ea1`
(which includes the fix), PKP's default test dataset freshly loaded,
the same kept walk, as `dbarnes` on "Active submissions": after the
third click on "ID" and after a reload the address held
`currentViewId=active` alone and the rows stood in the default order
(OJS 20 first, OMP 18 first; OPS one preprint). The fix is in every
app's own build from that day.

<a id="fn-a8"></a>
**a8 — A8 evidence.** Live-probed 2026-08-26 (OJS seeded, an editor's
Profile > Notifications, read-only): the "Editors" group lists "Weekly
email of outstanding tasks" with the "Enable these types of
notifications." / "Do not send me an email for these types of
notifications." checkboxes — the opt-out surface behind fn-n's blocked
list. The schedule is `monthlyOn(1)` (fn-n). The {OJS OMP} scope follows
the email's own; the label was observed on OJS. Live-probed 2026-11-18
(OJS, OMP and OPS `main`, two runs, a scratch context's manager and
Section Editor, Series Editor or Moderator): Profile › Notifications
listed "Weekly email of outstanding tasks" on all three apps, the
preprint server included, whose scheduler never registers the task
(fn-n). Live-probed 2026-12-28, three apps: the tab of an Author, a Reader, a
Reviewer (OJS, OMP), assistants and the Site Administrator held it too, under
"Editors". "Enable these types of notifications." unticked also disabled the
other box; "Your changes have been saved.", kept after a reload. The
"Unsubscribe" page the email's link opens names it "Weekly email of
outstanding tasks" (OJS, OMP).

<a id="fn-a9"></a>
**a9 — A9 evidence.** Live-probed 2026-12-28 (three apps; Reviewer on OJS and
OMP; `admin`'s Journal Manager role in a scratch journal ended). Reader,
Author or Reviewer left: "undefined ({total})" over every submission, declined,
published, draft and unassigned ones included, the "Error" dialog with Reader
alone. A search, a sort and a filter changed the box, the chip and the address
and not the rows; a reload after a search gave "undefined (1)" with the match;
"Next" changed the line to "Showing 31 to 42 of 42" over the same rows. Each
press logged "TypeError: Cannot read properties of undefined (reading 'id')",
and "View" with Author left "TypeError: object is not iterable (cannot read
property Symbol(Symbol.iterator))". Section Editor or an assistant role left
(OJS, OMP): "Needs reviews (8)" beside a badge of 4, "Awaiting reviews (4)"
beside 2, "Reviews submitted", "Reviews overdue" and "Author revisions
submitted" (2) beside 1, while "All in review stage" kept to the assigned
four. The rows without activity and "View" logged
"….currentUserAssignedRoles.forEach is not a function"; a submission in review
without a reviewer kept "Assign Reviewers" and "View"; not on OPS. With Reader
left, a bulk deletion's "Confirm" deleted the draft for good and the "Error"
window came from the refused badge count (fn-d); with Section Editor or
Moderator left there was no window.
Code: the page gate admits `ROLE_ID_SITE_ADMIN` (fn-a), and "More Actions"
(`bulkDeleteIsAvailableForUser`, fn-m) and the "Assigned To Editor" field
(`isManagerOrAdmin()`, fn-i) follow the site-wide administrator role, while
the views follow the journal's own roles (fn-c), so none is left.
`DashboardPage.vue` prints the missing view's name; with no view the store
asks the bare `_submissions`, whose gate admits a Site Administrator and
which has no filter of its own; `_submissions/viewsCount` admits the
journal's manager, Section Editor, assistant, Author and Reviewer, which
leaves Reader refused. The store's watcher that asks for a new list reads
`currentViewId`, which takes `views[0].id` of an empty list and throws.
`_submissions/reviews` limits the list only when `canAccessAllSubmissions()`
is false, which counts the site-wide role.
Seen on this version 2026-12-22 and 23 as well (the *Discussions* build,
`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K3/check.js`,
`PART=adminonly`; OJS, OMP, OPS, two runs; Reader left), with no panel at a
workflow address ([→ the workflow
screen](U24-workflow-screen-and-stage-access.md#a8)).

<a id="fn-a10"></a>
**a10 — A10 evidence.** The shared `Pagination.vue` gives "Previous" and
each page number an `aria-label` from `common.pagination.goToPage` ("Go to
{$page}") and gives "Next" none. Live-probed 2026-09-28 (all three apps,
two runs, a 31-row "Active submissions"): the nav "View additional pages"
held buttons named "Go to Previous", "Go to Page 1", "Go to Page 2"
(`aria-current` on the page showing) and "Next"; a button named "Go to
Next" matched nothing. The same component pages the backend's other
tables.
Issue report: [pkp-e2e#901](https://github.com/pkp/e2e/issues/901) ([docs/issues/U23-A10-pager-next-lacks-spoken-label.md](../../../../docs/issues/U23-A10-pager-next-lacks-spoken-label.md)).

<a id="fn-a15"></a>
**a15 — A15 evidence.** The shared table's `TableColumn.vue` binds
`aria-sort` to `tableContext.sortDirection`, but `Table.vue` provides
only `sortDescriptor`, so the attribute is never set (code read
2026-10-04). Live-probed 2026-10-04 (OJS, OMP and OPS `main`, PKP's
default test dataset, as `dbarnes` on "Assigned to me" and "Active
submissions"; the kept script
`shared/playwright/checks/issues/dashboard-unsort-keeps-sort-in-address/walk.js`,
which records each header's `aria-sort`): every one of the six headers
had no `aria-sort` on arrival, after the first, second and third click
on "ID" and after a reload, with the fix for A5 in and out. "Days" was
not clicked; it carries the same binding. My Submissions and the
reviewer's list use the same table (code; their headers were not read).
The sort icon's look in each state was not recorded. Read again
2026-10-08 with the merged fix for A5 built in (the walk of fn-a5, all
three apps): no header carried `aria-sort` at any step, this time also
after a click on "Days", and on the headers of My Submissions and (OJS
and OMP) of the reviewer's list. Live-probed 2026-12-28, three apps: the same
in all three states on the three lists; the order "Days" gives, fn-f.
Issue report: [pkp-e2e#1051](https://github.com/pkp/e2e/issues/1051) ([docs/issues/U23-A15-dashboard-sorted-header-not-announced.md](../../../../docs/issues/U23-A15-dashboard-sorted-header-not-announced.md)).

<a id="fn-a16"></a>
**a16 — A16 evidence.** The dashboard asks `api/v1/_submissions` for
`count=30` at an `offset`, with no ordering unless a header is sorted,
so `PKP\submission\Collector::getQueryBuilder()` orders by
`s.date_submitted` DESC and nothing after it; each page is its own
query, and the database may return tied rows in a different order each
time. A Native XML import stores the submission date as a day at
midnight (`NativeXmlSubmissionFilter`), so submissions imported with
dates on one day tie. Live-probed 2026-10-04 (OJS and OMP, `main` and
`stable-3_5_0`, PostgreSQL, PKP's default test dataset loaded fresh,
with the journal's Native XML export imported again until the export
list ran to four pages: 320 submissions on OJS, 306 on OMP; the kept
script
`shared/playwright/checks/issues/export-list-repeats-submissions-across-pages/walk.js`):
"Active submissions" read "Showing 1 to 30 of 272"; "Next" to the last
of 10 pages gave 272 rows, 234 different submission IDs on OJS and 235
on OMP, submission 21 on five pages on both; 3.5 gave the same numbers.
No request failed and the page logged no script error. With the
submission ID added as the Collector's last sort key, the pages showed
272 of 272. OPS then: the imported copies of its preprints sit in no
dashboard view, so no view ran past one page; its lists make the same
request (code). My Submissions makes the same request (code; no dataset
author has more than 30 submissions). MySQL was not checked. Live-probed
2026-12-28: on OPS, 70 preprints seeded within seconds of each other showed 69
different ones on three pages in two of three runs, one listed twice, and
repeated none in the third; Native XML imports of 240 on one date gave 233 and
235 different of 241 on OJS, 236 and 233 on OMP; sorted by "ID" nothing
repeated.
Issue report: [pkp-e2e#919](https://github.com/pkp/e2e/issues/919) ([docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md](../../../../docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md)), tracked in *[Import & export](U63-import-export.md#a24)* A24.

<a id="fn-a18"></a>
**a18 — A18 evidence.** Live-probed 2026-12-28 (three apps, two chunks). As the
Journal Manager, `?daysInactive=1` and `?searchPhrase=Filler&daysInactive=1`
opened "Assigned to me" with an empty box, no chip, and neither parameter in
the address; an unknown `currentViewId` with the same two, and
`needs-editor` typed by a Section Editor, opened it with an empty box, the
chip "Days since last activity: 1" and the filter on. A sort in the address
stayed in both cases. Control: with `currentViewId=active` all were kept.
Code: `dashboardPageStore.js`'s `currentViewId` computed falls back to the
account's first view (`views[0]`, "Assigned to me") when the address's
`currentViewId` is missing or not among the account's views, and writes that
id into the address; the store's view watcher then sees a view change and
runs `clearFiltersForm()` and `resetSearchPhrase()`, as on a switch from the
sidebar. With an unusable `currentViewId` the address then gives the filters
back (v6); why it does not when the parameter is missing was not traced.
Live-probed 2026-10-05 (OJS, OMP and OPS `main`, two runs each, a scratch
Journal Manager and a scratch Section Editor, Series Editor or Moderator
assigned to two of six digit-free submissions; the phrase's part, whose code
reads the same here): the manager's
`?searchPhrase={an assigned-to-nobody submission's ID}`, an unknown
`currentViewId` and `?searchPhrase=20` each opened
`?currentViewId=assigned-to-me` reading "Assigned to me (0)", "No Items", an
empty box; the Section Editor's
`?searchPhrase={an unassigned submission's ID}` and
`?currentViewId=needs-editor&searchPhrase={the same}` opened "Assigned to me
(1)" listing their assigned submission. Controls the same runs: with
`currentViewId=active` and with `currentViewId=assigned-to-me` the phrase
was kept. No dialog, notice, script error or failed request.

<a id="fn-a19"></a>
**a19 — A19 evidence.** `dashboardPageStore.js` announces only from its
`watch` on `[submissionsUrl, submissionsQuery, currentPage]`
(`immediate: false`): `announce(t('common.loading'))`, then `await
fetchSubmissions({clearData: true})` and `announce(t('common.loaded'))`.
`fetchSubmissions()` calls `useFetchPaginated`'s `fetch` without
returning its promise, so the `await` does not wait for the request, and
the store's first `fetchSubmissions(false)` at setup sits outside the
watch and announces nothing. An address with no `currentViewId` gets the
landing view's id written after mount, which fires the watch; one that
already names its view does not (code, OJS `main`; the store is
ui-library's, shared by the three apps). Seen 2026-11-12 during the
revision's test runs, two probe runs per app, the polite `#announcer`
region sampled from page load: OPS (scratch Preprint Server Manager)
held "Loaded" after signing in at `…/dashboard/editorial`, stayed empty
for 3 s at `?currentViewId=active` with the list on screen, and after a
search (Enter) and a click on "ID" went to "Loading" and "Loaded" in the
same millisecond, before the list's request answered; OMP (scratch Press
Manager) held "Loaded" after signing in, at the bare
`…/dashboard/editorial` and after "Published" was chosen in the sidebar,
and stayed empty in every read (12 to 15 reads over about 2 s) at
`?currentViewId=active`. OJS was not driven. Scenario 1's leg reads the
region after the sign-in landing, which announces, and stays green.
Live-probed 2026-12-28, three apps, the region sampled from page load: "Loaded"
also came, before the rows, after "Next" and after "Apply Filters". At the bare
address and at sign-in a Journal Manager heard it on every app, and on a
journal a Section Editor, an author and a reviewer too; on a press and a
preprint server the Section Editor, the author and (OMP) the reviewer heard
nothing, and with eight categories the Section Editor and the author there
heard it. What they share is a Filters panel with a box that suggests names:
"Issues", "Assigned To Editor", or "Categories" from eight on.
Issue report: [pkp-e2e#1102](https://github.com/pkp/e2e/issues/1102) ([docs/issues/U23-A19-dashboard-loaded-announced-before-list.md](../../../../docs/issues/U23-A19-dashboard-loaded-announced-before-list.md)).

<a id="fn-a20"></a>
**a20 — A20 evidence.** lib/pkp `ReviewRound::determineStatus()` skips
cancelled and declined assignments in its scan of the round's
assignments, so a round holding only such assignments is not empty and
falls through to `REVIEW_ROUND_STATUS_REVIEWS_COMPLETED`, which the
activity cell renders as the all-confirmed sentence (fn-j); neither app
overrides the method (code, OJS and OMP `main`). The review stage's own
status box takes the same status (*Review stage & rounds* f-a4, the
declined case). Seen 2026-11-12 in scenario 9's OMP run (scratch Press
Manager, one run): after "Cancel Reviewer" on the round's single
accepted reviewer, the row's Editorial Activity cell read "All reviews
are confirmed and a decision is needed." above the "Review request
cancelled by editor" indicator. Probed again 2026-11-13 on OJS and OMP
`main` (scratch journal and press, two runs each, claim check K13a of
*Review stage & rounds*): after "Cancel Reviewer" on the round's single
accepted reviewer, the row read "All reviews are confirmed and a
decision is needed." above "Review request cancelled by editor" on both.
Live-probed 2026-11-18 (OJS and OMP `main`, scratch journal and press,
two runs): a round whose single reviewer declined read the sentence above
"Review Request declined on {date}" for the Journal Manager and the
assigned Section Editor; the assigned Funding Coordinator then read the
sentence alone, with no indicator (until pkp/pkp-lib#14025's fix,
note k), on that round and on the cancelled one. Live-probed 2026-12-28 (OJS,
OMP): both kinds of round read the sentence with no minimum set; with "Minimum
Confirmed Reviews Required" at 1 and at 2 a declined-only round read the
declined icon alone, and the sentence came back once the setting was emptied.
A cancelled reviewer was not read with a minimum. The suites do not assert the
sentence either way.

<a id="fn-a22"></a>
**a22 — A22 evidence.** Live-probed 2026-12-28, three apps, as the Journal
Manager, two editors chosen in turn on every view (15 on OJS and OMP, 6 on
OPS): "Assigned to me" and the five views from "Needs reviews" to "Author
revisions submitted" unchanged under the chip; "Needs editor" turned into the
chosen editor's submissions; "Active submissions" and the stage views
narrowed. Control: a section, a category and a number of days narrowed the
unchanged views too.
Code: only `PKPBackendSubmissionsController::getMany()` reads `assignedTo`;
"Assigned to me" asks `_submissions/assigned` and the review views
`_submissions/reviews`, which do not, and in `Collector::getQueryBuilder()`
`assignedTo` comes before `isUnassigned`, which it then skips.

<a id="fn-a23"></a>
**a23 — A23 evidence.** Live-probed 2026-12-28 (OJS, OMP): before any request
every account found "Quill" and "Zephyrine", an author's names. After one
request, open, declined, completed or in another journal, Section Editors and a
Copyeditor found nothing by either on "Assigned to me" and "Active
submissions", while a word of the title and the ID still worked; a Section
Editor never asked still found both. The Journal Manager lost names on
"Assigned to me", and on "Active submissions" only with "Assigned To Editor"
set to an editor who had been asked; with one never asked the name was found.
Control on OPS: names found. Code:
`Collector::getQueryBuilder()` joins `any_assignment`, one row if the
`assignedTo` user has any row in `review_assignments`, whatever its journal,
submission or state, and then leaves given and family names out of the
search.

<a id="fn-a24"></a>
**a24 — A24 evidence.** Live-probed 2026-12-28, three apps, as the Journal
Manager, on the address the panel wrote (`?currentViewId=active&categoryIds={id}`),
which matched no submission before the deletion either. The category was
deleted in the database, not on Categories. The page then logged "TypeError:
Cannot read properties of undefined (reading 'label')" and "… (reading
'length')", and the bar above the list held "Filters" and "More Actions"
alone.

<a id="fn-a25"></a>
**a25 — A25 evidence.** Live-probed 2026-12-28, three apps, 31 active
submissions: the list was asked for its page 2 again after "Apply Filters". A
search from page 2 went to page 1.

<a id="fn-a26"></a>
**a26 — A26 evidence.** Live-probed 2026-12-28 (OJS, OMP): a Funding
Coordinator, a Copyeditor and an Editorial Board Member, each assigned to the
submission, pressed the button on their own row. The Editorial Board Member's
"Assign Reviewers" opened the same sentence. The button's condition
(`editorAssigned`, fn-j) does not look at the reader's role.

<a id="fn-a27"></a>
**a27 — A27 evidence.** Live-probed 2026-12-28 (OJS, OMP; fn-n's run): 23 lines
for the Section Editor with 23 new submissions, 21 for the one with 23 idle in
copyediting. Code: `lib/pkp/jobs/email/EditorialReminder.php` tests
`count($outstanding) > 20` only for copyediting and production submissions, and
after the line is added.

<a id="fn-a28"></a>
**a28 — A28 evidence.** Live-probed 2026-12-28 (OJS, OMP; fn-n's run), for a
Journal Manager and a Section Editor; the link was followed on OJS, one run.
Code: the same job asks the collector for `filterByIncomplete(false)`, which
leaves nothing out.

<a id="fn-a29"></a>
**a29 — A29 evidence.** Test runs 2026-12-28 (OJS, scenario 9, two runs, as
the Journal Manager): "View details" pressed on an invited reviewer's popover
and the window closed, then that reviewer accepting and submitting on screen;
the popover of the completed review held the review type's button and "View
recommendation". Not driven on OMP, whose lib/pkp is the same commit. Code:
`PKPReviewerGridHandler::readReview()` stores `REVIEW_ASSIGNMENT_VIEWED` on an
assignment still `REVIEW_ASSIGNMENT_NEW`, whether or not a review is in, and
`ReviewAssignment::getStatus()` reads a completed assignment so marked as
`REVIEW_ASSIGNMENT_STATUS_VIEWED`.

<a id="fn-omp1"></a>
**omp1 — OMP1 evidence.** OMP's
`APP\components\forms\dashboard\SubmissionFilters` rebuilds the form
without `addSectionFields()` — dashboard-wide, every page. Live-probed
2026-08-26 (author's-list build): a two-series press offered only
Categories and "Days since last activity"; two-section journal and
preprint-server controls both listed the Section field the same day.
Re-probed the same day on the editorial dashboard: the seeded two-series
press's manager panel offered Assigned To Editor, Categories and "Days
since last activity" — no series or section field.

<a id="fn-omp2"></a>
**omp2 — OMP2 evidence.** Live-probed 2026-12-28 (OMP), as the Press Manager, the
assigned Editor, Series Editor and Funding Coordinator. Every button of an
internal awaiting, accepted, declined and completed reviewer's popover opened
the usual window title over the denied sentence alone, and the popover still
offered "View unread recommendation" afterwards. A book in External round 2
after Internal round 1 alone showed its own reviewers; after Internal rounds 1
and 2 it added round 2's; one in External round 1 after two internal rounds
added round 1's. A confirmed external review beside an unanswered internal one
read the all-confirmed sentence over the internal ring. Code: every one of
these windows is `PKPReviewerGridHandler`'s, asked for at the submission's
stage, and `ReviewAssignmentRequiredPolicy` refuses a review of another stage.
ui-library `src/composables/useSubmission.js`
`getCurrentReviewAssignments()`, called from
`useDashboardConfigEditorialActivity.js`, keeps the assignments whose
`round` equals the current round's `round`, not its `roundId` (fn-k);
the Internal and External rounds of a press are both numbered from 1.
Live-probed 2026-12-18 (OMP `main`, lib/pkp `1053851c56`, ui-library
`e54cd430`, two runs, scratch presses; the row's code is the same at
ui-library `bb10ceeb`). Seeded rounds (`decisions:
['sendInternalReview', 'sendExternalReview']` with `reviewRounds` for
the internal and the external stage) and an all-screen walk alike: the
internal reviewer cancelled from the row's popover, "Send to External
Review", then the row's "Assign Reviewers" (offered with no indicator
beside it until the external reviewer was added; the reviewer added,
`update-reviewer` 200). The row then carried the internal round's
declined, cancelled, awaiting, ongoing and completed reviewers beside
the external one, on "Assigned to me" and "Active submissions", for the
assigned Press Editor, an unassigned Press Manager, the assigned Series
Editor and Funding Coordinator; the page's own `_submissions` answer
held the internal assignment with `round` 1 and the `roundId` of the
stage-2 round. The External Review panel listed its own reviewer only;
an External round 2 (a third `reviewRounds` entry) showed its reviewer
alone. The legacy windows behind "Edit Due Date", "Unassign", "Resend
Review Request" and "Cancel Reviewer" were asked for at `stageId=3` and
answered the denied sentence. OJS
control (one review stage): a Round 2 row listed round 2's reviewer, not
round 1's declined or invited ones.


## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Editorial dashboard | `{journal}/dashboard/editorial` (sidebar "Editor Dashboard") | ROUTE-008 (base); ROUTE-035 (OJS), ROUTE-057 (OMP), ROUTE-074 (OPS) |
| Dashboard page component | in-page (Vue page + Smarty host) | VUE-003, AFFW-067, AFFW-061 |
| Heading, control bars | in-page | AFFW-001..007 |
| In-page search | in-page | AFFW-008; chips AFFW-009..013 |
| Views sidebar + badges | backend sidebar | AFFW-062, AFFW-064, AFFW-066; heading/menu state AFFW-059 |
| Filters panel | side modal | VUE-075, AFFW-051..054 |
| Table, sorting, paging | in-page | AFFW-022, AFFW-024..025, AFFW-058 |
| Editorial columns & cells | in-page | AFFW-028, AFFW-030..034 |
| Activity cell & actions | in-page | AFFW-035..039, AFFW-041, AFFW-047, AFFW-056 |
| Reviewer indicators & popover | in-page | AFFW-042..046 |
| Bulk cleanup | "More Actions" above the list | AFFW-014..021, AFFW-023, AFFW-026 |
| Workflow panel opener | row "View" | AFFW-055 |
| Legacy submissions address | `{journal}/submissions` → forwards home | ROUTE-007 |
| Backend submission lists API | `api/v1/_submissions` (GET /, assigned, reviews, viewsCount; DELETE bulk) | API-006 |
| Outstanding-tasks reminder | email, monthly {OJS OMP} | MAIL-025, JOB-011, JOB-046 |

## Reference — code anchors

- `lib/pkp/pages/dashboard/PKPDashboardHandler.php` — op roster, role
  gates, `getViews()`; app subclasses
  (`{ojs,omp,ops}/pages/dashboard/DashboardHandler.php`) override
  `setupIndex()` / `getSubmissionFiltersForm()` only.
- `lib/pkp/pages/dashboard/DashboardHandler.php` — legacy `submissions`
  page forward.
- `lib/pkp/classes/submission/Repository.php` —
  `getDashboardViews()` / `mapDashboardViews()` /
  `canCurrentUserDelete()`; app overrides in
  `{omp,ops}/classes/submission/Repository.php`.
- `lib/pkp/classes/submission/DashboardView.php` — view types.
- `lib/pkp/classes/template/PKPTemplateManager.php::setupBackendPage()` —
  sidebar menu groups.
- `lib/pkp/api/v1/_submissions/PKPBackendSubmissionsController.php` — the
  lists' API (per-op role gates; bulk delete); app subclasses add
  OJS payment / OMP catalog endpoints only.
- `lib/ui-library/src/pages/dashboard/` — `DashboardPage.vue`,
  `dashboardPageStore.js`, `composables/useDashboardConfig.js`,
  `composables/useDashboardConfigEditorialActivity.js`,
  `composables/useDashboardConfigReviewActivity.js`,
  `composables/useDashboardBulkDelete.js`, `components/**`,
  `modals/DashboardModalFilters.vue`;
  `src/components/SideNav/SideNav.vue`.
- `lib/pkp/classes/components/forms/dashboard/PKPSubmissionFilters.php`
  (+ per-app `classes/components/forms/dashboard/SubmissionFilters.php`).
- `lib/pkp/classes/task/EditorialReminders.php`,
  `lib/pkp/jobs/email/EditorialReminder.php`,
  `lib/pkp/classes/mail/mailables/EditorialReminder.php`;
  `{ojs,omp}/classes/scheduler/Scheduler.php` (`monthlyOn(1)`).
