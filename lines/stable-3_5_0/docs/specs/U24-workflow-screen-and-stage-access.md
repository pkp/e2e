---
name: workflow-screen-and-stage-access
status: verified
---

# Workflow screen & stage access

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every submission has one **workflow screen**: the per-submission editorial
screen where the people working on it meet the submission's stages, its
publication's pages and the tools that act on the whole submission. It opens
as a panel over a submission list, either the editorial dashboard or the
author's My Submissions, and it is the same screen for everyone. What a
person finds inside depends on their role and on how they are assigned to
the submission: which stages open, which publication pages are listed, and
which header buttons appear.

This spec owns the screen's frame and the access rules behind it: how the
screen is reached (including old bookmarked addresses), the header, the side
menu with its stage entries and publication pages, where the screen lands
when it opens, what a stage shows before its own panels, and the one
confirmation dialog the frame itself carries (delete a submission). Above
all it is the one home of the **stage-access rule**: which role, with which
assignment, may open which stage and which publication page. The stage
features, the publication features and the header tools' own features
describe what sits inside each entry (see *Cross-feature interactions*).

Two things are described elsewhere or not at all. The "View" action that
opens this screen from a list belongs to the list's own feature
(*[Submissions dashboard](U23-submissions-dashboard.md#open-in-place)* and
*[My Submissions](U22-my-submissions.md)*). A press shows an "Internal
Review" stage in the side menu, a "Marketing" group, and "Chapters" and
"Publication Formats" pages; those exist on a press by default and belong
to other features [OMP1](#omp1).

<a id="stage-access"></a>
## Actors & permissions

**Terms used below.** Each role group has a fixed **stage set**, the stages the
group is allowed to work in; the Roles settings screen lists them. The
defaults for the roles this spec names: Section Editor, Guest Editor and
Author cover every stage; Copyeditor covers Copyediting; Layout Editor and
Proofreader cover Production; Funding Coordinator covers Submission and
Review. On that screen the Journal Manager's row has every box empty and
greyed and the Editor's every box ticked and greyed (a preprint server's
manager: its one box, Production, ticked and greyed); none can be changed,
because those roles reach every stage. The other roles the screen lists
(Designer, Indexer, Marketing and sales coordinator, Translator; a press's
Volume editor and Chapter Author) have sets of their own and follow the
same rule. A journal's Subscription Manager and, on every app, the
Editorial Board Member have no stage set: their rows' boxes are all
empty, not greyed (Settings, "Roles configuration"). A typed dashboard
address gives the Editorial Board Member Rule 3's empty panel and
"Error" dialog. On a preprint server, where it is the only assistant
role, no assistant reaches the workflow by default; an assigned one does
once the role's "Production" box is ticked [OPS1](#ops1).
**Manager-level roles** are Journal Manager and Editor, and on a journal
or press the Production editor, which the Roles screen sets at the
Journal Manager's level with Copyediting and Production ticked and
greyed. On a submission it is not assigned to, a Production editor gets
the Journal Manager's screen: every stage's panels, "Activity Log", every
publication page and the publishing controls, "Create New Version" on a
published version included <sup>v8</sup>; on one it is assigned to, see
the Actors table. Wherever this spec names a Site Administrator it means
one who also holds Journal Manager in the journal, as every journal
enrols the Site Administrator who creates it;
one whose Journal Manager role there has been ended opens at most the
submissions they are assigned to ⚠ [A8](#a8) (Rule 3).
<sup>v13</sup>
**Editorial roles** are the manager-level roles, Section Editor, Guest
Editor and the **assistant roles**, every role at the screen's
"Assistant" permission level (Copyeditor, Designer, Funding Coordinator,
Indexer, Layout Editor, Marketing and sales coordinator, Proofreader,
Editorial Board Member; on a preprint server the last alone). The
**author's view** has fewer header tools and fewer publication pages, but
the same stages (on a preprint server none is listed, Rule 7) and the same
rules.
<sup>a</sup> <sup>j</sup>

The rule in one sentence: a manager-level role reaches every stage of every
submission without being assigned; every other role reaches only the
submissions they are assigned to, and within those only the stages in their
role's stage set. The rows spell that out per capability.

| Action | Who may, and when |
|--------|--------------------|
| **Open a submission's workflow** (from the editorial dashboard, from My Submissions, or by a typed address, Rules 1–3) | • Journal Manager; Editor: any submission in the journal, assigned or not. A submission they are assigned to only as its Author opens in the editorial view by the dashboard address and in the author's view from My Submissions, and the older addresses of Rule 2a turn them away (Rule 20)<br>• Section Editor; Guest Editor; assistant roles: submissions they are assigned to, in any stage. For any other submission the dashboard address gives an empty panel and an "Error" dialog (Rule 3); the older addresses turn them away at the page (Rule 2a)<br>• Author: their own submissions, from My Submissions only. A typed editorial address is refused at the page (Rules 2–3); another author's submission, or their own once deleted, typed at My Submissions gives the empty panel and "Error" dialog (Rule 3)<br>• Reviewer; Reader: never, at any door (Rules 2–3). Reviewers work on their own review pages (see *Reviewer's review*) <sup>a</sup> <sup>b</sup> <sup>r</sup> |
| **Open a stage's panels** (the stage entry shows its panels instead of the no-access box, Rule 13) | • Journal Manager; Editor; Production editor: every stage, unless they are assigned to the submission in some other role, in which case only that role's stage set. A Production editor assigned to the submission as Production editor counts as such: Copyediting and Production only, the no-access box elsewhere. A manager assigned only as the submission's Author therefore reaches every stage, and in the editorial view gets its editorial panels and decision buttons, some of which then refuse them (Rule 20). A manager who is also a reviewer of the submission reaches no stage panels at all ⚠ [A4](#a4)<br>• Section Editor; Guest Editor; assistant roles; Author: the stages in their role's stage set. On the other stages they get the no-access box (Rule 13); the Author, whose stage set covers every stage, never sees it on their own submission <sup>j</sup> |
| **See the "Publication" group** ("Preprint" on a preprint server; Rule 9) | • Journal Manager; Editor; Production editor: always, unless they are assigned to the submission in some other role (then as that role; a Production editor assigned as such has no group in Submission and Review), are only its Author in the editorial view (Rule 20) or are reviewing it [A4](#a4)<br>• Section Editor; Guest Editor; assistant roles: while their role's stage set includes the active stage; a published submission is still in the stage it was published from (Rule 18), so a role that does not reach that stage does not see the group<br>• For everyone else in the editorial view the side menu lists no such group at all<br>• Author: always, on their own submission, with the author's page roster (Rule 10); a Journal Manager or Editor who is its Author gets that roster from My Submissions (Rule 20) <sup>h</sup> <sup>v4</sup> |
| **See the production-only pages** (Galleys, Permissions & Disclosure, Issue / Catalog Entry / Preprint entry; Rule 10) | • Editorial roles: while their role's stage set includes both the active stage and Production (managers always, with the exceptions of the row above)<br>• Author: Galleys only, on a journal or preprint server, always (Rule 10) <sup>h</sup> <sup>v6</sup> |
| **"Payments"** (header dropdown, journals only) | • Every role in the editorial view, the assistant roles included, once the journal has submission payments set up (Settings that modify behavior)<br>• Author: never <sup>f</sup> |
| **"View" / "Preview"** (header) | • Everyone who opened the screen from the editorial dashboard, the assistant roles included: "View" once the submission is published; "Preview" while it is not published and sits in Copyediting or Production (Rule 6)<br>• Author: neither; the author's header carries "Library" only <sup>f</sup> <sup>v1</sup> |
| **"Activity Log"** (header) | • Journal Manager; Editor; unassigned Production editor. One assigned in another role counts as that role<br>• Assigned Section Editor, Guest Editor and Production editor: while their stage set includes the active stage. The log itself is *Submission activity log & notes*<br>• Assistant roles; Author: never <sup>f</sup> |
| **"Library"** (header) | • Everyone who can open the screen, the Author included. The library is *Submission & Publisher Libraries* <sup>f</sup> |
| **Confirm the "Delete" dialog** (Rule 19) | • Journal Manager; Editor; Production editor; Site Administrator (holding Journal Manager in the journal; without it, no "Delete" is shown [A8](#a8)). One of them assigned to the submission as its Layout Editor gets the no-access box instead (Rule 13), and one who is only its Author finds "Revert Decline" without "Delete" (Rule 20). An assigned Section Editor (a Moderator on a preprint server) is not offered the button. Which stage offers it, and when, is the stage feature's rule (*[Submission stage](U25-submission-stage.md#delete)*, *Review stage & rounds*, *Production stage*). Behind the dialog the system refuses the deletion for any other role, except an Author deleting their own unfinished draft from My Submissions on a journal or press; on a preprint server that is refused too (Rule 19) <sup>n</sup> |
| **Change the submission language / choose a version / create a version** (publication controls, Rules 9 and 17) | • Owned elsewhere: [→ change language](U40-publication-metadata.md), *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*. Everyone who opens a publication page, the Author included, chooses the version on the page itself, with "All Versions" (Rule 17) <sup>v7</sup> |

## Fields & validation

N/A. The screen's own surfaces are the header, the side menu and one
confirm dialog (Rule 19), none of which has fields of its own; the form
under a journal's "Payments" button ("Publication Fee": "Waived", "Paid",
"Unpaid", "Save") is *Payments & APCs*'. Every form reached from the menu
belongs to its own feature. <sup>f</sup>

## Rules & state

<a id="workflow-entry"></a>
1. **Where the screen lives.** The workflow opens as a panel over the
   submission list it was opened from: the editorial dashboard for editorial
   roles, My Submissions for the Author. The page address records which
   submission is open and, once a menu entry is selected, which entry (Rule
   12). Closing the panel (the "Close" control at its top corner) returns
   to the list, refreshed. The list-side mechanics of opening and closing
   are the lists' own
   ([→ dashboard](U23-submissions-dashboard.md#open-in-place),
   [→ My Submissions](U22-my-submissions.md)). At 400 % browser zoom,
   and at 200 % under a long title (on a press, under any title but a
   short one), the panel
   shows its header and nothing below it ⚠ [A18](#a18).
   <sup>a</sup> <sup>v20</sup>
<a id="workflow-addresses"></a>
2. **Typed and bookmarked addresses.** Older address shapes still work:
   the editorial workflow address and the two stage-naming shapes (2a), and
   the old author-dashboard address (2b). All of them forward to the
   current screen rather than showing a page of their own; the current
   address itself can be typed too (2c). An older address typed without its
   numbers, or naming a stage the app does not have, does not forward
   (2d).
   - 2a. The **editorial workflow address**, `…/workflow/access/<number>`
     under the journal's own address, forwards an editorial role to the
     editorial dashboard, on its "Assigned to me" view, with that
     submission's workflow open at its usual landing entry (Rule 11). Two
     older shapes name a stage as well, and together they are the
     **stage-naming addresses**: the stage-numbered form
     `…/workflow/index/<number>/<stage number>` (1 Submission, 2 a press's
     Internal Review, 3 Review or External Review, 4 Copyediting,
     5 Production), and the per-stage forms that carry the stage in a word,
     `…/workflow/submission/<number>`,
     `…/workflow/externalReview/<number>`, `…/workflow/editorial/<number>`
     (Copyediting) and `…/workflow/production/<number>`, plus
     `…/workflow/internalReview/<number>` on a press. They forward the same
     way (on a preprint server only the Production forms do, 2d). The stage
     named in such an address is checked, so a role without access to that
     stage is refused, but it is not carried into the screen: the workflow
     opens at its usual landing entry, not at the named stage, even for a
     stage the submission has not reached ⚠ [A1](#a1). These addresses
     forward only editorial roles that may open the submission (Actors
     row 1); a Journal Manager or Editor who is only its Author counts as
     Author. Everyone else, such a manager and an unassigned Section
     Editor or assistant included, gets at every stage's address the
     access-denied page "You don't currently have access to that stage of
     the workflow."; the dashboard address opens it for the manager
     (Rule 20). The stage-naming addresses (both shapes) additionally
     refuse an incomplete submission ("Workflow access for incomplete
     submission is restricted."); the plain editorial workflow address
     forwards a draft like the dashboard address does [A3](#a3).
   - 2b. The **old author-dashboard address**,
     `…/authorDashboard/submission/<number>`, forwards the submission's own
     Author to My Submissions with that submission's workflow open. On a
     preprint server the panel opens on the preprint's pages (Rule 11). A
     Journal Manager or Editor who also holds Author is forwarded the same
     way, to their own My Submissions with the panel open, though they are
     not the submission's author (*[My Submissions](U22-my-submissions.md)*,
     Rule 3). While that submission is in Review (External Review on a
     press) the panel opens under an "Error" dialog, "You are not
     authorized to access the requested resource."; "OK" closes it and the
     whole author's view is there. The submission's My Submissions address,
     typed by the same person, does the same. Any other signed-in role gets the access-denied page
     instead ("You do not currently have sufficient privileges to view the
     submission." for anyone who is not an Author: editorial roles,
     Reviewer and Reader alike; "You don't currently have access to that
     stage of the workflow." for a stranger Author). <sup>u22sw</sup>
   - 2c. The **dashboard address itself** (the address Rule 1 produces) can
     be typed or bookmarked. It opens the panel for any submission the
     signed-in role may see, including an incomplete one, which the
     stage-naming addresses of 2a refuse. Four of the draft's publication
     pages refuse the Journal Manager in turn, "Title & Abstract",
     "Metadata", "References" and "Permissions & Disclosure": each opens
     under an "Error" dialog reading "Workflow access for incomplete
     submission is restricted." with "OK", and after "OK" shows its
     heading, status line and publishing buttons over an empty page
     ⚠ [A3](#a3). The other pages and every stage entry open as usual. On a
     preprint server the Author opening their draft by its My
     Submissions address gets the panel under an "Error" dialog
     ⚠ [OPS4](#ops4). On every app the draft's panel offers the
     Journal Manager the decision buttons a submitted submission shows
     on its stage, and each decision is refused with that same "Error"
     dialog, nothing recorded ⚠ [A17](#a17). <sup>b</sup> <sup>v14</sup>
   - 2d. **Older addresses that do not forward:**
     - the stage-numbered form with its stage number left off, with a
       number no app uses (9, say), or with 2 on a journal: the
       access-denied page "A workflow stage was not specified." (the first
       two tried as Journal Manager only);
       - an install whose PHP runs its assertion checks (a development
         setting; production skips them) shows an entirely blank page
         for the first two instead, failing before it checks access. No
         test install runs that way; either page passes. <sup>t</sup>
     - a stage-naming address with no submission number at all
       (`…/workflow/submission`, `…/workflow/externalReview`,
       `…/workflow/editorial`, `…/workflow/production`, `…/workflow/index`,
       and `…/workflow/internalReview` on a press): an entirely blank page,
       for the Journal Manager, Editor, Section Editor and Author alike
       ⚠ [A5](#a5);
     - the editorial workflow address with no number (`…/workflow/access`):
       a bare "404 Not Found" page. `…/workflow/internalReview` gives the
       same page on a journal and on a preprint server, with or without a
       number;
     - on a preprint server, the Submission, Review and Copyediting forms
       (`…/workflow/submission/<number>`, `…/workflow/externalReview/<number>`,
       `…/workflow/editorial/<number>`, `…/workflow/index/<number>/1`
       to `/4`): the access-denied page "A workflow stage was not
       specified." for every role, the Journal Manager, the Moderator and
       the Author alike [OPS1](#ops1). There only the Production forms
       (`…/workflow/production/<number>`, `…/workflow/index/<number>/5`)
       and the editorial workflow address forward. <sup>b</sup>
3. **What a refused or missing submission shows.** The refusal depends on
   the door. The editorial dashboard's address refuses at the page: an
   Author, a Reviewer or a Reader who types it, whatever the submission,
   gets the access-denied page "The current role does not have access to
   this operation." and no panel. A role the dashboard admits (a Section
   Editor, Guest Editor or assistant) who types it for a submission they are
   not assigned to, or anyone who types it for a submission that no longer
   exists, gets the panel with only the submission number in its header and
   an "Error" dialog on top of it: "The current role does not have access to
   this operation." for the refused submission, "Invalid submission." for
   the deleted one, each with an "OK" button. Pressing "OK" leaves the empty
   shell open; that leftover is the *Submission stage*'s
   [→ finding](U25-submission-stage.md#a3). Behind the shell the list shows its
   "Assigned to me" view. The My Submissions address answers an Author the
   same way, shell and dialog over My Submissions, for a submission that is
   not theirs ("The current role does not have access to this operation.")
   or for their own submission once it has been deleted ("Invalid
   submission."). Anyone without the Author role who types the My
   Submissions address gets the access-denied page "The current role does
   not have access to this operation.". The older addresses of Rule 2a
   answer a deleted submission differently (Rule 19). A Site Administrator
   whose only role left in the journal is Reader gets, from the dashboard's
   address, the same empty panel and "Error" dialog, whichever stage the
   address names, over a list headed "undefined (1)" (the number is the
   count of the submissions listed). One left with Section Editor gets, for
   a submission they are not assigned to, the header with its buttons but no
   "Activity Log", and under it no side menu, no page and no message; one
   they are assigned to opens as any Section Editor's [A8](#a8). An "Error"
   dialog over a panel that opened in full is another case: a Journal
   Manager or Editor on their own submission (Rule 20), or on another
   author's opened through the author's addresses (Rule 2b). <sup>c</sup>
   <sup>v13</sup>
4. **The header.** The panel's header shows, top to bottom: the submission
   number; the contributors in short form, one underlined line: the one
   contributor's name, or the first one's followed by "et al.", in the
   words the list's row shows; under it, the full title of the version being
   shown; the **stage bubble** (Rule 5); and the header buttons (Rule 6).
   After an action the panel reloads its data, and a "Refreshing data"
   spinner shows for a moment beside the number. It goes out while the page
   can still show the old data ⚠ [A19](#a19). One reader gets a header
   without the contributors' line: a manager who also reviews the
   submission [A4](#a4). <sup>d</sup>
<a id="stage-label"></a>
5. **The stage bubble.** The coloured bubble under the title names where
   the submission stands, and it is the one label every list and screen
   agrees on: "Incomplete" for a draft on a journal or press (a preprint
   server's draft reads "Production" ⚠ [OPS3](#ops3)), "Submission",
   "Review (Round N)" on a journal (a press reads "Internal Review (Round
   N)" or "External Review (Round N)"), "Copyediting", "Production",
   "Scheduled", "Published" ("Posted" is not used here; a posted preprint's
   bubble also reads "Published"), and "Declined". A declined submission
   reads "Declined" whatever stage it stopped in, and a scheduled or
   published one reads "Scheduled" or "Published" whether it stands in
   Copyediting or Production (Rule 18). <sup>e</sup> <sup>v3</sup>
6. **The header buttons.** In the editorial view the header offers, left
   to right: on a journal with submission payments set up, a "Payments"
   dropdown, for every role in the editorial view (Actors; Settings that
   modify behavior; *Payments & APCs*); **"View"** once the submission is
   published, or **"Preview"** while it is not published and sits in
   Copyediting or Production (on a preprint server, every preprint that is
   [queued](GLOSSARY.md#workflow) or declined, and also an author's
   unfinished draft); both open the
   submission's public page, the one a site visitor reads, in the same tab,
   and "Preview"'s page carries the notice "This is a preview and has not
   been published."; neither appears while the
   submission is in Submission or Review. Unpublishing the only published
   version swaps "View" for "Preview" (Rule 18c).
   Then **"Activity Log"** for the roles the Actors table lists
   (*Submission activity log & notes*); **"Library"** for everyone
   (*Submission & Publisher Libraries*); on a press, a work-type control
   naming the work's type ("Monograph", or "Edited Volume" for an edited
   volume) whose menu offers "Edited Volume" and "Monograph"
   (*Chapters & work type* {OMP}). No header button moves the submission
   to another stage. The author's view shows "Library" and nothing else.
   <sup>f</sup> <sup>v1</sup> <sup>v2</sup>
<a id="side-menu"></a>
7. **The side menu: the "Workflow" group.** The panel's left column is a
   menu with two groups, "Workflow" and "Publication" (three in a press's
   editorial view, which adds "Marketing" [OMP1](#omp1); some readers get no
   "Publication" group, Rule 9). The first, headed "Workflow",
   lists the stages in workflow order, every stage always, whether or not
   the submission has reached it and whether or not the reader may open it:
   on a journal "Submission", "Review", "Copyediting", "Production"; on a
   press "Submission", "Internal Review", "External Review",
   "Copyediting", "Production"; on a preprint server "Production" alone.
   The active stage's entry carries a coloured stripe. Selecting an entry
   opens that stage in the main column under a heading "Workflow: {stage}"
   (for a review round, "Workflow: Review (Round N)"; "Workflow: Internal
   Review (Round N)" or "Workflow: External Review (Round N)" on a press).
   Pressing a group's heading ("Workflow", "Publication", "Preprint",
   "Marketing") folds its entries away and pressing it again brings them
   back; the page shown stays, and a reload unfolds them all.
   The author's view on a journal or press shows the same group; on a
   preprint server the author's view has no "Workflow" group at all
   [OPS1](#ops1). With the interface in French (Canada), a preprint
   server's "Preprint" heading, the Author's "Discussions" entry, the
   status line and the "Post" and "Unpost" buttons read raw codes
   ⚠ [A11](#a11). <sup>g</sup> <sup>v15</sup>
8. **Review rounds in the menu.** A review stage that has rounds lists them
   under its entry as "Review Round 1", "Review Round 2", …, one per round,
   in order; the current round of the active review stage carries the
   stripe together with its stage entry. A review stage with no round yet
   has no sub-entries and no fold control. A review stage that has rounds
   is unfolded when the panel opens, whether or not it is the active stage.
   - 8a. **The stage entry itself** ("Review"; "Internal Review" /
     "External Review" on a press) can be selected too. Its heading reads
     "Workflow: Review" ("Workflow: Internal Review" / "Workflow: External
     Review" on a press), and the rounds fold away (and unfold when the
     entry is selected again). In the editorial view the main column shows
     review panels ("Revisions Uploaded", "Files for Review", "Reviewers",
     …) under a "Status" box reading "The submission has been advanced to
     the next round of review", with no decision buttons, even while the
     only round is the active one ⚠ [A6](#a6). The panels there belong to
     no round: "Files for Review" pools every round's files, "Reviewers"
     lists nobody, the windows of "Add Reviewer", "Upload" and
     "Upload/Select Files" read only "Invalid review round.", and the
     sentence is a past round's. On a press the
     "Internal Review" entry shows these panels with no "Participants"
     column on the right, while "External Review" and every round entry
     have one. On a review stage the submission has left, the entry's box
     reads the "advanced … was accepted" sentence of Rule 15b instead.
   - 8b. **The stage entry in the author's view** changes only the
     heading. Pressed from any other entry, the heading reads "Workflow:
     Review" ("Workflow: Internal Review" / "Workflow: External Review" on
     a press) over the page it was pressed from, still on screen,
     whichever entry that was: a round's own "Round N Status" box and
     panels, the "Submission" entry's "Status" box and panels, or, pressed
     from "Production" before the submission reaches it, that entry's box
     "The Production stage has not yet been initiated.". Opened by an
     address that names the entry (Rule 12), the heading stands over
     nothing at all [A6](#a6). <sup>g</sup> <sup>v16</sup>
<a id="publication-tabs"></a>
9. **The side menu: the "Publication" group.** The next group ("Marketing"
   stands before it on a press) is headed "Publication" ("Preprint" on a
   preprint server) and lists the publication's pages straight under the
   heading (Rule 10). It names no version: the pages show the newest
   version when the panel opens, and another is chosen on the page itself
   (Rule 17). In the editorial view the group is listed only while the
   reader's role reaches the active stage (Actors); an assigned assistant
   whose stage set does not include the active stage (a Copyeditor while
   the submission is in Review, or once it is published from Production)
   finds no "Publication" group in the menu, heading included. In the
   author's view the group is always there. The menu offers no way to
   create a version either; "Create New Version" is a button on the page
   (Rule 17). Selecting a page opens it under the heading "Publication:
   {page}" ("Preprint: {page}" on a preprint server).
   <sup>h</sup> <sup>v4</sup> <sup>v7</sup>
10. **The pages of the "Publication" group.** The roster depends on the
    app, the view and the reader's access to Production. Pages marked
    *setting* appear only while the journal has the matching option on
    (Settings that modify behavior; "References" is on by default,
    "Identifiers" off). Pages marked *production* need Production access
    (Actors).
    - **Journal, editorial view**: "Title & Abstract", "Contributors",
      "Metadata", "References" *setting*, "Identifiers" *setting*, "JATS
      XML", then "Galleys", "Permissions & Disclosure", "Issue", all three
      *production*.
    - **Press, editorial view**: "Title & Abstract", "Contributors",
      "Chapters" (*Chapters & work type*), "Metadata", "Publication Formats"
      (*Publication formats & proof terms*), "References" *setting*,
      "Identifiers" *setting* (once listed, it stays after the identifier
      plugin is turned off again, as an empty page, while "Monographs" is
      ticked in the plugin's saved settings ⚠ [OMP3](#omp3)), then
      "Catalog Entry" and "Permissions & Disclosure", both *production*. A
      press has no "JATS XML" page.
    - **Preprint server, editorial view**: "Title & Abstract",
      "Contributors", "Metadata", "References" *setting*, then "Galleys",
      "Permissions & Disclosure", "Preprint entry", all three *production*.
      A preprint server ships no identifier plugin, so it never lists
      "Identifiers".
    - **Author's view, journal**: "Title & Abstract", "Contributors",
      "Metadata", "References" *setting*, "Galleys". **Press**: "Title &
      Abstract", "Contributors", "Chapters", "Metadata", "Publication
      Formats", "References" *setting*. **Preprint server**: the author's
      journal list above, with "Discussions" added last [OPS1](#ops1). The
      author's view never lists "Identifiers", "JATS XML", "Permissions &
      Disclosure", "Issue", "Catalog Entry" or "Preprint entry".
    What each page contains, and whether it is editable, belongs to the
    page's feature (*Cross-feature interactions*); this spec owns only that
    the entry is offered, and when. <sup>h</sup> <sup>v6</sup>
<a id="initial-selection"></a>
11. **Where the screen lands.** When the panel opens without a remembered
    entry (Rule 12), it selects:
    - the current round of the active review stage, while the submission is
      in review;
    - "Title & Abstract" of the newest version, while the submission sits in
      Production and is no longer queued (scheduled, published or declined
      there); "Production" keeps the stripe;
    - otherwise the active stage's entry: for a declined submission, the
      "Submission" entry if it was declined there, or the round it was
      declined in; for one scheduled or published from Copyediting,
      "Copyediting".
    When that entry is a stage outside the reader's stage set (a Copyeditor
    opening a submission in review lands on the round), it shows the
    no-access box of Rule 13. On a preprint server the author's view always
    lands on "Title & Abstract", and a preprint declined at Production lands
    on "Title & Abstract" rather than on the stage that holds the decision
    buttons ⚠ [OPS2](#ops2).

    A reader whose menu has no "Publication" group (Rule 9) has no "Title &
    Abstract" to land on. Opening a submission scheduled or published from
    Production, any such reader gets the panel with its header and side
    menu, no entry selected and nothing in the main column: an assigned
    Copyeditor or Funding Coordinator, a Section Editor whose role lacks
    Production, a Journal Manager or Editor assigned only in such a role,
    only as its Author, or reviewing it [A4](#a4). The stage entries can be
    pressed from there as in any panel; for the manager who is only its
    Author some open under Rule 20c's dialog. On a preprint server the same
    happens to a Preprint Server Manager who is only the Author of a
    declined, scheduled or posted preprint.

    On a preprint server whose section was never given an abstract word
    limit (a new server's own section has none), "Title & Abstract" opens
    under an "Error" dialog and without its form, for the Author at every
    opening of their preprint
    (*[Publication metadata](U40-publication-metadata.md)*).
    <sup>i</sup> <sup>v3</sup> <sup>v5</sup>
<a id="deep-link"></a>
12. **Deep links.** Every menu selection is written into the page address,
    so the address of an open panel names both the submission and the
    selected entry, in the part of the address after the "?". Opening such
    an address, or reloading it, reopens the panel on that entry. An entry
    the reader's view does not list (an Author who copies the entry part
    from an Editor's address while "Permissions & Disclosure" is selected
    and adds it to their own My Submissions address), or an entry that does
    not exist, falls back to Rule 11 and the address is rewritten to the
    entry that opened; where Rule 11 selects nothing, nothing opens and the
    address keeps the entry as typed. An entry naming a stage the reader may
    not open is honoured and shows the no-access box (Rule 13). The address
    does not say which version is shown: reopened, a publication page shows
    the newest one, whichever was chosen on it before (Rule 17). Closing the
    panel clears both parts from the address. Opening the panel, moving
    between its entries and choosing another view in the dashboard's side
    menu add nothing to the browser's history: "Back" closes the panel and
    goes to the page visited before the list, not to a view chosen earlier.
    <sup>i</sup> <sup>v5</sup> <sup>v7</sup>
<a id="stage-gate"></a>
13. **A stage the reader may not open.** Selecting a stage outside the
    reader's stage set (Actors) shows, under the usual "Workflow: {stage}"
    heading, a single box with no heading of its own, reading "You don't
    currently have access to that stage of the workflow." and nothing else:
    no language line, no status box, no panels, no right-hand column, no
    action buttons. The menu entry itself is still offered; the box is the
    whole answer. <sup>j</sup>
14. **The submission-language line.** Every stage the reader may open, the
    Author included, begins with "Current Submission Language: {language}".
    On the stage screens it is a read-out only, never with a "Change" link;
    the link is offered on the publication pages, to the readers Rule 17
    names. <sup>k</sup>
<a id="status-box"></a>
15. **The status box.** Under the language line, a box headed "Status"
    describes where the submission stands relative to the stage being
    viewed. Its text is, in order of precedence:
    - 15a. a stage the submission has not reached: "The {stage} stage has
      not yet been initiated." (a review stage counts as not reached while
      it has no round, so a press's Internal Review that was skipped keeps
      reading this after the submission has moved on);
    - 15b. a stage the submission has moved beyond: "The submission is
      currently in the {stage} stage.", naming the active stage, which for
      a published submission is the stage it was published from. On a
      review stage the submission has left, every box is headed "Status",
      not "Round N Status"; a round that was followed by a further round
      reads instead "The submission advanced to the next review round, was
      accepted, and is currently in the {stage} stage.", the last round
      reads "currently in", and the stage's own entry (Rule 8) reads the
      "advanced … was accepted" sentence whether it has one round or
      several;
    - 15c. a review stage that is active: the box is headed "Round N
      Status" and carries the round's status sentence; a past round of the
      active stage (and the stage entry itself, Rule 8) reads "The
      submission has been advanced to the next round of review". The round
      sentences, and the minimum-reviews lines that can precede them, are
      *[Review stage & rounds](U26-review-stage-and-rounds.md)*';
    - 15d. Production, while the submission is published there:
      "Submission published." (a submission published from Copyediting has
      not reached Production, whose entry reads 15a, Rule 18b);
    - otherwise no box at all: the Submission stage while queued or
      declined there; Copyediting while active, published or not; and
      Production while active and unpublished (a queued or declined
      preprint included). There the stage's own notices ("Assign a
      copyeditor using the Assign link in the Participants list.", for one)
      take that slot instead.
    Stage names in these sentences are "Submission", "Review" ("Internal
    Review" / "External Review" on a press), "Copyediting" and
    "Production". <sup>k</sup> <sup>v1</sup> <sup>v3</sup>
16. **A not-yet-reached stage hides its panels.** When the box reads "has
    not yet been initiated" (15a), the stage's own panels stay hidden. For
    editorial roles the right-hand "Participants" column stays, without
    "Assign" for a reader who may not assign, whose "More Actions" menu on
    each name offers "Notify" alone; the author's view has no
    "Participants" column on any stage. The stage's buttons are gone too,
    "Schedule For Publication" on Production included: that button ("Post
    the preprint" on a preprint server) stands on the "Production" entry
    only while Production is the active stage, and then for every reader of
    the editorial view the stage opens for, the assistant roles included
    (where it leads is the *Production stage*'s rule).
    Only a press's unreached Internal Review shows nothing at all under the
    box. Everything else the stage would show comes back the moment the
    submission reaches it. <sup>k</sup> <sup>v11</sup>
<a id="publication-chrome"></a>
17. **The publication page frame.** A publication page opens under its
    "Publication: {page}" heading with two control regions above the page's
    content. On a slow connection the content of the page just left can stay
    under the new heading until the new page has loaded ⚠ [A20](#a20). The
    left region holds, for editorial roles only, the "Current
    Submission Language: {language}" line, with its "Change" link for those
    who may publish (the right region, below) and for anyone assigned with
    the right to change the publication ("Permissions" in the assignment's
    window, *Stage participants*): by default an Editor, a Section Editor
    and a Moderator, limited to recommendations or not. A Guest Editor, the
    assistant roles and a manager assigned as Layout Editor get the line
    without the link; so does a Section Editor or Moderator assigned without
    that right, while a Copyeditor assigned with it gets the link. The line
    follows the submission, not the version: it
    disappears for everyone once the submission is published or a second
    version exists, and it is back once the only version is unpublished.
    Under it sits one line with three parts, for the Author too, whose
    region begins with it:
    - 17a. **"Status: {Unscheduled | Scheduled | Published | Unpublished}"**,
      with a coloured dot ("Unposted" / "Posted" on a preprint server). A
      second version made beside a published one reads "Unpublished" until
      it is published, on a preprint server too. When no version is
      published any more, the newest (or only) one reads "Unscheduled"
      again ("Unposted" on a preprint server) and the earlier ones
      "Unpublished".
    - 17b. **"Version: {number}"**, the number of the version being shown.
    - 17c. **"All Versions"**, a dropdown listing every version, oldest
      first, as "Version {number}: {Unscheduled ("Unposted" on a preprint
      server) | Scheduled | the date it was published | Unpublished}".
      Choosing one shows that version, in
      the header's title and contributors as on the page. It is there with
      one version as well. Text typed on the page and not saved is lost
      without a question when another version is chosen
      (*[Publication metadata](U40-publication-metadata.md)*, Rule 10, says
      the same of another page). <sup>l</sup> <sup>v2</sup> <sup>v7</sup>

    On a preprint server the region ends with a "Relations" dropdown, for
    the Moderator and the Author alike. <sup>l</sup>

    The right region holds the publishing controls, which follow the
    version being shown:
    - 17d. a version not published: "Schedule For Publication" on a journal,
      "Publish" on a press or "Post" on a preprint server, in any stage,
      with "Preview" before it in Copyediting or Production (a second
      "Preview", beside the header's of Rule 6); a journal's button reads
      "Publish" only while another version is published, and "Schedule For
      Publication" again once none is;
    - 17e. a scheduled version: "Preview" and "Unschedule";
    - 17f. a published version: "Unpublish" ("Unpost" on a preprint server),
      and beside it, on the newest version only, **"Create New Version"**.
      Confirmed with "Yes", it leaves the page it was pressed on: the panel
      lands as when it is opened (Rule 11), on "Title & Abstract" of the new
      version, or on "Copyediting" for a submission published from there. A
      submission whose newest version is not published offers no "Create New
      Version" anywhere. <sup>l</sup> <sup>v8</sup> <sup>v9</sup>

    The region shows only for those who may publish: the Journal Manager,
    Editor and Production editor, assigned or not, and the Site
    Administrator. An Editor limited to recommendations and a manager
    assigned only in an assistant role do not get it, nor does an assigned
    Section Editor or Guest Editor, the Moderator, the assistant roles or
    the Author. What the controls do is
    *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*'
    and *[Publication metadata](U40-publication-metadata.md)*'.
    <sup>l</sup> <sup>v8</sup> <sup>v9</sup>
<a id="done"></a>
18. **A published submission keeps its stage.** Publishing, posting,
    scheduling and unpublishing change what the submission is called, not
    where it stands: it stays in the stage it was published from, that
    stage's entry keeps the coloured stripe, and the header offers no button
    that moves it on or back; the stage entry's own buttons are 18e and 18f.
    (Publishing itself is
    *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*'.)
    - 18a. **Published from Production** (every posted preprint): the bubble
      reads "Published", the header offers "View", the panel lands on
      "Title & Abstract" (Rule 11), and the "Production" entry shows
      "Submission published." above its panels, with "Schedule For
      Publication" ("Post the preprint" on a preprint server) still on it
      (Rule 16). The entries of earlier stages read "currently in the
      Production stage." (Rule 15b). <sup>m</sup> <sup>v1</sup>
    - 18b. **Published from Copyediting** {OJS OMP}: the bubble reads
      "Published" and the header offers "View", but the panel lands on
      "Copyediting", which shows no status box, and "Production" reads "The
      Production stage has not yet been initiated.". <sup>v3</sup>
    - 18c. **Unpublished again**: the submission is
      [queued](GLOSSARY.md#workflow) in the same stage: the bubble names
      that stage, the header offers "Preview" in place of "View", the
      "Production" entry loses its "Submission published." box, and the
      panel, opened again, lands on the stage's entry. <sup>v2</sup>
    - 18d. **Submission and Review**: a submission in one of these stages
      cannot be published from its own pages. "Schedule For Publication"
      ("Publish" on a press) on its publication pages ends on a window that says "The
      submission must be in the Copyediting or Production stages before it
      can be published.". On a journal, when the submission has no issue
      yet, "Select an issue to schedule for publication" comes first; the
      issue saved there stays on the submission's "Issue" page although
      nothing was published, and the next press goes straight to the last
      window. For a declined submission the last window also says "A
      declined submission can not be published."; on a preprint server it
      says only "A declined submission can not be posted.".
      <sup>m</sup> <sup>v10</sup>
    - 18e. **Decisions on a published submission** {OJS OMP}: the stage
      entry still offers its buttons, and the decision is refused at its
      last step. "Copyediting" of a submission published from there offers
      "Send To Production" and "Cancel Copyediting"; a press's "Production",
      not a journal's, offers "Back To Copyediting". Each opens its
      decision page, the email to the author included, and "Record Decision"
      ends on an "Error" dialog: "You can not record a decision or recommend
      a decision for this submission because it has already been
      published.". Nothing changes. <sup>m</sup>
    - 18f. **Decisions on a scheduled submission** {OJS OMP}: these are
      recorded, and the submission stays scheduled: its publication pages
      still read "Status: Scheduled" and offer "Unschedule". After "Send To
      Production" from Copyediting, or "Back To Copyediting" from
      Production, it stands in the other stage and its bubble still reads
      "Scheduled". After "Cancel Copyediting" a submission that had a review
      round stands in review again, and its bubble names the round instead;
      on a journal it is published with its issue all the same
      ([→ that finding](U32-copyediting-stage.md#a17)).
      <sup>m</sup>
<a id="delete-dialog"></a>
19. **The "Delete" dialog.** Wherever a stage offers a "Delete" button (the
    stage features say where), pressing it opens a dialog titled "Delete"
    reading "Are you sure you want to permanently delete this submission?"
    with "Confirm" (filled) and then "Cancel" (in red). "Cancel" keeps the
    panel and the button. Confirming removes the submission and all its
    records permanently, closes the panel, drops the submission from the
    address and returns to the refreshed list, from which the submission is
    gone, its "Declined" view included. Nothing is emailed. Behind the
    dialog the system refuses the deletion for anyone who is not a
    manager-level role or Site Administrator. On screen that refusal shows
    only when something changed after the panel was opened, such as the
    person's manager role being ended; what "Confirm" then shows is
    *[Submission stage](U25-submission-stage.md#delete)*'s Rule 6b. The one
    exception is an Author deleting their own
    unfinished draft with My Submissions' "Delete Incomplete Submissions"
    on a journal or press ([→ My Submissions](U22-my-submissions.md), its
    Rule 9); on a preprint server that is refused too, "You do not have
    permission to delete this submission."
    ([→ finding](U22-my-submissions.md#ops2)). A stale dashboard address
    to a deleted submission behaves as Rule 3 says. Of the older addresses,
    the plain editorial workflow address and the old author-dashboard
    address show a bare "404 Not Found" page ⚠ [A9](#a9), the stage-naming
    ones a blank page [A5](#a5).
    A draft's panel offers no "Delete" on any stage entry, not even to
    the Journal Manager; a draft is deleted from the lists instead
    ([→ dashboard](U23-submissions-dashboard.md#bulk-delete),
    [→ My Submissions](U22-my-submissions.md)). <sup>n</sup>
<a id="author-manager"></a>
20. **A manager who is the submission's Author.** A Journal Manager or
    Editor can also be one of a submission's Authors, assigned to it only
    as its Author and not as one of its editors. Their other submissions
    open as for any manager; this one opens two ways (Actors):
    - 20a. From My Submissions it opens in the author's view, as for any
      Author, and so does the old author-dashboard address (Rule 2b).
    - 20b. By the dashboard address it opens in the editorial view. Every
      stage entry shows its editorial panels (a stage not yet reached hides
      them as Rule 16 says), never the no-access box of Rule 13, with the
      decision buttons an Editor finds there, "Add Reviewer" on a review
      round, and a "Participants" column without "Assign". The header
      carries "Library" and, where Rule 6 offers them, "Payments", "View" or
      "Preview" and a press's work-type control, but no "Activity Log". The
      side menu has no "Publication" group (Rule 9); a press still lists
      "Marketing". Once the submission is scheduled or published from
      Production, or on a preprint server declined, the panel opens with
      nothing selected (Rule 11). <sup>v4</sup> <sup>v5</sup>
    - 20c. That editorial view refuses them almost everywhere; "Add
      discussion", a participant's "Notify" and "Library" work.
      <sup>v18</sup>
      - *Files* {OJS OMP}: an "Error" dialog reading "You are not allowed
        to access these files." sits over every review round, "Copyediting"
        and "Production" the submission has reached, and a round's "Files
        for Review" lists nothing ⚠ [A12](#a12).
      - *Decisions*: every one ends on the access-denied page "You do not
        have permission to record this decision on this submission."
        ⚠ [A13](#a13).
      - *Publishing*: "Schedule For Publication", and "Post the preprint"
        on a preprint server, do nothing ⚠ [OPS6](#ops6).
      - *A review round's own tools* {OJS OMP}: "Add Reviewer" opens a
        window reading only "You don't currently have access to that stage
        of the workflow.", and "Upload" one reading "You are not allowed to
        add and edit these files.". The reviewer's row has no name, and the
        windows its menu opens read the same sentence as "Add Reviewer".
    - 20d. The older addresses of Rule 2a turn them away on this
      submission. <sup>r</sup>
<a id="no-editor"></a>
21. **A stage with no editor assigned.** When nobody is assigned to the
    submission in an editor role (every Editor's and Section Editor's
    row removed from "Participants"), each stage entry still opens, and
    its decision area depends on the reader:
    - 21a. A Journal Manager or Editor who is not assigned finds the
      stage's decision buttons as on any other submission ("Send To
      Production" and "Cancel Copyediting" on Copyediting; "Post the
      preprint" and "Decline Submission" on a preprint server's
      Production), and may record them
      ([→ who records a decision](U34-editorial-decision-recording.md#page)).
    - 21b. A Section Editor who reaches the stage only through another
      assignment (assigned to the submission as its Copyeditor) finds no
      decision button and no sentence in their place, with an editor
      assigned or without ⚠ [A16](#a16). On an active Production "Schedule
      For Publication" ("Post the preprint" on a preprint server) stands
      even so (Rule 16).
    <sup>[f-a16](#fn-a16)</sup> <sup>v12</sup>

## Side effects

- **On "Delete" confirmed.** The submission and everything attached to it
  are removed permanently. No email. The dashboard's side-menu counts
  follow within a few seconds
  (*[Submissions dashboard](U23-submissions-dashboard.md)*). <sup>n</sup>
- **On publishing and unpublishing** (done from the publication pages,
  *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*):
  the stage does not change; the bubble, the header button and the landing
  entry do, as Rule 18 describes. <sup>v1</sup> <sup>v2</sup>
- **On every other selection.** Opening stages and pages changes nothing;
  the address bar is updated (Rule 12). Choosing a version leaves the
  address as it is. <sup>v7</sup>

## Settings that modify behavior

- **Workflow > Submission > Metadata** (the journal's metadata options):
  "References" (citations, on by default) adds the "References" page (Rule
  10). Turning it off removes exactly that page, in the author's view too.
  No other metadata option adds or removes a page. Each option's own effect
  is its feature's (*Citations & references*,
  *[Publication metadata](U40-publication-metadata.md)*). <sup>v17</sup>
- **Public identifier plugins** {OJS OMP} (Settings > Website > Plugins):
  enabling one, the URN plugin for instance, and then, in the plugin's
  settings, ticking "Articles" under "Journal Content" ("Monographs" under
  "Press Content" on a press) adds the "Identifiers" page to the editorial
  roster; the page's contents are the *Identifiers* feature's. Disabling
  the plugin removes the page again on a journal but not on a press
  [OMP3](#omp3). A preprint server ships no such plugin. <sup>h</sup>
- **Submission payments** {OJS} (Settings > Distribution > Payments for
  enabling and the payment method; the journal's own "Payments" page,
  "Payment Types" tab, for the fee): the header gains the "Payments"
  dropdown, for every role in the editorial view, only once payments are
  enabled, a payment method is set up (for manual payment, its instructions
  filled in; for PayPal, its "Account Name") and the Article Processing
  Charge is above zero (*Payments & APCs*). The Author never sees it.
  <sup>f</sup>
- **Roles configuration**: each role group's stage set decides which stages
  that role can open (Actors). Changing a group's stages changes what its
  members see on every submission at once, in both directions, from their
  next open of the panel. On a preprint server, taking "Production" from
  Moderator or Author shuts its members out: the panel opens with "Error",
  "The current role does not have access to this operation.", Authors on
  their own preprints included. <sup>j</sup>
- **The app's stage roster** is fixed per application (four stages on a
  journal, five on a press, one on a preprint server) and is not a setting
  [OMP1](#omp1) [OPS1](#ops1).

## Cross-feature interactions

- *[Submissions dashboard](U23-submissions-dashboard.md#open-in-place)* and
  *[My Submissions](U22-my-submissions.md)*: the "View" actions that open
  this panel, the open-in-place mechanics of each list, and the lists'
  counts.
- *[Submission stage](U25-submission-stage.md)*, *[Review stage & rounds](U26-review-stage-and-rounds.md)*,
  *Copyediting stage*, *Production stage*: what each stage entry shows once
  it is open (panels, decision buttons, the author's reduced panel set),
  and where the "Delete" button is offered. Those specs point here for who
  may open the stage at all.
- *[Publication metadata](U40-publication-metadata.md)*, *[Contributors & affiliations](U41-contributors-and-affiliations.md)*,
  *Citations & references*, *Identifiers*, *JATS*, *Galleys*, *Issue
  management*, *Catalog management*: the contents of the publication pages
  this spec lists.
- *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*:
  the versions "All Versions" lists, "Create New Version", the right-hand
  publishing controls, and the publishing and unpublishing Rule 18 reads
  the results of.
- *Submission activity log & notes* and *Submission & Publisher Libraries*:
  the "Activity Log" and "Library" header buttons' windows.
- *Payments & APCs*: the journal's "Payments" header dropdown.
- *Editorial decision recording*: the decision buttons on each stage.
- *Stage participants*: assignment, the source of every non-manager's
  access here, and the "Participants" column that stays on a not-yet-reached
  stage (Rule 16).
- *[Discussions](U37-tasks-and-discussions.md)*: the discussion lists on
  the stage entries, and the preprint server's author's "Discussions" page.
- *Roles configuration*: the stage set of each role group.
- *[Login & sessions](U01-login-and-sessions.md)*: the access-denied page
  quoted in Rules 2–3.
- **The submissions service** (a note for spec maintainers: it has no
  screen of its own, and nothing here is testable). Every panel and page
  in this screen reads and writes the submission through one shared
  service, and this spec is where that service is recorded; the feature
  that drives each of its operations (submitting, deciding, editing the
  publication, managing contributors, publishing) describes that
  operation. <sup>o</sup>

## Canonical scenarios

Scenarios 1 to 11, 13, 18 and 19 run on the seeded journal with ready
accounts and scratch submissions; scenarios 12, 14 to 17, 20 and 21 run on a
scratch journal with throwaway accounts, and so do scenario 3's change to the
Copyeditor's stages, scenario 11's Editorial Board Member on a journal or
press and scenario 13's second submission. On a preprint server scenarios 6,
7, 8, 10 and 18 run on a scratch server with throwaway accounts too, and
every scratch server has a section with an abstract word limit (Rule 11). The
accounts, their passwords and the tooling recipe are in the footnote.
<sup>s</sup>

1. **Open a submission's workflow from the editorial dashboard**

   Given: Editor (on a preprint server, the Journal Manager), on the
   dashboard, with a freshly submitted article that has two contributors.

   - **"View" on the row**: press it: a panel opens over the list, and the
     address bar now contains the submission number (Rules 1, 12).
   - **The header**: shows the submission number, one underlined line with
     the first contributor's name followed by "et al.", as the list's row
     does, the full title, and the bubble "Submission"; the header
     offers "Activity Log" and "Library" and neither "View" nor "Preview"
     while the submission sits in Submission. On a preprint server, where
     a queued preprint sits in Production, the bubble reads "Production"
     and the header offers "Preview", "Activity Log" and "Library"
     [OPS1](#ops1) (Rules 4, 5, 6).
   - **The side menu**: a "Workflow" group listing "Submission", "Review",
     "Copyediting", "Production" (the first with a coloured stripe; on a
     preprint server "Production" only [OPS1](#ops1)) and a "Publication"
     group ("Preprint" on a preprint server) that lists its pages straight
     under the heading, "Title & Abstract" and "Contributors" first, and
     names no version (Rules 7, 9, 10).
   - **The main column**: headed "Workflow: Submission" ("Workflow:
     Production" on a preprint server) (Rule 7).
   - **A group's heading**: press "Workflow": the stages under it fold away
     and the main column stays as it was; press it again: they are back
     (Rule 7).
   - **Control**: press "Close": the list is back, the panel gone (Rule 1).

2. **Walk the stages of a submission in review** {OJS OMP}

   Given: Editor, with one submission in Review Round 1 and a second in
   Review Round 2, both on the dashboard.

   - **The landing entry**: open the Round 1 submission: the panel lands on
     "Review Round 1" under "Review" ("External Review" on a press), headed
     "Workflow: Review (Round 1)" ("Workflow: External Review (Round 1)" on
     a press), with a box headed "Round 1 Status"; the bubble reads "Review
     (Round 1)" ("External Review (Round 1)" on a press) (Rules 5, 8, 11,
     15c).
   - **"Submission"**: select it: the stage begins with "Current Submission
     Language: English", a read-out with no "Change" link, and the box
     reads "Status" / "The submission is currently in the Review stage."
     ("… in the External Review stage." on a press) above the stage's
     panels (Rules 14, 15b).
   - **"Copyediting"**: select it: the same language line, and the box
     reads "The Copyediting stage has not yet been initiated." with no
     panels below it; only the "Participants" list stays on the right
     (Rules 14, 15a, 16).
   - **"Production"**: select it: the same box naming Production, again
     with the "Participants" list alone: no panels and no "Schedule For
     Publication" button (Rules 15a, 16).
   - **A press's skipped Internal Review** {OMP}: for a monograph sent
     straight to External Review from the Submission stage (so that
     Internal Review was skipped), "Internal Review" reads "The Internal
     Review stage has not yet been initiated." with nothing below it, not
     even the "Participants" list (Rules 15a, 16).
   - **The Round 2 submission**: open it: the "Review" entry lists "Review
     Round 1", "Review Round 2" in that order, the panel lands on "Review
     Round 2", striped together with "Review", and "Review Round 1" reads
     "The submission has been advanced to the next round of review"
     (Rules 8, 11, 15c).
   - **Control**: on the Round 1 submission "Review Round 1" alone sits
     under "Review", and its box is headed "Round 1 Status", not "Status"
     (Rules 8, 15c).

   A preprint server has one stage and cannot run this scenario; scenario
   10 covers it.

3. **A stage outside the role's stage set** {OJS OMP}

   Given: Copyeditor, assigned to a submission in Review, with a second
   submission in Review to which nobody assigned them, and a Journal
   Manager.

   - **The landing entry**: open the assigned submission from the
     dashboard: the panel lands on "Review Round 1", and under the heading
     "Workflow: Review (Round 1)" ("Workflow: External Review (Round 1)" on
     a press) the main column is one box reading "You don't currently have
     access to that stage of the workflow." with nothing else (Rules 11,
     13).
   - **"Submission"**: select it: the same box under "Workflow: Submission"
     (Rule 13).
   - **Reload on "Submission"**: reload the page: the panel reopens on
     "Submission", the box still the whole answer, and the address keeps
     the entry (Rule 12).
   - **"Copyediting"**: select it: instead, the line "Current Submission
     Language: English" and the box "The Copyediting stage has not yet been
     initiated.", with the "Participants" list on the right (no "Assign"
     button) and no panels; "More Actions" on the Copyeditor's own name in
     that list offers "Notify" and nothing else (Rules 14, 15a, 16).
   - **The side menu**: lists the stages and no "Publication" group, heading
     included (Actors row 3; Rule 9).
   - **The other submission's dashboard address**: type the dashboard
     address of the submission nobody assigned them to: the panel opens
     with only the submission number in its header and an "Error" dialog
     on top reading "The current role does not have access to this
     operation." with an "OK" button; behind the shell the list shows its
     "Assigned to me" view (Rule 3).
   - **The other submission's older address**: type its
     `…/workflow/access/<number>`: "You don't currently have access to that
     stage of the workflow.", no panel (Rule 2a).
   - **"Review" added to the Copyeditor's stages**: the Journal Manager
     presses the "Review" box ("External Review" on a press) in the
     "Copyeditor" row of Settings › Users & Roles › "Roles" (the screen is
     *[Roles configuration](U54-roles-configuration.md)*'s); the
     Copyeditor opens the assigned submission again: the panel lands on
     "Review Round 1", which now begins with "Current Submission Language:
     English" and a box headed "Round 1 Status" above the round's panels;
     the box "You don't currently have access to that stage of the
     workflow." is gone, and the side menu now lists the "Publication" group
     (Settings, "Roles configuration"; Actors rows 2, 3; Rules 9, 11, 13,
     14, 15c).
   - **"Review" taken away again**: the Journal Manager presses the same
     box again; the Copyeditor opens the submission once more: the main
     column is again the one box "You don't currently have access to that
     stage of the workflow." (Settings, "Roles configuration"; Rule 13).
   - **Control**: an Editor on the assigned submission sees the review
     round's panels, and the "Publication" group with its pages (Rules 9,
     13).

   On a preprint server there is no Copyeditor role and no assistant with
   stage access by default, so the scenario has no analogue there;
   scenarios 11 and 21 cover the preprint server's assistant
   [OPS1](#ops1).

4. **The production-only pages** {OJS OMP}

   Given: Funding Coordinator, assigned to a submission in Review (a
   journal or press).

   - **The "Publication" group**: open the submission. On a journal the
     group lists "Title & Abstract", "Contributors", "Metadata",
     "References", "JATS XML", and no "Galleys", "Permissions & Disclosure"
     or "Issue". On a press it lists "Title & Abstract", "Contributors",
     "Chapters", "Metadata", "Publication Formats", "References", and no
     "Catalog Entry" or "Permissions & Disclosure" (Actors row 4; Rule 10).
   - **The header**: offers "Library" and no "Activity Log" (Actors row 7).
   - **"Title & Abstract"**: select it: the page opens under "Publication:
     Title & Abstract" with "Current Submission Language: English" and no
     "Change" link, under it "Status: Unscheduled", "Version: 1" and "All
     Versions", and no region of publishing controls on the right (Rules 9,
     17, 17a to 17c).
   - **Publishing from Review**: a Journal Manager opens the same
     submission's "Title & Abstract" and presses "Schedule For Publication"
     ("Publish" on a press). On a journal a window "Select an issue to
     schedule for publication" comes first: choose "Vol. 1 No. 2 (2014)" and
     save it. The last window says "The submission must be in the Copyediting
     or Production stages before it can be published."; close it: the bubble
     still reads "Review (Round 1)" ("External Review (Round 1)" on a press)
     (Rule 18d).
   - **Control**: the Journal Manager's "Publication" group lists the pages
     the Funding Coordinator's lacks as well; on "Title & Abstract" the
     language line carries "Change" and the right-hand region offers
     "Schedule For Publication" ("Publish" on a press) without "Preview", the
     submission being in Review (Rules 10, 17, 17d).

   On a preprint server the assistant role has no stage access, so the
   scenario has no analogue; a Moderator sees the full roster (scenario
   10) [OPS1](#ops1).

5. **Deep link and reload**

   Given: Editor (on a preprint server, the Journal Manager), with a
   freshly submitted article open in its panel.

   - **"Contributors"**: select it in the "Publication" group ("Preprint" on
     a preprint server), copy the address bar and open it in a new tab: the
     panel opens directly on "Publication: Contributors" ("Preprint:
     Contributors" on a preprint server) (Rule 12).
   - **Reload**: the same (Rule 12).
   - **An entry that does not exist**: the part of the address after the
     "?" names the submission and the selected entry; replace the entry's
     name with `nonsense` and open the address: the panel opens at
     its landing entry, headed "Workflow: Submission" ("Workflow:
     Production" on a preprint server), and the address is rewritten to
     that entry (Rules 11, 12).
   - **The browser's "Back"**: press "Close"; open your profile ("Edit
     Profile" under your initials in the header), then the editorial
     dashboard; in its side menu press the view "Assigned to me", then the
     view "Active submissions", and press "View" on the article's row; select
     "Contributors", then "Metadata", and press the browser's "Back" once:
     the panel is closed and the Profile page, visited before the dashboard,
     is back (Rule 12).
   - **Control**: open the article once more and press "Close": the address
     loses the submission and entry parts and the list is back (Rules 1,
     12).

6. **Typed addresses forward**

   Given: Editor (on a preprint server, the Journal Manager) and Author,
   with the Author's submitted article, a second Author's submitted article
   and a draft of the first Author's, each signed in on the journal.

   - **The editorial workflow address**: the Editor types the journal's
     `…/workflow/access/<number>` address for the submission: the
     editorial dashboard opens on "Assigned to me" with that submission's
     workflow panel open (Rule 2a).
   - **The dashboard address for a draft**: the Editor types the dashboard
     address of the draft: the panel opens, its bubble reading
     "Incomplete" on a journal or press (on a preprint server the bubble is
     not part of the check [OPS3](#ops3)) [A3](#a3) (Rules 2c, 5).
   - **The draft's "Preview"** {OPS}: press it in the draft's header: the
     preprint's public page opens in the same tab, carrying "This is a
     preview and has not been published." (Rule 6).
   - **The old author-dashboard address**: the Author types
     `…/authorDashboard/submission/<number>` for their own submission: My
     Submissions opens with the panel open (on a preprint server, on
     "Preprint: Title & Abstract") (Rules 2b, 11).
   - **The Author at the editorial addresses**: the Author types the
     `…/workflow/access/<number>` address and is turned away with a page
     reading "You don't currently have access to that stage of the
     workflow."; the Author types the submission's dashboard address and
     gets the access-denied page "The current role does not have access to
     this operation." and no panel (Rules 2a, 3).
   - **A stranger Author at the old author-dashboard address**: the second
     Author types `…/authorDashboard/submission/<number>` for the first
     Author's submission: the access-denied page reading "You don't
     currently have access to that stage of the workflow." (Rule 2b).
   - **Control**: the Editor types the author-dashboard address and gets
     "You do not currently have sufficient privileges to view the
     submission." (Rule 2b).

7. **The author's view**

   Given: Author, on My Submissions, with their own submission in
   Copyediting (a queued preprint on a preprint server) and a second
   Author's submitted article on the same journal; and an Editor (on a
   preprint server, the Journal Manager).

   - **"View" on the row**: press it: the header shows the Author's name
     alone on the contributors' line and offers "Library" and nothing else,
     and the bubble reads "Copyediting" ("Production" on a preprint server)
     (Rules 4, 5, 6).
   - **The "Workflow" group**: on a journal or press it lists every stage;
     select "Submission", "Review Round 1", "Copyediting" and "Production"
     in turn (on a press "Submission", "Internal Review", "External
     Review"'s "Review Round 1", "Copyediting" and "Production"): each
     begins with "Current Submission Language: English", none shows the
     box "You don't currently have access to that stage of the workflow.",
     and none has a "Participants" column (Rules 13, 14, 16).
   - **The "Publication" group** ("Preprint" on a preprint server): on a
     journal it lists "Title & Abstract", "Contributors", "Metadata",
     "References", "Galleys"; on a press "Title & Abstract", "Contributors",
     "Chapters", "Metadata", "Publication Formats", "References"; on a
     preprint server the journal's list with "Discussions" after it
     [OPS1](#ops1). It never lists "Identifiers", "JATS XML", "Permissions &
     Disclosure", "Issue", "Catalog Entry" or "Preprint entry" (Rules 9,
     10).
   - **"Title & Abstract"**: select it: no language line; the region reads
     "Status: Unscheduled" ("Unposted" on a preprint server), "Version: 1"
     and "All Versions" (followed by a "Relations" dropdown on a preprint
     server), and there is no region of publishing controls on the right
     (Rule 17).
   - **An entry copied from an Editor's address**: take the entry's name
     from the part after the "?" of the Editor's address while "Permissions
     & Disclosure" is selected, and add it to the Author's own My
     Submissions address for the same submission: the panel opens at the
     landing entry, "Workflow: Copyediting" ("Preprint: Title & Abstract"
     on a preprint server), and the address is rewritten to that entry
     (Rules 11, 12).
   - **The other Author's submission**: type the My Submissions address for
     the second Author's submission: the panel with only the submission
     number in its header and an "Error" dialog reading "The current role
     does not have access to this operation." with "OK", over My
     Submissions (Rule 3).
   - **Control**: the Editor opening the same submission sees "Activity
     Log" and "Preview" in the header and "Permissions & Disclosure" in
     the list; pressing "Preview" opens the submission's public page in
     the same tab, carrying "This is a preview and has not been
     published." (Rules 6, 10).

   On a preprint server the author's panel has no "Workflow" group and lands
   on "Preprint: Title & Abstract" [OPS1](#ops1).

8. **A published submission keeps its stage**

   Given: Journal Manager, assigned to none of them, with a submission
   published from Production, to which a Section Editor (on a preprint
   server, a Moderator) and, on a journal or press, a Layout Editor and a
   Copyeditor are assigned, a second one published from Copyediting
   {OJS OMP}, and a third in Production scheduled into an issue {OJS}.

   - **The published submission**: open it: the bubble reads "Published";
     the header offers "View", "Activity Log" and "Library" (on a press also
     the work-type control) and no button that moves the submission to
     another stage; "Production" is striped; the panel lands on
     "Publication: Title & Abstract" ("Preprint: Title & Abstract" on a
     preprint server), which shows no language line, "Status: Published"
     first, then "Version: 1", and on the right "Unpublish" and "Create New
     Version" ("Status: Posted" and "Unpost" on a preprint server) (Rules 5,
     6, 11, 17, 17f, 18a).
   - **"Production"**: select it: the box "Status" / "Submission
     published." stands above the stage's panels, and the stage still offers
     "Schedule For Publication" ("Post the preprint" on a preprint server)
     (Rules 15d, 16, 18a).
   - **"Review Round 1"** {OJS OMP}: select it: the box is headed "Status"
     and reads "The submission is currently in the Production stage." (Rule
     15b).
   - **The assigned Section Editor**: the Section Editor (on a preprint
     server, the Moderator) opens it: the header offers "View", "Activity
     Log" and "Library"; press "View": the submission's public page opens in
     the same tab (Rule 6; Actors rows 6, 7).
   - **The assigned Layout Editor** {OJS OMP}: the Layout Editor opens it:
     the header offers "View" and "Library" and no "Activity Log", and the
     "Publication" group lists the production-only pages too ("Issue" on a
     journal, "Catalog Entry" on a press) (Actors rows 3, 4, 7; Rule 10).
   - **The assigned Copyeditor** {OJS OMP}: the Copyeditor opens it: the
     panel shows its header and side menu, with no "Publication" group, no
     entry selected and nothing in the main column; select "Copyediting":
     the box reads "The submission is currently in the Production stage.";
     in the address replace the selected entry's name, after the "?", with
     `nonsense` and open it: again nothing is selected, and the address
     keeps `nonsense` (Actors row 3; Rules 9, 11, 12, 15b).
   - **"Unpublish"**: back as the Journal Manager, select "Title &
     Abstract", press "Unpublish" ("Unpost" on a preprint server) and
     confirm its dialog (the dialog is *[Publish, schedule &
     versions](U49-publish-schedule-and-versions.md)*'): the bubble reads
     "Production" and the header offers "Preview" in place of "View"; the
     page has its language line with "Change" again, "Status: Unscheduled"
     ("Unposted" on a preprint server), and on the right "Preview" and
     "Schedule For Publication" ("Publish" on a press, "Post" on a preprint
     server); "Production" no longer reads "Submission published."; close the
     panel and open the submission again: it lands on "Production" (Rules 11,
     17, 17a, 17d, 18c; Side effects).
   - **The submission published from Copyediting** {OJS OMP}: open it: the
     bubble reads "Published" and the header offers "View"; the panel lands
     on "Copyediting", striped, which shows no status box; "Production" reads
     "The Production stage has not yet been initiated."; on "Title &
     Abstract" press "Create New Version" and confirm with "Yes": the panel
     lands on "Copyediting" again (Rules 5, 6, 11, 17f, 18b).
   - **The scheduled submission** {OJS}: open it: the bubble reads
     "Scheduled", the header offers "Preview", and the panel lands on
     "Publication: Title & Abstract" with "Production" striped; the page
     reads "Status: Scheduled" and offers "Preview" and "Unschedule" on the
     right (Rules 5, 6, 11, 17a, 17e).
   - **Control**: before the "Unpublish" step, the published submission's
     Author opens it from My Submissions: the header offers "Library" and
     nothing else, and "Title & Abstract" reads "Status: Published"
     ("Status: Posted" on a preprint server) with neither "Unpublish"
     ("Unpost") nor "Create New Version" (Rules 6, 17).

App-specific:

9. **The press's five-stage menu** {OMP}

   Given: Press Editor, with a monograph in External Review Round 1.

   - **The "Workflow" group**: open the monograph: the group lists
     "Submission", "Internal Review", "External Review", "Copyediting",
     "Production", with "Review Round 1" under "External Review" and the
     main column headed "Workflow: External Review (Round 1)" (Rules 7,
     8).
   - **The "Marketing" group**: sits between "Workflow" and "Publication"
     (Rule 7).
   - **The "Publication" group**: lists "Title & Abstract",
     "Contributors", "Chapters", "Metadata", "Publication Formats",
     "References", "Catalog Entry", "Permissions & Disclosure", and no "JATS
     XML" [OMP1](#omp1) (Rule 10).
   - **Control**: a Funding Coordinator assigned to the same monograph
     still sees the "Marketing" group but not "Catalog Entry" or
     "Permissions & Disclosure" [OMP1](#omp1) (Rule 10).

10. **The single-stage preprint workflow** {OPS}

    Given: Moderator, assigned to a queued preprint and to a declined one.

    - **The queued preprint**: open it: the "Workflow" group lists
      "Production" only, striped; the main column is headed "Workflow:
      Production" and shows no status box (Rules 7, 15).
    - **The "Preprint" group**: ends with "Galleys", "Permissions &
      Disclosure", "Preprint entry", and never lists "Identifiers" (Rule
      10).
    - **"Title & Abstract"**: select it: "Current Submission Language:
      English" with "Change", under it "Status: Unposted", "Version: 1",
      "All Versions" and a "Relations" dropdown, and no region of publishing
      controls on the right (Rule 17).
    - **The declined preprint**: open it: the bubble reads "Declined" and
      the panel lands on "Preprint: Title & Abstract", not on "Production"
      [OPS2](#ops2) (Rules 5, 11).
    - **Control**: select "Production" on that declined preprint: the main
      column is headed "Workflow: Production" and offers the stage's own
      buttons, "Revert Decline" among them [OPS1](#ops1).

11. **Refused at every door** {OJS OMP OPS}

    Given: a Reviewer assigned to a submitted article, their review
    accepted {OJS OMP}, a Reader and an Editorial Board Member, each
    signed in on the journal.

    - **The Reviewer at the dashboard address** {OJS OMP}: type the
      submission's dashboard address: the access-denied page "The current
      role does not have access to this operation." and no panel
      (Rule 3).
    - **The Reviewer at the editorial workflow address** {OJS OMP}: type
      `…/workflow/access/<number>`: a page reading "You don't currently
      have access to that stage of the workflow." (Rule 2a).
    - **The Reviewer at the old author-dashboard address** {OJS OMP}: type
      `…/authorDashboard/submission/<number>`: "You do not currently have
      sufficient privileges to view the submission." (Rule 2b).
    - **The Reader at the three addresses**: type the same three
      addresses: the same three answers, in the same order (Rules 2a, 2b,
      3).
    - **The My Submissions address**: the Reader, and on a journal or press
      the Reviewer, types the submission's My Submissions address: the
      access-denied page "The current role does not have access to this
      operation." and no panel (Rule 3).
    - **The Editorial Board Member at the dashboard address**: type the
      submission's dashboard address: the panel opens with only the
      submission number in its header and an "Error" dialog reading "The
      current role does not have access to this operation." with "OK"
      (Actors, "Terms used below"; Rule 3) [OPS1](#ops1).
    - **The Editorial Board Member at the older addresses**:
      type `…/workflow/access/<number>`: "You don't currently have access
      to that stage of the workflow.", no panel; then
      `…/authorDashboard/submission/<number>`: "You do not currently have
      sufficient privileges to view the submission." (Rules 2a, 2b).
    - **Control**: an Editor (on a preprint server, the Preprint Server
      Manager) typing the submission's dashboard address gets the panel
      with the submission's header (Rule 2c).

    A preprint server has no Reviewer role, so only the Reader and the
    Editorial Board Member run there [OPS1](#ops1).

12. **A manager assigned in another role** {OJS OMP}

    Given: on a scratch journal, an account holding the Journal Manager,
    Layout Editor and Author roles, assigned as Layout Editor to a
    submission in Review Round 1, with a second submission in Review
    Round 1 to which they are not assigned, a third, freshly submitted
    by the account itself, to which they are assigned only as its Author,
    and a fourth, in Production, to which they are assigned as Layout
    Editor; and a Production editor, a second account, assigned as Production
    editor to the first submission and to nothing else.

    - **The landing entry**: open the assigned submission: the panel lands
      on "Review Round 1" and the main column is the one box "You don't
      currently have access to that stage of the workflow."; the side menu
      lists no "Publication" group (Actors rows 2, 3; Rules 9, 11, 13).
    - **"Submission" and "Copyediting"**: select each ("Internal Review"
      too on a press): the same box (Rule 13).
    - **"Production"**: select it: "Current Submission Language: English"
      and the box "The Production stage has not yet been initiated.", with
      the "Participants" list and no panels (Rules 14, 15a, 16).
    - **The header**: offers "Library" and no "Activity Log" (Actors
      row 7).
    - **Layout Editor of a submission in Production**: open the fourth
      submission: the panel lands on "Production", which shows its panels;
      select "Title & Abstract": "Current Submission Language: English" has
      no "Change" link, and there is no region of publishing controls on the
      right (Actors rows 2, 3; Rules 11, 17).
    - **Their own submission by the dashboard address**: type the
      dashboard address of the third submission: the panel opens in the
      editorial view on "Submission", which begins with "Current
      Submission Language: English" above the stage's panels, with a
      "Participants" column on the right that has no "Assign" button; the
      header offers "Library" (on a press also the work-type control) and
      no "Activity Log"; the side menu lists no "Publication" group, and a
      press still lists the "Marketing" group (Actors rows 1–3; Rules 9, 11,
      14, 20b).
    - **Their own submission's later stages**: select "Copyediting", then
      "Production": each begins with "Current Submission Language:
      English" and reads "The Copyediting stage has not yet been
      initiated." or "The Production stage has not yet been initiated.",
      with the "Participants" column and no panels, and neither shows the
      box "You don't currently have access to that stage of the workflow."
      (Rules 13, 15a, 16, 20b).
    - **Their own submission from My Submissions**: type the My
      Submissions address for the third submission: the panel opens in the
      author's view, its header offering "Library" and nothing else, and
      the "Publication" group lists its pages, "Title & Abstract" first;
      type `…/authorDashboard/submission/<number>` for
      it: My Submissions opens with the same author's view (Actors row 3;
      Rules 2b, 6, 9, 10, 20a).
    - **Their own submission's older addresses**: type
      `…/workflow/access/<number>` for the third submission, then every
      stage's address for it: `…/workflow/index/<number>/<stage number>`
      with 1, 3, 4 and 5 (1 to 5 on a press), and
      `…/workflow/submission/<number>`,
      `…/workflow/externalReview/<number>`,
      `…/workflow/editorial/<number>` and `…/workflow/production/<number>`
      (`…/workflow/internalReview/<number>` too on a press): each is
      turned away with the access-denied page reading "You don't
      currently have access to that stage of the workflow." (Rules 2a,
      20d).
    - **The Production editor on the first submission**: the Production
      editor opens it: the panel lands on "Review Round 1" and the main
      column is the one box "You don't currently have access to that
      stage of the workflow."; "Submission" ("Internal Review" too on a
      press) shows the same box; "Copyediting" and "Production" each
      begin with "Current Submission Language: English" and read "The
      Copyediting stage has not yet been initiated." or "The Production
      stage has not yet been initiated.", with the "Participants" list and
      no panels; the side menu lists no "Publication" group (Actors, "Terms
      used below" and rows 2, 3; Rules 9, 11, 13, 14, 15a, 16).
    - **The Production editor on the second submission**: the Production
      editor opens the submission nobody assigned it to: the header offers
      "Activity Log" and "Library"; "Submission", "Review Round 1",
      "Copyediting" and "Production" each open without the box "You don't
      currently have access to that stage of the workflow."; the
      "Publication" group lists the production-only pages too ("Issue" on a
      journal, "Catalog Entry" on a press), and "Title & Abstract" offers
      "Schedule For Publication" ("Publish" on a press) on the right (Actors,
      "Terms used below"; Rules 9, 10, 13, 17).
    - **Control**: the three-role account opens the second submission:
      "Submission", "Review Round 1", "Copyediting" and "Production" each
      open without the box, and the header offers "Activity Log" (Actors
      rows 2, 7). Its `…/workflow/access/<number>` and
      `…/workflow/index/<number>/5` addresses forward to the editorial
      dashboard, on its "Assigned to me" view, with its panel open (Rules
      2a, 20).

    A preprint server has no assistant role with a stage set, so the
    scenario has no analogue there [OPS1](#ops1).

13. **An assigned Section Editor's header and publication controls** {OJS OMP}

    Given: Section Editor, assigned to a submission in Production; and a
    second submission, in Copyediting, to which four people are assigned: a
    Section Editor whose assignment lacks the right to change the
    publication ("Permissions" unticked in the assignment's window), a
    Copyeditor whose assignment has it, an Editor limited to recommendations
    and, on a journal, a Guest Editor.

    - **The header**: open the submission: it offers "Preview", "Activity
      Log" and "Library" (Rule 6; Actors row 7).
    - **The stages**: select "Submission", "Review Round 1" ("External
      Review"'s round on a press), "Copyediting" and "Production" in turn:
      each begins with "Current Submission Language: English" and none
      shows the box "You don't currently have access to that stage of the
      workflow."; "Production" offers "Schedule For Publication" (Actors row
      2; Rules 13, 14, 16).
    - **"Title & Abstract"**: select it: "Current Submission Language:
      English" with "Change", under it "Status: Unscheduled", and no
      region of publishing controls on the right (Rule 17).
    - **The Section Editor without the right**: they open the second
      submission's "Title & Abstract": "Current Submission Language:
      English" has no "Change" link, and there is no region of publishing
      controls on the right (Rule 17).
    - **The Guest Editor** {OJS}: the same page: the language line without
      "Change", and no publishing controls (Rule 17).
    - **The Copyeditor with the right**: the same page: the language line
      with "Change", and no publishing controls (Rule 17).
    - **The Editor limited to recommendations**: the same page: the language
      line with "Change", and no publishing controls (Rule 17).
    - **Control**: a Journal Manager on the first submission gets, on "Title
      & Abstract", a right-hand region offering "Preview" and "Schedule For
      Publication" ("Publish" on a press) (Rules 17, 17d).

    On a preprint server the Moderator is this role's analogue; scenario
    10 covers it.

14. **Delete a submission and follow its stale addresses** {OJS OMP OPS}

    Given: Journal Manager, with an Author's submission declined at the
    Submission stage (a preprint declined at Production), the same
    Author's second, submitted article and an unfinished draft of theirs;
    on a journal, the published issue "Vol. 1 No. 2 (2014)".

    - **The declined submission**: open it: the bubble reads "Declined"
      and the panel lands on "Submission", striped (on a preprint server
      on "Preprint: Title & Abstract" [OPS2](#ops2); select "Production"
      there); note the address (Rules 5, 11, 12).
    - **Publishing it**: on "Title & Abstract" press "Schedule For
      Publication" ("Publish" on a press, "Post" on a preprint server); on a
      journal choose "Vol. 1 No. 2 (2014)" in "Select an issue to schedule
      for publication", which comes first, and save it. The last window says
      "A declined submission can not be published." and "The submission must
      be in the Copyediting or Production stages before it can be
      published."; on a preprint server it says only "A declined submission
      can not be posted."; close it: the bubble still reads "Declined" (Rule
      18d).
    - **"Delete", then "Cancel"**: on the stage that holds the decision
      buttons press "Delete" (where the button is offered is
      *[Submission stage](U25-submission-stage.md#delete)*'s rule): a
      dialog titled "Delete" reads "Are you sure you want to permanently
      delete this submission?" with "Confirm" and then "Cancel" in red;
      press "Cancel": the panel and the "Delete" button stay (Rule 19).
    - **"Delete", then "Confirm"**: the panel closes, the address loses
      the submission part, the list is back refreshed, the submission is
      gone from its "Declined" view, and within a few seconds the side
      menu's "Declined" count is one lower (Rule 19; Side effects).
    - **The author's mailbox**: no email has arrived (Side effects).
    - **The stale dashboard address**: type the address noted: the panel
      with only the submission number in its header and an "Error" dialog
      reading "Invalid submission." with "OK" (Rule 3).
    - **The Author's draft**: type the dashboard address of the Author's
      draft: the panel opens; select each entry of the "Workflow" group in
      turn ("Production" only on a preprint server): none offers
      "Delete", the button the declined submission's stage offered; the
      stage's decision buttons are left unpressed [A17](#a17) (Rules 2c,
      19).
    - **The Author at My Submissions**: the Author types the My Submissions
      address for the deleted submission: the same shell and "Error" /
      "Invalid submission." over My Submissions (Rule 3).
    - **Control**: the Author types the My Submissions address for their
      second submission: the panel opens with its header (Rule 2c).

15. **Submission payments in the header** {OJS}

    Given: a Journal Manager, a Copyeditor assigned to a submission in
    Copyediting, and that submission's Author, on a scratch journal with
    submission payments enabled, manual payment set up with its
    instructions filled in, and an Article Processing Charge of 50.

    - **The Journal Manager's header**: open the submission from the
      editorial dashboard: the header offers, left to right, "Payments",
      "Preview", "Activity Log" and "Library" (Rule 6; Settings,
      "Submission payments").
    - **The Copyeditor's header**: the Copyeditor opens the same
      submission: the header offers "Payments", "Preview" and "Library",
      and no "Activity Log" (Actors rows "Payments", "View" / "Preview"
      and "Activity Log").
    - **The Author's header**: the Author opens it from My Submissions:
      the header offers "Library" and nothing else, no "Payments" (Actors
      row "Payments"; Rule 6).
    - **Control**: on a second scratch journal set up the same way but
      with an Article Processing Charge of 0, the Journal Manager's header
      for a submission in Copyediting offers "Preview", "Activity Log" and
      "Library", and no "Payments" (Settings, "Submission payments").

    The "Payments" dropdown is a journal's alone (Actors), so a press and
    a preprint server have no analogue.

16. **The publication pages follow the metadata options**

    Given: a Journal Manager and an Author with the Author's submitted
    article, on a scratch journal whose metadata options (Workflow >
    Submission > Metadata) have "References" turned off and "Data
    Availability Statement" turned on.

    - **The Journal Manager's pages**: open the submission from the
      editorial dashboard: the "Publication" group ("Preprint" on a preprint
      server) lists, on a journal, "Title & Abstract", "Contributors",
      "Metadata", "JATS XML", "Galleys", "Permissions & Disclosure",
      "Issue"; on a press "Title & Abstract", "Contributors", "Chapters",
      "Metadata", "Publication Formats", "Catalog Entry", "Permissions &
      Disclosure"; on a preprint server "Title & Abstract", "Contributors",
      "Metadata", "Galleys", "Permissions & Disclosure", "Preprint entry". No
      "References" is among them, and the option turned on has added no page
      (Rule 10; Settings, "Workflow > Submission > Metadata").
    - **The Author's view**: the Author opens the submission from My
      Submissions: the group lists no "References" either (Rule 10).
    - **Control**: on the seeded journal, whose metadata options are the
      install defaults, the Journal Manager's group for a submitted article
      lists "References" (Settings, "Workflow > Submission > Metadata"; Rule
      10).

17. **A submission with no editor assigned**

    Given: a Journal Manager assigned to neither of two submissions in
    Copyediting (two queued preprints on a preprint server), and a
    Section Editor (on a preprint server, a Moderator) assigned to the
    second as its editor and, on a journal or press, to the first only
    as its Copyeditor, so that no editor is assigned to the first.

    - **The Journal Manager on the first submission**: open it from the
      editorial dashboard: the panel lands on "Copyediting" ("Production"
      on a preprint server), which offers the decision buttons "Send To
      Production" and "Cancel Copyediting" ("Post the preprint" and "Decline
      Submission" on a preprint server) (Rules 11, 21, 21a).
    - **The Section Editor on the first submission** {OJS OMP}: the
      Section Editor opens it from the editorial dashboard: the panel
      lands on "Copyediting", which offers no decision button, neither
      "Send To Production" nor "Cancel Copyediting", where the Journal
      Manager found both [A16](#a16) (Rules 11, 21b).
    - **Control**: the Journal Manager opens the second submission, which
      has its editor: "Copyediting" ("Production" on a preprint server)
      offers the same two buttons (Rule 21a).

18. **Two versions of a published submission**

    Given: Journal Manager and Author, with the Author's submission
    published from Production, and a second submission of theirs in
    Production, not published.

    - **"Create New Version"**: the Journal Manager opens the published
      submission, selects "Contributors", presses "Create New Version" and
      confirms with "Yes": the panel lands on "Publication: Title & Abstract"
      ("Preprint: Title & Abstract" on a preprint server) of the new version:
      no language line, "Status: Unpublished", "Version: 2", and on the right
      "Preview" and "Publish" ("Post" on a preprint server) and no "Create
      New Version"; the bubble still reads "Published" (Rules 5, 17, 17a,
      17b, 17d, 17f).
    - **"All Versions"**: change the title to "Second version title" and save
      the page: the header shows the new title; press "All Versions": it
      lists "Version 1:" with the date it was published, then "Version 2:
      Unpublished"; choose Version 1: the page reads "Status: Published"
      ("Posted" on a preprint server) and "Version: 1", offers "Unpublish"
      ("Unpost") and no "Create New Version", and the header shows the first
      title again (Rules 4, 17a, 17b, 17c, 17f).
    - **Reload on Version 1**: reload the page: it shows "Version: 2" (Rule
      12).
    - **The Author's "All Versions"**: the Author opens the submission from My
      Submissions and selects "Title & Abstract": it reads "Version: 2";
      choose Version 1: it reads "Version: 1"; neither has publishing
      controls on the right (Rules 17, 17c; Actors row 10).
    - **No version published any more**: the Journal Manager chooses Version
      1, presses "Unpublish" ("Unpost") and confirms its dialog: Version 1
      reads "Status: Unpublished"; choose Version 2: "Status: Unscheduled"
      ("Unposted" on a preprint server), with "Preview" and "Schedule For
      Publication" ("Publish" on a press, "Post" on a preprint server) on the
      right and still no language line; the bubble reads "Production" (Rules
      17, 17a, 17d, 18c).
    - **Control**: the second submission's "Title & Abstract" has its
      language line with "Change", reads "Status: Unscheduled" ("Unposted")
      and "Version: 1", and its "All Versions" lists one version (Rules 17,
      17a to 17c).

19. **A scheduled submission moved to another stage and back** {OJS OMP}

    Given: Journal Manager, with one submission scheduled from Copyediting
    (into an issue not yet published on a journal, for a future date on a
    press) and a second one in Copyediting, not scheduled.

    - **"Send To Production"**: open the scheduled submission: it lands on
      "Copyediting", its bubble reading "Scheduled"; press "Send To
      Production": its decision page opens; go to its last step and press
      "Record Decision". Open the submission again: "Production" is striped,
      the bubble still reads "Scheduled", and "Title & Abstract" offers
      "Unschedule" on the right (Rules 5, 7, 11, 17e, 18f).
    - **"Back To Copyediting"**: on "Production" press it and record it the
      same way; open the submission again: "Copyediting" is striped, the
      bubble still reads "Scheduled", and "Title & Abstract" still offers
      "Unschedule" (Rules 5, 7, 17e, 18f).
    - **Control**: press "Send To Production" on the second submission and
      record it the same way; open it again: "Production" is striped, the
      bubble reads "Production", and "Title & Abstract" offers "Schedule For
      Publication" ("Publish" on a press) and no "Unschedule" (Rules 5, 7,
      17d).

20. **A manager's own submissions in review and declined**

    Given: on a scratch journal, an account holding the Journal Manager,
    Layout Editor and Author roles, with a submission of their own in Review
    Round 1 {OJS OMP} and a declined submission of their own (declined at
    the Submission stage; a preprint at Production), assigned to both only as
    their Author, and a declined submission of another Author's, assigned to
    it as Layout Editor {OJS OMP}; and a second account, a Production editor
    (on a preprint server, another Preprint Server Manager), assigned to none
    of them.

    - **Their own round** {OJS OMP}: the first account types the dashboard
      address of the submission in review: the panel lands on "Review Round
      1" and shows the round's panels; "OK" closes the "Error" dialog over
      them, here and whenever it comes back [A12](#a12), and the decision
      buttons are left unpressed [A13](#a13) (Rules 11, 20b).
    - **What works there** {OJS OMP}: press "Add discussion", then "Notify"
      under "More Actions" on a participant's name, then "Library" in the
      header: each opens its own window (Rule 20c).
    - **Their own declined submission**: type its dashboard address: the
      panel lands on "Submission", which offers no "Delete"; on a preprint
      server the panel opens with no entry selected, nothing in the main
      column and no "Preprint" group: select "Production", which offers no
      "Delete". The decision button there is left unpressed [A13](#a13)
      (Actors row 9; Rules 9, 11, 20b).
    - **Layout Editor of a declined submission** {OJS OMP}: open the other
      Author's declined submission: the panel lands on "Submission" with the
      one box "You don't currently have access to that stage of the
      workflow." and no "Delete" (Actors row 9; Rule 13).
    - **Control**: the second account opens the same declined submissions:
      "Submission" ("Production" on a preprint server) of each offers "Revert
      Decline" and "Delete" (Actors, "Terms used below" and row 9; Rule 19).

21. **A preprint server's roles and their "Production" box** {OPS}

    Given: on a scratch preprint server, a Preprint Server Manager, a
    Moderator, an Editorial Board Member and an Author, with the Author's
    queued preprint, to which the Moderator and the Editorial Board Member
    are assigned.

    - **The Editorial Board Member by default**: type the preprint's
      dashboard address: the panel shows only the submission number in its
      header, under an "Error" dialog reading "The current role does not have
      access to this operation." (Actors, "Terms used below"; Rule 3)
      [OPS1](#ops1).
    - **"Production" given to the Editorial Board Member**: the Preprint
      Server Manager presses the "Production" box in the "Editorial Board
      Member" row of Settings › Users & Roles › "Roles" (the screen is
      *[Roles configuration](U54-roles-configuration.md)*'s); the Editorial
      Board Member types the address again: the panel lands on "Workflow:
      Production", which offers "Post the preprint"; the header offers
      "Preview" and "Library" and no "Activity Log"; the "Preprint" group
      lists "Galleys", "Permissions & Disclosure" and "Preprint entry"
      (Settings, "Roles configuration"; Actors rows 3, 4, 6, 7; Rules 10, 11,
      16) [OPS1](#ops1).
    - **"Production" taken from the Moderator**: the Preprint Server Manager
      presses the "Production" box in the "Moderator" row; the Moderator opens
      the preprint by its dashboard address: the panel opens under an "Error"
      dialog reading "The current role does not have access to this
      operation." (Settings, "Roles configuration").
    - **"Production" taken from the Author**: the Preprint Server Manager
      presses the "Production" box in the "Author" row; the Author opens their
      own preprint by its My Submissions address: the same "Error" dialog
      (Settings, "Roles configuration").
    - **Control**: the Preprint Server Manager presses both boxes again: the
      Moderator's next open lands on "Workflow: Production" and the Author's
      on "Preprint: Title & Abstract", with no dialog (Settings, "Roles
      configuration"; Rule 11).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a submission declined in review landing on the round it was declined
    in (Rule 11): scenario 14 declines at the Submission stage
  - an "Error" dialog over the author's view when a Journal Manager or
    Editor who also holds Author opens another author's submission in
    Review by the old author-dashboard address or the My Submissions
    address (Rules 2b, 3) {OJS OMP}: only a typed or old address reaches it
  - a preprint server turning away the older addresses for Submission,
    Review and Copyediting with "A workflow stage was not specified."
    (Rule 2d): a typed address, or the "Tasks" entry of a new preprint
    that needs a moderator (*Notifications center*)
  - the stage-numbered address with no or an unknown stage number
    answering "A workflow stage was not specified.", and the editorial
    workflow address with no number a bare "404 Not Found" (Rule 2d):
    only a hand-typed address reaches them
  - an identifier plugin adding "Identifiers" to a journal's editorial
    roster, and removing it again once disabled (Settings; Rule 10): few
    journals run one; the press's case is OMP3's below
  - the "Payments" button on a journal whose payment method is PayPal, set
    up with its "Account Name" (Settings, "Submission payments") {OJS}: a
    journal chooses its method once; scenario 15 has manual payment
- **Nothing new to test**:
  - an unassigned Section Editor at the doors (Actors rows 1–2): refused
    as scenario 3's Copyeditor is for the submission nobody assigned them
    to
  - the app's stage roster, fixed per application (Settings): scenarios
    1, 9 and 10 list each app's stages
  - a press's work-type control reading "Edited Volume" on an edited
    volume (Rule 6): a wording variant of the "Monograph" control the
    scenarios read
  - the other readers without a "Publication" group on a submission
    published or scheduled from Production, a Funding Coordinator, a
    Section Editor whose role lacks Production and a manager assigned in
    such a role or only as its Author among them (Rules 9, 11, 20b): the
    empty panel scenario 8's Copyeditor gets, and scenario 20's manager on a
    declined preprint
  - a manager assigned to a submission as its Copyeditor finding the
    "Publication" group without the production-only pages (Actors row 4):
    the roster scenario 4's Funding Coordinator reads, and scenario 12
    shows a manager following the role they are assigned in
  - the Site Administrator's publishing controls (Rule 17): one who holds
    Journal Manager gets the Journal Manager's screen, scenario 13's control
  - a Moderator assigned without the right to change the publication (Rule
    17) {OPS}: the language line scenario 13's Section Editor gets
- **Register carries it**:
  - A1 (a stage-naming address forwarding to the usual landing entry,
    not the named stage; Rule 2a)
  - A3 (the stage-naming addresses refusing an incomplete submission that
    the dashboard address opens, and four of the draft's publication
    pages refusing the Journal Manager with an "Error" dialog; Rules 2a, 2c;
    scenario 6 marks it)
  - A4 (the typed address giving a manager who also reviews the submission
    no stage panels and a header without contributors; Actors row 2, Rule
    4)
  - A5 (a stage-naming address typed with no submission number, or with a
    deleted submission's, showing a blank page; Rules 2d, 19)
  - A6 (the review stage's own entry: a past round's status, "Add
    Reviewer", "Upload" and "Upload/Select Files" that fail, a press's
    "Internal Review" entry without "Participants", the page it was
    pressed from left on screen or nothing in the author's view; on a stage
    the submission has left, the "advanced … was accepted" sentence after a
    single round; Rules 8a, 8b, 15b)
  - A8 (a Site Administrator without Journal Manager in the journal: a
    header with nothing below it for a submission not assigned to them
    with Section Editor left, the empty panel and "Error" dialog with
    Reader left; Rule 3)
  - A9 (an old-shape address to a deleted submission showing a bare "404
    Not Found"; Rule 19)
  - A11 (raw codes on a preprint server for the "Preprint" heading, the
    Author's "Discussions" entry, the status line and the "Post" and
    "Unpost" buttons with the interface in French; Rule 7)
  - A12 (an "Error" dialog over the review rounds, "Copyediting" and
    "Production" for a manager who is the submission's Author; Rule 20c;
    scenario 20 marks it)
  - A13 (decision buttons offered to a manager who is the submission's
    Author, and the decision refused; with it, on a review round, "Add
    Reviewer", "Upload" and the reviewer's menu refused and the reviewer's
    row without a name; Rule 20c; scenario 20 marks it)
  - A16 (no decision button and no sentence for a Section Editor assigned
    only in another role; Rule 21b; scenario 17 marks it)
  - A17 (a draft's panel offering the stage's decision buttons and
    refusing each decision with an "Error" dialog; Rule 2c; scenario 14
    marks it)
  - A18 (the panel at 400 % browser zoom, and at 200 % under a long title,
    showing its header and nothing below it; Rule 1)
  - A19 (the "Refreshing data" spinner going out before the page shows
    the new data; Rule 4)
  - A20 (the publication page left staying on screen, editable, under the
    new page's heading until that page has loaded, and a date typed there
    lost; Rule 17)
  - OMP3 (a press keeping "Identifiers" after the plugin is turned off;
    Settings)
  - OPS2 (a preprint declined at Production landing on "Title &
    Abstract"; Rule 11; scenario 10 marks it)
  - OPS3 (a preprint server's draft bubble reading "Production"; Rule 5;
    scenario 6 marks it)
  - OPS4 (a preprint server's author opening their own draft to an
    "Error" dialog over the panel; Rule 2c)
  - OPS6 ("Post the preprint", and "Schedule For Publication" on a journal
    or press, doing nothing for a manager who is the submission's Author;
    Rule 20c)
  - Rule 18e, which records its fault itself, with no entry here (a
    published submission's stage still offering decisions, each refused at
    "Record Decision") {OJS OMP}
- **Owned by another feature**:
  - "Confirm" on a submission somebody else has deleted, or after the
    person's manager role was ended (Rule 19; *Submission stage*, scenario
    6)
  - changing the submission language, choosing a version and creating
    one (Actors row 10; *Publication metadata*, *Publish, schedule &
    versions*)
  - text typed on a publication page and not saved, lost without a question
    when another version is chosen (Rule 17c; *Publication metadata*)
  - the issue chosen in "Select an issue to schedule for publication"
    staying on the submission when the publishing is then refused (Rule 18d;
    *Publish, schedule & versions*) {OJS}
  - "Cancel Copyediting" recorded on a scheduled submission (Rule 18f;
    *Copyediting stage*) {OJS OMP}
  - the form under a journal's "Payments" button, "Publication Fee"
    (Fields; *Payments & APCs*) {OJS}
  - "OK" leaving the empty shell open behind the "Error" dialog (Rule 3;
    *Submission stage*)
  - an Author deleting their own drafts with "Delete Incomplete
    Submissions" (Rule 19; *My Submissions*)
  - the "Delete" button withheld from an assigned Section Editor on a
    declined submission (Actors row 9; *Submission stage*, scenario 6)
  - "Title & Abstract" of a preprint whose section was never given an
    abstract word limit opening under an "Error" dialog (Rule 11;
    *Publication metadata*) {OPS}
  - an Author refused the deletion of their own unfinished preprint (Rule
    19; *My Submissions*) {OPS}
  - the contents of the stages and pages, the header windows, the
    decision buttons, the participants, the lists' "View" actions and
    their counts (Cross-feature; *Submission stage*, *Review stage &
    rounds*, *Publication metadata*, *Publish, schedule & versions*,
    *Submissions dashboard*, *My Submissions*)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-02), unreviewed unless an
entry notes otherwise; the team settles them on spec review. The summary is
sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A5](#a5) | A workflow stage address typed without a submission number, or with an unknown one, shows a blank page | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | Pressing "Review" in the workflow's side menu opens a page with no round: wrong status, no reviewers, "Add Reviewer" refused | 🐞 | medium · crash: script | issues (claude), 2026-11-19 — re-verified |
| [A9](#a9) | A dead link to an article, a preprint or a page, or an old workflow link to a deleted submission, shows a bare "404 Not Found" page | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | In French a preprint server's workflow shows raw codes for its "Preprint" heading, the Author's "Discussions" entry, the status line and the "Post" and "Unpost" buttons | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | A manager who is the submission's Author gets an "Error" dialog, "You are not allowed to access these files.", over its review, Copyediting and Production | 🐞 | low | issues (claude), 2026-12-28 — re-verified |
| [A13](#a13) | A manager who is the submission's Author is offered its decision buttons, and the decision is then refused | 🐞 | low | issues (claude), 2026-12-28 — re-verified |
| [A18](#a18) | At 400 % browser zoom, and at 200 % under a long title, the workflow panel shows only its header: the side menu, the page and the stage's buttons cannot be reached | 🐞 | user-visible | — |
| [A19](#a19) | After an action the workflow header's "Refreshing data" spinner goes out while the page still shows the old data | 🐞 | user-visible | — |
| [A20](#a20) | On a slow connection the publication page just left stays on screen, editable, under the new page's heading, and what is typed there is lost | 🐞 | user-visible | — |
| [OMP3](#omp3) | On a press, disabling the URN plugin leaves URNs on public book pages and an empty "Identifiers" workflow page | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [OPS3](#ops3) | A preprint server labels an unfinished submission "Production", not "Incomplete", in the lists and the workflow header | 🐞 | low | issues (claude), 2026-11-19 — re-verified |
| [OPS6](#ops6) | "Post the preprint" does nothing for a manager who is the preprint's Author | 🐞 | low | issues (claude), 2026-12-28 — re-verified |
| [A1](#a1) | A bookmarked stage address opens the workflow at its usual landing entry, not at the stage the address names | ❓ | minor | — |
| [A3](#a3) | An incomplete submission's workflow opens by the dashboard address but is refused by the stage-naming address and on four of its pages | ❓ | latent | — |
| [A4](#a4) | The dashboard tells a manager who also reviews a submission why it is closed to them; its typed address opens a workflow with every stage marked inaccessible | ❓ | latent | claim check (claude), 2026-12-23 — narrowed to the typed address |
| [A8](#a8) | A Site Administrator without Journal Manager in the journal gets a submission not assigned to them as a header with nothing below it (Section Editor or an assistant role left) or as an "Error" dialog under a dashboard headed "undefined (1)" (Reader left) | ❓ | latent · crash: script | claim check (claude), 2026-12-23 — corrected: with Section Editor left only assigned submissions open |
| [A16](#a16) | A Section Editor assigned to a submission only in another role finds no decision buttons and no word on why | ❓ | minor | regression check (claude), 2026-12-03 |
| [A17](#a17) | A draft's panel offers the stage's decision buttons, and every decision is then refused with an "Error" window | ❓ | minor | — |
| [OPS2](#ops2) | A declined preprint's workflow lands on "Title & Abstract", not on the stage holding "Revert Decline" | ❓ | minor | — |
| [OPS4](#ops4) | A preprint server's author opening their own draft's panel gets an "Error" dialog over an otherwise open panel | ❓ | minor | — |
| [OMP1](#omp1) | A press adds an Internal Review stage, a Marketing group and Chapters / Publication Formats pages, none described here | ✅ | — | — |
| [OPS1](#ops1) | A preprint server has one stage, no assistant with stage access by default, and an author's view without a "Workflow" group | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — Stage addresses forget the stage** · ❓ · minor.
The stage-naming addresses of Rule 2a check that the reader may open the
named stage and then forward to the workflow, which opens at its usual
landing entry (Rule 11). An editor following an old "Copyediting" bookmark
on a submission in review lands on the review round; an address naming a
stage the submission has not reached is accepted and lands the same way.
Expected, from the address: the named stage. On a preprint server, with one
stage, the two cannot be told apart.
Question: should the forward carry the requested stage into the panel?
Lean: yes; the address still names one, and the check already spends the
effort to validate it.
Basis: probe, 2026-12-23. <sup>[f-a1](#fn-a1)</sup>

<a id="a3"></a>
**A3 — Two doors, two answers for an incomplete submission** · ❓ · latent.
A Journal Manager who opens an incomplete submission's workflow by the
dashboard address, or by the plain editorial workflow address, gets the
panel (and can, for instance, assign a participant there). The same manager
typing the stage-naming address of Rule 2a is refused with "Workflow access
for incomplete submission is restricted.". Inside the panel four of the
draft's publication pages, "Title & Abstract", "Metadata", "References"
and "Permissions & Disclosure", refuse the manager the same way: each
opens under an "Error" dialog with that sentence and stays empty after
"OK". The other pages open with their content. The panel is reachable;
the restriction guards the oldest door, those four pages and the
decisions the panel's buttons would record [A17](#a17).
Question: is workflow access to a draft intended (in which case the older
address should forward too) or not (in which case the other doors should
refuse as well)? Lean: intended; the *Submission wizard* relies on it to
let a manager assign an editor to a draft. The preprint server's author
runs into the same question from the other side [OPS4](#ops4).
Basis: probe, 2026-12-23. <sup>[f-a3](#fn-a3)</sup>

<a id="a4"></a>
**A4 — A reviewing manager gets a workflow with nothing open** · ❓ · latent.
While a Journal Manager or Editor is asked to review a submission, from
the invitation on and after the review is in, their manager rights on it
are set aside; once they decline the request they have them back. The
dashboard says so. "Assigned to me" does not list the submission;
"Active submissions" lists it without "View" and with "You cannot access
this submission as a Journal Manager since you are the reviewer. To view
it, go to "Review Assignments"" (an Editor reads the same words).
The typed address says nothing and opens a shell of the usual screen: the
header lacks the contributors' line and "Activity Log" but keeps the other
buttons Rule 6 gives, every stage entry shows "You don't currently have
access to that stage of the workflow.", and the side menu has no
"Publication" group; on a submission scheduled or published from
Production no entry is selected at all (Rule 11).
Question: should the typed address give the dashboard's notice too? Lean:
yes; the reason is already written, and the shell gives none.
Basis: probe, 2026-12-23. <sup>[f-a4](#fn-a4)</sup> <sup>v4</sup> <sup>v5</sup>

<a id="a5"></a>
**A5 — A workflow stage address typed without a submission number, or with an unknown one, shows a blank page** · 🐞 · low · crash: server.
The app fails on the server when someone opens an address that names
a workflow stage (Submission, Review, Copyediting, Production; older
addresses that still forward to a submission's workflow) without a
submission number, or with the number of a submission that does not
exist. The page is entirely blank: no title, no message, and the
browser stays on the address. Until a 2024 change that keeps unfinished
submissions out of the workflow, the same address answered "404 Not
Found".

Two things reach it: an address typed or cut short by hand, and a link
to a submission deleted since, such as a bookmark or a link in an email
sent while it existed. Such a link could show no more than "404 Not
Found", so nothing is lost; the user opens the dashboard instead.

An editor and an author get the same page, for every stage's address.
Basis: probe, 2026-12-23. <sup>[f-a5](#fn-a5)</sup>

<a id="a6"></a>
**A6 — Pressing "Review" in the workflow's side menu opens a page with no round: wrong status, no reviewers, "Add Reviewer" refused** · 🐞 · medium · crash: script.
Pressing the stage's name in the workflow's side menu opens a review
page with no round selected, and in the author's view the page's
script fails in the browser. The stage's name is the side-menu entry the
review rounds are listed under: "Review" on a journal, "Internal
Review" or "External Review" on a press.

The editor sees a "Status" box reading "The submission has been
advanced to the next round of review" while Round 1 is the only round
and still active. There are no decision buttons, "Reviewers" reads "No
Items" although reviewers are assigned, and "Add Reviewer" opens a
window reading only "Invalid review round.". So do "Upload" beside
"Revisions Uploaded", whose window is titled "Upload Review File", and
"Upload/Select Files", whose window is titled "Current Review Files For
Round undefined". The files listed download, and "Add discussion" works.

The author sees the heading change to "Workflow: Review" over the page
the stage's name was pressed from, which stays as it was: the round's
page, or a later stage's "The Production stage has not yet been
initiated." box; after a reload the heading stands over an empty page.

Nothing on the screen shows the script error. The page opens for every
submission with a review round, and only when someone presses the
stage's name.

Re-checked: claim check (claude), 2026-09-28 — was ❓ (which of the two
the entry should do); a defect either way, since its "Add Reviewer" and the
author's page script fail.
Basis: probe, 2026-12-23. <sup>[f-a6](#fn-a6)</sup> <sup>v16</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 saw two more controls refused on the page behind the stage's name, for the editor on a journal and a press: "Upload" beside "Revisions Uploaded" and "Upload/Select Files" (its window titled "Current Review Files For Round undefined") each open a window reading only "Invalid review round."; the report's Summary, steps and title name "Add Reviewer" alone (2026-12-23)

<a id="a8"></a>
**A8 — A Site Administrator without Journal Manager opens only the submissions assigned to them, or none** · ❓ · latent · crash: script.
A journal enrols the Site Administrator who creates it as Journal Manager
and keeps an account's last role, so a Site Administrator with no role
in a journal does not occur. One whose Journal Manager role there
has been ended gets two different answers at the dashboard's address
(Rule 3). Left with Section Editor, they open the submissions assigned to
them as any Section Editor does. For any other submission the panel opens
with its header, whose buttons lack "Activity Log", and nothing below it:
no side menu, no page, no "Delete" and no message, because the page's own
script fails. Left with an assistant role alone, such as Copyeditor, they
get the same for a submission not assigned to them. Left with Reader, the
address opens the empty panel, only the submission number in its header,
with an "Error" dialog reading "The current role does not have access to
this operation.", whichever stage's entry the address names. Behind it the
dashboard is headed "undefined (1)": no view name, and the count of the
submissions it lists, one nobody assigned them to included. Expected: one
answer in words, whichever role they keep, and a heading in words.
Question: should the Site Administrator role open a journal's workflows
without Journal Manager there? Lean: yes; the dashboard admits them by
that role and then does not open the submission.
Basis: probe, 2026-12-23. <sup>[f-a8](#fn-a8)</sup> <sup>v13</sup>

<a id="a9"></a>
**A9 — A dead link to an article, a preprint or a page, or an old workflow link to a deleted submission, shows a bare "404 Not Found" page** · 🐞 · low.
Someone who follows such a link to something the site no longer has gets a
page that reads only "404 Not Found". It has none of the site's header
or menus, no explanation and no link, so the only way on is the
browser's back button.

A reader meets it on a dead link to an article, a preprint or one of their
files, to an announcement or a category, on an unknown page, and on the
address of a journal the site does not have. A dead link to a press's book
or a journal's issue does better: inside the site's own header and menus it
sends a visitor to Login and shows a signed-in manager an access-denied page
("An invalid published submission was specified.", "Invalid issue
requested!"). An editor or author meets it on an older workflow link to a
submission that has since been deleted. The dashboard's link to the same
submission does better: it opens the dashboard and says "Invalid
submission." in a dialog. Nothing is lost either way, but the bare page
looks as if the site had broken.

Older workflow links are in bookmarks, in email sent before the upgrade to
3.5, and behind the "Tasks" entry "A new article has been submitted to which
an editor needs to be assigned." ("A new monograph has been submitted to
which an editor needs to be assigned." on a press, "A new preprint has been
submitted to which a moderator needs to be assigned." on a preprint server),
which goes when the submission is deleted. For a deleted submission, the
older addresses that name a workflow stage show a blank page instead, a
separate fault.

The blank page is [A5](#a5)'s finding.
Basis: probe, 2026-12-23. <sup>[f-a9](#fn-a9)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 narrowed the reach and corrected one sentence: a dead link to a press's book or its file, or to a journal's issue, gives a visitor Login and a signed-in manager an access-denied page, not the bare 404, so the title's "Any dead link" is too wide; and older workflow links do not survive "only in bookmarks and in email sent before the upgrade to 3.5": the "Tasks" entry for a submission that needs an editor opens a stage-naming one (`SubmissionNotificationManager`), though the entry goes with the submission; the report's Cause (`PKPApplication::execute()`, `SubmissionRequiredPolicy`) is not touched (2026-12-23)

<a id="a11"></a>
**A11 — In French a preprint server's workflow shows raw codes for its heading, status and buttons** · 🐞 · low.
On a preprint server with the interface in French (Canada), parts of the
workflow screen read raw codes where French words belong, for the
Preprint Server Manager, the Moderator and the Author (the two buttons for
the manager alone):
- the "Preprint" group heading and every page heading read
  "##submission.publication##" ("##submission.publication## : Titre et
  résumé");
- the Author's "Discussions" page reads
  "##submission.queries.production##";
- the status line reads "Statut : ##publication.status.unscheduled##" or
  "##publication.status.published##", and an only version that is not posted
  reads the first code in the "All Versions" list too;
- the buttons "Post" and "Unpost" read "##publication.publish##" and
  "##publication.unpublish##".

Expected: French words, as the frame's group and stage names and its
"Close" control show ("Flux des travaux", "Production", "Fermer"); the
English screen shows none of these codes. The codes on the pages below
this frame are their features'
([Publication metadata](U40-publication-metadata.md#ops3) OPS3,
[Publish, schedule & versions](U49-publish-schedule-and-versions.md#a10) A10),
and why a missing French text shows as a code at all is
[Languages & locales](U57-languages-and-locales.md), its Rule 21a.

It is reported with
[Publish, schedule & versions A10](U49-publish-schedule-and-versions.md#a10).
Basis: probe, 2026-12-23. <sup>[f-a11](#fn-a11)</sup> <sup>v15</sup>

<a id="a12"></a>
**A12 — A manager who is the submission's Author gets an "Error" dialog over its review, Copyediting and Production** · 🐞 · low.
On a journal or press, a Journal Manager or Editor who is one of a
submission's Authors, assigned to it only as such, opens it by the
dashboard address (Rule 20). The panel opens with its editorial panels,
and an "Error" dialog reading "You are not allowed to access these
files." with an "OK" button sits on top of it. It comes back on every
load and on every press of the review stage, any of its rounds (a past or
declined one, and a press's Internal Review, included), and "Copyediting"
and "Production" once the submission has reached them, a published or
scheduled one included; not on "Submission" or a stage not reached. "OK"
closes it and the panel stays usable, but a round's "Files for Review"
reads "No Items" where an Editor sees the round's file. Expected: either
the author's view, or editorial panels that do not ask for files the
reader may not open.
Basis: probe, 2026-12-23. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — A manager who is the submission's Author is offered its decision buttons, and the decision is then refused** · 🐞 · low.
On their own submission, opened by the dashboard address (Rule 20), a
Journal Manager or Editor assigned to it only as its Author finds the
decision buttons an Editor finds, on every stage: on a review round
"Request Revisions", "Accept Submission", "Create New Review Round",
"Cancel Review Round" and "Decline Submission". On a journal's review
round, or a press's External Review round, "Request Revisions" opens its
window ("Require New Review Round", "Next") as it does for an Editor,
and "Next" ends on the access-denied page "You do not have permission
to record this decision on this submission.". Every other decision
button, on every stage and on a preprint server ("Decline Submission",
"Revert Decline"), goes straight to the same page; nothing is recorded.
A Journal Manager assigned to a submission as its Copyeditor meets the
same refusal on Copyediting ([→ that finding](U32-copyediting-stage.md#a14)).
Expected: no decision buttons for a reader the decision is refused to, or
the author's view. "Schedule For Publication", and "Post the preprint" on
a preprint server, fail differently for the same reader [OPS6](#ops6).
Basis: probe, 2026-12-23. <sup>[f-a13](#fn-a13)</sup>

<a id="a16"></a>
**A16 — A Section Editor assigned to a submission only in another role finds no decision buttons and no word on why** · ❓ · minor.
A Section Editor who is assigned to a submission only in another role
(as its Copyeditor, say) opens a stage of that role. The decision area is
empty, whether or not an editor is assigned to the submission: no
decision button, and no sentence in its place. Up to 3.3 the stage said
"Assign an editor to enable the editorial decisions for this stage." to a
manager or Section Editor while no editor was assigned. Since 3.4 a
manager who is not assigned gets the decision buttons instead and may
record them (Rule 21a), which leaves the sentence to this rare reader,
and nothing shows it on this screen any more, though most languages'
files still hold it.
Question: should the stage tell a reader with an editor's role why
it offers no decision, or should the unused sentence go? Lean: let the
sentence go. The manager, the usual reader of this state, can decide
without an assignment, and the Section Editor's case needs a role the
default roles do not combine.
Basis: probe, 2026-12-23. <sup>[f-a16](#fn-a16)</sup> <sup>v12</sup>

<a id="a17"></a>
**A17 — A draft's panel offers decision buttons, then refuses every decision** · ❓ · minor.
A Journal Manager who opens an author's unfinished draft by its
dashboard address (Rule 2c) finds the decision buttons a submitted
submission shows on its stage:
- a journal: "Send for Review", "Accept and Skip Review", "Decline
  Submission";
- a press: "Send to External Review", "Accept and Skip Review",
  "Decline Submission", "Send to Internal Review";
- a preprint server: "Post the preprint", "Decline Submission".

The Editor, the Production editor, an assigned Section Editor and the Site
Administrator find the same buttons, and so does a manager on a draft of
their own. Each decision's page opens, and its "Record Decision" brings up
an "Error" window reading "Workflow access for incomplete submission is
restricted." with "OK". The decision page stays on its last step and nothing
is recorded: the bubble still reads "Incomplete" ("Production" on a preprint
server) and the panel offers the same buttons. "Post the preprint" opens the
draft's "Title & Abstract" page instead, under the same "Error" window.
Expected: a draft's panel offers no decision the app then refuses.
Question: should a draft's panel offer decision buttons? Lean: no;
hide them until the author finishes the submission, whichever way
[A3](#a3) is settled.
Basis: probe, 2026-12-23. <sup>[f-a17](#fn-a17)</sup> <sup>v14</sup>

<a id="a18"></a>
**A18 — At 400 % browser zoom, and at 200 % under a long title, the workflow panel shows only its header** · 🐞 · user-visible.
At 400 % browser zoom (a 1280-pixel window laid out 320 pixels wide
and 256 high) the workflow panel opens over the page, 298 pixels wide,
but its header (the number, the contributors' line, the title, the
stage bubble and the header buttons) takes the whole height of the
window. The area below the header, which holds the side menu, the page
heading and the stage's buttons, is 0 pixels tall: none of it comes
into view, and neither the mouse wheel nor scrolling the page moves
it.

The header buttons stand in one row that runs past the panel's right
edge, further on a press, whose work-type control adds to it. Under a
short title only the first button ("View", "Preview" or "Activity Log")
shows whole, and moving keyboard focus to the last one does not bring it
into view; under a title of 200 characters none shows. The Author's
panel, whose header holds "Library" alone, fits the width but has the
same 0-pixel area below the header, and loses "Library" too under the
200-character title.

The header grows with the title, so lower zooms are not safe either. At
200 % (640 by 512 pixels) the area below the header of a published
submission is, for the Journal Manager:

| Title | Journal, preprint server | Press |
|-------|--------------------------|-------|
| a few words | 195 pixels or more | 191 pixels at most |
| 50 characters | 195 pixels | 0 |
| 140 characters | 55 pixels | 0 |
| 200 characters | 0 | 0 |

The Author's keeps 171 pixels or more. At 150 % titles of up to 140
characters leave 282 pixels or more.

Someone who needs a zoom of 400 % cannot work in a submission's workflow at
all, and at 200 % the title decides. Expected: the panel fits 320 pixels and
scrolls down only, the side menu, the page and the header buttons included.
Basis: probe, 2026-12-23. <sup>[f-a18](#fn-a18)</sup> <sup>v20</sup>

<a id="a19"></a>
**A19 — The "Refreshing data" spinner goes out while the page still shows the old data** · 🐞 · user-visible.
After an action the workflow panel reloads the submission, the version
being shown and the page's own lists, all at once. The "Refreshing data"
spinner beside the submission number goes out as soon as the first of
them has loaded. On a stage page that can be a file list, so the spinner
is out while the submission and the version are both still loading. Until
they have loaded, the page still shows the old data, and nothing says so.
The slower the connection, the longer that lasts.

For example, on the "Galleys" page of a journal or preprint server a
Journal Manager opens a remote galley's "Edit", unticks "This galley will
be available at a separate website.", presses "Save" and closes the upload
window that follows with "Cancel". Until the version has loaded, the
galley's row menu still offers only "Edit" and "Delete"; after that it
offers "Change File" too. Expected: the spinner stays until the page shows
the new data.
Since: 2024-12-09 (3.5.0) · Basis: probe, 2026-12-23. <sup>[f-a19](#fn-a19)</sup>

<a id="a20"></a>
**A20 — The publication page just left stays on screen, editable, under the new page's heading, and what is typed there is lost** · 🐞 · user-visible.
On a slow connection, a Journal Manager who has saved a date on "Issue"
("Catalog Entry" on a press, "Preprint entry" on a preprint server) and
presses "Title & Abstract" sees the heading change at once, but the boxes
of the page just left stay under it, and can be typed in, until "Title &
Abstract" has loaded. Only the header's "Refreshing data" spinner shows
that a page is still loading.

Going back before then loses work. The manager presses "Issue" again and
types another date in "Date Published" ("Date Posted" on a preprint
server). When the page has loaded, the box is back at the saved date.
"Save" then stores that old date and shows "Saved"; no message says that
the typed one is gone. Expected: the boxes of the page just left go as soon
as another page is pressed.
Basis: probe, 2026-12-28. <sup>[f-a20](#fn-a20)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — The press's extra stages, group and pages** · ✅ · intended divergence.
A press's "Workflow" group lists five stages, adding "Internal Review"
before "External Review". Its menu carries a third group, "Marketing"
("Audience", "Representatives", "Publication Dates"), listed for every
editorial role that opens the panel, assigned assistants included, and
absent from the author's view; and its "Publication" group lists
"Chapters" and "Publication Formats" in both views. All of these are present on a press by
default and belong to *Internal Review stage*, *Chapters & work type*,
*Publication formats & proof terms* and [ONIX metadata & export](U74-onix-metadata-export.md) {OMP};
this spec records only that the entries are there. Everything else in this
spec applies to a press unchanged.
Basis: probe, 2026-12-23. <sup>q</sup>

<a id="omp3"></a>
**OMP3 — On a press, disabling the URN plugin leaves URNs on public book pages and an empty "Identifiers" workflow page** · 🐞 · medium.
On a press, disabling the URN plugin does not fully turn it off. A
book's workflow keeps listing the "Identifiers" page, which now opens
with nothing under its heading but, on a published book, "Warning: This
version has been published. Editing it may impact the published
content.", and the public book page keeps showing
the URN of every publication format that was given one. On a journal,
disabling the plugin removes the "Identifiers" page.

A chapter's, a publication format's and a file's windows keep their
"Identifiers" tab too. A chapter's and a format's show the stored URN with
"Clear". A file's shows its URN as if it had never been assigned. Ticking
"Assign the URN to this file" and pressing "Save", or doing the same for a
format after "Clear", assigns nothing: the reopened tab offers the box
again.

Readers go on seeing identifiers the press has switched off, and nothing
tells the press.

It takes a press that used the URN plugin and then disabled it. The
workflow page stays when "Monographs" was ticked in the plugin's
settings; a URN stays on the book page when a publication format had
one stored. "Clear" on the format's "Identifiers" tab takes that URN off
the book page.
Basis: probe, 2026-12-23 and 2026-12-30. <sup>[f-omp3](#fn-omp3)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 found a way round and one more text: with the plugin disabled the publication format's window keeps its "Identifiers" tab with the stored URN, "Clear" and "Save", where the report says "none found for the book page"; and on a published book the empty "Identifiers" page still shows "Warning: This version has been published. Editing it may impact the published content."; the report's Cause (`lazy-load` in the press's `version.xml`) is not touched (2026-12-23); the 3.5 drive of 2026-12-30 found more that stays with the plugin disabled: a chapter's and a file's "Identifiers" tabs, beside the format's; ticking the box "Assign the URN to this file", or the format's after "Clear", and saving assigns nothing; and the empty "Identifiers" page stays only while "Monographs" is ticked in the saved settings, not with "Publication Formats" alone; the Cause is not touched (2026-12-30)

### OPS

<a id="ops1"></a>
**OPS1 — One stage, no assistant access by default, and an author's view without a "Workflow" group** · ✅ · intended divergence.
A preprint server's workflow has a single stage, Production, so its
"Workflow" group lists that entry alone and the status box never says a
stage has not been initiated. The older addresses naming Submission, Review
or Copyediting are turned away there with "A workflow stage was not
specified." (Rule 2d). By default no assistant reaches the workflow: the
Editorial Board Member, the server's only assistant role, has no stage set.
Its editorial dashboard lists a queued preprint it is assigned to, with
"View" ([→ dashboard](U23-submissions-dashboard.md#scope)), but "View" and
the typed dashboard address both end on the empty panel and "Error" dialog
of Rule 3. Once the role's "Production" box is ticked on the Roles
screen, an assigned one opens the workflow, the "Preprint" group and its
production-only pages included. The author's view drops the "Workflow" group
entirely: the author's panel opens on "Preprint: Title & Abstract" and the
"Preprint" group ends with a "Discussions" page, which is where the author's
discussions live on a preprint server
(*[Discussions](U37-tasks-and-discussions.md)*). A journal's or press's
author reaches discussions through the stage entries instead.
Basis: probe, 2026-12-23 and 2026-12-30. <sup>p</sup> <sup>v19</sup>

<a id="ops2"></a>
**OPS2 — A declined preprint lands on its metadata** · ❓ · minor.
Opening a declined preprint's workflow lands on "Preprint: Title &
Abstract", with "Production" striped but not selected. The "Revert Decline"
button sits on the "Production" entry, one click away. On a journal a
declined submission lands on the stage that holds the decision (Rule 11),
because a journal never declines at Production.
Question: should a declined preprint land on "Production"? Lean: yes; the
landing rule treats "no longer queued at Production" as "published or
scheduled" and forgets "declined".
Basis: probe, 2026-12-23. <sup>[f-ops2](#fn-ops2)</sup>

<a id="ops3"></a>
**OPS3 — A preprint server labels an unfinished submission "Production", not "Incomplete", in the lists and the workflow header** · 🐞 · low.
On a preprint server, a submission its author began and never finished
is labelled "Production", in the production colour. A submitted
preprint that is not yet posted carries the same label, so the two
cannot be told apart by it. The label shows in the Stage column
of the author's My Submissions and of the editorial dashboard, and in
the bubble under the title of the workflow panel. A journal or press
labels such a submission "Incomplete".

No work is lost: the row still offers "Complete submission" and the
wizard reopens from it. That button is the only thing that tells a
draft from a submitted preprint in a list, and the workflow panel's
header gives no sign at all.

The list side is *[My Submissions](U22-my-submissions.md#ops1)*' finding.
Basis: probe, 2026-12-23. <sup>[f-ops3](#fn-ops3)</sup>

<a id="ops4"></a>
**OPS4 — An author's draft opens with an error on top** · ❓ · minor.
On a preprint server the Author who opens their own unfinished draft's
panel (by its My Submissions address, or an old author-dashboard link) gets
the panel, landing on "Preprint: Title & Abstract", with an "Error" dialog
over it reading "Workflow access for incomplete submission is restricted."
and an "OK" button; after "OK" the panel stays open on the same, empty
page. On a journal or press the same author's draft opens on the
Submission stage without the dialog, but its "Title & Abstract" page
raises the same "Error" dialog when pressed. The list itself never offers
"View" for a draft, so only a typed or old address reaches this.
Question: the same as [A3](#a3), asked for the author: should a draft's
panel open at all? Lean: refuse the draft cleanly at the door on every app,
or let it open without the error; the half-open panel is the worst of the
three.
Basis: probe, 2026-12-23. <sup>[f-ops4](#fn-ops4)</sup>

<a id="ops6"></a>
**OPS6 — "Post the preprint" does nothing for a manager who is the preprint's Author** · 🐞 · low.
On a preprint server, a Preprint Server Manager who is one of a
preprint's Authors, assigned to it only as such, opens it by the
dashboard address (Rule 20) and finds "Post the preprint" and "Decline
Submission" on the "Production" entry. Pressing "Post the preprint"
changes nothing: no window, no notice, and the panel stays on
"Production". For a Preprint Server Manager who is not the preprint's
Author the same press opens the preprint's "Title & Abstract" page,
where posting starts; this reader's side menu has no "Preprint" group
(Rule 9), so there is no page to open. Expected: no "Post the
preprint" for a reader who cannot post, or a press that leads
somewhere. On a journal or press the same reader's "Schedule For
Publication" on an active Production does nothing either, and on every
app their decision buttons end on a refusal [A13](#a13).
Basis: probe, 2026-12-23. <sup>[f-ops6](#fn-ops6)</sup> <sup>v18</sup>

### Retired

<a id="a2"></a>
**A2 — An empty "Publication" group** · ✅ · retired. Not on this version.

<a id="a7"></a>
**A7 — Skipped stages show no status after a direct publish** · ✅ · retired. Not on this version.

<a id="a10"></a>
**A10 — A disabled "Done" in the "Select submission stage" list** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — An editor limited to recommendations is offered "Return to Workflow" on a published submission, and "Confirm" is refused** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — An editor assigned to a returned submission is refused "Return to Done"** · ✅ · retired. Not on this version.

<a id="omp2"></a>
**OMP2 — "Media" is not production-gated on a press** · ✅ · retired. Not on this version.

<a id="ops5"></a>
**OPS5 — A draft's panel offers "Post the preprint", then refuses it** · ✅ · retired. Duplicate of A17.

<a id="ops7"></a>
**OPS7 — A draft's "Preview" opens a bare "404 Not Found" page** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-23: OJS
`b1c1313f99` and OMP `b753518463` (both lib/ui-library `0f33b2fca9`), OPS
`16a531add7` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`eb51e78f65`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. The body and the register
were driven line by line on this version on 2026-12-23, on OJS, OMP and OPS
(each claim in the apps that have its surface), twice, on scratch contexts;
the two runs agree. The notes v1 to v20 and every "Live-probed 2026-12-23 on
this version" record that drive. Its scripts are kept as `K1/k1.js` to
`K6/k6.js` and `SW19/sw19.js` in
`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/`; a note names
its script by the folder (K2). The drive also read `main`'s kept
`shared/playwright/checks/U24/I1218/i1218.js`, run on this version. Unless a note names this version, the older
probes it dates were driven on the apps' development line; they stay as the
history of the claim.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-23 on this version (K2, K4; Rules 5, 6, 7, 11, 15b, 15d, 18a; Actors row ""View" / "Preview""): a submission published from Production, seeded and published on the screen alike, read "Published"; header "View", "Activity Log", "Library" (OMP also the work-type control) and nothing that moves the stage; "Production" striped; landing on "Title & Abstract"; "Production" with "Submission published." and "Schedule For Publication" (OPS "Post the preprint"); each earlier stage and last round "The submission is currently in the Production stage."; the activity log "The submission was published." (OPS "posted") and no line about a stage. The assigned Section Editor / Moderator had the same header, the Layout Editor "View", "Library", the Copyeditor of a submission published from Copyediting "View". Code: notes e, f, k, m.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-23 on this version (K2, K4; Rules 6, 17a, 18c, Side effects): after "Unpublish" (OPS "Unpost") of the only version the bubble named the stage at once ("Production", or "Copyediting" for one published from there), "Preview" stood in place of "View", "Submission published." was gone, the language line was back with "Change", "Status: Unscheduled" (OPS "Unposted"), and the reopened panel landed on the stage's entry; the log gained "The submission was unpublished." (OPS "unposted"). "Unschedule" ended the same way. Code: notes f, k, l, m; `WorkflowPublicationVersionControl.vue` says "Unscheduled" for a queued version that is the submission's current one.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-23 on this version (K2, K3, K4; Rules 5, 11, 15, 18b; OJS, OMP): published from Copyediting: "Published", "View", landing on "Copyediting", striped, no status box; "Production" "The Production stage has not yet been initiated."; earlier stages name Copyediting. Scheduled from Copyediting: "Scheduled", "Preview", the same landing and boxes. Code: notes e, f, i, k.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-23 on this version (K3; Rules 9, 20b; Actors row "See the "Publication" group"; A4): no "Publication" heading for the Copyeditor in Submission, Review and Production nor once scheduled or published from Production, there in Copyediting and once scheduled or published from it; the Funding Coordinator has the group in Submission and Review alone, the Layout Editor and Proofreader in Production, scheduled and published alone; a Section Editor without Production and a Copyeditor given it followed their boxes on the Roles screen. Managers (OJS, OMP): assigned as Layout Editor, no group on a submission in Review; assigned as Copyeditor, none in Review, Production or published, and in Copyediting the group without the production-only pages; a Production editor assigned as such, none in Review, unassigned the whole group; a manager reviewing the submission, none. A manager or Editor who is only its Author, none by the dashboard address (OPS the manager too), the author's roster from My Submissions; "Marketing" stayed listed on OMP. Not tried: a manager assigned as Section Editor. Code: notes h, j.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-23 on this version (K3, K5; Rules 11, 12, 20b; A4): header and side menu, no heading, an empty main column, no entry in the address, no script error, the same after a reload, "Close" working, on a submission scheduled or published from Production, for the assigned Copyeditor and Funding Coordinator, a Section Editor whose role lacks Production, a manager assigned as Copyeditor, a manager and an Editor who are only its Author, and a manager and an Editor reviewing it (OJS, OMP); on OPS for the manager who is only the Author of a declined, a scheduled and a posted preprint. On such a submission an address naming a page the menu does not list, or a nonsense entry, opened nothing and was kept as typed (Copyeditor and manager-author, OJS and OMP; manager-author, OPS). Code: note i.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-23 on this version (K3; Rule 10; Actors row "See the production-only pages"): the rosters of Rule 10 in their order, straight under the heading, on the three apps; the Funding Coordinator in Review and the Copyeditor in Copyediting without the production-only pages, the Layout Editor in Production and a Copyeditor whose role was given Production with all of them, a Section Editor without Production in Copyediting with none; the Author "Galleys" on OJS and OPS. With the URN plugin's "Articles" / "Monographs" ticked, "Identifiers" stood after "References", for the manager and the Copyeditor, never the Author. Code: note h.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-23 on this version (K3, K4; Rules 9, 12, 17a to 17c, Side effects, the Actors row on versions): with version 1 published and version 2 not, "Status: Unpublished", "Version: 2", "All Versions" with "Version 1: 2026-12-23" and "Version 2: Unpublished"; choosing version 1 changed the page and the header's title and contributors and left the address alone; the choice held on other pages and stage entries; a reload and a reopening showed version 2; the side menu named no version; no write request was sent. Every editorial role that reaches a publication page, and the Author, could choose. With version 2 and then version 1 unpublished: "Unscheduled" (OPS "Unposted") on version 2, "Unpublished" on version 1, on the page and in the list, and on OJS "Schedule For Publication" on both. A title typed on version 2 and not saved was gone after "All Versions" › "Version 1", with no dialog and no browser question. Code: notes h, i, l. Live-probed 2027-01-01 on this version (OPS, two runs; kept script `shared/playwright/checks/U21/I0101/i0101.js`, part `versions`), "All Versions" on a preprint server: one version not posted "Version 1: Unposted"; posted, "Version 1: 2027-01-01"; with a second, "Version 2: Unpublished"; the first then unposted, "Version 1: Unpublished" and "Version 2: Unposted". "Scheduled" was not looked for there.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-23 on this version (K1, K4; Rule 17f, the Production editor in "Terms used below"): "Create New Version" beside "Unpublish" / "Unpost" on the newest version when that is published, for the Journal Manager, Editor, Production editor (assigned to nothing, and assigned) and the Site Administrator; on no version while the newest is unpublished or scheduled; never in the side menu; none for the Section Editor / Moderator, the assistant roles and the Author. Its dialog: "Are you sure you want to create a new version?", "Yes", "No". Pressed on "Contributors", "Yes" ended on "Title & Abstract" of version 2; for a submission published from Copyediting on "Copyediting" (OJS, OMP). Code: note l.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-23 on this version (K4; Rules 17d, 17e and who gets the right region): "Schedule For Publication" / "Publish" / "Post" in every stage and when declined, "Preview" before it in Copyediting and Production and always on OPS; a scheduled version (OJS by an issue not yet published, OMP and OPS by a future "Date Published") "Preview", "Unschedule"; OJS version 2 beside a published one "Preview", "Publish". With the region: Journal Manager, Editor and Production editor, assigned and not, and `admin` holding Journal Manager. Without it: an Editor assigned as "recommend only", a manager assigned as Layout Editor, the Section Editor / Moderator with and without the metadata right, the Guest Editor, every assistant role that reaches the page, the Author. Code: note l.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-23 on this version (K4; Rule 18d): from Submission, Review and, on a press, Internal Review, the last window, titled "Schedule For Publication" on a press too, began "The following requirements must be met before this can be published." and gave the stage's sentence, with "Close" alone. On OJS with no issue chosen "Select an issue to schedule for publication" came first ("Save" without one: "The issue for this publication could not be found."); the issue saved was on the "Issue" page after a reload, stage and status were unchanged, and the next press went straight to the last window. Declined: the added sentence on OJS and OMP; on OPS, whose window is "Post the preprint", "A declined submission can not be posted." alone. Code: note m.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-23 on this version (K2; Rule 16): on an unreached Copyediting or Production the box and "Participants" alone, for the manager, the Section Editor and each assistant role that opens the stage; no "Participants" for the Author; nothing but the box on a press's unreached Internal Review. "Schedule For Publication" on an active Production, a published one included, for the manager, Editor, Section Editor, Layout Editor, Proofreader, Designer, Indexer and a Section Editor assigned as Layout Editor; OPS "Post the preprint" on queued, declined and posted preprints, manager and Moderator. "More Actions" on a participant's name: "Notify" alone for the Layout Editor, Copyeditor and Funding Coordinator; "Edit", "Notify", "Login As", "Remove" for the manager; "Edit", "Notify", "Remove" for the Section Editor. Code: note k.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-23 on this version (K5; Rule 21, A16): with no editor assigned (seeded so, and after the Section Editor's row was removed on the screen) the Journal Manager, Editor and Site Administrator found the buttons they find on a submission with an editor, at every stage; recorded: "Send To Production" and "Cancel Copyediting" (OJS, OMP), "Decline Submission" (OPS). A Section Editor assigned as Funding Coordinator (Submission, Review) or Copyeditor (Copyediting) found no button and no sentence, as Layout Editor on an active Production "Schedule For Publication" alone, and every one of these screens read the same with a Section Editor also assigned. On OPS the Moderator assigned as Editorial Board Member, that role given "Production", found "Post the preprint" alone. Code: notes f-a16, k.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-23 on this version (K1; Rule 3, "Terms used below", A8): `admin`'s Journal Manager role ended in a scratch context. With Reader left: heading "undefined (N)", N the submissions listed, and the number-only panel under "Error", at the landing entry, two stage entries and a publication page, and through the plain and stage-numbered older addresses. With Section Editor left (OMP Series editor, OPS Moderator): "Assigned to me" listed the one assigned submission, which opened with "Activity Log" and its pages and without publishing controls; one not assigned opened with number, contributors, title, bubble and "Library" (OPS also "Preview", "View" once published, OMP the work-type control) and nothing below, at every entry, in review, published and declined alike. The last role could not be ended: "You cannot remove the role. At least one role must be assigned to the user.". A journal, press and server created on the Administration pages enrolled their creator as manager. Live-probed 2026-12-30 on this version (A8; OJS, OMP, OPS, two runs each; `admin`'s Journal Manager enrolment ended in the database on a scratch context): with Copyeditor left (OPS Editorial Board Member) and `admin` not assigned to the submission, `dashboard/editorial?workflowSubmissionId={id}` opened the header with number, contributors, title, bubble and "Library" (OPS also "Preview", OMP the work-type control), no "Activity Log", nothing below and no dialog, in front of "Assigned to me (0)"; the page's script failed each time: `TypeError: object is not iterable (cannot read property Symbol(Symbol.iterator))`, no request answering an error. With no role left: "Error" / "The current role does not have access to this operation." over "undefined (1)", as with Reader. Kept script `lines/stable-3_5_0/shared/playwright/checks/U42-stable-3_5_0/K1/k1.js`, `PART=admin`. Code: note f-a8.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-23 on this version (K5, `i1218.js`; A17): the button lists of A17, no "Schedule For Publication" on a journal's draft; each decision opened its page ("Decline Submission" with one step, the others "Continue" first) and "Record Decision" ended on the "Error" window, nothing stored, bubble and buttons as before; OPS "Post the preprint" opened "Preprint: Title & Abstract" under the same window. The same buttons for the Editor, the Production editor, the assigned Section Editor / Moderator, `admin` and a manager on a draft of their own. Code: note f-a17. The draft's pages (Rule 2c) are note f-a3.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-23 on this version (K2, K6; Rule 7, A11; the interface in French (Canada)): on OPS the codes A11 lists, for the manager, the Moderator and the Author, on a queued, scheduled, declined, posted and two-version preprint, the two buttons for the manager alone; "Programmer la publication" for "Post the preprint". A new version beside a posted one read "Non publié-e". Texts French lacks beyond A11's list: note f-a11. No code in a journal's frame. Group headings (Rule 7; the manager and the Author): each folded and unfolded its entries, the page stayed, a reload unfolded them.

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-23 on this version (K2; Rules 8a, 8b, A6): the symptoms A6 lists, from a round, from "Submission", from an unreached "Production" and by the entry's address, on OJS "Review" and OMP "External Review" and "Internal Review"; with a different file in each of two rounds "Files for Review" listed both; the script error for the Author (once per press, twice on a typed address), none for the Editor. Code: note f-a6.

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-23 on this version (K3; Settings, "Workflow > Submission > Metadata"): with every other option on (OMP "Thema Subjects" and "Categories" included) no page was added; "References" off removed that page alone, for the manager and the Author; "do not request" kept it; on again brought it back. Code: note h.

<a id="fn-v18"></a>
**v18** — Live-probed 2026-12-23 on this version (K5; Rule 20c, A12, A13, OPS6): a manager (OJS, OMP also an Editor) who is only the Author, by the dashboard address. "Schedule For Publication" (OJS, OMP) and "Post the preprint" (OPS, on a queued, a posted and a declined preprint) opened no window and no notice, sent no request and left the panel on "Production". On a review round (OJS, OMP) "Add Reviewer" read only "You don't currently have access to that stage of the workflow."; "Upload" opened "Upload Review File" with "You are not allowed to add and edit these files."; the reviewer's row had no name, and "Review Details", "Email Reviewer", "Edit", "Cancel Reviewer", "History" and "Editorial Notes" each opened a window with the stage sentence ("Login As" asked its question and returned them to their own dashboard, still themselves). "Add discussion", "Notify" and "Library" worked. Code: notes f-a12, f-a13, f-ops6, h.

<a id="fn-v19"></a>
**v19** — Live-probed 2026-12-23 on this version (K3; OPS1, Rule 10): the Author's "Preprint" group ended with "Discussions", which opened as "Preprint: Discussions" with "Add discussion", on a queued, a posted and a declined preprint. An Editorial Board Member assigned to a preprint, the role's "Production" box ticked: its row on the dashboard, "Production", "Preview" ("View" once posted), "Library", "Post the preprint" (seen, not pressed) and the "Preprint" group with its production-only pages. Code: note p.

<a id="fn-v20"></a>
**v20** — Live-probed 2026-12-23 on this version (K1, K6, `i1218.js`; Rule 1, A18): the measures are in note f-a18.

<a id="fn-a"></a>
**a** — The screen is the Vue `WorkflowPage` (`lib/ui-library/src/pages/workflow/WorkflowPage.vue`, app variants `WorkflowPageOJS/OMP/OPS.vue` registered as `WorkflowPage` in each app's `js/load.js`), opened as a side modal by the dashboard store (`pages/dashboard/dashboardPageStore.js::openWorkflowModal()`; `queryParamsUrl.workflowSubmissionId`), which passes `pageInitConfig` including `dashboardPage` (`EDITORIAL_DASHBOARD` | `MY_SUBMISSIONS`). The dashboard page ops are role-gated in `PKPDashboardHandler::__construct()`: `editorial` for `ROLE_ID_SITE_ADMIN | MANAGER | SUB_EDITOR | ASSISTANT`, `mySubmissions` for `ROLE_ID_AUTHOR`, `reviewAssignments` for `ROLE_ID_REVIEWER`. The panel's own data comes from `GET api/v1/{context}/submissions/{id}` (`PKPSubmissionController::get()`), guarded by `SubmissionAccessPolicy`: Manager/Site Admin any submission; Sub-editor and Assistant only with an accessible stage (`UserAccessibleWorkflowStageRequiredPolicy`); Author only as author (`SubmissionAuthorPolicy`) or with a stage assignment; Reviewer only with a review assignment. `GET submissions/{id}` lists Manager, Sub-editor, Assistant, Reviewer and Author (`PKPSubmissionController::getGroupRoutes()`), not the Site Administrator (note f-a8). Stage sets: `registry/userGroups.xml` per app (`stages=` attribute; OJS copyeditor `4`, layoutEditor/proofreader `5`, funding `1,3`, manager/editor/sectionEditor/guestEditor/author `1,3,4,5`; OMP adds stage `2`; OPS manager, sectionEditor "Moderator" and author `5`, reader and editorialBoardMember none). No app subclasses the dashboard store or the access policies (empty chains). Live-probed 2026-09-02 on OJS, OMP and OPS (`editor.diana`, `manager.maya`, `sectioneditor.ana`, `copyeditor.carla`, `assistant.rita` as Funding Coordinator, `layouteditor.leo`, `author.alex`, `reviewer.julia`, `reader.rosa`): the rows held as written; on OPS `assistant.rita` (Editorial Board Member) got an editorial dashboard with every count at 0 (an assigned one is listed its submissions, note p) and, on a typed address, the "Error" dialog of note c, and every seeded Moderator of section PRE appeared on each new preprint's Participants list without being assigned by hand. OPS enrols no Editor account, so its "Editor" rows were driven as the Journal Manager (`manager.maya`) with the Moderator as a second control. Site Administrator with no journal role: live-observed once, 2026-08-02 (the reviewer-management claim check, a journal): refused at the editorial dashboard with "The current role does not have access to this operation."; not reproducible on 2026-09-02 because the context scenario enrols `admin` as manager in every journal it creates and the seeded `admin` is a Journal Manager in every test journal; the reachable states without that role were driven 2026-09-28 (note f-a8). Roles screen live-probed 2026-09-02 (`manager.maya`, Settings › Users & Roles › "Roles", all three apps): column heads "Role Name | Permission level | Submission | Review | Copyediting | Production" (OMP inserts "Internal Review | External Review" for "Review"; OPS "Production" only); the Journal manager, Journal editor and Production editor rows (OMP and OPS the same three manager-level rows) carry no stage checkboxes at all; Section editor, Guest editor, Author and Translator every stage; Copyeditor Copyediting; Layout Editor, Proofreader, Designer and Indexer Production; Funding coordinator Submission and Review (OMP: both reviews); Marketing and sales coordinator Copyediting; OMP's Volume editor every stage and Chapter Author Copyediting and Production; OPS's Moderator and Author Production, Editorial Board Member none. Live-probed 2026-11-19 (drift sweep; OJS, OMP, OPS, two runs; the Roles grid as the Journal Manager): the manager-level rows do carry stage boxes, every one disabled, and the 2026-09-02 reading of no boxes on them no longer holds: "Journal manager" / "Press manager" every box unticked, "Journal editor" / "Press editor" every box ticked, "Production editor" (permission level "Journal Manager" / "Press Manager") Copyediting and Production ticked and the rest unticked, OPS "Preprint Server manager" its one box (Production) ticked. "Editorial Board Member" (level Assistant) had every box unticked on all three apps, OJS "Subscription Manager" (its own level) the same; the other rows as above. A journal's and a press's Editorial Board Member typing a submission's dashboard address got the panel with only the number and "Error" / "The current role does not have access to this operation." / "OK" (`GET submissions/{id}` 401), `workflow/access/{id}` and `workflow/index/{id}/3` the page "You don't currently have access to that stage of the workflow.", and `authorDashboard/submission/{id}` "You do not currently have sufficient privileges to view the submission.". A Production editor (OJS, OMP) on a submission in Review Round 1 it was not assigned to got the Journal Manager's screen: header "Activity Log", "Library" (OMP also "Monograph"), the round's panels and decision buttons, every stage entry without the no-access box, the full editorial page roster; assigned as Production editor to a second submission in Review Round 1, it got the no-access box on "Submission", "Review" and its round (OMP: "Internal Review", "External Review" and its round), "Current Submission Language", "not yet been initiated" and "Participants" on "Copyediting" and "Production" a header with "Library" only (OMP "Library", "Monograph"). The "Publication" group of such a reader is note v4. Live-probed 2026-12-23 on this version (K1, SW19): the matrix of every role this note names against its own, another's and an unassigned submission, at every address of Rules 1 to 3, on the three apps, answered as Actors row 1 says; the Roles grid read as on 2026-11-19. The author's view on OPS listed no stage.

<a id="fn-b"></a>
**b** — Typed addresses. `PKPWorkflowHandler` (`lib/pkp/pages/workflow/`): `access` (policies `SubmissionRequiredPolicy` + `UserAccessibleWorkflowStageRequiredPolicy(WORKFLOW_TYPE_EDITORIAL)`) and `index` (`SubmissionCompletePolicy` + `WorkflowStageAccessPolicy` with the stage from `identifyStageId()`: the `stageId` user var, else the op name via `WorkflowStageDAO::getIdFromPath()`, else `$args[1]`) both `redirectUrl` to `dashboard/editorial?workflowSubmissionId={id}`; no `workflowMenuKey` is appended (basis of A1), and the dashboard then adds `currentViewId=assigned-to-me` and the landing entry's key itself. The per-stage ops `submission`, `externalReview`, `editorial`, `production` (OMP adds `internalReview`; OPS's role map lists an `editorDecisionActions` op that no handler method implements) call `_redirectToIndex()` → `workflow/index/{id}/{stageId}` → the dashboard. Role assignment in each app's `WorkflowHandler::__construct()`: `SUB_EDITOR, MANAGER, SITE_ADMIN, ASSISTANT` (identical in OJS, OMP, OPS). Denial messages: role gate `user.authorization.roleBasedAccessDenied` "The current role does not have access to this operation."; stage gate `user.authorization.accessibleWorkflowStage` "You don't currently have access to that stage of the workflow."; incomplete `user.authorization.submission.incomplete.workflowAccessRestrict` "Workflow access for incomplete submission is restricted."; the editorial role on the author-dashboard address `user.authorization.submission.noAuthorRole`-shaped text "You do not currently have sufficient privileges to view the submission. Please edit your profile to ensure that you have been granted the appropriate roles under "Register As"." (the body quotes its first sentence). Author dashboard: `PKPAuthorDashboardHandler::submission()` (role `ROLE_ID_AUTHOR` only; `AuthorDashboardAccessPolicy` = `SubmissionAccessPolicy` + `UserAccessibleWorkflowStageRequiredPolicy(WORKFLOW_TYPE_AUTHOR)`) redirects to `dashboard/mySubmissions?workflowSubmissionId={id}`; OMP's subclass pre-assigns internal review rounds then calls the parent; OPS's subclass overrides only `setupTemplate()`/`identifyStageId()`, which the redirect never reaches. Live-probed 2026-09-02 (OJS, OMP, OPS): `workflow/access/{id}`, `workflow/index/{id}/{stage}` and the per-stage forms all forwarded an Editor / Journal Manager to `dashboard/editorial?workflowSubmissionId={id}` with the panel at its usual landing, a stage the submission had not reached and a press's `internalReview` form on a monograph without one accepted alike; Author, Reviewer and Reader (OPS: Reader) on `workflow/access` → `user/authorizationDenied?message=user.authorization.accessibleWorkflowStage`; the author-dashboard address forwarded `author.alex` to My Submissions with the panel open (OPS on "Preprint: Title & Abstract"), gave an Editor and a Journal Manager (OPS: a Moderator) the two-sentence privileges text, and a stranger Author the stage-access text. Drafts (`submitted: false`): the dashboard address and `workflow/access/{id}` opened the panel for `manager.maya` on all three apps (bubble "Incomplete"; OPS "Production"); `workflow/index/{id}/1` (OPS `/5`) → `…message=user.authorization.submission.incomplete.workflowAccessRestrict` (basis of A3, live on all three). OPS author's draft (`dashboard/mySubmissions?workflowSubmissionId={id}`): the panel opened on "Preprint: Title & Abstract" and the page's own form request (`GET …/submissions/{id}/publications/{pid}/_components/titleAbstract`) answered 401 with `user.authorization.submission.incomplete.workflowAccessRestrict`, raised as the "Error" dialog; on OJS and OMP the author's draft landed on the Submission stage, which makes no such request, and no dialog appeared (basis of OPS4). Re-driven 2026-09-28 (Rule 2d; OJS, OMP, OPS, scratch contexts, two runs each; a scratch Journal Manager, Editor, assigned Section Editor / Moderator and Author): `workflow/index/{id}` and `workflow/index/{id}/9` → 200 `user/authorizationDenied?message=user.authorization.workflowStageRequired` "A workflow stage was not specified." for the Journal Manager (`identifyStageId()` yields no valid stage and `WorkflowStageAccessPolicy`'s `WorkflowStageRequiredPolicy` refuses it; `/4`, OPS `/5`, forwarded as control); the per-stage ops and `index` with no id at all → HTTP 500 with an empty document for every role driven (note f-a5); `workflow/access` with no id and `workflow/internalReview` with no id on OJS and OPS → HTTP 404, body `h1` "404 Not Found" only. On OPS, `workflow/submission/{id}`, `externalReview/{id}`, `editorial/{id}` and `index/{id}/1`, `/3`, `/4` → the same `workflowStageRequired` page for the manager, the Moderator and the Author alike, because `WorkflowStageRequiredPolicy` accepts only `Application::getApplicationStages()`, which on OPS holds Production alone (note p); `workflow/internalReview/{id}` → 404 "404 Not Found"; `production/{id}`, `index/{id}/5` and `access/{id}` forwarded the manager and the Moderator, and gave the Author the `accessibleWorkflowStage` page. The 2026-09-02 sentence above that the per-stage forms forwarded on OPS no longer holds for these three forms. The 2026-09-28 page for `workflow/index/{id}` needs PHP's assertions off: on 2026-10-02 (OJS, OMP, OPS `main`, PKP's default test dataset, installs whose PHP runs `zend.assertions = 1`; the A5 issue report's Evidence, [docs/issues/U71-OMP9-stage-address-without-number-blank-page.md](../../../../docs/issues/U71-OMP9-stage-address-without-number-blank-page.md)) the same address answered HTTP 500 with a blank page, because `identifyStageId()` (lines 224–227) passes the missing stage number to `WorkflowStageDAO::getPathFromId(int $stageId)` inside its `assert()`, a `TypeError` raised while `authorize()` is still building its policies, before any policy answers; the same with that report's fix applied. With assertions off (`zend.assertions = -1`, PHP's production setting) the `assert()` is not evaluated, the 2026-09-28 page. The 2026-09-02 failure of `workflow/index/{id}` and `/9` in note f-a5 is the same assertion. Live-probed 2026-11-19 (drift sweep; OJS, OMP, OPS, two runs; the Journal Manager): an author's draft opened by the dashboard address without a dialog (OJS, OMP on "Submission", bubble "Incomplete"; OPS on "Production"), and pressing "Title & Abstract" showed the page heading under "Error" / "Workflow access for incomplete submission is restricted." / "OK"; on OPS, pressing "Post the preprint" on the draft's "Production" entry moved the panel to "Title & Abstract" (this version's key: `publication_titleAbstract`) and showed the same dialog over "Preprint: Title & Abstract". `workflow/internalReview/{id}` and `workflow/internalReview` both answered the bare "404 Not Found" page on OJS (and on OPS); OMP forwarded the form with a number and gave the blank page without one (A5). Live-probed 2026-12-23 on this version (K1, SW19 and `main`'s `shared/playwright/checks/U24/I28/i28.js`; OJS, OMP, OPS): every address of Rules 2 to 2d answered as those rules say, for the Journal Manager, Editor, Section Editor / Moderator, assistant roles, Author, a stranger Author, Reviewer and Reader; the draft's pages are note f-a3. Live-probed 2026-12-23 on this version (K1, `PART=index2`; the Journal Manager, two runs each): `workflow/index/{id}/2` with a real submission number ended on that same `workflowStageRequired` page on OJS (a submission in Submission and one in review) and on OPS, as `/1`, `/3` and `/4` did on OPS; controls: OMP forwarded `/2`, OJS and OMP `/1`, `/3`, `/4` and `/5`, OPS `/5`. In the code `identifyStageId()` returns the 2 (its `assert()` holds, `WorkflowStageDAO::getPathFromId(2)` being a path), and `WorkflowStageRequiredPolicy` refuses it as it refuses `/9`, since `Application::getApplicationStages()` holds no 2 there (note j).

<a id="fn-t"></a>
**t** — Rule 2d's assertion-checks page has no screen on the campaign's installs: every fleet runs PHP with `zend.assertions = -1`, so the blank page is read from the code (`identifyStageId()` passing the missing stage number to `WorkflowStageDAO::getPathFromId()` inside an `assert()`, note b) and from the 2026-10-02 walk on dataset installs that ran `zend.assertions = 1` (note b). Either page passes a test.

<a id="fn-c"></a>
**c** — A failed submission fetch surfaces through `useFetch` → `modalStore.openDialogNetworkError()`: title `common.error` "Error", message = the API's `errorMessage` field, one "OK" button, over the still-open side modal whose header holds only `submissionId`. Live-probed 2026-09-02 (OJS, OMP, OPS, the browser's own traffic): for an unassigned Section Editor (`sectioneditor.ravi`; OPS: a Moderator outside the preprint's section, `sectioneditor.omar`, and the Editorial Board Member `assistant.rita`) the panel's `GET api/v1/{context}/submissions/{id}` answered 401 `user.authorization.roleBasedAccessDenied` and the dialog read "The current role does not have access to this operation."; for a deleted submission it answered 404 `user.authorization.invalidSubmission`, "Invalid submission."; after "OK" the shell (number, empty heading, empty menu, "Close") stayed. `author.alex` and `reader.rosa` typing `dashboard/editorial?workflowSubmissionId={id}` were redirected to `user/authorizationDenied?message=user.authorization.roleBasedAccessDenied` by the page's role gate before any request. (The API answers 401 where 403 would be usual for a signed-in but refused user; the on-screen message is right.) Live-probed 2026-09-02: `author.alex` typing `dashboard/mySubmissions?workflowSubmissionId={id}` for another author's submission (OJS, OMP, OPS) got the shell with "Error" / "The current role does not have access to this operation." / "OK" over My Submissions (the fetch 401), and for his own preprint after its deletion (OPS) "Error" / "Invalid submission." / "OK"; `reviewer.julia` (the submission's own accepted reviewer) typing the editorial dashboard address got the role-based access-denied page like an Author; a never-existing id (99999) gave "Invalid submission." too. The Site Administrator left with Reader: note f-a8. Live-probed 2026-12-23 on this version (K1): the My Submissions address typed by a Journal Manager, Editor, Production editor, Section Editor, Guest Editor, Copyeditor, Layout Editor, Funding Coordinator, Editorial Board Member, Reviewer or Reader without the Author role (as each app has them) gave the access-denied page "The current role does not have access to this operation.".

<a id="fn-d"></a>
**d** — `WorkflowPage.vue`: `#pre-title` = `workflowStore.submissionId` + a big `Spinner` labelled `common.refreshingData` "Refreshing data", visible while `progressStore.screensInProgress` includes `modal_1` (it goes out at the first of a reload's two answers, [f-a19](#fn-a19)); `#title` = `selectedPublication.authorsStringShort` (underlined; one name, or the first and "et al.") with fallback `workflowStore.props.title` (the list's `authorsStringShort`, passed by `openWorkflowModal()` for screen readers); `#description` = `localizeSubmission(selectedPublication.fullTitle)`; `#post-description` = `StageBubble` with `workflowStore.stageLabel`. Live-probed 2026-09-02: header trio verbatim on every panel opened (OJS, OMP, OPS); the spinner showed "Refreshing data" beside the number for a few milliseconds after an "Assign Participant" dialog's "OK" (OJS, OPS, watched with a mutation observer). A reviewing manager's panel (note j, A4) showed the title in the slot where the contributors' line sits and no contributors' line at all (OJS, OMP). Until the publication has loaded, the names line is the list's `authorsStringShort` fallback, so assistive technology can announce the panel as soon as it opens; not observable by eye and not a test step. Live-probed 2026-12-23 on this version (K2): with several contributors the line read "{name} et al.", with one the name, and equalled the names cell of the list's row in every dashboard view and in My Submissions (OJS, OMP, OPS; 92 rows, no mismatch).

<a id="fn-e"></a>
**e** — `useSubmission().getExtendedStage()` / `getExtendedStageLabel()` (`lib/ui-library/src/composables/useSubmission.js`): `DECLINED` when `status === STATUS_DECLINED` (any stage); Submission stage → `submissions.incomplete` "Incomplete" when `submissionProgress`, else `manager.publication.submissionStage` "Submission"; review stages → `submission.stage.internalReviewWithRound` / `submission.stage.externalReviewWithRound` with the last round number (OJS "Review (Round {$round})", OMP "External Review (Round {$round})" / "Internal Review (Round {$round})"); Editing → `submission.copyediting` "Copyediting", and "Scheduled" or "Published" with those statuses; Production → `manager.publication.productionStage` "Production" | `submission.status.scheduled` "Scheduled" | `submission.stage.published` "Published". There is no stage beyond Production. `submissions.published` ("Posted" on OPS) is a list label, not this bubble's. Live-probed 2026-09-02 (OJS, OMP, OPS; one seed per state): every string above but the Copyediting stage's "Scheduled" and "Published" (seen 2026-12-23, note v3) verbatim, including "Published" for a posted preprint, and "Declined" at Submission (OJS, OMP) and at Production (OPS). The OPS draft read "Production": the "Incomplete" branch is tied to the Submission stage and a preprint server creates every submission at Production (basis of OPS3; the list rows for the same draft read "Production" too). Live-probed 2026-12-23 on this version (K2; OJS, OMP, OPS): every label of Rule 5, in the bubble and, alike in text and colour, in the Stage column of every dashboard view and of My Submissions.

<a id="fn-f"></a>
**f** — `getHeaderItems()` in `workflowConfigEditorialOJS.js` / `OMP.js` / `OPS.js` (`lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/`): OJS only — `WorkflowPaymentDropdown` when `publicationSettings.submissionPaymentsEnabled` (OJS `DashboardHandler::setupIndex()` from `PaymentManager::publicationEnabled()`, which needs payments enabled, a configured payment plugin and a publication fee above zero); all three — `common.view` "View" when `status === STATUS_PUBLISHED`, `common.preview` "Preview" when not published and `stageId ∈ {EDITING, PRODUCTION}`, both → `redirectToPage(submission.urlPublished)`; `editor.activityLog` "Activity Log" when `permissions.canAccessEditorialHistory` (`useWorkflowPermissions.js`: `MANAGER | SITE_ADMIN | SUB_EDITOR` among the active stage's `currentUserAssignedRoles`); `editor.submissionLibrary` "Library" unconditionally; OMP only — `WorkflowWorkTypeOMP`. No other item is added. The author configs (`workflowConfigAuthorOJS/OMP/OPS.js::getHeaderItems()`) push "Library" only. The three editorial files are forked copies, so each app was driven separately. Live-probed 2026-09-02: per state — queued "Activity Log", "Library"; Review the same; Copyediting and queued Production add "Preview" first; scheduled (OJS) "Preview"; declined at Submission no View/Preview, a declined or queued preprint "Preview"; OMP inserts "Monograph" (a menu button with items "Edited Volume", "Monograph") after "Library". Per role on a Copyediting submission: Editor and assigned Section Editor / Moderator "Preview", "Activity Log", "Library"; assigned Copyeditor "Preview", "Library"; Author "Library". "View" and "Preview" opened `urlPublished` in the same tab, the preview page carrying "This is a preview and has not been published.". "Payments" (OJS scratch journal `u24b7`): absent with payments enabled, a fee of 50 and no manual-payment instructions; present, leftmost, once the instructions were saved; never in the author's header. Live-probed 2026-09-02 (OJS scratch journal `u24cc2`): the fee is set on the journal's own `…/payments` page, tab "Payment Types", section "Author Fees", field "Article Processing Charge"; with it at 0 the header read "Activity Log", "Library", at 50 "Payments", "Activity Log", "Library"; an assigned Copyeditor's header on the same journal read "Payments", "Library", so every editorial-view role gets the dropdown. "Preview" follows the stage, not the reader's access: a Layout Editor (stage set Production) on a Copyediting submission got "Preview", "Library" above the no-access box (OJS, OMP). "Activity Log" per role: Journal Manager, Editor, assigned Section Editor, Guest Editor and Moderator present; Copyeditor, Layout Editor, Proofreader, Funding Coordinator and Author absent; a manager assigned to the submission as Copyeditor (scratch user with both groups, OJS and OMP) got "Library" only, like the assistant. Live-probed 2026-10-19 (OMP, PKP's default test dataset, submission 2, an edited volume, two runs; note r): the work-type control read "Edited Volume", its menu "Edited Volume" / "Monograph". Live-probed 2026-12-23 on this version (K6, OJS): "Payments" in the header of every role in the editorial view, a manager who is only the Author and one reviewing included, never in the Author's; pressed, it opened "Publication Fee" with "Waived", "Paid", "Unpaid" and "Save", and "Paid" saved as the Copyeditor held after a reload. One setting at a time: no button with manual payment and no instructions, with a fee of 0, with PayPal and nothing filled in, or with payments disabled; the button with instructions and a fee (50, 0.5), and with PayPal's "Account Name" alone, "Client ID" and "Secret" empty. The draft's "Preview" (K2, OPS; the manager, an assigned Moderator, `admin`) opened `…/en/preprint/view/{id}` in the same tab, 200, with "This is a preview and has not been published.": `Repo::submission()->canPreview()` has no check for an unfinished submission. The Production editor's "Activity Log" (K1, K3, K4; OJS, OMP): assigned to nothing, there in Submission, Review, Production and once published; assigned as Production editor, absent in Submission and Review, there in Copyediting, Production and once published.

<a id="fn-g"></a>
**g** — Menu: `useWorkflowNavigationConfigOJS.js::getWorkflowItems()` pushes `workflow_{stageId}` items for `SUBMISSION` (`manager.publication.submissionStage`), `EXTERNAL_REVIEW` (`manager.publication.reviewStage` "Review", with `getReviewItems()` children `workflow_{stageId}_{reviewRoundId}` labelled `workflow.reviewRoundN` "Review Round {$number}"), `EDITING` (`submission.copyediting`), `PRODUCTION` (`manager.publication.productionStage`); `colorStripe` when `activeStage.id === stageId` (round item: also `activeReviewRound.id === reviewRound.id`). `…OMP.js` pushes five (`INTERNAL_REVIEW` `workflow.review.internalReview`, `EXTERNAL_REVIEW` `workflow.review.externalReview` "External Review", each with rounds); `…OPS.js` pushes `PRODUCTION` only and pushes the `workflow` group only when `dashboardPage === EDITORIAL_DASHBOARD`. Heading: `getWorkflowTitle()` = `semicolon(manager.workflow)` + stage label ("Workflow: Submission"; the DOM carries two spaces after the colon, rendered as one); round title `submission.stage.externalReviewWithRound` / `internalReviewWithRound`. The groups and the review entries are expanded at open (`WorkflowPage{OJS,OMP,OPS}.vue::setExpandedKeys()`). The stage items are pushed unconditionally, so every stage is listed for every role (Rules 7, 13). Live-probed 2026-09-02 (OJS, OMP, OPS; seeds at every stage, two- and three-round seeds): labels, order, stripes and headings verbatim as Rules 7–8 state; a review stage without a round had no sub-entry and no `aria-expanded`; with rounds it was expanded at open on every seed; rounds listed in order with the current round striped together with its stage entry. The stage entry itself (`workflowMenuKey=workflow_3`, on a press as on a journal; a press's "Internal Review" entry is `workflow_2`) is selectable: heading "Workflow: Review" / "Workflow: External Review" ("Workflow: Internal Review"), the group collapses on each press, and the main column showed the language line, a "Status" box "The submission has been advanced to the next round of review" and the round's panels without action buttons, on a one-round seed in Round 1 as on a two-round seed (basis of A6; the entry's key names no round, so the status component takes its past-round branch). Live-probed 2026-09-02: on a press the round-less "Internal Review" entry (a monograph sent straight to External Review) had no `aria-expanded`, no child item and no chevron, while "External Review" had all three; the author's view on a press listed the groups "Workflow" and "Publication" only, "Marketing" being pushed for the editorial dashboard alone (note q). On a review stage the submission had left (Copyediting after three rounds; Production after one), selecting the stage entry gave "Status" / "The submission advanced to the next review round, was accepted, and is currently in the {stage} stage." (note k). The stage entry's "Add Reviewer" window and its author's view (Rules 8a, 8b) were driven 2026-09-28: note f-a6. Live-probed 2026-09-29 (OMP, two runs; a monograph with an Internal Review round 1 and an External Review round 1, and one with an Internal Review round only; English and French): Internal Review `workflowMenuKey=workflow_2`, its rounds `workflow_2_{round}` ("Workflow: Internal Review (Round 1)"); External Review `workflow_3`, its rounds `workflow_3_{round}` ("Workflow: External Review (Round 1)"); headings as Rule 8a. With the External Review round active, "Internal Review" read "The submission advanced to the next review round, was accepted, and is currently in the External Review stage." and "External Review" "The submission has been advanced to the next round of review"; with the Internal Review round only, "Internal Review" read the latter and "External Review" "The External Review stage has not yet been initiated.". Live-probed 2026-11-19 (drift sweep; OMP, two runs; the Press Manager): with an Internal Review round active, and again once it had been passed, the "Internal Review" entry showed its review panels with no right-hand column, while "External Review" and every round entry showed "Participants". OJS and OMP, two runs, the Author on a submission in Copyediting: "Review" ("External Review" on a press) pressed after "Production" took the heading "Workflow: Review" ("Workflow: External Review") over "Status" / "The Production stage has not yet been initiated.", and the page logged `TypeError: Cannot read properties of null (reading 'id')`. Live-probed 2026-12-23 on this version (K2; OJS, OMP, OPS): Rules 7, 8, 8a and 8b as written; notes v15 and v16.

<a id="fn-h"></a>
**h** — Publication group: `getMenuItems()` in each `useWorkflowNavigationConfig{OJS,OMP,OPS}.js` pushes `publication` (`submission.publication`: "Publication" OJS/OMP, "Preprint" OPS) with `getPublicationItemsEditorial()` as its children when `dashboardPage === EDITORIAL_DASHBOARD && permissions.canAccessPublication`, or with `getPublicationItemsAuthor()` when `MY_SUBMISSIONS`; otherwise the group is not pushed at all. The children are the pages themselves, keys `publication_{page}`; no version item and no version-creating item exists in the file. Page rosters (keys → labels): OJS editorial `titleAbstract` "Title & Abstract", `contributors`, `metadata` ("Metadata"), `citations` "References" if `publicationSettings.supportsCitations`, `identifiers` if `identifiersEnabled`, `jats` "JATS XML", then under `permissions.canAccessProduction`: `galleys`, `license` "Permissions & Disclosure", `issue` "Issue" (`issue.issue`). OMP editorial: `titleAbstract`, `contributors`, `chapters`, `metadata`, `publicationFormats`, `citations`/`identifiers` as above, then gated `catalogEntry` "Catalog Entry", `license`. OPS editorial: as OJS minus `jats`/`issue`, plus gated `preprintEntry` "Preprint entry". Author rosters: OJS `titleAbstract`, `contributors`, `metadata`, [`citations`], `galleys`; OMP `titleAbstract`, `contributors`, `chapters`, `metadata`, `publicationFormats`, [`citations`]; OPS = OJS + `discussions` ("Discussions", `submission.queries.production`). Settings flags come from `PKPDashboardHandler::index()` (`supportsCitations` from the context's `citations` setting, whose schema default is `request`; `identifiersEnabled` from the `pubIds` plugin registry; the only other flag, `isReviewerSuggestionEnabled`, adds no page). The gates are note j's. Live-probed 2026-09-02 on the development line, where the plugin's own rule read the same: the URN plugin is off on a fresh context; enabling it with `enablePublicationURN` ticked added "Identifiers" (OJS, OMP); disabling it removed the page on OJS and left it on OMP, opening as "Publication: Identifiers" with an empty main column, in a fresh browser too (basis of OMP3); OPS ships no `plugins/pubIds` directory (looked up in this version's checkout). Live-probed 2026-12-23 on this version (K3, K6): the rosters and the group's absence (notes v4, v6), and the plugin: enabled with nothing ticked, or with "Galleys" / "Publication Formats" alone ticked, no page; "Articles" / "Monographs" ticked, the page; disabled, gone on OJS and still there on OMP.

<a id="fn-i"></a>
**i** — `useWorkflowMenu.js`: on first submission load, if `queryParamsUrl.workflowMenuKey` names an existing item it is selected, else `getInitialSelectionItemKey()`; every selection change writes `queryParamsUrl.workflowMenuKey`; `openWorkflowModal()`'s `onClose` nulls both `workflowSubmissionId` and `workflowMenuKey` and refetches the list. `getInitialSelectionItemKey()` (OJS/OMP, identical): review stage → `workflow_{stageId}_{currentReviewRound.id}`; `PRODUCTION && status !== STATUS_QUEUED` → `publication_titleAbstract`; else `workflow_{stageId}`. OPS: `MY_SUBMISSIONS` → always `publication_titleAbstract`; then the Production branch as OJS (a declined preprint is `PRODUCTION` with `STATUS_DECLINED ≠ QUEUED`, basis of OPS2). `useSideMenu.js::setActiveItemKey()` returns false for a key the menu does not hold and selects nothing, and the landing call ignores the answer, so a reader without the "Publication" group (note h) whose landing key is `publication_titleAbstract` is left with no selected item: `menuTitle` is empty and no stage or page is rendered (note v5; the same when the address names a key the menu lacks). A publication key carries no publication id; the version is `useWorkflowDataSubmissionPublication.js::selectedPublicationId`, set at open to the last of `submission.publications` and never written to the address (note v7). Live-probed 2026-09-02 (OJS, OMP, OPS; one seed per state): queued → the stage; Round 1 / Round 2 / Round 3 → that round; Copyediting and queued Production → the stage; scheduled (OJS) → "Title & Abstract" with "Production" striped; declined at Submission → "Submission" striped; declined preprint → "Title & Abstract" with "Production" striped; the preprint author → "Title & Abstract" always. Deep links, same day: the "Permissions & Disclosure" key typed by the Author opened on "Submission" and the address was rewritten to `workflow_1`; `workflowMenuKey=nonsense` opened at the landing entry and was rewritten to it; `workflowMenuKey=workflow_3` typed by an assigned Copyeditor opened the "Review" entry with the no-access box and kept the key (OJS, OMP); a submission declined in review landed on the round it was declined in ("Review Round 1" selected and striped, "Workflow: Review (Round 1)", "Round 1 Status" / "Submission declined."; OMP `workflow_2_{round}`, "Workflow: Internal Review (Round 1)"); a Layout Editor typing a past round's key (`workflow_3_{round}`, OJS and OMP) got that round selected, its heading and the no-access box, key kept; the OPS Author typing `workflow_5` fell back to the landing entry with the address rewritten. Test run 2026-12-23 on this version ("Back"; the Editor on OJS and OMP, the Journal Manager on OPS): the Profile page, the dashboard, "Assigned to me" and "Active submissions" pressed in its side menu, "View", "Contributors", "Metadata", one "Back" → "Profile" with no panel. The side menu's views replace the address (the browser's history kept its length); two dashboard addresses typed one after the other are two pages, and "Back" then goes to the first (OMP, OPS). (K2, SW19; OPS) with a section that stores no `wordCount`, as a new server's own, `GET …/submissions/{id}/publications/{id}/_components/titleAbstract` answered 500 and "Title & Abstract" opened under an "Error" dialog without its form: for the Author at every opening, for the manager and the Moderator at the landing of a posted or declined preprint and at every press of the page; with a `wordCount` stored, 0 included, the page opened. It is *[Publication metadata](U40-publication-metadata.md)*'s fault to describe.

<a id="fn-j"></a>
**j** — Page-side gate: `useWorkflowPermissions.js` builds `accessibleStages` = the ids of `submission.stages[]` whose `currentUserAssignedRoles` is non-empty; `canAccessPublication` = an editorial role (`SITE_ADMIN, MANAGER, SUB_EDITOR, ASSISTANT`, `composables/useCurrentUser.js`) on the **active** stage; `canAccessProduction` = additionally an editorial role on the Production stage; `canPublish` = `MANAGER | SITE_ADMIN` on Production and not `currentUserCanRecommendOnly`. `stages[].currentUserAssignedRoles` is mapped server-side by `PKP\submission\maps\Schema::getPropertyStages()`: for each of the user's stage assignments whose group membership is current, the group's `userGroupStages` receive the group's `roleId`; if the user has **no** such assignment and holds `MANAGER | SITE_ADMIN`, every stage receives those roles, **unless** the user has an undeclined, uncancelled review assignment on the submission (basis of A4). Server-side page gate: `Repo::user()->getAccessibleWorkflowStages()`: stage assignments whose group role the user still holds → the group's stages; empty and manager/admin → every app stage (`Application::getApplicationStages()`; OJS 1,3,4,5; OMP 1,2,3,4,5; OPS 5). The common stage config (`WorkflowConfig.common.getPrimaryItems|getSecondaryItems|getActionItems` in `workflowConfigEditorialOJS.js` / `workflowConfigAuthorOJS.js`) returns `shouldContinue: false` when `!permissions.accessibleStages.includes(selectedStageId)`, with the primary column holding one `WorkflowPrimaryBasicMetadata` box whose body is `user.authorization.accessibleWorkflowStage` and the other columns empty; OMP's and OPS's configs `deepMerge` the OJS config first, so the gate survives there. Live-probed 2026-09-02 (OJS, OMP): `copyeditor.carla` assigned on a submission in Review got the bare box (a `p` with no `h3`, no language line, no columns) on "Submission", "Review", "Review Round 1", "Production" and, on a press, "Internal Review", and the language line plus "not yet been initiated" on "Copyediting", with a "Participants" list without "Assign"; `author.alex` on their own submission never saw the box on any stage. Reviewing manager (A4): scratch contexts `u24d8` with a user holding manager and reviewer roles, accepted on one seed: `dashboard/editorial` did not list the submission under "Assigned to me"; the typed address opened the panel (200) with header "Library" only and no contributors' line, every stage entry the bare box; the control seed (no review assignment) opened the full manager's screen. Not runnable on OPS (no reviewer role). Live-probed 2026-09-02: a scratch user holding the manager group and the Layout Editor group, assigned as Layout Editor to a submission in Review (OJS, OMP), got the no-access box on Submission, Review, its round and Copyediting (OMP also both review stages) and opened Production ("The Production stage has not yet been initiated.", "Participants"); `copyeditor.carla`, `layouteditor.leo` and `proofreader.pia` assigned to a submission at the Submission stage all got the box on "Submission", while `assistant.rita` (Funding Coordinator) got the stage's panels ("Submission Files", the discussions, "Participants"). Roles flip (OJS scratch `u24cc2`, Settings › Users & Roles › "Roles" › Copyeditor › "Edit", section "Stage Assignment", checkboxes "Submission", "Review", "Copyediting", "Production", "OK"): with "Review" ticked, the same assigned Copyeditor's next open of a Review Round 1 submission showed the language line, "Round 1 Status" / "Awaiting responses from reviewers.", the review panels and a "Participants" list without "Assign", no action buttons; unticked again, the no-access box was back. Live-probed 2026-12-23 on this version (K2): the no-access box stood under the page's usual heading ("Workflow: Review"), for every role and assignment of the row "Open a stage's panels". (K3, K6) one box of a role unticked and ticked again on the "Roles" tab: Section Editor and Author without Review got the box on two submissions, the Copyeditor given Review the panels and the "Publication" group, all undone at the next open; on OPS the Moderator and the Author without "Production" got the number-only panel under "Error" / "The current role does not have access to this operation." on a queued and a posted preprint, and their own screen once it was ticked again.

<a id="fn-k"></a>
**k** — Common primary items (`common.getPrimaryItems`): first `WorkflowChangeSubmissionLanguage` with `canChangeSubmissionLanguage: false` (`components/publication/WorkflowChangeSubmissionLanguage.vue`: `submission.list.changeSubmissionLanguage.currentLanguage` "Current Submission Language:" + `submission.metadataLocales[submission.locale]`; the "Change" link renders only when the prop is true), then `WorkflowSubmissionStatus`, and `shouldContinue = !hasNotSubmissionStartedStage()` (`useSubmission.js`: review stages → no rounds for the stage; others → `submission.stageId < stageId`), which hides the stage's own primary items; the secondary and action getters run regardless, gating on their own state (hence the "Participants" column on a not-yet-reached stage). Production's `getActionItems()` adds `editor.submission.schedulePublication` ("Schedule For Publication"; OPS "Post the preprint") when `getActiveStage(submission).id === WORKFLOW_STAGE_ID_PRODUCTION`, whoever reads and whatever the status (note v11). `WorkflowSubmissionStatus.vue` `message`: not started → heading `common.status` "Status", body `workflow.stageNotStarted` "The {$stage} stage has not yet been initiated."; `submission.stageId > selectedStageId` → `workflow.submissionInFutureStage` "The submission is currently in the {$stage} stage." or, for a round below the current round, `workflow.submissionNextReviewRoundInFutureStage` "The submission advanced to the next review round, was accepted, and is currently in the {$stage} stage."; active review stage → heading `notification.type.roundStatusTitle` "Round {$round} Status" with `workflow.submissionInNextReviewRound` "The submission has been advanced to the next round of review" for a past round (or a selection naming no round, note g), else the minimum-reviews lines and `currentReviewRound.status`; Production and `STATUS_PUBLISHED` → `editor.submission.workflowDecision.submission.published` "Submission published."; else `null`. Live-probed 2026-09-02 (OJS, OMP, OPS): every sentence verbatim on seeds in Round 1, Copyediting and queued Production, on two- and three-round seeds (rounds below the last "advanced … accepted", the last round "currently in"), on a press's skipped Internal Review ("not yet been initiated" after the submission moved on) and on a queued preprint (no box); the past round's box on a past stage was headed "Status"; the active Copyediting and Production stages showed the stage's own notice in the slot ("Assign a copyeditor using the Assign link in the Participants list."; OMP Production "Awaiting approval."). Not-yet-reached stages kept the "Participants" column (OJS, OMP; absent only on OMP's Internal Review, whose `getSecondaryItems()` returns nothing without a selected round). On a review stage the submission had left, the stage entry itself read the "advanced … was accepted" sentence on a one-round and on a three-round seed alike. The boxes of a published submission are notes v1 and v3. Live-probed 2026-12-23 on this version (K2; OJS, OMP, OPS): every sentence of Rules 14 and 15, and a French submission's "Current Submission Language: French (Canada)".

<a id="fn-l"></a>
**l** — `WorkflowPage.vue` `#publication-controls-left` (`data-cy="workflow-controls-left"`) and `#publication-controls-right` (`data-cy="workflow-controls-right"`), each rendered only when its item list is non-empty. `PublicationConfig.common.getPrimaryControlsLeft` (editorial OJS): `WorkflowChangeSubmissionLanguage` with `permissions.canChangeSubmissionLanguage` (= `canPublish || canEditPublication`) while `submission.status !== STATUS_PUBLISHED && submission.publications.length < 2`, then `WorkflowPublicationVersionControl` (`components/publication/`): `common.status` with a coloured dot and `publication.status.unscheduled | scheduled | published | unpublished` ("Unscheduled" when the version is queued and is `submission.currentPublicationId`, "Unpublished" when queued and not; OPS words "Unposted" / "Posted"), `admin.version` "Version" with the version's number, and a `DropdownActions` labelled `publication.version.all` "All Versions" with one item per `submission.publications`, `publication.version` "Version {$version}" and the same status words, or `datePublished` for a published one; an item calls `workflowStore.selectPublicationId()`. `getPrimaryControlsRight`: `[]` unless `permissions.canPublish` (note j: Manager or Site Administrator on Production, the active stage included); queued → `common.preview` when `hasSubmissionPassedStage(EXTERNAL_REVIEW)`, then `editor.submission.schedulePublication`, or `publication.publish` when `submission.status === STATUS_PUBLISHED` (OMP always `publication.publish`; OPS "Post"); scheduled → "Preview", `publication.unschedule`; published → `publication.unpublish` and, when the version is `getLatestPublication(submission)`, `publication.createVersion` "Create New Version". Author OJS/OMP `getPrimaryControlsLeft`: the version control only; author OPS: `[WorkflowPublicationVersionControl, WorkflowPublicationRelationDropdownOPS]` as one row; editorial OPS adds the relation dropdown after the version control. `common.getPrimaryItems` prepends `WorkflowPublicationEditWarning` on a published version. Live-probed 2026-09-02 on the development line (OJS, OMP, OPS), for who is offered what on "Title & Abstract" of an unpublished single version: Editor / Journal Manager, an assigned Section Editor and the Moderator — language line with "Change"; Copyeditor, Layout Editor and Funding Coordinator — the line without it; Author — no language line; right region for the Journal Manager and Editor only, OJS in Production "Preview", "Schedule For Publication", in Review "Schedule For Publication" only; OMP in Production "Preview", "Publish", in Review "Publish" only; OPS queued "Preview", "Post". The version parts of the region and who gets it were driven on this version: notes v7 to v9. Live-probed 2026-12-23 on this version (K4), the "Change" link: with it the Journal Manager, the Editor (unassigned, assigned, assigned as "recommend only"), the Production editor, `admin` holding Journal Manager, the Section Editor / Moderator ("recommend only" too) and a Copyeditor assigned with the metadata right; without it the Guest Editor (OJS), a Section Editor / Moderator assigned without that right, the Copyeditor, Layout Editor, Proofreader, Designer, Indexer, Funding Coordinator and a manager assigned as Layout Editor. `canEditPublication` is `submission.canCurrentUserChangeMetadata`, which follows the assignment's "Permissions" box (`stageParticipants.canChangeMetadata`, "Allow this person to make changes to the publication, …"). `canPublish` also needs `!currentUserCanRecommendOnly`.

<a id="fn-m"></a>
**m** — `lib/pkp/classes/core/PKPApplication.php` defines the stages Submission (1) to Production (5) and none beyond; `lib/pkp/classes/decision/types/` holds no decision into or out of a published stage, and `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` offers none in the three apps. `Repo::publication()->publish()` / `unpublish()` set the version's status and call `Repo::submission()->updateStatus()`, which changes the submission's status alone; the stage column is not touched. The activity log's lines for publishing are the publications' own (`publication.event.published`, `publication.event.unpublished`, `publication.event.versionPublished` and their scheduled forms), and no line speaks of a stage. `Repo::publication()->validatePublish()` in lib/pkp answers `publication.required.reviewStage` when the submission's stage is not Copyediting or Production ("The submission must be in the Copyediting or Production stages before it can be published."; an OPS preprint is always in Production). On OJS `getAvailableEditorialDecisions()` drops `BackFromProduction` ("Back To Copyediting") while the submission is published; OMP keeps it (the *Production stage*'s). The screens are notes v1 to v3 and v10. Live-probed 2026-12-23 on this version (K4; Rules 18e, 18f): on a submission published from Copyediting (OJS, OMP) "Send To Production" and "Cancel Copyediting", and on a published monograph "Back To Copyediting", each opened its decision page with its email step, and "Record Decision" ended on "Error" / the sentence of Rule 18e / "OK" (`POST …/submissions/{id}/decisions` 403, `api.decisions.403.alreadyPublished`, raised in `PKPSubmissionController::addDecision()` for `STATUS_PUBLISHED` alone); stage, bubble and version read as before when reopened. A posted preprint's "Production" offered no such button. Scheduled from Copyediting, "Send To Production" ended on "Sent to Production" and the submission reopened on "Title & Abstract", "Scheduled", "Production" striped; scheduled from Production, "Back To Copyediting" ended on "Sent Back to Copyediting" and it reopened on "Copyediting", "Scheduled", with "Production" "not yet been initiated"; "Status: Scheduled" and "Unschedule" stayed in both. "Cancel Copyediting" was offered on the scheduled one and not recorded that day. Live-probed 2026-12-29 on this version (Rule 18f; OJS, OMP, two runs each): recorded on a submission scheduled from Copyediting whose one review was confirmed, it reopened on the round, the bubble "Review (Round 1)" ("External Review (Round 1)" on OMP), with "Status: Scheduled", "Preview" and "Unschedule" on its publication pages. On OJS "Publish Issue" then turned the article's public address from "404 Not Found" into the article and its pages to "Status: Published", the bubble unchanged; the arrival of the date on OMP was not driven. The "Production" entry of an article published from there offered "Schedule For Publication" and no "Back To Copyediting" (OJS, both runs).

<a id="fn-n"></a>
**n** — `useWorkflowActions.js::workflowDeleteSubmission()`: dialog `common.delete` "Delete", message `editor.submissionArchive.confirmDelete` "Are you sure you want to permanently delete this submission?", "Confirm" (primary) / "Cancel", `modalStyle: 'negative'`; confirm → `DELETE api/v1/{context}/_submissions/{id}` then `store.closeWorkflowModal()` (the dashboard's `onClose` refetches the list). The route (`PKPBackendSubmissionsController`, `DELETE _submissions/{submissionId}`) admits only `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER` and `ROLE_ID_AUTHOR` (`roleAuthorizer`), so any other role is refused at the route with 401 `user.authorization.roleBasedAccessDenied` "The current role does not have access to this operation."; past that gate and `SubmissionAccessPolicy`, `delete()` enforces `Repo::submission()->canCurrentUserDelete()` = Manager (context) or Site Administrator, or the Author of an incomplete submission (the exception Rule 19 names, which My Submissions' "Delete Incomplete Submissions" uses), refusing with 403 `api.submissions.403.unauthorizedDeleteSubmission` "You do not have permission to delete this submission.". The button offers: the Submission and External Review stage blocks (OJS, OMP) and the Production block (OPS) of the editorial configs, each guarded by the stage's revert-decline availability **and** `hasCurrentUserAtLeastOneAssignedRoleInAnyStage(submission, [MANAGER, SITE_ADMIN])` (the stage specs'). Live-probed 2026-09-02 (OJS, OMP, OPS, `manager.maya` on a declined seed): dialog verbatim, "Confirm" filled first, "Cancel" in negative (red) text second; "Cancel" kept the panel, address and button; "Confirm" closed the panel, dropped `workflowSubmissionId` from the address, refreshed the list, the request answering 200, and the submission was gone from "Declined"; the stale address then gave "Error" / "Invalid submission." over the shell (note c). `sectioneditor.ana` (assigned Section Editor; OPS Moderator) was not offered "Delete" on any app; `editor.diana` (Journal editor / Press editor, a `ROLE_ID_MANAGER` group) on a declined submission (OJS, OMP) was offered "Revert Decline", "Delete", and the same dialog opened ("Cancel" kept the panel and the button); `admin` confirmed one on OPS. The browser sends the delete as `POST …/api/v1/_submissions/{id}` (the DELETE route by method override), answered 200. A delete confirmed from within the "Declined" view removed the row and lowered the heading ("Declined (8)" → "Declined (7)", OPS). The side-menu counts followed at once ("6 Declined" → "5 Declined" before any reload, all three apps; a `viewsCount` request fires on the panel's close, throttled to once per five seconds, so a count read inside that window is up to five seconds stale). Email: Mailpit 0 before and 0 after on all three apps, no positive control (note m). Stale addresses after the delete: the dashboard address gave the "Error" / "Invalid submission." shell (note c); `workflow/access/{id}` answered HTTP 404 with the bare body "404 Not Found" (basis of A9). Live-probed 2026-11-19 (drift sweep; OJS, OMP, OPS, two runs): the author's address held 0 messages 8 seconds after "Delete" › "Confirm", again without a positive control (a mail the same action would surely send does not exist; a control mail to the same address after the delete, such as a discussion with the author ticked, would settle it). The "Declined" view no longer listed the submission; the side menu's count was not read on that day, and the suites read it one lower after the delete on every run. Live-probed 2026-12-18 (Rule 19, Actors row "Confirm the "Delete" dialog"; OJS, OMP, OPS `main`, scratch contexts, two runs; the Journal Manager on a declined submission at its stage entry, "Submission" on OJS and OMP, "Production" on OPS): dialog, "Cancel" and "Confirm" as above (`POST _submissions/{id}` with the DELETE override, 200; the panel closed, `workflowSubmissionId` dropped, the submission gone from the list, from "Declined" and from the database); the author's address held 0 messages 6 seconds after, again without a positive control; the stale dashboard address gave "Error" / "Invalid submission." (`GET submissions/{id}` 404) and `workflow/access/{id}` the bare "404 Not Found" (HTTP 404). The Editor (OJS, OMP) was offered "Delete" and its dialog, "Cancel" kept it; `admin` confirmed one; the assigned Section editor / Series editor / Moderator was offered none. Direct check, as that assigned Section editor / Series editor / Moderator on a declined submission, both runs, all three apps: `POST …/_submissions/{id}` with the DELETE override answered 401 `user.authorization.roleBasedAccessDenied` (the route's role gate), before `canCurrentUserDelete()`'s 403 `api.submissions.403.unauthorizedDeleteSubmission` could answer, and the submission stayed. A draft (`submitted: false`) opened by the Journal Manager at the dashboard address showed no "Delete" after every stage entry was pressed (OJS "Submission", "Review", "Copyediting", "Production"; OMP also "Internal Review" and "External Review"; OPS "Production"). The Author's exception was read in `canCurrentUserDelete()`, not driven here (*My Submissions* drives it). Kept check `shared/playwright/checks/U24/I1218/i1218.js` (phases `del` and `draft`). Live-probed 2026-12-23 on this version (K1, K5; Rule 19, Actors row "Confirm the "Delete" dialog"): the dialog and the deletion as above on the three apps, and on a submission declined in review (OJS, OMP); no publication, participant, decision or file row left; no mail to anyone on the submission, while the same run's recorded decisions did mail its Author. "Delete" for the Journal Manager, Editor, Production editor (tried unassigned) and `admin`; a manager assigned as Layout Editor got the no-access box, a manager or Editor who is only its Author "Revert Decline" without "Delete". Sent directly: Copyeditor and Section Editor 401, the Author of a submitted submission 403, nothing deleted. The Author's own draft, "Delete Incomplete Submissions" › "Confirm": gone on OJS and OMP; on OPS "Error" / "You do not have permission to delete this submission." and the draft stayed, while the manager's bulk delete removed it (pkp-e2e#331). A deleted submission's older addresses: `workflow/access/{id}` and `authorDashboard/submission/{id}` the bare "404 Not Found"; the stage-naming ones HTTP 500 with a blank page (note f-a5; on OPS the Submission form too). "Confirm" after the submission was deleted by somebody else, or after the person's manager role was ended (OJS, OMP, two runs, 2026-12-28; kept script `lines/stable-3_5_0/shared/playwright/checks/U25-stable-3_5_0/K2/k2.js`, part `delete`): "Error" / "Invalid submission.", and "Error" / "The current role does not have access to this operation." with the submission still there; the panel closed both times.

<a id="fn-r"></a>
**r** — Rule 20. `Schema::getPropertyStages()` gives a user's stage assignments precedence over the manager fallback (note j): the author's Author assignment maps the Author role onto every stage, so `currentUserAssignedRoles` holds no editorial role, `canAccessPublication` and `canAccessEditorialHistory` are false (no "Publication" group, no "Activity Log"), and no stage shows the no-access box. The dashboard page itself admits the user by their manager-level group (`PKPDashboardHandler`, note a), and the stage config renders the editorial panels for the editorial dashboard. Server side, `Repo::user()->getAccessibleWorkflowStages()` returns the Author role alone for the same reason, so `UserAccessibleWorkflowStageRequiredPolicy(WORKFLOW_TYPE_EDITORIAL)` refuses the older addresses (note b). The "Error" dialog, the refused decision and the dead "Post the preprint" are notes f-a12, f-a13 and f-ops6. Live-probed 2026-10-19 (Actors rows 1–3, 6–8; Rules 2a, 2b, 6, 13, 20; OJS, OMP, OPS, on the development line, PKP's default test dataset, pkp/datasets `eaf024c5`, two runs each on a reset fleet): the role given on screen by `admin` (Users & Roles › "Invite to a role", accepted from the email) to an author assigned to their own submission only as its Author: OJS `ccorino` "Journal editor" on submission 2 (Review Round 1); OMP `afinkel` "Press editor" on submission 2 (External Review Round 1, an edited volume, no editor assigned); OPS `ccorino` "Preprint Server manager" (OPS has no other manager-level group) on preprint 1 (Production). Before the grant `dashboard/editorial?workflowSubmissionId={id}` gave the access-denied page "The current role does not have access to this operation."; after it, the panel in the editorial view: headings and panels on every stage entry (OJS "Submission", "Review", "Review Round 1", "Copyediting", "Production"; OMP also "Internal Review" and "External Review"; OPS "Production"), never the no-access box; header "Library" (OMP plus "Edited Volume", its menu "Edited Volume" / "Monograph"; OPS plus "Preview", which went to `/preprint/view/1`), no "Activity Log"; "Library" opened "Submission Library" (OMP adding "Contracts"); "Participants" with no "Assign" and row menus "Notify", "Login As" (OMP: the author alone, "Notify"); decision buttons as notes f-a13 and f-ops6. `dashboard/mySubmissions?workflowSubmissionId={id}` gave the author's view, with the author's roster. `workflow/access/{id}`, `workflow/index/{id}/{n}` for every stage the app has and the per-stage word forms (`submission`, `externalReview`, `editorial`, `production`; OMP `internalReview`) → `user/authorizationDenied?message=user.authorization.accessibleWorkflowStage`, all three apps, both runs; control: `workflow/access/{other}` and `workflow/index/{other}/5` for a submission not theirs (OJS 4, OMP 3, OPS 2) forwarded to the panel. `authorDashboard/submission/{id}` forwarded to My Submissions with the author's view open. The same user on a submission not theirs got the full editorial screen ("Activity Log", every publication page). No server error; the page script errors seen on pressing "Review" were note f-a6's. Live-probed 2026-12-23 on this version (K1, K2, K5; OJS, OMP, OPS; a manager, on OJS and OMP also an Editor, who is only the Author): Rules 20, 20a, 20b and 20d as written; given an editor's assignment beside the Author's, the same person had the whole editorial view. What it refuses is note v18.

<a id="fn-o"></a>
**o** — The omnibus API controller `PKP\API\v1\submissions\PKPSubmissionController` (`lib/pkp/api/v1/submissions/`, base `submissions`) is homed here because every workflow surface reads through it; each endpoint cluster is described by the feature that drives it. Route role gates (`getGroupRoutes()`): reads (`GET /`, `{id}`, `{id}/publications[/{pid}]`, contributors) — Manager, Sub-editor, Assistant, Reviewer, Author, plus `SubmissionAccessPolicy` per note a; participants — Manager, Sub-editor, Assistant; decisions, `DELETE {id}`, `changeLocale`, `version` — Manager, Sub-editor; publication add/version/publish/unpublish/delete — Manager, Sub-editor, Assistant (`StageRolePolicy` on Production for the publish set); publication edit and contributor writes and the metadata/title/data/change-language form components — Manager, Sub-editor, Assistant, Author (`PublicationWritePolicy`; `PublicationAccessPolicy` for the forms); identifier and permission-disclosure forms — Manager, Sub-editor, Assistant; `PUT {id}`, `saveForLater`, `submit` — Manager, Sub-editor, Author; `POST /` — any signed-in user (auto-enrolled as Author). App subclasses (`APP\API\v1\submissions\SubmissionController`) add OJS issue-assignment/payment forms, OMP audience/catalog/publication-dates forms, and OPS `relate` plus author-inclusive re-registrations of the publish set — each cited by its owning spec. Consumers: *Submission wizard* (submit/saveForLater/add), *Editorial decision recording* (decisions), *Publication metadata* (publication forms, changeLocale), *Contributors & affiliations* (contributors), *Publish, schedule & versions* (publish/unpublish/version). The service has no screen of its own: this note is read from the code.

<a id="fn-p"></a>
**p** — OPS: `ops/classes/core/Application::getApplicationStages()` = `[WORKFLOW_STAGE_ID_PRODUCTION]`. `useWorkflowNavigationConfigOPS.js` pushes the `workflow` group only for `EDITORIAL_DASHBOARD`, with the Production item alone; `getPublicationItemsAuthor()` ends with `discussions` (`submission.queries.production`, "Discussions" in `ops/locale/en/submission.po`, rendered by `workflowConfigAuthorOPS.js` `PublicationConfig.discussions` → `DiscussionManager` on the Production stage); `getInitialSelectionItemKey()` returns Title & Abstract for `MY_SUBMISSIONS`. `ops/registry/userGroups.xml`: manager, sectionEditor ("Moderator") and author carry `stages="5"`; reader and editorialBoardMember none. OPS's `Schema::getAvailableEditorialDecisions()` returns `[]` outside Production. Live-probed 2026-09-02: Moderator `sectioneditor.ana` on a queued preprint — "Workflow" › "Production" only (striped), no status box, buttons "Add", "Post the preprint", "Decline Submission", "Assign", the "Preprint" pages ending "Permissions & Disclosure", "Preprint entry"; `author.alex` on a posted preprint — no "Workflow" group, landing "Preprint: Title & Abstract"; `assistant.rita` (Editorial Board Member) — an editorial dashboard with every count at 0 and, on a typed address, the "Error" dialog of note c; every new preprint's Participants list carried both seeded Moderators of its section. The Author's "Discussions" page was driven on this version for *[Discussions](U37-tasks-and-discussions.md)* (2026-12-22). Live-probed 2026-12-23 on this version (K1 to K3; OPS): the same by default, the Editorial Board Member not assigned to the preprint; the assistant role with "Production" ticked is note v19. Live-probed 2026-12-30 on this version (lib/pkp `8b5600c3fc`; OJS, OMP, OPS, two runs, scratch contexts; `lines/stable-3_5_0/shared/playwright/checks/U39-stable-3_5_0/K1/k1.js`, part `ebm`): an Editorial Board Member assigned to one submission, the role's stage boxes as installed, was listed it under "Assigned to me (1)" with "View" on its row; its typed dashboard address gave the panel with the number alone under "Error", "The current role does not have access to this operation.", "OK", and after "OK" the number and "Close" stayed over the same list; "View" was not pressed. "View" pressed by an assigned one, 2026-12-28 on this version (the three apps), ended on the same empty panel under "Error" (note v3 of *[Submissions dashboard](U23-submissions-dashboard.md)*).

<a id="fn-q"></a>
**q** — OMP: `omp/classes/core/Application::getApplicationStages()` adds `WORKFLOW_STAGE_ID_INTERNAL_REVIEW` (= 2); `useWorkflowNavigationConfigOMP.js` pushes the five stage items, a `marketing` group (`settings.libraryFiles.category.marketing` "Marketing"; `audience`, `representatives`, `publicationDates`) for the editorial dashboard only, and the `chapters` / `publicationFormats` pages in both rosters; `omp/pages/workflow/WorkflowHandler.php` adds the `internalReview` op. All belong to *Internal Review stage*, *Chapters & work type*, *Publication formats & proof terms* and [ONIX metadata & export](U74-onix-metadata-export.md). Live-probed 2026-09-02: the five entries, the "Marketing" group ("Audience", "Representatives", "Publication Dates") for the Press Editor, an assigned Funding Coordinator and an assigned Copyeditor alike, absent for the Author; "Chapters" and "Publication Formats" in both rosters. Live-probed 2026-12-23 on this version (K3): the five entries, "Marketing" with its three pages for every editorial role driven and not for the Author, "Chapters" and "Publication Formats" in both views.

<a id="fn-s"></a>
**s** — Seeding: the seeded journal, press and server are `publicknowledge`, their roster accounts sign in with the username doubled, submissions are scratch from the scenario submission endpoint with submitter `author.alex`, and scratch journals come from the context endpoint with throwaway `users[]`. What a key does on this version: `lines/stable-3_5_0/NOTES.md`; states below that a kept script seeded or built on screen are in `K2/k2.js` to `K5/k5.js`. Never change a shared roster submission or a setting of `publicknowledge`. Press seeds pass `series: 'monographs'` there; a series, section or category that names an editor assigns them at the submit in every context, a scratch one included, so the `users[]` of a scratch context carry no `sections`, `series` or `categories`, and `participants[]` is then the whole assignment. A row the submit has already made keeps its flags: `participants[]` cannot change them, which is why scenario 13's second submission is on a scratch journal. **Preprint server:** the seeded server's section stores no abstract word limit, so "Title & Abstract" opens there under an "Error" dialog (note i); scenarios 6, 7, 8, 10, 14, 16, 17, 18, 20 and 21 run on a scratch server with `sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]`, a throwaway `manager`, `sectionEditor` (the Moderator) and `author` accounts standing in for the ones named below; 1, 5 and 11 stay on the seeded server, where nothing opens that page. OPS enrols no Editor: its Editor is `manager.maya` or the throwaway manager. "Review Round 1" below means `decisions: ['sendExternalReview']` with one `reviewRounds` entry (a press's external round, Internal Review skipped); "published from Production" `decisions: ['sendExternalReview', 'accept', 'sendToProduction']`, one `reviewRounds` entry and `published: true` (OJS `issue` Vol 1 No 2; OPS `published: true` alone); "published from Copyediting" `decisions: ['sendExternalReview', 'accept']`, one `reviewRounds` entry and `published: true`. Addresses: `{journal}/dashboard/editorial?workflowSubmissionId={id}` (dashboard), `{journal}/dashboard/mySubmissions?workflowSubmissionId={id}` (My Submissions), `{journal}/workflow/access/{id}`, `{journal}/authorDashboard/submission/{id}`; the entry's name is `workflowMenuKey`. Per scenario. 1: `editor.diana` (OPS `manager.maya`), a `submitted: true` seed; its second contributor is added first on the "Contributors" page (the `contributors[]` key has nothing behind it on this version; `K2/k2.js`, phase `names`). 2: Review Round 1, and a second seed with two `reviewRounds` entries (OMP: both external). 3: Review Round 1 with `participants: [{username: 'copyeditor.carla', role: 'copyeditor'}]`, a second without it; control `editor.diana`; the two bullets that change the stages run on a scratch journal with `manager`, `copyeditor` and `author` accounts, since the box reaches every Copyeditor of the context (`{journal}/management/settings/access`, tab "Roles"). 4: Review Round 1 with `participants: [{username: 'assistant.rita', role: 'funding'}]`; `manager.maya` publishes and is the control; the submission has no issue before the press. 5: as 1, one contributor; the entry's name is replaced by `nonsense`; the page before the dashboard is `{journal}/user/profile`, and the two views are pressed in the side menu, not typed as addresses. 6: the scenario-1 shape by `author.alex`, `author.bea` as the stranger Author, and a draft (`submitted: false`). 7: `decisions: ['sendExternalReview', 'accept']` (OPS a queued preprint) by `author.alex`, a `submitted: true` one by `author.bea`; the copied entry is `publication_license`; control `editor.diana`. 8: `manager.maya`; the seed published from Production has `participants` `sectioneditor.ana` as `sectionEditor`, `layouteditor.leo` as `layoutEditor` and `copyeditor.carla` as `copyeditor` (OPS the throwaway Moderator alone); one published from Copyediting; on OJS one with the first one's decisions and round beside `published: true` and `issue` Vol 2 No 1 (2015), the unpublished issue, which schedules it. The Author's control and the three assigned roles are read before the "Unpublish". 9: `editor.diana`, Review Round 1; control `assistant.rita` as `funding`. 10: a throwaway Moderator as `sectionEditor` in `participants` of both preprints, the declined one `decisions: ['decline']`. 11: Review Round 1 whose entry seeds `reviewer.julia` at `status: 'accepted'` (OJS, OMP), `reader.rosa` everywhere; the Editorial Board Member is `assistant.rita` on OPS, and on OJS and OMP a throwaway `editorialBoardMember` on a scratch journal with one `submitted: true` submission; control `editor.diana` (OPS `manager.maya`). 12: a scratch journal with one account `roles: ['manager', 'layoutEditor', 'author']`, one `['productionEditor']`, one `['author']` and one `['externalReviewer']`; the first submission Review Round 1 with both the first two accounts in `participants` (`layoutEditor`, `productionEditor`); the second Review Round 1 without; the third `submitted: true` with the three-role account as `submitter` and no `participants`, so its one assignment is the Author's; the fourth `decisions: ['sendExternalReview', 'accept', 'sendToProduction']` with that account as `layoutEditor`. 13: `sectioneditor.ana` in `participants` on `decisions: ['sendExternalReview', 'accept', 'sendToProduction']`, one `reviewRounds` entry; control `manager.maya`; the second submission, on a scratch journal, `decisions: ['sendExternalReview', 'accept']` with `participants` `{role: 'sectionEditor', canChangeMetadata: false}`, `{role: 'copyeditor', canChangeMetadata: true}`, `{role: 'editor', recommendOnly: true}` and, on OJS, `{role: 'guestEditor'}` (a press has no such role). 14: a scratch journal, press or server with `manager` and `author` accounts, so the "Declined" count and the mailbox are the test's own, on OJS with `issues: [{volume: 1, number: 2, year: 2014, published: true}]`; `decisions: ['initialDecline']` (OPS `['decline']`), a second `submitted: true` submission and a draft, all by the Author; the mailbox is the Author's address in the mail catcher, Mailpit at the slot's port (8025 on slot 0); every entry of the draft's "Workflow" group is pressed, its absent "Delete" read against the declined seed's (PRINCIPLES M4), its decision buttons (A17) neither pressed nor asserted. 15: a scratch journal with `payments: {enabled: true, currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: <any text>, publicationFee: 50}`, accounts `manager`, `copyeditor` and `author`, the seed `decisions: ['sendExternalReview', 'accept']` with the Copyeditor in `participants`; the control the same with `publicationFee: 0`. 16: a scratch journal with `metadata: {citations: 'off', dataAvailability: 'request'}` (this version has no `funders` item, a 400), one `submitted: true` seed; control `manager.maya` on `publicknowledge`, whose `citations` is at `request`. 17: a scratch journal with `manager`, `['sectionEditor', 'copyeditor']` (OPS `['sectionEditor']`) and `author` accounts; two seeds `decisions: ['sendExternalReview', 'accept']` (OPS two queued preprints), the first with the Section Editor as `copyeditor` (OPS no `participants`), the second as `sectionEditor`; the empty decision area is read against the Journal Manager's two buttons on the same entry, and the missing sentence of A16 is not asserted. 18: `manager.maya` and `author.alex` (OPS throwaway), one seed published from Production (on OMP with a past `datePublished`, the date "All Versions" then shows) and one with the same decisions, not published; the version's title is typed in the editor once it is ready (`K4/k4.js`, phases `versions` and `second`). 19: `manager.maya`, `decisions: ['sendExternalReview', 'accept']` with one `reviewRounds` entry for both; the first beside `published: true` and, on OJS, `issue` Vol 2 No 1 (2015), on OMP a `datePublished` in the future, which schedules the monograph (test run 2026-12-23: bubble "Scheduled", "Unschedule" offered); the decision page is walked with "Skip this email" or "Continue" to the last step. 20: a scratch journal with the three-role account of 12, a `productionEditor` and an `author` (OPS an account `['manager', 'author']` and a second `manager`, with the first one's declined preprint alone); the first account is `submitter` of a Review Round 1 seed and of a declined one (as in 14), both without `participants`, and is `layoutEditor` in `participants` of the other Author's declined one; A12's dialog is answered "OK" after the landing and after every press of the round, and neither the dialog, the decision buttons (A13) nor what "Add Reviewer", "Upload" and the reviewers' list show there is asserted; a "Notify" or "Add discussion" window left unsaved leaves a row "—" in the discussions. 21: OPS, a scratch server with `manager`, `sectionEditor`, `editorialBoardMember` and `author` accounts; one `submitted: true` preprint with the Moderator (`sectionEditor`) and the Editorial Board Member (`editorialBoardMember`) in `participants`; the boxes are pressed on Settings › Users & Roles › "Roles", as in 3.

<a id="fn-a1"></a>
**f-a1** — `PKPWorkflowHandler::index()` and `access()` redirect to `dashboard/editorial` with `workflowSubmissionId` only; the stage id that `identifyStageId()` resolved and `WorkflowStageAccessPolicy` checked is dropped. `useWorkflowMenu.js` would honour a `workflowMenuKey=workflow_{stageId}` if one were appended. Live-probed 2026-09-02 (OJS, OMP): `workflow/index/{id}/4`, `/5`, `workflow/editorial/{id}`, `workflow/production/{id}` (and on OMP `workflow/internalReview/{id}` on a monograph with no internal round) on a submission in Review Round 1 all landed on "Review Round 1" (`workflowMenuKey=workflow_3_{round}`); OPS has one stage, so the landing and the named stage coincide. Live-probed 2026-12-23 on this version (K1; OJS, OMP, OPS): the forwards landed at the usual entry whatever stage the address named, unreached ones included.

<a id="fn-a3"></a>
**f-a3** — `PKPWorkflowHandler::authorize()` adds `SubmissionCompletePolicy` (`user.authorization.submission.incomplete.workflowAccessRestrict`) for every op except `access`; the dashboard page (`PKPDashboardHandler`) and the API `get` route (`PKPSubmissionController::authorize()`, `requiresSubmissionAccess` only) add none. Live-probed 2026-09-02 (OJS, OMP, OPS, `manager.maya`, a `submitted: false` seed): the dashboard address and `workflow/access/{id}` both opened the draft's panel (bubble "Incomplete"; OPS "Production"; the full menu); `workflow/index/{id}/1` (OPS `/5`) gave the authorization-denied page "Workflow access for incomplete submission is restricted.". Live-probed 2026-11-19 (drift sweep; OJS, OMP, OPS, two runs; the Journal Manager): the draft's "Title & Abstract" opened under "Error" / "Workflow access for incomplete submission is restricted." / "OK" (note b). Live-probed 2026-12-23 on this version (K1; OJS, OMP, OPS): refused under the dialog were "Title & Abstract", "Metadata", "References" and "Permissions & Disclosure" for the Journal Manager, the first three for the Author; "Contributors", "Galleys", "JATS XML", "Issue", "Preprint entry", "Chapters", "Publication Formats", "Catalog Entry", the "Marketing" pages, the OPS Author's "Discussions" and every stage entry opened without one. On OMP "Permissions & Disclosure" pressed right after "Catalog Entry" also logged `TypeError: Cannot set properties of null (setting 'canSubmit')`, with nothing on the screen beyond the dialog. The manager assigned a participant on the draft, and it was stored.

<a id="fn-a4"></a>
**f-a4** — Note j: `Schema::getPropertyStages()` skips the global Manager/Site-admin fallback when `$this->reviewAssignments` contains an undeclined, uncancelled assignment for the current user, so `currentUserAssignedRoles` stays empty on every stage; `useWorkflowPermissions.js` then yields `accessibleStages: []`, `canAccessPublication: false` and `canAccessEditorialHistory: false` ("Library" only), while the page-level `SubmissionAccessPolicy` and `Repo::user()->getAccessibleWorkflowStages()` have no such exclusion, so the panel opens (200). Live-probed 2026-09-02 (OJS, OMP; scratch contexts `u24d8`, a user with the manager and reviewer roles accepted on one seed): as note j records; the missing contributors' line (the title rendered in that slot) was seen on both apps. Control, same day: the same user on a second seed where their review request had been declined got the full manager's screen ("Round 1 Status" / "All reviews are confirmed and a decision is needed.", decision buttons, "Participants" with "Assign"), so the undeclined assignment is the condition. OPS has no reviewer role. Live-probed 2026-11-20 (OJS, OMP, two runs each; scratch contexts, a user with the manager and Reviewer roles accepted on a submission in External Review Round 1): the submission was not under their "Assigned to me" (0); its typed Contributors address opened the panel and was rewritten to the round's entry (`workflow_3_{round}`) with the no-access box; header buttons "Library" on OJS, "Library" and "Monograph" on OMP, no contributors' line; the box on every stage entry ("Submission", "Review", "Copyediting", "Production"; OMP also "Internal Review" and "External Review"); pressing the OJS "Review" entry logged no script error. Control: the same user on a submission they do not review got "Publication: Contributors", "Activity Log", "Library" and the full roster. Live-probed 2026-12-23 on this version (K3; OJS, OMP; a manager and an Editor with a review request): the shell from the invitation on, once accepted and once the review was in; the usual screen once declined. "Assigned to me (0)"; "Active submissions", the scheduled and the published lists showed the row without "View" and with the notice A4 quotes. The shell's header: "Library" in review, "Preview", "Library" scheduled, "View", "Library" published, each with "Monograph" on OMP; "Payments" is note f's. Live-probed 2026-12-23 on this version (K1, `PART=revman`; OJS, OMP, two runs each; a manager and an Editor with an accepted review request, on a submission in Copyediting and one in Production, neither scheduled nor published): the header had "Preview" and "Library" (OMP also "Monograph"), no contributors' line and no "Activity Log", and the no-access box stood on "Submission", "Review" (OMP "External Review"), "Copyediting" and "Production"; control: the same two users on submissions they do not review got the contributors' line, "Activity Log" and the "Publication" group. The button's condition asks for the stage and the status and not for the reader (note f).

<a id="fn-a5"></a>
**f-a5** — What the entry covered changed between probes. Live-probed 2026-09-02 (OJS, OMP, OPS, `editor.diana` / `manager.maya`): `{journal}/workflow/index/{id}` and `{journal}/workflow/index/{id}/9` both answered HTTP 500 with an empty document (no title, no text) and the browser stayed on the typed address; no API request was made. The server log named, for both, an uncaught error in `PKPWorkflowHandler::identifyStageId()` (`WorkflowStageDAO::getPathFromId()` called with `null`, and an assertion that the path is not null), raised during `authorize()` before any access policy answered. Live-probed 2026-09-28 (OJS, OMP, OPS, two runs each, a scratch Journal Manager): those two addresses now answer 200 with the access-denied page "A workflow stage was not specified." (Rule 2d, note b), and the blank page comes from the stage-naming addresses typed with no submission id: `workflow/submission`, `workflow/externalReview`, `workflow/editorial`, `workflow/production`, `workflow/index` (all three apps) and `workflow/internalReview` (OMP) each answered HTTP 500 with an empty `main`, for the scratch Journal Manager, Editor, Section Editor and Author on OJS and OMP and the Journal Manager, Moderator and Author on OPS, both runs; the server log names `Call to a member function getData() on null` in `SubmissionCompletePolicy::dataObjectEffect()` (`Repo::submission()->get()` of the missing id returns null and is not checked), the policy `PKPWorkflowHandler::authorize()` adds for every op but `access`. The same addresses with an id forwarded to the dashboard. `workflow/access` with no id answers 404 "404 Not Found" instead, through `SubmissionRequiredPolicy`. The 2026-09-02 and 2026-09-28 answers for `workflow/index/{id}` and `/9` most likely differ by the PHP's assertion setting rather than by the app build (the 2026-09-02 log names an assertion): walked 2026-10-02 on installs whose PHP runs `zend.assertions = 1` (OJS, OMP, OPS `main`, the issue report's Evidence), `workflow/index/{id}` without a stage number again answered HTTP 500 with a blank page, from `identifyStageId()`'s `assert()` (note b). On such a PHP `workflow/index` with no id at all fails in that `assert()` first, and stays blank with the issue report's fix applied; with assertions off it reaches `SubmissionCompletePolicy` like the other addresses and the fix turns it into the 404, read in the code and not walked. Live-probed 2026-12-23 on this version (K1; OJS, OMP, OPS): HTTP 500 and a blank page with no number, an unknown number and a deleted submission's number, for every role tried; on OPS with a number, the Production forms, and the Submission form for a deleted submission.
Issue report: [docs/issues/U71-OMP9-stage-address-without-number-blank-page.md](../../../../docs/issues/U71-OMP9-stage-address-without-number-blank-page.md), filed as [pkp-e2e#559](https://github.com/pkp/e2e/issues/559).

<a id="fn-a6"></a>
**f-a6** — Note g: the review stage's own item (`workflow_{stageId}`, pushed by `getWorkflowItem()` with the rounds as children) is selectable like any entry, and `WorkflowSubmissionStatus.vue` then has no selected round, so it takes the past-round branch (`workflow.submissionInNextReviewRound`) while the stage config renders the round panels without action items. Live-probed 2026-09-02 (OJS, OMP): on a one-round seed in Round 1 and on a two-round seed in Round 2, selecting "Review" / "External Review" gave heading "Workflow: Review" / "Workflow: External Review", address `workflowMenuKey=workflow_3`, the language line, "Status" / "The submission has been advanced to the next round of review", the panels "Revisions Uploaded", "Files for Review", "Reviewers", … and no `workflow-action-items` region; each press folded or unfolded the rounds and kept the entry selected. Whose contents (2026-09-02, OJS three-round seed with a file uploaded into Round 1, and OMP): the stage entry requested `…/submissions/{id}/files?fileStages=15` and `…?fileStages=4` with no `reviewRoundIds`, where each round entry requests `…?fileStages=4&reviewRoundIds={round}`; so "Files for Review" on the stage entry listed the Round 1 file while "Review Round 3" listed "No Items", and "Reviewers" on the stage entry read "No Items" while every round listed "Julia Reviewer" / "Request Accepted". Live-probed 2026-09-28 (Rules 8a, 8b; OJS, OMP, two runs each; scratch contexts, a submission in Review Round 1 with one reviewer invited; the Editor, an assigned Section Editor and the Author): on the stage entry "Add Reviewer" requested `…/grid/users/reviewer/reviewer-grid/show-reviewer-form?selectionType=1&submissionId={id}&stageId=3&reviewRoundId=undefined` (200) and the window "Add Reviewer" held only "Invalid review round."; under "Review Round 1" the same button opened the reviewer search. The Author (OJS "Review", OMP "External Review"): pressed from the round, the address took `workflowMenuKey=workflow_3` and the heading changed while "Round 1 Status" / "Awaiting responses from reviewers." and the round's panels stayed; typed with that key, the heading alone and an empty primary region; `TypeError: Cannot read properties of null (reading 'id') at Object.getPrimaryItems` once on the first press and twice per typed visit, on both apps. The rounds folded and unfolded on each press in the author's view as in the editorial view. The round-less key is the one the screen itself writes. Live-probed 2026-09-29 (Rule 8b; OJS, OMP, two runs, English and French; a submission in Review Round 1, Internal Review Round 1 on a press): the Author pressing "Review" (OJS) or "Internal Review" (OMP) from "Submission" got `workflowMenuKey=workflow_3` / `workflow_2` and the heading "Workflow: Review" / "Workflow: Internal Review" over the Submission entry's "Status" box ("The submission is currently in the Review stage." / "… Internal Review stage.") and its panels ("Submission Files" and the discussions panel), and each press logged `TypeError: Cannot read properties of null (reading 'id') at Object.getPrimaryItems` (Vue error handler). On this version the review stage's editorial panels (`workflowConfigEditorialOJS.js`, `workflowConfigEditorialOMP.js`) read nothing from the missing round, so the editorial view logs no error, while `workflowConfigAuthorOJS.js` and `workflowConfigAuthorOMP.js` read `selectedReviewRound.id` (note v16, seen so). The Author pressing the entry from "Production" kept that entry's "not yet been initiated" box under the new heading (note g). Live-probed 2026-12-23 on this version (K2; OJS "Review", OMP "External Review" and "Internal Review"; the Editor): "Upload" and "Upload/Select Files" opened the two windows A6 names, each reading only "Invalid review round."; the listed files downloaded and "Add discussion" opened its form.
Issue report: [docs/issues/U71-OMP7-review-stage-entry-page-of-no-round.md](../../../../docs/issues/U71-OMP7-review-stage-entry-page-of-no-round.md), filed as [pkp-e2e#557](https://github.com/pkp/e2e/issues/557).

<a id="fn-a8"></a>
**f-a8** — The dashboard page gate (`PKPDashboardHandler::__construct()`, note a) lists `ROLE_ID_SITE_ADMIN` for `editorial`, `WorkflowHandler::__construct()` (note b) lists `SITE_ADMIN`, and `SubmissionAccessPolicy` admits a Site Administrator to any submission, while the panel's `GET api/v1/{context}/submissions/{id}` and the list requests resolve roles per context. A Site Administrator with no role at all in a journal does not occur: `PKPContextService::add()` enrols the creating user in the journal's default manager group, and a journal keeps an account's last role. A refusal at the editorial dashboard was recorded on 2026-08-02 (the reviewer-management claim check, OJS: "The current role does not have access to this operation.") for an administrator believed role-less; on 2026-09-02 the case could not be arranged (the scratch contexts list `admin` as "Journal manager" / "Press manager" / "Preprint Server manager"). Live-probed 2026-09-28 (OJS, OMP, OPS, two runs each; scratch contexts in which `admin` was given a second role through the scenario tooling and their Journal Manager role then ended on their edit page, read after a fresh sign-in): with Reader left, `{journal}/dashboard/editorial?workflowSubmissionId={id}` for a submission `admin` was assigned to and for one they were not opened no workflow ("Error" / "The current role does not have access to this operation."); with Section Editor left (Series editor on OMP, Moderator on OPS) and `admin` a participant on one of the two submissions, the same address opened the panel for both, the unassigned one included, every request 200: header "Activity Log", "Library" (OPS "Preview" first), the full editorial page roster, while "Assigned to me (1)" listed only the assigned submission. The older addresses of Rule 2a were not typed in these states. Control: `admin` with the manager role opened the dashboard, the dashboard address and `workflow/access/{id}` normally (2026-09-02). Seen on this version 2026-12-22 and 23 in the *Discussions* build (`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K3/check.js`, `PART=adminonly`; OJS, OMP, OPS, two runs; `admin`'s manager enrolment taken off a scratch context in the database, with Reader left and with no role left alike): `dashboard/editorial?workflowSubmissionId={id}&workflowMenuKey=workflow_5` kept its address, "Error" / "The current role does not have access to this operation." / "OK" opened, and the page behind was headed "undefined (1)" and listed the context's one submission. `Repo::submission()->getDashboardViews()` filters the views by the user's roles in the context, so none is left and `DashboardPage.vue` prints the missing view's name; `GET submissions/{id}` does not list the Site Administrator among its roles (note a). Section Editor left was not driven there. Live-probed 2026-12-23 on this version (K1, note v13) the panel of an unassigned submission with Section Editor left failed in the page's script: `TypeError: object is not iterable (cannot read property Symbol(Symbol.iterator))`, on the three apps, both runs. `Schema::getPropertyStages()` takes the global roles with `array_intersect([MANAGER, SITE_ADMIN], …)`, which keeps the array's keys, so for a Site Administrator who is no manager a stage's `currentUserAssignedRoles` reaches the page as an object, not a list, and `useWorkflowPermissions.js` cannot read it. The 2026-09-28 reading above (the whole panel for an unassigned submission) is the development line's and does not hold here.

<a id="fn-a9"></a>
**f-a9** — `PKPWorkflowHandler::access()` and `index()` run `SubmissionRequiredPolicy` before any redirect; for an id that no longer exists the policy's failure is a 404 with no template. Live-probed 2026-09-02 (OJS, OMP, OPS, `manager.maya`, after confirming "Delete" on a declined seed): `workflow/access/{id}` → 302 to the `/en/` form → HTTP 404, page body exactly "404 Not Found" (`h1` "404 Not Found"), no journal chrome, no forward; the dashboard address for the same id gave the panel shell with "Error" / "Invalid submission." / "OK" (note c). Live-probed 2026-12-23 on this version (K1; signed out and as the manager): the bare page, no title, header, menu or link, on a dead article (OJS) or preprint (OPS) and its file, an unknown page, an announcement, a category (OMP, OPS), an unknown journal, press or server, and `workflow/access/{id}` of a deleted submission. A dead book and its file (OMP) and a dead issue (OJS): Login for the visitor, an access-denied page for the manager. The "Tasks" entry of a new submission that needs an editor (`SubmissionNotificationManager`) opened a stage-naming address: forwarded on OJS and OMP, "A workflow stage was not specified." on OPS ([docs/issues/U05-OPS3-ops-task-link-workflow-stage-not-specified.md](../../../../docs/issues/U05-OPS3-ops-task-link-workflow-stage-not-specified.md)); the entry was gone once the submission was deleted.
Issue report: [docs/issues/U24-A9-not-found-page-bare.md](../../../../docs/issues/U24-A9-not-found-page-bare.md), filed as [pkp-e2e#575](https://github.com/pkp/e2e/issues/575). The stage-naming addresses of a deleted submission, walked 2026-10-02, show the blank page of A5: [pkp-e2e#559](https://github.com/pkp/e2e/issues/559) ([docs/issues/U71-OMP9-stage-address-without-number-blank-page.md](../../../../docs/issues/U71-OMP9-stage-address-without-number-blank-page.md)).

<a id="fn-a11"></a>
**f-a11** — `ops/locale/fr_CA/submission.po` holds empty texts for `submission.publication`, `submission.queries.production`, `publication.publish`, `publication.unpublish`, `publication.status.unscheduled`, `publication.status.published` and `submission.status.scheduled`, and `lib/pkp/locale/fr_CA` has none of them, so each shows as its code; `editor.submission.schedulePublication` is empty there too but has a French text in `lib/pkp/locale/fr_CA/editor.po`; "All Versions", "Version" and "Unpublished" have French texts (read at this version's commits). Live-probed 2026-09-29 and 2026-09-30 on the development line, whose French file holds the same empty texts (OPS, two runs each; scratch contexts with UI languages English and French (Canada); the context's manager and the Author; every page read at `/fr_CA/dashboard/editorial?workflowSubmissionId=N` and the Author's `/fr_CA/dashboard/mySubmissions?…`, paired entry by entry with the same walk in English): the codes of A11 on the preprint's frame; the "Delete" dialog read French ("Supprimer" / "Êtes-vous certain-e de vouloir supprimer définitivement cette soumission ?", "Confirmer", "Annuler"; Rule 19). Live-probed 2026-12-23 on this version (K2, K6): the codes of A11 for the three roles; also `##submission.status.scheduled##` as a scheduled preprint's bubble, `##submission.queries.production##` over the discussions on the manager's and the Moderator's "Production" page, and codes in the "Post", "Unpost" and "Unschedule" windows (*Publish, schedule & versions*). In "All Versions" the only version read "Version 1 : ##publication.status.unscheduled##", a second one beside a posted one "Non publié-e".
Issue report: [pkp-e2e#548](https://github.com/pkp/e2e/issues/548) ([docs/issues/U49-A10-ops-french-date-posted-raw-key.md](../../../../docs/issues/U49-A10-ops-french-date-posted-raw-key.md)). A press lacks French texts of its own, which the entry leaves out: "External Review" (`workflow.review.externalReview`), an internal round's bubble and heading (`submission.stage.internalReviewWithRound`) and the work types (`common.publication`, `submission.workflowType.editedVolume.label`); an external round has its French text ("Évaluation (Cycle 1)").

<a id="fn-a12"></a>
**f-a12** — The editorial stage config's review-round "Files for Review" panel requests `GET api/v1/{context}/submissions/{id}/files?fileStages=4&reviewRoundIds={round}`; `PKPSubmissionFileController::getMany()` narrows the allowed file stages to `Repo::submissionFile()->getAssignedFileStages()` for the reader's stage assignments, which for an Author excludes review files (4), and answers 403 `api.submissionFiles.403.unauthorizedFileStageId` "You are not allowed to access these files.", shown through `useFetch` as the "Error" dialog (note c). Live-probed 2026-10-19 (Rule 20; OJS `ccorino` on submission 2, Review Round 1; OMP `afinkel` on submission 2, External Review Round 1; two runs each, as note r): the dialog on landing, on a reload, and before every press of "Review" / "External Review" and "Review Round 1", none on the other stages; the request answered 403 `{"error":"You are not allowed to access these files."}` (a refusal, no server error); after "OK" the panel stayed, "Files for Review" reading "No Items" where `dbarnes` saw the round's file (OJS file 14, OMP file 15 "chapter1.pdf"). OPS has no review stage and showed no dialog. Live-probed 2026-12-23 on this version (K3, K5; OJS, OMP; a manager and an Editor who are only the Author): the dialog on landing, on every reload and on every press of the review stage's entry and of each round (past, declined, Internal Review), of "Copyediting" and of "Production" once reached, on submissions in those stages and on published and scheduled ones; none on "Submission", on a stage not reached or on a skipped one; none on OPS. `GET api/v1/submissions/{id}/files` answered 403 for `fileStages=4` (external round), `19` (internal), `6` (Copyediting) and `11` (Production).
Issue report: [pkp-e2e#1041](https://github.com/pkp/e2e/issues/1041) ([docs/issues/U24-A12-A13-OPS6-author-editor-editorial-view-refused.md](../../../../docs/issues/U24-A12-A13-OPS6-author-editor-editorial-view-refused.md)).

<a id="fn-a13"></a>
**f-a13** — `Schema::getAvailableEditorialDecisions()` → `checkDecisionPermissions()` (`lib/pkp/classes/submission/maps/Schema.php`) looks for the user's manager or sub-editor stage assignments on the stage and, finding none, falls back to the user's manager-level group, so the decision buttons render; `DecisionAllowedPolicy` (`classes/security/authorization/internal/`) finds the user's Author stage assignment on the stage, skips it as not editorial, and denies with `editor.submission.workflowDecision.disallowedDecision`. Live-probed 2026-10-19 (Rule 20; OJS, OMP, as note r, two runs each): on "Review Round 1" / "External Review" round 1 the buttons "Request Revisions", "Accept Submission", "Create New Review Round", "Cancel Review Round", "Decline Submission"; "Request Revisions" opened its window ("Require New Review Round", "Next") as it did for `dbarnes`; "Next" went to `user/authorizationDenied?message=editor.submission.workflowDecision.disallowedDecision`, "You do not have permission to record this decision on this submission.". Not pressed that day: the other decision buttons, "Add Reviewer" and "Upload". Live-probed 2026-12-23 on this version (K5; the three apps): pressed as the manager and the Editor who are only the Author, each ended on the same page with nothing recorded: "Send for Review" / "Send to External Review", "Send to Internal Review", "Accept and Skip Review", "Decline Submission", "Accept Submission", "Create New Review Round", "Request Revisions" (its window first on an external round alone), "Send To Production", "Cancel Copyediting", "Back To Copyediting", "Revert Decline"; on OPS "Decline Submission" and "Revert Decline". "Cancel Review Round" was seen, not pressed. The other refusals are note v18. The same fallback answers a Journal Manager whose only assignment is as Copyeditor: live-probed 2026-12-29 on this version (OJS, OMP, two runs each), "Send To Production" and "Cancel Copyediting" on Copyediting each ended on the same page with nothing recorded.
Issue report: [pkp-e2e#1041](https://github.com/pkp/e2e/issues/1041) ([docs/issues/U24-A12-A13-OPS6-author-editor-editorial-view-refused.md](../../../../docs/issues/U24-A12-A13-OPS6-author-editor-editorial-view-refused.md)).

<a id="fn-a16"></a>
**f-a16** — The decision area is `workflowConfigEditorial{OJS,OMP,OPS}.js` (ui-library), which adds each button with `addItemIf(…, isDecisionAvailable(submission, …))` and nothing when none is available. `isDecisionAvailable()` reads `submission.availableEditorialDecisions`, which pkp-lib `Schema::getAvailableEditorialDecisions()` fills only when `checkDecisionPermissions()` finds the reader's non-recommend-only manager or sub-editor assignment on the stage, or, unassigned, a manager-level group. The sentence's last renderer, `templates/workflow/editorialLinkActions.tpl` (`{elseif !$editorsAssigned && …}`), was unreachable from 3.5's Vue page; pkp/pkp-lib#10766 (`fca196cf22` on `main`, `0daad598b6` on `stable-3_5_0`) removed `PKPWorkflowHandler::editorDecisionActions()`, and `aa21077eb7` the template. On 3.4 that template's first branch, `{if count($decisions) || count($recommendations)}`, is taken whenever the stage has decisions, and since pkp/pkp-lib#7631 (`f75706ba57`, 2022-01-18, for pkp/pkp-lib#7265) `$decisions` is `getStageDecisionTypes($stageId)` whether an editor is assigned or not; on 3.3 the decisions were built only `if (!empty($editorsStageAssignments) …)`. The recommending editor's sentence `editor.submission.recommendation.noDecidingEditors` moved to `WorkflowRecommendOnlyControls.vue` and still shows (U34 note p). Live-probed 2026-12-03 on `main`, `stable-3_5_0` and `stable-3_4_0`, PKP's default test dataset (pkp/datasets `994f19cf`), with every manager-level and Section Editor assignment removed from the submission and `dbuskins` given the Copyeditor role and assigned as Copyeditor (written in the database); kept check `shared/playwright/checks/U24/A16/walk.js`. OJS submission 3 and OMP submission 1 (Copyediting): the unassigned Journal / Press Manager `rvaca` got "Send To Production" and "Move to Review" (3.5 and 3.4 "Send To Production" and "Cancel Copyediting"), `dbuskins` an empty decision area, on all three lines, and no sentence anywhere. OPS preprint 1 (Production, queued): `rvaca` got "Post the preprint" and "Decline Submission" on all three lines. OPS preprint 2 (posted): `main` no button, 3.5 "Post the preprint", 3.4 the sentence "Assign an editor to enable the editorial decisions for this stage." in the decision box, the one place it showed. Live-probed 2026-12-23 on this version (K5): note v12. The sentence's text is still in 47 of the 66 `submission.po` files (`editor.submission.decision.noDecisionsAvailable`; read in the files).

<a id="fn-a17"></a>
**f-a17** — The buttons come from `Schema::getAvailableEditorialDecisions()` (note f-a13), which does not look at whether the submission is complete; `PKPSubmissionController::authorize()` adds `SubmissionCompletePolicy` for `addDecision`, so `POST api/v1/{context}/submissions/{id}/decisions` answers 401 `user.authorization.submission.incomplete.workflowAccessRestrict`, shown as the "Error" window (note c). "Post the preprint" (OPS) moves the panel to `workflowMenuKey=publication_titleAbstract`, whose form request is refused by the same policy (notes b, f-ops4). This version's OJS Submission stage has no "Schedule For Publication" (`workflowConfigEditorialOJS.js`). Walked 2026-10-02, OPS `main` (ops c8af945bb7, lib/pkp 3dc90c81a6, ui-library 280f98c5), PKP's default test dataset (pkp/datasets e8dafbc, PostgreSQL), by `WALK=act` of `shared/playwright/checks/issues/preprint-draft-labelled-production/walk.js`: `ccorino` began "u24d draft" in "Make a Submission" and left the wizard; `dbarnes` typed `dashboard/editorial?workflowSubmissionId={id}`; the panel opened (bubble "Production", [OPS3](#ops3)) and offered "Post the preprint" and "Decline Submission"; pressing "Post the preprint" opened an "Error" window "Workflow access for incomplete submission is restricted." / "OK". The same buttons were offered with the OPS3 report's fix applied. Recorded in the OPS3 issue report's Impact and Evidence ([docs/issues/U24-OPS3-preprint-draft-labelled-production.md](../../../../docs/issues/U24-OPS3-preprint-draft-labelled-production.md)). Live-probed 2026-11-19 (drift sweep; OPS, two runs, scratch server; the Journal Manager): pressing "Post the preprint" on a draft's "Production" entry moved the panel to "Preprint: Title & Abstract", where "Error" / "Workflow access for incomplete submission is restricted." / "OK" opened. Live-probed 2026-12-18 (Rule 2c; OJS, OMP, OPS `main` at ojs 4c408499cf, lib/pkp 1053851c56, ui-library e54cd430; scratch contexts, two runs, one `submitted: false` draft per button, submitter the context's Author; kept check `shared/playwright/checks/U24/I1218/i1218.js`, phase `draft`): the Journal Manager at `dashboard/editorial?workflowSubmissionId={id}` found OJS "Send for Review", "Accept and Skip Review", "Decline Submission"; OMP "Send to External Review", "Accept and Skip Review", "Decline Submission", "Send to Internal Review"; OPS "Post the preprint", "Decline Submission". Each decision button opened its page at `decision/record/{id}?decision={n}` ("Decline Submission" with the one step "Record Decision"; "Send for Review", "Accept and Skip Review", "Send to External Review", "Send to Internal Review" with "Continue" then "Record Decision"); "Record Decision" sent `POST …/submissions/{id}/decisions`, answered 401 as above, and the "Error" window opened over the page; it was read after "Record Decision", after "OK", after a reload of the decision page and after reopening the panel: the decision page stayed, no `edit_decisions` row was written, the `submissions` row was unchanged with `submission_progress` still `start`, and the panel showed the same bubble ("Incomplete"; OPS "Production") and buttons. "Post the preprint" (OPS) moved the panel to "Preprint: Title & Abstract" under the same "Error" window, nothing written. The assigned Section editor / Series editor / Moderator was offered the same buttons and their "Decline Submission" got the same 401; the Site Administrator (holding Journal Manager) was offered the same buttons. No server error. Live-probed 2026-12-23 on this version the entry held on this version (note v14).

<a id="fn-a18"></a>
**f-a18** — The panel's body is ui-library `src/components/Modal/SideModalLayoutMenu2Columns.vue`: a 16rem menu, the content and a `w-96` column side by side under `min-w-fit` (549 pixels on a publication page, 1063 on a stage page), below a header whose row of buttons (`WorkflowPage.vue` header slots, note f) does not wrap; the header sits outside the panel's scrolling area, which takes what height is left. A separate fault from the back office's side menu at the same zoom, whose reach section names it (`docs/issues/pkp-lib-12559-backend-no-reflow-at-400-zoom.md`, "Reach"; pkp/pkp-lib#12559). Live-probed 2026-12-18 (Rules 1, 6, 7; OJS, OMP, OPS `main` at ojs 4c408499cf, lib/pkp 1053851c56, ui-library e54cd430; scratch contexts, two runs; kept check `shared/playwright/checks/U24/I1218/i1218.js`, phase `zoom`; a viewport of 320 × 256 CSS pixels standing for a 1280 × 1024 window at 400 %, with 640 × 512 for 200 % and 1280 × 1024 as control): the Journal Manager on a published submission, one in Copyediting (OPS: a queued preprint) and one at the Submission stage (OJS, OMP), and the Author on the published one. At 400 % the panel was 298 pixels wide at x 22; its scroll width 481 / 628 in Copyediting and 473 on the queued preprint, 381 / 528 on the Submission stage (OJS / OMP), 298 for the Author; the header 201 to 233 pixels tall in a 256-pixel viewport, the scrolling area below it 0 pixels tall on every read; a mouse-wheel turn over the panel left its scroll position at 0, scrolling the page left the header buttons where they were; header buttons outside the window but the first: "View" (193–252) shown, "Activity Log", "Library", (OMP "Monograph") outside; focusing the last header button did not bring it into view. At 200 % the scrolling area was 191 pixels tall, the menu and page reachable. At 1280 × 1024 everything fitted (panel 1190 wide, scrolling area 795). The measures above are the development line's, whose header row on a published submission holds one button more. Live-probed 2026-12-23 on this version (K1, K6, `i1218.js`; OJS, OMP, OPS). At 320 × 256: panel 298 wide at x 22, the area below the header 0 on every read, manager and Author, short and long title; header 233 tall (published), 201 (Copyediting, Submission, the Author's); the panel's scroll width 445 published on OJS and OPS and 592 on OMP, 481 / 628 in Copyediting, 381 / 528 on the Submission stage (OJS / OMP), 298 for the Author; "View" at 193–252 in the window, "Activity Log" at 268–376, "Library" at 392–467 and OMP's "Monograph" at 483–614 outside it; on the Submission stage "Activity Log" at 204–312 inside. The wheel, scrolling the page and Tab brought nothing below the header into view. At 640 × 512, the Journal Manager on a published submission, area below the header: titles of 50, 90 and 140 characters 195, 139 and 55 on OJS and OPS and 0 on OMP, about 200 characters 0 on all three; a title of a few words 283 on OJS and 191 on OMP; the Author with the 200-character title 171. The buttons keep their width, so the names and the title wrap in what is left beside them. The scratch contributor's name was one unbroken word of about 25 characters, which makes the header taller (four lines on OMP), so a shorter name leaves somewhat more; on OMP at 90 characters the header was 609 tall in a 512-pixel window. At 853 × 683 (150 %) the 50, 90 and 140 titles left 282 or more; at 427 × 341 (300 %) 0 for the manager on every submission tried and 52 for the Author with a short title. At 1280 × 1024: panel 1190 wide, area 795.

<a id="fn-a19"></a>
**f-a19** — The reload is ui-library `useWorkflowDataSubmissionPublication.js::refetchSubmissionPublication()`: `GET submissions/{id}` and `GET submissions/{id}/publications/{id}` sent together; the galley rows come from the second. Each request reports to `src/stores/progressStore.js` through `useFetch.js`. `fetchStarted()` sets the screen's count back to 0 when the screen already has one, where it should do so only when it has none, so two running requests count as one and the first `fetchFinished()` brings the count to 0. In the file since it was added (ui-library `72c3280b`, 2024-12-09, pkp/pkp-lib#10663), and the same file on this version (read in OJS). By the code (`modalStore.js`), a window closed after a save in it lays the full-screen cover over the page until the reload is done; one closed without a save, such as the upload window left with "Cancel", gets no cover. Live-probed 2026-12-23 (Rule 4; OJS, OPS `main` at ojs feb8569a37, ops 4fca3df436, lib/pkp 9329705245; scratch contexts, the Journal Manager; kept check `shared/playwright/checks/U24/spinner-1223/spinner.js`; the submission's answer handed to the page after 1.5 s, the version's after 3 s): "Change File" on a galley, then "Cancel" in the upload window: the spinner showed about 0.1 to 0.2 s after the two requests went out, went out about 50 ms after the submission's answer, and the version's answer came 1.5 s later (both apps); no server error. The stale row menu was read the same day in the galleys suites (OJS, OPS, the version's answer held 1.5 s): "Edit", "Delete" for the remote galley just made local, on 4 of 4 runs per app; the spinner was not read in those runs. Live-probed 2026-12-23 on this version (K2): on "Galleys" (OJS, OPS) as the entry says, with either request the slower one. On "Submission Files" › "Upload" › "Cancel" (OJS, OMP), the submission's and the version's answers held 1.5 and 3 s, either way round, the page also asked for the file list and the participants, and the spinner went out about 50 ms after the file list came, at least 1.6 s before either held answer.

<a id="fn-a20"></a>
**f-a20** — `WorkflowPage.vue` keys each item of the main column by its index, component and namespace, which are the same for every publication page built on `WorkflowPublicationForm.vue`, so going from one to another keeps the one component. Its `watch(relativeUrl)` fetches the new form without clearing the old one: `useFetch.js` keeps `data` while the next request runs (it empties it only with `clearData`) and aborts the request before it. The answer then replaces the whole form, a typed value included, and `Form.vue::submitValues` sends what the form holds at the press. By the code the same goes for any two of the pages built on that component ("Title & Abstract", "Metadata", "References", "Identifiers", "Permissions & Disclosure", "Issue" / "Catalog Entry" / "Preprint entry"), the Author's included, and not for "Contributors", "Galleys" or "JATS XML", which are other components; only the pair in the entry was driven. Read at ui-library `0f33b2fca9` (OJS, OMP) and `71c96fb7a6` (OPS), the same files. Live-probed 2026-12-28 on this version (Rule 17; OJS, OMP, OPS, two runs each, identical; a scratch context's manager, an unpublished submission; kept check `lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/F1228/stale-form.js`, which hands every form request's answer to the page 3 s late): 1 s after "Title & Abstract" was pressed its heading stood over the entry page's boxes, the date box editable at 2030-01-01, "Refreshing data" in the header; back on the entry page 2026-12-28 was typed, and 4 s later the box read 2030-01-01; "Save" sent `datePublished=2030-01-01`, answered 200, and showed "Saved". No server error, no page error. Without any delay added the *Publish, schedule & versions* suite met it on CI on a press, four times between 2026-12-25 and 2026-12-28 ("Catalog Entry" to "Title & Abstract" and straight back), the save following the form's request by 59 to 96 ms.

<a id="fn-omp3"></a>
**f-omp3** — Note h: the page is listed while `publicationSettings.identifiersEnabled` is true, computed in `PKPDashboardHandler::index()` from the `pubIds` plugin registry. Live-probed 2026-09-02 (scratch presses and journals `u24d1`, as their manager): enabling the URN plugin and ticking `enablePublicationURN` in its settings added "Identifiers" on both apps; disabling the plugin (dialog "Disable" / "Are you sure you want to disable this plugin?", toast "The plugin "URN" has been disabled.") removed the page on OJS, while on OMP, in a fresh browser and login with the plugin's row unticked, the "Publication" group still listed "Identifiers", which opened as "Publication: Identifiers" with an empty main column. The seeded press, where URN was never enabled, lists no such page. The press's `plugins/pubIds/urn/version.xml` has `lazy-load` 0 and the journal's 1, on this version too, and a plugin with 0 counts as enabled whatever its "Enabled" setting (read in the code; the issue report's Cause). Live-probed 2026-12-23 on this version (K3, K6; OMP, OJS as control): with the plugin disabled the page was listed on both books; on the published one it held the warning alone, on the unpublished one nothing; with "Monographs" never ticked it was absent before and after. The public book page kept the URN under "PDF", the format that was given one; the book's own URN left the page's head. The format's window kept its "Identifiers" tab, with the URN, "Clear" and "Save". Live-probed 2026-12-30 on this version (OMP, two runs; kept script `lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K2/k2.js`, parts `pub`, `win2`): with the plugin disabled the chapter's and the file's tabs stayed beside the format's; the file's showed its stored URN as a preview with the box ticked, and "Save" left it so, as the format's did after "Clear"; the page stayed only while "Monographs" was ticked, not with "Publication Formats" alone.
Issue report: [docs/issues/U24-OMP3-press-identifiers-page-stays-after-plugin-off.md](../../../../docs/issues/U24-OMP3-press-identifiers-page-stays-after-plugin-off.md), filed as [pkp-e2e#576](https://github.com/pkp/e2e/issues/576).

<a id="fn-ops2"></a>
**f-ops2** — Note i: `useWorkflowNavigationConfigOPS.js::getInitialSelectionItemKey()` returns `publication_titleAbstract` whenever `stageId === PRODUCTION && status !== STATUS_QUEUED`; a declined preprint has `STATUS_DECLINED`. Live-probed 2026-09-02 (`sectioneditor.ana`, `manager.maya`, `decisions: ['decline']` seeds): the panel opened on "Preprint: Title & Abstract" with "Production" striped and not selected, bubble "Declined"; selecting "Production" showed "Workflow: Production" with "Revert Decline" among its buttons (the *Production stage*'s). Live-probed 2026-12-23 on this version (K2, K3): the same landing, and "Revert Decline" on "Production".

<a id="fn-ops3"></a>
**f-ops3** — Note e: `getExtendedStage()` returns "Incomplete" only for `stageId === SUBMISSION && submissionProgress`; OPS creates every submission at `WORKFLOW_STAGE_ID_PRODUCTION`, so a preprint draft falls through to the Production label. Live-probed 2026-09-02 (OPS, `manager.maya` by the dashboard address, `author.alex` on My Submissions, `submitted: false` seed): bubble "Production" with the production colour, header "Preview", "Activity Log", "Library"; the editor's and the author's list rows read "… / Production / Complete submission"; the same seed on OJS and OMP read "Incomplete" in bubble and rows. Live-probed 2026-12-23 on this version (K2): "Production" in the bubble and in both lists, with "Complete submission" on the row; "Incomplete" on OJS and OMP.
Issue report: [docs/issues/U24-OPS3-preprint-draft-labelled-production.md](../../../../docs/issues/U24-OPS3-preprint-draft-labelled-production.md), filed as [pkp-e2e#577](https://github.com/pkp/e2e/issues/577).

<a id="fn-u22sw"></a>
**u22sw** — The *My Submissions* drift sweep of 2026-11-17 (claim check ccSW17, `shared/playwright/checks/U22/SW17/sw17.js`, PART=roles and draftlink; OJS, OMP, OPS on `main`, two runs): a scratch journal's Journal Manager who also holds Author, opening `…/authorDashboard/submission/<number>` of another author's submission, landed on their own `dashboard/mySubmissions?workflowSubmissionId=<number>` with that submission's panel open (`roles.ma.oldLinkQueued`); the author's own unfinished draft opened by the same address on OJS and OMP showed the panel on the Submission stage, and pressing "Title & Abstract" there raised the "Error" dialog "Workflow access for incomplete submission is restricted." (`draftlink.titleAbstract`). Live-probed 2026-12-23 on this version (K1, OJS, OMP): a Journal Manager and an Editor who also hold Author opened another author's submission by the old author-dashboard address and by its My Submissions address; in Review (OMP External Review) the panel opened under "Error" / "You are not authorized to access the requested resource." / "OK" (`GET api/v1/emails/authorEmails?submissionId={id}` 403, the request of the author's notifications list), after "OK" the whole author's view stood; no dialog in Submission or Copyediting, none on their own submission; OPS has no review.

<a id="fn-ops4"></a>
**f-ops4** — Note b (the OPS author's draft) and note i (the OPS author always lands on "Title & Abstract", whose form is served by a publication component route guarded by `SubmissionCompletePolicy`); on a journal or press the author's draft lands on the Submission stage entry, whose panels make no guarded request. Live-probed 2026-09-02 (OPS, `author.alex`, `dashboard/mySubmissions?workflowSubmissionId={draft}`): panel with bubble "Production", heading "Preprint: Title & Abstract" and the author's page list, an "Error" dialog "Workflow access for incomplete submission is restricted." / "OK" on top, the page's own request answering 401; after "OK" the panel stayed on the same heading. The Journal Manager opening the same draft on OPS, and the author opening theirs on OJS and OMP, got no dialog. The old author-dashboard link reaches the same panel (*[My Submissions](U22-my-submissions.md#a5)*). Live-probed 2026-12-23 on this version (K1, K5): the same by the My Submissions address, the old author-dashboard link and a reload of each; a journal's or press's draft opened without the dialog and "Title & Abstract" raised it.

<a id="fn-ops6"></a>
**f-ops6** — On OPS the "Post the preprint" action moves the panel to the preprint's "Title & Abstract" page (`workflowMenuKey=publication_titleAbstract`), where posting starts; for this reader the "Preprint" group is not built (`canAccessPublication` false, notes h and r), so the move has no page to land on and nothing happens. The decision buttons render through the manager fallback of note f-a13. Live-probed 2026-10-19 (Rule 20; OPS `main`, `ccorino` given "Preprint Server manager", preprint 1 in Production, assigned as its Author, with the moderators `dbuskins` and `sberardo`; two runs, as note r): "Post the preprint" and "Decline Submission" on "Production"; pressing "Post the preprint" opened no window and no notice and left `workflowMenuKey=workflow_5`; control `dbarnes` (Preprint Server manager, not an author of it): the same press went to "Preprint: Title & Abstract". "Decline Submission" was not pressed. No request failed and no page error was logged. Live-probed 2026-12-23 on this version (K5): note v18; "Schedule For Publication" on OJS and OMP is the same `navigateToMenu` to `publication_titleAbstract` (`workflowConfigEditorialOJS.js`).
Issue report: [pkp-e2e#1041](https://github.com/pkp/e2e/issues/1041) ([docs/issues/U24-A12-A13-OPS6-author-editor-editorial-view-refused.md](../../../../docs/issues/U24-A12-A13-OPS6-author-editor-editorial-view-refused.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Workflow panel (side modal over a dashboard list) | `{journal}/dashboard/editorial?workflowSubmissionId={id}[&workflowMenuKey=…]` · `{journal}/dashboard/mySubmissions?workflowSubmissionId={id}` | VUE-012 · riders on ROUTE-007..008 (owned by *Submissions dashboard*) |
| Editorial workflow address (forwards) | `{journal}/workflow/access/{id}` · `{journal}/workflow/index/{id}/{stageId}` · `{journal}/workflow/{submission\|externalReview\|editorial\|production}/{id}` (+ `internalReview` on OMP, cited from *Internal Review stage*) | ROUTE-031 · ROUTE-053 (OJS) · ROUTE-072 (OMP) · ROUTE-088 (OPS) |
| Old author-dashboard address (forwards) | `{journal}/authorDashboard/submission/{id}` | ROUTE-005 · ROUTE-034 (OJS) · ROUTE-054 (OMP) · ROUTE-073 (OPS) |
| Header: number, spinner, names, title, stage bubble, action bar | in-panel | AFFW-226 · AFFW-227 · AFFW-228 · AFFW-229 · AFFW-230 · AFFW-707 |
| Header buttons: View / Preview; generic button | in-panel | AFFW-233 · AFFW-234 · AFFW-242 |
| Side menu: Workflow group and stage items, review rounds | in-panel | AFFW-244 · AFFW-245 · AFFW-246 · AFFW-247 · AFFW-249 · AFFW-250 · AFFW-251 · AFFW-252 · AFFW-253 |
| Side menu: Publication group and its pages | in-panel | AFFW-254 · AFFW-255 · AFFW-260 · AFFW-261 · AFFW-262 · AFFW-263 · AFFW-264 · AFFW-265 · AFFW-266 · AFFW-267 · AFFW-268 · AFFW-269 · AFFW-270 · AFFW-271 · AFFW-272 · AFFW-273 · AFFW-274 · AFFW-277 · AFFW-278 · AFFW-279 |
| Initial selection and deep link | address `workflowMenuKey` | AFFW-259 |
| Stage screen chrome: no-access notice, status box, hidden columns | in-panel | AFFW-280 · AFFW-282 · AFFW-283 · AFFW-284 |
| Publication page control regions | in-panel | AFFW-377 · AFFW-378 |
| Dialog: Delete | in-panel | AFFW-454 |
| Submissions & publications API (omnibus) | `api/v1/{context}/submissions/…` | API-042 (app subclasses API-057 / API-061 / API-065 are claimed by their features) |

## Reference — code anchors

- `lib/ui-library/src/pages/workflow/WorkflowPage.vue`, `WorkflowPageOJS.vue`, `WorkflowPageOMP.vue`, `WorkflowPageOPS.vue`, `workflowStore.js` — the panel, its slots and per-app component registries
- `lib/ui-library/src/pages/workflow/composables/useWorkflowPermissions.js`, `useWorkflowMenu.js`, `useWorkflowActions.js`, `useWorkflowItems.js` — page-side permissions, menu state and address sync, the "Delete" dialog
- `lib/ui-library/src/pages/workflow/composables/useWorkflowNavigationConfig/useWorkflowNavigationConfig{OJS,OMP,OPS}.js` — stage items, publication pages, initial selection (forked per app)
- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfig{Editorial,Author}{OJS,OMP,OPS}.js`, `useWorkflowConfig{OJS,OMP,OPS}.js`, `workflowConfigHelpers.js` — header items, the common stage gate, publication control regions
- `lib/ui-library/src/pages/workflow/components/primary/WorkflowSubmissionStatus.vue`, `WorkflowPrimaryBasicMetadata.vue`; `components/publication/WorkflowChangeSubmissionLanguage.vue`, `WorkflowPublicationVersionControl.vue` — status box, no-access box, language line, the status and "All Versions" line
- `lib/ui-library/src/pages/workflow/composables/useWorkflowDataSubmissionPublication.js`; `lib/ui-library/src/composables/useFetch.js`, `lib/ui-library/src/stores/progressStore.js` — the panel's data reload and the "Refreshing data" spinner
- `lib/ui-library/src/composables/useSubmission.js` — stage bubble labels, active stage, not-started test, decision availability
- `lib/ui-library/src/pages/dashboard/dashboardPageStore.js` — `openWorkflowModal()`; `lib/pkp/pages/dashboard/PKPDashboardHandler.php` (+ app `DashboardHandler.php`) — dashboard role gates and `pageInitConfig`
- `lib/pkp/pages/workflow/PKPWorkflowHandler.php` (+ `pages/workflow/WorkflowHandler.php` in OJS, OMP, OPS) — typed workflow addresses and their forwards
- `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php` (+ app `AuthorDashboardHandler.php`) — the old author-dashboard forward
- `lib/pkp/classes/security/authorization/WorkflowStageAccessPolicy.php`, `AuthorDashboardAccessPolicy.php`, `SubmissionAccessPolicy.php`, `internal/UserAccessibleWorkflowStageRequiredPolicy.php`, `internal/UserAccessibleWorkflowStagePolicy.php`, `internal/SubmissionCompletePolicy.php`, `internal/SubmissionAuthorPolicy.php` — server-side stage access
- `lib/pkp/classes/user/Repository.php::getAccessibleWorkflowStages()`; `lib/pkp/classes/submission/maps/Schema.php::getPropertyStages()` (+ `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` in OJS, OMP, OPS) — accessible stages, per-stage roles, the decisions on offer
- `lib/pkp/classes/publication/Repository.php::validatePublish()` (+ app `classes/publication/Repository.php`); `lib/pkp/classes/submission/Repository.php::updateStatus()` — publishing's effect on the submission
- `lib/pkp/api/v1/submissions/PKPSubmissionController.php` (+ app `SubmissionController.php`) — the omnibus API
- `registry/userGroups.xml` in OJS, OMP, OPS — default stage sets per role group
