---
name: reviewers-review
status: verified
---

# Reviewer's review {OJS OMP}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A reviewer is asked by email to review a submission. This feature is
everything that happens on the reviewer's side of that request: the list of
their assignments under "My Assignments as Reviewer", the four-step review
wizard where they accept or decline, read the guidelines, download the files,
write or fill in the review and submit it, and the "Previous Reviews" box
where they re-read what they wrote in an earlier round. It also covers the
sign-in-free link a journal can put into its request emails. The editor's
side of the same assignment (inviting, reminding, reading the review) is
[→ reviewer assignment & management](U27-reviewer-assignment-and-management.md#statuses);
the review round the assignment belongs to is
[→ review stage & rounds](U26-review-stage-and-rounds.md#rounds). The
settings that shape the wizard (review type, forms, guidelines, one-click
access, deadlines) are configured in *Review setup & review forms* and take
effect here.

OPS does not install a reviewer role or a review stage: its Roles settings
list no reviewer group, the sidebar of every installed role has no "My
Assignments as Reviewer" group, and the review wizard has no page on a
preprint server. The list's address typed by any installed role shows the
access-denied page; the wizard's address shows a bare "404 Not Found" page
for every account (scenario 17). A Preprint Server Manager can still create
a role at the "Reviewer" permission level, though the server has no
review stage to give it, and invite a user to it. That user's sidebar
then shows a "My Assignments as Reviewer" heading with no entries under
it. After signing in on the server's own Login page, a user who holds
this role alone or beside Author lands on the list's page, which is
headed "undefined (0)", lists nothing, and opens an "Error" window over
the empty table ⚠ [OPS1](#ops1). <sup>p</sup> <sup>td15</sup>

On a press the wizard runs on both review stages. An Internal Reviewer's
wizard shows the press's "Internal Review Guidelines" and an External
Reviewer's the "External Review Guidelines"; everything else is the same,
but for the discussions list of step 3 (Rule 12). A press collects no
reviewer recommendation, so its step 3 has no "Recommendation" list
[OMP1](#omp1). <sup>q</sup> <sup>td6</sup>

## Actors & permissions

**Terms used below.** A **reviewer** is an account holding a reviewer role
in the journal (on a press: Internal Reviewer or External Reviewer). The
**assigned reviewer** of a submission is the reviewer with a review
assignment on it (a row in the editor's Reviewers panel). An assignment is
**answered** once the reviewer accepted or declined, and **closed** once the
review is submitted or the editor cancelled it. A Site Administrator or an
editor takes part only through a reviewer role of their own; editorial roles
give no access to any screen in this spec. <sup>l</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See "My Assignments as Reviewer"** (the sidebar group and its list) | • Reviewer: always, listing only their own assignments in this journal (Rule 2)<br>• Any other account: no sidebar group; the typed address shows the access-denied page <sup>a</sup> <sup>l</sup> |
| **Open the review wizard** | • The assigned reviewer: while the assignment is neither declined nor cancelled, in any round; also after the review is submitted (to read it; nothing can be saved then, Rule 13), and after the submission moved on without the review (the review can still be written and submitted, Rule 17)<br>• The assigned reviewer of a declined or cancelled assignment, and everyone else: refused, with the message Rule 15 gives for each case <sup>l</sup> |
| **Accept or decline** the request (step 1) | • The assigned reviewer: while the request is unanswered (the editor's side of the answer is [→ Log Response](U27-reviewer-assignment-and-management.md#unassign)) <sup>f</sup> |
| **Download the files for review** | • The assigned reviewer: on steps 1 and 3, the files the editor ticked for them; with "Restrict File Access" on, on step 3 only, after accepting (Settings)<br>• A Section Editor or an assistant assigned to the submission, an Editor (on a press, a Press Editor), assigned or not, a Journal Manager, the Site Administrator: a file link from the wizard downloads for them too (Rule 15)<br>• An account with no access to the submission's review files (a Section Editor or a reviewer with no assignment on it, the submission's author, a Reader): opening a file link is refused (Rule 15) <sup>e</sup> <sup>l</sup> |
| **Write, save and submit the review** (step 3) | • The assigned reviewer: after accepting, until the review is submitted or an editor completes it for them (Rule 13) <sup>h</sup> <sup>i</sup> |
| **Upload reviewer files** (step 3) | • The assigned reviewer: until the review is submitted; afterwards "Upload File" and each row's "Delete" are gone and only the row's "Edit" is offered, which still renames the file (Rule 13) <sup>h</sup> <sup>j</sup> <sup>td13</sup> |
| **Use the "Review Discussions" list** on steps 3 and 4 | • The assigned reviewer: add a discussion and edit it for one hour; reply, and delete their own reply at any time ("Are you sure you wish to delete this item? This action cannot be undone."), never edit it; they delete no discussion. The mechanics are [→ the discussions list](U37-tasks-and-discussions.md#panel); this spec owns only the fact that the list is offered here <sup>h</sup> <sup>td5</sup> |
| **Read an earlier round's review** ("Previous Reviews") | • The assigned reviewer, while their latest request on the submission is neither declined nor cancelled: for their own assignments on rounds the submission has moved past, their current one included once a later round opened without them (Rule 14, ⚠ [A12](#a12)) <sup>k</sup> |
| **Open a one-click review link** | • The addressed reviewer, signed out or signed in as themselves. A browser signed in as somebody else gets the browser's own error page (Rule 16, [A10](#a10)) <sup>m</sup> |

## Fields & validation

**Step 1 ("1. Request")** <sup>e</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "I do not have any competing interests" / "I may have competing interests (Specify below)" | no | Radio pair, shown only on a journal with a competing-interests policy (Settings). The first is preselected. Choosing the second reveals a rich-text box for the statement. What is saved is Rule 8 <sup>td4</sup> |
| Competing-interests statement (the box under the radios, no label of its own) | no | Rich text. Saved only with "I may have competing interests"; otherwise discarded. Left empty, the choice above it is not kept either (Rule 8) |
| "Yes, I agree to have my data collected and stored according to the privacy statement." | yes, until accepted | Checkbox, shown while the request is unanswered on a journal with a privacy statement (Settings); its words "privacy statement" link to the journal's privacy page. "Accept Review, Continue to Step #2" with the box unticked is refused with "This field is required." under the box, and the step stays. The box is gone once the request is accepted |

**Decline Review Request window** <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| The message (one rich-text box under "You may provide the editor with any reasons why you are declining this review in the field below.") | no | Prefilled with the journal's "Unable to Review" email: "Editors:" {OJS} / "Editor(s):" {OMP}, then "I am afraid that at this time I am unable to review the submission, "{title}," for {journal}. Thank you for thinking of me, and another time feel free to call on me." and the reviewer's name. What the reviewer types becomes the body of the decline email; with the box emptied, the email goes out with the prefilled text (Side effects). "Close" drops the typed text without a question and leaves the request unanswered ([A15](#a15)) |

**Step 3 ("3. Download & Review")** <sup>h</sup> <sup>i</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "For author and editor" | no | Rich text under "Review", shown when the assignment carries no review form. Nothing requires it: "Submit Review" with both boxes empty and no file under "Reviewer Files" ({OJS}: with a recommendation chosen) submits the review, as intended (Rule 13) |
| "For editor" {OJS} / "For editor only" {OMP} | no | Rich text, same condition. Never required <sup>td7</sup> |
| The review form's questions | per question, marked "*" | Shown instead of the two text boxes when the assignment carries a review form: the form's title and description, then each question as the form defines it (a text box, a checkbox group, a radio group or a drop-down).<br>• **A required question** left unanswered stops "Submit Review" only after its confirmation: the step stays, nothing is submitted, and the box "Please fill in required fields." / "Some required fields are not filled in. Please complete them before submitting your review." appears under the buttons ({OMP}: the first sentence prints as a raw key ⚠ [OMP3](#omp3)). "This field is required." also appears under each unanswered required question, a radio group included. The page stays scrolled at the buttons, so a mark on a question higher up is out of sight until the reviewer scrolls up. After a refused submit, an answer typed from the keyboard into a required text box clears its mark within a moment of the last key, and the next "Submit Review" asks "Are you sure you want to submit this review?" as usual. An answer pasted with the mouse can leave the box up, and the first press of "Submit Review" or "Save for Later" after it then does nothing; a second press works ⚠ [A23](#a23).<br>• **"Save for Later"** saves whether or not a required question is answered and shows "Your changes have been saved."; it brings no message of its own, and the box and the marks already up stay beside the notice. After a refused submit those are the refusal's. Before any submit they are those a first answer typed or chosen brought up, {OJS} the mark under a "Recommendation" left at "Choose One" among them ⚠ [A14](#a14).<br>• **A reload** clears the box and the marks and keeps what was saved, but for two kinds of answer. A drop-down question left blank comes back with its first option chosen, as the editor then reads it ⚠ [→ Reviewer assignment & management A57](U27-reviewer-assignment-and-management.md#a57). A required one is refused at "Submit Review" while blank, but passes with that first option once "Save for Later" was pressed and the page reloaded; one set back to blank after another option was saved comes back with the first option too. A checkbox question whose only tick was taken back comes back ticked ⚠ [A26](#a26) <sup>td21</sup> |
| "Reviewer Files" (the list under "Upload") | no | The reviewer's own attachments, from the newest upload to the oldest, whoever uploaded.<br>• **"Upload File"** opens the shared upload wizard ([→ the upload wizard](U36-submission-files.md#upload-wizard)), here with three steps, "1. Upload File", "2. Review Details" and "3. Confirm", and no file-type question. It never asks which file an upload revises, even with files listed: a corrected version of a listed file is uploaded as a new file and lists beside the earlier one, which stays until deleted. As everywhere the wizard is used, "Change File" in step 1 leaves the first file in the list too ⚠ [→ Submission files A14](U36-submission-files.md#a14). The file is stored as soon as it is attached ([→ stored at step 1](U36-submission-files.md#stored-at-step-1)): "Cancel" removes it, while the window's "Close" on step 1 asks nothing and keeps it. The editor sees it at once, the reviewer's own list only after a reload.<br>• **Each row** offers "Edit" and "Delete" ([→ deleting](U36-submission-files.md#delete)). "Edit" opens "Edit a file" with only the name box "Name the file (e.g., Manuscript; Table 1)", "Cancel" and "Save"; a saved name shows in the list at once and after a reload. With a changed name, "Close" asks "The data on this form has changed. Do you wish to continue without saving?"; "Cancel" asks nothing and drops the name. "Save" with the name emptied is refused with "This field is required.".<br>• **A file the editor uploaded** with "Upload File" in the row's "Review Details" window before the review is submitted ([→ the window on a request with no review](U27-reviewer-assignment-and-management.md#no-review-window)) lists here too, with the same "Edit" and "Delete", and both refuse the reviewer: "Edit" opens "Edit a file" holding only "The current role does not have access to this operation." and "Close"; "Delete" asks "Are you sure you wish to delete this item? This action cannot be undone." and, after "OK", shows the same refusal in a browser alert, the file still listed, after a reload too. Its name is a download link, as on the reviewer's own files, but opens a page with one line of machine text, the same refusal inside it: the reviewer cannot read the file ⚠ [A24](#a24) <sup>td12</sup>. A file the editor adds once the review is submitted lists here too <sup>td22</sup>.<br>• **An HTML or XML file** brings two browser alerts and a "Loading" line under the name box that stays, at "2. Review Details" and at each "Edit", though the file is saved ⚠ [A22](#a22).<br>• **Once the review is submitted**, "Upload File" and "Delete" are gone and "Edit" stays (Rule 13) <sup>h</sup> <sup>td13</sup> |
| "Recommendation" {OJS} | yes, on submit | Drop-down preset to "Choose One" listing, in this order, "Accept Submission", "Revisions Required", "Resubmit for Review", "Resubmit Elsewhere", "Decline Submission" and "See Comments". The six are the same on every journal: no setting adds one, renames one or switches one off. "Submit Review" with "Choose One" is asked for confirmation first; after "OK" the step stays and "This field is required." appears under the list. The mark stays beside the value the reviewer then chooses; the next "Submit Review" asks its question and submits. That is the only check a free-form submit meets (row 1). "Save for Later" keeps whatever is chosen. A press has no such field [OMP1](#omp1) <sup>td8</sup> |

## Rules & state

<a id="reviewer-dashboard"></a>
1. **Where the list lives.** The backend sidebar shows a "My Assignments as
   Reviewer" group to every reviewer. Its entries are the views of Rule 2,
   each written as its count and then its name ("3 Action Required by me");
   choosing one opens the list under a heading that reads the view's name
   with the count in brackets, "Action Required by me (3)". The browser tab
   reads "Submissions | {journal name}". For a reviewer with no other role
   the sidebar holds nothing else: it has no "Start A New Submission". A
   reviewer who holds no editorial role lands here after signing in on the
   journal's Login page; the precedence between this list, the editorial
   Dashboard and My Submissions is [→
   landing](U22-my-submissions.md#landing). The sidebar group next to it for
   editorial roles is [→ the editorial
   dashboard](U23-submissions-dashboard.md#views-sidebar). <sup>a</sup>
   <sup>td1</sup>
2. **The views.** The list has one row per submission, for the reviewer's
   latest assignment on it, and the row sits in exactly the views whose
   condition that assignment meets. A review submitted in an earlier round
   has no row once the reviewer is asked again ({OMP} nor has a submitted
   internal review, once they are asked on External Review). A cancelled
   assignment sits in none of the views while the submission is in review,
   except one the reviewer had declined first: it stays under "Declined".
   Once the submission moves to Copyediting, a cancelled request the
   reviewer had accepted is listed again, under "Archived" as "Incomplete" ⚠
   [A27](#a27). {OMP} An Internal Reviewer's unfinished assignment, accepted
   or unanswered, is in none of the views once the monograph is on External
   Review, though its address still works (Rule 17) ⚠ [OMP6](#omp6). The six
   views, in the sidebar's order: <sup>b</sup>

   | View | Lists |
   |------|-------|
   | "Action Required by me" | unanswered or accepted assignments whose review is not yet submitted, while the submission is still on that review stage |
   | "All assignments" | every assignment that is neither declined nor cancelled, as long as the submission is still on the stage or, once the review is submitted, not yet published |
   | "Completed" | submitted reviews on submissions that are not yet published |
   | "Declined" | assignments the reviewer declined, until the editor re-sends the request; a re-sent one is back under "Action Required by me" with "Respond to request" |
   | "Published" | submitted reviews on published submissions |
   | "Archived" | reviews never submitted, declined requests included, on submissions that moved on to Copyediting or Production |

   "Action Required by me" is the landing view.
3. **The table.** Four columns: "ID" (the submission's number, with a
   "Sort" control that does not reorder the rows ⚠ [A1](#a1)), "Submissions" (the title, plain text), "Editorial
   Activity" (one sentence about the assignment's state) and "Actions" (one
   button, or none). The dates follow the journal's "Date (Short)" setting
   (Settings › Website › Setup › "Date & Time"), year-month-day
   (2026-10-02) by default; the accepted row's does not ([A5](#a5)). The
   sentence and the button follow the assignment's state, "today" being
   the server's date: <sup>c</sup>

   | State | "Editorial Activity" reads | "Actions" button |
   |-------|----------------------------|----------------|
   | request unanswered, "Response Due Date" today or later, "Review Due Date" after today; also a declined request the editor re-sent, whatever its two dates ⚠ [→ Reviewer assignment & management A47](U27-reviewer-assignment-and-management.md#a47) | "Please accept or decline this request by {date}" | "Respond to request" |
   | request unanswered and never re-sent, "Response Due Date" before today | "Deadline for responding to this request has passed. Please accept or decline this request at the earliest." | "Respond to request" |
   | accepted, "Review Due Date" after today | "Please complete this review by {date} 00:00:00." (the date carries a midnight clock time ⚠ [A5](#a5)) | "Finish review" |
   | accepted, "Review Due Date" today or before; also an unanswered request, never re-sent, with both due dates today ⚠ [A18](#a18) | "Deadline for completing this review has passed. Please complete the review at the earliest." | "Finish review" |
   | review submitted (whether or not the editor has confirmed it), or completed by an editor for the reviewer (Rule 6) | "Review submitted on {date}" | "View" |
   | declined | "Request declined on {date}" | none |
   | not submitted and not declined, and the submission moved on to Copyediting or Production | "Incomplete" | none |

   "Respond to request", "Finish review" and "View" all open the review
   wizard (Rule 6). A review the reviewer submitted opens on
   "4. Completion" (Rule 13), one an editor completed for them as Rule 6
   says. The list offers no bulk controls and no row menu.
4. **Search and filters.** The list carries the search box "Search
   submissions, ID, authors, keywords, etc." and a "Filters" button opening
   the "Filters" window. A typed phrase stays in the box, whose X empties
   it, and the rows stay as they were ⚠ [A1](#a1). Past 30 rows a pager
   appears, but every page lists every row ⚠ [A1](#a1). On the seeded
   journal the window offers "Section" ("Articles", "Reviews"), "Issues",
   "Categories" and "Days since last activity" {OJS}, "Categories" and "Days
   since last activity" {OMP}. A journal with one section, no issues and no
   categories offers "Issues" and "Days since last activity", a press with
   no categories "Days since last activity" alone. With more than seven
   categories, "Categories" is a box to type in ("Selected: None") instead
   of tick boxes. Every window has "Clear Filters" and "Apply Filters". The
   window's "Clear Filters" unticks everything and leaves the window open. A
   tick left without "Apply Filters" is gone when the window is opened
   again; nothing asks. Each applied filter is named above the table,
   "Section: Reviews" for one, with an X of its own that takes it off, and
   "Clear Filters" beside them; with nothing applied, nothing about filters
   shows there. Applied filters go along to the next view and survive a
   reload; a search phrase survives a reload but is dropped on choosing
   another view. <sup>a</sup> <sup>td2</sup>
5. **The header's "Dashboard" link.** For a reviewer without an editorial
   role, the reader-side header's "Dashboard" item lands on this list. The
   item itself belongs to *Navigation menus & site chrome*. <sup>a</sup>
<a id="wizard"></a>
6. **The review wizard.** Every action link on the list opens the wizard, a
   page headed "Review: {submission title}", at the address
   `{journal path}/reviewer/submission/{submission id}`. The address names
   the submission, not the assignment: it opens the reviewer's assignment on
   the latest round they are assigned to. {OMP} A reviewer asked on both
   review stages gets the External Review's, and their internal review
   cannot be reached any more: no "Previous Reviews" box shows, and step 3's
   boxes are empty, with neither the submitted internal text nor a saved
   draft. Under the heading sit the "Previous Reviews" box (Rule 14, only
   when earlier rounds exist) and four tabs: "1. Request", "2. Guidelines",
   "3. Download & Review", "4. Completion". The wizard remembers the
   furthest step reached: the tabs beyond it are disabled, the tabs up to it
   can be revisited, and the page opens on the furthest step. A step number
   typed into the address beyond the reached step falls back to the reached
   step. When an editor completes the review of an unanswered request for
   the reviewer, with "Confirm" in the "Review Details" window of the
   reviewer's row ([→ the window on a request with no
   review](U27-reviewer-assignment-and-management.md#no-review-window)),
   "View" opens the wizard on "1. Request" with "Save and continue" disabled
   and the other three tabs greyed out: the reviewer cannot read the review
   recorded for them. <sup>d</sup> <sup>td16</sup> <sup>td22</sup>
<a id="step-1"></a>
7. **Step 1, the request.** The step shows, in order: the "Request for
   Review" text ("You have been selected as a potential reviewer of the
   following submission. Below is an overview of the submission, as well as
   the timeline for this review. We hope that you are able to participate.");
   "Article Title" {OJS} / "Book Title" {OMP}; "Abstract" {OJS} /
   "Description" {OMP}; "Review Type" with the assignment's type
   ("Anonymous Reviewer/Anonymous Author", "Anonymous Reviewer/Disclosed
   Author" or "Open"); the "Review Files" list of the files the editor ticked
   for this reviewer, one row per file with its name (a download link),
   date and component (the whole list absent, before and after accepting,
   when "Restrict File Access" is on: the files are then on step 3 only,
   Settings); the link "View All Submission Details", which opens a
   read-only window: the title as its heading, the abstract under it, and
   a table of what the submission records among "Keywords", "Subjects" and
   "Discipline", with no table when it records none. The authors, in a line
   under the title, and the table's "Supporting Agencies" and "Data
   Availability Statement" show only when the review type discloses the
   authors ("Open" and "Anonymous Reviewer/Disclosed Author" do, "Anonymous
   Reviewer/Anonymous Author" does not); the "Review Schedule" block
   with three read-only dates, "Editor's Request", "Response Due Date" and
   "Review Due Date"; the link "About Due Dates", which opens a dialog
   reading "The editor asks that you either accept or decline the review
   before the Response Due Date and complete the review by the Review Due
   Date."; on a journal with a competing-interests policy, the "Competing
   Interests" section (Rule 8); and, while unanswered, the privacy consent
   box (Fields). While the request is unanswered the step ends with the
   link "Decline Review Request" and the button "Accept Review, Continue to
   Step #2"; once accepted, with a single "Save and continue" button.
   The "Review Files" list's "Search" keeps every file listed, whatever is
   typed ⚠ [→ Submission files A20](U36-submission-files.md#a20).
   <sup>e</sup> <sup>td3</sup>
8. **Competing interests.** On a journal with a competing-interests policy
   the step shows "Competing Interests" with the guidance "This publisher
   has a policy for disclosure of potential competing interests from its
   reviewers. Please take a moment to review this policy.", a "Competing
   Interests" link opening the policy text in a dialog, and the radio pair
   of Fields. Accepting and "Save and continue" record the choice: the
   statement is kept with "I may have competing interests" and discarded
   with "I do not have any competing interests". With "I may have competing
   interests" chosen and the statement left empty, nothing says a statement
   is needed and the choice is not kept: the editor's row carries no badge,
   and step 1 opened again shows "I do not have any competing interests"
   chosen. A changed statement is lost without a question when the reviewer
   opens another tab or leaves the page before "Save and continue"
   ([A15](#a15)). Declining records nothing: a statement typed before
   "Decline Review Request" is lost, and the declined row carries no badge.
   A recorded statement shows to the editor as the row's "Competing
   Interests" badge ([→ the status
   column](U27-reviewer-assignment-and-management.md#statuses)). On a
   journal without a policy the section is absent and nothing is recorded.
   <sup>e</sup> <sup>td4</sup>
<a id="accept"></a>
9. **Accepting.** "Accept Review, Continue to Step #2" records the
   acceptance and moves to step 2. The editor's row turns "Request
   Accepted", the assigned editors receive the acceptance email, and the
   reviewer's list row moves to the accepted wording of Rule 3 with
   "Finish review" (Side effects). From then on step 1 shows "Save and
   continue" instead of the two response buttons. <sup>f</sup>
<a id="decline"></a>
10. **Declining.** "Decline Review Request" opens the "Decline Review
    Request" window (Fields). Its "Decline Review Request" button records
    the refusal, emails the editors the message, and sends the reviewer to
    the journal's public home page, where nothing mentions the decline,
    rather than back to their assignments ⚠ [A3](#a3). The list then shows "Request declined on {date}" with no
    action, and the assignment appears under "Declined". The wizard is
    closed to the reviewer from then on (Rule 15). An editor may ask again
    with "Resend Review Request", which reopens the request as unanswered
    ([→ resend](U27-reviewer-assignment-and-management.md#unassign)).
    <sup>f</sup>
11. **Step 2, the guidelines.** The step shows the journal's "Reviewer
    Guidelines" text ("Review Guidelines" from the review setup; on a press
    the stage's own guidelines) or, when none is configured, "This publisher
    has not set any reviewer guidelines.". "Continue to Step #3" moves on;
    "Go Back" returns to step 1. <sup>g</sup>
<a id="step-3"></a>
12. **Step 3, download and review.** The step shows, in order: the "Review
    Files" list again (always, whatever the file-access setting, because
    the reviewer has accepted by now); when guidelines are configured, a
    "Reviewer Guidelines" line with the link "Review Guidelines", which
    opens them in a dialog of that name; the review itself; the "Upload"
    section ("Upload files you would like the editor and/or author to
    consult, including revised versions of the original review file(s).")
    with the "Reviewer Files" list, "No Files" while empty (on an install
    running in strict mode the list stays on "Loading" and offers no
    "Upload File" ⚠ [A17](#a17), Settings); the "Review
    Discussions" list, "No Items" while empty, with "Add discussion" at its
    top right (Actors; a second copy sits on step 4, Rule 13; {OMP} step 3
    shows the External Review's list to an Internal Reviewer too, and only
    step 4 shows the list of their own stage,
    [→ the discussions list](U37-tasks-and-discussions.md#panel)); {OJS} the
    "Recommendation" list under "Select a recommendation and submit the
    review to complete the process. You must enter a review or upload a
    file before selecting a recommendation.", although an empty review
    is allowed (Rule 13) ⚠ [A7](#a7); and, last, the link "Go Back" (to step 2) and the buttons
    "Save for Later" and "Submit Review". The review is either the two
    free-text boxes under "Review" ("Enter (or paste) your review of this
    submission into the form below."): "For author and editor" and "For
    editor" {OJS} / "For editor only" {OMP}, neither with a line of
    explanation of its own; or, when the assignment carries
    a review form, the form's title, description and questions in the two
    boxes' place. Which one applies is the editor's choice per assignment
    ([→ review type, visibility, form](U27-reviewer-assignment-and-management.md#read-review));
    the forms themselves are built in *Review setup & review forms*.
    <sup>h</sup> <sup>td5</sup> <sup>td6</sup> <sup>td7</sup> <sup>td14</sup>
<a id="save-submit"></a>
13. **Saving and submitting.** "Save for Later" keeps everything typed,
    answered and chosen, but for a review form's drop-down question left
    blank and a checkbox question whose only tick was taken back (Fields
    step 3, [A26](#a26)), shows "Your changes have been saved." and stays on
    step 3. It mails nobody, and the reviewer's row on the editor's
    Reviewers panel stays "Request Accepted". That row's "Review Details"
    window prints none of the saved text or answers, nor a
    competing-interests statement, until the review is submitted, but the
    files of its "Download Review Form" menu hold the saved text: "Editor
    Form Shows All Review Sections" both boxes, "Author-Only Sections
    Displayed" the "For author and editor" text alone ([→ Read
    Review](U27-reviewer-assignment-and-management.md#read-review)). Before
    the submit the window holds the date the request was accepted, the
    "Reviewer Files" list, where each file shows as soon as its upload is
    finished, {OJS} a "Recommendation" list set to the reviewer's last saved
    choice, and the editor's own rating of the reviewer ([→ the window on a
    request with no
    review](U27-reviewer-assignment-and-management.md#no-review-window)).
    <sup>td9</sup> On a review form the same press can also show the
    refusal's messages; Fields step 3 says when ([A14](#a14)). Leaving the
    step without saving is Rule 18. Text that is saved and later emptied is
    not emptied by a further save: the field shows blank, but the earlier
    text is what stays on record and what the editor reads ⚠ [A4](#a4).
    "Submit Review" asks "Are you sure you want to submit this review?" at
    once, whatever the step holds; "Cancel" leaves step 3 as it was. Only
    after "OK" are the checks of Fields run: a review form's unanswered
    required question, and {OJS} a "Recommendation" left at "Choose One",
    keep the step with their messages. Nothing else stops the submit: a
    review with nothing typed and no file is allowed and goes through on a
    journal and a press alike, despite the journal's sentence under
    "Recommendation" ([A7](#a7)). A submit that passes moves to step 4,
    unless an assigned editor's account is disabled ([A25](#a25)). Step 4
    ("4. Completion") reads "Review Submitted" and "Thank you for completing
    the review of this submission. Your review has been submitted
    successfully. We appreciate your contribution to the quality of the work
    that we publish; the editor may contact you again for more information
    if needed.", with a "Review Discussions" list under them that has its
    own "Add discussion". From then on the review can no longer be saved or
    submitted: all four tabs open; step 1's "Save and continue", step 2's
    "Continue to Step #3", "Save for Later" and "Submit Review" are
    disabled; the two free-text boxes ({OJS}: and the "Recommendation" list)
    still take a change, which goes nowhere; a review form's questions show
    the submitted answers and take none: the text boxes refuse typing, the
    other kinds are greyed out; and "Reviewer Files" offers no "Upload File"
    and no "Delete", only each row's "Edit", which still renames the file:
    "Save" closes the window and the new name shows in "Reviewer Files",
    after a reload and in the window the editor's "Read Review" opens ([→
    Read Review](U27-reviewer-assignment-and-management.md#read-review)).
    The "View" on the review's row in the reviewer's submissions list opens
    this wizard on "4. Completion". An editor can complete the review in the
    reviewer's place, with "Confirm" in the row's "Review Details" window
    ([→ the window on a request with no
    review](U27-reviewer-assignment-and-management.md#no-review-window)). If
    the reviewer has the wizard open at that moment, every button there
    fails with nothing on screen, and the review they are writing is lost.
    How the wizard opens afterwards is Rule 6. <sup>i</sup> <sup>j</sup>
    <sup>td21</sup> <sup>td22</sup>
<a id="round-history"></a>
14. **Previous Reviews.** The wizard opens with a "Previous Reviews" box
    above the tabs whenever the reviewer's round is no longer the
    submission's latest round: one line per such round, in no fixed order,
    their current one included when a later round opened without them (on a
    press, as soon as the monograph has an External Review round, the
    Internal Reviewer's own review is listed this way) ⚠ [A12](#a12). Each
    line reads "Round {N} Review Submitted on {date}" with a "Read Round {N}
    Review" button. For a round the reviewer declined, the date is the
    decline date; for a round they accepted but never finished, and for
    their current round before they submit, the line ends after "Submitted
    on" with no date at all ⚠ [A2](#a2). A round whose accepted request the
    editor cancelled is listed the same way, without a date; a request
    removed with "Unassign Reviewer" leaves no line. The button opens a side
    window titled "Round {N} Review submitted by you for" with the
    submission title under it. Its left column shows:
    - **a submitted review**: {OJS} "Recommendation"; "Reviewer Comments"
      with "For editors and authors" and "For editors only", each heading
      only when the reviewer wrote a text for it and each entry numbered
      ("Comment 1: "); and "Attachments" ("These are files that you attached
      along with your review"), a download list shown only when the reviewer
      attached files. The files the editor sent for review are not listed ⚠
      [A13](#a13).
    - **a review written on a review form**: {OJS} "Recommendation" alone,
      {OMP} nothing: the answers are missing and nothing says so ⚠
      [A28](#a28).
    - **a declined round**: "Declined Date" and "Decline reason sent by
      email" with the email's subject "Unable to Review" on one line and the
      message sent under it; a decline sent with an empty message shows the
      "Decline Review Request" window's prefilled text there instead
      (Fields). When the reviewer declined two rounds of the submission on
      the same day, the window of the second shows the reason typed for the
      first ⚠ [A29](#a29). A decline the editor recorded with "Log Response"
      shows as an email the reviewer sent, the prefilled text over their
      name ⚠ [A31](#a31).
    - **an unfinished round**, one whose accepted request the editor
      cancelled included: only "The review was not completed.", with no word
      of a cancel.

    The right column shows "Article Metadata" (the same heading on a press)
    with "Type" (the section; on a press, the series), "Abstract" and
    "Keywords", each only when set, and "General Information" ("Editor's
    Request", "Response Due Date", and for a non-declined round "Review
    Accepted On", "Review Due Date", "Review Submitted On", each only when
    it has a date).

    All this lasts only while the reviewer's latest request on the
    submission is neither declined nor cancelled. Once it is, the wizard is
    closed to them (Rule 15), and the submitted review of the earlier round
    cannot be reached: a declined row has no button, a cancelled one is not
    listed. <sup>k</sup>
<a id="access"></a>
15. **Who is refused.** The wizard address opens only for the assigned
    reviewer of a live assignment. Anyone else who types it gets a page in
    the journal's public layout with one of two messages: an editor, the
    author, or any account without a reviewer role reads "The current role
    does not have access to this operation." (the access-denied page); a
    reviewer with no assignment on that submission, or whose assignment was
    declined or cancelled, reads "The current user is not assigned as a
    reviewer for the requested document.". A signed-out visitor gets the
    journal's Login page, and signing in there as the assigned reviewer
    continues to the wizard. A file link from the wizard downloads for the
    reviewer it was ticked for, for a Section Editor or an assistant (a
    Funding coordinator, say) assigned to the submission, for an Editor (on
    a press, a Press Editor), assigned or not, for a Journal Manager and for
    the Site Administrator. An account with no access to the submission's
    review files, such as a reviewer with no assignment on it, the
    submission's author or a Reader, gets no file: instead of the
    access-denied page, a page with no header or menu shows one line of
    machine text with "The current role does not have access to this
    operation." inside it or, for a Section Editor (on a press, a Series
    Editor) without an assignment, "You don't currently have access to that
    stage of the workflow." ⚠ [A6](#a6). With "Restrict File Access" on,
    step 1 lists no files at all; the reviewer reaches them on step 3 after
    accepting (Settings). "My Assignments as Reviewer" typed by an account
    without a reviewer role shows the access-denied page. <sup>l</sup>
<a id="one-click"></a>
16. **One-click access.** With "One-click Reviewer Access" on (Settings),
    the request email and the reminders the editor sends carry a personal
    link that needs no sign-in: opening it in a signed-out browser signs the
    reviewer in and lands on the wizard. A link mailed before the journal
    was upgraded from 3.4 to 3.5 or later no longer does: it opens the
    journal's Login page with no message, and signing in there as the
    reviewer opens the wizard ⚠ [A21](#a21). Opening the link does not use
    it up: a second open lands on the wizard again. A link stops working
    once the review is submitted or the request declined; such a link shows
    the "Invitation Unavailable" page ([→ the invitation-link
    landing](U06-user-invitations.md#invitation-landing)). A review asked
    for again with "Resend Review Request" comes without a link of its own:
    the email "Requesting your review again for {journal}" carries the plain
    wizard address, which asks for sign-in, the first request's link stays
    "Invitation Unavailable", and a "Request Resent" row offers no "Send
    Reminder" ⚠ [A32](#a32). Each reminder mints a link of its own, and the
    earlier link dies as soon as the reminder's window opens: it shows a
    bare "404 Not Found" page, not "Invitation Unavailable" ⚠ [A9](#a9); a
    request on another submission of the same journal does the same to the
    reviewer's earlier request link. A browser already signed in as somebody
    else gets the browser's own error page (in Chrome "This page isn’t
    working" and "HTTP ERROR 500"), which says nothing about the link or the
    account ⚠ [A10](#a10). Switching the setting off stops the links already
    mailed for requests not yet answered: they show a bare "404 Not Found"
    page. Switched on again, the same links work. With the setting off, the
    emails carry the plain wizard address, which asks for sign-in on the
    journal's Login page and then opens the wizard. <sup>m</sup>
17. **After the submission moves on.** When the editor decides the round
    without this review and the submission reaches Copyediting or
    Production, an unfinished assignment reads "Incomplete" with no action
    under "Archived" (Rule 3). The wizard address still opens the wizard at
    the step reached, and it still works: nothing on it says the round is
    over, and the review can be written and submitted as if the round were
    open ⚠ [A11](#a11); once submitted, the row leaves "Archived" for
    "Completed", or for "Published" when the submission is published. A
    finished review on a submission that moves on keeps its "View" button,
    under "Completed" and later "Published". {OMP} An Internal Reviewer's
    unfinished assignment is on no view once the monograph is on External
    Review (Rule 2, [OMP6](#omp6)). Unless the reviewer was asked there too
    (Rule 6), its address still opens the wizard at the step reached, with
    the saved draft; once submitted, the assigned editor gets "Review
    complete: …" and the row appears under "All assignments" and
    "Completed". <sup>b</sup> <sup>c</sup> <sup>td16</sup>
18. **Leaving step 3 unsaved.** A changed review-form answer, and {OJS} a
    changed "Recommendation", is guarded at the tabs and on leaving the
    page, but not at "Go Back". Pressing another tab asks "The data on this
    form has changed. Do you wish to continue without saving?": "Cancel"
    keeps step 3 with the change; "OK" opens the tab, and back on step 3 the
    answer or the list shows its last saved value ("Choose One" when nothing
    was saved). Leaving the page through the address bar asks the browser's
    own leave-page question, and leaving drops the change too. The "Go Back"
    link asks nothing: step 2 opens at once and the change is gone ⚠
    [A30](#a30). Text typed into "For author and editor" or "For editor"
    {OJS} / "For editor only" {OMP} is not guarded: either way out asks
    nothing, and back on step 3 the typed text is gone ⚠ [A15](#a15). Saving
    a discussion on the step in between saves none of it. <sup>i</sup>
    <sup>td18</sup>

## Side effects

- **Accepting** → the assigned editors of the stage ({OJS} each Editor,
  Section Editor and Guest Editor on its Participants panel; {OMP} each
  Press Editor and Series Editor; the journal's principal contact when
  nobody is assigned) receive the email "Review accepted: {reviewer}
  accepted review assignment for #{id} {authors} — "{title}"", sent under
  the reviewer's name with their address as reply-to. An assigned editor
  whose account is disabled gets nothing, and the others still get theirs.
  If the only assigned editor's account is disabled, nobody gets it, not
  even the principal contact ⚠ [A33](#a33). The submission's activity log
  records the acceptance, the editor's row turns "Request Accepted" and its
  History gains a line with the date and time followed by "Confirm" ([→
  history](U27-reviewer-assignment-and-management.md#history)). The log's
  line reads "{reviewer} has accepted the round {N} review for submission
  {id}.". What the acceptance does to an earlier reminder on the editor's
  row is [→ reminders](U27-reviewer-assignment-and-management.md#reminders).
  <sup>n</sup> <sup>td11</sup>
- **Declining** → the same editors, again without a disabled account
  ([A33](#a33)), receive the email "Unable to Review", its body what the
  reviewer typed in the window, or the prefilled text when they emptied the
  box, sent the same way. The activity log gains "{reviewer} has declined
  the round {N} review for submission {id}.", the editor's row turns
  "Request Declined", and a one-click link for the assignment stops working.
  <sup>n</sup> <sup>td11</sup>
- **Submitting** → every Editor, Section Editor and Guest Editor on the
  stage's Participants panel (on a press, every Press Editor and Series
  Editor), whether assigned when the submission came in or added later with
  "Assign", receives the email "Review complete: {reviewer} recommends
  {recommendation} for #{id} {authors} — "{title}"", sent from the journal's
  principal contact, its body naming the recommendation and the review type
  with a link to the submission, unless they opted out of it in their
  notification preferences (*Notifications center & email preferences*).
  "Assign" never offers the Journal Manager role ([→ stage
  participants](U35-stage-participants.md#assign-window)), so a Journal
  Manager receives the email only when also assigned there in one of those
  roles. On a press, which asks for no recommendation, the subject reads
  "Review complete: {reviewer} reviewed #{id} {authors} — "{title}"" and the
  body has no "Recommendation:" line. The email is written in the language
  of the reviewer's interface when they press "Submit Review": a reviewer
  working in French sends "Évaluation terminée: {reviewer} recommande
  {recommendation} pour #{id} {authors} — {title}", its body reading
  "{reviewer} a terminé son évaluation : …" and its links opening the French
  pages, to editors who work in English. On a press the French email still
  names a recommendation, "Aucun-e", in its subject and in a "Recommandation
  :" line, although the English one names none: the press's own wording of
  this email is not translated into French yet, so the French wording that
  names one is sent <sup>td19</sup>. The editors' header "Tasks" panel gains
  no entry; any other notice of the review on their screens is
  *Notifications center & email preferences*'s. The reviewer's own "Review
  pending." task is cleared, the activity log records "{reviewer} has
  completed the review for the round {N} review for submission {id}.", the
  editor's row turns "Review Submitted" ({OJS}: with "Recommendation:
  {recommendation}" under it), the round status box moves on ([→ round
  status](U26-review-stage-and-rounds.md#round-status)), and a one-click
  link for the assignment stops working. <sup>n</sup> <sup>td11</sup>
- **Submitting after an editor opened the row's "Review Details"** → the
  same effects, but the row then reads "Review Viewed" in place of "Review
  Submitted" ({OJS}: with "Recommendation: {recommendation}" under it),
  with "Read Review". <sup>td10</sup>
- **Submitting while an assigned editor's account is disabled** → the
  review goes in, but step 3 hangs and some of the effects above never
  come ⚠ [A25](#a25). <sup>td20</sup>
- **Saving for later** → no email, no task, no log entry; the editor's
  "Review Details" window shows none of the saved text, {OJS} only the
  saved recommendation, but the files of its "Download Review Form" menu
  hold the text (Rule 13). <sup>i</sup> <sup>td9</sup>
- **Uploading a reviewer file** → the file joins "Reviewer Files" on step 3
  and, at once, the editor's "Reviewer Files" in the window of the
  reviewer's row. "Review Details" in the menu of the row opens it headed
  "Review Details: {submission title}", before and after the submit; "Read
  Review", offered once the review is submitted, opens it headed "Review:
  {submission title}" ([→ Read
  Review](U27-reviewer-assignment-and-management.md#read-review)). Both hold
  "Reviewer Files". <sup>h</sup> <sup>td9</sup>

## Settings that modify behavior

All of these but the last are configured on other features' screens; they are listed for
their effect on the reviewer's screens. Unless said otherwise the screen is
Settings › Workflow › Review (its sub-tab "Setup" for the first two, "Reviewer
Guidance" for the guidelines and the policy), owned by *Review setup & review
forms*. <sup>o</sup>

A change reaches a request already sent and not yet answered: turning
"Restrict File Access" on takes the files off its step 1, a new policy
brings the competing-interests question, and an emptied privacy statement
removes the consent box. Its "Review Type" and both due dates stay as sent.
<sup>o</sup>

- **"Restrict File Access"** (the box reads "Reviewers will not be given
  access to the submission file until they have agreed to review it." {OJS}
  / "Reviewers will have access to the submission file only after agreeing
  to review it." {OMP}): on, step 1 shows no "Review Files" list and the
  files appear on step 3 once the reviewer accepts; off (the install
  default), the files are on step 1 already.
- **"One-click Reviewer Access"** ("Include a secure link in the email
  invitation to reviewers."): on, Rule 16; off (the default), the emails
  carry the plain wizard address. Switched off, it also stops the links
  already mailed (Rule 16).
- **"Review Guidelines"** (on a press "Internal Review Guidelines" and
  "External Review Guidelines"): the text of step 2 and of step 3's
  "Review Guidelines" dialog (Rules 11–12). Empty by default, when step 2
  reads "This publisher has not set any reviewer guidelines.".
- **"Competing Interests"** (the policy text): set, step 1 asks the
  competing-interests question (Rule 8); empty (the default), it does not.
- **Privacy Statement** (Settings › Website › Setup › Privacy Statement,
  *Journal identity & about pages*): present (the default on the seeded
  journal and on scratch journals), step 1 asks for consent before
  acceptance (Fields); empty, no box is shown.
- **Review forms** and the per-assignment **"Review Form"** choice: a form
  replaces the two free-text boxes on step 3 (Rule 12).
- **The assignment's "Review Type"**: shown on step 1, and it decides
  whether "View All Submission Details" names the authors (Rule 7). The
  default type comes from "Default Review Mode".
- **The assignment's due dates** ("Response Due Date", "Review Due Date",
  set by the editor from the journal's weeks-to-respond and weeks-to-review
  defaults): shown on step 1 and in the history window, and they decide the
  overdue wording of Rule 3; the defaults are *Review setup & review
  forms*'.
- **{OJS} The recommendations** of step 3's list are fixed: Settings ›
  Workflow › Review has no sub-tab for them (Fields step 3). <sup>td8</sup>
- **Automatic reminders**: sent to the reviewer by *reviewer assignment &
  management*, clocked in *Review setup & review forms*; on this side they
  are only more emails.
- **The install's strict mode** (the configuration file's "strict"
  option, set in that file only; no screen shows or changes it). Install
  default: Off. On, two browser alerts come up as step 3 opens, and its
  "Reviewer Files" list never loads and offers no "Upload File" (Rule 12)
  [A17](#a17). <sup>td14</sup>

## Cross-feature interactions

- **Reviewer assignment & management**: the editor's Reviewers panel, where
  every state this spec produces is read (the row statuses, History, Read
  Review, Log Response, Resend Review Request, Cancel Reviewer).
- **Review stage & rounds**: the round the assignment belongs to and its
  status box; what the author sees of a completed review is described
  there.
- **Review setup & review forms**: every setting above, and the review forms
  rendered on step 3.
- **User invitations**: the invitation record behind a one-click link and
  the "Invitation Unavailable" landing.
- **Submissions dashboard** and **My Submissions**: the neighbouring sidebar
  groups and the landing precedence.
- **Submission files**: the upload wizard behind "Upload File" on step 3.
- **Tasks & discussions**: the "Review Discussions" list on steps 3 and 4,
  and the reviewer's "Review pending." task.
- **Notifications center & email preferences**: any notice the editors get
  of a submitted review, and the review-complete email's opt-out.
- **Submission activity log & notes**: the log rows written on accept,
  decline and submit.
- **ORCID integration**: the deposit of a completed review is triggered
  from the editor's side, never from the wizard.
- **User profile**: once the account's password is changed in another
  browser, "Save for Later" and "Submit Review" on a review already open
  keep turning, with no message, and store nothing
  ([→ User profile A25](U03-user-profile.md#a25)).
- **Login & sessions**: for a reviewer who unticked "Keep me logged in" at
  sign-in, the same two buttons on a review left open until the session has
  ended keep turning too, with no message, and store nothing. With it
  ticked, as the Login page shows it, "Save for Later" still saves.
  <sup>td17</sup>

## Canonical scenarios

Scenarios 1 to 4, 6, 7, 11, 12, 14, 16 and 18 run on the seeded journal
with ready accounts and scratch submissions, scenarios 5, 8, 9, 10, 13 and
15 on a scratch journal of their own with throwaway accounts, and scenario
17 on a scratch preprint server and, for its home-made role, a second
one. Each email is read in the mailbox of the address it was sent to; the
accounts, passwords and tooling recipe are in the footnote. <sup>s</sup>

1. **The request appears in the reviewer's list**

   Given: Reviewer, with a fresh review request on a submission in review.

   - **Landing**: sign in on the journal's Login page: the landing page is
     the view "Action Required by me" under "My Assignments as Reviewer",
     headed "Action Required by me ({count})", and the browser tab reads
     "Submissions | {journal name}".
   - **The sidebar**: the "My Assignments as Reviewer" group lists its six
     views each as its count then its name ("1 Action Required by me"), the
     count including the request; the sidebar holds nothing else, and has no
     "Start A New Submission".
   - **The row**: shows the submission's ID and title, "Please accept or
     decline this request by {date}" (the date written year-month-day) and
     the button "Respond to request"; the row has no menu and the table no
     bulk controls.
   - **The views**: the same row is under "All assignments"; "Completed",
     "Declined", "Published" and "Archived" do not list it.
   - **"Filters"**: press it: the window offers "Section" ("Articles",
     "Reviews"), "Issues", "Categories" and "Days since last activity"
     {OJS} / "Categories" and "Days since last activity" {OMP}, with "Clear
     Filters" and "Apply Filters"; with nothing applied, nothing about
     filters shows above the table.
   - **A filter applied**: in that window tick "Reviews" under "Section"
     {OJS} / "Social Sciences" under "Categories" {OMP} and press "Apply
     Filters": the filter is named above the table ({OJS}: "Section:
     Reviews") with an X of its own and "Clear Filters" beside it. Choose
     the view "All assignments", then reload the page: the filter is still
     named there both times. Press its X: nothing about filters shows above
     the table. That the rows never follow the filter is not judged here
     ⚠ [A1](#a1).
   - **A phrase typed**: type "harvest" into the search box "Search
     submissions, ID, authors, keywords, etc." and reload the page: the box
     still reads "harvest". Choose the view "Completed": the box is empty.
   - **Control**: the same account's sidebar holds no "Editor Dashboard"
     group.

2. **Accept a review request**

   Given: Reviewer, on their list with an unanswered request whose
   submission has an assigned Section Editor.

   - **"Respond to request"**: press it: the page "Review: {title}" opens
     on "1. Request" with tabs 2 to 4 disabled. Type the wizard address
     with `?step=3` appended: step 1 shows again.
   - **Step 1**: "Review Type" reads "Anonymous Reviewer/Anonymous Author";
     "Review Schedule" shows "Editor's Request", "Response Due Date" and
     "Review Due Date". Press "View All Submission Details": the window
     shows the title and the abstract and no authors; close it. Press
     "About Due Dates": the dialog reads "The editor asks that you either
     accept or decline the review before the Response Due Date and complete
     the review by the Review Due Date."; close it.
   - **The privacy box**: its words "privacy statement" link to the
     journal's privacy page. Press "Accept Review, Continue to Step #2"
     without ticking it: "This field is required." appears under the box
     and the step stays.
   - **The acceptance**: tick the box and press again: "2. Guidelines"
     opens, reading "This publisher has not set any reviewer guidelines.".
     Reload the page: it opens on step 2, and step 1 now offers "Save and
     continue" alone.
   - **The list**: the row reads "Please complete this review by {date}"
     with "Finish review"; the clock time printed after the date is not
     judged here ⚠ [A5](#a5).
   - **The editor's side**: the Section Editor's mailbox holds "Review
     accepted: …", sent under the reviewer's name with the reviewer's
     address as reply-to. Section Editor: the Reviewers panel row reads
     "Request Accepted", its History holds a line with the date and time
     followed by "Confirm", and the submission's activity log reads
     "{reviewer} has accepted the round 1 review for submission {id}.".
   - **Control**: with step 2 reached, the wizard address with `?step=2`
     appended opens step 2, and with `?step=3` falls back to it.

3. **Decline a review request**

   Given: Reviewer, with an unanswered request on a round where the editor
   ticked one file for them, on a submission with an assigned Section
   Editor, and a second Reviewer of the journal with no assignment on the
   submission.

   - **A reviewer with no assignment**: the second Reviewer types the
     wizard address: the page reads "The current user is not assigned as a
     reviewer for the requested document.". Opening the address of the
     file's download link, copied from the first Reviewer's step 1, gives
     no file, and the page shows "The current role does not have access to
     this operation."; that it shows as one line of machine text on a page
     with no header or menu, not as the access-denied page, is not judged
     here ⚠ [A6](#a6).
   - **"Decline Review Request"**: Reviewer: on step 1 press it: the window
     opens with the prefilled message ("Editors:" {OJS} / "Editor(s):"
     {OMP}, "I am afraid that at this time I am unable to review the
     submission, …" and the reviewer's name). Add the line "No time this
     month" and press its "Decline Review Request": the browser lands on
     the journal's home page, which says nothing about the decline
     ⚠ [A3](#a3).
   - **The list**: open "My Assignments as Reviewer": the row reads
     "Request declined on {date}" with no button, under "Declined" only.
     Type the wizard address: the page reads "The current user is not
     assigned as a reviewer for the requested document.".
   - **The editor's side**: the assigned Section Editor's mailbox holds
     "Unable to Review" with the edited message as its body. Section
     Editor: the row reads "Request Declined" and the submission's activity
     log reads "{reviewer} has declined the round 1 review for submission
     {id}.".
   - **"Resend Review Request"**: Section Editor: press it on the row and
     send ([→ resend](U27-reviewer-assignment-and-management.md#unassign)).
     Reviewer: the row has left "Declined" and reads "Please accept or
     decline this request by {date}" under "Action Required by me" with
     "Respond to request"; step 1 again offers "Decline Review Request" and
     "Accept Review, Continue to Step #2".
   - **The message emptied**: Reviewer: press "Decline Review Request"
     again, delete all the text in the window's box and press its "Decline
     Review Request": the Section Editor's mailbox holds a second "Unable to
     Review", its body the prefilled text, "I am afraid that at this time I
     am unable to review the submission, …".
   - **Control**: the submission is in none of the second Reviewer's six
     views: the list holds their own assignments alone.

4. **Download the files for review**

   Given: Reviewer, with an accepted request on a round where the editor
   ticked one file for them and left a second file unticked, on a
   submission with an assigned Section Editor and an assigned Funding
   coordinator; the submission's Author, a Reader, the Site Administrator
   and a second Section Editor, not assigned to the submission.

   - **Step 1**: the "Review Files" list shows the ticked file, one row
     with its name as a download link, its date and its component; press
     the name: the file downloads.
   - **Step 3**: press "Save and continue", then "Continue to Step #3" on
     step 2: the same "Review Files" list heads step 3, and its name
     downloads the file there too.
   - **The editor's download**: the Section Editor assigned to the
     submission opens the same download link: the file downloads.
   - **The Funding coordinator and the Site Administrator**: each opens
     the same download link: the file downloads.
   - **The Author and the Reader**: each opens the same download link:
     no file downloads, and the page shows "The current role does not
     have access to this operation."; that it shows as one line of
     machine text on a page with no header or menu, not as the
     access-denied page, is not judged here ⚠ [A6](#a6).
   - **The Section Editor not assigned**: the second Section Editor opens
     the same download link: no file downloads, and the page shows "You
     don't currently have access to that stage of the workflow."; its form
     is not judged here either ⚠ [A6](#a6).
   - **Control**: the second file of the round, which the editor did not
     tick, is in neither list.

5. **Save a review for later**

   Given: Reviewer, on step 3 of an accepted request with nothing saved
   yet, whose submission has an assigned Section Editor.

   - **Leaving with a changed recommendation** {OJS}: choose "Accept
     Submission" in "Recommendation" and press the "2. Guidelines" tab:
     the browser asks "The data on this form has changed. Do you wish to
     continue without saving?"; press "OK": "2. Guidelines" opens. Press
     the "3. Download & Review" tab: "Recommendation" reads "Choose One".
   - **The review**: type "Sound method, thin data." into "For author and
     editor" and "Check the second table." into "For editor" {OJS} / "For
     editor only" {OMP}; {OJS} choose "Revisions Required" in
     "Recommendation".
   - **"Cancel" on the confirmation**: press "Submit Review": "Are you sure
     you want to submit this review?" appears; press "Cancel": step 3 is
     as it was, both texts still in their boxes.
   - **"Save for Later"**: press it: "Your changes have been saved."
     appears and the step stays.
   - **The editor's window meanwhile**: Section Editor: choose "Review
     Details" in the menu of the Reviewer's row: the window shows neither
     text; {OJS} its "Recommendation" list is set to "Revisions Required".
   - **Signed in again**: Reviewer: sign out, and in again on the journal's
     Login page with "Keep me logged in" left ticked: the list row still
     reads "Please complete this review by {date}" (what follows the date
     ⚠ [A5](#a5)) with "Finish review"; the wizard opens on step 3 with both
     texts ({OJS}: and the choice) restored.
   - **The session ended while the review is open**: with step 3 still open,
     end the browser's session: delete its session cookie, not the "Keep me
     logged in" one. <sup>s</sup> Type "Sound method, short title." into
     "For author and editor" in place of its text and press "Save for
     Later": "Your changes have been saved." appears, and after a reload the
     box holds "Sound method, short title.".
   - **Control**: the Section Editor's mailbox holds no "Review complete:
     …" and the Reviewers panel row still reads "Request Accepted".

6. **Submit a free-form review**

   Given: Reviewer, on step 3 of an accepted request whose submission has
   an assigned Section Editor, a second Section Editor added to the stage
   with "Assign" after the submission came in, and a second Reviewer with
   an accepted request on the same submission; a Journal Manager not on
   the submission's Participants panel.

   - **Step 3**: shows, in order, the "Review Files" list, "Review" with
     the boxes "For author and editor" and "For editor" {OJS} / "For editor
     only" {OMP}, "Upload" with "Reviewer Files" reading "No Files", the
     "Review Discussions" list reading "No Items" with its "Add
     discussion", {OJS} the "Recommendation" list, and last the link "Go
     Back" and the buttons "Save for Later" and "Submit Review".
   - **Two files, then "Edit"**: press "Upload File" under "Upload",
     attach a file and finish: it lists under "Reviewer Files" in place
     of "No Files". Press "Upload File" again: the wizard's tabs
     "1. Upload File", "2. Review Details" and "3. Confirm" ask nothing
     about which listed file the upload revises; attach a second file and
     finish: it lists above the first, which stays. On the first file's row
     press "Edit": the window "Edit a file" holds only the name box "Name
     the file (e.g., Manuscript; Table 1)", "Cancel" and "Save"; type
     "Annotated manuscript" into the box in place of the name and press
     "Save": the row shows "Annotated manuscript" at once, and again after a
     reload of the page.
   - **"Edit" left without a save**: on the same row press "Edit", type
     "Draft name" into the box in place of the name and press "Cancel":
     nothing asks, and the row still shows "Annotated manuscript". Press
     "Edit", type "Draft name" the same way and press "Close": the browser
     asks "The data on this form has changed. Do you wish to continue
     without saving?"; press "OK": the row still shows "Annotated
     manuscript". Press "Edit", empty the box and press "Save": "This field
     is required." shows; press "Cancel".
   - **The editor's window before the submit**: first Section Editor: on
     the Reviewers panel open the menu of the Reviewer's row and choose
     "Review Details": the window is headed "Review Details: {submission
     title}" and its "Reviewer Files" lists both files; close it.
   - **The submit**: Reviewer: type "Sound method, thin data." into "For
     author and editor" and "Check the second table." into the other box,
     {OJS} choose "Revisions Required", press "Submit Review" and "OK" on "Are
     you sure you want to submit this review?": "4. Completion" opens
     reading "Review Submitted" and "Thank you for completing the review of
     this submission. Your review has been submitted successfully. We
     appreciate your contribution to the quality of the work that we
     publish; the editor may contact you again for more information if
     needed.", with the "Review Discussions" list under them.
   - **The tabs**: all four are now open; on step 3 "Submit Review" and
     "Save for Later" are disabled.
   - **The list**: the row reads "Review submitted on {date}" with "View",
     under "Completed".
   - **The reviewer's task**: the header's "Tasks" panel, which held
     "Review pending." for the submission before the submit, holds it no
     longer.
   - **The editor's side**: the mailbox of each editor assigned to the
     stage holds "Review complete: …" with the recommendation in its
     subject ({OMP}: "Review complete: {reviewer} reviewed #{id} …", no
     recommendation); the first Section Editor's header "Tasks" panel gains
     no entry; the Reviewers panel row reads "Review Viewed", since the
     window was opened before the submit, {OJS} with "Recommendation:
     Revisions Required" under it; its "Read Review" opens a window headed
     "Review: {submission title}", listing both files under "Reviewer
     Files"; and the submission's activity log reads "{reviewer} has
     completed the review for the round 1 review for submission {id}.".
   - **The editor added with "Assign"**: the second Section Editor's
     mailbox holds the same "Review complete: …" as the editors assigned
     when the submission came in.
   - **A review submitted in French**: second Reviewer: on step 3 type
     "Clear and complete." into "For author and editor" ({OJS}: choose
     "Accept Submission") and press "Save for Later"; reopen the step with
     "/fr_CA" for "/en" in its address, press "Submit Review" and confirm,
     both now in French. Each editor's mailbox, the second Section
     Editor's included, holds a second email, "Évaluation terminée: …",
     its body reading "{reviewer} a terminé son évaluation : …" and its
     links opening the French pages, although the editors' screens show
     English.
   - **The Journal Manager**: the Journal Manager's mailbox holds neither
     "Review complete: …" nor "Évaluation terminée: …".
   - **Control**: "View" on the first Reviewer's list row opens the wizard
     on "4. Completion".

7. **Nothing stops an empty review**

   Given: Reviewer, with two accepted requests whose submissions have an
   assigned Section Editor, on step 3 of the first with nothing typed and
   no file.

   - **"Submit Review" on an empty step**: press it: "Are you sure you want
     to submit this review?" appears at once, with no field marked. Press
     "OK": {OJS} the step stays and "This field is required." shows under
     "Recommendation"; choose "Decline Submission": the mark stays beside
     it; press "Submit Review": the same question appears; press "OK".
     {OMP} nothing intervenes. Either way "4. Completion" opens and the
     Section Editor's mailbox holds "Review complete: …" for a review with
     nothing in it. {OJS} That the sentence under "Recommendation" says a
     review or file must be entered all the same is not judged here
     ⚠ [A7](#a7).
   - **The editor's row**: Section Editor: on the first submission's
     Reviewers panel the row reads "Review Submitted" ({OJS}: with
     "Recommendation: Decline Submission" under it).
   - **"Upload File"**: Reviewer: on the second request's step 3 press
     "Upload File" under "Upload": the "Upload File" wizard opens with the
     tabs "1. Upload File", "2. Review Details" and "3. Confirm"; attach a
     file and finish: it lists under "Reviewer Files" with "Edit" and
     "Delete" in place of "No Files".
   - **The upload left half-way**: press "Upload File", attach a second
     file and, still on "1. Upload File", press "Cancel": after a reload the
     list holds the first file alone. Press "Upload File", attach the second
     file again and, still on "1. Upload File", press the window's "Close":
     nothing asks, and the list still shows the first file alone.
   - **The file is there all the same**: Section Editor: on the second
     submission choose "Review Details" in the menu of the Reviewer's row:
     "Reviewer Files" lists both files; close the window. Reviewer: reload
     the page: "Reviewer Files" lists both, the second above the first.
   - **Files and no text**: with the boxes still empty ({OJS}: and "Decline
     Submission" chosen), press "Submit Review" and "OK": "4. Completion"
     opens the same way.
   - **The editor's "Read Review"**: Section Editor: on the second
     submission press it on the Reviewer's row: the window headed "Review:
     {submission title}" lists both files under "Reviewer Files"
     ([→ Read Review](U27-reviewer-assignment-and-management.md#read-review)).
   - **Control**: the "Upload File" wizard asks no file-type question,
     unlike the submission's own file upload.

8. **A review form instead of free text**

   Given: Reviewer, on a scratch journal with an active review form of four
   questions (a radio group marked required, then a text box, a checkbox
   group and a drop-down), on step 3 of an accepted request assigned with
   that form.

   - **Step 3**: shows the form's title, its description and its four
     questions in place of the two text boxes: the radio group marked "*",
     the text box, the checkbox group and the drop-down, each as the form
     defines it.
   - **"Submit Review" with the required question unanswered**: ({OJS}:
     with "Accept Submission" chosen) press it and "OK" on the
     confirmation: the step stays and the box "Please fill in required
     fields." / "Some required fields are not filled in. Please complete
     them before submitting your review." appears under the buttons
     ({OMP}: the wording of the box's first line is not judged here
     ⚠ [OMP3](#omp3)); nothing is submitted.
   - **The unanswered radio group**: the page stays scrolled at the
     buttons; scroll up to the radio group: "This field is required."
     shows under it.
   - **"Save for Later"**: type "Two figures are unlabeled." into the text
     box, tick "Figures" in the checkbox group, pick "Biology" in the
     drop-down, leave the radio group unanswered and press "Save for
     Later": "Your changes have been saved." appears; after a reload the
     three answers are restored and the radio group is still unanswered.
   - **Leaving with a change**: type "Three figures are unlabeled." into
     the text box and press the "2. Guidelines" tab: the browser asks "The
     data on this form has changed. Do you wish to continue without
     saving?"; press "Cancel": step 3 stays, the text box holding "Three
     figures are unlabeled.".
   - **The submit**: choose "Yes" in the radio group ({OJS}: with "Accept
     Submission" chosen), press "Submit Review" and "OK": step 4 opens.
   - **The form after the submit**: open "3. Download & Review": the text
     box shows "Three figures are unlabeled." and refuses typing; the radio
     group, the checkbox group and the drop-down show the submitted answers
     and are greyed out.
   - **Control**: neither "For author and editor" nor "For editor" {OJS} /
     "For editor only" {OMP} is on the step.

9. **Restricted file access**

   Given: Reviewer, on a scratch journal with "Restrict File Access" on,
   "Default Review Mode" "Open" and "Date (Short)" (Settings › Website ›
   Setup › "Date & Time") set to day.month.year, with one section, no issues
   and no categories, holding an unanswered request with one ticked file on
   a submission that records the supporting agency "Agency Alpha" {OJS},
   where a second Reviewer holds an unanswered "Anonymous
   Reviewer/Anonymous Author" request; an Editor of the journal, not
   assigned to the submission.

   - **Step 1**: shows no "Review Files" list. "Review Type" reads "Open".
   - **"View All Submission Details" on an "Open" review**: press it: the
     window names the authors and {OJS} the supporting agency "Agency
     Alpha", with the title and the abstract; close it.
   - **After accepting**: tick the privacy box, press "Accept Review,
     Continue to Step #2", then "Continue to Step #3": step 3 lists the
     file under "Review Files" and its name downloads it.
   - **An Editor not assigned**: Editor: open the address of the file's
     download link, copied from the Reviewer's step 3: the file downloads.
   - **"Filters" on a bare journal**: Reviewer: on "My Assignments as
     Reviewer" press "Filters": the window offers "Issues" and "Days since
     last activity" {OJS} / "Days since last activity" alone {OMP}, with
     "Clear Filters" and "Apply Filters".
   - **The date in the journal's own format**: second Reviewer: the list row
     reads "Please accept or decline this request by {date}" with the date
     written day.month.year, as in 26.01.2027.
   - **"View All Submission Details" on an anonymous review**: second
     Reviewer: step 1's "Review Type" reads "Anonymous Reviewer/Anonymous
     Author"; press "View All Submission Details": the window shows the
     title and the abstract, and neither the authors nor {OJS} "Agency
     Alpha"; close it.
   - **Control**: on the seeded journal (the setting off) an unanswered
     request's step 1 shows "Review Files" (scenario 3), and the window of
     its "Anonymous Reviewer/Anonymous Author" request names no authors
     (scenario 2).

10. **One-click access**

    Given: Reviewer, on a scratch journal with "One-click Reviewer Access"
    on, holding the request email ("Invitation to review" {OJS} /
    "Manuscript Review Request" {OMP}) with its review link, for a
    submission with one ticked file that nobody is assigned to; a Journal
    Manager of the journal.

    - **The link, signed out**: open it in a signed-out browser: the wizard
      opens on "1. Request" with the reviewer signed in. Open the same link
      in a second signed-out browser: the wizard again. Open it once more
      in the first browser, still signed in as the reviewer: the wizard
      again.
    - **The setting switched off, and on again**: Journal Manager: on
      Settings › Workflow › Review untick "One-click Reviewer Access" and
      save. Open the link in a signed-out browser: a bare "404 Not Found"
      page. Journal Manager: tick the box again and save. Open the link in a
      signed-out browser: the wizard again, on "1. Request".
    - **Other settings changed after the request**: Reviewer: step 1 shows
      the "Review Files" list and "Review Type" "Anonymous
      Reviewer/Anonymous Author". Journal Manager: on the same settings
      screen tick "Restrict File Access", set "Default Review Mode" to
      "Open" and save. Reviewer: reload the page: the "Review Files" list is
      gone, and "Review Type" still reads "Anonymous Reviewer/Anonymous
      Author".
    - **Response due today**: Journal Manager: in the row's "Edit" window
      set "Response Due Date" to today's date, leaving "Review Due Date" on
      its later date
      ([→ deadlines](U27-reviewer-assignment-and-management.md#due-dates)).
      Reviewer: the list row reads "Please accept or decline this request
      by {today's date}" with "Respond to request".
    - **Response overdue**: Journal Manager: in the same window set
      "Response Due Date" to yesterday's date. Reviewer: the list row reads
      "Deadline for responding to this request has passed. Please accept or
      decline this request at the earliest." with "Respond to request".
    - **A reminder's link**: Journal Manager: press the row's "Send
      Reminder" and send it
      ([→ reminders](U27-reviewer-assignment-and-management.md#reminders)).
      Reviewer: the reminder email carries its own link; opened in a
      signed-out browser it lands on the wizard; the request email's link,
      opened in that same browser, no longer does. The page it shows instead
      is not judged here ⚠ [A9](#a9).
    - **The acceptance**: tick the privacy box and press "Accept Review,
      Continue to Step #2": the journal's principal contact's mailbox holds
      "Review accepted: …", nobody being assigned to the submission.
    - **Review overdue**: Journal Manager: set "Review Due Date" to
      yesterday's date the same way. Reviewer: the row reads "Deadline for
      completing this review has passed. Please complete the review at the
      earliest." with "Finish review".
    - **The link after the submit**: press "Save and continue", "Continue
      to Step #3", type "Sound method, thin data." into "For author and
      editor" ({OJS}: and choose "Accept Submission"), press "Submit
      Review" and "OK". Open the reminder's link once more: the
      "Invitation Unavailable" page.
    - **Control**: with the setting off (the seeded journal), the request
      email's link shows the journal's Login page first, and signing in
      there opens the wizard.

11. **Read an earlier round's review**

    Given: Reviewer, asked again on round 2 of two submissions, having
    submitted a round-1 review of the first, whose keywords are "alpha" and
    "beta", with "Sound method, thin data." in "For author and editor",
    nothing in the other box and one reviewer file, and accepted but never
    finished their round-1 request on the second; and a second Reviewer
    asked again on round 2 of a third submission whose round-1 request they
    declined with the typed reason "No time this month".

    - **The list**: the first submission has one row, for round 2: "Please
      accept or decline this request by {date}" with "Respond to request",
      under "Action Required by me" and "All assignments"; "Completed" does
      not list the submission, though its round-1 review was submitted.
    - **"Previous Reviews"**: the first submission's wizard opens with
      "Previous Reviews" above the tabs, reading "Round 1 Review Submitted
      on {date}" with "Read Round 1 Review".
    - **"Read Round 1 Review"**: press it: the window "Round 1 Review
      submitted by you for" shows the title under it. Its left column
      shows {OJS} "Recommendation" with the choice, then "Reviewer
      Comments" with "Comment 1: " and "Sound method, thin data." under "For
      editors and authors", and no "For editors only"; then "Attachments"
      with the reviewer file. Its right column shows "Article Metadata" with
      "Abstract", "Keywords" with "alpha" and "beta" and, {OJS}, "Type"
      reading the section's name ({OMP}: no "Type", the monograph being in
      no series), and "General Information" with "Editor's Request",
      "Response Due Date", "Review Accepted On", "Review Due Date" and
      "Review Submitted On".
    - **An unfinished round**: on the second submission "Previous Reviews"
      has a line for round 1 with "Read Round 1 Review"; that the line reads
      "Submitted on" with no date is not judged here ⚠ [A2](#a2). Its window
      reads "The review was not completed." alone, with "General
      Information" lacking "Review Submitted On".
    - **A declined round**: on the third submission the second Reviewer's
      line reads "Round 1 Review Submitted on {date}", the decline's date;
      its window shows "Declined Date" and "Decline reason sent by email"
      with "Unable to Review" on one line and "No time this month" under
      it, and "General Information" with "Editor's Request" and "Response
      Due Date" only.
    - **Round 2 declined after round 1 was submitted**: Reviewer: on the
      first submission's step 1 press "Decline Review Request", then the
      window's "Decline Review Request". Open "My Assignments as Reviewer":
      the row reads "Request declined on {date}" with no button, under
      "Declined" alone. Type the
      wizard address: the page reads "The current user is not assigned as a
      reviewer for the requested document.", with no way left to the round-1
      review.
    - **Control**: on the second and the third submission no line names
      round 2, the round the wizard is open on.

12. **A submitted review can no longer be saved**

    Given: Reviewer, with a submitted review that carries one reviewer
    file on a submission with an assigned Section Editor, and an accepted,
    unsubmitted second request.

    - **"View"**: press it on the list row: the wizard opens on
      "4. Completion", and every tab opens.
    - **Steps 1 and 2**: step 1's "Save and continue" and step 2's
      "Continue to Step #3" are disabled.
    - **Step 3**: "Submit Review" and "Save for Later" are disabled. Type
      "Late addition" into "For author and editor": the box takes it,
      though nothing on the step can keep it; after a reload the submitted
      text is back without it. "Reviewer Files" offers no "Upload File",
      and the file's row offers "Edit" but no "Delete".
    - **"Edit" on the file's row**: press it: the window "Edit a file"
      opens with the name box "Name the file (e.g., Manuscript; Table 1)";
      type "Final remarks" into the box and press "Save": the window
      closes and the row shows "Final remarks". Reload the page and open
      "3. Download & Review": the row still shows "Final remarks".
    - **The editor's "Read Review"**: Section Editor: on the Reviewers
      panel press it on the Reviewer's row: the window is headed "Review:
      {submission title}" and its "Reviewer Files" lists the file as "Final
      remarks"
      ([→ Read Review](U27-reviewer-assignment-and-management.md#read-review)).
    - **Control**: the second request has "Save and continue", "Continue to
      Step #3", "Save for Later" and "Submit Review" enabled, and its step 3
      offers "Upload File", a file uploaded there offering "Edit" and
      "Delete".

13. **Declare competing interests**

    Given: Reviewer, on a scratch journal with a competing-interests policy
    and a "Review Guidelines" text, holding an unanswered request; a
    Journal Manager of the journal.

    - **"Competing Interests" on step 1**: the section shows with its
      guidance, a "Competing Interests" link (press it: the policy text
      opens in a dialog; close it) and the radio pair, "I do not have any
      competing interests" preselected. Choose "I may have competing
      interests (Specify below)": a rich-text box appears; type "I
      co-authored with the author in 2020." into it.
    - **The acceptance**: tick the privacy box and press "Accept Review,
      Continue to Step #2". Journal Manager: the Reviewers panel row
      carries a "Competing Interests" badge.
    - **The guidelines**: Reviewer: "2. Guidelines" shows the journal's
      "Review Guidelines" text; press "Continue to Step #3": step 3 shows
      "Reviewer Guidelines" with the link "Review Guidelines", which opens
      the same text in a dialog headed "Review Guidelines".
    - **The statement discarded**: open "1. Request", choose "I do not have
      any competing interests" and press "Save and continue". Journal
      Manager: the row carries no "Competing Interests" badge any more.
    - **Control**: on the seeded journal, which has no policy and no
      guidelines, step 1 has no "Competing Interests" section and step 3
      no "Review Guidelines" link (scenario 6).

14. **Left behind when the submission moves on**

    Given: Reviewer, with an accepted request whose wizard was never opened
    past step 1 on a submission the editor has since sent to Copyediting,
    a submitted review on a second submission in Copyediting, a submitted
    review on a third, published submission, and a request they declined on
    a fourth, in Copyediting.

    - **"Archived"**: the first submission's row reads "Incomplete" with no
      button, under "Archived" only.
    - **The wizard address**: type it: the wizard opens on "1. Request"
      with "Save and continue" enabled and nothing saying the round is over
      ⚠ [A11](#a11). Press "Save and continue", then "Continue to Step #3",
      type "Late review." into "For author and editor" ({OJS}: and choose
      "Accept Submission"), press "Submit Review" and "OK": "4. Completion"
      opens.
    - **"Completed"**: the row now sits under "Completed" as "Review
      submitted on {date}" with "View", no longer under "Archived".
    - **"Published"**: the third submission's row reads "Review submitted
      on {date}" with "View", under "Published" and under neither
      "Completed" nor "All assignments".
    - **A declined request**: the fourth submission's row reads "Request
      declined on {date}" with no button, under both "Declined" and
      "Archived", and under no other view.
    - **Control**: the second submission's row reads "Review submitted on
      {date}" with "View", under "Completed".

App-specific:

15. **Two stages, no recommendation** {OMP}

    Given: Internal Reviewer, with a request on a monograph in Internal
    Review on a scratch press with both guideline texts set and an editor
    assigned to the stage; an External Reviewer with a request on a second
    monograph of the press, in External Review; and a third Reviewer who
    holds both roles, with a submitted internal review on a third monograph
    and an unanswered request on it in External Review.

    - **Step 2**: shows the press's "Internal Review Guidelines" text.
    - **Step 3**: has no "Recommendation" list [OMP1](#omp1); its "Review
      Guidelines" link opens the "Internal Review Guidelines" text in a
      dialog.
    - **The submit**: type "Internal remarks." into "For author and
      editor", press "Submit Review" and "OK": "4. Completion" opens.
    - **The editor's email**: the assigned editor's mailbox holds "Review
      complete: {reviewer} reviewed #{id} …", naming no recommendation in
      its subject, and its body has no "Recommendation:" line.
    - **External Review**: External Reviewer: step 2 shows the "External
      Review Guidelines" text.
    - **A Reviewer asked on both stages**: third Reviewer: the list has one
      row for the third monograph, "Please accept or decline this request by
      {date}", under "Action Required by me"; "Completed" does not list it.
      Press "Respond to request": no "Previous Reviews" box shows. Tick the
      privacy box and press "Accept Review, Continue to Step #2": step 2
      shows the "External Review Guidelines" text. Press "Continue to Step
      #3": "For author and editor" and "For editor only" are empty, without
      the text of the internal review.
    - **Control**: on a journal, step 3 carries the "Recommendation" list
      and the email's subject names the choice (scenario 6).

16. **The recommendation reaches the editor** {OJS}

    Given: Reviewer, on step 3 of an accepted request whose submission has
    an assigned Section Editor.

    - **"Recommendation"**: the list is preset to "Choose One" and, after
      it, offers, in this order, "Accept Submission", "Revisions Required",
      "Resubmit for Review", "Resubmit Elsewhere", "Decline Submission" and
      "See Comments". Choose "Revisions Required", type "Please add a
      control group." into "For author and editor", press "Submit Review" and
      "OK".
    - **The editor's row**: Section Editor: the Reviewers panel row shows
      "Review Submitted" with "Recommendation: Revisions Required" under it.
    - **A later round**: Section Editor: open round 2 and ask the Reviewer
      again (the editor's side is *Reviewer assignment & management*).
      Reviewer: the "Read Round 1 Review" window shows "Revisions Required"
      under "Recommendation" (scenario 11).
    - **Control**: the Section Editor's "Review complete: …" email names
      "Revisions Required" in its subject.

17. **No reviewer surfaces on a preprint server** {OPS}

    Given: Preprint Server Manager (a Moderator and an Author see the
    same), on a preprint server holding one preprint.

    - **The sidebar**: has no "My Assignments as Reviewer" group.
    - **The typed addresses**: type the list's address
      (`{server path}/dashboard/reviewAssignments`): the access-denied
      page. Type the wizard's address
      (`{server path}/reviewer/submission/{preprint id}`): a bare
      "404 Not Found" page with no server header around it.
    - **Roles**: Settings › Users & Roles › Roles lists no reviewer group
      among the installed roles (a journal lists "Reviewer", a press
      "Internal Reviewer" and "External Reviewer"); its "Create New Role"
      window still offers the "Reviewer" permission level.
    - **"Create New Role" at "Reviewer"**: choose the "Reviewer" permission
      level: the whole "Stage Assignment" list is hidden, its "Production"
      box with it, and the role still saves.
    - **A home-made reviewer role**: a user holding such a role, alone or
      beside Author, signs in on the server's own Login page and types the
      wizard's address: the bare "404 Not Found" page. The page they land on
      after signing in, and its sidebar, are not judged here
      ⚠ [OPS1](#ops1).
    - **Control**: Preprint Server Manager: the "Editor Dashboard" group's
      list holds the preprint. <sup>p</sup>

18. **Who is refused**

    Given: Reviewer, with an accepted request on each of two submissions in
    review; the first submission's Author, and the Section Editor assigned
    to it.

    - **The Author**: Author: the sidebar has no "My Assignments as
      Reviewer" group; the list's typed address shows the access-denied
      page; the first submission's wizard address reads "The current role
      does not have access to this operation.".
    - **The Section Editor**: Section Editor: the same wizard address reads
      "The current role does not have access to this operation.".
    - **The editor cancels**: Section Editor: on the first submission's
      accepted row choose "Cancel Reviewer" and confirm
      ([→ cancel](U27-reviewer-assignment-and-management.md#unassign)).
    - **The cancelled reviewer**: Reviewer: the first submission sits in
      none of the six views of "My Assignments as Reviewer"; its wizard
      address reads "The current user is not assigned as a reviewer for
      the requested document.".
    - **Control**: the second submission's row still reads "Please complete
      this review by {date}" (what follows the date ⚠ [A5](#a5)) with
      "Finish review", and its wizard address opens the wizard.

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "Save for Later" and "Submit Review" on a review left open until the session has ended, for a reviewer who unticked "Keep me logged in" at sign-in: nothing stored (Cross-feature interactions): the Login page shows the box ticked, and scenario 5 walks the ticked end
  - a late review on a published submission, its row leaving "Archived" for "Published" (Rule 17): the row has no button by then, so the reviewer has to come back by an old email or a typed address
  - a request the reviewer declined and the editor then cancelled, still under "Declined" (Rule 2): a declined request seldom needs a cancel
  - an earlier round whose accepted request the editor cancelled, listed like an unfinished one, and a round whose request was removed with "Unassign Reviewer", not listed (Rule 14): a reviewer taken off one round is seldom asked again on the next
  - the "Read Round {N} Review" window of a round declined with an empty message, showing the "Decline Review Request" window's prefilled text in place of a typed reason (Rule 14)
  - one request accepted and one declined while the second of three assigned editors has a disabled account: "Review accepted: …" and "Unable to Review" in the mailboxes of the two enabled editors, nothing in the disabled one's (Side effects "Accepting", "Declining"): an account is seldom disabled while its holder is still an assigned editor
- **Nothing new to test**:
  - {OJS} the "Review accepted: …", "Unable to Review" and "Review complete: …" emails to an assigned Guest Editor (Side effects): the same three the assigned Section Editor gets in scenarios 2, 3 and 6
  - the earlier round's review out of reach after the editor cancels the later request (Rule 14): the same refusal scenario 11 reads after the reviewer declines it
  - a competing-interests policy set, and a privacy statement emptied, after a request was sent (Settings): both reach step 1 as "Restrict File Access" does in scenario 10
  - the two due dates of a request already sent staying when the journal's weeks change (Settings): they stay as its "Review Type" does in scenario 10
  - a competing-interests statement typed before "Decline Review Request", lost with the answer, the declined row without a badge (Rule 8)
  - "OK" on the review form's leave question, which opens the tab and drops the change (Rule 18)
  - a changed review-form answer left through the address bar, which asks the browser's own leave-page question (Rule 18)
  - a one-click link after a decline, dead the same way as after a submit (Rule 16, Side effects)
  - an empty Privacy Statement: step 1 without the consent box, one tick fewer (Fields, Settings)
  - {OMP} the recommendation "Aucun-e" in a press's French "Évaluation terminée: …" email, a wording variant of scenario 6's French email that changes once the press's wording is translated (Side effects "Submitting")
- **Register carries it**:
  - A1 (the search box, "Sort", "Filters" and the pager leaving the rows as they were; Rules 3–4)
  - A2 (the dateless "Round {N} Review Submitted on" line of an unfinished round; Rule 14)
  - A3 (the decline landing on the journal's public home page; Rule 10)
  - A4 (a saved text emptied and saved again keeping its old content on record; Rule 13)
  - A5 (the accepted row's due date printed with a midnight clock time; Rule 3)
  - A6 (the file refusal as one line of machine text, not the access-denied page; Rule 15)
  - A7 (the journal's step 3 saying "You must enter a review or upload a file before selecting a recommendation.", a check the step does not make; Rule 12)
  - A9 (an opened "Review Reminder" window or another submission's request killing the earlier one-click link with a bare "404 Not Found"; Rule 16)
  - A10 (a one-click link opened while signed in as somebody else ending on the browser's own error page; Actors row 9, Rule 16)
  - A11 (the left-behind assignment's wizard still taking and submitting a review; Rule 17)
  - A12 (the reviewer's own round listed under "Previous Reviews" once a later round opened without them; Actors row 8, Rule 14)
  - A13 (the files sent for review never listed in the "Read Round {N} Review" window; Rule 14)
  - A14 ("Save for Later" on a review form showing the refusal's messages beside "Your changes have been saved."; Fields step 3)
  - A15 (unsaved free-form review text dropped without a warning on leaving step 3, a changed competing-interests statement on leaving step 1, and the reasons typed in the "Decline Review Request" window on "Close"; Rules 8, 18, Fields)
  - A17 (two browser alerts on step 3, and its "Reviewer Files" list on "Loading" with no "Upload File", on an install running in strict mode; Rule 12, Settings)
  - A18 (a review reading "Deadline for completing this review has passed" on its due date, and a request whose response and review are both due today offering "Finish review"; Rule 3)
  - A21 (a one-click link mailed before the journal's upgrade from 3.4 landing on the Login page; Rule 16)
  - A22 (an HTML or XML reviewer file bringing two alerts and a "Loading" line that stays, at upload and at "Edit"; Fields step 3)
  - A23 (an answer pasted with the mouse making the next "Submit Review" or "Save for Later" press do nothing; Fields step 3)
  - A24 (a file the editor added before the submit listed under the reviewer's "Reviewer Files" with an "Edit", a "Delete" and a name that refuse the reviewer; Fields step 3)
  - A25 ("Submit Review" hanging on step 3 while an assigned editor's account is disabled; Rule 13, Side effects)
  - A26 (a checkbox question whose only tick was taken back coming back ticked; Fields step 3, Rule 13)
  - A27 (a cancelled request back on the reviewer's list as "Incomplete" once the submission moves to Copyediting; Rule 2)
  - A28 (a review form's answers missing from the "Read Round {N} Review" window; Rule 14)
  - A29 (the first round's reason shown for the second of two declines on one day; Rule 14)
  - A30 ("Go Back" on step 3 dropping a changed review-form answer or "Recommendation" unasked; Rule 18)
  - A31 (a decline the editor recorded shown to the reviewer as an email they sent; Rule 14)
  - A32 (the email of "Resend Review Request" without a one-click link; Rule 16)
  - A33 (an acceptance or decline emailed to nobody when the only assigned editor's account is disabled; Side effects)
  - OMP3 (the press's review-form refusal opening with a raw key; Fields)
  - OMP6 (a press's unfinished internal review on no view of the reviewer's list once the monograph is on External Review, its wizard still taking the review; Rules 2, 17)
  - OPS1 (a home-made reviewer role landing on a page headed "undefined (0)" that lists nothing under an "Error" window; Purpose, scenario 17)
- **No seed**:
  - {OMP} a press submission's supporting agencies in the "View All Submission Details" window of an "Open" review (Rule 7)
- **Owned by another feature**:
  - the "Review Discussions" list's mechanics on steps 3 and 4, a reviewer's own reply deleted and never edited among them (Actors row 7, Rules 12–13; *Tasks & discussions*)
  - the upload wizard's own mechanics behind step 3's "Upload File": "Change File", "Add Another File" and a row's "Delete" question (Fields step 3; *Submission files*)
  - the landing precedence between this list, the editorial Dashboard and My Submissions (Rule 1; *My Submissions*)
  - the reader-side header's "Dashboard" item landing on the list (Rule 5; *Navigation menus & site chrome*)
  - the review-complete email's opt-out and the editors' other notices of a submitted review (Side effects; *Notifications center & email preferences*)
  - the round status box moving on after a submit (Side effects; *Review stage & rounds*)
  - what the files of the editor's "Download Review Form" menu hold after "Save for Later" and before the submit (Rule 13; *Reviewer assignment & management*)
  - {OMP} step 3's "Review Discussions" list showing an Internal Reviewer the External Review's discussions (Rule 12; *Tasks & discussions*, whose scenario 12 reads the list of step 4)
  - "Categories" as a box to type in, on a journal with more than seven of them (Rule 4; *Categories*, scenario 4)
  - a tick left in the "Filters" window without "Apply Filters", gone when the window is opened again (Rule 4; *Submissions dashboard (editorial)*, scenario 5)
  - a drop-down question left blank reading as its first option (Fields step 3; *Reviewer assignment & management*)
  - a re-sent request never reading as overdue (Rule 3; *Reviewer assignment & management*)
  - "Search" on the "Review Files" list (Rule 7; *Submission files*)
  - a review an editor completes for the reviewer with "Confirm": the reviewer's wizard held on "1. Request" afterwards, and a wizard already open whose buttons fail (Rules 3, 6, 13; *Reviewer assignment & management*)
  - a file the editor adds to a submitted review, listed under the reviewer's "Reviewer Files" too (Fields step 3; *Reviewer assignment & management*)
  - the automatic reminders, only more emails on this side (Settings; *Reviewer assignment & management*)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-04), unreviewed unless
an entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Reviewer's "My Assignments as Reviewer" list: search, "Sort", "Filters" and the pager leave the rows unchanged | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A2](#a2) | "Previous Reviews" says "Round 1 Review Submitted on" with no date for a round the reviewer never finished | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | Reviewer empties a saved review text and saves again: the old text stays saved and is what the editor reads | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A5](#a5) | A reviewer's list shows an accepted review's due date with a midnight clock time, "2026-10-30 00:00:00" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | A file link opened after signing out, or without access to the file, shows one line of machine text | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Reviewer's step 3 on a journal says a review or file is required, yet an empty review is submitted | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | A second request, or a "Send Reminder" window opened and cancelled, kills the reviewer's one-click link, which then shows a bare "404 Not Found" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | A reviewer's one-click review link opened in a browser signed in as another user ends on the browser's own error page | 🐞 | medium · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | A reviewer's own review is listed under "Previous Reviews" once the submission has a later round | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A14](#a14) | A reviewer's first answer on a review form brings up "Please fill in required fields.", still shown after "Save for Later" | 🐞 | low | issues (claude), 2026-12-21 — re-verified |
| [A15](#a15) | Unsaved free-form review text is lost without a warning when the reviewer leaves step 3, while a changed "Recommendation" or review-form answer is guarded | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A17](#a17) | With strict mode on, step 3 opens with two browser alerts, and its "Reviewer Files" list stays on "Loading" with no "Upload File" | 🐞 | low | — |
| [A18](#a18) | On its due date a review already reads as overdue, to the reviewer and to the editor | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A21](#a21) | A reviewer's one-click link mailed before the upgrade from 3.4 opens the Login page, with no message | 🐞 | medium | issues (claude), 2026-12-02 — re-verified |
| [A22](#a22) | A reviewer uploading an HTML or XML file under "Reviewer Files" gets two error boxes, though the file is saved | 🐞 | low | — |
| [A23](#a23) | After an answer is pasted with the mouse, the first press of "Submit Review" or "Save for Later" can do nothing | 🐞 | minor | — |
| [A24](#a24) | A file the editor added to an unsubmitted review shows the reviewer an "Edit", a "Delete" and a download link that refuse them | 🐞 | minor | — |
| [A25](#a25) | A reviewer's "Submit Review" hangs on step 3 when an assigned editor has a disabled account, though the review goes in | 🐞 | medium · crash: server | — |
| [A26](#a26) | A reviewer who takes back the only tick in a checkbox question and saves finds it ticked again, and the editor reads it as ticked | 🐞 | user-visible | — |
| [A27](#a27) | An accepted request the editor cancelled comes back on the reviewer's list, as "Incomplete", once the submission moves to Copyediting | 🐞 | minor | — |
| [A28](#a28) | A reviewer who answered on a review form finds none of their answers in the "Read Round {N} Review" window | 🐞 | minor | — |
| [A29](#a29) | A reviewer who declines two rounds of a submission on the same day reads the first round's reason in both windows | 🐞 | minor | — |
| [A30](#a30) | "Go Back" on step 3 drops a changed review-form answer or recommendation, and asks nothing | 🐞 | minor | — |
| [OMP3](#omp3) | {OMP} On a press, a review form refused for an unanswered required question shows the reviewer a raw text code | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OPS1](#ops1) | {OPS} On a preprint server, a user given a "Reviewer"-level role and no editorial one lands, after signing in on the server's Login page, on a page headed "undefined (0)" under an "Error" window | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | Declining a request sends the reviewer to the journal's public home page instead of their assignments | ❓ | minor | — |
| [A11](#a11) | An assignment left behind under "Archived" still opens a wizard that takes and submits a full review | ❓ | minor | — |
| [A13](#a13) | The "Read Round {N} Review" window does not list the files that were sent for review | ❓ | minor | — |
| [A31](#a31) | A decline the editor records with "Log Response" is shown to the reviewer as an email they sent | ❓ | minor | — |
| [A32](#a32) | A review asked for again with "Resend Review Request" comes without a one-click link | ❓ | minor | — |
| [A33](#a33) | When the only assigned editor's account is disabled, a reviewer's acceptance or decline is emailed to nobody | ❓ | user-visible | — |
| [OMP6](#omp6) | {OMP} An Internal Reviewer's unfinished review leaves their list once the monograph is on External Review, though its wizard still takes it | ❓ | minor | — |
| [OMP1](#omp1) | A press's wizard collects no recommendation, and each review stage shows its own guidelines | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — Reviewer's "My Assignments as Reviewer" list: search, "Sort", "Filters" and the pager leave the rows unchanged** · 🐞 · low.
On "My Assignments as Reviewer", the search box, the "Sort" control
on the "ID" column and the "Filters" window do nothing: every phrase,
every sort and every filter shows the same rows in the same order.
The phrase stays in the search box, or "Section: Reviews" shows above
the table, over rows that do not match. The list is never cut into pages either: a
view with more than 30 rows shows them all on every page of its pager.

Nothing is lost: all of the reviewer's assignments stay on screen and
each one opens. The editors' dashboard has the same controls, and
there they work; its search cannot simply be reused, because it
matches author names, which a reviewer under anonymous review must
not find.

The fault came with the reviewer's list of 3.5. In 3.4 the reviewer's
list searched, filtered and paged; "Sort" is new with the 3.5 list
and has never worked on it.
Basis: probe, 2026-10-02. <sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — "Previous Reviews" says "Round 1 Review Submitted on" with no date for a round the reviewer never finished** · 🐞 · low.
A reviewer who is asked again on a later round finds their earlier
rounds under "Previous Reviews" on the page of the new review. For a
round on which they never submitted a review, whether they accepted the
request or never answered it, the line reads "Round 1 Review Submitted
on" and then nothing. It should say that the review was not completed,
as the window behind the "Read Round 1 Review" button beside it does:
"The review was not completed.".

Nothing is lost. A round whose accepted request the editor cancelled
reads the same. A round the reviewer declined does not show the
dateless line: it reads "Submitted on" with the date of the decline.

The state comes about when an editor opens a new round and adds a
reviewer whose earlier request is still open; the "Add Reviewer" list
offers them like anyone else. The fix is one branch in one ui-library
template, with a string that exists.

The same dateless line shows for the reviewer's own unsubmitted round once a later round opened without them ([A12](#a12)).
Basis: probe, 2026-10-02. <sup>[f-a2](#fn-a2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 saw the declined round's line with the date of the decline, which the report's Summary has as "(code)", and the dateless line for a round whose accepted request the editor cancelled too, which the report does not name; `PKPReviewerHandler::submission()` and `ReviewerSubmissionPage.vue` are as the report says (2026-12-29)

<a id="a3"></a>
**A3 — Declining lands on the journal's home page** · ❓ · minor.
After "Decline Review Request" the reviewer is sent to the journal's public
home page, not to "My Assignments as Reviewer" where the declined row now
sits. Nothing on the home page confirms the decline; the reviewer has to
find their way back to the list to see "Request declined on {date}".
Question: is the home page the intended destination? Lean: an old default
nobody revisited; the assignments list, or the wizard's own confirmation
step, would tell the reviewer what happened.
Basis: probe (2026-09-04, both apps). <sup>[f-a3](#fn-a3)</sup>

<a id="a4"></a>
**A4 — Reviewer empties a saved review text and saves again: the old text stays saved and is what the editor reads** · 🐞 · medium.
A reviewer who has saved text in "For author and editor" or "For
editor" ("For editor only" on a press) with "Save for Later", then
deletes all of it and saves again, sees "Your changes have been
saved." and an empty box. The deleted text is still the saved one. It
is back in the box when the review is opened again, and when the
reviewer submits with the box showing nothing, the editor reads the
deleted text as the review.

The editor has no sign that the text was withdrawn. A withdrawn "For
author and editor" text also goes on by itself: the default emails
that ask the author for revisions or decline the submission open with
every submitted review's "For author and editor" text in them, so it
reaches the author unless the editor cuts it out. An editor-only
remark first typed into that box by mistake is the plain case.

It needs a review without a review form, which is the default. The
fix is in one place, this step's save.
Basis: probe, 2026-10-02. <sup>[f-a4](#fn-a4)</sup>

<a id="a5"></a>
**A5 — A reviewer's list shows an accepted review's due date with a midnight clock time, "2026-10-30 00:00:00"** · 🐞 · low.
Once a reviewer accepts a review request, the row of their assignments
list reads "Please complete this review by 2026-10-30 00:00:00.": the
due date followed by a midnight time. Before they accept, the same row
reads "Please accept or decline this request by 2026-10-30", and the
review page shows "Review Due Date" as 2026-10-30, the date alone.

The reviewer reads a deadline of midnight that nobody set, since an
editor chooses a day and no time. From the 30th itself (Rule 3) the
list calls the review overdue, a separate fault ([A18](#a18)).

The date also ignores the journal's own "Date (Short)" setting: with
day.month.year chosen there, a request not yet answered reads
"26.01.2027" and the accepted review "2027-01-26 00:00:00".

The clock time shows on every review the reviewer has accepted and not
yet submitted, while it is not overdue and the submission is still in
review. The fix is one line in one ui-library file.
Basis: probe, 2026-10-02. <sup>[f-a5](#fn-a5)</sup>

<a id="a6"></a>
**A6 — A file link opened after signing out, or without access to the file, shows one line of machine text** · 🐞 · low.
A file's name in the workflow's file lists and in a reviewer's review
request is a link that downloads the file. When the person who opens
that link is signed out, or is signed in without access to the file,
the browser shows a page with no header or menu and one line of
machine text: the refusal as raw JSON, with "The current role does not
have access to this operation." inside it or, for a Section Editor (on a
press, a Series Editor) not assigned to the submission, "You don't
currently have access to that stage of the workflow.". They expect the
login page when signed out, and the access-denied page otherwise.

The ordinary way to meet it is a session that ended while the workflow
stayed open: pressing a file's name then shows that line, in a new tab
or in place of the page they were on, and nothing says to sign in
again.

An account without access (a reviewer with no assignment on the
submission who is given the link) is rightly refused. Only the form of
the refusal is wrong. That form is shared by every address of the older
kind the screens' scripts call, not only file links, so the fix changes
one shared answer.
Basis: probe, 2026-10-02. <sup>[f-a6](#fn-a6)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 read another sentence in the line of machine text for a Section Editor (on a press, a Series Editor) not assigned to the submission, "You don't currently have access to that stage of the workflow.", where the Summary quotes one sentence for everybody; the answer is still the one of `PKPComponentRouter::handleAuthorizationFailure()` (2026-12-29)

<a id="a7"></a>
**A7 — Reviewer's step 3 on a journal says a review or file is required, yet an empty review is submitted** · 🐞 · low.
On a journal, step 3 of a review tells the reviewer "You must enter a
review or upload a file before selecting a recommendation." The step
makes no such check. A reviewer who types nothing into "For author and
editor" and "For editor", uploads no file and chooses a
"Recommendation" can press "Submit Review" and "OK", and the review is
submitted.

The reviewer's row then reads "Review Submitted" and the editors
assigned to the submission are mailed "Review complete: …"; neither
shows that the review is empty. The editor sees it on opening the
review, which has no text and no file.

This shows on a review that uses the two text boxes, which is every
review the editor has not given a review form, the default. pkp's open
issue on this has decided to keep allowing an empty review and to
reword the sentence to "should".

A press's step states no such rule, and an empty review is submitted there at once.
Basis: probe, 2026-10-02. <sup>[f-a7](#fn-a7)</sup>

<a id="a9"></a>
**A9 — A second request, or a "Send Reminder" window opened and cancelled, kills the reviewer's one-click link, which then shows a bare "404 Not Found"** · 🐞 · medium.
With "One-click Reviewer Access" on, a reviewer's emails carry a personal
link that opens the review without a sign-in, and only the newest link
the journal made for that reviewer works. Three faults sit behind that,
each with its own report:
- A request to the same reviewer on a second submission of the journal
  kills the link in the first request's email, although that review is
  still waiting for the reviewer.
- Pressing "Send Reminder" on a reviewer's row withdraws the reviewer's
  current link as soon as the "Review Reminder" window opens; after
  "Cancel" nothing is mailed and the reviewer has no working link at all.
  The window opened on one submission's row also kills the reviewer's link
  for another submission of the journal.
- A link withdrawn in either way, or replaced by a reminder that was
  sent, opens a bare page reading only "404 Not Found", not the
  "Invitation Unavailable" page a cancelled or expired invitation gets;
  the same fault as a replaced role invitation's
  ([User invitations A3](U06-user-invitations.md#a3)).

A sent reminder replacing the same review's link is the invitations'
design. Nobody is told in any of the three; the reviewer can still sign
in with username and password and open the review from "My Assignments
as Reviewer".
Basis: probe, 2026-10-02. <sup>[f-a9](#fn-a9)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 widens the reminder window's report (`docs/issues/U28-A9-reminder-window-kills-reviewer-link.md`): the window opened on one submission's row also kills the reviewer's link for another submission of the same journal or press, "Cancel" pressed or not (`ReviewReminderForm::initData()`, `Invitation::invite()`); the report speaks of the row's own link alone (2026-12-29)

<a id="a10"></a>
**A10 — A reviewer's one-click review link opened in a browser signed in as another user ends on the browser's own error page** · 🐞 · medium · crash: server.
The app fails on the server when a reviewer's one-click review link is
opened in a browser that is signed in as somebody else: the browser
shows its own error page (in Chrome "This page isn’t working" and "HTTP
ERROR 500"), which says nothing about the link or the account. The
person expects the review, or at least to be told that they are signed
in to the wrong account.

The link opens the review as before once the browser is signed out.

It needs "One-click Reviewer Access" turned on in the review settings,
which is off by default, and a browser signed in to another account: a
reviewer who also has a second account, an editor trying the link they
have just sent, or a shared computer.

pkp already tracks this, with a fix proposed.
Basis: probe, 2026-10-02. <sup>[f-a10](#fn-a10)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 corrects the title, the Summary and the steps' outcome: Chromium and Firefox show their own error page ("This page isn’t working", "HTTP ERROR 500" in Chromium), not a blank one; the answer of `InvitationHandler::accept()` is empty as the report says, and only a browser without a window draws nothing (2026-12-29)

<a id="a11"></a>
**A11 — An archived assignment still opens a wizard that takes a full review** · ❓ · minor.
When the submission has moved on to Copyediting or Production without the
review, the list marks the assignment "Incomplete" with no button, yet the
wizard address opens the wizard exactly as it was: nothing says the round
is over, and the review can be written and submitted in full. The row
then reads "Review submitted on {date}" under "Completed", and the editor,
who has moved on to Copyediting, gets a review nobody asked for.
Question: should the wizard close (as it does for a cancelled assignment)
or open read-only once the submission has moved on? Lean: read-only with a
line saying the review is no longer needed.
Basis: probe (2026-09-04, step 1 to step 2; 2026-09-05, through "Submit
Review"; both apps). <sup>[f-a11](#fn-a11)</sup>

<a id="a12"></a>
**A12 — A reviewer's own review is listed under "Previous Reviews" once the submission has a later round** · 🐞 · low.
A reviewer's review page shows a "Previous Reviews" box for the reviews
they gave on earlier rounds of the submission. A reviewer who was only
ever asked on round 1 has no earlier round, and at first sees no box.
Once the submission has a later round that the reviewer is not part of,
the box appears and lists the review the page itself is for: "Round 1
Review Submitted on {date}" with a "Read Round 1 Review" button, which
opens a window showing only the reviewer's own review.

A reviewer who has not answered yet reads "Round 1 Review Submitted on"
with no date. Under the box the page still shows the request and its
"Accept Review, Continue to Step #2" button, so it stays plain that the
review is due. Nothing is lost, and the review can be accepted, written
and submitted as before.

On a journal it needs a new review round opened without the reviewer,
which is ordinary: an editor chooses the reviewers of each round anew.
On a press every Internal Reviewer gets it as soon as the monograph is
sent to External Review. The fault is one rule in one pkp-lib method.

The line without a date for an unsubmitted round is [A2](#a2).
Basis: probe, 2026-10-02. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — The "Read Round {N} Review" window does not list the files sent for review** · ❓ · minor.
A reviewer who was sent a file for a round does not find it in that
round's "Read Round {N} Review" window, which lists only the
"Attachments" they added themselves. It is the same for a reviewer asked
again on a later round and for one who was not.
Question: should the window list the files sent for review?
Basis: probe, 2026-12-29 (both apps). <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — A reviewer's first answer on a review form brings up "Please fill in required fields.", still shown after "Save for Later"** · 🐞 · low.
A reviewer whose review uses a review form types a first answer on the
review's third step, "3. Download & Review". At once the step shows
the box "Please fill in required fields." / "Some required fields are
not filled in. Please complete them before submitting your review."
under the buttons, and "This field is required." under every required
question not yet answered, a radio group included. These are the
messages of a refused "Submit Review", and the reviewer has pressed
nothing.

"Save for Later" pressed afterwards shows "Your changes have been
saved." beside them. The save goes through, a reload clears the
messages, and the review can be finished and submitted. The messages
come back at the first answer of every later visit while a required
answer is still missing.

On a press it happens when the form has a required question. On a
journal it happens with every review form, because "Recommendation"
counts as a required answer and gets the mark too. A review without a
review form is not affected.

The QA of the change that brought the box in accepted the messages
after the first answer. This report's view is that they are a fault,
because the box tells the reviewer a submit was refused when none was
made; the team decides, and the report's fix is for the case that it
agrees.

On a press the box's first line is a raw key ([OMP3](#omp3)).
Basis: probe, 2026-10-02; issue report walk, 2026-12-21. <sup>[f-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — An unsaved free-form review is dropped without a warning** · 🐞 · medium.
A reviewer who types into "For author and editor" or "For editor" {OJS} /
"For editor only" {OMP} and then presses another tab or leaves the page
before "Save for Later" is asked nothing, and back on step 3 the text is
gone. The same step asks "The data on this form has changed. Do you wish
to continue without saving?" before dropping a changed review-form
answer, so a tab press leaves only the free-form review unprotected.

Two more texts are lost the same way: a changed competing-interests
statement on step 1, when the reviewer opens another tab or leaves the
page before "Save and continue", and the reasons typed in the "Decline
Review Request" window, when they press "Close".

It is one fault of the shared form code, which never counts text typed into a
rich-text box as a change; the same loss on the Profile page and in the
static page, custom block, reviewer email and issue windows is reported with it
([Custom pages & blocks A19](U09-custom-pages-and-blocks.md#a19)).
Basis: probe, 2026-10-02. <sup>[f-a15](#fn-a15)</sup>

<a id="a17"></a>
**A17 — With strict mode on, step 3 opens with two browser alerts, and its "Reviewer Files" list stays on "Loading" with no "Upload File"** · 🐞 · low.
On an install whose configuration file has the "strict" option On, a
reviewer who has accepted a request gets two browser alerts as step 3
opens, "You don't currently have access to that stage of the workflow."
and "undefined", and finds the "Reviewer Files" list reading "Loading"
for good, with no "Upload File": they cannot attach a file to the
review, and a file uploaded before the setting was turned on is not
listed. The rest of the step works, "Submit Review" included. With
strict mode Off the list loads and offers "Upload File". The same setting also
breaks the Submission Library's "Delete"; the shared cause and its fix
are recorded with
[Submission & Publisher Libraries A5](U39-submission-and-publisher-libraries.md#a5).
Basis: probe, 2026-10-03 and 2026-12-29. <sup>[f-a17](#fn-a17)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 saw on 3.5 what the report has there "by code", the "Reviewer Files" list on "Loading" (`lib/pkp/templates/reviewer/review/step3.tpl`), and with it two browser alerts the report does not name; the dashboard's search works on 3.5 with the option On, as the report's Evidence says of `Collector::getQueryBuilder()` there, while its Summary names no version for that fault (2026-12-29)

<a id="a18"></a>
**A18 — On its due date a review already reads as overdue, to the reviewer and to the editor** · 🐞 · low.
An editor sets "Review Due Date" as a day, and the reviewer expects
that day to be in time. On the due date, the reviewer's list already
reads "Deadline for completing this review has passed. Please complete
the review at the earliest." for an accepted review; the day before,
it read "Please complete this review by 2026-10-15 00:00:00." (the
midnight time is a separate fault,
[A5](#a5)).
The editor's row of the assignment reads "Overdue" with "Send
Reminder", and the editors' "Reviews overdue" view lists the
submission. On its day a response is still in time on the reviewer's
list, but the "Reviews overdue" view already lists the submission
([→ the views](U23-submissions-dashboard.md#views-sidebar)).

The same "Deadline for completing this review has passed" sentence,
with a "Finish review" button, shows on a request not yet answered
whose "Response Due Date" and "Review Due Date" are both today, though
the reviewer never agreed to review. Both dates fall on the same day
by default, four weeks after the request. The button still opens the
request, so the reviewer can accept or decline.

Nothing is lost, and the review can still be submitted that day.
"Today" is the server's date, in the time zone the install is set to.
The fix is a handful of comparisons in one shared library.
The editor's row of the assignment reads "Overdue" by the same rule ([→ statuses](U27-reviewer-assignment-and-management.md#statuses)).
Basis: probe, 2026-10-15. <sup>[f-a18](#fn-a18)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 corrects the Summary's "A response date, by contrast, is in time on its day": it is on the reviewer's list, while the editors' "Reviews overdue" view already lists the submission that day, as the report's Cause says of `Submission\Collector::buildReviewStageQueries()` (code there) (2026-12-29)

<a id="a21"></a>
**A21 — A reviewer's one-click link mailed before the upgrade from 3.4 opens the Login page, with no message** · 🐞 · medium.
With "One-click Reviewer Access" on (Settings › Workflow › Review, the
box "Include a secure link in the email invitation to reviewers."), a
reviewer opens the link in a review request or reminder that the journal
mailed while it still ran 3.4. After the journal's upgrade to 3.5 or
later the link lands on the journal's Login page, with no message about
the link. Signing in there as the reviewer opens their review of the
submission. Links mailed after the upgrade work.

Every such link still in a reviewer's inbox stops working on the day of
the upgrade, and nobody is told: the setting still reads on, the
reviewer's row still reads "Request Sent", and the upgrade reports
nothing. On a journal that has already upgraded the links cannot be
brought back; a fix spares only the journals that upgrade after it.

It needs One-click Reviewer Access on, which is off by default, and
reviews still open at the upgrade, including on installs upgraded
straight from 3.3.
Basis: probe, 2026-12-02. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — A reviewer uploading an HTML or XML file under "Reviewer Files" gets two error boxes, though the file is saved** · 🐞 · low.
A reviewer who uploads an HTML or XML file under "Reviewer Files" on
step 3 gets two browser alerts as the upload window moves to "2. Review
Details": "The current role does not have access to this operation."
and then "undefined". Under the file's name box a "Loading" line stays
for good. The same alerts and the same "Loading" come back each time
the reviewer opens the file's "Edit", also after the review is
submitted. They expect the name box alone, as a PDF or a plain-text
file gets.

The alerts read as a failed upload, but nothing failed: "Continue" and
"Complete" still work, and the file is listed under "Reviewer Files",
at once and after a reload.

It happens on every journal and press, with no setting needed, but not
to a reviewer who is also a Journal Manager (Press Manager). The
window tries to show the "Dependent Files" list an HTML or XML file
carries
([→ dependent files](U36-submission-files.md#dependent-files)), and a
reviewer is not allowed to open that list. The second alert,
"undefined", follows every such refusal
([→ Submission files A27](U36-submission-files.md#a27)). Until 3.1.2,
which added the list to the window, a reviewer's HTML upload showed no
error.
Since: 2018-07-18 (pkp/pkp-lib#3942) · Basis: probe, 2026-12-14 (HTML files) and 2026-12-29 (HTML and XML files). <sup>[f-a22](#fn-a22)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 found that a reviewer who is also a Journal Manager or Press Manager gets the "Dependent Files" list and no alert, which the report's Impact ("a reviewer who attaches an HTML or XML file") does not say (`DependentFilesGridHandler::__construct()` admits the role), and saw the two alerts with an XML file, read in the code until then (2026-12-29)

<a id="a23"></a>
**A23 — After an answer is pasted with the mouse, the first press of "Submit Review" or "Save for Later" can do nothing** · 🐞 · minor.
On a review form the press is lost when three things come together: the
box "Please fill in required fields." is up under the buttons, after a
refused submit or since the first answer ([A14](#a14)); the last text
answer was pasted with the mouse, with the cursor still in that
question; and the page is longer than the window. As the box goes the
page moves, and the press lands beside the button: no question, no save,
no message. The reviewer expects the first press to ask or to save.

A second press works. Ctrl+V and typing never lose it; clicking
elsewhere on the page first avoids it, and so does choosing the
"Recommendation" last {OJS}.
Basis: probe, 2026-12-20 and 2026-12-29. <sup>[f-a23](#fn-a23)</sup>

<a id="a24"></a>
**A24 — A file the editor added to an unsubmitted review shows the reviewer an "Edit", a "Delete" and a download link that refuse them** · 🐞 · minor.
An editor who opens "Review Details" from the reviewer's row and presses
"Upload File" there, before the reviewer has submitted, adds it to the
reviewer's own "Reviewer Files" on step 3, with the name, the "Edit" and
the "Delete" the reviewer's own files carry. None of them works for the
reviewer. The name is a download link, but opens a page with one line of
machine text, "The current role does not have access to this operation."
inside it, in place of the review: the reviewer cannot read the file the
editor put there. "Edit" opens "Edit a file" holding only the same
sentence and "Close". "Delete" asks "Are you sure you wish to delete
this item? This action cannot be undone." and, after "OK", shows the
refusal in a browser alert; the file stays, after a reload too. The
reviewer expects a file they can read, and no controls that refuse them.

It does not happen to a reviewer who is also a Journal Manager (Press
Manager), for whom "Edit" and "Delete" work.

Nothing is lost: the file stays listed for the reviewer and in the
editor's "Review Details" window.
Basis: probe, 2026-12-20 and 2026-12-29. <sup>[f-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — A reviewer's "Submit Review" hangs on step 3 when an assigned editor has a disabled account, though the review goes in** · 🐞 · medium · crash: server.
An editor is assigned to a submission and their account is later
disabled. A reviewer of that submission presses "Submit Review" and
"OK" and expects "4. Completion". Instead the app fails on the server:
"3. Download & Review" stays with a spinner, "Submit Review" and "Save
for Later" are greyed out, and no message appears.

The review has gone in all the same. The wizard's address, opened
again, shows "4. Completion" with "Review Submitted", and the
reviewer's row on the editors' Reviewers panel reads "Review
Submitted". What should follow stops halfway:
- some or all of the other editors get no "Review complete: …" email;
- the activity log has no "{reviewer} has completed the review for the
  round {N} review for submission {id}.";
- "Review pending." for the submission stays in the reviewer's Tasks
  panel.

Accepting and declining a request work as usual on such a submission.
An author's "Submit" fails from the same cause
([→ Submission wizard A34](U21-submission-wizard.md#a34)).
Basis: probe, 2026-12-24. <sup>[f-a25](#fn-a25)</sup>

<a id="a26"></a>
**A26 — A reviewer who takes back the only tick in a checkbox question and saves finds it ticked again, and the editor reads it as ticked** · 🐞 · user-visible.
In an optional checkbox question of a review form the reviewer unticks
the only ticked box and presses "Save for Later": "Your changes have
been saved." shows and the box is empty. After a reload it is ticked
again. Unticked and then submitted, the review shows it ticked on step 3
and in the editor's window, so the editor reads an answer the reviewer
took back. The reviewer expects the question to stay without a tick, as
a text answer they empty stays empty.
Basis: probe, 2026-12-29. <sup>[f-a26](#fn-a26)</sup>

<a id="a27"></a>
**A27 — An accepted request the editor cancelled comes back on the reviewer's list, as "Incomplete", once the submission moves to Copyediting** · 🐞 · minor.
While the submission is in review, a request the reviewer accepted and
the editor then cancelled is in no view of "My Assignments as Reviewer".
Once the submission moves on to Copyediting, it is listed again, under
"Archived", reading "Incomplete" with no button. A cancelled assignment
should stay off the list; this one reads as a review the reviewer left
unfinished.
Basis: probe, 2026-12-29. <sup>[f-a27](#fn-a27)</sup>

<a id="a28"></a>
**A28 — A reviewer who answered on a review form finds none of their answers in the "Read Round {N} Review" window** · 🐞 · minor.
The window opens the review the reviewer gave on an earlier round. For a
review written in the two text boxes it shows the texts under "Reviewer
Comments"; for one written on a review form its left column shows {OJS}
"Recommendation" alone, {OMP} nothing. The answers are missing and
nothing says so. The review itself keeps them.
Basis: probe, 2026-12-29. <sup>[f-a28](#fn-a28)</sup>

<a id="a29"></a>
**A29 — A reviewer who declines two rounds of a submission on the same day reads the first round's reason in both windows** · 🐞 · minor.
Under "Decline reason sent by email" the "Read Round 2 Review" window
shows the reason the reviewer typed when declining round 1, not the one
they typed for round 2. Each window should show the message sent for its
own round.
Basis: probe, 2026-12-29. <sup>[f-a29](#fn-a29)</sup>

<a id="a30"></a>
**A30 — "Go Back" on step 3 drops a changed review-form answer or recommendation, and asks nothing** · 🐞 · minor.
A reviewer who has changed a review-form answer, or {OJS} the
"Recommendation", and presses "Go Back" on step 3 is on step 2 at once,
and back on step 3 the change is gone. The "2. Guidelines" tab, which
leads to the same step, asks "The data on this form has changed. Do you
wish to continue without saving?" first; "Go Back" should ask the same.
Basis: probe, 2026-12-29. <sup>[f-a30](#fn-a30)</sup>

<a id="a31"></a>
**A31 — A decline the editor records with "Log Response" is shown to the reviewer as an email they sent** · ❓ · minor.
A Journal Manager (Press Manager) records the reviewer's decline with
"Log Response", and the reviewer is later asked on another round. Their
"Read Round {N} Review" window then shows, under "Decline reason sent by
email", "Unable to Review" and the prefilled text signed with the
reviewer's name, though the reviewer wrote nothing.
Question: what should the window say of a decline the editor recorded?
Lean: that no reason was given, since the reviewer gave none.
Basis: probe, 2026-12-29. <sup>[f-a31](#fn-a31)</sup>

<a id="a32"></a>
**A32 — A review asked for again with "Resend Review Request" comes without a one-click link** · ❓ · minor.
With "One-click Reviewer Access" on, the first request's email opens the
review without a sign-in. When the reviewer declines and the editor asks
again with "Resend Review Request", the email "Requesting your review
again for {journal}" carries the plain wizard address, which asks for
sign-in; the first request's link stays "Invitation Unavailable", and
the row, now "Request Resent", offers no "Send Reminder" that would
bring a new link.
Question: should the email carry the link when the setting is on? Lean:
yes, as the first request's does.
Basis: probe, 2026-12-29. <sup>[f-a32](#fn-a32)</sup>

<a id="a33"></a>
**A33 — When the only assigned editor's account is disabled, a reviewer's acceptance or decline is emailed to nobody** · ❓ · user-visible.
With nobody assigned to the submission, the journal's principal contact
gets the reviewer's answer. With one editor assigned whose account has
been disabled, nobody gets it, the principal contact neither.
Question: should the principal contact get it, as when nobody is
assigned? Lean: yes, otherwise no one hears of the answer.
Basis: probe, 2026-12-29. <sup>[f-a33](#fn-a33)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — No recommendation on a press; guidelines per stage** · ✅ ·
intended divergence.
A press's step 3 has no "Recommendation" list, its "Previous Reviews"
window shows no "Recommendation" block, and nothing gates "Submit Review"
on a recommendation. The press's two review stages each show their own
guidelines text ("Internal Review Guidelines" on Internal Review,
"External Review Guidelines" on External Review) on step 2 and in step 3's
dialog. The editor-facing half of the same absence is recorded with
[→ reviewer assignment & management](U27-reviewer-assignment-and-management.md#read-review).
Basis: probe (2026-09-04, both press stages), and code for the design
intent (only a journal's step-3 template carries the list).
<sup>[f-omp1](#fn-omp1)</sup>

<a id="omp3"></a>
**OMP3 — On a press, a review form refused for an unanswered required question shows the reviewer a raw text code** · 🐞 · low.
On a press, a reviewer whose review uses a review form presses "Submit
Review" and "OK" with a required question unanswered. The review is
rightly refused, but the box under the buttons opens with
"##reviewer.submission.reviewFormResponse.form.responseRequired##"
where a journal reads "Please fill in required fields.".

The box's second sentence, "Some required fields are not filled in.
Please complete them before submitting your review.", is the same on a
press and a journal, and "This field is required." marks the unanswered
question, so the reviewer can still tell what to do.

It shows on every press review form with a required question, in every
interface language. The same box, with the code, also
appears at the first answer typed, before any button is pressed
(a fault of its own, reported separately: [A14](#a14)).
Basis: probe, 2026-10-02. <sup>[f-omp3](#fn-omp3)</sup>

<a id="omp6"></a>
**OMP6 — An Internal Reviewer's unfinished review leaves their list once the monograph is on External Review, though its wizard still takes it** · ❓ · minor.
Once the monograph is on External Review, an internal review the
reviewer accepted or never answered is in none of the six views of "My
Assignments as Reviewer". Its address still opens the wizard at the step
reached, with the saved draft. Once submitted, the assigned editor gets
"Review complete: …" and the row appears under "All assignments" and
"Completed".
Question: should the unfinished internal review stay on the list, or its
wizard close? Lean: list it under "Archived", as an unfinished review on
a submission moved to Copyediting is.
Basis: probe, 2026-12-29. <sup>[f-omp6](#fn-omp6)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — On a preprint server, a user given a "Reviewer"-level role and no editorial one lands, after signing in on the server's Login page, on a page headed "undefined (0)" under an "Error" window** · 🐞 · low.
On a preprint server, a manager can create a role at the "Reviewer"
permission level and invite a user to it. A user who holds this role
alone or beside Author, and signs in on the server's own Login page,
lands on a reviewer page headed "undefined (0)" with an empty table,
under an "Error" window that reads "The current role does not have
access to this operation.". One who is also an Author expected to land
on their own submissions, as before the invitation. One who is also a
Moderator lands on the Editor Dashboard and meets the page only at its
address. Signing in on the site's Login page ends on the site's list of
servers.

An Author still reaches their submissions through "My Submissions as
Author" in the side menu. The menu also shows a "My Assignments as
Reviewer" group, which is empty. A user who holds only the new role can
do nothing on that page until a manager gives them an editorial role:
"Remove Role" answers "You cannot remove the role. At least one role
must be assigned to the user.".

The install does not create such a role: a preprint server has no review
stage and no reviewer role, but "Create New Role" still offers the
level. The fix is three guards in pkp-lib.
Basis: probe, 2026-10-02. <sup>[f-ops1](#fn-ops1)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 corrects four things. Reach: a user who is also a Moderator lands on the Editor Dashboard, and signing in on the site's Login page ends on the site's list of servers, where the title and Summary say "after every sign-in". Way round: "Remove Role" refuses a user's only role, and Author as a second role leaves the landing as it is; an editorial role ends it. Crash: on 3.5 no script fails as the page loads; the TypeError the report traces to `dashboardPageStore.js` comes there only after "Filters" › "Apply Filters" with nothing changed (2026-12-29)

### Retired

<a id="a8"></a>
**A8 — "Save for Later" says nothing while a required question is open** · ✅ · retired. Not reproduced.

<a id="a16"></a>
**A16 — A refused review-form submit marks the unanswered questions on one form and none on another** · ✅ · retired. Not reproduced.

<a id="a19"></a>
**A19 — A recommendation value step 3's list never offers makes "Submit Review" or "Save for Later" fail with no message** · ✅ · retired. Not on this version.

<a id="a20"></a>
**A20 — A review sent with a recommendation the journal has switched off is submitted with it** · ✅ · retired. Not on this version.

<a id="omp4"></a>
**OMP4 — A press lists the reviewer's own review as a previous one** · ✅ · retired. Duplicate of A12.

<a id="omp2"></a>
**OMP2 — On a press, the email telling editors a review is in says the reviewer "recommends None"** · ✅ · retired. Fixed upstream (pkp/omp#2563, for pkp/pkp-lib#13646) for the English email; the French one is under "Submitting".

<a id="omp5"></a>
**OMP5 — A recommendation added to a press's step 3 makes "Submit Review" fail with no message and leaves the review half submitted** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` (3.5.0.7) on 2026-12-29: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS).
The older probes, walks and test runs were driven on the apps' development
line unless a note names `stable-3_5_0` or 3.5; they stay as the history of
a claim whose code reads the same here. "Live-probed 2026-12-29" is the
drive of this version (3.5.0.7, the commits above) on OJS and OMP, with OPS
as the control, on scratch contexts, each fact in at least two runs per app;
its kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K1/k1.js` to
`K6/k6.js`, one per group of rules. The issue reports cited name the commits
each was walked on.

<a id="fn-a"></a>
**a** — The list is the shared dashboard page in its reviewer flavour:
`PKPDashboardHandler` (lib/pkp `pages/dashboard/`) op `reviewAssignments`,
constructed with `DashboardPage::MyReviewAssignments`, role assignment
`ROLE_ID_REVIEWER` only; the app dispatchers (`ojs pages/dashboard/index.php`,
`omp …`, `ops …`) all route the op to the same base with no override
(ROUTE-008; the OPS dispatcher routes it too, but no installed OPS
role reaches it). The Vue page is `DashboardPage.vue` (VUE-003, owned by the
editorial dashboard); the reviewer view differs only in its columns, cells
and controls (`useDashboardConfig.js` `MY_REVIEW_ASSIGNMENTS` branch,
AFFW-029, AFFU-197..204). Sidebar group and its entries:
`PKPTemplateManager` builds `$menu['reviewAssignments']` (label key
`navigation.reviewAssignments` = "My Assignments as Reviewer", icon
`ReviewAssignments`) from `Repo::submission()->getDashboardViews(…,
[ROLE_ID_REVIEWER])` for any user holding the role; `newSubmission`
("Start A New Submission") is added beside the editorial and My
Submissions groups only, so an account with the reviewer role alone has no
such entry (note td1); page heading key
`navigation.submissions` = "Submissions". Bulk controls:
`useDashboardBulkDelete.js` `bulkDeleteIsAvailableForUser` returns true only
for the editorial dashboard and My Submissions (AFFU-204). The filters
window is `getSubmissionFiltersForm`, the app's `SubmissionFilters` form,
the same one the editorial dashboard uses. Live-probed 2026-09-04 on OJS
and OMP (Rules 1, 4, 5; Actors row 1 control): the page heading is the view
name with its count ("Action Required by me (13)"), the window title
"Submissions | {journal}"; the sidebar entries read "{count} {name}" in the
order of Rule 2; signing in on the journal's login page lands on the
"Action Required by me" view, signing in on the site's login page on the
journal's home page; the reader-side header's "Dashboard" item lands on
the same view; the filters window offers on OJS "Section" ("Articles",
"Reviews"), "Issues", "Categories" (with "Select Categories"), "Days since
last activity" (a slider, 0–180), "Clear Filters" / "Apply Filters", on
OMP the last two groups only; no pager under 30 rows; nothing about
filters above the table with none applied; an editor without a reviewer
role has no "My Assignments as Reviewer" group on either app. Live-probed
2026-12-29 (Rules 1, 4, 5): with one section, no issues and no categories
the window offered "Issues" and "Days since last activity" on OJS, "Days
since last activity" alone on OMP, with "Clear Filters" and "Apply Filters";
with eight categories, "Categories" as a box to type in ("Selected: None"),
the seeded seven as tick boxes.
`DashboardActiveFilters.vue` prints
the applied filters and "Clear Filters" and takes no search phrase, which
stays in the search box alone (note td2).

<a id="fn-b"></a>
**b** — Views: `Repo::submission()->getDashboardViews()` cases
`TYPE_REVIEWER_ASSIGNMENTS_ACTION_REQUIRED` ("Action Required by me"),
`_ALL` ("All assignments"), `_COMPLETED`, `_PUBLISHED`, `_ARCHIVED`,
`_DECLINED` (locale keys `submission.dashboard.view.reviewAssignments.*`),
each a `ReviewAssignment` collector filter: `filterByActionRequiredByReviewer`
(not declined, not cancelled, `submissions.stage_id = ra.stage_id`,
`date_completed` null); `filterByActive` (not declined/cancelled, and stage
matches OR (not published AND completed)); `filterByCompleted` (completed,
submission not published, `stage_id <> SUBMISSION`); `filterByPublished`
(completed, submission published); `filterByIsArchived` (not completed,
submission in EDITING or PRODUCTION); `filterByDeclined`. Cancelled rows
match no view (`Collector.php`). The landing view is the first entry.
Live-probed 2026-09-04 on OJS and OMP (Rule 2): unanswered and accepted →
"Action Required by me" + "All assignments"; submitted → "All assignments"
+ "Completed"; declined → "Declined" only; moved to Copyediting unsubmitted
→ "Archived" only; cancelled by the editor → none of the six.
Live-probed 2026-09-05 on OJS and OMP (Rule 2): every seed sat in exactly
the views above; an unanswered request the editor removed with "Unassign
Reviewer" sits in no view; "Completed" was verified for submitted,
unpublished reviews only, and the collector's further exclusion (a
submission back on the Submission stage, `stage_id <> SUBMISSION`) has no
editor screen that reaches it, so the body does not claim it; an accepted,
unsubmitted review on a submission published through the scenario tooling
appeared in no view. Live-probed 2026-12-29 (Rules 2, 17), submissions
scheduled or published on the editor's own screens: the unfinished review is
under "Archived"; a submitted one is under "Completed" and "All assignments"
while scheduled, under "Published" once published. The list asks for
`filterByReviewerIds([$user], true)`, the latest assignment per submission,
so a submitted round-1 review goes once round 2's request exists ({OMP} an
internal one once the external request does). A declined request then
cancelled is under "Declined"; a declined one on Copyediting under
"Declined" and "Archived". An accepted request cancelled: finding A27. {OMP}
an unfinished internal assignment: finding OMP6. A late review submitted on
a published submission moved the row from "Archived" to "Published".

<a id="fn-c"></a>
**c** — Columns: `useDashboardConfig.js::getColumns` for
`MY_REVIEW_ASSIGNMENTS`: `id` ("ID", `common.id`, sortable), `title`
("Submissions", `navigation.submissions`), `activity` ("Editorial Activity",
`stats.editorialActivity`), `actions` ("Actions", `admin.jobs.list.actions`)
(AFFU-201). Activity sentence:
`useDashboardConfigEditorialActivity.js::getEditorialActivityForMyReviewAssignments`
— `REVIEW_ASSIGNMENT_STATUS_DECLINED` → `dashboard.reviewAssignment.declined`
(date = `dateConfirmed`); submission stage EDITING/PRODUCTION and status not
in `CompletedReviewAssignmentStatuses` → `submissions.incomplete`;
`AWAITING_RESPONSE` / `REQUEST_RESEND` → `.acceptOrDeclineRequestDate`
(`dateResponseDue`); `RESPONSE_OVERDUE` →
`.deadlineForRespondingAcceptOrDecline`; `ACCEPTED` → `.completeReviewByDate`
(`dateDue`, passed unformatted — the probe records the date's shape);
`REVIEW_OVERDUE` → `.deadlineForCompletingReviewHasPassed`; completed
statuses (received, viewed, complete, thanked) → `.reviewSubmitted`
(`dateCompleted`) (AFFU-202). Action label:
`DashboardCellReviewAssignmentActions.vue` — EDITING/PRODUCTION and not
completed → none; `AWAITING_RESPONSE`/`RESPONSE_OVERDUE`/`REQUEST_RESEND` →
`dashboard.actions.respondToRequest`; `ACCEPTED`/`REVIEW_OVERDUE` →
`dashboard.actions.finishReview`; `DECLINED` → none; else `common.view`
(AFFU-203). Every label calls `dashboardPageStore.openReviewerForm`, a full
redirect to `reviewer/submission/{submissionId}` (AFFW-057). Live-probed
2026-09-04 on OJS and OMP (Rule 3): every row wording verbatim; the
"Actions" cell is a button and the title cell plain text; the accepted
sentence prints the raw `dateDue` as "2026-10-02 00:00:00." (finding A5),
the unanswered one "2026-10-02" with no period, the declined one
"2026-09-04"; the two overdue sentences carry no date; "View" opens the
wizard on "4. Completion". Live-probed 2026-10-05 on OJS and OMP, `main`
and `stable-3_5_0` (the table's date conditions): a response is in time
on its due date, a review is not; the reads are in footnote
[f-a18](#fn-a18).
Live-probed 2026-12-29 (Rule 3): with "Date (Short)" set to day.month.year
the unanswered row read "26.01.2027", the accepted one "2027-01-26
00:00:00"; the submitted and declined sentences were not read under another
format, the code formats them as the unanswered one. A re-sent request read
"Please accept or decline this request by {date}" with its response date a
day past and with both dates today:
`REVIEW_ASSIGNMENT_STATUS_REQUEST_RESEND` has no overdue form. With the
install's time zone set to Pacific/Honolulu, where it was still the day
before, a review due on the later day was not overdue; the other reads were
taken with server and browser in UTC.

<a id="fn-d"></a>
**d** — Wizard page: `PKPReviewerHandler::submission()` (lib/pkp
`pages/reviewer/`), reached only through the app subclasses
`APP\pages\reviewer\ReviewerHandler` of OJS (ROUTE-047; adds an override of
`getReviewForm()` for step 3) and OMP (ROUTE-066; no override beyond the
constructor and `authorize()`); both register ops `submission`, `step`,
`saveStep`, `showDeclineReview`, `saveDeclineReview`, `downloadFile` for
`ROLE_ID_REVIEWER` (the `downloadFile` op has no method anywhere in the
chain — inert). OPS has no `pages/reviewer/` directory (ROUTE-022 apps
column). Page title: `__('semicolon', ['label' => __('submission.review')])
. title` = "Review: {title}". Which assignment: `SubmissionAccessPolicy` →
`ReviewAssignmentAccessPolicy` fetches
`filterByReviewerIds([$user], true)` (`isLastReviewRoundByReviewer`)
`->first()`, i.e. the reviewer's assignment on their latest round (a press
reviewer asked on both stages got the External Review's form in the
Tasks & discussions build, 2026-12-23,
`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K6/check.js`,
`PART=press`; note td16). Step
gating: `$step = min(requested, max(assignment step, 1))`, then a `1..4`
range check that throws "Invalid step!"; because the clamp runs first, a
high number never reaches the check (live-probed 2026-09-04 on OJS and
OMP: `?step=3`, `?step=4` and `?step=9` on an unanswered assignment all
rendered step 1 with HTTP 200 and the address unchanged), while `?step=-1`
answered HTTP 500 with an empty body on both apps — an address no screen
offers, kept here and not in the body; `ReviewerTabHandler.js::getDisabledSteps` disables
tab indexes beyond the reached step; a `setStep` event after each successful
save enables the next. Tabs: `reviewStepHeader.tpl` (`#reviewTabs`,
AFFU-138..141), keys `reviewer.reviewSteps.*` = "1. Request",
"2. Guidelines", "3. Download & Review", "4. Completion". The
`<reviewer-submission-page>` mount above the tabs is footnote k.
Live-probed 2026-09-04 on OJS and OMP (Rule 6): heading, address, the four
tab labels, tabs beyond the reached step `aria-disabled`, the page opening
on the furthest step; an assignment seeded as accepted through the
scenario API opens on step 1 with "Save and continue" (the reached step
advances only on a screen acceptance or that press).

<a id="fn-e"></a>
**e** — Step 1: `PKPReviewerReviewStep1Form` + lib/pkp
`templates/reviewer/review/step1.tpl` (AFFU-143..154), included by
`ojs templates/reviewer/review/step1.tpl` with `descriptionFieldKey =
article.abstract` ("Abstract") and by OMP's with `submission.description`
("Description") (AFFU-155, 156); "Article Title"/"Book Title" are the apps'
`submission.title` strings. Request text key `reviewer.step1.requestBoilerplate`;
review type `__($reviewAssignment->getReviewMethodKey())` →
`editor.submissionReview.open` / `.anonymous` / `.doubleAnonymous`. Review
files grid: `ReviewerReviewFilesGridHandler` (GRID-028; title
`reviewer.submission.reviewFiles` = "Review Files"; rows filtered by
`ReviewFilesDAO::check` per assignment; the grid's own policy passes
`permitDeclined = !restrictReviewerFileAccess`), rendered only when
`!$restrictReviewerFileAccess` (AFFU-144); per-file download authorisation
is `SubmissionFileAssignedReviewerAccessPolicy` (skips unconfirmed
assignments when the setting is on). "View All Submission Details":
`ReviewerViewMetadataLinkAction` → `ViewSubmissionMetadataHandler::display()`
(GRID-063) and `viewSubmissionMetadata.tpl` (lib/pkp `8b5600c3fc`): the
title as a heading, `$authors` as a line under it, the abstract, then one
table row per non-empty vocabulary, keywords (`common.keywords`), subjects
(`common.subjects`), disciplines (`common.discipline`, "Discipline"), and,
unless the method is `SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS`, supporting
agencies (`submission.supportingAgencies`) and the data availability
statement (`submission.dataAvailability`); the authors' line has the same
condition (AFFU-145; note td3). Schedule fields
`dateNotified`/`responseDue`/`dateDue` read-only (AFFU-146; labels
`reviewer.submission.reviewRequestDate` "Editor's Request",
`.responseDueDate`, `.reviewDueDate`); "About Due Dates" = `ConfirmationModal`
with `reviewer.aboutDueDates.text` (AFFU-147). Competing interests: link
action only when `$context->getLocalizedData('competingInterests') != ''`
(AFFU-148), radios/textarea only when `$currentContext->getData('competingInterests')`
(AFFU-149..151), `disabled=$reviewIsClosed`. Privacy consent: rendered when
`!getDateConfirmed() && privacyStatement` (AFFU-152), validated by
`FormValidator … 'privacyConsent' 'required'
'user.profile.form.privacyConsentRequired'` ("You must agree to the terms of
the privacy statement."); the label is `user.register.form.privacyConsent`
with the journal's privacy page as the link. Buttons: `getDateConfirmed()`
→ "Save and continue" (`common.saveAndContinue`), else
`reviewer.submission.acceptReview` + `reviewer.submission.declineReview`
(AFFU-153, 154). Live-probed 2026-09-04 on OJS and OMP (Rules 7, 8; Fields
step 1; scenarios 4, 13): the sections in Rule 7's order with the per-app
labels; the request text and the "About Due Dates" text verbatim; the file
row is name (a download link; the file arrives as
`jpk-review-assignment-{id}-…` on OJS, `pkp-review-assignment-{id}-…` on
OMP), date, component; "View All Submission Details" is note td3's;
dates `YYYY-MM-DD`; the
consent box is `required` and the unticked press is stopped by the
browser-side validator with a `label.error` "This field is required."
under the box (the server's "You must agree to the terms of the privacy
statement." is the fallback behind it); "Decline Review Request" is an
`<a>` and "Accept Review, Continue to Step #2" a `<button>`, in that
order; on a scratch journal with a policy, the "Competing Interests"
section, its dialog, the radio pair with the first preselected, and the
typed statement kept across toggles and shown to the editor; whether the
statement box hides again when "I do not have any competing interests" is
chosen back was not captured, so the body does not say. On the seeded
journal the privacy statement is present and the policy and guidelines
are empty. Live-probed 2026-09-28 on OJS and OMP, two runs (Rule 7,
scenario 4): on step 1 of an unanswered request the file's name link
carries no `target`, `rel` or `download` attribute; pressing it sent
`record-download` and then `download-file` (`Content-Disposition:
attachment`), the browser downloaded the file, and the address, the tab
and step 1 with "Accept Review, Continue to Step #2" stayed as they were;
step 3's link on an accepted request carries the same attributes.
Live-probed 2026-12-29 (Rule 7): "Search" on step 1's "Review Files" opens a
box with the choice "Name"; a phrase in one file's name and one in none both
left both files. Not tried on step 3.

<a id="fn-f"></a>
**f** — Accept: `PKPReviewerReviewStep1Form::execute()` records the CI
declaration, bumps the
step, and, when `getDateConfirmed()` is null, calls
`ReviewerAction::confirmReview($request, $ra, $submission, false)`. Decline:
`PKPReviewerHandler::showDeclineReview()` renders
`reviewer/review/modal/regretMessage.tpl` (AFFU-176..178; prompt key
`reviewer.submission.declineReviewMessage`; body prefilled from the
`REVIEW_DECLINE` template compiled via `ReviewerAction::getResponseEmail()`);
`saveDeclineReview()` refuses a completed review ("Review already
completed!" exception), reads no CI field, calls `confirmReview(…, true,
$declineReviewMessage)` and answers `redirectUrlJson(url(ROUTE_PAGE, null,
'index'))` — the journal's index page (finding A3). The modal
carries no CI input, so nothing of the declaration is kept (lib/pkp
`8b5600c3fc`, `regretMessage.tpl`; note td4). `confirmReview()` is idempotent: it acts only
while `dateConfirmed` is null, then sets `declined`, `dateConfirmed`, clears
`dateReminded`/`reminderWasAutomatic`, marks the access invitation DECLINED
on decline, and logs `SUBMISSION_LOG_REVIEW_ACCEPT`/`_DECLINE`. The API's
`PUT reviews/{submissionId}/{reviewAssignmentId}/confirmReview` (API-032,
owned by *Author response to reviews*) drives the same method for the
editor's Log Response; a rider, not a screen of this spec.
Live-probed 2026-09-04 on OJS and OMP (Rules 9, 10; scenarios 2, 3):
acceptance moves to step 2 in-page, a reload opens step 2, step 1 then
offers "Save and continue" alone; the decline window's prefilled text opens
"Editors:" (OJS) / "Editor(s):" (OMP) and an added line arrived in the
"Unable to Review" body; after the decline the browser was on the
journal's home page with nothing about the decline (finding A3), the
"Declined" view held the row with an empty "Actions" cell, and "All
assignments" did not; the editor's row read "Request Declined" with
"Resend Review Request" added to its menu; the accepted row's History
gained "Confirm": `reviewHistory.tpl` prints the date, then
`common.confirm` (note td11). Live-probed 2026-09-05 on OJS and OMP (Rules 2, 10):
after the editor's "Resend Review Request" the row left "Declined" ("0
Declined") and read "Please accept or decline this request by {date}"
under "Action Required by me" with "Respond to request", and step 1
offered "Decline Review Request" and "Accept Review, Continue to Step #2"
again.
Live-probed 2026-12-29 (Fields, the decline window; Rule 10): the box
emptied before sending, the email still carried the prefilled text
(`getResponseEmail()` falls back to the template on an empty text); a
replaced text went out as typed. "Close" dropped the typed words with no
question, the request unanswered, and the window opened again without them;
Escape closed it the same way with the cursor outside the box and did
nothing with the cursor in it.

<a id="fn-g"></a>
**g** — Step 2: `PKPReviewerReviewStep2Form::fetch()` picks
`internalReviewGuidelines` for `WORKFLOW_STAGE_ID_INTERNAL_REVIEW`, else
`reviewGuidelines`; empty → `reviewer.submission.noGuidelines`.
`step2.tpl` (AFFU-157, 158): label `reviewer.submission.reviewerGuidelines`
("Reviewer Guidelines"), buttons `reviewer.submission.continueToStepThree`
and `navigation.goBack` (a link to `submission?step=1`). Live-probed
2026-09-04 on OJS and OMP (Rule 11): heading "Reviewer Guidelines", the
seeded journal's "This publisher has not set any reviewer guidelines."
(OJS says "publisher" too), the link "Go Back" back to step 1 and the
button "Continue to Step #3" switching to step 3 in-page; a scratch
journal's configured text shown in its place, and on the press each
stage's own text (the internal reviewer's step 2 "Internal Review
Guidelines", the external reviewer's "External Review Guidelines").

<a id="fn-h"></a>
**h** — Step 3: `PKPReviewerReviewStep3Form` + `step3.tpl` (AFFU-159..168);
OJS wraps it in `ojs templates/reviewer/review/step3.tpl`, which captures
`reviewerRecommendations.tpl` into `$additionalFormFields` (AFFU-166, 169:
select `#recommendation`, options from the fixed
`ReviewAssignment::getReviewerRecommendationOptions()`, lib/pkp
`8b5600c3fc`, note td8; label
`reviewer.article.recommendation`, description
`reviewer.article.selectRecommendation`, default `common.chooseOne`); OMP
has no step-3 override, so the slot renders empty. Files grid as step 1
without the restrict guard (AFFU-160). Guidelines link:
`ViewReviewGuidelinesLinkAction` (label and dialog title
`reviewer.submission.guidelines` = "Review Guidelines") assigned only when
`getGuidelines()` is non-empty (AFFU-161); the surrounding section title is
`reviewer.submission.reviewerGuidelines`. Free-form boxes `#comments` /
`#commentsPrivate` (labels `submission.comments.canShareWithAuthor` /
`.cannotShareWithAuthor`, no description passed, note td7) under
`submission.review` + `reviewer.submission.reviewDescription`, only in the
`{else}` of `{if $reviewForm}` (AFFU-162, 163); review form:
`reviewFormResponse.tpl` iterates `reviewFormElements`, element types
SMALL_TEXT_FIELD / TEXT_FIELD / TEXTAREA / CHECKBOXES / RADIO_BUTTONS /
DROP_DOWN_BOX (AFFU-170..175), `readonly`/`disabled=$disabled` where
`disabled = dateCompleted != null`. Attachments:
`ReviewerReviewAttachmentsGridHandler` (GRID-013; title
`reviewer.submission.reviewerFiles` = "Reviewer Files"; capabilities ADD |
DELETE | EDIT, add and delete dropped when the template passes
`reviewIsClosed`) under `common.upload` + `reviewer.submission.uploadDescription`
(AFFU-164). Discussions:
`queriesGrid`, `QueriesGridHandler::fetchGrid` (heading
`submission.queries.review` = "Review Discussions", "Add discussion";
AFFU-165), asked for with `stageId` fixed to
`WORKFLOW_STAGE_ID_EXTERNAL_REVIEW`, so a press's Internal Reviewer gets
the External Review's list here (notes td5, td6; mechanics owned by *Tasks
& discussions*). Buttons:
`fbvFormButtons submitText=reviewer.submission.submitReview confirmSubmit=reviewer.confirmSubmit saveText=reviewer.submission.saveReviewForLater cancelText=navigation.goBack`
(AFFU-167); message box `#reviewStep3MessageBox` with
`…form.responseRequired` ("Please fill in required fields.") and
`…form.notFilledIn` (AFFU-168). Live-probed 2026-09-04 on OJS and OMP
(Rule 12, Fields step 3, Actors rows 6–7): the sections in the rule's
order; the private box is labelled "For editor" on OJS and "For editor
only" on OMP (`submission.comments.cannotShareWithAuthor` differs per app;
the editor's "Review Details" window uses the same label); "Reviewer
Guidelines" is a form-section label, not a heading element, followed by
the link "Review Guidelines" whose dialog is headed "Review Guidelines";
"Upload File" opens the "Upload File" dialog with tabs "1. Upload File",
"2. Review Details", "3. Confirm" and no genre select, and the new row's
expander offers "Edit" and "Delete"; the footer is the link "Go Back",
then "Save for Later", then "Submit Review". The editor's "Review Details"
window listed the uploaded file on some openings and "No Items" on others
while its data request answered the same each time; that window belongs to
*Reviewer assignment & management*. Live-probed 2026-11-23 on OJS and OMP,
two runs each on scratch journals (Fields step 3 "Reviewer Files", Actors
row 6, Side effects "Uploading a reviewer file"): with one file listed,
step 1 of "Upload File" showed no revision select
(`select[id^="revisedFileId"]`) and no genre select; the second upload
answered 200 `status:true` and listed as a second row, both files stored.
A row's "Edit" opened "Edit a file" with the name box alone (`name-en`),
"Cancel" and "Save", no file box; the saved name showed at once and after
a reload. "Change File" in step 1: the wizard's removal of the first file
(`POST api/file/manage-file-api/delete-file`) answered 200 with
`status:false` and "The current user is not authorized to access the
specified submission file.", nothing shown, and the server log gained
`PHP Warning: Undefined array key "submissionFileId"` in
`PKPManageFileApiHandler.php`; after "Complete" and after a reload both
files were listed and stored (the shared wizard's fault,
[→ Submission files A14](U36-submission-files.md#a14)). After submission
the section editor's "Review Details: {title}" window listed every file
still on the reviewer's list, by its current name, on its first opening in
all four runs. No response of 500 in any run. Live-probed 2026-12-14 on
OJS and OMP `main` (OJS a3434179fb, OMP a97675df4, pkp-lib 8b5643375d),
two runs each on scratch journals and presses (Fields step 3 "Reviewer
Files", Side effects "Uploading a reviewer file"): the steps, the second
upload, "Change File" (the same refused removal and log warning) and
"Edit" on a PDF as above; "Delete" asked "Are you sure you wish to delete
this item? This action cannot be undone.", and "OK" showed "Removed file."
with the row gone on the page and after a reload. Before the review was
submitted, with four files listed, the section editor's row of the
reviewer read "Request Accepted" with no "Read Review"; its menu offered
"Review Details", "Edit", "Cancel Reviewer", "Email Reviewer", "History"
and "Editorial Notes", and "Review Details: {title}" listed all four files
under "Reviewer Files" ("Any supporting files the reviewer chose to
upload."). After the submit, "Read Review" listed them for the section
editor and the Journal Manager; step 3 offered no "Upload File" and each
row's actions only "Edit". An HTML file's alerts: footnote f-a22. No
response of 500 in any run.
Live-probed 2026-12-29 (Fields step 3 "Reviewer Files"; Rule 12): the list
newest first, whoever uploaded; a file attached and the window closed with
"Close" on step 1 kept, listed for the editor at once and for the reviewer
after a reload, "Cancel" removing it; the page left on step 2 brought the
browser's own leave question and kept the file. "Edit a file" with a changed
name: "Close" asked, "Cancel" did not, Escape asked with the cursor outside
the name box and otherwise closed the window with the name dropped.

<a id="fn-i"></a>
**i** — Save vs submit: `ReviewerReviewStep3FormHandler.js` sets the hidden
`isSave` from the button pressed, and before validation makes `#comments`
required only when `#reviewAttachmentsGridContainer tbody.empty` is visible
(`updateCommentsRequired_`), and `#recommendation` required only
for the submit button (`updateRecommendationRequired_`). Those `required`
flags sit on textareas the rich-text editors hide, so the browser never
shows a required-field message and the "Confirm" dialog opens first
(finding A7).
`reviewStep3Required.js` (loaded only when the assignment has a review form)
adds one `required` rule per `fieldset[aria-required=true]`, shows
`#reviewStep3MessageBox` on `invalid-form.validate`, hides it once valid,
and sets `validator.cancelSubmit` for "Save for Later". Server:
`PKPReviewerHandler::saveStep()` — `isSave` → `saveForLater()` (saves form
responses or comments, stores the recommendation cast to a number) +
trivial notification
`common.changesSaved` ("Your changes have been saved."); else
`validate()` (required review-form elements via
`getRequiredReviewFormElementIds`, `…form.responseRequired`; OJS's
`ReviewerReviewStep3Form` adds a `FormValidatorCustom` that only asks
whether `recommendation` was sent, OJS `1838d13871`, so "This field is
required." is the browser-side check, note td8) then
`execute()`. `saveReviewForm()` writes a comment only
when `strlen(...) > 0` (finding A4), through
`SubmissionCommentDAO`, which updates the existing
viewable / non-viewable comment row in place (no duplicates). Submitting a
completed review is refused server-side ("Review already completed!").
Live-probed 2026-09-04 on OJS and OMP (Rule 13, Fields step 3, scenarios
7 and 8): "Submit Review" opened "Confirm" ("Are you sure you want to
submit this review?", "OK" / "Cancel") at once with every field empty;
"Cancel" left the step unchanged; after "OK" OMP submitted the empty
review, OJS kept the step with "This field is required." under
"Recommendation" and submitted once one was chosen; a text-only and a
file-only review submitted on both. With a one-question form: after "OK"
the step stayed with the message box under the buttons and no field
marked in view (OMP's first line the raw key, finding OMP3; the radio
group's mark, out of view, is the 2026-12-20 drive below). "Save for Later" with
the question open showed nothing once per app on 2026-09-04 (the retired
A8); live-probed 2026-09-05 on OJS and OMP, four saves on two assignments
per app (a fresh `?step=3` load and the landing after "Continue to Step
#3"): `POST reviewer/saveStep/{id}?step=3` answered 200 and "Your changes
have been saved." showed each time, the question still unanswered after a
reload (what else such a save shows, finding A14). Not driven, so the
body does not claim it: a "Save for Later" with "Choose One" selected
after an earlier choice (only a chosen value was seen restored).
Live-probed 2026-09-28 on OJS, two runs (Fields step 3 "Recommendation",
Rule 13, scenario 7): a free-form review with "For author and editor"
typed and "Choose One" left, "Submit Review" and "OK": the step stayed,
"This field is required." under the list, in view in a 1280×900 window,
no save request sent, the mark still there 3 s and 6 s later, the box
under the buttons hidden; on that page, with no reload, a second "Submit
Review" asked "Are you sure you want to submit this review?" again and
was refused the same way; once a recommendation was chosen, "Submit
Review" and "OK" opened step 4 on the same page. OMP, the same drive: no
list, and step 4 opened. Live-probed 2026-09-28 on OJS and OMP, four
runs (Rule 18): the leave question and the lost free-form text, footnote
f-a15. Live-probed 2026-12-20 on OJS and OMP `main`, three runs each (Rule 13):
after "Cancel", a second "Submit Review" on the same page asked again
and "OK" submitted; the second press doing nothing until a reload,
seen once per app on 2026-09-28, did not recur (a press that misses
the button is finding A23). What the editor's window shows before the
submit: `readReview.tpl` (lib/pkp `8b5600c3fc`) prints the competing
interests, the comments and the form's answers only with a
`dateCompleted`, else one dated line; the attachments list, OJS's
"Recommendation" select and the rating always (note td9). Live-probed 2026-12-20 on
OJS and OMP `main`, four runs each (Fields step 3), with scenario 8's
form and with a form of one required radio group and one optional
single line: after "Submit Review" and "OK", "This field is required."
inside the radio group on every form, and {OJS} with "Choose One" left
under "Recommendation" too, in view; the radio group's mark was outside
the 1280×900 window on OJS (both forms) and on OMP (scenario 8's form),
inside it on OMP's shorter form. Earlier runs the same day marked a
required single line and a required extended text box the same way.
The radio-only form refused with no mark (both apps on 2026-09-04,
and in a press test run of 2026-09-26) did not recur. In two of the
four runs "Save for Later" followed the refusal with the question
still open: "Your changes have been saved." beside the box and the
marks, which were gone after a reload. The code: each
`fieldset[aria-required="true"]` gets its message inside the fieldset.

<a id="fn-j"></a>
**j** — After submission: `ReviewerReviewForm::fetch()` sets `reviewIsClosed
= dateCompleted || cancelled`, which disables the step-1 and step-2 submit
buttons and CI controls, makes the step-3 textareas `readonly`, disables
"Submit Review"/"Save for Later" (`submitDisabled`), and strips add/delete
from the attachments grid; review-form elements get `disabled` from
`dateCompleted`. Step 4: `reviewCompleted.tpl` (AFFU-179, 180; keys
`reviewer.complete` = "Review Submitted", `reviewer.complete.whatNext`) with
a second discussions list, `queriesGridComplete`, asked for with the
assignment's own stage (notes td5, td6). `submission()` opens on
`max(step, 1)` = 4 for a submitted review, which is what "View" shows.
Live-probed 2026-09-04 on OJS and OMP (Rule 13, Actors rows 2 and 6,
scenario 12): typed `?step=3` and the tabs then showed both boxes still
editable (toolbar shown) with the submitted text, OJS's "Recommendation"
enabled at its value, "Save for Later" and "Submit Review" disabled,
"Upload File" gone, the file row's expander offering "Edit" only, step 1's
"Save and continue" and step 2's "Continue to Step #3" disabled.
Live-probed 2026-11-23 on OJS and OMP, two runs each (Rule 13, Actors row
6): on a typed `?step=3` and after a reload, no "Upload File" and each
row's expander "Edit" only; "Edit" opened "Edit a file" (name box,
"Cancel", "Save"; no file box), "Save" closed it, and the new name showed
in the list, after a reload, in the stored file and in the section
editor's "Review Details: {title}" window.
Live-probed 2026-12-29 (Rule 13): the same on a free-form review, the
changed text gone after a reload; on a review form the questions are
readonly or disabled, note td21.

<a id="fn-k"></a>
**k** — Previous rounds: `PKPReviewerHandler::submission()` collects the
reviewer's assignments on the submission and stage, and for every round
other than the last round of the submission
(`getLastReviewRoundBySubmissionId`) pushes `{reviewRoundNumber,
submittedOn = declined ? dateConfirmed : dateCompleted}` into
`pageInitConfig.reviewRoundHistories`; `ReviewerSubmissionPage.vue`
(VUE-009, AFFU-142, 192, 193) renders the box only when the array is
non-empty, with `reviewer.submission.reviewRound.info` ("Previous Reviews"),
`.info.submittedOn` ("Round {round} Review Submitted on {submittedOn}",
`formatShortDate(null)` → empty, finding A2) and `.info.read` ("Read Round
{round} Review"). `RoundHistoryModal.vue` (VUE-076, AFFU-194..196) via
`roundHistoryModalStore.js` fetches `GET reviews/history/{submissionId}/{reviewRoundId}`
(`PKPReviewController::getHistory()`, part of API-032): declined →
`reviewRound.reviewDeclineDate` ("Declined Date") + `.emailLog` ("Decline
reason sent by email") with the `REVIEW_DECLINE` log entry whose sent date
equals the confirm date, else `.emailLog.defaultMessage` ("No reason given
to the decline of the review invitation.", a fallback an on-screen
decline never produces: an emptied window still sends the template's
default body, see below); `dateCompleted`
null → `.reviewNotCompleted`; else recommendation
(`getLocalizedRecommendation()`, empty on a press), comments split by
`viewable` under `.comments.authorAndEditor` ("For editors and authors") /
`.comments.editorOnly` ("For editors only") prefixed `.comments.prefix`
("Comment {index}: "), and `.attachments` (reviewer's REVIEW_ATTACHMENT files
of the round). Right column:
`articleMetadata` (Type = section title, Abstract, Keywords) and
`generalInformation` (Editor's Request, Response Due Date; non-declined
only: Review Accepted On, Review Due Date, Review Submitted On). Window
title `.info.modal.title` ("Round {round} Review submitted by you for"),
pre-title the submission id, description the localized title. Live-probed
2026-09-04 on OJS and OMP (Rule 14, scenario 11; a reviewer re-added on
round 2 after a submitted, a declined and an unfinished round 1): the box
sits above the tabs with a heading "Previous Reviews" and one line per
round made of the text and a button (no link in the box); the submitted
round read "Round 1 Review Submitted on 2026-09-04", the unfinished one
"Round 1 Review Submitted on " (finding A2); the window's title,
pre-title and description as above with "Close" its only control; the
submitted review showed {OJS} "Recommendation" / "Revisions Required",
then "Reviewer Comments" with "For editors and authors" and "For editors
only", each "Comment 1:" plus the text (no "Attachments" block: the
round carried no files); the declined round showed
"Declined Date", then "Decline reason sent by email" with the subject
"Unable to Review" as its own paragraph above the message (the typed
reason for a screen decline; for an API-seeded decline the raw template
with its `{$submissionTitle}`-style placeholders, a seed artefact); the
unfinished round "The review was not completed." alone; the right column
"Article Metadata" on both apps ({OJS} "Type:" "Articles" and "Abstract:";
{OMP} "Abstract:" only, the monograph having no series) and "General
Information" with the rows per state as written. Live-probed 2026-09-05 on
OJS and OMP (Rule 14, Actors row 8): a reviewer accepted on round 1 whose
round 2 opened with another reviewer only saw "Previous Reviews" / "Round
1 Review Submitted on " / "Read Round 1 Review" on her own round-1 wizard
(finding A12; the window "The review was not completed."); a decline sent
from the window with its message emptied showed "Unable to Review" and
then the template's default body with the placeholders resolved
("Editors:" / "Editor(s):", the sentence, the reviewer's name), never the
fallback sentence; with a file sent for round 1 (listed on the reviewer's
step 3) and another for round 2, the round-1 window showed "Attachments"
with the reviewer's own upload and not the file sent to her on either app
(finding A13).
On a press the window
"Round 1 Review submitted by you for {title}" headed the book's details
"Article Metadata" on `stable-3_5_0` in the Review stage & rounds build,
2026-11-12
(`lines/stable-3_5_0/shared/playwright/checks/U26-stable-3_5_0/K3/k3.js`).
Live-probed 2026-12-29 (Rule 14; Actors row 8): the declined line's date is
the decline's (the request backdated to an earlier day); two submitted
rounds listed in either order over five runs, `submission()` sets none; a
round accepted and then cancelled listed without a date, its window "The
review was not completed."; one removed with "Unassign Reviewer" not listed.
With one text typed, only its own heading showed; "Keywords:" with "alpha,
beta" after the abstract. "Type" is the series on a press. After a declined
or cancelled round-2 request the wizard was refused and round 1's submitted
review could not be opened. The fallback sentence did not show for a decline
recorded with "Log Response" either (finding A31). A "Comment 2:" line was
never seen.

<a id="fn-l"></a>
**l** — Access: the app `ReviewerHandler::authorize()` adds
`SubmissionAccessPolicy` with `permitDeclined = false`; for the reviewer role
that is `RoleBasedHandlerOperationPolicy` + `ReviewAssignmentAccessPolicy`,
which denies when no assignment exists for the user on the submission, when
`getCancelled()`, or when `getDeclined()` (message key
`user.authorization.submissionReviewer`, "The current user is not assigned
as a reviewer for the requested document."). Only `ROLE_ID_REVIEWER` is in
the handler's role assignments, so a manager, editor, assistant or author
hits the role check first. The dashboard op `reviewAssignments` is
assigned to `ROLE_ID_REVIEWER` alone (`PKPDashboardHandler` constructor) under
`PKPSiteAccessPolicy`. Site Administrator: no admin branch on the reviewer
handler — same as any other non-reviewer. Live-probed 2026-09-04 on OJS
and OMP (Rule 15; Actors rows 1, 2, 4): the role refusal lands on
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
(the assigned Section Editor and the Author at the wizard address; the
Author at the list address too), the assignment refusal on
`…?message=user.authorization.submissionReviewer` (a reviewer with no
assignment, and the declined and the cancelled reviewer), both HTTP 200 in
the reader-side layout; signed out → `login?source=…`, and signing in
there continued to the wizard. The file link
(`$$$call$$$/api/file/file-api/download-file?submissionFileId=…`) opened
by a reviewer without an assignment answered HTTP 200 with
`Content-Type: application/json` and the body
`{"status":false,"content":"The current role does not have access to this
operation.","elementId":"0","events":[]}` (finding A6): the JSON handler
answers in place and never redirects to the denied page. Live-probed
2026-09-05 on OJS and OMP (Rule 15, Actors row 4): the same file link
opened by the Section Editor assigned to the submission and by the Journal
Manager downloaded the file (`article.pdf`, 243 bytes); a reviewer with no
assignment on the submission got the JSON refusal above. A file address
before acceptance with "Restrict File Access" on was not driven (step 1
offers no link to copy); `SubmissionFileAssignedReviewerAccessPolicy`
skips unconfirmed assignments when the setting is on.
Live-probed 2026-12-14 on OJS and OMP `main` (OJS a3434179fb, OMP
a97675df4, pkp-lib 8b5643375d), two runs each on scratch journals and
presses (Rule 15; Actors rows 1, 2, 4): the wizard address typed by the
Site Administrator, a Journal Manager, the assigned Section Editor, a
Funding coordinator assigned to the submission, the author and a Reader
landed on the `roleBasedAccessDenied` page (HTTP 200, the reader-side
header, heading "Error"), and the list address the same for each; a
reviewer with no assignment, a declined one and one cancelled with
"Cancel Reviewer" on screen landed on the `submissionReviewer` page;
signed out → `login?source=…`, and signing in there as the assigned
reviewer opened "Review: {title}"; that reviewer's submitted review
still opened. The step-1 file link
(`$$$call$$$/api/file/file-api/download-file?submissionFileId=…&submissionId=…&stageId=3`)
downloaded `article.pdf` (`Content-Disposition: attachment`) for the
Section Editor, the Journal Manager, the Site Administrator and the
Funding coordinator; a reviewer with no assignment, the author, a Reader
and a signed-out browser got the JSON refusal above (HTTP 200,
`application/json`, no page title, no layout). With "Restrict File
Access" on, step 1 still offered no link to copy, and step 3 listed the
file with its link after accepting. The OPS control: as `admin` the
wizard address answered a bare "404 Not Found" and the list address the
access-denied page.
Live-probed 2026-12-29 (Rule 15; Actors row 4), the same accounts and a
Copyeditor, an Editor not assigned, {OJS} a Subscription Manager: the pages
as written; the unassigned Editor (Press Editor) downloaded the file; a
Section Editor (Series Editor) not assigned got the JSON line with "You
don't currently have access to that stage of the workflow.", every other
refused account and a signed-out browser with the first sentence.

<a id="fn-m"></a>
**m** — One-click: `EditorAction::createMail()` (OJS/OMP
`lib/pkp/classes/submission/action/EditorAction.php`) creates a
`ReviewerAccessInvite` (payload `reviewAssignmentId`, expiry
`(numWeeksPerReview + 4) * 7` days from `getExpiryDays()`) and replaces the
`{$reviewAssignmentUrl}` variable with the invitation's accept URL when
`reviewerAccessKeysEnabled`; the `OneClickReviewerAccess` trait does the
same for `ReviewRemind`, `ReviewRemindAuto`, `ReviewResponseRemindAuto`
(AFFU-205; each send mints a new invitation). The link is the invitation
page (`InvitationHandler::accept`, AFFU-206, owned by *User invitations*),
which calls `ReviewerAccessInviteRedirectController::acceptHandle()`
(AFFU-207): 404 unless the invitation is PENDING, then `handleAccess()`
(refuses when the setting is off; throws
`"You are logged in as a different user. Please log out and try the
invitation link again."` for a browser signed in as a different user,
`ReviewerAccessInvite.php`; otherwise
`Validation::registerUserSession($reviewer)`) and redirects to
`reviewer/submission?submissionId=…&reviewId=…`. The invitation is marked
ACCEPTED by `finalize()` on review submission and DECLINED by
`confirmReview(decline)`; a non-pending link that still exists falls into
the invitation feature's "Invitation Unavailable" handling. The app
`ReviewerHandler::authorize()` also honours a `key` query parameter
directly (a legacy link shape) by running the same accept path.
`confirmDecline()` (AFFU-208) redirects to the login page after a decline
through the invitation page; no reviewer email carries a decline link
today, so nothing in this feature reaches that path. Without the setting
`ReviewAssignmentEmailVariable::getReviewUrl()` is the plain
`reviewer/submission?submissionId=` address.
Live-probed 2026-09-04 on OJS and OMP (Rule 16, Actors row 9, scenario
10; a scratch context with the setting on, the reviewer added through the
editor's "Add Reviewer" window because an API-seeded assignment sends no
request email): the request email is "Invitation to review" (OJS) /
"Manuscript Review Request" (OMP), from the editor's own address, its two
links the same `{context path}/invitation/accept?id=N&key=…` (the body
says "logging into the journal site" / "logging into the press"); a fresh
signed-out browser was redirected once to
`reviewer/submission?submissionId=…&reviewId=…` and showed the wizard on
"1. Request" with the reviewer's name in the header; the same link in a
second signed-out browser landed there again; after accepting and
submitting through the link, it answered HTTP 200 with the reader-side
page "Invitation Unavailable" / "This invitation is no longer available.
It may have already been accepted, declined, or expired. Please contact
the journal manager for further assistance." (the words "journal manager"
on the press too), "Login" / "Register" — whether accepting alone already
spends the link was not separated; after a decline through the wizard's
window the same link rendered "Invitation Unavailable" too (live-probed
2026-09-05, both apps). The expiry end (`getExpiryDays()`, the review
period plus four weeks) cannot be driven on the test installs, whose
clock nothing advances, so the body does not claim it; automatic reminders (`ReviewRemindAuto`,
`ReviewResponseRemindAuto`) carry the link by the same trait but were not
driven either. The
row's "Send Reminder" (an overdue row's control; dialog "Review Reminder",
email "A reminder to please complete your review", body "login to the
journal" / "login to the press") minted a new invitation (new `id` and
`key`) that landed on the wizard the same way. The older link answered a
bare HTTP 404 "404 Not Found" (no app page) on every open after a later
one-click email to the same reviewer on the same context, whether that
was a reminder or a request on another submission; a request link opened
with no later email in between worked (finding A9). Opened while signed
in as the scratch author, both a request and a reminder link answered
HTTP 500 with an empty body; the server log holds the exception above
(finding A10). With the setting off (the seeded journal), the request
email's links were `reviewer/submission?submissionId=N` with no key, a
signed-out open was redirected to `login?source=…`, and signing in there
as the reviewer continued to the wizard on "1. Request" (scenario 10's
control). Incidental, another feature's: the "Edit" window's date-change
email carries keyless wizard links even with the setting on (*Reviewer
assignment & management*).
Walked again 2026-12-02 on OJS `stable-3_5_0` (3.5.0.6), on a journal
upgraded from PKP's 3.4 dataset, two runs (Rule 16): links made after
the upgrade landed on the wizard, twice; the decline and submit ends
showed "Invitation Unavailable"; the reminder's and the second
request's 404, the 500 for a browser signed in as `dbarnes`, and the
setting's off end held as above. A link made by 3.4 before the upgrade
is finding A21 (footnote f-a21). Seen again on `stable-3_5_0` in the User
invitations build, 2026-12-25: the link's first use does not use it up
(`lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/K4/k4.js`,
part `others`).
Live-probed 2026-12-29 (Rule 16; Settings): the links, their second open,
the two ends and the setting's off end as above. Switched off after the
mail, the link of an unanswered request answered a bare "404 Not Found"
(`ReviewerAccessInvite::handleAccess()`), signed out and as the reviewer;
switched on again it opened the wizard; a declined request's link read
"Invitation Unavailable" throughout. The reminder's window: footnote f-a9.
The resend's email: footnote f-a32. Another user's browser: footnote f-a10.

<a id="fn-n"></a>
**n** — Emails and bookkeeping. Accept/decline:
`ReviewerAction::getResponseEmail()` builds `ReviewConfirm` (MAIL-036, key
`REVIEW_CONFIRM`, subject `emails.reviewConfirm.subject`) or `ReviewDecline`
(MAIL-037, `REVIEW_DECLINE`, subject "Unable to Review", body the window's
text or the template), sender and reply-to the reviewer, recipients the
stage assignments whose group is MANAGER or SUB_EDITOR, falling back to the
context contact; logged as `SubmissionEmailLogEventType::REVIEW_CONFIRM`/`_DECLINE`.
Both mailables are `canDisable` (Settings › Workflow › Emails). Live-probed
2026-09-04 (Side effects "Accepting", "Declining"): both emails From and
Reply-To the reviewer; on the seeded OJS journal they reached three
editors (the section's auto-assigned Editor and Section Editors plus the
participant), on the press the participant alone — the recipient set
differs with the seed, not the rule. Live-probed 2026-09-05 on a scratch
journal, both apps: with a Section Editor as the only stage participant
the "Review accepted" email went to them alone, not to the unassigned
Journal Manager; with nobody assigned, to the principal contact alone.
Submit:
`PKPReviewerReviewStep3Form::execute()` — for each MANAGER/SUB_EDITOR stage
assignment, `NOTIFICATION_TYPE_REVIEWER_COMMENT` (NOTIF-013,
`notification.type.reviewerComment` = "A reviewer has commented on
"{$title}"."), then `ReviewCompleteNotifyEditors` (MAIL-035, key
`REVIEW_COMPLETE`, subject `emails.reviewComplete.subject`, from the
context contact, with the `emails.footer.unsubscribe.automated` footer)
unless the type is in the user's blocked email list; deletes the reviewer's
`NOTIFICATION_TYPE_REVIEW_ASSIGNMENT` task ("Review pending."); logs
`SUBMISSION_LOG_REVIEW_READY` (`log.review.reviewReady`, "{$reviewerName}
has completed the review for the round {$round} review for submission
{$submissionId}."; the answers' lines are the apps' own
`log.review.reviewAccepted` and `.reviewDeclined`; note td11); finalizes the
access invitation. The editor-side consequences (row status, History,
round status) are the neighbouring specs'. Live-probed 2026-09-04 on OJS
and OMP (Side effects "Submitting", scenario 6): the email reached every
editor assigned to the stage — three on the seeded OJS journal (the
section's auto-assigned Editor and Section Editors plus the participant),
the participant alone on the press — From "Site Admin" <admin@mail.test>
(the context contact); subject "Review complete: {reviewer} recommends
{recommendation} for #{id} Author — "{title}"", body "Dear {name}," /
"{reviewer} completed the following review:" / the submission line with
its workflow link / "*Recommendation:* {recommendation}" (a journal's) /
"*Type:* {review type}" / "Login to view all files and comments ({link})
provided by this reviewer." / the "This is an automated message from
{journal} … You can unsubscribe …" footer. The editor's header "Tasks"
panel (the header has no other notifications button) read "No Items" after
the submit on both apps, so the `REVIEWER_COMMENT` notification was not
seen anywhere; the editor's workflow page right after the submit was not
opened and is where to look. The reviewer's "Review pending." line left
their Tasks panel; the editor's row read "Review Submitted", with the
recommendation under it on OJS (the version's cell,
`submission.recommendation`, prints "Recommendation: {recommendation}";
note td10). Recipients and language: the submit reads the
MANAGER/SUB_EDITOR stage assignments of the submission's current stage,
and the manager-level "Journal manager" / "Press manager" group has no
stage in its `user_group_stage` rows, so "Assign" never lists it (the
dataset's "Journal editor" is the GLOSSARY's Editor); subject and body
come from `$template->getLocalizedData()`, i.e. the request's locale, the
submitting reviewer's. Live-probed 2026-10-15 on OJS submission 12 and OMP
submission 17 (Internal Review), PKP's default test dataset, two runs per
app (Side effects "Accepting", "Submitting"): `dbarnes` assigned `minoue`
through the stage's "Assign" (OJS as "Section editor"; OMP as "Series
editor", and `dbarnes` as "Press editor"); the role list offered OJS
"Journal editor", "Section editor", "Guest editor", "Funding coordinator",
"Translator", "Author", OMP "Press editor", "Series editor", "Funding
coordinator", "Author", "Translator", "Volume editor", never the manager
role, so `rvaca` (Journal / Press manager, the principal contact) could
not be assigned and received nothing. `jjanssen` accepted and submitted in
English, `phudson` accepted in English and submitted step 3 in the French
interface. On OJS "Review accepted" and "Review complete" reached
`dbarnes` (Journal editor) and `dbuskins`, `sberardo`, `minoue` (Section
editors); on OMP `dbarnes` and `minoue` only, not the unassigned
`dbuskins`, `sberardo`, `rvaca`; From "Ramiro Vaca" <rvaca@mailinator.com>.
The French submit's email: subject "Évaluation
terminée: Paul Hudson recommande Accepter la soumission pour
#12 Christopher — {title}" (OMP "recommande Aucun-e"),
body "Daniel Barnes, Paul Hudson a terminé son évaluation : …",
"*Recommandation :*", "*Type :*", every link under
`/publicknowledge/fr_CA/…`, sent to the same editors, who work in
English. `users.locales` read `[]` for every editor and reviewer before
and after the language switch: the app stores no editor language for
the email to follow. The press's French email (Side effects
"Submitting"; note td19): the press's own `emails.reviewComplete.subject`
and `.body` are in OMP's `locale/en/emails.po` only (OMP `079b6c4f8`);
OMP's `locale/fr_CA/emails.po` has neither key, so the fr_CA text falls
back to pkp-lib's, which carries `{$reviewRecommendation}` ("Aucun-e" on a
press). A missing translation, not a register entry. Seen in the
2026-11-12 OMP test run (scenario 6): the French submit's subject to both
Section Editors read "Évaluation terminée: Paul Reviewer recommande
Aucun-e pour #{id} Author — {title}", and the same email's text on another
monograph carried "*Recommandation :* Aucun-e"; the English one carries no
recommendation in subject or body. The OMP suite asserts the subject only
up to "Évaluation terminée: ".
Live-probed 2026-12-29 (Side effects): an assigned Guest Editor (OJS) got
"Review accepted", "Unable to Review" and "Review complete"; a press was
driven with a Press Editor and Series Editors only. The editor who opted
out, the Funding coordinator, the manager, the author and the contact got no
"Review complete". A disabled editor assigned alone: footnote f-a33.

<a id="fn-o"></a>
**o** — Settings: `restrictReviewerFileAccess` (label
`manager.setup.reviewOptions.restrictReviewerFileAccess` "Restrict File
Access"), `reviewerAccessKeysEnabled` ("One-click Reviewer Access"),
`reviewGuidelines` / OMP `internalReviewGuidelines` (labels
`manager.setup.reviewGuidelines` — "Review Guidelines" on OJS, "External
Review Guidelines" on OMP — and `manager.setup.internalReviewGuidelines`),
`competingInterests` (`manager.setup.competingInterests`), all on
`PKPReviewSetupForm`; `privacyStatement` on the website setup form;
`defaultReviewMode`, `numWeeksPerResponse`, `numWeeksPerReview` and review
forms per the review-setup feature. Scratch
configuration through the scenario API: `POST scenarios/context` takes
`review {defaultReviewMode, restrictReviewerFileAccess,
reviewerAccessKeysEnabled, reviewGuidelines, competingInterests, OMP
internalReviewGuidelines, numWeeksPerResponse, numWeeksPerReview, …}` and
`reviewForms[]`, and a reviewer entry takes `reviewForm: "<title>"`
(scenarios.md "Configuring a scratch context", built 2026-09-05; OPS
answers 400 on the review keys).
Live-probed 2026-09-04 on OJS and OMP: Settings › Workflow › Review has the
sub-tabs "Setup" and "Reviewer Guidance"; on the seeded journal "Restrict
File Access" and "One-click Reviewer Access" are unticked, "Review
Guidelines" (OMP: both guideline boxes) and "Competing Interests" empty,
"Default Review Mode" "Anonymous Reviewer/Anonymous Author"; the "Restrict
File Access" box label differs per app (OJS "Reviewers will not be given
access to the submission file until they have agreed to review it.", OMP
"Reviewers will have access to the submission file only after agreeing to
review it."), the "One-click Reviewer Access" label and group text are the
same on both. With "Restrict File Access" on (a scratch journal, both
apps): step 1 has no "Review Files" section at all, before and after
accepting (2026-09-05), and step 3 lists the granted file as a download
link. Live-probed 2026-09-05: after "Default Review Mode" was set to
"Open", a newly seeded assignment's step 1 read "Review Type" / "Open".
Live-probed 2026-12-29 (Settings, changes after the request): on a request
sent and unanswered, "Restrict File Access" turned on, a policy set and the
privacy statement emptied each changed its step 1; its "Review Type" and
both due dates stayed. A new journal and press had every box off, guidelines
and policy empty, the privacy statement filled, "Anonymous
Reviewer/Anonymous Author" and four weeks for both dates.

<a id="fn-p"></a>
**p** — OPS: no `pages/reviewer/` directory in `ops-main` (ROUTE-022 lists
OJS and OMP only), no reviewer user group in its `registry/userGroups.xml`
(seed-facts "OPS has no reviewer role", live-probed 2026-09-02), the
`reviewAssignments` dashboard op present but assigned to a permission
level no installed OPS role carries (a manager can create one and a user
can accept it, below), and no review-flow email templates
([→ the OPS absence](U27-reviewer-assignment-and-management.md#ops1)). The
absence is probed as install facts (scenario 17), never asserted from code.
Live-probed 2026-09-04 on OPS as `manager.maya`, `sectioneditor.ana`
(Moderator) and `author.alex`: the sidebar holds "Editor Dashboard" and
its views, "Start A New Submission", "DOIs", "Settings", "Statistics",
"Tools" (fewer for the Moderator) and no reviewer group; typed
`dashboard/reviewAssignments` was redirected for all three to
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
(HTTP 200, the reader-side layout, "The current role does not have access
to this operation."); typed `reviewer/submission/1`, with and without a
preprint of that id and with `?step=1`, answered HTTP 404 with no
redirect and a 23-byte body holding only the heading "404 Not Found";
Settings › Users & Roles › Roles listed five roles ("Preprint Server
manager", "Moderator", "Author", "Reader", "Editorial Board Member") with
one stage column, "Production", and no "Reviewer" permission level. The
same screen on the seeded journal lists "Reviewer" (permission level
"Reviewer") and on the press "Internal Reviewer" and "External Reviewer"
(both "Reviewer"). The seeded OPS server holds no submissions; the probe
seeded one for the wizard-address check. Live-probed 2026-09-05 on a
scratch OPS server (scenario 17, finding OPS1): the same two pages for the
installer's `admin`, an Editorial Board Member and a Reader; "Create New
Role" lists the permission levels "Manager", "Moderator", "Assistant",
"Author", "Reviewer", "Reader" (OJS and OMP offer "Reviewer" there too,
the level of their installed reviewer groups), choosing "Reviewer"
hides the whole "Stage Assignment" block (`#userGroupStageContainer`,
read settled 1.5 s after the choice, re-driven 2026-09-30 in three runs):
its "Production" box is disabled and unticked and the hint "You need to
define a stage to assign to." sits in the page, both hidden. At
"Manager", the level the window opens on, the block is hidden the same
way (the container `display: none`, the box disabled); only "Moderator"
shows it, the box enabled, and choosing "Reviewer" again hides it (read
settled on OPS in the 2026-11-12 test run: `toBeHidden()`, since the
jQuery `show/hide('slow')` takes 600 ms); "OK" saved "Scratch Reviewer" · "Reviewer" as a
sixth row; Users › More Actions › "Edit" opened "Invite user to take a
role" offering it, and the invitation's "Accept And Continue to OPS"
opens the dialog "You've been assigned a new role in OPS" ("View All
Submissions") and the role is held on the next sign-in (the revisited
link reads "Invitation Unavailable"; re-driven 2026-09-30). That account's
sidebar held "My Assignments as Reviewer" (href `#`, no views under it)
and "My Submissions as Author"; `dashboard/reviewAssignments` answered
HTTP 200 with the heading "undefined (0)", the columns "ID Sort",
"Submissions", "Editorial Activity", "Actions", "No Items" under an
"Error" window (re-driven 2026-09-30, f-ops1) and "Showing 0 to 0 of 0",
its data request `GET api/v1/_submissions?…` answering 401 (OJS and OMP
fetch `_submissions/reviewerAssignments` for this list); `dashboard/
editorial` sent it to the access-denied page and `reviewer/submission/2`
stayed the bare 404. On this version: note td15.

<a id="fn-q"></a>
**q** — OMP `079b6c4f8`: `templates/reviewer/review/` holds only
`step1.tpl` (the description label), so `$additionalFormFields` is
empty and no recommendation is asked for or validated;
`getLocalizedRecommendation()` is empty in the history payload; the
stage-specific guidelines come from footnote g. OMP's `ReviewerHandler`
adds nothing beyond OJS's minus the step-3 form override, and both apps'
step-3 forms share `PKPReviewerReviewStep3Form` — shared-behaviour evidence
for every unmarked claim on the wizard, with the recommendation-related
lines and step 3's discussions list (footnote h) the only divergence.

<a id="fn-s"></a>
**s** — Scenario tooling. Ready accounts on the seeded journal
`publicknowledge`: `reviewer.julia` (OJS/OMP External Reviewer) as the
Reviewer, `reviewer.paul` as the second Reviewer, `reviewer.amara` (OMP
Internal Reviewer), `sectioneditor.ana` as the assigned Section Editor,
`author.alex` as the Author and submitter; passwords per
`docs/process/users.md`. A submission in review with a request:
`POST scenarios/submission` with `submitted: true`,
`decisions: ['sendExternalReview']` (OMP: `skipInternalReview`; for Internal
Review `sendInternalReview` with `reviewRounds[].stage: 'internal'`),
`reviewRounds: [{reviewers: [{username, status: 'invited' | 'accepted' | 'completed'}]}]`
and, on the seeded journal,
`participants: [{username: 'sectioneditor.ana', role: 'sectionEditor'}]`, so
the response and review-complete emails have a recipient; with no
participant they go to the principal contact, which scenario 10 relies on.
An assignment seeded `accepted` opens its wizard on "1. Request" with "Save
and continue"; a test reaches step 2 by pressing it. Review files are
grant-based (patterns.md): a file named in `reviewRounds[].files` is on the
round before its reviewers are added and ticked for each reviewer seeded
there; a file uploaded on screen afterwards stays unticked until the editor
ticks it in the "Add Reviewer" or "Edit" window. Scratch journals come from
`POST scenarios/context` with throwaway `users[]` (`manager`, `author`,
`externalReviewer`; OMP `internalReviewer`, `sectionEditor`) and the
`review` keys and `reviewForms[]` of footnote o; a scratch journal has one
section (OMP: no series), no issues and no categories. Mail is read in
Mailpit at the fleet's port by the recipient's address and, for a roster
reviewer, scoped by the scratch submission's title. An overdue row is
produced by moving the due date into the past through the editor's row
"Edit" window (the screen's only route to a past date), never by waiting,
and a response due today the same way (the assignment's due dates are not
seed keys). Per scenario: 1 and 2: julia seeded `invited`; on 1 "Social
Sciences" is one of the press's seeded categories. 3: julia `invited` on a
round whose one file is seeded through `reviewRounds[].files`; paul holds no
assignment there; the resend is the row's "Resend Review Request", and both
declines are made on screen. 4: julia `accepted`; on OJS the ticked file is
seeded through `reviewRounds[].files` and only the second is uploaded on
screen, by the assigned Section Editor; on OMP `manager.maya` uploads both
on screen and ticks the first in the row's "Edit" window; `participants`
holding `sectioneditor.ana` and `assistant.rita` (the Funding coordinator,
`role: 'funding'`), `author.alex` the submitter, `reader.rosa` the Reader
and `admin` the Site Administrator, each opening the address of julia's
step-1 link in a browser signed in as themselves; the Section Editor not
assigned is `sectioneditor.ravi`, whose own section is "Reviews" (OMP: his
series is another than the monograph's, "Monographs"). 5: a scratch journal
with a throwaway `author`, `sectionEditor` (the participant) and
`externalReviewer` seeded `accepted`, because a parallel test signed in as
the same ready reviewer can use up the message "Your changes have been
saved."; the session's end stands in for the idle limit: the test deletes
the session cookie and keeps the "Keep me logged in" one
(`LoginPage.endSession()`), after signing in on the Login page with the box
ticked. 6 and 16: julia `accepted`; on 6, `reviewer.paul` `accepted` beside
her, `sectioneditor.ravi` (OMP: as Series Editor) assigned on screen by
`editor.diana` through the Participants panel's "Assign" after the seed,
since a seeded participant is not everything "Assign" leaves, and
`manager.maya` the Journal Manager on no Participants panel; paul saves in
English and submits from the wizard opened at
`{journal}/fr_CA/reviewer/submission/{id}` (the French interface; the email
follows the request's language, footnote n); julia's two reviewer files are
uploaded and the first renamed on screen, and `sectioneditor.ana` opens the
row menu's "Review Details" before julia submits, which is what turns the
row "Review Viewed" (note td10); 16's round 2 is "Create New Review Round"
recorded on screen and julia added again through "Add Reviewer". 7: two
submissions, julia `accepted` on both; the editor's window is opened before
the submit on the second alone. 8: a scratch journal with `reviewForms[]`
holding one active form of four `elements[]`, a `radiobuttons` question
(`required: true`, `options: ['Yes', 'No']`), a `textfield`, a `checkboxes`
question (`options: ['Figures', 'Tables']`) and a `dropdownbox`
(`options: ['Biology', 'Physics']`); the throwaway reviewer seeded
`accepted` with `reviewForm: "<title>"`. 9: a scratch journal with
`review: {restrictReviewerFileAccess: true, defaultReviewMode: 'open'}`, a
throwaway `manager`, a throwaway `editor` left out of `participants[]` and
two throwaway `externalReviewer`s seeded `invited` on a round whose one file
is seeded through `reviewRounds[].files` (a submission seeded after the mode
is set carries "Open"); on OJS the journal has
`metadata: {agencies: 'request'}` and the submission
`supportingAgencies: ['Agency Alpha']` (OMP answers 400 on the key); the
second reviewer's review type is set to "Anonymous Reviewer/Anonymous
Author" in the manager's row "Edit" window, the review method being no seed
key; "Date (Short)" has no seed key either, so the manager chooses the
day.month.year entry (`d.m.Y`) on the settings screen first. 10: a scratch
journal with `review: {reviewerAccessKeysEnabled: true}`,
`context.contactEmail` a throwaway address (the principal contact's
mailbox), a throwaway `manager` and `externalReviewer`, and no
`participants[]`; the reviewer is added through the manager's "Add Reviewer"
window, because an assignment seeded through the API sends no request email
and so carries no one-click link; the round's file comes from
`reviewRounds[].files[]`, and "Add Reviewer" ticks it; the settings are
changed by the manager on Settings › Workflow › Review; the request link is
opened before any further email reaches that reviewer, since the reminder
kills it (finding A9), and every later open uses the reminder's link; the
control is a seeded-journal request added the same way for julia. 11: three
submissions: julia `accepted` on round 1 of the first (seeded with
`keywords: ['alpha', 'beta']`, on OMP in no series), uploading one reviewer
file and submitting on screen; julia `accepted` on round 1 of the second,
never finishing, and `invited` on its round 2, both seeded; paul `invited`
on round 1 of the third, whose round 2 is seeded with no reviewer, declining
on screen with the typed reason (an API-seeded decline stores the email
template with its placeholders unresolved, so the decline is made on
screen); round 2 of the first is "Create New Review Round" recorded on
screen on OJS and seeded with no reviewer on OMP; on the first and the third
the reviewer is added again on round 2 through "Add Reviewer". 12: two
submissions, julia `accepted` on both, `sectioneditor.ana` the participant
of the first; on the first she uploads a reviewer file and submits on
screen, then renames it through the row's "Edit". 13: a scratch journal with
`review: {competingInterests: "<policy text>", reviewGuidelines: "<guidelines text>"}`
and a throwaway `manager`, `author` and `externalReviewer` seeded `invited`.
14: four submissions: julia `accepted` on the first, moved on with
`decisions: ['sendExternalReview', 'accept']` (OMP: `skipInternalReview`
first; the API's promote-from-review decision is `accept`;
`acceptFromReview` is refused); on OJS julia `completed` on the second,
seeded with the first's `decisions`; on OMP `accepted` there, submitting on
screen before `manager.maya` records "Accept Submission" on screen; julia
`completed` on the third, seeded `published: true`; julia `declined` on a
fourth, with the first's `decisions`. 15: a scratch press with
`review: {internalReviewGuidelines, reviewGuidelines}`, a throwaway
`internalReviewer` seeded `accepted` on a monograph with
`decisions: ['sendInternalReview']` and `reviewRounds[].stage: 'internal'`,
a throwaway `externalReviewer` seeded `accepted` on a second monograph in
External Review, and a throwaway `sectionEditor` in `participants[]` on both
as the assigned editor; the third monograph has
`decisions: ['sendInternalReview', 'sendExternalReview']` and one throwaway
account with the roles `internalReviewer` and `externalReviewer`, seeded
`completed` (`comments` the internal text) on the internal round and
`invited` on the external one. 17: a scratch server with a throwaway
`manager`, `sectionEditor` (the Moderator) and `author` and one seeded
preprint, where the manager makes a role at the "Reviewer" level in "Create
New Role"; the users holding such a role, one with it alone and one beside
`author`, are on a second scratch server that seeds the role through
`customRoles[]` (`level: 'reviewer'`), with one preprint of its own. 18: two
submissions, julia `accepted` on both, `author.alex` the submitter and
`sectioneditor.ana` the participant of the first; the cancel is the row's
"Cancel Reviewer".

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-29 (Rule 1): a Reviewer with no other role, or
Reader besides, has the group, its six entries and nothing else in the side
menu, and "Start A New Submission" nowhere; Reviewer and Author has both
groups, that entry under "My Submissions as Author"; Reviewer and Section
Editor lands on the editorial Dashboard. The tab title is "Submissions |
{journal}" in every view.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-29 (Rule 4; A1): a title's word, a phrase that
matches none, a number and an author's name each stayed in the box and left
all rows, after Enter and a reload too; the X ("Clear search phrase")
emptied it. "Section: Reviews" (OJS) and "Categories: Arts" stood above the
table with an X and "Clear Filters", the rows unchanged; both kept on the
next view and after a reload, a search phrase only after a reload. 30 rows:
no pager; 31: "Showing 1 to 30 of 31", both pages listing all 31. "Sort"
pressed three times left the rows. (The "Categories" filter left every row
on 2026-12-27 too:
`lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/K4/k4.js`.)

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-29 (Rule 7): the window "View All Submission
Details" with the title as heading and the abstract. "Anonymous
Reviewer/Anonymous Author": no author line, rows "Keywords", "Subjects",
"Discipline". "Anonymous Reviewer/Disclosed Author" and "Open": the line
"Avery Author (Author)", the same rows, then "Supporting Agencies" and "Data
Availability Statement". None recorded: no table, under either kind of type.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-29 (Rule 8; Fields step 1): accepted with a
statement, the row carries "Competing Interests"; declined with one typed,
no badge, and after "Resend Review Request" step 1 shows the first radio
chosen and no statement. "I do not have any competing interests" with "Save
and continue" takes the badge off and the statement is gone. Accepted with
"I may have competing interests" and an empty statement: no badge, and step
1 opened again shows the first radio chosen (the form stores the statement
alone, `PKPReviewerReviewStep1Form`). A changed statement was gone after
another tab and after a reload, no question asked.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-29 (Actors row 7; Rules 12, 13): heading
"Review Discussions", columns "Name", "From", "Last Reply", "Replies",
"Closed", "No Items" when empty, "Add discussion"; "4. Completion" lists the
same discussions. The opener could edit a discussion for an hour, not at 61
minutes (the messages' times moved back in the database); a reply offered
its writer "Delete" at any time, with the question quoted, and no "Edit";
nothing deletes a discussion.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-29 on OMP (Purpose; Rule 12): step 3 listed
the External Review's discussion to the External Reviewer and to one asked
on both stages, and "No Items" to an Internal Reviewer, whose "4.
Completion" listed the Internal Review's. An Internal Reviewer's own
discussion from step 3 is refused with "A selected participant is not
assigned to this stage." ([→ the discussions
list](U37-tasks-and-discussions.md#panel)). Seen so on 2026-12-23 too:
`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K6/check.js`,
`PART=press`.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-29 (Fields step 3; Rule 12): between "Review"
and "Upload" the sentence "Enter (or paste) your review of this submission
into the form below." and the two labels, nothing under either and no
required mark.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-29 on OJS (Fields step 3 "Recommendation";
Settings): the six options in the order written on two seeded journals and
one made on "Create Journal"; Settings › Workflow › Review has "Setup",
"Reviewer Guidance" and "Review Forms", none naming a recommendation.
"Choose One" left: the question first, then the mark, nothing sent; with a
value then chosen the mark stayed and the next "Submit Review" asked and
submitted. "Choose One" set again after a saved choice, and saved, read
"Choose One" after a reload. OMP: no list, the word nowhere on the step.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-29 (Rule 13; Side effects): the row's window
while accepted: "Confirmed: {date and time}", "Reviewer Files" with "Upload
File", OJS "Recommendation" at the last saved choice, "Reviewer rating",
"Download Review Form", "Cancel", "Confirm"; no text, answer or statement
after "Save for Later"; all of them after the submit. Headed "Review
Details: {title}" from the row's menu before and after the submit, "Review:
{title}" from "Read Review". The four files of "Download Review Form",
downloaded by an assigned Editor and the manager with two saved texts and
nothing submitted: "Editor Form Shows All Review Sections" (PDF, XML) held
both texts, "Author-Only Sections Displayed" the author's alone; a review
form was not tried
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K3/k3.js`).

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-29 (Side effects): with "Review Details"
opened before the submit, closed with "Cancel" or by its back arrow, the
submitted row read "Review Viewed", OJS "Recommendation: {recommendation}"
under it, with "Read Review"; never opened, "Review Submitted", until "Read
Review" was opened and left with "Cancel".

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-29 (Side effects): "History", each line after
its date and time: accepted "Assigned", "Notified", "Confirm"; declined
"Assigned", "Notified", "Declined"; submitted "Assigned", "Notified",
"Confirm", "Completed". The "Activity Log": "{reviewer} has accepted the
round 1 review for submission {id}.", "{reviewer} has declined the round 1
review for submission {id}.", "{reviewer} has completed the review for the
round 1 review for submission {id}."

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-29 (Fields step 3 "Reviewer Files"; A24): the
file added by a Section Editor, an Editor or the Site Administrator listed
by its upload time beside the reviewer's own, with "Edit" and "Delete"
refusing as written; after the submit "Edit" alone, still refusing. Its
name: footnote f-a24.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-29 (Actors row 6; Fields step 3; Rule 13):
the three steps, no question on type or revision with files listed, "Change
File" leaving both files; "Edit a file" with the name box, "Cancel" and
"Save", the new name at once and after a reload, after the submit too, and
in the window of "Read Review". The same for an Internal Reviewer (OMP).

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-29 on servers of their own (Settings, strict
mode; A17): with `strict = On`, "Loading" and no "Upload File" after ten
seconds, on a free-text review and on a review form; with `strict = Off`,
and with no `strict` line, the list loads, offers "Upload File" and shows a
file uploaded earlier.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-29 on OPS (Purpose; OPS1): the seeded roles
are Preprint Server manager, Moderator, Author, Reader and Editorial Board
Member, with the one stage column "Production"; choosing "Reviewer" hides
"Stage Assignment" and the role saves. The list address read "The current
role does not have access to this operation." for every installed role, the
wizard address a bare "404 Not Found", signed out too. A holder of the
created role: footnote f-ops1.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-29 on OMP (Rules 6, 17): one account asked on
Internal Review and again on External Review has one row, and the address
and its button open the external assignment (guidelines and dates the
external ones), also from round 2 of Internal Review; no "Previous Reviews"
box, step 3's boxes empty after a submitted internal review and after a
saved internal draft. An Internal Reviewer not asked again: footnote f-omp6.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-29 (Cross-feature, "Login & sessions"), the
session ended by deleting its record: signed in with "Keep me logged in"
unticked, "Save for Later" and "Submit Review" › "OK" each kept a spinner
after ten seconds, both buttons greyed out, no message, nothing stored; with
it ticked "Save for Later" saved. "Submit Review" was driven unticked only.
`PKPPageRouter::handleAuthorizationFailure()` (lib/pkp `8b5600c3fc`) answers
with the Login page's HTML. A changed password gave the same hang on both
buttons (the "User profile" bullet), as on 2026-12-24:
`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K4/k4.js`,
part `stale`; the report's walk:
`docs/issues/U03-A25-stale-session-tab-press-script-error.md`.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-29 (Rule 18): the box keeps its text while a
discussion is added and saved on the step, and both the "2. Guidelines" tab
and the address bar then drop it with no question. Seen lost on 2026-12-23
too:
`lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K6/check.js`,
`PART=types`.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-29 (Side effects "Submitting"): OJS "…
recommends Accept Submission for …" and "… recommande Accepter la soumission
pour …"; OMP no recommendation in the English email, "recommande Aucun-e"
and "Recommandation : Aucun-e" in the French one. The links follow the
reviewer's language.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-29 (Side effects; A25), three editors, one
disabled: step 3 after ten seconds, the wizard opened again on "4.
Completion", the row, the missing log line and the task left as the entry
says; with no account disabled every effect came. Who was mailed: footnote
f-a25.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-29 (Fields step 3 "The review form's
questions"; Rule 13), on forms of all six question kinds: a required
drop-down left blank is refused with its mark, "Save for Later" saves, and
after a reload its first option is chosen and "Submit Review" goes through;
an optional one left blank, saved or only submitted, and one set back to
blank after another option was saved, read as the first option on step 3 and
in the editor's window; a blank radio group, checkbox group or text box
stays blank, and so does an emptied text answer. The checkbox tick: footnote
f-a26. After the submit the text boxes are readonly, the radio, checkbox and
drop-down answers disabled, OJS's "Recommendation" list still open to a
change
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K4/k4.js`).

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-29 on OJS and OMP. Rule 13: "Confirm" pressed
on the request while the reviewer's wizard was open; every button of the
wizard then failed with nothing on screen, the reviewer's save answering 500
(`PKPReviewerHandler::saveStep()` throws "Review already completed!" once
`dateCompleted` is set, lib/pkp `8b5600c3fc`;
`lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K5`). Fields
step 3 "Reviewer Files": a file the editor added to a submitted review
listed on the reviewer's step 3
(`lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K4`). Rules 3
and 6, walked 2026-12-07 on both apps, lib/pkp `c9944f479a`: after "Confirm"
on an unanswered request the reviewer's row read "Review submitted on
{date}" with "View"; the wizard opened on "1. Request", "Save and continue"
and tabs 2 to 4 disabled, with `?step=4` typed too
(`shared/playwright/checks/issues/reviewer-stuck-after-editor-completes/walk.js`).
`PKPReviewerGridHandler::reviewRead()` sets `dateConfirmed` and
`dateCompleted` and leaves the step where it was, at `8b5600c3fc` too. An
accepted request completed this way was not walked. The report:
[docs/issues/pkp-lib-13894-reviewer-stuck-after-editor-completes.md](../../../../docs/issues/pkp-lib-13894-reviewer-stuck-after-editor-completes.md).

<a id="fn-a1"></a>
**f-a1** — patterns.md ("The reviewer dashboard endpoint
`_submissions/reviewerAssignments` ignores `searchPhrase` AND pagination",
recorded 2026-08 while writing the review-stage suites);
`PKPDashboardHandler` passes the same search control to every page type
(`DashboardControlSearch`, AFFU-198), and the reviewer endpoint's collector
applies neither. On screen the search box and pager render as on the
editorial dashboard. Live-probed 2026-09-04 on OJS and OMP: with 13 / 10
rows in "All assignments", a phrase matching one title and a phrase
matching nothing both put `&searchPhrase=…` in the address, sent
`GET _submissions/reviewerAssignments?searchPhrase=…` and listed the same
rows, with no empty-state message. Live-probed 2026-09-05 on OJS and OMP
with 34 rows in "All assignments": the pager showed "Showing 1 to 30 of
34" under all 34 rows, and page 2 sent `offset=30&page=2` and listed the
same 34 rows under "Showing 31 to 34 of 34"; "Sort" on "ID" put
`sortColumn=id&sortDirection=…` in the address and sent
`orderBy=id&orderDirection=DESC` then `ASC`, the rows unchanged both
times; the editorial dashboard's pager showed 30 of 38 and its search cut
30 rows to 1. On this version the same: note td2.
Issue report: [docs/issues/U28-A1-reviewer-list-search-sort-pager-inert.md](../../../../docs/issues/U28-A1-reviewer-list-search-sort-pager-inert.md), filed as [pkp-e2e#581](https://github.com/pkp/e2e/issues/581).

<a id="fn-a2"></a>
**f-a2** — `PKPReviewerHandler::submission()` sets `submittedOn` to
`dateCompleted` for a non-declined assignment, null when never submitted;
`ReviewerSubmissionPage.vue` interpolates `formatShortDate(review.submittedOn)`
into "Round {round} Review Submitted on {submittedOn}" with no branch for
the unfinished case, while the window's store has one
(`isIncomplete`). Live-probed 2026-09-04 on OJS and OMP: a reviewer who
accepted round 1 and never submitted, re-assigned on round 2, saw "Round 1
Review Submitted on " with nothing after "on"; the window read "The review
was not completed." and its "General Information" stopped at "Review Due
Date". Live-probed 2026-09-05 on OJS and OMP: the same dateless line on
the reviewer's own round-1 wizard once round 2 opened without them
(finding A12), and on a press before the internal reviewer submitted.
Live-probed 2026-12-29: the dateless line for a request never answered and
for one accepted and not finished, and for an accepted one the editor
cancelled; the declined round's line with the decline's date, the request
backdated to an earlier day.
Issue report: [docs/issues/U28-A2-previous-reviews-unfinished-round-reads-submitted-on.md](../../../../docs/issues/U28-A2-previous-reviews-unfinished-round-reads-submitted-on.md), filed as [pkp-e2e#578](https://github.com/pkp/e2e/issues/578).

<a id="fn-a3"></a>
**f-a3** — `PKPReviewerHandler::saveDeclineReview()` ends with
`$request->redirectUrlJson($dispatcher->url($request, ROUTE_PAGE, null,
'index'))`; `null` page with op `index` is the context's index page, i.e.
the journal's public home. Unchanged since the wizard's first version.
Live-probed 2026-09-04 on OJS and OMP: after the window's button the
browser was on `{journal path}/index` (OJS: the "Current Issue" home; OMP:
the press home), with nothing on the page about the decline.
Live-probed 2026-12-29: the same, with no notice.

<a id="fn-a4"></a>
**f-a4** — `PKPReviewerReviewStep3Form::saveReviewForm()`: `if
(strlen($comments = $this->getData('comments')) > 0) saveReviewComment(…)`
and the same for `commentsPrivate`; `saveReviewComment()` updates the
existing row in place, so a non-empty save overwrites but an empty one is
never written. `initData()` reloads the newest row per visibility, which
is how the old text reappears. Review-form answers take a different path
(`saveReviewFormResponse` per element) and are not affected by this
reading. Live-probed 2026-09-04 on OJS and OMP: text in both boxes saved,
both boxes cleared and saved again ("Your changes have been saved." both
times, the save request answering `status: true`), reload → both boxes
showed the first-save texts; new text in one box only → that box updated,
the other still the first-save text; no email left, the editor's row still
"Request Accepted".
Live-probed 2026-12-29: the same, for either box alone too; the default
"Request Revisions" and "Decline Submission" emails carried the withdrawn
"For author and editor" text.
Issue report: [docs/issues/U28-A4-emptied-review-text-kept-after-save.md](../../../../docs/issues/U28-A4-emptied-review-text-kept-after-save.md), filed as [pkp-e2e#580](https://github.com/pkp/e2e/issues/580).

<a id="fn-a5"></a>
**f-a5** — `useDashboardConfigEditorialActivity.js::getEditorialActivityForMyReviewAssignments`
passes `reviewAssignment.dateDue` unformatted into
`dashboard.reviewAssignment.completeReviewByDate` ("Please complete this
review by {$date}."), while the unanswered branch formats `dateResponseDue`
and the declined branch `dateConfirmed`. Live-probed 2026-09-04 on OJS and
OMP: "Please complete this review by 2026-10-02 00:00:00." on every
accepted row, step 1's "Review Due Date" "2026-10-02".
Live-probed 2026-12-29: the same; with "Date (Short)" at day.month.year,
"26.01.2027" on the unanswered row and "2027-01-26 00:00:00" on the accepted
one.
Issue report: [docs/issues/U28-A5-accepted-review-row-due-date-clock-time.md](../../../../docs/issues/U28-A5-accepted-review-row-due-date-clock-time.md), filed as [pkp-e2e#582](https://github.com/pkp/e2e/issues/582).

<a id="fn-a6"></a>
**f-a6** — The file link is the legacy JSON endpoint
`$$$call$$$/api/file/file-api/download-file?submissionFileId=…&submissionId=…&stageId=3`;
a refused `$$$call$$$` request is answered by the JSON handler with
`{"status":false,"content":"<message>"}` and HTTP 200, never with the
`user/authorizationDenied` redirect the page handlers use. Live-probed
2026-09-04 on OJS and OMP with a reviewer holding no assignment on the
submission: `Content-Type: application/json`, the body quoted in the
entry, no file. The assigned reviewer's own click downloaded the fixture
(243 bytes) and stayed on the wizard. Live-probed 2026-09-05 on OJS and
OMP: the assigned Section Editor and the Journal Manager downloaded the
same link (`SubmissionFileAssignedReviewerAccessPolicy` is one of several
policies the file endpoint accepts; the editors pass on their stage
assignment); a reviewer with no assignment got the JSON refusal.
Live-probed 2026-12-29: the same; a Section Editor (Series Editor) not
assigned to the submission got "You don't currently have access to that
stage of the workflow." in the JSON. With the page open and the person
signed out in another tab, a file's name opened the line in a new tab from
the workflow and in place of the page from the wizard.
Issue report: [docs/issues/U28-A6-file-link-refusal-bare-machine-text.md](../../../../docs/issues/U28-A6-file-link-refusal-bare-machine-text.md), filed as [pkp-e2e#585](https://github.com/pkp/e2e/issues/585).

<a id="fn-a7"></a>
**f-a7** — The hidden textareas behind the two editors carry the browser's
`required` (and the OJS select its own), but the rich-text editors hide
them, so no browser message ever shows and `confirmSubmit` opens the
dialog first. Server-side `PKPReviewerReviewStep3Form::validate()` checks
only the required review-form elements, and OJS's subclass asks that a
recommendation was sent; nothing checks for empty comments with no
attachment, so `execute()` completes the review. Live-probed 2026-09-04
on OJS and OMP: both boxes empty and no file — OMP reached step 4 "Review
Submitted"; OJS stopped at "Choose One" ("This field is required." under
the list) and reached step 4 once "Decline Submission" was chosen; a
text-only review and a file-only review reached step 4 on both, and the
"Review complete" email arrived each time.
Walked 2026-10-02 on OJS and OMP, `main` and 3.5 (Fields, Rules 12–13,
scenario 7; kept walk
`shared/playwright/checks/issues/empty-review-can-be-submitted/walk.js`):
the journal's step 3 read "Select a recommendation and submit the review
to complete the process. You must enter a review or upload a file before
selecting a recommendation."; with both boxes empty and no file, OJS
stopped once at "Choose One" and submitted after "Accept Submission"
was chosen, OMP submitted at the first "OK"; the form posted
`comments=` and `commentsPrivate=` empty and answered `"status": true`,
and the editor's "Review Details" showed "-" under both headings and
no reviewer file. `pkp/pkp-lib#11418` (open, milestone 3.6) keeps an
empty review allowed and asks for "must" to become "should", so the
empty submit is stated as intended and only the journal's sentence is
the finding; OMP's locale has no such sentence.
Live-probed 2026-12-29: the same.
Issue report: [docs/issues/U28-A7-empty-review-can-be-submitted.md](../../../../docs/issues/U28-A7-empty-review-can-be-submitted.md), filed as [pkp-e2e#583](https://github.com/pkp/e2e/issues/583).

<a id="fn-a9"></a>
**f-a9** — `Invitation::invite()` (`lib/pkp/classes/invitation/core/Invitation.php`)
ends by deleting every other PENDING invitation of the same type for the
same user and context, so each `ReviewerAccessInvite` sent (a request, a
`ReviewRemind`, an automatic reminder) removes the reviewer's earlier
ones; a deleted id no longer resolves in `InvitationHandler` and falls to
a `NotFoundHttpException`, which is why the bare 404 renders instead of
the "Invitation Unavailable" page that a still-existing, non-pending
invitation gets. Live-probed 2026-09-04 on OJS and OMP (a scratch context
with "One-click Reviewer Access" on): a request link opened after a
reminder had gone to the same reviewer, and a request link opened after
a request on another submission had gone to them, both answered HTTP 404
with the plain body "404 Not Found" on every open (three opens on OMP);
a request link opened with no later email in between landed on the
wizard. The code reading is the explanation, not a driven fact.
Live-probed 2026-12-29: a link opened before the "Review Reminder" window
worked, and was dead while the window stood open; after "Cancel" no email
and no working link; the window opened on one submission's row killed the
link for another submission of the context, and a request in another journal
or press did not. "Add Reviewer" opened with that reviewer picked and
cancelled, and "Edit" saved, left the link working.
Issue report: [docs/issues/U28-A9-reviewer-link-dead-after-second-request.md](../../../../docs/issues/U28-A9-reviewer-link-dead-after-second-request.md), filed as [pkp-e2e#593](https://github.com/pkp/e2e/issues/593).
Issue report: [docs/issues/U28-A9-reminder-window-kills-reviewer-link.md](../../../../docs/issues/U28-A9-reminder-window-kills-reviewer-link.md), filed as [pkp-e2e#592](https://github.com/pkp/e2e/issues/592).
Issue report (the bare "404 Not Found" page, joined): [docs/issues/U06-A3-replaced-invitation-links-not-found.md](../../../../docs/issues/U06-A3-replaced-invitation-links-not-found.md), filed as [pkp-e2e#513](https://github.com/pkp/e2e/issues/513).

<a id="fn-a10"></a>
**f-a10** — `ReviewerAccessInvite::handleAccess()` (or its redirect
controller) throws a plain `Exception` with the message quoted in the
entry when the session's user is not the invited reviewer; nothing
catches it on the page route, so the response is HTTP 500 with an empty
body. Live-probed 2026-09-04 on OJS and OMP: a browser signed in as the
scratch author opened a request link and a reminder link; each answered
HTTP 500 with a zero-length body, and the app's server log recorded
`Uncaught Exception: You are logged in as a different user. Please log
out and try the invitation link again. in
…/lib/pkp/classes/invitation/invitations/reviewerAccess/ReviewerAccessInvite.php`.
Not security-shaped: the link denies the wrong user, only without a page.
Live-probed 2026-12-29: the same empty 500 for the author, a Section Editor,
an Editor, a manager, the administrator, a Copyeditor, a Reader and another
reviewer. What a person sees is the browser's own page: Chromium "This page
isn’t working", "{address} is currently unable to handle this request.",
"HTTP ERROR 500", "Reload"; Firefox "Looks like there's a problem with this
site", "Try Again". Only a browser without a window draws nothing.
Issue report: [docs/issues/U28-A10-reviewer-link-blank-page-signed-in-as-another.md](../../../../docs/issues/U28-A10-reviewer-link-blank-page-signed-in-as-another.md), filed as [pkp-e2e#595](https://github.com/pkp/e2e/issues/595).

<a id="fn-a11"></a>
**f-a11** — `ReviewerReviewForm::fetch()` sets `reviewIsClosed` from
`dateCompleted` and `getCancelled()` only; a submission that left the
review stage changes neither, and `ReviewAssignmentAccessPolicy` still
finds the live assignment, so the wizard renders and `saveStep` accepts.
Live-probed 2026-09-04 on OJS and OMP: with the reviewer accepted and the
submission moved to Copyediting through the `accept` decision, the row
sat under "Archived" alone as "Incomplete" with an empty "Actions" cell;
the typed wizard address answered HTTP 200 with the full step 1 and an
enabled "Save and continue", which posted `reviewer/saveStep/{id}?step=1`
(200) and moved to "2. Guidelines" with no dialog or error. Live-probed
2026-09-05 on OJS and OMP: "Continue to Step #3", both boxes typed ({OJS}
"Accept Submission" chosen), "Submit Review" and "OK" reached
"4. Completion" ("Review Submitted" and the thank-you text); the list then
read "Archived (0)" and the row sat under "All assignments" and
"Completed" as "Review submitted on 2026-09-04" with "View". A published
submission's wizard behaved the same. Live-probed 2026-12-29 on Copyediting,
Production and a published submission: the assigned Section Editor got
"Review complete: …" for the late review, and the row read "Review
Submitted" with "Read Review".

<a id="fn-a12"></a>
**f-a12** — `PKPReviewerHandler::submission()` lists every round the
reviewer is assigned to on the submission and stage except the
submission's last review round (`getLastReviewRoundBySubmissionId`, which
is not stage-aware), so any round that is no longer the last, the
reviewer's own current one included, lands in `reviewRoundHistories` and
renders as a "Previous Reviews" line. Live-probed 2026-09-05 on OJS and
OMP: a reviewer accepted on round 1, with round 2 opened for another
reviewer only, saw "Previous Reviews" / "Round 1 Review Submitted on " /
"Read Round 1 Review" on her own round-1 wizard, the window reading "The
review was not completed."; on a scratch press the Internal Reviewer's
wizard showed the dateless line before she submitted and on the in-page
step 4 after "Submit Review", and "Round 1 Review Submitted on
2026-09-04" after a reload. The press half was first seen 2026-09-04
(footnote f-omp4).
Live-probed 2026-12-29: the same, the box there as soon as the later round
opened, before anybody was asked on it; on a press as soon as "Send to
External Review" was recorded.
Issue report: [docs/issues/U28-A12-reviewer-own-round-listed-under-previous-reviews.md](../../../../docs/issues/U28-A12-reviewer-own-round-listed-under-previous-reviews.md), filed as [pkp-e2e#579](https://github.com/pkp/e2e/issues/579).

<a id="fn-a13"></a>
**f-a13** — Live-probed 2026-09-05 on OJS and OMP: the editor uploaded a
file on round 1 and added the reviewer with it ticked (her step 3 "Review
Files" listed `article.pdf`); she uploaded a reviewer file and submitted;
added again on round 2, her round-1 window showed "Attachments" with her
upload and not the editor's file, also after a file was put on round 2 and
granted to her. Live-probed 2026-12-29 on both apps, two runs each: the same
for a reviewer asked again on round 2 and for one whose only round had the
file.

<a id="fn-a14"></a>
**f-a14** — `reviewStep3Required.js` (loaded only when the assignment has
a review form) binds a click handler on `[name="saveFormButton"]` that
sets `validator.cancelSubmit`, meant to skip the browser-side check for
"Save for Later"; the box `#reviewStep3MessageBox` and the `label.error`
marks show anyway, the same as on a refused submit, and the save request
still goes out. Live-probed 2026-09-28 on OJS and OMP, two runs each, a
scratch journal and press with a form of a required radio group, an
optional text box and a required one-line text answer (item type
"Single line text box", `textfield`; the input carrying the browser's `required` flag): on a fresh `?step=3` load, text
typed into the optional box and "Save for Later" pressed with both
required questions unanswered, the toast "Your changes have been saved."
showed, the box (OMP: its raw first line, finding OMP3) showed under the
buttons and "This field is required." under the radio group and under
the one-line box; `POST reviewer/saveStep/{id}?step=3` answered 200; the
same right after a refused submit; after a reload the typed text was
back, both questions still unanswered, the box and the marks gone. OJS,
a form with the same three questions none required, "Recommendation" at
"Choose One": the toast, the box and "This field is required." under
"Recommendation"; OMP, the same form: the toast alone. Control, both
apps: an empty free-form review saved (OJS: at "Choose One") showed the
toast alone. With a form whose only required question is a radio group
(footnote i), the 2026-09-05 saves recorded the toast and not the box;
the retired A8 sighting of 2026-09-04 saw neither.
Live-probed 2026-12-20 on OJS `main`, four runs, with scenario 8's
form and with a form of one required radio group and one optional
single line: "Accept Submission" chosen in "Recommendation" as the
first change showed the box under the buttons and no mark under the
radio group; on a form with a required single line the same choice
showed the box and the mark under the single line (one run). Those
reads were taken right after the choice: the box shows at once, and
`FormHandler.showErrors()` draws the marks on a 250 ms timer. The issue
report's walk of 2026-12-21 (`MODE=radio`, OJS and OMP, `main` and
3.5) read "This field is required." under the radio group about a
quarter of a second after "Accept Submission" was chosen (OJS) or a
first answer typed in the other question (OMP).
Live-probed 2026-12-29: the same; before any answer "Save for Later" brought
no message.
Issue report: [docs/issues/U28-A14-review-form-save-for-later-required-fields.md](../../../../docs/issues/U28-A14-review-form-save-for-later-required-fields.md), filed as [pkp-e2e#596](https://github.com/pkp/e2e/issues/596).

<a id="fn-a15"></a>
**f-a15** — The legacy form handler tracks unsaved changes only through
the inputs' `change` events; the rich-text boxes of a free-form review
send none, so their text never counts as changed. Live-probed 2026-09-28
on OJS and OMP, four runs (two of the leave alone, two as the last step
of a full pass): a changed answer in a review form's text box, then the
"2. Guidelines" tab: the dialog "The data on this form has changed. Do you wish to continue
without saving?"; "Cancel" kept step 3 with the text; "OK" opened step 2,
and back on step 3 the box showed the last saved value; a change left
through the address bar raised the browser's leave-page prompt, and the
change was gone after it. Text typed into "For author and editor" with
nothing saved before, then the tab or the address bar: no question
either way, and back on step 3 the box was empty.
Live-probed 2026-12-29: the same in the two boxes, with the cursor in or
out; the competing-interests statement on step 1 and the decline window's
text went the same way (notes td4, f). "Go Back": finding A30.
Issue report: [pkp-e2e#375](https://github.com/pkp/e2e/issues/375) ([docs/issues/U09-A19-static-page-content-change-lost-on-close.md](../../../../docs/issues/U09-A19-static-page-content-change-lost-on-close.md)).

<a id="fn-a17"></a>
**f-a17** — `lib/pkp/templates/reviewer/review/step3.tpl` builds the
"Reviewer Files" list's `fetchGrid` address with
`assocType=$smarty.const.ASSOC_TYPE_REVIEW_ASSIGNMENT`; strict mode does
not register the global `ASSOC_TYPE_*` aliases, Smarty renders the
undefined constant as null, and the list is requested with an empty
`assocType` (lib/pkp `8b5600c3fc`). `PKPApplication` reads the option as
false when the file has no `strict` line; the template file ships
`strict = Off`. Live-probed 2026-10-03 on OJS and OMP `main` with
`strict = On` in the configuration file (Rule 12, Settings): `jjanssen`
on PKP's default test dataset, step 3 after accepting (OJS submission
12, OMP submission 17), the list stayed on "Loading" with no "Upload
File"; its request answered 200, what it returned was not recorded;
with the report's one-line fix (`PKP\core\PKPApplication::ASSOC_TYPE_REVIEW_ASSIGNMENT`)
the list loaded with "Upload File". The test installs run with
`strict = Off` (the reset writes it), where the list loads with "Upload
File" (scenario 7).
Kept walk: `shared/playwright/checks/issues/library-delete-strict-mode-error/walk.js`
(`nb` runs the reviewer's step 3).
Live-probed 2026-12-29 with `strict = On` (note td14): as step 3 opened the
browser alerted "You don't currently have access to that stage of the
workflow." and "undefined"; "Review Files", "Review Discussions" and "Submit
Review" worked; a file uploaded before was not listed. The dashboard's
search listed its results as with `strict = Off`. The Submission Library's
"Delete" › "OK" left its question open: POST
`…/submission-documents-files-grid/delete-file` answered 500.
Issue report: [docs/issues/U39-A5-library-delete-strict-mode-error.md](../../../../docs/issues/U39-A5-library-delete-strict-mode-error.md), filed as [pkp-e2e#698](https://github.com/pkp/e2e/issues/698).

<a id="fn-a18"></a>
**f-a18** — `ReviewAssignment::getStatus()` moves a due date stored with
no time (`00:00:00`) to `23:59:59` of that day, then answers
`REVIEW_ASSIGNMENT_STATUS_RESPONSE_OVERDUE` when the response due time is
before `time()`, but `REVIEW_ASSIGNMENT_STATUS_REVIEW_OVERDUE` when the
review due time is before `strtotime('tomorrow')`, which every time on
the due date is; for an unanswered request the review comparison runs
when the response is not overdue (the branch commented "review overdue
but not response"), and the list maps `REVIEW_OVERDUE` to
`.deadlineForCompletingReviewHasPassed` and "Finish review" (footnote c).
`PKP\task\ReviewReminder` counts a review late only once the current
date is after the due date (read in the code, not driven).
Live-probed 2026-10-05 on OJS and OMP, `main` (two runs) and
`stable-3_5_0` (two runs), server and browser in UTC (Rule 3): one
External Reviewer with six requests whose dates the Journal Manager set
in the row's "Edit" window; read on "Action Required by me (6)" and "All
assignments (6)", each again after a reload, identical in every read.
Accepted, review due 2026-10-04 and 2026-10-05: the overdue sentence with
"Finish review"; review due 2026-10-06: "Please complete this review by
2026-10-06 00:00:00.". Unanswered, response due 2026-10-04: the
responding-overdue sentence; response due 2026-10-05 with review due
2026-10-19: "Please accept or decline this request by 2026-10-05";
response and review both due 2026-10-05: the review-overdue sentence with
"Finish review", which opened `reviewer/submission/{id}` on "1. Request".
The editor's rows read "Overdue Review due: 2026-10-05 … Send Reminder"
for the accepted review due that day and for the request due that day,
"Request Accepted Review due: 2026-10-06" for the one due the next day.
The "Edit" window refuses a review due date before the response due date.
Live-probed 2026-12-29: the same rows on both apps; the "Reviews overdue"
view listed a submission whose response was due that day. Read again with
the install's time zone at Pacific/Honolulu, still the day before: the
review due on the later day not overdue (note c).
Issue report: [pkp-e2e#1000](https://github.com/pkp/e2e/issues/1000) ([docs/issues/U28-A18-review-due-today-reads-overdue.md](../../../../docs/issues/U28-A18-review-due-today-reads-overdue.md)).

<a id="fn-a21"></a>
**f-a21** — The 3.5 upgrade step `I9197_MigrateAccessKeys::up()`
(`lib/pkp/classes/migration/upgrade/v3_5_0/I9197_MigrateAccessKeys.php`,
the same file at pkp-lib c0a2734ef7 on `stable-3_5_0` and 371581be02 on
`main`) turns each reviewer row of the 3.4 `access_keys` table into a
`ReviewerAccessInvite`, but sets `$invitation->reviewAssignmentId` (a
dynamic property; `Invitation` has no `__set`) instead of
`getPayload()->reviewAssignmentId`. `invite()` then fails
`ReviewerAccessInvite`'s `required` rule on the payload and returns
false before it saves the key hash, and the step deletes the
`access_keys` row anyway and drops the table. The 3.4 link
(`reviewer/submission?submissionId=…&reviewId=…&key=…`) reaches
`ReviewerHandler::authorize()`, whose legacy `key` path (footnote m)
finds no invitation through `Repo::invitation()->getByKey()` and falls
through to sign-in.
Walked 2026-12-02 on OJS `stable-3_5_0` (OJS 39e61ecc49), two runs:
PKP's `stable-3_4_0` dataset (3.4.0.12) loaded, "One-click Reviewer
Access" turned on and a key minted with 3.4's own code for an unanswered
review of the reviewer `jjanssen` (the request email's own call,
`AccessKeyManager::createKey()`, 56 days), which 3.4's `validateKey()`
accepted; then `php tools/upgrade.php upgrade` to 3.5.0.6 (exit 0, the
step's only output its name). After it `invitations` held one row, type
`reviewerAccess`, status INITIALIZED, `key_hash` NULL, payload
`{"reviewAssignmentId":null}`, no expiry, and `access_keys` was gone.
Opened signed out, the 3.4 link was redirected to `login?source=…`
(heading "Login", no notice), the same after the 3.5 links were made;
signing in there as `jjanssen` opened the wizard of that review. The
setting read on after the upgrade, and the editor's row read "Julie
Janssen Request Sent". A request link and a "Send Reminder" link made on
the upgraded install for the same reviewer, the second for the same
review, each landed signed out on the wizard. Read in the code, not
walked: OMP 3.4 mints the same keys (pkp-lib `EditorAction`,
`ReviewReminder`, `OneClickReviewerAccess`, with the press id as
context) and OMP's `ReviewerHandler::authorize()` honours `key` the same
way, so a press loses its links the same way; `main` carries the same
step. Were the payload set, `invite()` would still replace the 3.4
expiry with the review period plus four weeks from the upgrade and
delete the reviewer's other PENDING invitations in the context, so a
reviewer holding 3.4 links on two reviews would keep only the last one
migrated (the fault of A9).
Live-probed 2026-12-29 on OJS, two runs, 3.4.0.13 upgraded to 3.5.0.7: the
same (`shared/playwright/checks/U28/INC1202/upgrade-key.js`).
Issue report: [pkp-e2e#1133](https://github.com/pkp/e2e/issues/1133) ([docs/issues/U28-A21-reviewer-link-from-before-upgrade-opens-login.md](../../../../docs/issues/U28-A21-reviewer-link-from-before-upgrade-opens-login.md)).

<a id="fn-a22"></a>
**f-a22** — Step 2 of the upload window and "Edit a file" render
`submissionFileMetadataForm.tpl`, which loads the "Dependent Files" list
(`DependentFilesGridHandler::fetchGrid`) whenever
`Repo::submissionFile()->supportsDependentFiles()` holds: any
`text/html`, `application/xml` or `text/xml` file outside the dependent
and query file stages, so a review attachment too.
`DependentFilesGridHandler` grants the list to managers, sub editors,
assistants and authors, never reviewers. `UrlInDivHandler::handleLoadedContent_()`
hands the refusal to `Handler::handleJson()`, which alerts its message
and returns `false`, then alerts `handledJsonData.content` on that
`false` ("undefined"; the same line on `main`, `stable-3_5_0`,
`stable-3_4_0` and `stable-3_3_0`). Introduced by pkp-lib 1e60740936
("Permit dependent files anywhere in the workflow", pkp/pkp-lib#3942,
first tagged 3.1.2-0). Live-probed 2026-12-14 on OJS and OMP `main`
(OJS a3434179fb, OMP a97675df4, pkp-lib 8b5643375d), two runs each on
scratch journals and presses (Fields step 3 "Reviewer Files"): an
accepted reviewer's upload of a whole HTML page (`text/html`) showed
"2. Review Details" with the name box and "Loading" under it, and the
browser alerted "The current role does not have access to this
operation." then "undefined"; the request
`GET $$$call$$$/grid/files/dependent/dependent-files-grid/fetch-grid?…&submissionFileId=…`
answered 200 with `status:false` and the refusal's sentence as its
`content`. "Continue" and "Complete" worked and the file listed on the
same page and after a reload. The row's
"Edit" brought the same two alerts and "Loading" (the request with
`stageId=3`), before and after "Submit Review". Controls: PDF uploads
and a PDF row's "Edit" showed no alert and no "Loading". No response of
500 and no script error in any run. Walked 2026-12-08 on OJS and OMP
`main` and `stable-3_5_0` on PKP's default test dataset (`jjanssen`):
the same two alerts at step 2 and at "Edit", the same refused request,
and none with a plain-text file. The editor's upload of a review attachment
read in the code only; pkp/pkp-lib#13974 is the upstream issue. Live-probed
2026-12-29: the same with an HTML and an XML file, at step 2 and at "Edit".
A reviewer who is also a Journal Manager (Press Manager) got the "Dependent
Files" list and no alert; one who is also a Section Editor (Series Editor)
not on the submission the same failure in other words, "A workflow stage was
not specified." at step 2 and "You don't currently have access to that stage
of the workflow." at "Edit"; one who is also an Author the entry's words.
Issue report: [pkp-e2e#1188](https://github.com/pkp/e2e/issues/1188) ([docs/issues/pkp-lib-13974-reviewer-upload-html-error.md](../../../../docs/issues/pkp-lib-13974-reviewer-upload-html-error.md)).

<a id="fn-a23"></a>
**f-a23** — Live-probed 2026-12-20 on OJS and OMP `main` (Fields step
3), on forms of one required single line, one required extended text
box and one required radio group. After a refused submit, answers put
in with no key event (Playwright's `fill()`, two runs per app;
`keyboard.insertText()`, one run per app), the cursor left in the box,
then a click on "Submit Review": the browser recorded the press on the
button, the box losing the cursor, the release on another element (OJS
the "Select a recommendation…" label, OMP a cell of the discussions
table) and the click on the "Review Files" fieldset; no confirmation,
no `saveStep` request, no notice, no dialog. A second click asked and,
after "OK", submitted. The same with "Save for Later" (one run per
app): no notice and no request, then "Your changes have been saved." at
the second press. Typed from the keyboard, the first press asked or
saved every time (three runs per app): pressed at once, held 250 ms,
pressed 2.5 s later (two runs), after Tab, with no refusal first, on the extended
box, on the radio group, and at "Save for Later". The timeline of a
typed answer: the mark under the box was up at the last key and gone
about 150 ms later, the buttons moving 32 px up the page at that moment,
before any press. First met by a review-form test on 2026-12-18 that
filled the answer with `fill()`.
With no refused submit (live-probed 2026-12-20, OJS and OMP `main`,
kept scripts `shared/playwright/checks/U26/I1220/i1220.js` and
`diag.js`): on a form of six required questions, one per item type,
plus two single lines (one optional, one required and not shown to
authors), all answered with `fill()`,
`check()` and `selectOption()`, the last text box filled last and the
cursor left there, the first click on "Submit Review" showed no
confirmation, no validator error, no box and sent no request; the
second asked. OMP: three runs of `i1220.js` and one of `diag.js`; OJS:
one run of `diag.js` (the button's box moved from y 1759 to 802 as the
press landed; OMP 1583 to 802, six "This field is required." marks up
before the press in that run, none in the `i1220.js` runs). The same
form answered, then the page heading clicked before the press, asked at
once on both apps; on OJS the `i1220.js` runs, the "Recommendation"
list set last, asked at the first press. On forms of one question of
each type (OMP), the first press always asked.
Live-probed 2026-12-29 on this version (`K4/k4.js`, part `press`), the paste
made with the browser's own paste command, no key pressed: the first press
was lost on both buttons, never after Ctrl+V or typing. In a window of
1280×900 a journal lost it on every form ending with a text answer, one
question included, when "Recommendation" was chosen before the answer; a
press on the eight-question form alone. In a window 600 high a press lost it
on a three-question form too; in one 2200 high neither app did. The number
and the kinds of questions do not matter by themselves.

<a id="fn-a24"></a>
**f-a24** — On this version the editor's "Review Details" window holds
the list itself, `EditorReviewAttachmentsGridHandler` with ADD | DELETE |
EDIT (lib/pkp `8b5600c3fc`), so the file goes in through its own "Upload
File" (note td12). Live-probed 2026-12-20 on OJS and OMP `main`, two runs
each, plus a first run that read the rows, the controls and the "Edit"
window (Fields step 3 "Reviewer Files"): on an accepted request whose
reviewer had uploaded one file, the Journal editor or Press editor's
"Review Details" › "Modify Review" uploaded "i1220-ed-upload.txt",
then "Cancel": the view window listed it first. The reviewer's step 3
listed "i1220-ed-upload.txt" above "i1220-draft-one.txt", the row's
arrow opening "Edit" and "Delete". "Edit": "Edit a file" with the
refusal and "Close". "Delete" › "OK": the browser alert with the
refusal; the `edit-metadata` and `delete-file` requests answered 200
with the refusal, and the rows were unchanged on the page and after a
reload; the editor's window still listed both files. No response of
400 or more and no page error. The grid gives every row it lists the
same actions (footnote h: `ReviewerReviewAttachmentsGridHandler`, ADD |
DELETE | EDIT until the review is submitted).
Live-probed 2026-12-29: the same through the window's own "Upload File". The
name of the editor's file, pressed, opened
`{"status":false,"content":"The current role does not have access to this operation.","elementId":"0","events":[]}`,
the reviewer's own files downloading; the list newest upload first. A
reviewer who is also a Journal Manager (Press Manager) got the name box from
"Edit" and removed the file with "Delete"; one who is also a Section Editor
(Series Editor) not on the submission read "You don't currently have access
to that stage of the workflow." in both.

<a id="fn-a25"></a>
**f-a25** — `PKPReviewerReviewStep3Form::execute()` stores the review,
then loops over the MANAGER/SUB_EDITOR stage assignments and reads each
editor with `Repo::user()->get()`, which returns nothing for a disabled
account; the message then has no recipient and the send throws, so the
rest of the loop, the deletion of the reviewer's task and the log entry
never run. The cause is that of
[Submission wizard A34](U21-submission-wizard.md#a34)
([pkp-e2e#1294](https://github.com/pkp/e2e/issues/1294)); the fix
proposed there does not cover this line. Live-probed 2026-12-24 on
`main`, OJS `72ce089930` and OMP `fdaa061ad`, scratch contexts, kept
script `shared/playwright/checks/U28/I1224/i1224.js`, `PART=review`
(OJS three runs, OMP two): assigned in this order, a Journal (Press)
editor, a Section (Series) editor whose account the manager disabled
with "Disable User", and a second Section (Series) editor. "Submit
Review" and "OK": `POST reviewer/saveStep/{id}?step=3` answered 500,
the server log `LogicException: An email must have a "To", "Cc", or
"Bcc" header.`; no notice, both buttons disabled; the first editor got
"Review complete: …", the other two nothing. Accepting the request
(all five runs) sent "Review accepted: …", and declining another (OJS
two runs, OMP two) "Unable to Review", to the two enabled editors
alone. Control, the same submission set-up without the disabled editor
(OJS two runs, OMP two): "4. Completion" opened, both editors got
"Review complete: …", the log had the line and the task went. A
disabled Editor in place of the Section Editor: code only, the same
loop. First seen on OJS `main` 2026-12-23
(`shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/review-submit.js`).
Live-probed 2026-12-29 on this version, two runs per app: the same 500 and
the same effects missing (note td20). Assigned in the order Editor, Section
Editor (disabled), Section Editor, the last got the email in one OMP run,
not in the other nor in either OJS run; with the Editor disabled neither
Section Editor got it.

<a id="fn-a26"></a>
**f-a26** — `PKPReviewerReviewStep3Form::saveReviewForm()` stores the
answers the form posts, one by one, and a checkbox group with no tick posts
none, so the stored one stays (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29
on OJS and OMP, two runs each
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K4/k4.js`):
"Figures" ticked and saved, unticked and saved, reloaded; and unticked and
submitted: ticked each time, on step 3 and in the editor's window.

<a id="fn-a27"></a>
**f-a27** — `reviewAssignment\Collector`'s `isArchived` filter asks for no
completion date and a submission on Copyediting or Production, and does not
look at the cancel (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29 on OJS and
OMP, two runs each
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K1/k1.js`,
part `states`): cancelled after accepting, one submission left in review and
one accepted to Copyediting: the first in no view, the second under
"Archived".

<a id="fn-a28"></a>
**f-a28** — `PKPReviewController::getHistory()` answers with the reviewer's
comments and no review-form response (lib/pkp `8b5600c3fc`). Live-probed
2026-12-29 on OJS and OMP, two runs each
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K5/k5.js`,
part `rounds`).

<a id="fn-a29"></a>
**f-a29** — `PKPReviewController::getHistory()` takes the first
`REVIEW_DECLINE` email of the reviewer on the submission sent on the day of
the decline (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29 on OJS and OMP,
two runs each
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K5/k5.js`,
part `declines`): both windows "First reason: no time.". Declines on two
different days were not driven; by the code each finds its own.

<a id="fn-a30"></a>
**f-a30** — `step3.tpl` gives "Go Back" the address of `?step=2`, a page
load that raised no dialog, not even the browser's. Live-probed 2026-12-29
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K3/k3.js`,
parts `leave` and `goback`), two runs per app: OJS a recommendation and a
review-form answer, OMP a review-form answer; the "2. Guidelines" tab asked
each time.

<a id="fn-a31"></a>
**f-a31** — "Log Response" runs the reviewer's own decline,
`ReviewerAction::confirmReview()`, whose email is logged with the reviewer
as sender. Live-probed 2026-12-29 on OJS and OMP, two runs each
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K5/k5.js`,
part `logged`), recorded by the Journal Manager (Press Manager).

<a id="fn-a32"></a>
**f-a32** — `ResendRequestReviewerForm` sends `ReviewerResendRequest`, which
makes no `ReviewerAccessInvite` (lib/pkp `8b5600c3fc`). Live-probed
2026-12-29 on OJS and OMP, two runs each
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K6/k6.js`,
part `life`): the email's link `reviewer/submission?submissionId=N`, signed
out the Login page; the missing "Send Reminder" on an overdue "Request
Resent" row read in two runs on OJS and one on OMP.

<a id="fn-a33"></a>
**f-a33** — `ReviewerAction::getResponseEmail()` falls back to the contact
only when no editor is assigned; a disabled account counts as one (lib/pkp
`8b5600c3fc`). Live-probed 2026-12-29
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K2/k2.js`):
acceptance on OJS three runs, OMP two; decline on OJS three, OMP two; every
mailbox of the context empty, the contact's too, against the contact's mail
with nobody assigned.

<a id="fn-omp1"></a>
**f-omp1** — No `templates/reviewer/review/step3.tpl` in OMP `079b6c4f8`;
`PKPReviewerReviewStep2Form::fetch()` and `ViewReviewGuidelinesLinkAction::getGuidelines()`
select `internalReviewGuidelines` for the internal stage. The editor-side
half was live-probed 2026-08-29 under the reviewer-assignment feature.
Live-probed 2026-09-04 on a scratch press with both guideline texts set:
the Internal Reviewer's step 2 and step 3 dialog showed the internal text,
the External Reviewer's the external text; the word "Recommendation" was
absent on both stages' step 3.

<a id="fn-omp3"></a>
**f-omp3** — The key `reviewer.submission.reviewFormResponse.form.responseRequired`
is defined in OJS's own `locale/en/locale.po` and not in lib/pkp's, while
`step3.tpl`'s `#reviewStep3MessageBox` uses it on every app; OMP has no
definition, so the key prints wrapped in `##`. Live-probed 2026-09-04 on
OMP with a one-question form: the box read
"##reviewer.submission.reviewFormResponse.form.responseRequired##" over
"Some required fields are not filled in. Please complete them before
submitting your review."; on OJS the same box read "Please fill in
required fields." over the same second line.
Issue report: [docs/issues/U28-OMP3-press-review-form-refusal-raw-key.md](../../../../docs/issues/U28-OMP3-press-review-form-refusal-raw-key.md), filed as [pkp-e2e#601](https://github.com/pkp/e2e/issues/601).

<a id="fn-omp6"></a>
**f-omp6** — `filterByActionRequiredByReviewer` and `filterByActive` ask
that the submission be on the assignment's own stage, `isArchived` that it
be on Copyediting or Production (footnote b), and nothing covers a monograph
on External Review. Live-probed 2026-12-29 on OMP, two runs
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K1/k1.js`,
part `states`; `K5/k5.js`, part `stages`): accepted, with a saved draft, and
never answered; the submit went through, the Series Editor was mailed, the
row appeared.

<a id="fn-omp4"></a>
**f-omp4** — `PKPReviewerHandler::submission()` lists every round the
reviewer is assigned to on the submission and stage except the
submission's last review round (`getLastReviewRoundBySubmissionId`,
which is not stage-aware): once an External Review round exists, the
Internal Review round is no longer the last one, so the internal
reviewer's own round lands in `reviewRoundHistories`. Live-probed
2026-09-04 on a scratch press: the Internal Reviewer's wizard had no box
on steps 2 and 3 while only the internal round existed; after the
section editor recorded "Send to External Review" and added an External
Reviewer, her reloaded wizard showed "Previous Reviews" / "Round 1 Review
Submitted on 2026-09-04" / "Read Round 1 Review", whose window held her
own comments and "Review Submitted On: 2026-09-04"; on the in-page step 4
right after "Submit Review", before any reload, the same line read "Round
1 Review Submitted on " with no date. The External Reviewer, with no
other round, had no box. Live-probed 2026-09-05 on OJS and OMP: a journal
shows the same box to a round-1 reviewer once round 2 opens without them,
so the entry retired into A12 (footnote f-a12).

<a id="fn-ops1"></a>
**f-ops1** — The `reviewAssignments` op and the sidebar's
`$menu['reviewAssignments']` branch key on `ROLE_ID_REVIEWER`, the
permission level, not on an installed group, and OPS's "Create New Role"
form still offers that level; OPS has no `pages/reviewer/` directory and
its dashboard page requests `api/v1/_submissions` for the reviewer view,
which refuses the role. Live-probed 2026-09-05 on a scratch OPS server:
"Scratch Reviewer" · "Reviewer" saved with no stage; the invited user,
after accepting, had the sidebar group, the list page at HTTP 200 with
the heading "undefined (0)" and "Showing 0 to 0 of 0", its data request
answering 401, and the wizard address a bare 404. Live-probed 2026-09-30
on scratch OPS servers, three runs (kept script
`shared/playwright/checks/U28/I30/i30.js`), for a seeded Reviewer-level
role with no stage held alone and beside Author, and for an Author the
manager invited on screen to a role created on screen: signing in on the
server's login page, and typing `dashboard` or `submissions`, ends on
`dashboard/reviewAssignments`; the table reads "No Items" (unchanged 8 s
later, and after a reload) under the "Error" window "The current role
does not have access to this operation." with "OK"; `GET
api/v1/_submissions?offset=0&count=30&page=1&perPage=30` answers 401
while `_submissions/viewsCount?assignedWithRoles[]=4096` answers 200;
and each load logs "TypeError: Cannot read properties of undefined
(reading 'id')" through `console.error` (Vue catches it, so no uncaught
page error). "OK" closes the window and sends nothing. "Filters" opens its
window ("Days since last activity", "Clear Filters", "Apply Filters");
"Apply Filters" refetches, the list request answers 401 again, and the
"Error" window reopens, with no TypeError on the refetch. The sidebar's
"My Assignments as Reviewer" is a link to `#` that expands to no entries.
Beside Author, "My Submissions as Author" and `dashboard/mySubmissions`
("Active submissions (0)") work; `dashboard/editorial` shows the
access-denied page. Controls, three runs each: on OJS and OMP the same
shapes of account, and an installed External Reviewer, land on
`dashboard/reviewAssignments?currentViewId=reviewer-action-required`,
"Action Required by me (0)" with "No Items", its request
`_submissions/reviewerAssignments?actionRequired=true…` answering 200,
the sidebar listing the six views, "Apply Filters" refetching with 200,
and no window and no console error. Not security-shaped: the page shows
nothing and the request is refused.
Live-probed 2026-12-29 on scratch OPS servers of this version, two runs
(`i30.js` and
`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K6/k6.js`,
part `ops`): the role alone and beside Author as above, from the server's
Login page; from the site's Login page, the site's list of servers. Beside
Moderator: the Editor Dashboard, "Assigned to me", the broken page at its
address only. On load the list's request is refused (401) and the console
holds that line alone; the TypeError came after "Filters" › "Apply Filters"
with nothing changed, caught by the page, no request sent and no window.
"Remove Role" on an only role was refused with the sentence quoted; taken
from an Author, the role went and they landed on "Active submissions".
Issue report: [docs/issues/U28-OPS1-ops-reviewer-level-role-lands-on-undefined-list.md](../../../../docs/issues/U28-OPS1-ops-reviewer-level-role-lands-on-undefined-list.md), filed as [pkp-e2e#608](https://github.com/pkp/e2e/issues/608).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "My Assignments as Reviewer" sidebar group and list | backend sidebar → view; `{journal}/dashboard/reviewAssignments?currentViewId=…` | ROUTE-008 (owned by the editorial dashboard) · AFFW-029, 050, 057 · AFFU-197..204 |
| Review wizard | list row action → `{journal}/reviewer/submission/{id}` (`?step=N`) | ROUTE-022, 047, 066 · AFFU-138..142, 209 · VUE-009 |
| Step 1 "1. Request" | wizard tab | AFFU-143..156 · GRID-028 · GRID-063 ("View All Submission Details") |
| Decline Review Request window | step 1 → "Decline Review Request" | AFFU-176..178 · MAIL-037 |
| Step 2 "2. Guidelines" | wizard tab | AFFU-157, 158 |
| Step 3 "3. Download & Review" | wizard tab | AFFU-159..169 · GRID-013, 028 · AFFU-170..175 (review-form elements) |
| "Review Discussions" lists (steps 3 and 4) | wizard | AFFU-165, 180 (the lists are owned by *Tasks & discussions*) |
| Step 4 "4. Completion" | wizard tab | AFFU-179, 180 |
| Previous Reviews box and Round history window | wizard header → "Read Round {N} Review" | AFFU-192..196 · VUE-076 · API-032 (`history` op; owned by *Author response to reviews*) |
| One-click review link | request/reminder email → invitation page → wizard | AFFU-205, 207, 208 · AFFU-206 (owned by *User invitations*) |
| Response emails to editors | on accept / decline | MAIL-036, 037 |
| Review-complete notification and email | on submit | NOTIF-013 · MAIL-035 |
| Log Response (editor's side) | Reviewers panel row menu | API-032 `confirmReview` op (rider) |

## Reference — code anchors

- `lib/pkp/pages/reviewer/PKPReviewerHandler.php` — the wizard's page, step, save, decline ops and the past-round history payload
- `ojs pages/reviewer/ReviewerHandler.php` (adds the OJS step-3 form) · `omp pages/reviewer/ReviewerHandler.php` (constructor and authorize only)
- `lib/pkp/classes/submission/reviewer/form/` — `ReviewerReviewForm`, `PKPReviewerReviewStep1Form`, `PKPReviewerReviewStep2Form`, `PKPReviewerReviewStep3Form`; `ojs classes/submission/reviewer/form/ReviewerReviewStep3Form.php` (recommendation required)
- `lib/pkp/classes/submission/reviewer/ReviewerAction.php` — accept/decline bookkeeping and the response emails
- `lib/pkp/templates/reviewer/review/` — `reviewStepHeader.tpl`, `step1.tpl`, `step2.tpl`, `step3.tpl`, `reviewFormResponse.tpl`, `reviewCompleted.tpl`, `modal/regretMessage.tpl`; `ojs templates/reviewer/review/step3.tpl`, `reviewerRecommendations.tpl`
- `lib/pkp/js/controllers/form/reviewer/ReviewerReviewStep3FormHandler.js`, `lib/pkp/js/pages/reviewer/reviewStep3Required.js`, `ReviewerTabHandler.js` — client-side required rules and tab locking
- `lib/pkp/controllers/modals/submission/ViewSubmissionMetadataHandler.php`, `lib/pkp/templates/controllers/modals/submission/viewSubmissionMetadata.tpl` — "View All Submission Details"
- `lib/pkp/templates/controllers/grid/users/reviewer/readReview.tpl`, `lib/pkp/controllers/grid/users/reviewer/ReviewerGridCellProvider.php` — the editor's window and row status
- `lib/pkp/classes/security/authorization/internal/ReviewAssignmentAccessPolicy.php`, `SubmissionFileAssignedReviewerAccessPolicy.php` — who reaches the wizard and its files
- `lib/pkp/pages/dashboard/PKPDashboardHandler.php` (`reviewAssignments`), `lib/pkp/classes/submission/Repository.php::getDashboardViews()`, `lib/pkp/classes/submission/reviewAssignment/Collector.php` — the list and its views
- lib/ui-library `pages/dashboard/components/DashboardTable/DashboardCellReviewAssignment*.vue`, `composables/useDashboardConfigEditorialActivity.js` — the list's cells
- lib/ui-library `pages/reviewerSubmission/` — `ReviewerSubmissionPage.vue`, `RoundHistoryModal.vue`, `roundHistoryModalStore.js`; `lib/pkp/api/v1/reviews/PKPReviewController.php::getHistory()`
- `lib/pkp/classes/invitation/invitations/reviewerAccess/` — `ReviewerAccessInvite.php`, `handlers/ReviewerAccessInviteRedirectController.php`; `lib/pkp/classes/mail/traits/OneClickReviewerAccess.php`; `lib/pkp/classes/submission/action/EditorAction.php::createMail()`
- `lib/pkp/classes/migration/upgrade/v3_5_0/I9197_MigrateAccessKeys.php` — the 3.4 one-click keys carried across the upgrade
- `lib/pkp/classes/mail/mailables/ReviewConfirm.php`, `ReviewDecline.php`, `ReviewCompleteNotifyEditors.php`
