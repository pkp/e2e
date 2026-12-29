---
name: submission-stage
status: verified
---

# Submission stage {OJS OMP OPS}

<!-- OPS lacks the Submission stage as a reachable screen; see the absence note under Purpose. -->

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every new submission arrives at the **Submission stage**. It is the first stop
in the editorial workflow, before any review begins. Here the editorial team
looks the submission over: the files the author uploaded, the participants
assigned to it, and the discussions that coordinate the work. From this screen
the team moves the submission onward with a single decision. They can send it
into peer review, accept it and skip review straight to copyediting, or decline
it. They can also reverse a decline, or delete the submission outright.

This spec covers the Submission-stage screen itself: which panels and decision
buttons each role is offered in each state, and what each decision does to the
submission. The guided wizard behind every decision button, with its email step
and its file-promotion step, belongs to *Editorial decision recording*. The
panels' own mechanics belong to their features (see *Cross-feature
interactions*). Who may open a submission's workflow at all is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).

A preprint server runs a **single-stage workflow**. A preprint's only stage is
Production, and no Submission stage ever appears in a preprint's workflow
menu. The buttons that send a submission to review, or accept it and skip
review, appear nowhere there. "Decline Submission", "Revert Decline" and
"Delete" do: they are on the Production stage, beside "Post the preprint", and
belong to *Production stage* and *Publish, schedule & versions*
[OPS1](#ops1). <sup>p</sup>

## Actors & permissions

Who may **open** the Submission-stage screen is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access). The
rows below record only what each role is offered **on** it. The deciding
editors here include a Production editor not assigned to the submission,
never one assigned as Production editor. The Author reaches this screen only
for their own submission, through My Submissions, in a reduced author view
(Rule 10). <sup>a</sup> <sup>v4</sup>

| Action | Who may — and when |
|--------|--------------------|
| **See the Submission-stage panels** (files, discussions, participants) | • Site Administrator who holds Journal Manager in the journal (for one who does not, [→ that finding](U24-workflow-screen-and-stage-access.md#a8)); Journal Manager; Editor: every submission in the journal. A Journal Manager who is assigned to a submission as its Copyeditor or Layout Editor gets the no-access box on it instead<br>• Production editor: every submission in the journal too, but one they are assigned to as Production editor gives them the no-access box here<br>• Section Editor, Guest Editor {OJS} and Funding Coordinator: the submissions they are assigned to<br>• Every other assistant role (Copyeditor, Layout Editor, Proofreader, Designer, Indexer, Marketing and sales coordinator): the no-access box on the submissions they are assigned to, unless the Roles settings screen has added this stage to their role ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)). An assigned Editorial Board Member gets an empty panel under an "Error" dialog instead, "The current role does not have access to this operation."<br>• Author: their own submission, in the author view (Rule 10; the author sees files and discussions only). An assigned Translator, and a press's Volume editor, gets the same view from My Submissions; the editorial dashboard's address gives them the access-denied page <sup>a</sup> <sup>v1</sup> <sup>v4</sup> |
| **Record a decision** (the buttons at the top of the right-hand column, above "Participants") | • Deciding editors: while the submission is queued at this stage they get the onward decisions (Rules 2–4); while it stands declined they get "Revert Decline" (Rule 5)<br>• Recommending editors: they are offered a reduced subset of the same decision buttons ("Send for Review" on a journal; "Send to Internal Review" on a press), not the dedicated recommendation controls the Review stage gives them ⚠ [A2](#a2), and the same button again while the submission stands declined (Rule 4)<br>• Assistants (Copyeditor, Layout Editor, Proofreader, Funding Coordinator): no decision buttons, whatever stage access they hold <sup>c</sup> <sup>d</sup> <sup>v2</sup> |
| **Send the submission to review** | • Deciding editors: "Send for Review" on a journal; "Send to External Review" (which skips internal review) or "Send to Internal Review" on a press (Rule 2)<br>• Recommending editors: one of these buttons appears for them too ⚠ [A2](#a2) <sup>e</sup> |
| **Accept and skip review** | • Deciding editors: "Accept and Skip Review" (Rule 3) <sup>e</sup> |
| **Decline the submission** | • Deciding editors: "Decline Submission", while the submission is queued (Rule 4) <sup>e</sup> |
| **Revert a decline** | • Deciding editors: "Revert Decline", only while the submission stands declined (Rule 5) <sup>e</sup> |
| **Delete the submission** | • Journal Manager, Editor or Production editor not assigned to the submission; Editor assigned to it as Editor; Site Administrator (holding Journal Manager in the journal): the "Delete" button, only while the submission stands declined (Rule 6)<br>• Journal Manager assigned to the submission only as its Section Editor, or who is only its Author ([→ a manager who is the Author](U24-workflow-screen-and-stage-access.md#author-manager)): "Revert Decline" without "Delete", like an assigned Section Editor or Guest Editor<br>• No other role is offered the button <sup>f</sup> <sup>v4</sup> |

## Fields & validation

N/A. The Submission stage's own surfaces are panels and buttons. The forms
they open belong to their own features: every decision button opens the wizard
of *Editorial decision recording*, the file panel's upload wizard belongs to
*Submission files*, and the Delete button opens a plain confirm dialog (Rule 6).

## Rules & state

<a id="panels"></a>
1. **What the screen shows.** When a submission is opened at the Submission
   stage, the editorial view begins with the line "Current Submission
   Language: {language}"
   (*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*,
   Rule 14) and shows three panels, in this order (1a to 1c), and sometimes a
   fourth (1d). Each
   panel's own mechanics belong to its feature (see *Cross-feature
   interactions*); this spec covers only which panels the Submission stage
   displays. <sup>a</sup> <sup>v1</sup>
   - 1a. **"Submission Files"** lists the files the author uploaded and any
     the editorial team has added there. The editorial view and the author
     view list the same files. With no file the panel reads "No Items".
   - 1b. **"Pre-Review Discussions"** is the discussions panel.
   - 1c. **"Participants"** stands in the right-hand column. The submission's
     decision buttons (Rules 2–6) are at the top of that column, above it.
   - 1d. **"Reviewers Suggested by Author"** appears under "Participants"
     while the journal has reviewer suggestions enabled (Settings) **and** the
     author entered suggestions when submitting. It lists each suggested
     reviewer with the author's reason. With the setting on but no suggestions
     entered, no such panel appears. The setting counts as it stands now:
     switched off, it takes the panel away from a submission
     that carries suggestions; switched on again, it brings the panel back.
     The panel stays while the submission is declined and after it has moved
     to Review.
   - 1e. **The Funding Coordinator and reviewer suggestions.** While the
     setting is on, an assigned Funding Coordinator never sees the panel
     of 1d. Each time they open the "Submission" entry, an "Error" dialog
     reads "The current role does not have access to this operation.", whether
     or not the submission carries suggestions, and also after it has moved to
     Review. "OK" closes the dialog, and the three panels are there. With the
     setting off there is no dialog.
2. <a id="send-to-review"></a> **Send to review.** While the submission is
   queued at this stage, a deciding editor is offered a send-to-review button.
   On a journal it reads "Send for Review". When recorded, it moves the
   submission into the Review stage and opens Round 1 (see *Review stage &
   rounds*). On a press the same primary button reads
   "Send to External Review". It skips the internal review stage and opens
   External Review Round 1. A press additionally offers
   "Send to Internal Review", which routes the submission into the earlier
   Internal Review stage instead [OMP1](#omp1). <sup>e</sup>
3. **Accept and skip review.** "Accept and Skip Review" accepts the submission
   for publication without any review and sends it straight to the Copyediting
   stage. <sup>e</sup>
4. **Decline.** "Decline Submission" sets the submission's status to declined.
   The submission stays on the Submission stage. The stage label under the
   submission's title reads "Declined" in place of "Submission". For a
   deciding editor the onward buttons of Rules 2–3 are replaced by the
   declined-state buttons (Rules 5–6). A recommending editor keeps the one
   button they had, and pressing it sends the submission to review while it
   stays "Declined" ⚠ [A4](#a4).
   <sup>e</sup> <sup>h</sup>
5. **Revert a decline.** While the submission stands declined at this stage,
   the only decision button a deciding editor is offered is "Revert Decline".
   It returns the submission to the queued state and restores the onward
   buttons of Rules 2–3. <sup>e</sup>
6. <a id="delete"></a> **Delete.** While the submission stands declined at
   this stage, the people Actors names for it also see a "Delete" button.
   <sup>f</sup> <sup>v4</sup>
   - 6a. The dialog it opens, and what confirming does, are
     [→ the Delete dialog](U24-workflow-screen-and-stage-access.md#delete-dialog).
   - 6b. When "Confirm" cannot delete the submission, an "Error" dialog with
     "OK" says why, and the panel closes all the same. It reads "Invalid
     submission." when somebody else has already deleted the submission. It
     reads "The current role does not have access to this operation." when the
     person's manager role was ended while the panel was open; the submission
     is then still there.
   - 6c. After the delete, the submission's dashboard address (a stale
     bookmark to the open panel, say), or for the Author its My Submissions
     address, opens the list with an explicit error dialog: "Error" /
     "Invalid submission." / "OK". So the reader is told the submission is
     gone. Behind the error, the workflow panel itself stays open, empty but
     for the submission's number in its header ⚠ [A3](#a3).
   - 6d. The older typed workflow addresses (`…/workflow/access/<number>`,
     and the old author-dashboard address of Rule 11) answer with a bare
     "404 Not Found" page instead
     ([→ that finding](U24-workflow-screen-and-stage-access.md#a9)). One that
     adds this stage's number (`…/workflow/index/<number>/1`) shows a blank
     page, the app failing on the server
     ([→ the blank-page finding](U24-workflow-screen-and-stage-access.md#a5)).
7. <a id="schedule"></a> **No publishing button on this stage.** Whatever the
   submission's status and whoever opens it, the Submission stage shows no
   button that schedules or publishes the submission, or that leads to the
   page where this is done. The publishing controls are on the publication
   pages in the same side menu
   ([→ the publication pages](U24-workflow-screen-and-stage-access.md#publication-chrome)),
   and they refuse a submission that is still at this stage
   ([→ the refusal](U24-workflow-screen-and-stage-access.md#done)).
   <sup>g</sup> <sup>v2</sup>
8. **The status box is quiet at this stage.** While the submission stands at
   the Submission stage, no status box is shown on this screen. That holds too
   for a submission brought back to it, from Copyediting or because its only
   review round was cancelled, and its decision buttons are back as well.
   While the submission stands at Review or a later stage, a status box
   appears at the top of this stage's panel column, above the Submission
   Files panel, and says where the submission now stands, for example "The
   submission is currently in the Copyediting stage." The box and its full
   message roster are
   [→ the status box](U24-workflow-screen-and-stage-access.md#status-box).
   <sup>h</sup>
9. **No decision applies off the active stage.** A decision button appears only
   when the Submission stage is the submission's active stage. Once the
   submission has moved onward, opening the Submission-stage entry shows its
   panels, none of the decision buttons and nothing in their place. So a
   submission declined in Review has no buttons here: its "Revert Decline"
   and "Delete" are on the review round
   ([→ the review round's buttons](U26-review-stage-and-rounds.md#decisions)).
   <sup>e</sup> <sup>v2</sup>
10. <a id="author-view"></a> **The author's view.** An author opening their own
    submission at the Submission stage sees the **Submission Files** panel and
    the "Pre-Review Discussions" panel, under the language line of Rule 1, and
    no other panel. There is no Participants panel, no decision buttons and no
    Delete. The author cannot move the submission onward. The status box of
    Rule 8 appears here too, and only while the submission stands at a later
    stage. The author's entry route (View on My Submissions) belongs to
    *[My Submissions](U22-my-submissions.md)*; everything on the screen after
    it is covered here. <sup>i</sup> <sup>v1</sup> <sup>v3</sup>
11. **The old author-dashboard address forwards the author.** An
    old author-dashboard bookmark (`…/authorDashboard/submission/<number>`)
    forwards the submission's own Author to the submission's workflow panel
    on My Submissions, which opens at its usual landing entry (this screen
    while the submission is still at the Submission stage; the current
    review round, for one in review). Who else it forwards, the landing and
    the refusals are
    [→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses).
    <sup>j</sup> <sup>v5</sup>

## Side effects

- **On each decision.** The notification email and any file promotion belong to
  the decision wizard, not to this screen. Each decision's own emails,
  notifications and log entry are described in *Editorial decision recording*.
  This spec records only the stage or status change each decision makes
  (Rules 2–5).
- **On Send to review.** Round 1 of the review stage is created (see *Review
  stage & rounds*).
- **On Delete.** The submission and its associated records are removed
  permanently. Nothing is emailed (Rule 6). <sup>f</sup>

## Settings that modify behavior

- **"Reviewer Suggestion at Submission"** {OJS OMP} (Settings > Workflow >
  Review > Setup; off by default). It lets authors suggest reviewers when
  submitting. On the Submission stage, the "Reviewers Suggested by Author"
  panel then appears for submissions that carry suggestions (Rule 1d), and an
  assigned Funding Coordinator meets an "Error" dialog (Rule 1e). The panel
  itself belongs to *Reviewer suggestions*. <sup>a</sup> <sup>v1</sup>
- **The app's workflow stages.** A preprint server ships a single-stage
  workflow, which is why its submissions never occupy a Submission stage
  [OPS1](#ops1). This is a fixed property of each application, not a
  configurable setting. <sup>p</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)**:
  who may open a submission's workflow and reach this stage. This spec owns
  only what the Submission stage offers once opened.
- **Editorial decision recording**: every decision button (Rules 2–5) opens
  that feature's guided wizard. This spec owns the buttons' presence and the
  stage or status change each decision makes.
- **[Review stage & rounds](U26-review-stage-and-rounds.md#rounds)**: the
  destination of Send to review (Rule 2), the Review stage and its Round 1.
- **Copyediting stage**: the destination of Accept and Skip Review (Rule 3).
- **Submission files**: the Submission Files panel's upload, revise and
  download mechanics.
- **[Discussions](U37-tasks-and-discussions.md#panel)**: the "Pre-Review
  Discussions" panel, present on this stage in both views.
- **Stage participants**: the Participants panel, and the recommend-only
  limitation behind the recommending-editor rows.
- **Reviewer suggestions**: the suggestions panel, shown here when enabled.
- **[My Submissions](U22-my-submissions.md)**: the author's entry route into
  this screen (Rule 10).
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  scheduling and publishing, which no button of this stage offers (Rule 7).
- **Production stage / Publish, schedule & versions**: on a preprint server,
  which has no Submission stage, the decision buttons this stage would carry
  ("Decline Submission", "Revert Decline", "Post the preprint") sit on the
  Production stage instead [OPS1](#ops1).

## Canonical scenarios

Scenarios 1 to 5 and 8 to 10 run on the seeded journal with ready accounts
and scratch submissions; scenarios 6, 7 and 11 run on scratch journals with
throwaway accounts. A preprint server has no Submission stage, so only
scenario 9, its absence scenario, runs there; the accounts, their
passwords, the mail catcher's address and the tooling recipe are in the
footnote. <sup>s</sup>

1. **Open a new submission at the Submission stage** {OJS OMP}

   Given: Editor, on the dashboard, with two freshly submitted articles, the
   first carrying the author's uploaded file, the second no file.

   - **The Submission stage**: open the first article's workflow: it lands on
     the Submission stage, which shows the "Submission Files" panel listing
     the author's uploaded file, the "Pre-Review Discussions" panel and the
     "Participants" panel, in that order (Rules 1, 1a to 1c).
   - **The decision buttons**: at the top of the right-hand column, above
     "Participants": "Send for Review", "Accept and Skip Review" and
     "Decline Submission" (on a press the roster scenario 8 reads
     [OMP1](#omp1)) (Rules 1c, 2–4).
   - **No publishing button**: those are the only buttons above
     "Participants": none schedules or publishes the article, or leads to
     the page where this is done (Rule 7).
   - **The article without a file**: open the second article: its
     "Submission Files" panel reads "No Items" (Rule 1a).
   - **Control**: on the first article no status box sits above the
     "Submission Files" panel, and the stage label under the submission's
     title reads "Submission" (Rules 4, 8).

2. **Send the submission to review** {OJS OMP}

   Given: Editor, with a freshly submitted article open at its Submission
   stage, and another article whose only review round was cancelled.

   - **"Send for Review"**: press it ("Send to External Review" on a press
     [OMP1](#omp1)) and complete the decision wizard: the workflow moves to
     the Review stage, and the workflow menu now shows "Review" with "Review
     Round 1" (on a press "External Review" with "Review Round 1") (Rule 2;
     Side effects).
   - **The Submission stage after the move**: select "Submission" in the
     workflow menu: its panels show, and no decision buttons remain
     (Rule 9).
   - **The article whose review round was cancelled**: open it: it is back at
     the Submission stage, with no status box above "Submission Files", and
     "Send for Review", "Accept and Skip Review" and "Decline Submission" (on
     a press scenario 8's roster) are offered (Rule 8).
   - **Control**: before the decision, the freshly submitted article's screen
     offered "Send for Review", "Accept and Skip Review" and "Decline
     Submission" (on a press scenario 8's roster) (Rules 2–4).

3. **Accept and skip review** {OJS OMP}

   Given: Editor, with a second freshly submitted article open at its
   Submission stage, and another article that was brought back from
   Copyediting to the Submission stage.

   - **"Accept and Skip Review"**: press it and complete the wizard: the
     submission moves to the Copyediting stage (Rule 3).
   - **The Submission stage after the move**: select "Submission" in the
     workflow menu: a status box now sits at the top of the panel column,
     above the "Submission Files" panel, reading "The submission is
     currently in the Copyediting stage."; the panels show below it, and
     above "Participants" there is no button, neither a decision nor one
     that schedules or publishes (Rules 7, 8, 9).
   - **The article brought back from Copyediting**: open it: no status box
     sits above "Submission Files", and "Send for Review", "Accept and Skip
     Review" and "Decline Submission" (on a press scenario 8's roster) are
     offered (Rule 8).
   - **Control**: before the decision, no status box sat above the freshly
     submitted article's "Submission Files" (Rule 8).

4. **Decline a submission** {OJS OMP}

   Given: Editor, with a third freshly submitted article open at its
   Submission stage, on the same journal a Journal Manager and a Section
   Editor assigned to that article, and another article, declined in Review
   Round 1.

   - **"Decline Submission"**: press it and complete the wizard: back on the
     Submission stage, the stage label under the submission's title reads
     "Declined" in place of "Submission", the onward buttons are gone and
     "Revert Decline" is offered in their place, with "Delete" as the only
     other button: none schedules or publishes the article (Rules 4–7).
   - **The Journal Manager**: opens the declined submission: "Revert
     Decline" and, additionally, "Delete" (Rule 6).
   - **The article declined in Review**: the Editor opens it and selects
     "Submission" in the workflow menu: no "Revert Decline", no "Delete" and
     no onward button; then "Review Round 1" (on a press the one under
     "External Review"): "Revert Decline" and "Delete" are offered there
     (Rule 9).
   - **Control**: the Section Editor opens the submission declined at the
     Submission stage: "Revert Decline" and no "Delete" (Rule 6; Actors
     row 7).

5. **Revert a decline** {OJS OMP}

   Given: Editor, with the declined submission of scenario 4 open at its
   Submission stage.

   - **"Revert Decline"**: press it and complete the wizard: the submission
     returns to the queued state: the stage label reads "Submission" again,
     and the onward buttons "Send for Review", "Accept and Skip Review" and
     "Decline Submission" (on a press scenario 8's roster) are offered again
     (Rules 4, 5).
   - **Control**: "Revert Decline" and "Delete" are no longer offered, each
     being offered only while the submission stands declined (Actors rows
     6–7).

6. **Delete a declined submission** {OJS OMP}

   Given: a Journal Manager, a second account holding the Journal Manager and
   Section Editor roles, and an Author's three submissions declined at the
   Submission stage: the first open in both managers' browsers, the second
   assigned to neither of them, the third assigned to the second account as
   its Section Editor.

   - **"Delete"**: the Journal Manager presses it on the first submission: a
     dialog asks "Are you sure you want to permanently delete this
     submission?"; press "Confirm": the submission is removed and the
     workflow panel closes (Rule 6).
   - **The dashboard's "Declined" view**: open it: the first submission no
     longer appears (Rule 6; Side effects).
   - **The Author's mailbox**: no email about the deletion has arrived (Side
     effects).
   - **"Delete" on a submission already deleted**: the second account, whose
     panel on the first submission is still open, presses "Delete" and then
     "Confirm": an "Error" dialog reads "Invalid submission."; press "OK":
     the panel is closed (Rule 6b).
   - **A Journal Manager assigned as Section Editor**: the second account
     opens the third submission: "Revert Decline" and no "Delete" (Actors
     row 7).
   - **"Delete" after the manager role was ended**: the second account opens
     the second submission, which offers "Delete", and leaves it open. The
     Journal Manager opens that account's "Edit" page from Settings › Users &
     Roles and ends its Journal Manager role with "Remove Role" (the screen is
     *[User invitations](U06-user-invitations.md)*'). The second account
     presses "Delete" and then "Confirm": an "Error" dialog reads "The
     current role does not have access to this operation."; press "OK": the
     panel is closed. The Journal Manager's "Declined" view still lists the
     second submission (Rule 6b).
   - **Control**: a Section Editor assigned to the first submission, opening
     it before the delete, sees "Revert Decline" and no "Delete" button
     (Actors row 7).

7. **The author's view** {OJS OMP}

   Given: Author, on My Submissions, with three articles of their own: the
   first freshly submitted, with the Author's file and one a Section Editor
   added, and with a Translator (on a press, a Volume editor too) assigned to
   it; the second in Copyediting; the third brought back from Copyediting to
   the Submission stage.

   - **The Submission stage**: open the first article's workflow: it shows
     the "Submission Files" panel, listing both files, and the "Pre-Review
     Discussions" panel, and no other panel: no "Participants" (Rules 1a,
     10).
   - **No buttons**: there are no decision buttons, no "Delete" and no button
     that schedules or publishes; there is no way to send, accept, decline or
     delete the submission from the author's view (Rules 7, 10; Actors rows
     2, 7).
   - **The article in Copyediting**: open it and select "Submission" in the
     workflow menu: a status box above "Submission Files" reads "The
     submission is currently in the Copyediting stage." (Rules 8, 10).
   - **The article brought back**: open it at the Submission stage: no status
     box sits above "Submission Files" (Rules 8, 10).
   - **The Translator**: opens the first article from My Submissions: the same
     two panels, no "Participants" and no decision buttons. Then types the
     article's editorial dashboard address (the one in the Editor's address
     bar in the Control below): the access-denied page. On a press the Volume
     editor gets the same both times (Actors row 1).
   - **Control**: an Editor opening the first article from the editorial
     dashboard sees the same two files in "Submission Files", the
     "Participants" panel and the decision buttons "Send for Review", "Accept
     and Skip Review" and "Decline Submission" (on a press scenario 8's
     roster) (Rules 1–4).

App-specific:

8. **{OMP} A press's Submission-stage decisions**

   Given: Press Editor, with two new monographs, each open at its Submission
   stage in turn.

   - **The decision buttons**: on the first monograph, the buttons read, in
     order: "Send to External Review", "Accept and Skip Review", "Decline
     Submission", and last "Send to Internal Review"; there is no other
     button above "Participants", so none that schedules or publishes (Rules
     1c, 2–4, 7) [OMP1](#omp1).
   - **"Send to External Review"**: press it and complete the wizard: it
     skips the internal review stage and opens External Review Round 1
     directly: the workflow menu shows "External Review" with "Review Round
     1" (Rule 2) [OMP1](#omp1).
   - **"Send to Internal Review"**: on the second monograph, press it and
     complete the wizard: the submission moves into the earlier Internal
     Review stage instead: the workflow menu shows "Internal Review" with
     "Review Round 1"; the stage itself belongs to
     *Internal Review stage* {OMP} (Rule 2) [OMP1](#omp1).
   - **Control**: after either move, the monograph's Submission stage shows
     its panels and no decision buttons (Rule 9).

9. **{OPS} No Submission stage on a preprint server**

   Given: Preprint Server Manager, with a submitted preprint.

   - **The workflow menu**: open the preprint's workflow: the workflow menu
     offers only "Production"; no "Submission" entry appears [OPS1](#ops1).
   - **The decision buttons**: none of the send-to-review buttons ("Send for
     Review", "Send to External Review", "Send to Internal Review") and no
     "Accept and Skip Review" exists anywhere on the screen [OPS1](#ops1).
   - **Control**: the Production stage shows its own controls, "Post the
     preprint" and "Decline Submission", so the workflow itself is working
     [OPS1](#ops1).

10. **An assistant assigned at the Submission stage** {OJS OMP}

    Given: Funding Coordinator, on the dashboard, assigned to a freshly
    submitted article, on a journal that keeps "Reviewer Suggestion at
    Submission" off, the default.

    - **The Submission stage**: open the article's workflow: the "Submission
      Files" panel, the "Pre-Review Discussions" panel and the "Participants"
      panel show, in that order, and no "Error" dialog opens over them
      (Actors row 1; Rules 1, 1e).
    - **No buttons**: above "Participants" there is no "Send for Review",
      "Accept and Skip Review" or "Decline Submission" (on a press none of
      scenario 8's roster), and none that schedules or publishes (Actors
      row 2; Rule 7).
    - **Control**: an Editor opening the same submission is offered "Send
      for Review", "Accept and Skip Review" and "Decline Submission" (on a
      press scenario 8's roster) (Rules 2–4).

11. **Reviewers suggested by the author** {OJS OMP}

    Given: on a journal with "Reviewer Suggestion at Submission" on, an
    Editor, a Journal Manager and four submitted articles: the first, third
    and fourth each carrying the one reviewer suggestion its author entered
    when submitting, "Sam Suggested" with the reason "Knows the field.", the
    second carrying none; the third is declined at the Submission stage, the
    fourth in Review, the other two still queued.

    - **The first article's Submission stage**: the Editor opens it: a fourth
      panel headed "Reviewers Suggested by Author" sits under the
      "Participants" panel and lists "Sam Suggested" with the reason "Knows
      the field." (Rule 1d; Settings).
    - **The declined article**: open the third article: the panel lists "Sam
      Suggested" there too (Rule 1d).
    - **The article in Review**: open the fourth article and select
      "Submission" in the workflow menu: the panel lists "Sam Suggested" there
      too (Rule 1d).
    - **The setting switched off**: the Journal Manager unticks "Reviewer
      Suggestion at Submission" on Settings > Workflow > Review > Setup and
      saves; the Editor opens the first article again: the "Submission
      Files", "Pre-Review Discussions" and "Participants" panels, and no
      "Reviewers Suggested by Author" (Rule 1d; Settings).
    - **The setting switched on again**: the Journal Manager ticks it and
      saves; the Editor opens the first article again: "Reviewers Suggested
      by Author" is back and lists "Sam Suggested" (Rule 1d; Settings).
    - **Control**: with the setting on, open the second article: the
      "Submission Files", "Pre-Review Discussions" and "Participants" panels,
      and no "Reviewers Suggested by Author" panel (Rule 1d).

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - the panels for a Journal Manager, a Production editor not assigned to the
    submission, an assigned Section Editor or Guest Editor, or a Site
    Administrator (Actors row 1): the three panels scenario 1 reads as the
    Editor and scenario 10 as the Funding Coordinator
  - the panels for another assistant role that the Roles settings screen has
    given this stage (Actors row 1): the screen scenario 10 reads as the
    Funding Coordinator
  - "Delete" pressed by an Editor, a Production editor not assigned to the
    submission or a Site Administrator (Actors row 7, Rule 6): the button
    scenario 6 presses as the Journal Manager
- **Register carries it**:
  - A2 (a recommending editor's reduced subset of the decision buttons;
    Actors rows 2–3)
  - A3 (the empty workflow shell behind the "Invalid submission." error
    after a delete; Rule 6c)
  - A4 (a recommending editor sending a declined submission to review, and
    its label staying "Declined"; Rule 4)
  - Rule 1e, which records its fault itself, with no entry here (an assigned
    Funding Coordinator getting an "Error" dialog, and never the suggestions
    panel, while "Reviewer Suggestion at Submission" is on) {OJS OMP}
- **Owned by another feature**:
  - an assistant role without this stage, or a Journal Manager or
    Production editor assigned in such a role, getting the no-access box,
    and an Editorial Board Member the "Error" dialog (Actors row 1;
    *Workflow screen & stage access*, scenarios 3, 11 and 12)
  - a Journal Manager who is only the submission's Author finding "Revert
    Decline" without "Delete" (Actors row 7; *Workflow screen & stage
    access*, scenario 20)
  - the line "Current Submission Language: English" above the panels (Rules
    1, 10; *Workflow screen & stage access*, scenario 3)
  - a deleted submission's stale dashboard address answering "Error" /
    "Invalid submission." (Rule 6c; *Workflow screen & stage access*,
    scenario 14)
  - a deleted submission's older typed workflow addresses answering
    "404 Not Found" or a blank page (Rule 6d; *Workflow screen & stage
    access*, its findings A9 and A5)
  - the old author-dashboard address forwarding the Author to the panel
    (Rule 11; *Workflow screen & stage access*, scenario 6; *My
    Submissions*, scenario 1)
  - each decision's email, notification and log entry, and the decision
    wizard itself (Side effects; Cross-feature; *Editorial decision
    recording*)
  - the panels' mechanics and the decisions' destinations (Cross-feature;
    *Submission files*, *Tasks & discussions*, *Stage participants*,
    *Reviewer suggestions*, *Review stage & rounds*, *Copyediting stage*,
    *Publish, schedule & versions*)
  - a preprint server's decline, revert and post on the Production stage
    (Cross-feature; *Production stage*, *Publish, schedule & versions*)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-02), unreviewed unless an
entry notes otherwise; the team settles them on spec review. The summary is
sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A4](#a4) | An editor limited to recommendations can send a declined submission to review, and it stays "Declined" | 🐞 | user-visible | — |
| [A2](#a2) | A recommend-only editor is offered a subset of the real decision buttons, not the Review stage's dedicated recommendation controls | ❓ | user-visible | — |
| [A3](#a3) | A deleted submission's old address answers with an "Invalid submission." error dialog, but an empty leftover dialog lingers behind it | ❓ | minor | — |
| [OMP1](#omp1) | A press adds Internal Review routing to the Submission stage (Send to Internal Review; External Review skips internal) | ✅ | — | — |
| [OPS1](#ops1) | A preprint server has no Submission stage at all; its workflow is single-stage (Production only) | ✅ | — | — |

### All apps

<a id="a2"></a>
**A2 — Recommend-only editor is offered real decision buttons** · ❓ · user-visible.
On the Review stage, an editor whose participation is limited to
recommendations gets dedicated "Recommend…" controls in place of the decision
buttons. On the Submission stage, while the submission is queued, the same
editor is instead offered a reduced subset of the ordinary decision buttons:
"Send for Review" on a journal, "Send to Internal Review" on a press. The
standard panels appear around them, including a working "Assign" on
Participants. Their row on the Participants panel is annotated "Only allowed
to recommend an editorial decision". The reduced button is a working control,
not a leftover: pressing it completes the decision wizard and records the
decision under that editor's name. What the button does on a declined
submission is [A4](#a4).
Question: what is a recommend-only editor meant to be offered on the
Submission stage? Lean: mirror the Review stage's recommend-only treatment.
Offering the ordinary decision buttons to an editor the screen itself labels
recommend-only is at least misleading.
Basis: observed on a running site (2026-08-02; 2026-12-28, the button pressed
to the end on a journal and on a press) + code inspection (for a
recommend-only editor the Submission stage's code returns ordinary
send-to-review decisions, where the Review stage's returns recommendations).
<sup>[c](#fn-c)</sup> <sup>[d](#fn-d)</sup>

<a id="a3"></a>
**A3 — An empty leftover dialog lingers behind a deleted submission's error dialog** · ❓ · minor.
After a submission is deleted (Rule 6), revisiting its old workflow address (a
stale bookmark, a link in an old email) does get an answer: the dashboard opens
with an error dialog reading "Error" / "Invalid submission." / "OK", so the
reader is told the submission is gone. What remains is cosmetic. The error
arrives stacked over a lingering, essentially empty workflow dialog. That
dialog shows only the submission's number, under the top bar every workflow
dialog has (the "Help" link, "Tasks" and the user menu) and beside its back
arrow, "Close". It stays open after "OK" and after a reload, which brings the
error back; only its own "Close" closes it. It should have closed instead, or
the listing itself should have noted that the submission is gone.
Question: should the empty workflow dialog close when the error reports the
submission invalid? Lean: tidy it. The explicit error dialog is arguably
correct behavior; the leftover shell behind it just reads as unfinished.
Basis: observed on a running site (2026-08-02, journal and press; 2026-11-13
and 2026-12-28, journal, press and preprint server), by the dashboard address
as the Journal Manager, an Editor (journal and press), the assigned Section
Editor and the Site Administrator, and by the My Submissions address as the
Author; identical end state each time. An Author who types the editorial
dashboard's address gets the access-denied page instead.
<sup>[f-a3](#fn-a3)</sup>

<a id="a4"></a>
**A4 — An editor limited to recommendations can send a declined submission to review, and it stays "Declined"** · 🐞 · user-visible.
On a submission declined at this stage, a deciding editor is offered "Revert
Decline" and no way onward. An editor limited to recommendations has no
"Revert Decline" and is still offered the one button of [A2](#a2): "Send for
Review" on a journal, "Send to Internal Review" on a press. Pressing it
completes the decision wizard ("Sent for Review"; "Sent for Internal Review"
on a press) and opens Review Round 1 (on a press, Round 1 of Internal Review),
while the stage label still reads "Declined". The Author is emailed "Your
submission has been sent for review" ("Your submission has been sent for
internal review" on a press), and their own screen reads "Declined" beside
"Waiting for reviewers to be assigned.". A deciding editor finds "Revert
Decline" and "Delete" on the round. Expected: no send-to-review button while
the submission stands declined.
Basis: probe, 2026-12-28. <sup>[f-a4](#fn-a4)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Internal Review routing on the Submission stage** · ✅ · intended divergence.
A press's Submission stage offers two routes into review.
"Send to External Review" skips the internal review stage and opens External
Review Round 1. "Send to Internal Review" routes the submission into the
earlier Internal Review stage. A journal has a single "Send for Review" route
and no internal review stage. The Internal Review stage itself, and its own
round machinery, belong to *Internal Review stage* {OMP}.
Basis: code inspection (the press's Submission-stage decision set is
press-specific by design) + observed live (2026-08-02, 2026-12-28): both
routes present and landing as described. <sup>[f-omp1](#fn-omp1)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — No Submission stage on a preprint server** · ✅ · intended divergence.
A preprint server runs a single-stage workflow. Its only workflow stage is
Production, so a preprint is never in a Submission stage and no Submission
entry appears in a preprint's workflow menu. The send-to-review buttons and
"Accept and Skip Review" appear nowhere. The other moves a Submission stage
carries on a journal are on the Production stage: "Decline Submission" while
the preprint is queued; "Revert Decline" while it is declined, with "Delete"
for the Preprint Server Manager and the Site Administrator; and "Post the
preprint", which moves the work onward. They belong to *Production stage* and
*Publish, schedule & versions*.
Read from the code: the Submission-stage configuration a preprint server inherits never comes on screen, as no preprint ever occupies that stage.
Basis: code inspection (the application declares Production as its only
workflow stage) + observed live (2026-08-02, 2026-12-28): Production is the
only menu entry, and no send-to-review button and no "Accept and Skip Review"
appears in a preprint's workflow. <sup>[p](#fn-p)</sup>

### Retired

<a id="a1"></a>
**A1 — "Schedule For Publication" shown on a declined submission** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-28: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. The body and the register
were driven line by line on this version on 2026-12-28, on OJS, OMP and OPS
(each claim in the apps that have its surface), twice, on scratch contexts;
the two runs agree. The notes v1 to v5 and every "Live-probed 2026-12-28 on
this version" record that drive. Its scripts are kept as `K1/k1.js` and
`K2/k2.js` in
`lines/stable-3_5_0/shared/playwright/checks/U25-stable-3_5_0/`; a note names
its script by the folder (K2). The drive also read `main`'s kept
`shared/playwright/checks/U25/K13a/k13a.js`, run on this version. Unless a
note names this version, the older probes it dates were driven on the apps'
development line; they stay as the history of the claim.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-28 on this version (K1; Rules 1, 10; Actors row
"See the Submission-stage panels"; the "Reviewer Suggestion at Submission"
setting; OJS, OMP): opened by "View" from the lists, the
editors' "Submission" held "Current Submission Language: English",
"Submission Files" with "Upload", "Pre-Review Discussions" with "Add
discussion", and in the right-hand column the decision buttons, then
"Participants" with "Assign"; the Author's held the language line,
"Submission Files" without "Upload" and "Pre-Review Discussions" with "Add
discussion", and no right-hand column. With two author files and one uploaded
by the Section Editor the list was the same for the manager and the Author;
with none, "No Items". In a context with the setting on, the manager and the
assigned Section Editor saw "Reviewers Suggested by Author" with each name,
affiliation and reason on a submission with suggestions, queued, declined and
in Review, and no such panel on one without; the box unticked on Settings ›
Workflow › "Review" › "Setup", the panel was gone, and ticked again it was
back. The box was unticked on a seeded context and on one made with "Create
Journal" / "Create Press"; OPS has no "Review" tab. The assigned Funding
Coordinator got the "Error" dialog on "Submission" with suggestions, without,
and after the move to Review, again on each return to the entry, and after
"OK" the three panels; with the setting off, no dialog. The request for the
suggestions was answered 401:
`ReviewerSuggestionController::getRouteGroupMiddleware()` admits the Site Administrator, manager, sub-editor
and author role levels, not the assistant level. Code of the discussions
panel: `DiscussionManager` is a `GridWrapper` around the legacy
`grid.queries.QueriesGridHandler`, whose title at
`WORKFLOW_STAGE_ID_SUBMISSION` is `submission.queries.submission` "Pre-Review
Discussions" (lib/pkp locale; no app overrides the key).

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-28 on this version (K1, K2; Rules 7, 9; Actors
row "Record a decision"; OJS, OMP): no button that schedules or publishes, or
leads to a publication page, on "Submission" of a submission queued,
declined, a draft, brought back from Copyediting, with its only review round
cancelled, in Review, in Internal Review (OMP), in Copyediting, in
Production, scheduled (OJS), published from Copyediting and from Production,
and declined in Review; as the Journal Manager on all, as the Section Editor,
the recommend-only editor, the Funding Coordinator and the Guest Editor (OJS)
on several. Queued, the deciding editors had the buttons of Rules 2 to 4, the
recommend-only editor one send-to-review button, the assistants none; once
the submission had moved on, or was declined in Review, nobody had any, and
"Revert Decline" and "Delete" of the last stood on its round. Brought back,
the buttons were there again. Control: "Production" of a submission in
Production offered "Schedule For Publication". On "Title & Abstract" of the
queued submission the manager's "Schedule For Publication" (OJS, after an
issue and "Save") or "Publish" (OMP) ended on "The submission must be in the
Copyediting or Production stages before it can be published."; a declined one
added "A declined submission can not be published."; the status did not
change. Code: note g.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-28 on this version (K1; Rules 8, 10; OJS, OMP):
the Author's "Submission" entry had no box headed "Status" while the
submission was queued, declined, brought back from Copyediting or back from a
cancelled review round, and exactly one, above "Submission Files", in Review
("The submission is currently in the Review stage."; "External Review" and
"Internal Review" on OMP), Copyediting, Production, published and declined in
Review. The editors' entry had the same box in the same states. Code: notes
h, i.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-28 on this version (K1, K2; Actors rows "See the
Submission-stage panels" and "Delete the submission", Rule 6; OJS, OMP): a
Production editor assigned to nothing had the Journal Manager's panels and
buttons on a queued and on a declined submission, and their "Delete" worked;
assigned as Production editor, the no-access box. `admin` holding Journal
Manager: "Revert Decline" and "Delete". The assigned Section Editor and Guest
Editor (OJS): "Revert Decline" alone. A Journal Manager assigned as
Copyeditor or as Layout Editor: the no-access box; assigned as Section Editor
(Series editor on OMP): the onward buttons while queued, "Revert Decline"
alone while declined; as the submission's Author alone: "Revert Decline"
alone (on OPS too, on "Production"). An Editor in those positions was not
tried. Assigned Copyeditor, Layout Editor, Proofreader, Designer, Indexer and
Marketing and sales coordinator: the no-access box; the Editorial Board
Member: the "Error" dialog over an empty panel. With "Submission" ticked for
"Copyeditor" on Settings › Users & Roles › "Roles" the Copyeditor had the
panels without decision buttons and without "Assign"; unticked, the box
again. The Translator, and on OMP the Volume editor, had the author view from
My Submissions and the access-denied page at the dashboard's address. The
"Roles" list has "Guest editor" on OJS and none on OMP. Code:
`registry/userGroups.xml` gives `productionEditor` the Manager role level with
stages 4 and 5; `Schema::getPropertyStages()` gives a manager-level user with
no assignment that role on every stage, and `checkDecisionPermissions()`
falls back to the user's groups (note c); only OJS's file has `guestEditor`;
`translator` and `volumeEditor` are at the Author level.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-28 on this version (K1; Rule 11; OJS, OMP, OPS):
the old author-dashboard address took the Author to My Submissions with the
panel open on "Submission" (queued, declined), "Review (Round 1)" (OMP
"External Review (Round 1)" or "Internal Review (Round 1)") or "Copyediting",
and on OPS on "Title & Abstract". A Journal Manager without the Author role
and the Section Editor got the access-denied page "You do not currently have
sufficient privileges to view the submission."; another Author, "You don't
currently have access to that stage of the workflow.". A Journal Manager who
also holds Author was forwarded like the Author, for someone else's
submission too: there the author view's "Submission Files" had an "Upload"
button, which it lacked on their own (OJS, OMP). Code: note j.

<a id="fn-a"></a>
**a** — The workflow page composes each stage from the shared UI library's
`useWorkflowConfig` composables (`lib/ui-library/src/pages/workflow/composables/
useWorkflowConfig/`). Editorial Submission-stage panels come from
`workflowConfigEditorialOJS.js` `[WORKFLOW_STAGE_ID_SUBMISSION]`:
`getPrimaryItems` → `FileManager` namespace `SUBMISSION_FILES` (atom AFFW-286,
panel title `submission.submit.submissionFiles` "Submission Files") +
`DiscussionManager` (AFFW-287); `getSecondaryItems` → `ParticipantManager`
(AFFW-288) + `ReviewerSuggestionManager` when
`pageInitConfig.publicationSettings.isReviewerSuggestionEnabled` (AFFW-289);
the panel itself renders only while its list holds a suggestion. The setting is
`reviewerSuggestionEnabled` in the journal's and the press's context schema,
with no default; `PKPReviewSetupForm` adds its field where the schema has it. A
common `getPrimaryItems` prepends `WorkflowSubmissionStatus` for every stage
(note h). OMP composes via `useWorkflowConfigOMP.js` (`deepMerge` of the OJS
config then `workflowConfigEditorialOMP.js`); OMP's config defines its own
`[WORKFLOW_STAGE_ID_SUBMISSION].getActionItems` (note e) but does not redefine
the primary/secondary panels, so the panel roster is shared. OPS composes via
`useWorkflowConfigOPS.js` (`deepMerge` of OJS + `workflowConfigEditorialOPS.js`)
— see note p for why the Submission block never mounts there. Stage-open access
is the shared `permissions.accessibleStages` gate, owned by *Workflow screen &
stage access*. Live-observed 2026-08-02 (OJS and OMP): the panels render as
listed (the discussions panel's heading here is note v1). The
reviewer-suggestions panel was observed on OJS only
(shared panel config): with "Reviewer Suggestion at Submission" enabled but no
suggestions entered, no panel renders; with one suggestion entered through the
submission wizard, the panel "Reviewers Suggested by Author" renders under
Participants with the suggested reviewer and the author's reason. Which
assistants see the panels, live-probed 2026-09-02 (OJS and OMP, all four
assigned as participants to a submission at the Submission stage, each
opening it by the dashboard address): `copyeditor.carla`, `layouteditor.leo`
and `proofreader.pia` got "Workflow: Submission" over one line, "You don't
currently have access to that stage of the workflow.", and nothing else;
`assistant.rita` (Funding coordinator) got "Current Submission Language:
English", "Submission Files" (with "Upload"), the discussions panel,
"Participants", and no decision buttons. The gate is the group's stage set on
the Roles settings screen (Copyeditor: Copyediting; Layout Editor and
Proofreader: Production; Funding coordinator: Submission and Review).
Live-probed 2026-12-28 on this version: notes v1 and v4.

<a id="fn-c"></a>
**c** — The decision the buttons expose is built server-side by
`APP\submission\maps\Schema::getAvailableEditorialDecisions()` (per app),
gated by `checkDecisionPermissions()` (shared, `lib/pkp/classes/submission/
maps/Schema.php`): an editor's `canMakeDecision` is true only when they hold a
non-recommend-only Manager/Sub-editor stage assignment (or a non-recommend-only
Manager/Site-Admin group when unassigned); `isOnlyRecommending` is true when
they hold only recommend-only editorial assignments. Assistant-level roles pass
the `userHasAccessibleRoles` check but never satisfy `canMakeDecision`, so
`getAvailableEditorialDecisions()` returns an empty roster for them and no
buttons render. The UI reads the roster through `useSubmission().
isDecisionAvailable()`, which matches a decision's `stageId` against the
submission's active stage (note e). Live-observed 2026-08-02: an assigned
assistant gets no decision buttons on either app, and her
Participants panel is read-only (no "Assign", no row actions; panel mechanics
are *Stage participants*'). A recommend-only editor's observed offering is
findings A2 and A4. Live-probed 2026-12-28 on this version (K2; OJS, OMP): the
buttons, at the top of the right-hand column, for the Journal Manager,
Editor, unassigned Production editor, Site Administrator, Section Editor and
Guest Editor (OJS), queued and declined; none, in either state, for the
Funding Coordinator and a Copyeditor whose role was given the Submission
stage.

<a id="fn-d"></a>
**d** — For a **queued** submission at `WORKFLOW_STAGE_ID_SUBMISSION` the OJS
roster is `SendExternalReview` + `SkipExternalReview` + `InitialDecline`; for a
**declined** submission it is `RevertInitialDecline` only. OMP's roster
(`omp/classes/submission/maps/Schema.php`) is `SkipInternalReview` +
`SkipExternalReview` while queued, plus `InitialDecline` and `SendInternalReview`;
declined → `RevertInitialDecline` only. Both apps' recommend-only rosters come
from `Repo::decision()->getDecisionTypesMadeByRecommendingUsers(SUBMISSION)`:
OJS `[SendExternalReview]`, OMP `[SendInternalReview]`. Live-observed
2026-08-02: a recommend-only editor sees exactly those buttons — "Send for
Review" (OJS), "Send to Internal Review" (OMP) — with the participant row
annotated "Only allowed to recommend an editorial decision" (finding A2).
Driven 2026-08-02 (OJS): pressing the recommend-only editor's button completed
the decision wizard and recorded the decision — the control works.
Live-probed 2026-12-28 on this version (K2; OJS, OMP): the same button and
annotation; "Send for Review" and "Send to Internal Review" each completed the
wizard, the decision was logged under that editor's name, and a manager found
the submission in Review Round 1 (OMP Internal Review Round 1); on a review
round the same editor had "Recommend Revisions", "Recommend Accept" and
"Recommend Decline" (OMP Internal Review also "Recommend Send to External
Review"). Code: at this stage `getAvailableEditorialDecisions()` hands a
recommend-only editor `getDecisionTypesMadeByRecommendingUsers()`, whose types
are the ordinary send-to-review decisions.

<a id="fn-e"></a>
**e** — Buttons: `workflowConfigEditorialOJS.js` `[WORKFLOW_STAGE_ID_SUBMISSION].
getActionItems` pushes `WorkflowActionButton`s guarded by `isDecisionAvailable(
submission, DECISION_*)` — `DECISION_EXTERNAL_REVIEW` (label
`editor.submission.decision.sendExternalReview`, "Send for Review" on OJS),
`DECISION_SKIP_EXTERNAL_REVIEW` (`…skipReview`, "Accept and Skip Review"),
`DECISION_INITIAL_DECLINE` (`…decline`, "Decline Submission"),
`DECISION_REVERT_INITIAL_DECLINE` (`…revertDecline`, "Revert Decline"). OMP's
`workflowConfigEditorialOMP.js` replaces this getter wholesale: it uses
`DECISION_SKIP_INTERNAL_REVIEW` for the primary button (which localizes to
`editor.submission.decision.sendExternalReview`, "Send to External Review" on a
press), plus `DECISION_SKIP_EXTERNAL_REVIEW`, `DECISION_INITIAL_DECLINE`,
`DECISION_REVERT_INITIAL_DECLINE`, and `DECISION_INTERNAL_REVIEW`
(`…sendInternalReview`, "Send to Internal Review"). Decision types and their
transitions (`lib/pkp/classes/decision/types/`, OMP `omp/classes/decision/
types/`): `SendExternalReview` → `WORKFLOW_STAGE_ID_EXTERNAL_REVIEW`;
`SkipExternalReview` → `WORKFLOW_STAGE_ID_EDITING` (copyediting); `InitialDecline`
→ status `STATUS_DECLINED`, no stage change; `RevertInitialDecline` → status
`STATUS_QUEUED`; OMP `SkipInternalReview extends SendExternalReview` → external
review; `SendInternalReview` → `WORKFLOW_STAGE_ID_INTERNAL_REVIEW`. `isDecisionAvailable`
matches against `getActiveStage(submission)`, so buttons vanish once the
submission leaves the stage (Rule 9). App subclasses of these types: OJS
`SkipExternalReview` adds the payment-request step when publication fees are
on, OMP `SendExternalReview` changes the internal round's status and the file
lists; neither changes the stage or status above. Live-observed 2026-08-02: the queued rosters verbatim —
OJS "Send for Review" / "Accept and Skip Review" /
"Decline Submission"; OMP "Send to External Review" / "Accept and Skip Review"
/ "Decline Submission" / "Send to Internal Review" (that order — Internal
last; re-confirmed verbatim and in order on a second drive, 2026-08-02) — and the declined rosters of Rules 5–6.
"Send for Review" opened Review Round 1; "Send to External Review" opened
External Review Round 1 with the Internal stage left round-less; "Send to
Internal Review" opened Internal Review Round 1. Accept and Skip Review
observed live 2026-08-02 on OJS and OMP (wizard "Accept and Skip Review:
Notify Authors" → "Skipped Review"; stage label "Copyediting" on both apps;
Rule 3). Revert Decline observed live 2026-08-02 on OJS (wizard "Revert
Decline / Notify Authors / Submission Reactivated"; stage label back to
"Submission" with the full onward roster restored; Rule 5). The buttons'
disappearance after the stage is left observed live 2026-08-02 on OJS on two
independent submissions: after Accept and Skip Review, as after Send for
Review, the reopened Submission-stage entry offered none of the decision
buttons (Rule 9, scenarios 2–3). Live-probed 2026-12-28 on this version (K2;
Rules 2 to 5, 9; OJS, OMP): "Send for Review" → "Review Round 1"; OMP "Send to
External Review" → External Review Round 1, "Internal Review" left without a
round, and "Send to Internal Review" → Internal Review Round 1; "Accept and
Skip Review", pressed as an unassigned Production editor → "Skipped Review",
label "Copyediting"; "Decline Submission" → "Submission Declined", label
"Declined", still on "Submission"; "Revert Decline" → "Submission
Reactivated", label "Submission", the onward buttons back; these last two
the same after a reload. A submission declined in Review: no button on "Submission", "Revert
Decline" and "Delete" on its round.

<a id="fn-f"></a>
**f** — Delete: `workflowConfigEditorialOJS.js` (and the OMP getter) push a
`WORKFLOW_DELETE_SUBMISSION` button guarded by
`isDecisionAvailable(DECISION_REVERT_INITIAL_DECLINE)` (so, declined only) **and**
`hasCurrentUserAtLeastOneAssignedRoleInAnyStage(submission, [ROLE_ID_MANAGER,
ROLE_ID_SITE_ADMIN])`. The action (`useWorkflowActions().workflowDeleteSubmission`)
opens a `useModal` dialog titled `common.delete` "Delete", message
`editor.submissionArchive.confirmDelete` "Are you sure you want to permanently
delete this submission?", buttons "Confirm"/"Cancel", then `DELETE
/api/v1/{context}/_submissions/{id}`. The endpoint
(`lib/pkp/api/v1/_submissions/PKPBackendSubmissionsController::delete()`)
enforces `Repo::submission()->canCurrentUserDelete()` =
Manager (context) or Site Administrator, or an Author of an **incomplete**
submission (the wizard-draft path, not this button). No app overrides
`canCurrentUserDelete` (empty chain — shared). Live-observed 2026-08-02 (OJS
and OMP): the button and dialog verbatim as ruled — shown to a Journal Manager
on a declined submission only, not to a Section Editor on the same submission,
not on a queued one; confirming removed the submission from the dashboard's
Declined view and closed the workflow. Re-confirmed 2026-08-02 on a second
pass: the press delete driven end to end (declined roster, dialog verbatim,
confirm removes the monograph and closes the workflow), and the journal's
Declined-view before/after check walked as scenario 6 prescribes — the
declined submission listed only in the Declined view, never the default view,
gone from it after the delete; the Section Editor's missing Delete control
re-confirmed. Live-probed 2026-09-02 (OJS and
OMP, a submission declined at Submission): `editor.diana` (Journal editor /
Press editor, a `ROLE_ID_MANAGER` group, so it passes the
`hasCurrentUserAtLeastOneAssignedRoleInAnyStage` check) was offered
"Revert Decline" and "Delete"; pressing
"Delete" opened the same "Delete" / "Are you sure you want to permanently
delete this submission?" dialog, and "Cancel" kept the panel and the button;
`sectioneditor.ana` (assigned Section editor) was offered "Revert Decline"
only. The browser sends the delete as `POST …/api/v1/_submissions/{id}` (the
DELETE route by method override), answered 200. Live-probed 2026-11-13
(OJS, OMP, OPS, three runs; a scratch Journal Manager and the Site
Administrator each deleting a submission declined at Submission on screen,
from `workflow_1` on OJS and OMP and `workflow_5` on OPS): confirming closed
the panel, dropped `workflowSubmissionId` from the address and removed the
title from the list, before and after a reload. Then, as the Journal Manager
and as the Author, `{context}/workflow/access/{id}` and
`{context}/authorDashboard/submission/{id}` answered HTTP 404 with the bare
body "404 Not Found" and no title, and `{context}/workflow/index/{id}/{stage}`
(stage 1 on OJS and OMP, 5 on OPS) answered HTTP 500 with an empty document
(U24 A5's crash), on every app and run. The dialog, the closing of the panel
and the stale addresses were driven on this version on 2026-12-23 for *Workflow
screen & stage access* (its Rules 3 and 19, A5, A9). Live-probed 2026-12-28 on
this version (K2, `k13a.js`; Rule 6; Side effects): who has the button, note
v4; "Cancel" kept the panel and the button; "Confirm", as Production editor,
Editor and Journal Manager, closed the panel, dropped the number from the
address and took the submission off the list and off "Declined"; its
publication, files, assignments, decisions, log entries and notifications were
gone from the database, and no account or contact of the scratch journal got an
email in the six seconds after it, while the decline before it had sent one.
Confirmed after another manager had deleted the submission: "Error" / "Invalid
submission." / "OK" (404); after the person's manager role had been ended with
the panel open: "Error" / "The current role does not have access to this
operation." / "OK" (401), the submission still listed; the panel closed both
times, since `workflowDeleteSubmission()` closes it whatever the answer (OJS,
OMP). The older addresses answered as in November on the three apps, for the
Journal Manager and the Author. A Site Administrator whose Journal Manager role
had been ended got a panel with its header and nothing below, no button, and
the page's script failed ("object is not iterable (cannot read property
Symbol(Symbol.iterator))"; OJS, OMP):
[Workflow screen & stage access A8](U24-workflow-screen-and-stage-access.md#a8).

<a id="fn-a3"></a>
**f-a3** — Live-observed 2026-08-02 (OJS and OMP, identical terminal state;
driven as Journal Manager, Section Editor and Site Administrator on the
editorial address and as the author on My Submissions): after the delete, the
old workflow address opens the populated dashboard with an error dialog —
heading "Error", message "Invalid submission.", button "OK" — stacked over a
lingering workflow dialog that contains only the submission's id, under the
frame's strip (help link; Tasks; user menu) and Close. The help link then
showed a raw `##common.help##` locale key; this version's `TopNavActions.vue`
prints `help.help` "Help" (`fd00e45f`, pkp/ui-library#1050). Live-probed 2026-11-13 (OJS, OMP, OPS,
three runs; a scratch Journal Manager and the Site Administrator each
deleting on screen, then they, a Journal/Press editor (OJS, OMP) and the
assigned Section editor/Moderator on the editorial address with and without
`workflowMenuKey`, the Author on My Submissions'
`dashboard/mySubmissions?workflowSubmissionId={id}`): the same "Error" /
"Invalid submission." / "OK" dialog over the same shell, whose
`GET api/v1/submissions/{id}` answered 404; the shell's header holds only the
number (empty `h1` and `p`, no menu); its strip is the one a live
submission's dialog shows, with the help link named "Help" (targets the
app's `docs.pkp.sfu.ca` learning guide), "Tasks" (opening the "Tasks" side
panel over the shell) and the initials avatar; `rawKeys()` empty. After "OK"
the shell stays; a reload shows the shell and the error again; the shell's
Close closes it, drops `workflowSubmissionId` from the address and shows
the list, with no notice. Live-probed 2026-12-28 on this version (`k13a.js`;
OJS, OMP, OPS): the same for the Journal Manager, the Site Administrator, the
assigned Section Editor / Moderator and, on OJS and OMP, the Editor at the
dashboard's address, and for the Author at the My Submissions address. The
Author at the editorial dashboard's address got the access-denied page.

<a id="fn-a4"></a>
**f-a4** — Live-probed 2026-12-28 on this version (K1, K2; OJS, OMP): a
Section Editor (Series editor) assigned as "Only allowed to recommend an
editorial decision", on a submission declined at the Submission stage, had
"Send for Review" (OMP "Send to Internal Review") and no "Revert Decline". The
wizard's two steps ("Notify Authors", "Select Files") and "Record Decision"
went through (200) and ended on "Sent for Review" (OMP "Sent for Internal
Review"); the submission's stage was then Review (OMP Internal Review) with
one round, its status still declined, and the bubble "Declined". The Author
got one email, "Your submission has been sent for review" (OMP "Your
submission has been sent for internal review"). The Journal Manager found
"Revert Decline" and "Delete" on Round 1 and no button on "Submission". Code:
OJS's and OMP's `Schema::getAvailableEditorialDecisions()` return the
recommend-only list at `WORKFLOW_STAGE_ID_SUBMISSION` before they look at the
submission's status.

<a id="fn-g"></a>
**g** — `[WORKFLOW_STAGE_ID_SUBMISSION].getActionItems` holds the decision
buttons and "Delete" (notes e, f) and nothing else, in
`workflowConfigEditorialOJS.js` and `workflowConfigEditorialOMP.js` alike.
`editor.submission.schedulePublication` "Schedule For Publication" is pushed by
the Production stage's getter alone, while `getActiveStage(submission).id ===
WORKFLOW_STAGE_ID_PRODUCTION`. The getters behind the region above the panels
(`getPrimaryControlsLeft`, `getPrimaryControlsRight`) belong to the publication
pages' config, not to a stage's. The refusal on the publication pages is
*Workflow screen & stage access*' Rule 18d, driven on this version on
2026-12-23. Live-probed 2026-12-28 on this version: note v2.

<a id="fn-h"></a>
**h** — The status box is `WorkflowSubmissionStatus.vue`
(`lib/ui-library/src/pages/workflow/components/primary/`), mounted by every
stage's common `getPrimaryItems`. Its message is computed for: stage not started
(`workflow.stageNotStarted`), a future active stage (`workflow.submissionInFutureStage`
/ "The submission is currently in the {$stage} stage."), the review stages, and Production;
for a submission **active at the Submission stage** none of those branches
matches and the component renders nothing (Rule 8), queued or declined, since
the test is `submission.stageId > selectedStageId`. Live-observed 2026-08-02
(OJS and OMP): a queued submission shows no status box; the only state
indicator is the stage label under the submission's title — "Submission" while
queued, "Declined" after a decline (Rule 4). Live-probed 2026-12-28 on this
version: note v3.

<a id="fn-i"></a>
**i** — Author view: the common `getPrimaryItems` of
`workflowConfigAuthorOJS.js` (OMP's config merges over it) adds
`WorkflowSubmissionStatus`, the editorial view's status box (note h), to every
stage. `[WORKFLOW_STAGE_ID_SUBMISSION].getPrimaryItems` (and the OMP duplicate)
adds `SubmissionStatus` when `hasSubmissionPassedStage(submission,
WORKFLOW_STAGE_ID_SUBMISSION)` (AFFW-302), a name no page component registers
(`WorkflowPageOJS.vue`, `WorkflowPageOMP.vue`), so only a blank gap stands in
the panel column for it (note v3's drive);
then `FileManager` `SUBMISSION_FILES` (AFFW-303) + `DiscussionManager`; the
author config defines no
`getActionItems` for this stage, so no decision buttons render. `SUBMISSION_FILES`
grants the author `FILE_LIST`/`FILE_EDIT`/`FILE_DOWNLOAD_ALL`
(`managers/FileManager/useFileManagerConfig.js`). OPS's author config
(`workflowConfigAuthorOPS.js`) defines no Submission stage at all (note p).
Live-observed 2026-08-02 (OJS and OMP): the author's view holds the two panels
only — no Participants panel, no action area — and the
author's Submission Files panel offers no Upload button despite the config's
file-edit grant (list-only live; panel mechanics are *Submission files*').
Live-probed 2026-12-28 on this version: notes v1 and v3.

<a id="fn-j"></a>
**j** — Legacy grids: `AuthorSubmissionDetailsFilesGridHandler` (GRID-032) and
`EditorSubmissionDetailsFilesGridHandler` (GRID-033),
`lib/pkp/controllers/grid/files/submission/` (roles include Manager, Sub-editor,
Assistant, Author; ops `fetchGrid`/`fetchRow`), mounted by
`lib/pkp/templates/controllers/tab/authorDashboard/submission.tpl` (`load_url_in_div
id="submissionFilesGridDiv"`, atom AFFW-706). The
author-dashboard entry point `PKPAuthorDashboardHandler::submission()` now
`redirectUrl`s to `dashboard/mySubmissions?workflowSubmissionId={id}` — the
current Vue workflow — so the legacy tab is no longer shown. No app subclasses
either grid handler (empty chains). Live-observed 2026-08-02 on all three
apps: the old address, typed as the submitter, 302-redirects (via a locale
hop) to the current dashboard — OJS and OMP land on My Submissions with the
modern workflow dialog open, OPS on the submission's publication tabs — and
the legacy page's body class matches zero elements, so the legacy grids render
nowhere. The author forward re-confirmed live 2026-08-02 on OJS and OPS; an
account without the Author role is denied before any redirect — an Editor and a
Journal Manager (OJS) and a Moderator (OPS) get "You do not currently have sufficient
privileges to view the submission.", and an author who is not this
submission's gets "You don't currently have access to that stage of the
workflow." — the legacy handler admits the author role only
(`AuthorDashboardAccessPolicy`, `ROLE_ID_AUTHOR`), one shared code path across
apps. Live-probed 2026-12-28 on this version: note v5.

<a id="fn-omp1"></a>
**f-omp1** — OMP Submission-stage roster (note d) and action-item builder
(note e): `SkipInternalReview` (primary, labeled "Send to External Review") and
`SendInternalReview` ("Send to Internal Review") give the press its two review
routes; `SendInternalReview` targets `WORKFLOW_STAGE_ID_INTERNAL_REVIEW`
(*Internal Review stage* {OMP}). Live-observed 2026-08-02:
"Send to External Review" opened External Review Round 1 with no internal
round created; "Send to Internal Review" opened Internal Review Round 1.
Live-probed 2026-12-28 on this version (K2): the same, and the four queued
buttons in the order of note e.

<a id="fn-p"></a>
**p** — `ops/classes/core/Application::getApplicationStages()` returns
`[WORKFLOW_STAGE_ID_PRODUCTION]` only. The OPS
workflow menu (`useWorkflowNavigationConfigOPS.js::getWorkflowItems()`)
decides its own entries and pushes only the
Production stage entry (`manager.publication.productionStage` "Production"), and
`workflowConfigAuthorOPS.js` exports an empty `WorkflowConfig`. OPS's editorial
config still inherits the OJS Submission-stage block through the `deepMerge` in
`useWorkflowConfigOPS.js` (atoms AFFW-286..289, 291..295 carry an `ops` marking
on this basis), but no preprint ever occupies `WORKFLOW_STAGE_ID_SUBMISSION`, so
the block is never mounted. OPS's own decision roster
(`ops/classes/submission/maps/Schema::getAvailableEditorialDecisions()`)
serves only the Production stage (`Decline` while queued, `RevertDecline` while
declined; `ops/classes/decision/types/`, subclasses of `InitialDecline` and
`RevertInitialDecline`), never the Submission stage. Live-observed
2026-08-02: a preprint's workflow menu offered Production only, no Submission
entry and none of this spec's decision buttons anywhere in the dialog, while
Production showed its own controls ("Post the preprint", "Decline
Submission"); same-day checks on OJS and OMP showed the Submission entry and
its decisions as expected (finding OPS1). Live-probed 2026-12-28 on this
version (K1, K2): the "Workflow" group listed "Production" alone on queued,
declined and posted preprints, for the Site Administrator, the manager, the
Moderator and a recommend-only Moderator, and the Author had no "Workflow"
group; "Production" offered "Post the preprint" and "Decline Submission"
queued, "Post the preprint" and "Revert Decline" declined, with "Delete" for
the manager and the Site Administrator, and "Post the preprint" posted, beside
"Participants" and a panel headed "Discussions"; a typed address naming the
Submission, Review or Copyediting entry landed on "Production" (queued) or
"Title & Abstract" (declined, posted; the Author always); Settings › Workflow
had no control for stages. Cited from the body as <sup>p</sup>.

<a id="fn-s"></a>
**s** — Scenarios 1 to 5 and 8 to 10 use the seeded test journal, press and
server (`publicknowledge`) and roster accounts (passwords = username
doubled); 6, 7 and 11 each use a scratch journal or press from the context
scenario with throwaway `users[]` (same password rule, addresses
`<username>@mail.test`). Submissions are seeded through the scenario
submission endpoint, `submitted: true`, stage 1 unless `decisions[]` says
otherwise, submitter `author.alex` or the scratch Author. Files come from
`files[]` (`article.pdf` by the submitter); without the key a submission has
none. A decision a scenario presses is driven through the wizard on screen,
so its emails and transitions are real; a state named in a "Given" is seeded.
Below, SEND is `sendExternalReview` on OJS and `skipInternalReview` on OMP,
and a seeded round is `reviewRounds: [{reviewers: []}]` (OMP `{stage:
'external', reviewers: []}`). Scenarios 1–5: `editor.diana` (a
Journal-editor-group account with decision rights). 1: the first article with `files[]`, the
second without. 2: the cancelled round is `decisions: [SEND,
'cancelReviewRound']` with a round. 3: the article brought back is
`decisions: ['skipExternalReview', 'backFromCopyediting']`. 4: `manager.maya`
(Journal Manager) and `sectioneditor.ana` (Section Editor, assigned on submit
as the seeded section's or series' editor: OJS ART, OMP `series:
'monographs'`) to contrast the Delete button; the article declined in Review
is `decisions: [SEND, 'decline']` with a round. 5: `decisions:
['initialDecline']`. 6: scratch accounts `roles: ['manager']`, `['manager',
'sectionEditor']`, `['sectionEditor']` and `['author']`; three submissions
with `initialDecline`, the Section Editor in the first's `participants[]`,
the two-role account in the third's as `sectionEditor`. That account needs
its second role: an only role, ended, is replaced by Reader. It must be a
throwaway, and its role is ended last. The mailbox read is the scratch
Author's address in the mail catcher, Mailpit at `http://127.0.0.1:8025`; to
have an email to count from, the first submission may be declined on screen
instead of seeded declined. The role's end was driven on 2026-12-28 in the
database (note f); the scenario ends it on the "Edit" page. 7: scratch
`['author']`, `['editor']`, `['sectionEditor']` and `['translator']`, on OMP
`['volumeEditor']` too; the first article has `participants[]` for the
Section Editor, the Translator and the Volume editor, and in `files[]` a
second entry, `notes.md` with `genre: 'Other'` and `uploader` the Section
Editor; the second is `['skipExternalReview']`, the third as in 3. 8: two
scratch monographs via the OMP fleet (`series: 'monographs'`),
`editor.diana`. 9: a scratch preprint via the OPS fleet, `manager.maya`. 10:
`assistant.rita` (Funding Coordinator, stages Submission and Review) seeded
as `participants: [{username: 'assistant.rita', role: 'funding'}]`, control
`editor.diana`. 11: `review: {reviewerSuggestionEnabled: true}` and accounts
`['editor']`, `['manager']` and `['author']`; the first, third and fourth
submission with `reviewerSuggestions: [{givenName: 'Sam', familyName:
'Suggested', email: 'sam.suggested@mail.test', suggestionReason: 'Knows the
field.'}]`, the third with `initialDecline`, the fourth with `decisions:
[SEND]` and a round; all four are seeded before the setting is switched off
(the key is refused while it is off). OPS answers 400 on both keys, and the
seeded journal keeps the setting off. Never decline or delete a shared
roster submission: use scratch submissions so parallel tests are unaffected.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Submission stage (editorial view) | workflow → Submission stage menu entry | AFFW-286..289 |
| Submission-stage decision buttons {OJS} | workflow Submission stage → action buttons | AFFW-291..295 |
| Submission-stage decision buttons {OMP} | workflow Submission stage → action buttons | AFFW-296..301 (296..300 in scope; 301 Send to Internal Review is cited from *Internal Review stage* {OMP}) |
| Submission stage (author view) | My Submissions → View → Submission stage | AFFW-302, 303 |
| Legacy author-dashboard files grid | author-dashboard tab (redirects to current workflow) | AFFW-706 · GRID-032 · GRID-033 |

## Reference — code anchors

- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js` · `workflowConfigEditorialOMP.js` · `workflowConfigEditorialOPS.js` — Submission-stage panels and buttons
- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigAuthorOJS.js` · `workflowConfigAuthorOMP.js` · `workflowConfigAuthorOPS.js` — author view
- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/useWorkflowConfig{OJS,OMP,OPS}.js` — per-app deepMerge composition
- `lib/ui-library/src/pages/workflow/composables/useWorkflowActions.js` — `workflowDeleteSubmission`
- `classes/submission/maps/Schema.php` (each app) — `getAvailableEditorialDecisions()`; shared `lib/pkp/.../Schema.php::checkDecisionPermissions()`
- `classes/decision/Repository.php` (each app) — `getDecisionTypesMadeByRecommendingUsers()`
- `lib/pkp/classes/decision/types/` — `SendExternalReview`, `SkipExternalReview`, `InitialDecline`, `RevertInitialDecline`; OMP `omp/classes/decision/types/` — `SkipInternalReview`, `SendInternalReview`, `SendExternalReview`; OJS `ojs/classes/decision/types/SkipExternalReview.php`; OPS `ops/classes/decision/types/` — `Decline`, `RevertDecline`
- `lib/pkp/api/v1/_submissions/PKPBackendSubmissionsController.php::delete()` · `lib/pkp/classes/submission/Repository.php::canCurrentUserDelete()`
- `lib/pkp/controllers/grid/files/submission/{Author,Editor}SubmissionDetailsFilesGridHandler.php` (GRID-032/033) · `lib/pkp/templates/controllers/tab/authorDashboard/submission.tpl` (AFFW-706)
- `ops/classes/core/Application.php::getApplicationStages()` — OPS stage list: Production alone
- `lib/ui-library/src/managers/DiscussionManager/DiscussionManager.vue` · `lib/pkp/controllers/grid/queries/QueriesGridHandler.php` — the "Pre-Review Discussions" panel
- `lib/ui-library/src/pages/workflow/components/primary/WorkflowSubmissionStatus.vue` — the status box, both views
- App divergence points checked: no app subclass of either files-grid handler; OJS's `SkipExternalReview` adds the payment step alone; OMP adds its internal-review decision set; OPS reduces the workflow to one stage
