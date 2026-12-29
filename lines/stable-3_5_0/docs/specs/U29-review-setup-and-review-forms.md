---
name: review-setup-and-review-forms
status: verified
---

# Review setup & review forms {OJS OMP}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A Journal Manager decides how peer review runs before any reviewer is
invited. Everything for that sits on one screen, Settings › Workflow › Review,
in three side tabs: "Setup" (the default review mode, what reviewers may
access, the default deadlines, the minimum number of reviews, and the clocks
of the automatic reminder emails), "Reviewer Guidance" (the guidelines and
the competing-interests policy reviewers read) and "Review Forms" (structured
questionnaires a reviewer fills in instead of two free-text boxes). None of
it is visible to a reviewer directly: each setting takes effect on the
editor's Reviewers panel
([→ reviewer assignment & management](U27-reviewer-assignment-and-management.md#search))
or in the reviewer's wizard
([→ reviewer's review](U28-reviewers-review.md#wizard)), and this spec says
which setting lands where. The wizard itself, the request emails and the
editor's windows stay with their own specs. <sup>a</sup> <sup>td1</sup>

The recommendations a reviewer picks from on a journal are not set up here
or anywhere else: they are a fixed list (Rule 17).

OPS does not install a review stage, so its Workflow Settings screen has no
"Review" tab: a Preprint Server Manager sees "Submission", "Preprint Server
Library" and "Emails" only, and nothing in this spec has a screen on a
preprint server (scenario 11). <sup>b</sup> <sup>td1</sup>

On a press the "Review" tab has the same three side tabs. Its "Reviewer
Guidance" tab carries two guideline boxes, one per review stage, and a few
labels are worded differently [OMP2](#omp2). <sup>b</sup>

## Actors & permissions

**Terms used below.** The **manager roles** are the roles at the Journal
Manager permission level whose role settings allow access to the journal's
settings
([→ who opens the Settings pages](U07-journal-identity-and-about-pages.md#settings-access)):
on the seeded journals and presses the Journal Manager, the Editor and the
Production Editor. A **form in use** is a review form that at least one
review request carries (a declined request does not count, a cancelled one
does; Rule 12). <sup>c</sup> <sup>td2</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open Settings › Workflow › Review** (all its side tabs) | • Manager roles: the sidebar's "Settings" is a collapsed group; opened, it lists "Workflow", which leads there<br>• Site Administrator: on a journal always, the same way when they hold any role there, by the typed address alone when they hold none (the pages then have no side menu); on a press only with a manager-level role held there ([→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1)). "The Site Administrator" in the rows below is one who can open the screen<br>• Section Editor, Assistant, Reviewer, Author: the sidebar has no "Settings" group, and the typed address lands on a page reading "The current role does not have access to this operation."<br>• Reader: the sidebar has no "Settings" group (it offers "New Submission", also while submissions are disabled: [→ Submission wizard](U21-submission-wizard.md), Rule 2); the typed address lands on the same page <sup>c</sup> <sup>td2</sup> |
| **Save "Setup" and "Reviewer Guidance"** | • Manager roles and the Site Administrator: the tab's "Save" <sup>c</sup> |
| **Create, edit, copy, preview, order, activate and deactivate review forms** | • Manager roles and the Site Administrator. "Edit" and "Delete" are offered only on a form not in use (Rule 12); "Copy", "Preview" and the "Active" tick are offered on every form <sup>c</sup> |
| **Add, edit, delete and order a form's items** | • Manager roles and the Site Administrator, only while the form is not in use (Rule 12): the "Form Items" tab is greyed out for a form in use <sup>c</sup> |

## Fields & validation

**"Setup" tab.** One form with "Save" at the bottom. The boxes below are
the form's, in screen order. <sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Default Review Mode" | yes (one is always selected) | Radio: "Anonymous Reviewer/Anonymous Author" (the install default), "Anonymous Reviewer/Disclosed Author", "Open". Effect: Rule 3 |
| "Restrict File Access" (no help text) — box "Reviewers will not be given access to the submission file until they have agreed to review it." (on a press "Reviewers will have access to the submission file only after agreeing to review it." [OMP2](#omp2)) | no | Off by default. Effect: Rule 5 |
| "One-click Reviewer Access" (help "Reviewers can be sent a secure link in the email invitation, which will log them in automatically when they click the link.") — box "Include a secure link in the email invitation to reviewers." | no | Off by default. Effect: Rule 5 |
| "Reviewer Suggestion at Submission" (help "Author can suggest several potential reviewers before completing the submission which can streamline the review process and provide valuable input for editorial team.") — box "Allow authors to suggest potential reviewers at submission process" | no | Off by default. Effect: Rule 6 |
| "Default Response Deadline" (help "Number of weeks to accept or decline a review request.") | no | A whole number of weeks, 0 or more; the install default is 4. Letters or a decimal are refused with "This is not a valid integer."; a negative number with "This must be at least 0.". An emptied box is accepted, comes back blank after a reload and behaves like 0 (Rule 7). There is no upper limit, and a very large number stops "Add Reviewer" from opening ⚠ [A25](#a25). Effect: Rule 7 |
| "Default Completion Deadline" (help "Weeks allowed to complete the review"; on a press "Weeks allowed for review completion" [OMP2](#omp2)) | no | As above; install default 4. Effect: Rule 7 |
| "Minimum Confirmed Reviews Required" (help "Minimum number of confirmed reviews required for a submission") | no | A whole number, 0 or more; install default 0. The same refusals as the deadlines; an emptied box comes back as "0". Effect: Rule 8 |
| "Set Reminders for Review" (help "Send an email reminder before or after for review request response (if reviewer has not responded to review request yet) or review submission (if reviewer has not submitted review yet)") — four sliders: "Review Request Response - Before Due Date", "Review Request Response - After Due Date", "Review Submission - Before Due Date", "Review Submission - After Due Date" | no | Each slider runs between its end labels "None" and "14". It is set by dragging (after a few drags the handle can stop following the mouse ⚠ [A24](#a24)), by a click on the track or by the keyboard: an arrow key, Page Up and Page Down each move it one day per press, Home goes to "None" and End to 14. A box beside the slider reads the value back: "No reminder set" at 0, otherwise "{n} days before due date" / "{n} days after due date" ("1 days" at 1; there is no singular). The box only shows the value: a number cannot be typed. The install default is "No reminder set" on all four. <sup>td4</sup> Effect: Rule 9 |

**"Reviewer Guidance" tab.** One form with "Save". Every text box here is a
rich-text box. With more than one form language the form shows a language
switch at its top ("French" beside "English"), which opens a second box
beside each (Rule 16a), and each box carries a globe icon at its foot:
pointing at it shows "{n}/2 languages completed". One "Save" saves both
languages (the seeded journals have English only). No box carries help
text. <sup>e</sup> <sup>td9</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| {OMP} "Internal Review Guidelines" | no | Empty by default. Shown to Internal Reviewers on their wizard's step 2 and 3 (Rule 10). Its toolbar has no quote or list buttons, unlike the two boxes under it ⚠ [OMP3](#omp3) |
| "Review Guidelines" (on a press "External Review Guidelines") | no | Empty by default. Shown to reviewers on the wizard's step 2 and 3 (Rule 10) |
| "Competing Interests" | no | Empty by default. Set, the wizard's step 1 asks the reviewer to declare competing interests (Rule 10) |
| Box "Present a link to how to ensure all files are anonymized during upload" | no | Off by default. The words "how to ensure all files are anonymized" inside the sentence are a button that opens a window "How to ensure all files are anonymized" with the instructions, closed with "Close" (there is no "OK"); pressing the words does not tick the box. Effect: Rule 11 |

**"Review Forms" tab.** A list titled "Review Forms" with "Create Review
Form" above it ("Order" joins it once the list has two forms) and the
columns "Title", "In Review", "Completed" and "Active"; "No Items" while
the journal has none. The tick boxes under "Active" have no name for a
screen reader ⚠ [A26](#a26). The windows opened from it are headed "Create Review
Form", "Edit" (a form's and an item's edit window alike), "Preview" and
"Create New Item". A refused save leaves the window open: an empty "Title"
or an unchosen "Item type" shows "This field is required." under the box,
while an empty "Item" with a type chosen shows the page notice "A
question is required for the form item. (English)" at the top of the
page, outside the window, and nothing under the box: <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Create Review Form" window (and the "Review Form" tab of a form's "Edit" window): "Title" | yes | Text, one box per form language. Refused empty |
| Same window: "Description and Instructions" | no | Rich text, one box per form language. Shown to the reviewer above the questions and in the preview |
| "Create New Item" window (and an item's "Edit" window): "Item" | yes | Rich text, per form language: the question the reviewer answers. Refused empty, by the notice quoted above the table |
| Same window: "Description" | no | Rich text, per form language: help shown under the question |
| Same window: box "Reviewers required to complete item" | no | Off by default. On, the reviewer cannot submit the review with the item unanswered (Rule 15) |
| Same window: box "Included in message to author" | no | On by default. Off, the item and its answer are left out of what the author gets to read (Rule 15) |
| Same window: "Item type" | yes | A list: "Choose item type" (preselected, the empty choice), "Single word text box", "Single line text box", "Extended text box", "Checkboxes (you can choose one or more)", "Radio buttons (you can only choose one)", "Drop-down box". Saved with "Choose item type" still selected, the window is refused |
| Same window: "Response Options" list with an "Add Item" link (no column heading) | no | Each row is one answer the reviewer can pick, per form language. "Add Item" is offered whatever the type, even before one is chosen: it adds an editable row at the bottom, one text box at a time, and fixes the previous row. Changing "Item type" shows no warning and the rows stay listed. Saved with a choice type, the item keeps its rows, except rows added before a save refused for an empty "Item": the next save stores none of them ⚠ [A17](#a17). Saved with a text type, the rows are dropped ⚠ [A5](#a5). A choice type saved with no row at all is accepted, and so is a row added and left empty [A16](#a16) (Rule 14). What a second form language does to the rows: Rules 16b, 16d. Each row carries a red "×" at its right: pressing it fades the row out, with no question, and the row is gone from the list about half a second later; "Save" then stores the rows left (what the downloaded review files then say of the reviewers' answers: Rule 14b). "Save" pressed before the row has gone still stores a row added or retyped in the same window ⚠ [A23](#a23) |

## Rules & state

<a id="screen"></a>
1. **The screen.** Settings › Workflow (page heading "Workflow Settings")
   has a "Review" tab between "Submission" and "Publisher Library" (on a
   press "Press Library" [OMP2](#omp2)), which "Emails" follows as the last
   tab. Its side tabs are "Setup", "Reviewer Guidance" and "Review Forms",
   on a journal and a press alike. Pressing a tab or a side tab changes the
   page address. <sup>a</sup> <sup>td1</sup>
   - 1a. **A reload.** A reload after pressing "Review" alone keeps
     "Review" › "Setup" open. A reload right after pressing a side tab of
     "Submission" keeps that side tab open; for a reload after another
     tab and back, see
     [→ Submission intake configuration](U58-submission-intake-configuration.md),
     Rule 1b.
     A reload after pressing a side tab of "Review", "Setup" included,
     lands on "Submission" › "Disable Submissions" instead; pressing
     "Review" then shows the side tab that was open ⚠ [A4](#a4).
   - 1b. **Coming back to "Review".** Pressing "Submission" and then
     "Review" again shows the side tab last open under "Review", but the
     address is back to the one "Review" alone gives, so a reload opens
     "Review" › "Setup".
   - 1c. **The browser's Back.** Each tab or side tab pressed adds a step
     for the browser's Back, but going back changes the page address without
     opening the tab it names, or opens another side tab than the one it
     names ⚠ [A27](#a27).

2. **Saving "Setup" and "Reviewer Guidance".** "Save" writes the whole form
   at once. A successful save shows no page notice: "Saving" then "Saved"
   appear beside the button, and "Saved" is gone after about five seconds.
   A refused box shows its reason in a red badge under the box; beside
   "Save" at the foot of the form, "Please correct one error." (or "Please
   correct {n} errors.") and a button "Jump to next error" appear; a page
   notice reads "The form was not saved because 1 error(s) were
   encountered. Please correct these errors and try again."; and nothing on
   the form is saved, not even the boxes that passed. Neither form sends an
   email. <sup>d</sup>
   - 2a. **After a refusal**, "Save" is greyed out. Each refused box loses
         its reason, and the error count drops, at the first change to it,
         and "Save" can be pressed again once the last of them has been
         changed. Changing a box that was not refused does not help. Another
         bad value gives "Save" back too, and the next save is refused
         again. <sup>td5</sup>
   - 2b. **Unsaved edits** on either form stay, with no warning, through
     another side tab and back, and through another top tab and back to
     "Review". A reload, or leaving by a sidebar entry such as
     "Distribution", drops them, again with no warning: the page opened
     again shows the saved values. <sup>d</sup>

<a id="review-mode"></a>
3. **"Default Review Mode"** is what the editor's Add Reviewer window
   preselects as "Review Type" on every new request ([→ finding a
   reviewer](U27-reviewer-assignment-and-management.md#search)). Changing
   it later changes the preselection only: requests already made keep the
   type they were made with. The type is what the reviewer reads on the
   wizard's step 1 ([→ step 1](U28-reviewers-review.md#step-1)). <sup>d</sup>

4. **No setting makes reviews public.** "Setup" has no box about showing
   reviewer comments to the journal's readers, and neither the Add Reviewer
   window nor a request's "Edit" window has one. <sup>d</sup>
   <sup>td3</sup>

<a id="access"></a>
5. **Reviewer access.** "Restrict File Access" on: a reviewer sees the
   files for review only after accepting the request (the wizard's step 3
   instead of step 1). "One-click Reviewer Access" on: every new request
   and every reminder, an editor's or an automatic one (Rule 9), carries a
   personal link that needs no sign-in. The letters of "Resend Review
   Request" (⚠ [→ Reviewer's review A32](U28-reviewers-review.md#a32)) and
   "Reinstate Reviewer" and the notice of a changed assignment give the
   plain address instead, where a signed-out reviewer has to log in. Both
   effects are the reviewer's-review spec's ([→ one-click
   access](U28-reviewers-review.md#one-click)). <sup>d</sup>

6. **"Reviewer Suggestion at Submission"** on: the submission wizard gains
   the step "Reviewer Suggestions", between "For the Editors" and "Review",
   where the author names potential reviewers (*Submission wizard*); how the
   editors then see the suggestions belongs to *Reviewer suggestions*. Off
   (the default), the step is absent. Turned off again, it also hides the
   suggestions already made: a draft that holds one has no "Reviewer
   Suggestions" step and nothing about it on "Review", and the editors lose
   the panel "Reviewers Suggested by Author" and the list of suggestions in
   "Add Reviewer". <sup>d</sup>

<a id="deadlines"></a>
7. **The default deadlines.** When an editor opens Add Reviewer, "Response
   Due Date" is preset to today plus "Default Response Deadline" weeks and
   "Review Due Date" to today plus "Default Completion Deadline" weeks; the
   editor can change both before sending
   ([→ deadlines](U27-reviewer-assignment-and-management.md#due-dates)).
   A deadline saved as 0 or left empty is not "no deadline": Add Reviewer
   then presets three weeks for the response and four for the review
   ⚠ [A3](#a3). "Resend Review Request" on a declined row proposes the same
   two dates, counted from today. Requests already sent keep their dates.
   <sup>h</sup>

8. **"Minimum Confirmed Reviews Required"** above 0 adds a first line to the
   round status on the review stage: "Minimum number of confirmed reviews
   required: {N}." At 0 nothing is required and no such line appears. A
   review counts as confirmed once the editor has pressed "Confirm" in its
   Read Review window (the row then reads "Complete") or thanked the
   reviewer; an accepted, submitted or viewed review does not count. A
   request with no submitted review counts too once an editor has confirmed
   it ([→ confirming a request with no
   review](U27-reviewer-assignment-and-management.md#submit-for-reviewer)),
   except one the reviewer had declined: its row keeps reading "Request
   Declined" and the box does not change. <sup>d</sup> <sup>td6</sup>
   - 8a. **Below the minimum**, the round's own line stays under the first
     one ("Waiting for reviewers to be assigned." while nobody is). It is
     missing once the round has reviewers and none of their reviews is still
     awaited or waiting to be confirmed, because each is confirmed or its
     reviewer has declined: the first line then stands alone.
   - 8b. **Once that many are confirmed**, the first line stays and the line
     under it becomes "Minimum required number of reviews have been
     confirmed. A decision is needed." ([→ the round status
     box](U26-review-stage-and-rounds.md#round-status)).
   - 8c. **Revisions requested, or a newer round.** After "Request
     Revisions" the box reads the first line and "Revisions have been
     requested.", minimum met or not. A round that is no longer the latest
     reads "The submission has been advanced to the next round of review",
     with no minimum line.
   - 8d. **Deciding below the minimum.** While fewer reviews are confirmed,
     "Request Revisions", "Accept Submission" and "Create New Review Round"
     first open a window "Proceed Without Minimum Confirmed Reviews?"
     reading "The minimum number of confirmed reviews has not been met. Do
     you still want to proceed with this editorial decision?". "Yes,
     Continue" goes on to the decision; "Cancel" stays on the submission,
     with nothing recorded. "Decline Submission" and {OMP} "Send to External
     Review" do not ask, and no button asks once the minimum is met. The
     decisions themselves are *Editorial decision recording*'s.

<a id="reminders"></a>
9. **The automatic reminder clocks.** Once a day the install looks at every
   review request that is still open (sent, not declined, not cancelled, not
   yet submitted) in the latest round of a submission still in that review
   stage, revisions requested or not, and sends the reviewer a reminder
   email when one of the four sliders says so. {OMP} An Internal Reviewer's
   open request is no longer reminded once the submission has moved on to
   external review. A slider at "No reminder set" never sends. <sup>i</sup>
   <sup>i2</sup>
   - 9a. **Before the reviewer has answered**, the two "Review Request
     Response" sliders count against the request's response due date:
     "Before Due Date" sends once when today is within that many days
     before the due date and the reviewer has not been reminded yet;
     "After Due Date" sends once when the due date is at least that many
     days past. The email is "Review Response Overdue (Automated)"
     (subject "Will you be able to review this for us?"; on a press
     "Manuscript Review Request" [OMP2](#omp2)). <sup>i</sup>
   - 9b. **After the reviewer has accepted**, the two "Review Submission"
     sliders count the same way against the review due date, and the email
     is "Review Reminder (Automated)" (subject "A reminder to please
     complete your review"). <sup>i</sup>
   - 9c. Each reminder, automatic or the editor's own "Send Reminder",
     stamps the assignment's "Reminder" date
     ([→ reminders](U27-reviewer-assignment-and-management.md#reminders))
     and an automatic one writes "An automatic reminder email was sent to to
     {reviewer} regarding their review assignment" ("to" twice) to the
     activity log. <sup>td7</sup> The
     reviewer's acceptance clears that date, which is what lets the
     submission-side clock start afresh.
   - 9d. An "After Due Date" reminder is sent only to a reviewer already
     reminded before the due date. "Send Reminder" shows only on a row
     reading "Overdue", so a reminder sent by hand is dated on or after the
     due date and no "After Due Date" email follows it, unless the editor
     then moves the due date later in "Edit" and the new date passes. With
     "Before Due Date" at "No reminder set" the "After Due Date" slider
     otherwise never sends ⚠ [A1](#a1). <sup>f-a1</sup>
   - 9e. Both emails are templates the manager can edit on the "Manage
     Emails" page, reached from the "Add and edit templates" link on
     Settings › Workflow › "Emails" (*Emails management*); they are sent
     from the journal's principal contact. On the test installs the daily
     clock is switched off (Settings). <sup>i</sup>

<a id="guidance"></a>
10. **Guidance texts.** "Review Guidelines" set: the reviewer wizard's step
    2 shows "Reviewer Guidelines" and then the text, and step 3 gains a
    "Reviewer Guidelines" block whose link "Review Guidelines" opens the
    text in a window closed with "OK". Left empty, step 2 reads "This
    publisher has not set any reviewer guidelines." and step 3 has no such
    block. On a press an Internal Reviewer reads the "Internal Review
    Guidelines" text and an External Reviewer the "External Review
    Guidelines" text, both under the wizard's "Reviewer Guidelines" heading
    and its "Review Guidelines" window [OMP2](#omp2). "Competing Interests"
    set: step 1 shows a "Competing Interests" block reading "This publisher
    has a policy for disclosure of potential competing interests from its
    reviewers. Please take a moment to review this policy.", a link
    "Competing Interests" that opens the typed text in a window closed with
    "OK", and the choices "I do not have any competing interests"
    (preselected) and "I may have competing interests (Specify below)"; the
    text itself is not printed on the step. Empty: the block is absent. On a
    press the one "Competing Interests" text reaches Internal and External
    Reviewers alike. The wizard's rendering is [→ step
    1](U28-reviewers-review.md#step-1). <sup>e</sup>
    - 10a. **Lists, quotes and paragraphs.** Step 2 shows a list or a quote
      of the guidelines as plain lines, with no space between paragraphs ⚠
      [A28](#a28).

11. **The anonymizing link.** With "Present a link to how to ensure all
    files are anonymized during upload" on, these windows show a link "How
    to ensure all files are anonymized", which opens the same instructions
    the settings box links to, here with "OK" and "Cancel" (*Submission
    files*): <sup>e</sup>
    - "Upload Submission File" on the Submission stage and "Upload Review
      File" on the Review stage;
    - the Author's "Upload Review File", once revisions are requested;
    - "Upload a Discussion File", in a discussion of either stage;
    - the reviewer's own "Upload File" on the wizard's step 3.

    The author's submission wizard and the file lists of Copyediting and
    Production have no such link. With the box off, the upload windows of
    both stages have none either.

<a id="forms"></a>
12. **A review form's life.** "Create Review Form" saves a new form as
    inactive, at the bottom of the list, with no items. Only an **active**
    form (the "Active" tick) is offered to editors. While the journal has at
    least one active form, Add Reviewer and the "Edit" window of a review
    still in progress show a "Review Form" list whose first entry is "None /
    Free Form Review" (the assignment's own form selected); with no active
    form those windows have no "Review Form" list at all, and a completed
    review's "Edit" window never has one. A journal section's "Review Form"
    list (*Sections*) offers the active forms the same way. The list's "In
    Review" column counts the assignments carrying the form whose review is
    not yet submitted, "Completed" those submitted. A declined request
    counts in neither ⚠ [A8](#a8); a cancelled one goes on counting in "In
    Review" ⚠ [A29](#a29). A form with both at 0 is **not in use**: its row
    offers "Edit", "Copy", "Preview" and "Delete". A **form in use** offers
    "Copy" and "Preview" only; its window opens on "Preview Form" with the
    "Review Form" and "Form Items" tabs greyed out, so an up-to-date list
    offers no way to change a form its reviewers already have (an outdated
    one does: Rule 12e). The "Active" tick still toggles on a form in use,
    and the confirmation says the opposite ⚠ [A2](#a2). <sup>f</sup>
    - 12a. **Activate / deactivate.** Ticking "Active" opens a window
      "Confirm" asking "Are you sure you wish to activate this review form?
      Once it's assigned to a review you will no longer be able to
      deactivate it." (asked even on a form assignments already carry);
      unticking asks "Are you sure you wish to deactivate this review form?
      It will no longer be available for new review assignments.". "OK"
      applies it with the notice "Your changes have been saved.", "Cancel"
      leaves the tick as it was. A deactivated form leaves the editors'
      lists at once; assignments already carrying it keep it, and their
      reviewers still see the form on the wizard's step 3, but the
      reviewer row's "Edit" window no longer shows the form it carries and
      its "OK" detaches it ⚠ [A9](#a9). With no other form active that
      window has no "Review Form" list at all, and "OK" detaches the form
      all the same. A completed review keeps its form.
    - 12b. **Copy** asks, in the same "Confirm" window, "Are you sure you
      wish to create a copy of this review form?" and adds an inactive
      form at the bottom of the list with the same title (no suffix), the
      same description and the items in their current order, with "Edit"
      and "Delete" offered again. It is the only way to change a form in
      use: copy it, edit the copy, activate the copy.
    - 12c. **Delete** asks, in the same window, "Are you sure you wish to
      delete this review form?" and removes the form with its items. It is
      offered on a form not in use only.
    - 12d. **Order.** "Order" above the list switches to ordering mode:
      rows are dragged, then "Done" (under the rows) keeps the new order
      with no notice and "Cancel ordering" restores the old. "Order" and
      "Create Review Form" stay above the list meanwhile. The order is the
      order of the editors' "Review Form" lists.
    - 12e. **A list or window opened before the change.** "Review Forms"
      does not follow what others do while it is open. When a request has
      taken a form since the list or the form's "Edit" window was opened,
      "Save" on the "Review Form" tab still stores a new "Title" or
      "Description and Instructions": "Your changes have been saved." shows,
      and the reviewer reads the new title. Deleting that form or adding an
      item to it fails without saying why, and so do "Edit", "Copy",
      "Delete" and unticking "Active" on a form another manager has deleted
      since ⚠ [A30](#a30).

<a id="edit-window"></a>
13. **The form's window** (row "Edit"; headed "Edit") has three tabs:
    "Review Form" (the title and description form with "Save"), "Form
    Items" (the items list) and "Preview Form" (the form as a reviewer will
    see it: title, description, then every item in order; a required item
    carries "*" right after its question, an item's description sits
    between that mark and the answer control, and the controls can be
    typed into, though nothing is sent). Saving on "Review Form" closes
    the window and shows the page notice "Your changes have been saved.",
    with the list behind updated. When another manager has created a form
    since "Review Forms" was opened, the save is stored but the page then
    breaks without a message: the arrow before every form listed no
    longer opens its "Edit", "Copy", "Preview" and "Delete", and the
    other manager's form is not listed, until the page is reloaded or a
    new form is saved through "Create Review Form" on it (pressing
    another side tab and coming back does not help) ⚠ [A21](#a21). Once
    the window has closed, by "Close", Escape or "Save", the row's "Edit"
    opens it again. Row "Preview" opens the same window headed "Preview"
    on "Preview Form"; on a form in use the two other tabs are greyed out
    and pressing them does nothing (Rule 12). <sup>f</sup>
    - 13a. **Unsaved changes.** A "Title" changed on "Review Form" and not
      saved, left by pressing "Form Items", "Preview Form" or the window's
      "Close", raises the browser's question "The data on this form has
      changed. Do you wish to continue without saving?". Declining it keeps
      "Review Form" open with the changed "Title". Going on from "Close"
      closes the window. Going on from "Form Items" or "Preview Form" opens
      that tab, but the window still counts the change: its "Close" then
      asks the same question a second time ⚠ [A19](#a19), unless "Review
      Form" was pressed first: it shows the saved title, and "Close" then
      asks nothing. "Cancel" (a link beside "Save") closes the window
      without asking, changed or not. In every case nothing is saved: the
      list and the reopened form keep the saved title.
    - 13b. **A changed "Description and Instructions"** does not count as a
      change: when nothing else was changed, "Close" and "Form Items" drop
      it and ask nothing ⚠ [A20](#a20).
    - 13c. **Escape** closes the window too, asking the same question first
      when the "Title" was changed, but only with the focus elsewhere in the
      window (the window's heading clicked, for one). Pressed while the
      cursor is in a "Title" box, of either form language (Rule 16) and on a
      one-language form too, or in "Description and Instructions", changed
      or not, Escape does nothing: no question, and the window stays open.
    - 13d. **The "Create Review Form" window** with a "Title" typed asks the
      same question at "Close" and at Escape, and not at "Cancel".
    - 13e. **Leaving the page.** Reloading the page, or leaving it for
      another address, with the window open and the "Title" changed raises
      the browser's own leave-page question; going on leaves the page, with
      nothing saved.

<a id="items"></a>
14. **Items.** "Form Items" lists the items in order under the column "Item"
    with "Create New Item" above ("Order" joins it once the list has two
    items) and "No Items" while empty. Each row offers "Edit" (the item
    window again, headed "Edit") and "Delete", which asks "Confirm delete of
    a published form item..." in a "Confirm" window; "OK" removes the item
    with no notice. The item window is Fields; a saved item closes the
    window with the notice "Your changes have been saved." and lands at the
    bottom, and "Order" reorders items as Rule 12d does forms. The three
    choice types keep the "Response Options" rows as the choices the
    reviewer sees. A "Drop-down box", "Radio buttons" or "Checkboxes" item
    saved with no row is accepted: "Save" closes the window with "Your
    changes have been saved.", nothing warns, and the item reopens with "No
    Items" under "Response Options"; the reviewer then has nothing to pick ⚠
    [A16](#a16). A row added with "Add Item" and left empty is saved in the
    same way, as an option with no words beside its button. Of the text
    types, in the preview and on the wizard's step 3, "Single word text box"
    shows a short one-line box, about a quarter as wide as the full-width
    one-line box of "Single line text box", and "Extended text box" a box of
    four lines. Changing a choice item to a text type raises no warning, and
    "Save" then deletes its "Response Options" ⚠ [A5](#a5). <sup>f</sup>
    - 14a. **Leaving an item window unsaved.** A new item's window left
      by its "Close" after "Item type" was changed raises the same
      browser question as the form's window (Rule 13a); going on closes
      it. An item's "Edit" window left by "Close" after one of its saved
      "Response Options" rows was removed with the red "×" asks the same. A
      row fixed or retyped and a box ticked or unticked count as well, on a
      new item and a saved one alike. "Cancel" closes either window with no
      question, whatever was typed, chosen or removed. Text typed into
      "Item" or "Description", or into a "Response Options" row not yet
      fixed, does not count as a change: "Close" then asks nothing either
      [A20](#a20). In every case nothing is saved: "Form Items" lists no new
      item, and the edited item reopens as it was.
    - 14b. **A deleted row and the answers.** The reviewer picks from the
      rows an item has left. On a "Radio buttons" or "Checkboxes" item that
      lost one row, not its last, the files of "Download Review Form" ([→
      downloading a
      review](U27-reviewer-assignment-and-management.md#read-review), Rule
      15 there) give other answers than the reviewer gave, in the PDF and
      the XML alike: a pick on the row right after the deleted one reads as
      nothing, and a pick on any later row reads as the row above it. The
      PDF lists the rows left with the wrong one marked, the XML gives the
      wrong row's words. A "Drop-down box" item that lost a row reads right
      in both ⚠ [A22](#a22). Everywhere else the reviewer's answer reads
      right, on a form in one language (in two: Rule 16d): in the [→ Read
      Review window](U27-reviewer-assignment-and-management.md#read-review)
      the download starts from, on the reviewer's own pages, in the author's
      "Read Review" and in the reviews quoted in a decision email.
      <sup>f-a22</sup> <sup>td8</sup>

15. **What an item does for the reviewer.** The wizard's step 3 shows the
    form's title, description and items instead of its two free-text boxes
    ([→ step 3](U28-reviewers-review.md#step-3)). "Reviewers required to
    complete item" makes the item one the reviewer must answer: "Submit
    Review" and its "Are you sure you want to submit this review?"
    confirmation still run, then step 3 stays with the messages of [→ saving
    and submitting](U28-reviewers-review.md#save-submit). A required choice
    item with no "Response Options" can never be answered, nor the review
    submitted [A16](#a16); on "Radio buttons" and "Checkboxes" the refusal's
    message goes after a few seconds and marks no question. "Included in
    message to author" unticked keeps the item and its answer out of
    everything the author is given: the reviews an editor copies into a
    decision email (*Editorial decision recording*) and the author's own
    reading of an open review ([→ reading reviews as the
    author](U26-review-stage-and-rounds.md#author-read-review)); the editor
    still reads it in full. <sup>f</sup>

16. **Languages.** A journal with more than one form language gives every
    multilingual box in this spec a version per language. The seeded
    journals have one form language, so every box appears once (Settings).
    The rules below say "French" for the second language. <sup>e</sup>
    <sup>td9</sup>
    - 16a. **On "Reviewer Guidance"** the switch at the top ("French" beside
      "English") opens a second box, headed "French", to the right of each
      box; pressing it again hides them. When the manager's own screens are
      in French, both boxes are open from the start.
    - 16b. **In the "Review Forms" windows** the French box opens under the
      main-language box only while that box is focused. A text box shows a
      grey "French" inside it while empty; a rich-text box has "French"
      above it. A "Response Options" row just added by "Add Item" has the
      main-language box alone: its French box opens once the row is fixed
      and its text is pressed.
    - 16c. **What the reviewer reads.** Each guidance text shows in the
      reviewer's interface language, else in the journal's main language,
      else in whichever language is filled: with only the French guidelines
      and policy written, a reviewer working in English reads them in
      French, on steps 1, 2 and 3. A review form's title, its "Description
      and Instructions", its questions and their help show in the reviewer's
      language too, and one with no French text shows in the main language.
    - 16d. **A form's "Response Options"** follow the reviewer's language
      only as a whole list. A question none of whose options has French
      shows them all in the main language. Where some have it, a reviewer
      whose screens are in French is offered only those, and on "Radio
      buttons" and "Checkboxes" the answer given can be read as another one
      ⚠ [A31](#a31). An option added with French on and typed in the main
      language alone shows that reviewer no words ⚠ [A32](#a32).

<a id="recommendations"></a>
17. **Reviewer recommendations are a fixed list {OJS}.** The
    "Recommendation" list a reviewer picks from on the wizard's step 3
    ([→ step 3](U28-reviewers-review.md#step-3)) offers the same six on
    every journal, in this order: "Accept Submission", "Revisions
    Required", "Resubmit for Review", "Resubmit Elsewhere", "Decline
    Submission" and "See Comments". No settings screen adds, renames,
    reorders or switches off one of them, for a manager role or the Site
    Administrator alike. A press asks its reviewers for no recommendation
    ([→ reviewer's review OMP1](U28-reviewers-review.md#omp1)).
    <sup>g</sup> <sup>td10</sup>

18. **The editor's choice {OJS}.** The editor's Read Review window offers
    the same six under its own "Recommendation", preset to the reviewer's:
    another one picked there and saved with "Confirm" replaces the
    recommendation the review had
    ([→ what an editor can change](U27-reviewer-assignment-and-management.md#modify-review)).
    <sup>g</sup> <sup>td10</sup>

## Side effects

- **Saving "Setup" or "Reviewer Guidance"**: the journal's settings change;
  the form's own "Saved" is the only notice (Rule 2); no email.
  <sup>d</sup>
- **The automatic reminder** (Rule 9): one email to the reviewer per
  trigger, from the principal contact, with a one-click link when Rule 5's
  box is on; the assignment's "Reminder" date; an activity-log row "An
  automatic reminder email was sent to to {reviewer} regarding their review
  assignment"; the email is also logged on the submission. <sup>i</sup>
  <sup>td7</sup>
- **Review form actions** (create, save, copy, activate, deactivate and
  delete a form; create and save an item): the page notice "Your changes
  have been saved." and the list redrawn; deleting an item and ordering's
  "Done" redraw with no notice; nothing is emailed. Deleting a form is
  silent towards assignments: it is offered
  only when none carries it. <sup>f</sup>

## Settings that modify behavior

The tabs of this spec are themselves the settings other review features
read; the list below is what changes *these* screens.

- **The app's review stages.** OPS has none, so the "Review" tab is absent
  (the absence paragraph). A press has two, which is why "Reviewer
  Guidance" carries two guideline boxes [OMP2](#omp2).
- **Form languages** (Settings › Website › Setup › Languages, the "Forms"
  column; *Languages & locales*): a second form language adds a language
  switch at the top of the "Reviewer Guidance" form and a twin under each
  "Review Forms" box (Rule 16).
- **A role's settings access** (Settings › Users & Roles › Roles; *Roles
  configuration*): a manager-level role whose settings access is switched
  off loses the "Settings" group and this screen with it (Actors).
- **A section's default "Review Form"** (Settings › Journal › Sections, on a
  journal; *Sections*): set, Add Reviewer preselects that form for
  submissions in the section instead of "None / Free Form Review" (Rule
  12).
- **The test installs' clock.** The daily reminder task and the mail queue
  are off on the test installs (Rule 9). <sup>i</sup>

## Cross-feature interactions

- **Reviewer assignment & management**: the Add Reviewer and "Edit"
  windows where the review mode, the deadlines and the "Review Form" list
  take effect; "Send Reminder" and the assignment's "Reminder" date; the
  editor's Read Review window, where a review form's answers are read, a
  review is confirmed (Rule 8) and {OJS} its recommendation can be changed
  (Rule 18), and its "Download Review Form" files (Rule 14b).
- **Reviewer's review**: the wizard where the guidelines, the
  competing-interests declaration, the restricted files, the one-click link,
  the review form's questions and {OJS} the fixed recommendation list
  appear.
- **Review stage & rounds**: the round status sentence driven by "Minimum
  Confirmed Reviews Required", and the author's reading of a review.
- **Editorial decision recording**: the decisions that ask first while the
  minimum is not met (Rule 8d), and the decision email's copied reviews,
  where "Included in message to author" filters the items.
- **Submission wizard** and **Reviewer suggestions**: the author's
  suggestion step switched on by "Reviewer Suggestion at Submission", and
  what the editors see of the suggestions.
- **Submission files**: the upload window's "How to ensure all files are
  anonymized" link.
- **Sections**: a journal section's default "Review Form".
- **[Submission intake configuration](U58-submission-intake-configuration.md)**:
  the "Submission" tab of the same Workflow Settings page, where a reload
  on a "Review" side tab lands (Rule 1a).
- **Emails management**: the two automated reminder templates, on the
  "Manage Emails" page.
- **Submission activity log & notes**: the automatic-reminder row
  (Rule 9c).
- **Roles configuration** and **Languages & locales**: the settings access
  and the form languages listed under Settings.

## Canonical scenarios

Scenarios 1 to 10 and 13 to 17 each start on their own scratch journal at
the install defaults, but for the settings a given names, with throwaway
accounts (Journal Manager, Reviewer, Author) and a seeded submission in
review; scenario 12 runs on the seeded journal with ready accounts and
scenario 11 on the seeded preprint server with one. The accounts, their
passwords, the mail catcher's address, how the daily reminder task is
started and the tooling recipe are in the footnote. <sup>s0</sup>

1. **Save the review setup**

   Given: Journal Manager, on a scratch journal at the install defaults,
   with a submission in review whose one request to the Reviewer was made
   before any change.

   - **"Setup"**: open Settings › Workflow › "Review" › "Setup"; choose
     "Open" under "Default Review Mode", type 2 in "Default Response
     Deadline" and 1 in "Minimum Confirmed Reviews Required", drag "Review
     Request Response - Before Due Date" to 3 (the box beside the slider
     reads "3 days before due date") and press "Save": "Saved" appears
     beside the button (Rule 2; Fields). No box on the form offers to show
     reviewer comments to the journal's readers (Rule 4).
   - **After a reload**: reload the page and open "Review" › "Setup" again:
     every value shows as saved (Rule 2).
   - **Add Reviewer**: open the submission's review stage and press "Add
     Reviewer": "Review Type" has "Open" preselected and "Response Due
     Date" is two weeks from today; no box offers to show the reviewer's
     comments to readers (Rules 3, 4, 7).
   - **The round status**: the round status box on the review stage now
     opens with the line "Minimum number of confirmed reviews required: 1."
     (Rule 8).
   - **The earlier request**: in the Reviewers panel, open the Reviewer's
     row's "Edit" window: the request keeps what it was made with:
     "Anonymous Reviewer/Anonymous Author" as its review type and "Response
     Due Date" four weeks from today, the day it was made (Rules 3, 7).
   - **The Reviewer's mailbox**: no email has arrived from the save (Rule 2;
     Side effects).
   - **Control**: before the save, "Setup" read the install defaults:
     "Anonymous Reviewer/Anonymous Author", 4 in both deadlines, 0 in
     "Minimum Confirmed Reviews Required" and "No reminder set" in the box
     beside each of the four sliders (Fields). <sup>s1</sup>

2. **A refused deadline saves nothing**

   Given: Journal Manager, on "Setup" of a scratch journal at the install
   defaults.

   - **The refusal**: type `abc` in "Default Completion Deadline", change
     "Default Review Mode" to "Anonymous Reviewer/Disclosed Author" and
     press "Save": "This is not a valid integer." appears under the
     deadline, "Please correct one error." beside "Save" at the foot of the
     form and the page notice "The form was not saved because 1 error(s)
     were encountered. Please correct these errors and try again."; "Save"
     is greyed out (Rule 2; Fields).
   - **"Save" after the refusal**: change "Default Review Mode" to "Open", a
     box that was not refused: "Save" stays greyed out. Type `2.5` in
     "Default Completion Deadline": the reason under the box is gone and
     "Save" can be pressed again; press it: the save is refused again, with
     "This is not a valid integer." under the deadline (Rule 2a; Fields).
   - **After a reload**: reload and open "Setup" again: the deadline reads 4
     and the review mode reads "Anonymous Reviewer/Anonymous Author"
     (Rule 2).
   - **A negative number**: repeat with `-1`: the refusal under the box
     reads "This must be at least 0." (Fields).
   - **Control**: the same box takes a whole number: scenario 1's 2 saves
     with "Saved" beside the button and no page notice (Rule 2; Fields).
     <sup>s2</sup>

3. **Unsaved edits survive a tab switch, not a reload**

   Given: Journal Manager, on "Setup" of a scratch journal at the install
   defaults.

   - **The tab switch**: change "Default Response Deadline" to 6, press the
     "Reviewer Guidance" side tab without saving and come back to "Setup":
     no warning appeared and the box still reads 6 (Rule 2b).
   - **Through "Submission"**: still without saving, press the
     "Submission" tab and then "Review" again: "Review" shows "Setup", no
     warning appeared and the box still reads 6 (Rules 1b, 2b).
   - **The reload**: reload the page and open "Setup" again: no prompt
     appeared and the box reads 4 (Rule 2b).
   - **"Reviewer Guidance", left by the sidebar**: press the "Reviewer
     Guidance" side tab and type "Judge the method first." into "Review
     Guidelines" (on a press "External Review Guidelines"). Without saving,
     press the "Submission" tab and then "Review" again: "Review" shows
     "Reviewer Guidance", no warning appeared and the text is still in the
     box. Press "Distribution" under the sidebar's "Settings": again no
     warning. Open Settings › Workflow › "Review" › "Reviewer Guidance"
     again: the box is empty (Rules 1b, 2b).
   - **Control**: a saved value does survive the reload: scenario 1's values
     show as saved after its reload (Rule 2). <sup>s3</sup>

4. **Guidance reaches the reviewer**

   Given: Journal Manager, on "Reviewer Guidance" of a scratch journal at
   the install defaults; a Reviewer with an open request on the journal's
   submission.

   - **The texts**: type "Judge the method first." into "Review Guidelines"
     and "Declare any funding link." into "Competing Interests", press
     "Save": "Saved" appears beside the button (Rule 2; Fields).
   - **The Reviewer's step 1**: Reviewer: open the request: step 1 shows a
     "Competing Interests" block with the choices "I do not have any
     competing interests" and "I may have competing interests (Specify
     below)", and its link "Competing Interests" opens a window reading
     "Declare any funding link."; press "OK" (Rule 10).
   - **Step 2**: accept the request: step 2 shows "Reviewer Guidelines"
     then "Judge the method first." (Rule 10).
   - **Control**: step 1 does not print "Declare any funding link." itself;
     only the link's window does (Rule 10). <sup>s4</sup>

5. **The guidelines box per app, and the anonymizing link**

   Given: Journal Manager, on Settings › Workflow › "Review" of a scratch
   journal at the install defaults; an Author whose submission has had
   revisions requested, and a Reviewer with an accepted request on a second
   submission in review.

   - **The side tabs**: "Review" lists "Setup", "Reviewer Guidance" and
     "Review Forms", on a journal and a press alike (Rule 1).
   - **The guideline boxes**: on "Reviewer Guidance" the guideline box reads
     "Review Guidelines" on a journal; on a press two boxes read "Internal
     Review Guidelines" and "External Review Guidelines", in that order
     [OMP2](#omp2) (Fields; Rule 10).
   - **The instructions window**: press the words "how to ensure all files
     are anonymized" inside the sentence "Present a link to how to ensure
     all files are anonymized during upload": a window "How to ensure all
     files are anonymized" opens; "Close" closes it (Fields).
   - **The anonymizing box**: tick the box, press "Save", reload and open
     "Reviewer Guidance" again: the box stays ticked (Fields; Rule 2).
   - **The Author's "Upload Review File"**: Author: on the first
     submission's review stage press "Upload" in the "Revisions Uploaded"
     panel: the window "Upload Review File" shows a link "How to ensure all
     files are anonymized"; press it: the same instructions open, here with
     "OK" and "Cancel"; press "OK" (Rule 11).
   - **The Reviewer's "Upload File"**: Reviewer: open the request, go on to
     step 3 and press "Upload File": the window shows the same link (Rule
     11).
   - **"Upload a Discussion File"**: Journal Manager: on the second
     submission's review stage press "Add discussion", then "Upload File"
     under "Attached Files": the window "Upload a Discussion File" shows the
     same link; leave both windows without saving (Rule 11).
   - **Control**: pressing the words left the box unticked; only the tick
     sets it (Fields). Before the tick, the Author's "Upload Review File"
     window had no "How to ensure all files are anonymized" link (Rule 11).
     <sup>s5</sup>

6. **Build a review form and offer it**

   Given: Journal Manager, on "Review Forms" ("No Items") of a scratch
   journal at the install defaults; a Reviewer and a submission in review.

   - **A refused form**: press "Create Review Form" and "Save" with "Title"
     empty: "This field is required." appears under the box and the window
     stays open (Fields).
   - **"Create Review Form" left unsaved**: press "Cancel": the window
     closes. Press "Create Review Form" again, type "Draft form" as "Title"
     and press the window's "Close": the browser asks "The data on this form has
     changed. Do you wish to continue without saving?"; go on: the window
     closes and the list still reads "No Items". Press "Create Review Form"
     again, type "Draft form" as "Title", click the window's heading "Create
     Review Form" and press Escape: the browser asks the same question; go
     on: the window closes. Press "Create Review Form" once more, type "Draft
     form" as "Title" and press "Cancel": the window closes with no question
     and the list still reads "No Items" (Rule 13d).
   - **The form**: press "Create Review Form", type "Method check" as
     "Title" and press "Save": the window closes, the page shows "Your
     changes have been saved." and the list has a row "Method check" with
     "In Review" 0, "Completed" 0 and "Active" unticked (Rules 12, 13).
   - **A refused item**: open the row's "Edit" › "Form Items", which reads
     "No Items", and press "Create New Item"; press "Save" with nothing
     filled: "This field is required." appears under "Item type"; choose
     "Radio buttons (you can only choose one)" and press "Save" with "Item"
     still empty: the notice "A question is required for the form item.
     (English)" shows and nothing under the box (Rule 14; Fields).
   - **The items**: type "Is the method sound?" as "Item", tick "Reviewers
     required to complete item", keep "Radio buttons (you can only choose
     one)", add "Yes" and "No" under "Response Options", each with "Add
     Item", typed into the new row and fixed with Enter, and press "Save":
     the window closes with "Your changes have been saved." and the row is
     listed under "Item". Add a second item "Other remarks" of type
     "Extended text box": it lands under the first (Rule 14; Fields).
   - **A saved option removed, then "Close" or "Cancel"**: open the "Is
     the method sound?" row's "Edit" (the item window, headed "Edit"):
     "Response Options" lists "Yes" and "No". Press the red "×" at the
     right of "No": the row fades out and is gone, with no question. Once
     the row has gone, press the window's "Close": the browser asks "The
     data on this form has changed. Do you wish to continue without
     saving?"; go on: the window closes. Open the row's "Edit" again:
     "Response Options" lists "Yes" and "No". Press the red "×" at the
     right of "No" again and, once the row has gone, press "Cancel": the
     window closes with no question. Open the row's "Edit" again:
     "Response Options" still lists "Yes" and "No" (Rule 14a; Fields
     "Review Forms").
   - **An added option, a retyped one or a box, then "Close"**: in the same
     window press "Add Item", type "Maybe" into the new row, fix it with
     Enter and press "Close": the browser asks the same question; go on.
     Open the row's "Edit" again, press the text of "No", type "Never" in its
     place, fix it with Enter and press "Close": the same question; go on.
     Open the row's "Edit" again, untick "Reviewers required to complete
     item" and press "Close": the same question; go on. Open the row's "Edit"
     again: "Response Options" lists "Yes" and "No", and "Reviewers required
     to complete item" is ticked (Rule 14a).
   - **A removed option**: in the same window, press "Add Item", type
     "Maybe" into the new row and fix it with Enter: "Response Options"
     lists "Yes", "No" and "Maybe". Press the red "×" at the right of
     "Maybe": the row fades out and is gone, with no question. Once the
     row has gone, press "Save" (pressed while the row still shows, it
     keeps "Maybe" [A23](#a23)): the window closes with "Your changes
     have been saved.". Open the row's "Edit" again:
     "Response Options" lists "Yes" and "No" only; press "Cancel": the
     window closes (Fields "Review Forms"; Rule 14).
   - **Edit an item**: add a third item "Scratch question" of type "Single
     line text box"; open its row's "Edit" (the item window, headed
     "Edit"), change "Item" to "Scratch question, reworded" and press
     "Save": "Your changes have been saved." shows and the row reads the
     new text (Rule 14).
   - **Delete an item**: press the row's "Delete", read "Confirm delete of
     a published form item..." in the "Confirm" window and press "OK": the
     row is gone with no page notice, and two items remain (Rule 14; Side
     effects).
   - **Unsaved changes left**: press "Create New Item", type "Draft
     question" in "Item" and press "Cancel": the window closes with no
     question and nothing is added. Press "Create New Item" again, type
     "Draft question" in "Item", choose "Single line text box" as "Item
     type" and press the window's "Close": the browser asks "The data on
     this form has changed. Do you wish to continue without saving?"; go
     on: the window closes, nothing is added, and "Form Items" still lists
     the two items (Rule 14a). Press the "Review Form" tab, change "Title"
     to "Method check, draft" without saving and press "Form Items": the
     browser asks the same question; go on, press the window's "Close" and
     go on at the same question once more [A19](#a19): the window closes
     and the list still reads "Method check". Press the row's "Edit" once:
     the window headed "Edit" opens; press its "Review Form" tab: "Title"
     reads "Method check" (Rules 13, 13a).
   - **"Cancel" and Escape on the form**: change "Title" to "Method check,
     draft" and press "Cancel" beside "Save": the window closes with no
     question and the list still reads "Method check". Press the row's
     "Edit" once: the window opens; press its "Review Form" tab: "Title"
     reads "Method check". Change "Title" to "Method check, draft" again,
     click the window's heading "Edit" (Escape in the "Title" box does
     nothing) and press Escape: the browser asks "The data on this form
     has changed. Do you wish to continue without saving?"; go on: the
     window closes and the list still reads "Method check". Press the
     row's "Edit" once: the window opens; press its "Review Form" tab:
     "Title" reads "Method check" (Rules 13, 13a, 13c).
   - **Escape in the "Title" box**: click into "Title", which reads
     "Method check", and press Escape: no question, and the window stays
     open. Change "Title" to "Method check, draft" and press Escape with
     the cursor still in the box: again no question, and the window stays
     open (Rule 13c).
   - **The question declined**: with "Title" reading "Method check,
     draft", press the window's "Close": the browser asks "The data on
     this form has changed. Do you wish to continue without saving?";
     decline it: the window stays open and "Title" still reads "Method
     check, draft". Press the window's "Preview Form" tab: the browser asks
     the same question; decline it: "Review Form" stays open and "Title"
     still reads "Method check, draft". Press "Cancel" beside "Save": the
     window closes with no question and the list still reads "Method
     check". Press the row's "Edit" once: the window opens; press its
     "Review Form" tab: "Title" reads "Method check" (Rule 13a).
   - **"Save" on the form**: with "Title" reading "Method check", press
     "Save": the window closes, the page shows "Your changes have been
     saved." and the list still reads "Method check". Press the row's
     "Edit" once: the window opens (Rule 13).
   - **"Preview Form"**: press the window's "Preview Form" tab: it shows
     the title, "Is the method sound?" followed by "*" with two radio
     buttons and "Other remarks" with a text box; press the window's
     "Close" (Rule 13).
   - **Reloading the page**: press the row's "Edit" once and its "Review
     Form" tab, change "Title" to "Method check, draft" without saving, click
     the window's heading "Edit" and, with the window still open, reload the
     page: the browser asks its own leave-page question; go on, and open
     "Review" › "Review Forms" again: the list still reads "Method check"
     (Rule 13e).
   - **Leaving the page**: press the row's "Edit" once and its "Review
     Form" tab, change "Title" to "Method check, draft" without saving
     and, with the window still open, type the address of Settings ›
     Website into the browser: the browser asks its own leave-page
     question; go on: the page is left for Settings › Website. Open
     Settings › Workflow › "Review" › "Review Forms" again: the list still
     reads "Method check"; press the row's "Edit" once and its "Review
     Form" tab: "Title" reads "Method check"; press "Cancel": the window
     closes (Rule 13e).
   - **Activate**: after the Control, tick "Active" on the row, read "Are
     you sure you wish to activate this review form? Once it's assigned to
     a review you will no longer be able to deactivate it." and press "OK"
     in the "Confirm" window: "Your changes have been saved." shows; select
     the Reviewer in the submission's "Add Reviewer": a "Review Form" list
     offers "None / Free Form Review" and "Method check" (Rules 12, 12a).
   - **Control**: before the tick, the same selection showed no "Review
     Form" list (Rule 12).
     <sup>s6</sup>

7. **A form in use is frozen**

   Given: Journal Manager, on "Review Forms" of a scratch journal whose
   active form "Method check", of two items, is carried by the Reviewer's
   open request on the submission and by a second Reviewer's request, whose
   review is already submitted.

   - **The row**: "Method check" reads "In Review" 1 and "Completed" 1 and
     offers "Copy" and "Preview" but no "Edit" and no "Delete" (Rule 12).
   - **"Preview"**: opens a window headed "Preview" on "Preview Form" with
     "Review Form" and "Form Items" greyed out; pressing them does nothing;
     close it (Rule 13).
   - **"Copy"**: press "Copy" and "OK" on "Are you sure you wish to create a
     copy of this review form?": "Your changes have been saved." shows, a
     second, unticked "Method check" row appears at the bottom with "Edit"
     and "Delete" offered, and its "Edit" › "Form Items" lists the same
     items (Rule 12b).
   - **The open request's "Edit" window**: on the submission's review
     stage, open the Reviewer's row's "Edit": its "Review Form" list has
     "Method check" selected, not the first entry "None / Free Form
     Review"; close it without saving (Rule 12).
   - **The completed request's "Edit" window**: open the other row's
     "Edit": the window has no "Review Form" list, though "Method check" is
     active; close it (Rule 12).
   - **Deactivate while carried**: back on "Review Forms", untick "Active"
     on the first "Method check" row, read "Are you sure you wish to
     deactivate this review form? It will no longer be available for new
     review assignments." and press "OK": "Your changes have been saved."
     shows and the tick is gone, though in use [A2](#a2) (Rule 12a).
   - **The completed request after the deactivation**: on the review stage
     open the second Reviewer's row's "Edit" and press "OK"; back on "Review
     Forms", the first "Method check" row still reads "Completed" 1: a
     completed review keeps its form (Rules 12, 12a).
   - **The Reviewer's step 3**: Reviewer: open the request and go on to
     step 3: it still shows "Method check" with its items instead of the
     two free-text boxes (Rules 12a, 15).
   - **Control**: the submission's "Add Reviewer" now has no "Review Form"
     list, the copy being inactive: the deactivated form left the editors'
     lists at once (Rule 12a).
     <sup>s7</sup>

8. **Deactivate and delete an unused form**

   Given: Journal Manager, on "Review Forms" of a scratch journal with one
   active form, "Style check", that no request carries, and a submission
   in review.

   - **Deactivate**: untick "Active", read "Are you sure you wish to
     deactivate this review form? It will no longer be available for new
     review assignments." and press "OK": "Your changes have been saved."
     shows and the tick is gone (Rule 12a).
   - **Add Reviewer**: with no other active form, the submission's "Add
     Reviewer" has no "Review Form" list (Rules 12, 12a).
   - **Delete**: open the row's "Delete", press "OK" on "Are you sure you
     wish to delete this review form?": the row is gone (Rule 12c).
   - **Control**: before the untick, the submission's "Add Reviewer" offered
     the "Review Form" list with "Style check" under "None / Free Form
     Review" (Rule 12). <sup>s8</sup>

9. **The recommendations are a fixed list** {OJS}

   Given: Journal Manager, on Settings › Workflow › "Review" of a scratch
   journal at the install defaults; a Reviewer with an accepted request on
   the journal's submission.

   - **The side tabs**: "Review" lists "Setup", "Reviewer Guidance" and
     "Review Forms" and no fourth side tab for the recommendations (Rules 1,
     17).
   - **What the side tabs hold**: open "Setup", "Reviewer Guidance" and
     "Review Forms" in turn: none lists the recommendations or offers to
     add, rename, reorder or switch off one (Rule 17).
   - **Control**: Reviewer: open the request and go on to step 3: the
     "Recommendation" list offers "Accept Submission", "Revisions Required",
     "Resubmit for Review", "Resubmit Elsewhere", "Decline Submission" and
     "See Comments", in this order (Rule 17). <sup>s9</sup>

10. **A recommendation a review carries has no setting either** {OJS}

    Given: Site Administrator and Journal Manager, on a scratch journal
    whose submission has a Reviewer's submitted review recommending "Accept
    Submission".

    - **The Site Administrator's "Review" tab**: Site Administrator: open
      Settings › Workflow › "Review": it lists "Setup", "Reviewer Guidance"
      and "Review Forms" only, and none of the three lists "Accept
      Submission" or offers to rename or switch it off (Rules 1, 17).
    - **Control**: Journal Manager: on the submission's review stage press
      "Read Review" on the Reviewer's row: the window's "Recommendation" is
      preset to "Accept Submission" and offers the same six, "Accept
      Submission", "Revisions Required", "Resubmit for Review", "Resubmit
      Elsewhere", "Decline Submission" and "See Comments"; press "Cancel"
      (Rule 18). <sup>s10</sup>

11. **No review settings on a preprint server** {OPS}

    Given: Preprint Server Manager, on the seeded preprint server.

    - **Settings › Workflow**: shows the tabs "Submission", "Preprint Server
      Library" and "Emails" and no "Review" tab (Purpose).
    - **Control**: the same screen on the seeded journal and press shows
      "Review" between "Submission" and the library tab (Rule 1).
      <sup>s11</sup>

12. **The other roles are refused the screen**

    Given: on the seeded journal, a Section Editor, an Assistant, a
    Reviewer and an Author, each signed in in turn.

    - **Section Editor**: the sidebar has no "Settings" group; type the
      address of Settings › Workflow, the one a Journal Manager's
      "Settings" › "Workflow" opens: the page reads "The current role does
      not have access to this operation." (Actors row 1).
    - **Assistant**: the same: no "Settings" group in the sidebar, and the
      typed address lands on "The current role does not have access to
      this operation." (Actors row 1).
    - **Reviewer**: the same (Actors row 1).
    - **Author**: the same (Actors row 1).
    - **Control**: the Journal Manager's sidebar has the collapsed
      "Settings" group, which opened lists "Workflow", leading to the page
      with its "Review" tab (Actors row 1; Rule 1). <sup>s12</sup>

13. **A submitted review on a form with an item kept from the author**

    Given: on a scratch journal with "Minimum Confirmed Reviews Required"
    at 1 and an active form "Method check" of two items, "Is the method
    sound?" ("Radio buttons (you can only choose one)", "Yes" / "No") with
    "Included in message to author" ticked and "Other remarks" ("Extended
    text box") with it unticked, a Reviewer with an accepted request
    carrying the form on a submission in review, and a Journal Manager.

    - **The form's row before the review**: Journal Manager: on "Review
      Forms", "Method check" reads "In Review" 1 and "Completed" 0
      (Rule 12).
    - **The Reviewer's step 3**: Reviewer: open the request and go on to
      step 3: it shows "Method check", "Is the method sound?" with its two
      radio buttons and "Other remarks" with a text box instead of the two
      free-text boxes; choose "Yes", type "The sample is small." in "Other
      remarks", on a journal pick "Accept Submission" under
      "Recommendation", press "Submit Review" and confirm "Are you sure you
      want to submit this review?" (Rules 15, 17).
    - **The form's row after the review**: Journal Manager: "Method check"
      now reads "In Review" 0 and "Completed" 1 (Rule 12).
    - **The round status**: on the submission's review stage the round
      status opens with "Minimum number of confirmed reviews required: 1."
      (Rule 8).
    - **"Read Review"**: the Reviewer's row reads "Review Submitted"; press
      "Read Review": the window shows both items with their answers, "Is
      the method sound?" with "Yes" and "Other remarks" with "The sample is
      small.": the editor reads the review in full, whatever the item's box
      (Rule 15).
    - **"Confirm"**: press it in the window: the Reviewer's row reads
      "Complete", and the round status keeps its first line, with "Minimum
      required number of reviews have been confirmed. A decision is
      needed." as the line under it (Rules 8, 8b).
    - **Control**: with the review submitted but not yet confirmed,
      the line under "Minimum number of confirmed reviews required: 1." did
      not read "Minimum required number of reviews have been confirmed. A
      decision is needed.": a submitted or viewed review does not count as
      confirmed (Rule 8). <sup>s13</sup>

14. **Deciding below the minimum of confirmed reviews**

    Given: Journal Manager, on a scratch journal with "Minimum Confirmed
    Reviews Required" at 2; a submission in review with one Reviewer's
    submitted review and a second Reviewer's declined request; and a second
    submission in its second review round, whose two reviews there are
    submitted and confirmed.

    - **The first review confirmed**: on the first submission's review stage
      the round status opens with "Minimum number of confirmed reviews
      required: 2.", with a second line under it. Press "Read Review" on the
      first Reviewer's row and "Confirm" in the window: the row reads
      "Complete" and the first line stands alone (Rules 8, 8a).
    - **The question, left**: press "Request Revisions": a window "Proceed
      Without Minimum Confirmed Reviews?" opens, reading "The minimum number
      of confirmed reviews has not been met. Do you still want to proceed
      with this editorial decision?"; press "Cancel": the submission stays
      on screen and the round status reads as before. "Accept Submission"
      and "Create New Review Round" open the same window; press "Cancel" in
      each (Rule 8d).
    - **"Decline Submission"**: press it: the window "Proceed Without Minimum
      Confirmed Reviews?" does not open and the decision's own page opens at
      once. Leave it unrecorded and open the submission's review stage again
      (Rule 8d).
    - **The declined request confirmed**: in the second Reviewer's row open
      "More Actions" › "Review Details" (on a press first add a file with
      "Upload File" under "Reviewer Files") and press "Confirm": the row
      keeps reading "Request Declined", and the first line of the round
      status still stands alone (Rules 8, 8a).
    - **The question, passed**: press "Request Revisions" again and "Yes,
      Continue" in the window: the choice "Require New Review Round" opens;
      keep "Revisions will not be subject to a new round of peer reviews."
      and record the decision: the round status reads "Minimum number of
      confirmed reviews required: 2." and "Revisions have been requested."
      (Rules 8c, 8d).
    - **An earlier round**: on the second submission select "Review Round
      1": the round status reads "The submission has been advanced to the
      next round of review", with no "Minimum number of confirmed reviews
      required" line (Rule 8c).
    - **Control**: on the second submission select "Review Round 2", where
      the minimum is met, and press "Request Revisions": the choice "Require
      New Review Round" opens at once, without the window "Proceed Without
      Minimum Confirmed Reviews?" (Rule 8d).
      <sup>s14</sup>

15. **Automatic reminders before a due date**

    Given: Journal Manager, on a scratch journal with 1 week in both
    deadlines, "One-click Reviewer Access" ticked and the two "Before Due
    Date" sliders at 14; a submission in review with three Reviewers, the
    first yet to answer, the second with an accepted request and the third
    with a declined one; a second submission on which revisions have been
    requested, with a fourth Reviewer yet to answer; a third submission in
    its second review round, whose first round has a request to a fifth
    Reviewer, still unanswered; and a second scratch journal with 1 week in
    both deadlines and all four sliders at "No reminder set", with a sixth
    Reviewer yet to answer.

    - **The daily task**: start the daily reminder task (the footnote says
      how: on the test installs its clock is off) (Rule 9e).
    - **The unanswered request**: the first Reviewer's mailbox holds one
      reminder, "Will you be able to review this for us?" (on a press
      "Manuscript Review Request" [OMP2](#omp2)), sent from the journal's
      principal contact. Open its review link in a signed-out browser: the
      review request opens with no sign-in (Rules 5, 9a, 9e).
    - **The accepted request**: the second Reviewer's mailbox holds one, "A
      reminder to please complete your review" (Rule 9b).
    - **After "Request Revisions"**: the fourth Reviewer's mailbox holds the
      same email as the first's (Rule 9).
    - **The editor's screens**: Journal Manager: the first submission's
      "Activity Log" lists "An automatic reminder email was sent to to
      {reviewer} regarding their review assignment" with the first
      Reviewer's name and again with the second's, and not with the third's;
      the first Reviewer's row's "More Actions" › "History" lists "Reminder"
      (Rule 9c).
    - **A second run**: start the task again: no further email reaches the
      first, second or fourth Reviewer (Rules 9a, 9b).
    - **Control**: after both runs the third Reviewer, who declined, the
      fifth, whose request is in an earlier round, and the sixth, on the
      journal with every slider at "No reminder set", have no reminder in
      their mailboxes (Rule 9). <sup>s15</sup>

16. **Guidance in two languages**

    Given: Journal Manager, on "Reviewer Guidance" of a scratch journal with
    English, its main language, and French as form languages; a Reviewer
    with an accepted request on the journal's submission.

    - **The switch**: the form has "French" beside "English" at its top, and
      each text box appears once. Point at the globe icon at the foot of
      "Review Guidelines" (on a press "External Review Guidelines"
      [OMP2](#omp2)): it shows "0/2 languages completed". Press "French": a
      second box headed "French" opens to the right of each box; press it
      again: they are hidden (Fields; Rule 16a).
    - **One language each**: press "French" and type "Évaluez d'abord la
      méthode." into the French box of "Review Guidelines" and "Declare any
      funding link." into the English box of "Competing Interests"; press
      "Save": "Saved" appears beside the button. Point at the globe under
      either: it shows "1/2 languages completed" (Fields; Rule 2).
    - **The Reviewer's screens in French**: Reviewer: open the request with
      "/fr_CA" in place of "/en" in its address: on step 1 the link of the
      competing-interests block opens a window reading "Declare any funding
      link.", the main language's text; go on to step 2: it shows "Évaluez
      d'abord la méthode." (Rule 16c).
    - **The Reviewer's screens in English**: with "/en" back in the address,
      step 2 shows "Évaluez d'abord la méthode.", the only language filled
      (Rule 16c).
    - **Both languages**: Journal Manager: type "Judge the method first."
      into the English box of "Review Guidelines" and press "Save"; reload,
      open "Reviewer Guidance" again and press "French": the two boxes of
      "Review Guidelines" hold the two texts, and its globe shows "2/2
      languages completed" (Fields; Rule 2). Reviewer: step 2 now shows
      "Judge the method first." in English, and still "Évaluez d'abord la
      méthode." with "/fr_CA" in the address (Rule 16c).
    - **Control**: "Reviewer Guidance" on the seeded journal, with one form
      language, has no "French" at its top and every box once (Rule 16).
      <sup>s16</sup>

17. **A review form in two languages**

    Given: Journal Manager, on "Review Forms" of a scratch journal with
    English, its main language, and French as form languages; a Reviewer
    with an accepted request carrying an active form "Method check", in
    French "Grille de méthode", with two items: "Is the method sound?", in
    French "La méthode est-elle solide ?" ("Radio buttons (you can only
    choose one)", "Yes" / "No", in French "Oui" / "Non"), and "Other
    remarks", in English alone ("Extended text box").

    - **The French box**: press "Create Review Form" and click into "Title":
      a second box opens under it, showing a grey "French" inside. Type
      "Style check" into "Title" and "Grille de style" into the French box
      and press "Save": the window closes with "Your changes have been
      saved." and the list has a row "Style check" (Rules 13, 16b).
    - **A new "Response Options" row**: open that row's "Edit" › "Form Items"
      › "Create New Item" and click into "Item": a box with "French" above it
      opens under it. Type "Is the style clear?" into "Item" and "Le style
      est-il clair ?" into the French box, choose "Radio buttons (you can
      only choose one)" and press "Add Item": the new row has one box, with
      no French one. Type "Clear" and fix the row with Enter, then press its
      text: a French box opens under the row's box. Type "Clair" into it, fix
      the row with Enter and press "Save": the window closes with "Your
      changes have been saved." (Rules 14, 16b).
    - **The Reviewer's screens in French**: Reviewer: open the request with
      "/fr_CA" in place of "/en" in its address and go on to step 3: it shows
      "Grille de méthode", "La méthode est-elle solide ?" with the radio
      buttons "Oui" and "Non", and "Other remarks", the main language's text,
      with a text box (Rules 16c, 16d).
    - **The Reviewer's screens in English**: with "/en" back in the address,
      step 3 shows "Method check", "Is the method sound?" with "Yes" and
      "No", and "Other remarks" (Rule 16c).
    - **Control**: on the seeded journal, with one form language, press
      "Create Review Form" and click into "Title": no second box opens; press
      "Cancel" (Rule 16). <sup>s17</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - ordering the forms and a form's items with "Order", "Done" and "Cancel
    ordering", and the editors' "Review Form" lists following the order
    (Rules 12d, 14): a journal settles the order when it sets its forms up
  - a request with no submitted review counting towards the minimum once an
    editor has confirmed it (Rule 8)
  - the letter of "Reinstate Reviewer" giving the plain address with
    "One-click Reviewer Access" on (Rule 5)
  - a form's "Title" saved from a list or window opened before a request
    took the form (Rule 12e)
- **Nothing new to test**:
  - a reload after pressing "Review" alone keeping "Review" › "Setup"
    open (Rule 1a): every scenario that reloads opens "Review" again
  - coming back to "Review" from "Submission" showing the side tab last
    open, and a reload then opening "Setup" (Rule 1b): scenario 3 comes
    back to "Setup" and to "Reviewer Guidance"
  - the Editor and the Site Administrator opening the screen (Actors row
    1): the same "Settings" group and offer scenario 1's Journal Manager
    uses
  - the Reader's typed address (Actors row 1): the page scenario 12's four
    roles land on
  - "Review Due Date" preset from "Default Completion Deadline" (Rule 7):
    the way scenario 1 reads "Response Due Date"
  - an emptied "Minimum Confirmed Reviews Required" coming back "0"
    (Fields)
  - a review counted once the editor has thanked the reviewer (Rule 8): the
    count scenario 13 reads after "Confirm"
  - {OMP} "Send to External Review" passing without the question of Rule 8d:
    scenario 14's "Decline Submission" does
  - {OMP} an Internal Reviewer's open request no longer reminded once the
    submission is in external review (Rule 9): scenario 15's request of an
    earlier round
  - step 3's "Reviewer Guidelines" block and its "Review Guidelines" window
    (Rule 10): the text scenario 4 reads on step 2
  - no anonymizing link in the author's submission wizard or on Copyediting
    and Production (Rule 11): the upload window scenario 5 opens before the
    tick
  - "Cancel" on the activate or deactivate "Confirm" window leaving the
    tick as it was (Rule 12a)
  - the "Single word text box", "Checkboxes (you can choose one or more)"
    and "Drop-down box" item types (Rule 14): scenario 6's radio buttons
    keep "Response Options" as the other two choice types do, and the
    single-word box differs from scenario 6's single-line box only in
    width
  - both boxes of "Reviewer Guidance" open from the start when the manager's
    screens are in French (Rule 16a): the boxes scenario 16 opens with the
    switch
  - the editor reading an answer picked in French, every option having its
    French text (Rules 14b, 16d): the reading scenario 13 does in one
    language
- **Register carries it**:
  - A1 (an "After Due Date" reminder never sent without an earlier
    reminder; Rule 9d)
  - A2 (the "Active" tick still toggling on a form in use; Rule 12;
    scenario 7 marks it)
  - A3 (a deadline saved as 0 or empty presetting three and four weeks;
    Rule 7)
  - A4 (a reload on a "Review" side tab landing on "Submission" ›
    "Disable Submissions"; Rule 1a)
  - A5 (a text-type save dropping "Response Options" without the warning;
    Rule 14)
  - A8 (a declined request counting in neither column; Rule 12)
  - A9 (the reviewer row's "Edit" window detaching a deactivated form,
    also when it has no "Review Form" list; Rule 12a)
  - A16 (a choice item saved with no "Response Options", or with an empty
    one: unanswerable on step 3 or answered without words, and, required,
    blocking "Submit Review" with a message that goes again; Rules 14, 15)
  - A17 ("Response Options" rows added before a save refused for an empty
    "Item" not stored by the next save; Fields "Review Forms")
  - A19 (the window's "Close" asking again about a "Title" change already
    dropped at "Form Items" or "Preview Form"; Rule 13a; scenario 6 marks
    it)
  - A20 ("Close" dropping a typed "Item", "Description" or unfixed option,
    or a form's changed "Description and Instructions", without asking;
    Rules 13b, 14a)
  - A21 (a form's "Save", "Copy" or "Active" tick on a list opened
    before another manager created a form leaving every listed form's
    controls unreachable until a reload or a "Create Review Form"; Rule
    13)
  - A22 (a radio or checkbox item that lost a row read wrongly in the files
    of "Download Review Form"; Rule 14b)
  - A23 (a removed "Response Options" row added or retyped in the same
    window kept by a "Save" pressed while the row fades out; Fields
    "Review Forms")
  - A24 (a reminder slider's handle not following a later drag; Fields
    "Setup")
  - A25 (a very large deadline stopping "Add Reviewer" from opening; Fields
    "Setup")
  - A26 (the "Active" tick boxes without a name for a screen reader; Fields
    "Review Forms")
  - A27 (the browser's Back changing the address and not the tab; Rule 1c)
  - A28 (lists, quotes and paragraphs of the guidelines shown as plain lines
    on step 2; Rule 10a)
  - A29 (a cancelled request keeping its form in use; Rule 12)
  - A30 (actions on a form taken or deleted since the page was opened
    failing without saying why; Rule 12e)
  - A31 (a list of options only partly in French short for the reviewer and
    read wrongly by the editor; Rule 16d)
  - A32 (options typed in English alone without words for a reviewer who
    works in French; Rule 16d)
  - OMP3 (the "Internal Review Guidelines" toolbar without quote and list
    buttons; Fields)
- **No seed**:
  - an "After Due Date" reminder reaching a reviewer already reminded before
    the due date (Rules 9a, 9b, 9d): days have to pass between the two
    reminders, and no screen or seed moves them
  - a Site Administrator with no role in the journal opening the screen by
    its address (Actors row 1): the test installs give the administrator a
    manager role in every journal
- **Owned by another feature**:
  - a Reader's "New Submission" while submissions are disabled (Actors row
    1; *Submission wizard*)
  - a reload keeping a pressed side tab of "Submission" (Rule 1a;
    *Submission intake configuration*, scenarios 3 and 5)
  - "Restrict File Access" on: the files only after accepting (Rule 5;
    *Reviewer's review*, scenario 9)
  - "One-click Reviewer Access" on: the sign-in-free link in the request
    and in the editor's own reminder (Rule 5; *Reviewer's review*, scenario
    10)
  - the plain address in the notice of a changed assignment and in the letter
    of "Resend Review Request", with "One-click Reviewer Access" on (Rule 5;
    *Reviewer assignment & management*, scenarios 6 and 12)
  - the two dates "Resend Review Request" proposes (Rule 7; *Reviewer
    assignment & management*, scenario 12)
  - "Reviewer Suggestion at Submission" on: the wizard's "Reviewer
    Suggestions" step and the editors' view of the suggestions (Rule 6;
    *Submission wizard*, scenario 13; *Reviewer suggestions*)
  - "Reviewer Suggestion at Submission" turned off again hiding a suggestion
    already made, from the author and the editors (Rule 6;
    *Reviewer suggestions*, scenario 8)
  - the guidelines left empty, "This publisher has not set any reviewer
    guidelines." on step 2, and "Competing Interests" left empty, no block
    on step 1 (Rule 10; *Reviewer's review*, scenarios 2 and 13)
  - a press's Internal Reviewer reading the internal text and its External
    Reviewer the external [OMP2](#omp2) (Rule 10; *Reviewer's review*)
  - the "How to ensure all files are anonymized" link in the editors' own
    "Upload Submission File" and "Upload Review File", with the box on
    (Rule 11; *Submission files*)
  - a journal section's "Review Form" list and its default form preselected
    in Add Reviewer (Rule 12; Settings; *Sections*)
  - a required item stopping "Submit Review" on the wizard's step 3
    (Rule 15; *Reviewer's review*, scenario 8)
  - the reviews an editor copies into a decision email, the unticked item
    left out (Rule 15; *Editorial decision recording*)
  - the author's own reading of an open review, the unticked item left out
    (Rule 15; *Review stage & rounds*, scenario 12)
  - {OMP} no "Recommendation" list on a press's step 3 (Rule 17; *Reviewer's
    review*, scenario 15)
  - {OJS} another recommendation picked in "Read Review" and saved with
    "Confirm" (Rule 18; *Reviewer assignment & management*, scenario 16)
  - a manager-level role whose settings access is switched off losing the
    screen (Settings; *Roles configuration*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-29), unreviewed unless
an entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Reviewers get no "After Due Date" reminder unless an earlier reminder was sent | 🐞 | high | issues (claude), 2026-10-04 — re-verified |
| [A5](#a5) | Switching a review form item to a text box deletes its answer options on Save, with no warning | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [OMP3](#omp3) | A press's "Internal Review Guidelines" box has no list or quote buttons, unlike the external one | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A9](#a9) | Saving a reviewer's "Edit" window silently takes a deactivated review form off the review | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A16](#a16) | A review form's choice question saves with no answer options: reviewers get nothing to pick, and a required one blocks the review | 🐞 | medium | issues (claude), 2026-12-01 — re-verified |
| [A17](#a17) | A review form question's answer options are lost after a "Save" refused for an empty question | 🐞 | medium | issues (claude), 2026-12-01 — re-verified |
| [A19](#a19) | A form "Title" change already dropped at "Form Items" is asked about again by the window's "Close" | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A21](#a21) | Saving, copying or (de)activating a review form after another manager added one breaks the "Review Forms" list | 🐞 | low · crash: script | issues (claude), 2026-12-07 — re-verified |
| [A22](#a22) | The files of "Download Review Form" give another answer than the reviewer chose on a radio or checkbox question that had an option deleted | 🐞 | medium | issues (claude), 2026-12-23 — re-verified |
| [A31](#a31) | A reviewer who works in French is offered only some of a question's answer options, and the editor reads another answer than the one given | 🐞 | user-visible | — |
| [A32](#a32) | Answer options typed in English alone show no words to a reviewer who works in French | 🐞 | user-visible | — |
| [A28](#a28) | Reviewers see the lists and quotes of the review guidelines as plain lines, without bullets or numbers | 🐞 | low | — |
| [A23](#a23) | A removed answer option is kept when "Save" is pressed before its row has faded out | 🐞 | minor | — |
| [A24](#a24) | A reminder slider's handle stops following the mouse after a few drags | 🐞 | minor | — |
| [A25](#a25) | "Setup" saves a deadline of any size, and a very large one stops "Add Reviewer" from opening | 🐞 | minor · crash: server | — |
| [A26](#a26) | The "Active" tick boxes of "Review Forms" have no name for a screen reader | 🐞 | minor | — |
| [A30](#a30) | On a "Review Forms" page left open while a form was taken or deleted, actions on that form fail without saying why | 🐞 | minor · crash: server | — |
| [A2](#a2) | A form in use can still be deactivated, although the activation confirmation promises it cannot | ❓ | minor | — |
| [A3](#a3) | A deadline saved as 0 or left empty makes Add Reviewer preset three weeks for the response but four for the review | ❓ | minor | — |
| [A4](#a4) | A reload on a "Review" side tab lands on "Submission" › "Disable Submissions", although the address names the side tab and a pressed "Submission" side tab survives a reload | ❓ | minor | — |
| [A8](#a8) | A form whose only requests were declined reads 0 / 0 and offers "Edit" and "Delete" like a fresh one; deleting it drops it from the declined request | ❓ | minor | — |
| [A20](#a20) | "Close" drops typed question and description texts of a review form without asking | ❓ | minor | — |
| [A27](#a27) | On Workflow Settings the browser's Back changes the address and leaves another tab open | ❓ | minor | — |
| [A29](#a29) | A cancelled review request keeps its review form in use, though a declined one does not | ❓ | minor | — |
| [OMP2](#omp2) | A press words five strings differently and has a guideline box per review stage | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — Reviewers get no "After Due Date" reminder unless an earlier reminder was sent** · 🐞 · high.
A journal or press that sets "Review Request Response - After Due Date" or
"Review Submission - After Due Date" expects a reminder to go out when a
reviewer has not responded, or has not submitted, by the due date. No such
reminder is ever sent to a reviewer who was not already reminded before the
due date. Settings keeps showing "1 days after due date", and nobody is told
that nothing went out. So with the two "Before Due Date" sliders at "No
reminder set", the automatic reminders stop completely. Every journal and
press that used reminders in 3.4 is in that state after its upgrade, and so
is a new install whose manager sets only the "After Due Date" sliders.
Setting a "Before Due Date" reminder too is the only way round it: "Send
Reminder" is not offered before the due date, so an editor cannot remind
reviewers by hand early enough.
Since: 2024-08-30 (two years) · Basis: probe, 2026-12-29. <sup>f-a1</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 shows that the second way round in the Summary and the Impact, "Send Reminder" on each row before its due date, does not exist: the button shows only on a row reading "Overdue", and the reminder it sends (`ReviewReminderForm`) is dated on or after the due date, which `PKP\task\ReviewReminder::executeActions()` does not accept, unless the due date is then moved later in "Edit" (2026-12-29)

<a id="a2"></a>
**A2 — Deactivating a form in use** · ❓ · minor.
Ticking "Active" warns "Once it's assigned to a review you will no longer
be able to deactivate it.", yet the tick on a form in use still toggles and
the deactivation goes through with "Your changes have been saved."; the
reviewers who carry the form keep it on their wizard's step 3, and only new
requests lose the option (with no other active form, Add Reviewer loses
its "Review Form" list). Question: is the deactivation of a form in use
intended (the warning is wrong) or should the tick be locked (the code is
wrong)? Lean: intended, since nothing breaks for the assignments that
carry it, and the warning text should change. Basis: probe, 2026-12-29.
<sup>f-a2</sup>

<a id="a3"></a>
**A3 — Zero weeks means three for one deadline and four for the other** · ❓ · minor.
"Default Response Deadline" and "Default Completion Deadline" both accept 0
and both accept an emptied box (saved blank). Add Reviewer then presets the
response due date three weeks out and the review due date four weeks out,
while the settings screen shows 0 or nothing and says nothing about a
fallback. Question: should 0 and empty be refused, or should the fallbacks
be shown? Lean: refuse them with a message that the box must be at least
1, since no reviewer can answer in zero weeks. Basis: probe, 2026-12-29.
<sup>f-a3</sup>

<a id="a4"></a>
**A4 — A reload on a "Review" side tab lands on "Submission" › "Disable Submissions"** · ❓ · minor.
Pressing any side tab of "Review" changes the page address, as a side
tab of "Submission" does. A reload right after pressing a "Submission"
side tab keeps it open, but a reload right after pressing a "Review" side
tab lands on "Submission" › "Disable Submissions". The side tab is not lost: after the reload, pressing
"Review" opens the side tab that was open. A manager who reloads after a
save has to press "Review" again to get back to it. Question: is a
"Review" side tab meant to survive a reload? Lean: yes, and this is a
defect, since the address names the side tab and a "Submission" side tab
comes back from the same kind of address. Basis: probe, 2026-12-29.
<sup>f-a4</sup>

<a id="a5"></a>
**A5 — Switching a review form item to a text box deletes its answer options on Save, with no warning** · 🐞 · medium.
A manager edits a review form item that offers answers to choose from
(radio buttons, checkboxes or a drop-down) and changes its "Item type"
to a text box. No warning appears, and the "Response Options" stay
listed with "Add Item" as if they were kept. "Save" reports "Your
changes have been saved." and deletes every option. The loss shows when
the manager switches the item back to a choice type, after catching a
wrong type later or while trying types out: "Response Options" reads "No
Items" and every option has to be typed again, in each of the form's
languages. The app has a text key for a warning about this change, but
nothing ever shows it. Basis: probe, 2026-12-29. <sup>f-a5</sup>

<a id="a8"></a>
**A8 — Declined requests do not count as use** · ❓ · minor.
"In Review" and "Completed" skip declined requests, so a form whose only
requests were declined reads 0 / 0 and offers "Edit", "Copy", "Preview"
and "Delete" like a fresh one. Deleting it drops the form from the
declined request: its "Edit" window then shows "None / Free Form Review".
Question: intended? Lean: intended; a declined request holds no answers,
so nothing is lost. Basis: probe, 2026-12-29. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — Saving a reviewer's "Edit" window silently takes a deactivated review form off the review** · 🐞 · medium.
A journal or press deactivates a review form while a review request still
carries it. Deactivating promises only that the form "will no longer be
available for new review assignments". But when an editor then opens that
reviewer's "More Actions" › "Edit" window, its "Review Form" list leaves the
form out and shows "None / Free Form Review" selected. When no other form is
active the window has no "Review Form" list at all, and nothing in it hints
at the form. Pressing "OK", even with nothing changed, takes the form off
the review, silently, in both cases. The reviewer's "3. Download & Review"
step then shows the free-text boxes instead of the form's questions, and the
answers already saved there disappear from it. The answers come back if the
form is attached again while it still exists: a manager activates it again
and the editor attaches it again in the same window. But the form now reads
0 under "In Review" and "Completed" and offers "Delete", as for a form no
one uses. Deleting it, which that count invites, removes the reviewer's
saved answers for good. It needs a form deactivated while a request carrying
it is still open. That is how a journal revises a form in use: a form in use
cannot be edited, so the journal copies it, edits the copy and deactivates
the old one. Any later "OK" in the window, such as one to move a due date,
then detaches the old form. A completed review keeps its form. Basis: probe,
2026-12-29. <sup>f-a9</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 walks the case the report does not have: with no other form active the reviewer's "Edit" window (`EditReviewForm`, `editReviewForm.tpl`) has no "Review Form" list, and "OK" detaches the form all the same; a completed review keeps its form on "OK" (2026-12-29)

<a id="a16"></a>
**A16 — A review form's choice question saves with no answer options: reviewers get nothing to pick, and a required one blocks the review** · 🐞 · medium.
A journal or press manager can save a "Radio buttons", "Drop-down box"
or "Checkboxes" question on a review form with no "Response Options":
the window says "Your changes have been saved." and nothing warns. A
reviewer given the form finds the question with no radio button, no
tick box, or a drop-down holding one blank entry.
Left optional, the question cannot be answered and the review is submitted
without it. Marked "Reviewers required to complete item", it can never be
answered: every "Submit Review" is refused, and the reviewer has no way to
complete the review.
For "Radio buttons" and "Checkboxes" the refusal hardly shows: a notice
reads "Errors occurred processing this form" and "Please fill in required
fields." (on a press a raw code stands in place of the second line, [→
Reviewer's review OMP3](U28-reviewers-review.md#omp3)), and about six
seconds later it is gone. No question is marked, {OJS} "Recommendation" is
back at "Choose One", and nothing on the page says that the review was not
submitted. A "Drop-down box" keeps "This field is required." under it.
"Add Item" pressed and the box left empty passes the same way: the option is
saved with no words. The reviewer gets a radio button with nothing beside
it, and can pick it and submit. The editor's and the author's windows then
mark a choice with no name, and the decision email prints the question with
nothing under it.
Basis: probe, 2026-12-29. <sup>f-a16</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 adds the option saved with no words: "Add Item" pressed, the box left empty and "Save" stores it with no warning (`ReviewFormElementForm` checks neither the list nor its rows), a reviewer can pick it, and the editor's and the author's windows and the decision email show no answer (2026-12-29)

<a id="a17"></a>
**A17 — A review form question's answer options are lost after a "Save" refused for an empty question** · 🐞 · medium.
A journal or press manager adds "Response Options" to a review form
question of a choice type ("Radio buttons", "Checkboxes" or "Drop-down
box") and presses "Save" with the "Item" box empty. The save is refused
with "A question is required for the form item. (English)", and the
options stay listed. Once the question is typed, "Save" closes the
window with "Your changes have been saved.", but the options added
before the refusal are gone.
On a new question, it is stored with no options and reopens with "No
Items". On an existing question, its stored options are kept and only
the options added or changed before the refusal are lost; an option removed
with its "×" before the refusal is removed. Options added after the last
refusal are kept, and so are options saved with no refusal in between,
whatever the order in which the type, the options and the question were
filled in.
The manager's way round is to add the options again once the loss is
noticed. Until then reviewers meet the question with nothing to pick,
and if it is required they cannot submit the review.
Basis: probe, 2026-12-29. <sup>f-a17</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 adds the removed option on an existing question: one removed with its "×" before the refused "Save" is removed by the next one, while an added or retyped one is lost (`ReviewFormElementForm`, `ListbuilderHandler`) (2026-12-29)

<a id="a19"></a>
**A19 — A form "Title" change already dropped at "Form Items" is asked about again by the window's "Close"** · 🐞 · low.
A Journal Manager changes a form's "Title" on "Review Form", presses "Form
Items" or "Preview Form" without saving and goes on at "The data on this
form has changed. Do you wish to continue without saving?". The window's
"Close" then asks the same question again, although nothing is left to save:
pressing "Review Form" would show the saved title. Going on closes the
window, and the list and the reopened form keep the saved title.
Basis: probe, 2026-12-29. <sup>f-a19</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 adds "Preview Form" to "Form Items" as a tab after which "Close" asks a second time (`FormHandler`, `containerCloseHandler`) (2026-12-29)

<a id="a20"></a>
**A20 — "Close" drops typed question and description texts of a review form without asking** · ❓ · minor.
A Journal Manager types a question into "Item", or a text into
"Description", in an item's window and leaves by the window's "Close": the
window closes with no question and the text is gone. The same goes for a
"Response Options" row still being typed, and, in a form's own window, for a
changed "Description and Instructions" left by "Close" or "Form Items". A
changed form "Title", a changed "Item type", a ticked box and a fixed row do
count: "Close" then asks "The data on this form has changed. Do you wish to
continue without saving?". "Cancel" never asks (Rules 13a, 14a).
Question: should "Close" ask before dropping these texts, as it does for a
changed "Title" or "Item type"? Lean: yes, a 🐞 (minor): they are the
windows' longest texts and the question already guards the smaller changes,
while "Cancel" closing without asking is what its name says.
Basis: probe, 2026-12-29. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — Saving, copying or (de)activating a review form after another manager added one breaks the "Review Forms" list** · 🐞 · low · crash: script.
A journal or press manager has Settings › Workflow › "Review" ›
"Review Forms" open while another manager, or the same one in another
browser tab, creates or copies a review form. Back on the first page, the
manager saves a form's "Edit" window, ticks or unticks a form's
"Active", or copies a form.
The change is saved and "Your changes have been saved." shows, but
then the page's own script fails, with no error shown. For every form
that was listed before, pressing the arrow before it (its "Settings")
no longer opens its "Edit", "Copy", "Preview" and "Delete" links, and
the other manager's form is not listed. After a "Copy", the copy is
listed first, and the links the manager opened to make the copy stay
on screen on their own, above the first row.
Nothing is lost. Reloading the page, or creating a form there with
"Create Review Form", lists every form with its links again; going to
another side tab and back does not.
Basis: probe, 2026-12-29. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — The files of "Download Review Form" give another answer than the reviewer chose on a radio or checkbox question that had an option deleted** · 🐞 · medium.
An editor who downloads a review made on a review form reads other
answers in the file than the reviewer gave, on a "Radio buttons" or
"Checkboxes" question that lost one of its response options. On a
question with the options A, B, C and D whose B was deleted, a reviewer
who chose D is given as having chosen C, one who chose C as having chosen
nothing, and one who ticked C and D as having ticked only C; only an
answer on A reads right. The PDF and the XML are wrong in the same way.
Every review made on such a form is exposed, because an option can be
deleted only before the form's first review request, or on a copy of the
form before any review.

The Read Review window the file is downloaded from shows the reviewer's
own answers, and so do the reviewer's pages, the author's "Read Review"
and the decision email. Nothing in the file or the window says that the
two differ, so whoever is handed the file is misled.

The deletion is the red "×" on an option in the review form's item
window, offered with no warning. A "Drop-down box" question that lost
an option reads right.
Since: 2024-11-14 (two years) · Basis: probe, 2026-12-29. <sup>f-a22</sup>
<sup>td8</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 walks the case the report's "The fix" leaves out as read in the code, options given in only part of a second form language (`ReviewFormElement::getLocalizedPossibleResponses()`, `reviewFormResponse.tpl`): the editor's window, the files and the decision email give another answer there too; it is A31 of the 3.5 spec (2026-12-29)

<a id="a23"></a>
**A23 — A removed answer option is kept when "Save" is pressed before its row has faded out** · 🐞 · minor.
A journal or press manager removes a "Response Options" row in an
item's window with its red "×" and presses "Save" while the row is
still fading out, within about half a second. When the option was added
in the same window, it is saved; when it was saved before and retyped
in the same window, it is saved with the new text. The window closes
with "Your changes have been saved.", and the item reopens with the
option listed. An option saved before and left as it was is removed
whatever the timing, and a "Save" pressed after the row has gone
stores the rows left.
Since: 2012-11-26 (fourteen years) · Basis: probe, 2026-12-29. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — A reminder slider's handle stops following the mouse after a few drags** · 🐞 · minor.
On "Setup" a Journal Manager drags a reminder slider's handle to 14 and lets
the mouse go a little past the end of the track. Dragged back, the handle
stays at 14, however often it is tried. After drags that end on the track
the same happens from the third or fourth on. A click on the track, or
elsewhere on the form, makes the next drag work, and the arrow keys always
work.
Basis: probe, 2026-12-29 (an automated mouse). <sup>f-a24</sup>

<a id="a25"></a>
**A25 — "Setup" saves a deadline of any size, and a very large one stops "Add Reviewer" from opening** · 🐞 · minor · crash: server.
A mistyped "Default Response Deadline" or "Default Completion Deadline" is
saved whatever its size, with no warning. At 5000 weeks "Add Reviewer"
proposes due dates in 2122, and at 500000 a date in the past. At 10000000
the server fails: "Add Reviewer" does not open for any submission of the
journal, and an "Error" window reads "An unexpected error has occurred.
Please reload the page and try again.", which says nothing of the deadline.
A lower number on "Setup" is the way out.
Basis: probe, 2026-12-29. <sup>f-a25</sup>

<a id="a26"></a>
**A26 — The "Active" tick boxes of "Review Forms" have no name for a screen reader** · 🐞 · minor.
A screen reader announces each box under "Active" as a tick box, without
saying what it is for or for which form.
Basis: probe, 2026-12-29. <sup>f-a26</sup>

<a id="a27"></a>
**A27 — On Workflow Settings the browser's Back changes the address and leaves another tab open** · ❓ · minor.
A Journal Manager presses "Review", "Reviewer Guidance" and "Emails" and
then goes back in the browser. The first Back gives the address of "Reviewer
Guidance" while "Emails" stays open. The second gives the address of
"Review" and opens it at "Reviewer Guidance", not at "Setup". The third
changes nothing on screen, and the fourth leaves the page. A preprint
server's Workflow Settings behave the same with their own tabs.
Question: is the browser's Back meant to step through the tabs? Lean: yes,
and this is a defect, since each press of a tab adds a step to the browser's
history.
Basis: probe, 2026-12-29. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — Reviewers see the lists and quotes of the review guidelines as plain lines, without bullets or numbers** · 🐞 · low.
A manager writes the review guidelines with bulleted lists, numbered lists
and quotes, which the box has buttons for. On step 2 the reviewer reads them
under "Reviewer Guidelines" as plain lines: no bullets, no numbers, no
indent, and no space between paragraphs. The "Review Guidelines" window on
step 3 shows the bullets and the spacing, but not the numbers or the quote's
indent. On a press External and Internal Reviewers meet it alike. The words
are all there, and numbers or dashes typed by hand can stand in for a list.
Basis: probe, 2026-12-29. <sup>f-a28</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 walks what the report does not have, the Internal Reviewer's step 2 on a press (`step2.tpl`), which shows a pasted list as plain lines like the External Reviewer's (2026-12-29)

<a id="a29"></a>
**A29 — A cancelled review request keeps its review form in use, though a declined one does not** · ❓ · minor.
An editor cancels a reviewer's request that carries a review form. The
request goes on counting under "In Review", so the form's row offers "Copy"
and "Preview" only, although no reviewer works on it. A declined request
stops counting [A8](#a8).
Question: should a cancelled request free its form, as a declined one does?
Lean: no, since "Reinstate Reviewer" can bring the cancelled request back,
and its form should then be the one it was sent with.
Basis: probe, 2026-12-29. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — On a "Review Forms" page left open while a form was taken or deleted, actions on that form fail without saying why** · 🐞 · minor · crash: server.
A Journal Manager has "Review Forms" open while an editor sends a request
that carries one of the forms, or another manager deletes one. The page goes
on offering what it offered before. A new title is still saved (Rule 12e);
these actions fail:

- **"OK" in a "Confirm" window** does nothing: "OK" and "Cancel" stay greyed
  out beside a turning wheel until Escape is pressed or the page is
  reloaded. This meets "Delete" on a form a request has taken, and "Copy",
  "Delete" and unticking "Active" on a deleted form.
- **"Save" on a new item**, in a form's window opened before the request:
  the server fails, "Save" greys out and the wheel keeps turning with no
  message. The item is not added. "Cancel" still closes the window.
- **"Edit" on a deleted form**: the server fails, and an empty "Edit" window
  opens under an "Error" window reading "An unexpected error has occurred.
  Please reload the page and try again.".

Nothing is changed in any of these cases, and a reload shows the forms as
they are.
Basis: probe, 2026-12-29. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — A reviewer who works in French is offered only some of a question's answer options, and the editor reads another answer than the one given** · 🐞 · user-visible.
A review form question has the options "First", "Second" and "Third", saved
before French was ticked under "Forms", and a manager later gives French
texts to the last two. A reviewer whose screens are in French is offered
those two only; "First" is missing. On "Radio buttons" and "Checkboxes" the
answer is then kept by its place in the short list: the reviewer who picks
"Troisième", the third, is read as having picked "Second" in the editor's
"Read Review", in the PDF and XML files, in the decision email and on the
reviewer's own page in English. A reviewer who answered "Third" in English
finds nothing marked on their own page in French. Nothing tells either side.
A "Drop-down box" offers the same short list, and its answer reads right.
Basis: probe, 2026-12-29. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — Answer options typed in English alone show no words to a reviewer who works in French** · 🐞 · user-visible.
On a journal with French ticked under "Forms", a manager adds "Response
Options" and types them in the English box, the only one a new row shows
(Rule 16b). "Save" stores each with an empty French text and warns of
nothing. A reviewer whose screens are in French then finds radio buttons and
tick boxes with nothing beside them, or a drop-down of blank entries, and
has to answer blind. A question with no French text, by contrast, is shown
in English. What the reviewer picks reads right to the editor.
Basis: probe, 2026-12-29. <sup>f-a32</sup>

### OMP

<a id="omp2"></a>
**OMP2 — Press wording and the second guideline box** · ✅ · —.
On a press, the library tab reads "Press Library" (journal: "Publisher
Library"), "Restrict File Access" reads "Reviewers will have access to the
submission file only after agreeing to review it.", the completion
deadline's help reads "Weeks allowed for review completion", the "Review
Response Overdue (Automated)" email's subject reads "Manuscript Review
Request" (journal: "Will you be able to review this for us?"), and
"Reviewer Guidance" shows "Internal Review Guidelines" above "External
Review Guidelines" instead of a single "Review Guidelines"; the internal
text goes to Internal Reviewers, the external one to External Reviewers,
and the one "Competing Interests" text to both. Basis: probe, 2026-12-29.
<sup>f-omp2</sup>

<a id="omp3"></a>
**OMP3 — A press's "Internal Review Guidelines" box has no list or quote buttons, unlike the external one** · 🐞 · low.
On a press, a list or quote can be typed into "External Review
Guidelines" but not into "Internal Review Guidelines". On Settings ›
Workflow › "Review" › "Reviewer Guidance", the internal box's toolbar
offers Bold, Italic, Superscript, Subscript and Insert/edit link only,
while "External Review Guidelines" and "Competing Interests" on the same
form also offer Blockquote, Bullet list and Numbered list. A manager
cannot make a list or a quote in the internal guidelines on screen. A list
or quote pasted from another document is kept in the box, but step 2 shows
it to the Internal Reviewer as plain lines [A28](#a28), and only the bullets
come through, in the step 3 window. Basis: probe, 2026-12-29.
<sup>f-omp3</sup>
Report: refresh owed — the pkp-lib session's report of pkp-lib#14128 (2026-12-28, `docs/issues/pkp-lib-14128-lists-in-guidelines-shown-as-plain-lines.md`) shows that review step 2 prints lists as plain lines (`step2.tpl`, one line for both boxes; walked with the external guidelines on `main` and 3.5), so this report's "an internal reviewer sees it as a list", which was read in the code, is wrong, and pasting a list is only half a way round; the 3.5 drive of 2026-12-29 walked it: a list and a quote pasted into the internal box stay after "Save" and a reload, the Internal Reviewer's step 2 shows plain lines, and the step 3 window shows the bullets only (2026-12-29)

### Retired

<a id="a10"></a>
**A10 — What gives "Save" back after a refused save** · ✅ · retired. Overturned: not a bug.

<a id="omp4"></a>
**OMP4 — Every request to a press's public peer-review API address fails with a server error** · ✅ · retired. Not on this version.

<a id="a6"></a>
**A6 — A deactivated recommendation reads "-" in the editor's window** · ✅ · retired. Not on this version.

<a id="a7"></a>
**A7 — Recommendation order is not fixed** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — A recommendation title abandoned in "Edit Recommendation" stays on the row and is stored by the next "Save"** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — On "Reviewer Recommendations", a screen reader announces the "Activate" tick boxes and the status dropdown without a name** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — Whether a recommendation a reviewer has only saved for later is already in use** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — A Journal Manager editing or deleting a reviewer recommendation a reviewer has just used gets an error that does not say why** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — No "Reviewer Recommendations" tab on a press** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — Withdrawn from this register** · ✅ · retired. Kept outside this repo.

<a id="ojs1"></a>
**OJS1 — Withdrawn from this register** · ✅ · retired. Kept outside this repo.

<a id="a18"></a>
**A18 — On "Review Forms", the row's first "Edit" after the form's window was closed opens nothing** · ✅ · retired. Overturned: a test artefact, seen only with the harness's cut animations, never by a person.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` (3.5.0.7): OJS `1838d13871`,
OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp `8b5600c3fc`;
lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS). The older probes,
walks and test runs were driven on the apps' development line unless a note
names `stable-3_5_0` or 3.5; they stay as the history of a claim whose code
reads the same here. "Live-probed 2026-12-29" is the drive of this version
(the commits above) on OJS and OMP, with OPS as the control, on scratch
contexts, each fact in at least two runs per app; its kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U29-stable-3_5_0/K1/k1.js` (the
screen, "Setup", who may open it), `K2/k2.js` (what "Setup" does elsewhere,
the reminders), `K3/k3.js` (the guidance, the anonymizing link, the
recommendations), `K4/k4.js` (the forms list and the form's window) and
`K5/k5.js` (items, answers, languages). The issue reports cited name the
commits each was walked on.

<a id="fn-a"></a>
**a** — The screen is `lib/pkp/templates/management/workflow.tpl`, rendered
by `ManagementHandler::workflow()` (lib/pkp `pages/management/`) and the
app's `SettingsHandler::workflow()`; the "Review" tab is wrapped in
`{if $hasReviewStage}`, computed by `ManagementHandler::hasReviewStage()`
from `Application::getApplicationStages()` (OJS: submission, external
review, editing, production; OMP adds internal review; OPS: production
only). Side tabs: `reviewSetup` (`PKPReviewSetupForm::FORM_REVIEW_SETUP`),
`reviewerGuidance` (`PKPReviewGuidanceForm::FORM_REVIEW_GUIDANCE`) and
`reviewForms` (`ReviewFormGridHandler` fetched into
`reviewFormGridContainer`); no app adds a fourth. The code read for this
spec: ojs `1838d13871`, omp `079b6c4f8`, ops `807f78b9f5`
and lib/pkp `8b5600c3fc` in all three apps, lib/ui-library
`0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS), all of 2026-12-28. Both Vue
forms PUT to the context API (`contexts/{id}`, the app's
`ContextController`) and are validated by the context schema
(`lib/pkp/schemas/context.json`, the app's `schemas/context.json` on top).
Labels: `manager.workflow.title` "Workflow Settings",
`manager.publication.reviewStage` "Review", `navigation.setup` "Setup",
`manager.publication.reviewerGuidance` "Reviewer Guidance",
`manager.reviewForms` "Review Forms"; the library tab is
`manager.publication.library` as each app's locale renders it ("Publisher
Library", "Press Library", "Preprint Server Library"), the last tab
`manager.publication.emails` "Emails". Live-probed
2026-09-05 (Rule 1; OJS and OMP, `manager.maya` and a scratch manager):
heading, tab and side-tab names as quoted. The address: pressing "Review"
writes `#review`, a side tab writes a one-part hash (`#reviewSetup`,
`#reviewerGuidance`, …) that replaces it; a reload on `#reviewSetup` lands
on "Submission" › "Disable Submissions" on both apps (finding A4). A typed
`#review/<sideTab>` (e.g. `#review/reviewerGuidance`) opens that side tab
directly, but the address is rewritten to the one-part
`#reviewerGuidance` on landing, so a reload of it falls back as well; a
typed `#submission/metadata` is rewritten to `#metadata`, which a reload
keeps. Pressing "Review" alone writes `#review`, which a reload keeps
("Review" › "Setup"); pressing "Submission" and then "Review" again writes
`#review` whatever side tab shows (Rule 1b). The tabs are
`<tabs :track-history="true">` wrappers. Live-probed 2026-09-28 (Rules 1a,
1b; A4) on OJS, OMP and OPS, two runs each, scratch contexts: the typed
`#review/reviewerGuidance` and `#review/reviewForms` (OJS, OMP) and
`#submission/metadata` and `#submission/components` (all three apps)
behaved as described; `#review` and `#submission` survived a reload.

<a id="fn-b"></a>
**b** — OPS: `ops classes/core/Application.php::getApplicationStages()`
returns production only (ops `807f78b9f5`), no review stage, so
`$hasReviewStage` is false and the template skips the whole tab; `ops
pages/management/SettingsHandler.php::workflow()` adds nothing
review-related. The OPS tab names quoted in the absence paragraph are the
template's remaining tabs (`manager.publication.submissionStage`,
`manager.publication.library`, `manager.publication.emails`). OMP (omp
`079b6c4f8`): `omp classes/components/forms/context/ReviewGuidanceForm.php`
adds the `internalReviewGuidelines` box before `reviewGuidelines`, whose
label the OMP locale overrides to "External Review Guidelines"
(`manager.setup.reviewGuidelines` in `omp locale/en/manager.po`; OJS
"Review Guidelines"). Read in the code; the screens are note td1.

<a id="fn-c"></a>
**c** — Access: the settings page is `ManagementHandler` with
`CanAccessSettingsPolicy` (permit for `ROLE_ID_SITE_ADMIN`, and for
`ROLE_ID_MANAGER` groups whose `permitSettings` flag is set; the three
manager-level groups, "Journal manager", "Journal editor" and "Production
editor", carry `permitSettings="true"` in `registry/userGroups.xml`, OJS
`1838d13871` and OMP `079b6c4f8` alike). The administrator's reach on a
press is [→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1).
The grids (`ReviewFormGridHandler`, `ReviewFormElementsGridHandler`,
`ReviewFormElementResponseItemListbuilderHandler` through
`SetupListbuilderHandler`) assign their ops to `ROLE_ID_MANAGER` and
`ROLE_ID_SITE_ADMIN` and add the same policy. The forms' PUT goes through
the context API's own manager gate. "Edit" and "Delete" on a form: `
ReviewFormGridRow::initialize()` adds them only when
`getIncompleteCount() == 0 && getCompleteCount() == 0`; the elements grid's
`updateReviewFormElement`/`deleteReviewFormElement` refuse a form that
`ReviewFormDAO::unusedReviewFormExists()` does not report as unused.
Live-probed
2026-09-06 (Actors rows 1–4; OJS, OMP and OPS, one account per level:
`manager.maya`, `editor.diana`, `admin`, `sectioneditor.ana`,
`assistant.rita`, `reviewer.julia`, `author.alex`, `reader.rosa`): the three
manager-level accounts have the collapsed "Settings" group (expanded: OJS
"Journal", "Website", "Workflow", "Distribution", "Users & Roles"; "Press"
on OMP, "Server" on OPS) and reach the page by the typed address
`{journal}/management/settings/workflow`; the others have no "Settings" in
their sidebar and the typed address redirects to
`{journal}/en/user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
(final status 200) reading "The current role does not have access to this
operation.". On OPS `sectioneditor.ana` (Moderator) is denied the same
way. `editor.diana` and `admin` are offered "Create Review Form" and, on a
scratch context's inactive form, "Edit", "Copy", "Preview", "Delete".

<a id="fn-d"></a>
**d** — `PKPReviewSetupForm` (lib/pkp `classes/components/forms/context/`,
lib/pkp `8b5600c3fc`; it has no field for public reviews, and neither
`reviewerFormFooter.tpl` nor `editReviewForm.tpl` a box for them, note td3):
`defaultReviewMode` radio (`manager.setup.reviewOptions.reviewMode`;
options `editor.submissionReview.doubleAnonymous` = 2 "Anonymous
Reviewer/Anonymous Author", `.anonymous` = 1 "Anonymous Reviewer/Disclosed
Author", `.open` = 3 "Open"; schema default 2);
`restrictReviewerFileAccess` (`.restrictReviewerFileAccess`,
`.description`; the OMP locale overrides the description);
`reviewerAccessKeysEnabled` (`.reviewerAccessKeysEnabled`, `.label`,
`.description`); `reviewerSuggestionEnabled`, added by
`addReviewSuggestionControl()` after the one-click box when the app's
context schema has the property (OJS and OMP do);
`numWeeksPerResponse` (`defaultReviewResponseTime` "Default Response
Deadline", help `numWeeksPerResponse`), `numWeeksPerReview`
(`defaultReviewCompletionTime` "Default Completion Deadline", help
`numWeeksPerReview`, which OJS overrides to "Weeks allowed to complete the
review"; lib/pkp and OMP "Weeks allowed for review completion"),
`numReviewsPerSubmission` ("Minimum Confirmed Reviews Required"), all
`FieldText` size small; schema: integer, `nullable`, `min:0`, defaults 4,
4, 0, so the API's validator answers `validator.integer` "This is not a
valid integer." and `validator.min.numeric` "This must be at least 0.".
The four `FieldSlider`s: min 0, max 14, `minLabel` "None", `valueLabel`
"{$value} days before due date" / "{$value} days after due date",
`valueLabelMin` "No reminder set"; schema integer `min:0` with no default.
`FieldSlider.vue` (lib/ui-library `0f33b2fc`) prints that text in a plain
bordered box beside the track (`displayedValue`), no input; the track is
PrimeVue's `Slider` with `step` 1 (note td4).
Effects: `ReviewerForm::initData()` (lib/pkp
`controllers/grid/users/reviewer/form/`) presets `reviewMethod` from
`defaultReviewMode` (double-anonymous when unset).
`reviewerSuggestionEnabled` is read by `PKPSubmissionHandler` (the wizard
step) and `PKPSelectReviewerListPanel` / `PKPDashboardHandler` (the
suggestions panel). Rule 2's refusal shape (`form.errorOne` "Please
correct one error.", `form.errorMany`, `form.errorGoTo` "Go to {label}:
{message}", `form.errorNext` "Jump to next error") is the shared Vue
form's; the page notice is `form.errors` "The form was not saved because
{count} error(s) were encountered. Please correct these errors and try
again." raised on the `400`; the "Saving"/"Saved" text is the form's
`role="status"` footer; live-probed 2026-09-06 (Rule 2, scenario 2; OJS and
OMP): the `form.errorGoTo` buttons sit in a screen-reader-only list
(`ul.-screenReader`) and are never visible, the summary and "Jump to next
error" render at the foot beside "Save" (`.pkpFormErrors`), and the badge
sits directly under the box (label, help, box, badge). The email "Your
review assignment has been changed for {journal}", sent when the editor
changes an assignment's dates, links the plain
`reviewer/submission?submissionId=…` address with no key; only requests and
reminders carry the one-click `invitation/accept?id=N&key=…` link
(live-probed 2026-09-06, Rule 5; OJS and OMP).
Live-probed 2026-12-29 (Rules 5, 6): so do the requests to a reviewer
created or enrolled in the window, while "Resend Review Request" and
"Reinstate Reviewer" send the plain address; the step, the panel and the
list of suggestions gone once the box was off again. Live-probed 2026-09-05
(Rules 2, 3, 6, 8; Fields "Setup"; OJS and OMP, `manager.maya` read-only on the seeded contexts and a
scratch manager on scratch contexts): every label, help text, option and
default as quoted; `abc`, `-1` and `2.5` refused in both number boxes with
the strings quoted and a `400`, the "Open" radio chosen in the same edit
not saved; an emptied deadline saved blank, an emptied minimum saved as
"0"; a successful save answered `200` with no page notice and "Saved" gone
after 5 s; a side-tab switch with edits kept them (no dialog recorded), a
reload showed the saved values (no `beforeunload` prompt). "Minimum
Confirmed Reviews Required" 1 printed "Minimum number of confirmed reviews
required: 1." above "Awaiting responses from reviewers." (the accepted
state) and 0 removed the line; live-probed 2026-09-06 (Rule 8; OJS and
OMP): the first line stayed after the review was submitted ("New reviews
have been submitted." under it) and after "Read Review"; the wording once
enough reviews are confirmed is note td6. The confirmed statuses are
"Complete" and "Reviewer Thanked" (`useSubmission.js`, lib/ui-library `0f33b2fc`). The
suggestion box added the wizard step "5 Reviewer Suggestions" before "6
Review" on both apps; with the box on and no suggestion entered, nothing
on the review stage or in Add Reviewer mentions suggestions (2026-09-06),
and the editors' side with a suggestion entered is Rule 6's 2026-12-29
drive. After a refusal `Form.vue` `fieldChanged()` drops a changed box's
error, which gives "Save" back with the last one (note td5). Live-probed
2026-09-30 (Rule 2; OJS and OMP, two runs, a scratch Journal Manager, a
scratch Editor and `admin` on scratch contexts): "Default Response
Deadline" 4 typed over as 7 still read 7 after "Reviewer Guidance" and
back and after "Submission" › "Review" (address `#review`, "Setup"
shown), and a reload showed 4; no browser dialog at any step.
Live-probed 2026-12-29 (Rules 2, 2b), both forms: unsaved edits kept through
the side tabs, "Submission" and "Emails", also when "Setup" was saved
meanwhile; dropped by a reload and by the sidebar's "Distribution". The
Enter key in a box of "Setup" sends nothing.

<a id="fn-e"></a>
**e** — `PKPReviewGuidanceForm`: `reviewGuidelines` and
`competingInterests` are multilingual `FieldRichTextarea`s (toolbar bold,
italic, super/subscript, link, blockquote, lists); `showEnsuringLink` is a
`FieldShowEnsuringLink` (extends `FieldOptions`; option label
`manager.setup.reviewOptions.showAnonymousReviewLink`, whose `<button>` the
Vue field turns into the dialog `review.anonymousPeerReview.title` "How to
ensure all files are anonymized" with the body `review.anonymousPeerReview`
and "OK"). Effects: the reviewer wizard's step 2 and step 3 link
(`PKPReviewerReviewStep2Form`, `step3.tpl`) and the step-1 competing
interests section (`PKPReviewerReviewStep1Form`), owned by the
reviewer's-review spec; the upload window's link:
`PKPSubmissionFilesUploadBaseForm::fetch()` adds the `ensuringLink`
`LinkAction` (a `ConfirmationModal` with the same title and text) when
`showEnsuringLink` is on and the stage is submission, internal review or
external review. Form languages: `ManagementHandler::getSupportedFormLocales()`
feeds the forms' `locales`; the seeded and scratch contexts have `en` as
their only form locale (seed-facts.md). Live-probed 2026-09-06 (Rule 16,
Fields "Reviewer Guidance"; OJS and OMP, a scratch context with French
ticked under "Forms" in Settings › Website › Setup › Languages): the form
gained the "French"/"English" switch at its top and no box gained a tab,
each box carried "0/2 languages completed" while empty, "French" revealed
"Review Guidelines in French" (OMP "Internal Review Guidelines in French",
…; where it stands: note td9), "Setup" gained no language control, and the
French guidance reached a reviewer reading the wizard in French; the
French "Forms" box was unticked on the fresh scratch context, so the
one-language premise holds. Live-probed 2026-09-05 (Rules 10,
11; Fields "Reviewer Guidance"; OJS and OMP, scratch contexts with a
throwaway manager, an external reviewer and, on OMP, an internal reviewer;
a second untouched context as the control): box labels and order as
quoted, no help text; the words are a `<button>` inside the label and the
window's only control is the header "Close"; the typed guidance and policy
reached the reviewer's steps 1, 2 and 3 with the strings quoted in Rule
10, the control context showed none of them; the upload windows of the
Submission and Review stages ("Upload Submission File", "Upload Review
File") carried the link only with the box on, opening the same text with
"OK" and "Cancel"; on OMP the internal box reached the internal round's
reviewer and the external box the external round's.
Live-probed 2026-12-29 (Rules 10, 11, 16c): the texts as stated, for
External and Internal Reviewers. With only the French texts written, a
reviewer with English screens read them on steps 1, 2 and 3 and in both
windows. The link was read in each window Rule 11 lists, for the Site
Administrator, the managers, a Section Editor and a Funding Coordinator, and
with the box off in the upload windows of the Submission and Review stages
(on a press the internal stage too) and in the Author's; discussion windows
on Copyediting and Production were not opened. Ticking a language under
"Forms" says "Locale settings saved." while the page's script fails in the
background, with nothing on screen ("Cannot read properties of undefined
(reading 'filter')"): the *Languages & locales* screen's.

<a id="fn-f"></a>
**f** — Grid: `ReviewFormGridHandler` (lib/pkp
`controllers/grid/settings/reviewForms/`): title `manager.reviewForms`,
action `createReviewForm` ("Create Review Form", `AjaxModal`), columns
`name` ("Title"), `inReview` ("In Review", `getIncompleteCount()`),
`completed` ("Completed", `getCompleteCount()`), `active`
(`selectStatusCell.tpl`, a checkbox whose click runs the
`activateReviewForm`/`deactivateReviewForm` `RemoteActionConfirmationModal`
with `manager.reviewForms.confirmActivate` / `confirmDeactivate`);
`initFeatures()` adds `OrderGridItemsFeature` ("Order",
`grid.action.order`; finish controls `common.done` "Done" and
`grid.action.cancelOrdering` "Cancel ordering"); rows ordered by `seq`
(`ReviewFormDAO::getByAssocId()`, `getActiveByAssocId()` `ORDER BY rf.seq`).
The counts: `ReviewFormDAO` sub-selects on `review_assignments` with
`declined <> 1`, split on `date_completed`. Row actions
(`ReviewFormGridRow`): `edit` and `delete` under `$canEdit` (both counts
0), `copy` (`manager.reviewForms.confirmCopy`), `preview` (the edit op with
`preview=1`). `editReviewForm()` renders
`controllers/grid/settings/reviewForms/editReviewForm.tpl`: tabs
`manager.reviewForms.edit` "Review Form", `manager.reviewFormElements` "Form
Items", `manager.reviewForms.preview` "Preview Form"; `{if !$canEdit}
disabled: [0, 1]{/if}` and `selected: {if $preview}2{else}0{/if}`.
`ReviewFormForm` (`manager/reviewForms/reviewFormForm.tpl`): `title`
required (`FormValidatorLocale`, `manager.reviewForms.form.titleRequired`),
`description` rich, both multilingual; a new form gets `active = 0` and
`REALLY_BIG_NUMBER` then resequenced. `copyReviewForm()` inserts the form
inactive at the end and copies every element; `deleteReviewForm()` requires
both counts 0 (and clears `reviewFormId` on any assignment, moot by then);
`deactivateReviewForm()` checks only `getActive()` (finding A2). Every
mutating op ends in `NotificationManager::createTrivialNotification()`
("Your changes have been saved.") and a `DataChangedEvent` that redraws
the grid; the ordering feature's `saveSequence` raises no notification. Items: `ReviewFormElementsGridHandler`
(title "Form Items", action `createReviewFormElement` "Create New Item",
column `question` "Item" capped at 220 characters of text, ordering
feature); `ReviewFormElementGridRow` adds `edit` and `delete`
(`manager.reviewFormElements.confirmDelete`); `ReviewFormElementForm`
(`manager/reviewForms/reviewFormElementForm.tpl`): `question` required
(`questionRequired`), `description`, `required`, `included` (default 1 on a
new item), `elementType` required (`elementTypeRequired`; options
`ReviewFormElement::getReviewFormElementTypeOptions()`: 1 "Single word text
box", 2 "Single line text box", 3 "Extended text box", 4 "Checkboxes (you
can choose one or more)", 5 "Radio buttons (you can only choose one)", 6
"Drop-down box"), the listbuilder
`ReviewFormElementResponseItemListbuilderHandler` (title
`grid.reviewFormElement.responseItems` "Response Options", column
`manager.reviewFormElements.possibleResponse` "Selection", "Add Item")
enabled by `togglePossibleResponses()` for the three multiple-response
types, with the `alert()` `manager.reviewFormElement.changeType`; on save a
non-choice type stores `possibleResponses = null`. Preview:
`PreviewReviewForm` renders `manager/reviewForms/previewReviewForm.tpl`
(title, description, then `reviewer/review/reviewFormResponse.tpl`, the
same template the wizard's step 3 uses; a required item gets the section's
required mark). OMP still ships an unused legacy
`templates/controllers/grid/settings/reviewForm/previewReviewForm.tpl`
(mock inputs per type) that nothing renders. Effects of `included`:
`PKPReviewController::getReviewFormResponses()` `authorFriendly`,
`reviewDownload.tpl` `authorFriendly`, and the decision email's
`ReviewerComments` mail trait skip elements with `getIncluded()` false;
`required` is enforced by `ReviewFormElementDAO::getRequiredReviewFormElementIds()`
in the wizard's step 3. Live-probed 2026-09-05 (Rules 12–15; Fields "Review
Forms"; OJS and OMP, scratch contexts with a throwaway manager, and
submissions in review with an accepted and a declined reviewer where the
counts were read): the empty list and the empty items list both read the
generic "No Items" (`grid.noItems`), never the locale's own empty strings;
the windows are headed "Create Review Form", "Edit" (form and item alike),
"Preview", "Create New Item"; every save and every confirmed action
showed the page notice "Your changes have been saved."
(`common.changesSaved`), an item's "Delete" › "OK" excepted (see the
2026-11-30 probe below), and the form window
closed on its own save; the confirmations are page windows headed
"Confirm" with "OK" / "Cancel"; a copy kept the title verbatim and the
items in the source's current order; ordering's "Done" showed no notice;
the counts read 1 / 0 with one accepted and one declined assignment and
0 / 1 after the review was submitted; the in-use row offered "Copy",
"Preview" only, its "Preview" window opened on "Preview Form" with the two
other tabs `ui-state-disabled` and inert; the item with `included` off was
absent from the author's "Review: {title}" window and present in the
editor's review window with its "Download Review Form"
button; a journal section's "Edit" window listed the active form only and
its choice preselected the form in Add Reviewer, while a press series
window has no "Review Form" list. Add Reviewer showed no "Review Form"
`select` at all while no form was active (`ReviewerForm::fetch()` renders
the list only with active forms). The listbuilder's "Add Item" is a plain
link never disabled, the `select` carries no `onchange`, so
`togglePossibleResponses()` and its `alert()` never run (finding A5); no
column header row is rendered. In the preview, "Single word text box" and
"Single line text box" are both `<input type="text">`, the single-word
one rendered `size=$fbvStyles.size.SMALL` by `reviewFormResponse.tpl`
(the drop-down `MEDIUM`); the required mark
is `<span class="req">*</span>` after the question and the description a
paragraph before the control. Live-probed 2026-09-06 (Fields "Review
Forms", Rules 12, 14, 15, 16; OJS and OMP): "Order" is present but hidden
on the empty and the one-row forms list and on the empty items list, and
appears with the second form; the empty "Title" and the unchosen "Item
type" are refused in the browser with "This field is required."
(`form.required`), so `titleRequired` and `elementTypeRequired` are never
reached through the screen, while an empty "Item" with a type chosen
reaches the server's `questionRequired` notice "A question is required for
the form item. (English)" with nothing under the box; a completed
review's "Edit" window had no "Review Form" list with
an active form present, while a review in progress had the list with its
own form selected; the required item let "Submit Review" and its "Are you
sure you want to submit this review?" confirmation run, then step 3 stayed
with "This field is required." under the item; with French ticked under
"Forms", "Title" and a "Response Options" row gained a "(French)" twin
(`title[fr_CA]`, `newRowId[possibleResponse][fr_CA]`) and each rich-text box a
"French" editor, hidden until the English box was focused, the toolbar's
globe icon revealing nothing, and a reviewer reading the wizard in French
saw the French item text with the untranslated title, description, items
and options in English. Live-probed 2026-11-30 (Fields "Review Forms",
Rules 13–16, findings A16 and A17; OJS and OMP, two runs each on scratch
contexts with a throwaway manager, reviewers, author and editor; OPS as
the no-"Review"-tab control): the `questionRequired` notice is the page
notice (`.pkpNotification`) outside the window, the window staying open;
"Order" over "Form Items" is hidden with one item, shows with the second
and hides again when a delete leaves one; an item's "Delete" › "OK"
removed the row with no notice within five seconds; the single-word box
measured 212 px against the single-line box's 848 on step 3 (266 against
1062 in the preview) and the extended box is `rows=4`; a changed
unsaved form "Title" left by "Form Items" or "Close", and an item window
left by its "Close" with typed text and a changed type, raised the
`confirm()` "The data on this form has changed. Do you wish to continue
without saving?", accepted in every run (the title reopened as saved; the
other answer was not tried; pressing "Review Form" again before "Close"
showed the saved title and raised no second question); a saved radio
switched to "Drop-down box" and
then "Checkboxes" kept its rows; no response of 500 or more, page error
or console error in any run. Live-probed 2026-12-01 (Rules 13, 13a, the
retired A18; OJS and OMP `main`, `rvaca` and `admin`, two runs each;
`shared/playwright/checks/U29/I1201/u29-i1201.js`): with the page's own
animations, the row's "Edit" pressed as soon as the window was gone
opened it at every press, 54 of 54 (after "Close" three times in a row,
after "Form Items" › "Close", after a changed "Title" › "Close", after
Escape, after "Save"); the link is disabled (`href="#"`) from the
window's opening until about 350 ms after "Close", and meanwhile the
sliding window (gone after 435-476 ms) and its overlay cover the row, so
no press reaches a disabled "Edit". With the harness's cut animations
(the kit, the suites) the window is gone within 60 ms and "Edit" is on
top while still disabled by `ModalHandler.modalClose`'s 300 ms clean-up,
so a press then opens nothing and sends no `edit-review-form` request,
and the second opens (12 of 12 per app; after "Save" the redrawn row
opened at once): the former A18, a test artefact (patterns.md pitfall
4g). "Cancel" (`cancelForm()`, which unregisters the form before closing)
closed the window in 436-463 ms with no `confirm()`, unchanged and after
a changed "Title", the title kept after a reload; Escape with the English
"Title" changed and the focus moved by Tab into the `title-fr_CA` box
left the window open for 10 seconds with no dialog, while Escape with the
focus on the window's heading asked the question and closed after going
on, and on an unchanged window closed it with no question. Live-probed
2026-12-04 (Rules 13, 13a, A21; OJS and OMP `main`, a scratch Journal
(Press) manager, two runs each;
`shared/playwright/checks/U29/INC1204/inc1204.js`, parts `window` and
`esc1`): the window, the preview, "Save", "Cancel", the reopening and
the greyed-out tabs of a form in use as stated; Escape pressed with the
cursor in the English "Title" box, on the two-language form and on a
one-language form, changed or unchanged, and in the French box, left
the window open with no dialog 3-4 s later, while with the focus on the
window's heading a changed "Title" asked and an unchanged one closed at
once; the `confirm()` at "Close" dismissed left the window open with the
changed "Title"; with the "Title" changed and the window open, going to
Settings › Website raised one `beforeunload` question, accepted, and the
list and the reopened form kept the saved title. Live-probed 2026-12-18
(Fields "Review Forms", Rules 12–15, A22; OJS and OMP `main`, three
runs each on scratch contexts in open review mode, OPS as the
no-"Review"-tab control; `shared/playwright/checks/U29/I1218/i1218.js`):
Rules 12–15 and the "Response Options" row as stated; each option row's
red "×" (the listbuilder's delete, `deleteItemHandler_`) removed the row
with no `confirm()`, "Save" stored the rest under their old keys
(`ReviewFormElementForm::deleteEntry()` unsets one, so a removed second
row leaves `{"0":"Alpha","2":"Gamma","3":"Delta"}`), and the item
reopened with the rows left; "Copy" stored the copy's options with the
same keys. No response of 500 or more and no page error.
Live-probed 2026-12-21 (Fields "Response Options", Rule 14a, A23;
OJS `main` two runs, OMP `main` four, scratch contexts with an inactive
form of "Radio buttons" items each holding "Yes" and "No";
`shared/playwright/checks/U29/I1221/i1221.js`): the red "×" runs
the grid's `deleteElement()` (`GridHandler.js`), a jQuery
`fadeOut(500)`, the row staying in the page as `tr.gridRowDeleted`
until the fade ends; it left the page
504–748 ms after the click, with no dialog. In an item's "Edit"
window, "No" removed by its "×" then the window's "Close" raised one
`confirm()` "The data on this form has changed. Do you wish to continue
without saving?" (OMP r3, r4; OJS r1, r2; accepted, the window
closed), and "Cancel" none (all six runs); the item reopened with
"Yes" and "No" both times. `deleteItemHandler_` triggers `formChange`
only for a row with a `rowId`, a saved one; the "×" on a row added in
the same window was not driven with "Close". No response of 400 or
more and no page error.
Live-probed 2026-12-29 (Fields "Review Forms", Rules 12 to 16): the list,
the windows, the refusals, the counts, "Copy", "Delete", "Order" and the
item window as stated, also on a journal and a press made by hand. A
reviewer's "Edit" window with no active form left had no list; a completed
review kept its form on "OK". From a list or a window opened before a
request took the form, a new "Title" was saved and read by the reviewer. The
unsaved changes of Rules 13a to 13e and 14a were tried one by one, the
cursor in the box and out of it, on new and saved items. A reviewer with
French screens read a French item text beside an untranslated title,
description and items in English; the options are notes [f-a31](#fn-f-a31)
and [f-a32](#fn-f-a32).

<a id="fn-g"></a>
**g** — OJS only. The six are constants, not records:
`ReviewAssignment::getReviewerRecommendationOptions()` (lib/pkp
`classes/submission/reviewAssignment/`, `8b5600c3fc`) returns
`common.chooseOne` "Choose One" and then `reviewer.article.decision.accept`
"Accept Submission", `.pendingRevisions` "Revisions Required",
`.resubmitHere` "Resubmit for Review", `.resubmitElsewhere` "Resubmit
Elsewhere", `.decline` "Decline Submission" and `.seeComments` "See
Comments"; the review stores the choice in `recommendation`. `ojs
templates/reviewer/review/reviewerRecommendations.tpl` (`1838d13871`) prints
them as a `select`, on the wizard's step 3 and, through `ojs
templates/controllers/grid/users/reviewer/readReview.tpl`, in the editor's
window, where it is not required. No settings screen, form or API of OJS
writes to the list. OMP has neither template. Read in the code; the screens
are note td10.

<a id="fn-h"></a>
**h** — `HasReviewDueDate` trait (lib/pkp
`controllers/grid/users/reviewer/form/traits/`):
`getReviewResponseDueDate()` is `Carbon::today()->endOfDay()->addWeeks(n)`
with `n = numWeeksPerResponse`, falling back to
`REVIEW_RESPONSE_DEFAULT_DUE_WEEKS = 3` when the setting is 0 or empty;
`getReviewSubmitDueDate()` the same with `numWeeksPerReview` and
`REVIEW_SUBMIT_DEFAULT_DUE_WEEKS = 4` (finding A3). `ReviewerForm::
initData()` calls `getDueDates($context)` for the Add Reviewer window;
the one-click invitation's lifetime is `(numWeeksPerReview + 4) * 7` days
(`ReviewerAccessInvite::getExpiryDays()`). The scenario API's
`reviewRounds[]` builder stamps dates the same way (scenarios.md).
Live-probed 2026-09-05 (Rule 7, finding A3; OJS and OMP, scratch contexts):
with 4 / 4 both dates were today + 28 days; with 2 / 5, today + 14 and + 35;
with 0 / 0 and with both boxes emptied, today + 21 and + 28; the accepted
request's row kept "Review due: {date}" throughout.
Live-probed 2026-12-29 (Rule 7, A3): 4 / 4, 2 / 5 and 1 / 7 gave their own
dates and 0 or an emptied box today + 21 and + 28, each box on its own, in
all three ways of adding a reviewer; "Resend Review Request" on a request
first made at 4 / 4 proposed today + 14 and + 35 at 2 / 5.

<a id="fn-i"></a>
**i** — The clock is `PKP\task\ReviewReminder` (lib/pkp `classes/task/`),
registered `->daily()` in `ojs classes/scheduler/Scheduler.php` and `omp
classes/scheduler/Scheduler.php` (OPS registers none). It iterates
`Repo::reviewAssignment()->getCollector()->filterByIsIncomplete(true)`
(notified, not completed, not declined, not cancelled), skips submissions
whose status is not `STATUS_QUEUED`, and reads the four `numDays…` settings
per context. With `dateConfirmed` null and `dateReminded` null it sends
`ReviewResponseRemindAuto` when `numDaysBeforeReviewResponseReminderDue > 0`
and the response due date is ahead by at most that many days; with
`dateReminded` set, when `numDaysAfterReviewResponseReminderDue > 0`, today
is past the due date by at least that many days and the last reminder
predates the due date. After confirmation the same two branches run on the
review due date with the submit thresholds and `ReviewRemindAuto`. The
"after" branch sits inside `else` of `dateReminded === null` (finding A1).
The job `PKP\jobs\email\ReviewReminder` builds the mailable from the
template (`REVIEW_RESPONSE_OVERDUE_AUTO`, name
`mailable.reviewResponseOverdueAuto.name` "Review Response Overdue
(Automated)", subject `emails.reviewResponseOverdueAuto.subject` "Will you
be able to review this for us?", which the OMP locale overrides to
"Manuscript Review Request"; `REVIEW_REMIND_AUTO`, name "Review
Reminder (Automated)", subject "A reminder to please complete your
review" on both apps; names and subjects read on the "Manage Emails" page,
reached from the "Add and edit templates" link of Settings › Workflow ›
"Emails", live-probed 2026-09-06 on OJS and OMP), from
`contactEmail`/`contactName`, mints a `ReviewerAccessInvite`
when `reviewerAccessKeysEnabled`, sends, sets `dateReminded` and
`reminderWasAutomatic`, logs the email
(`SubmissionEmailLogEventType::REVIEW_REMIND_AUTO`) and the event
(`SUBMISSION_LOG_REVIEW_REMIND_AUTO`,
`submission.event.reviewer.reviewerRemindedAuto` "An automatic reminder
email was sent to to {$recipientName} regarding their review assignment",
lib/pkp `8b5600c3fc`, `locale/en/submission.po`; note td7).
`ReviewerAction::confirmReview()` resets `dateReminded` and
`reminderWasAutomatic` on accept or decline. The test installs run with
`[schedule] task_runner = Off` and `[queues] job_runner = Off`
(seed-facts.md), so nothing sends a reminder there by itself.
Live-probed 2026-12-29 (Rules 9 to 9e and the reminder side effect; OJS and
OMP, two runs each), the task started by hand as in footnote
[f-a1](#fn-f-a1), days passing by moving a request's dates in the database:
with "Before" at 4 and "After" at 2, a due date 5 days ahead sent nothing,
4, 3 and 1 days ahead one email, the due day nothing; 1 day past nothing and
2 or 9 days past one email, for a reviewer reminded ahead of the date; a
second run the same day nothing. Requests in the latest round after "Request
Revisions" were reminded; those of an earlier round, of a declined
submission and of one in Copyediting were not, nor, on OMP, an internal
request once the submission was in external review. Both emails came from
the principal contact, with the personal link when the box was on and the
plain address when it was off, and a subject edited on "Manage Emails" was
the next reminder's.

<a id="fn-i2"></a>
**i2** — No screen shows the schedule ("once a day"):
`php lib/pkp/tools/scheduler.php list` prints `0 0 * * *` for the task on
OJS and OMP (2026-12-29).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-29 (Purpose; Rules 1, 1a, 1b): the top tabs,
their order, the side tabs and the addresses (`#review`, `#reviewSetup`,
`#reviewerGuidance`, `#reviewForms`) as stated; no "Reviewer
Recommendations" and no "Tasks and Discussions" tab. OPS shows "Submission",
"Preprint Server Library" and "Emails" to the manager, to an administrator
with a manager role, and on the seeded server, and no other Settings page
holds a review setting.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-29 (Actors; one account per level on scratch
contexts, and the seeded accounts): the Journal Manager, the Editor and the
Production Editor open the screen from the sidebar and save it. An
administrator with any role in a journal has the sidebar's way; on a press
and a preprint server only a manager-level role opens the page. With no role
at all (a state made in the database, since the test installs give the
administrator a manager role in every journal) the journal's page opened and
saved by its address, with no side menu
(`lib/pkp/templates/layouts/backend.tpl` prints it only for a user with a
role in the context), and the press and the server answered "The current
role does not have access to this operation.". The four other roles of the
row, and Guest Editor, Funding Coordinator, Copyeditor, Subscription Manager
{OJS}, Editorial Board Member and Internal Reviewer {OMP}, are refused. A
Reader's sidebar kept "New Submission" with "Disable Submissions" on, in all
three apps.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-29 (Rule 4): no box about public reviews on
"Setup", in "Add Reviewer" (a reviewer picked, and "Create New Reviewer") or
in a request's "Edit" window, for a Journal Manager, an Editor and a Section
Editor, with the default review mode at the install default and at "Open".

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-29 (Fields "Set Reminders for Review"): on all
four sliders the labels, the default, the keys, the click on the track and
the texts of the box as stated; the box has no input, and a click there
followed by 9 changed nothing; saved at 3, all four read "3 days …" on the
same page and after a reload. Dragging: note [f-a24](#fn-f-a24).

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-29 (Rule 2a), three runs: with `abc` in one
box and `-1` in another refused, a change to an unrefused box and the first
refused box corrected left "Save" greyed out; the second one's first change,
the caret still in the box, gave it back, and the save went through and held
after a reload. A refused box changed to another bad value gave "Save" back
as well, and the next save was refused again.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-29 (Rules 8 to 8d), every state read on the
same page and after a reload: the first line as soon as the number is saved,
also with nobody assigned; an accepted, a submitted and a "Review Viewed"
review not counted; "Confirm" ("Complete"), "Thank Reviewer" ("Reviewer
Thanked") and a request with no review confirmed in "Review Details"
counted; a declined one confirmed not counted. With 2 required the first
line stood alone with the only review confirmed, with one confirmed and one
declined, and with both declined; a round with only cancelled requests was
not driven. The question before a decision was read on every button of the
stage at one of two confirmed, at two of two and at 0, on OMP's internal
stage too.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-29 (Rules 9 to 9e), the task started by hand
(footnote [f-a1](#fn-f-a1)) and the jobs it queued run: the "Activity Log"
row reads "to to"; a second row, "An email has been sent: {subject}", opens
the letter by its "View Email". The reviewer row itself shows nothing of the
reminder: its "History" has a line "{date} Reminder", one line with the
latest date, for an automatic reminder and for "Send Reminder" alike, gone
once the reviewer accepts.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-29 (Rule 14b, A22): with the second row of
four deleted, the pick on the row right after it read as nothing and the
pick on the last row as the row above, in the PDF and the XML, on "Radio
buttons" and "Checkboxes"; the drop-down right throughout. The same with the
second row of five and the first of four deleted; right with the last one
deleted. "Read Review", the reviewer's own pages, the author's "Read Review"
and the "Decline Submission" and "Request Revisions" letters gave the row
picked. The Read Review window has no control that edits an answer.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-29 (Fields "Reviewer Guidance"; Rules 16 to
16d), French ticked under "Forms": the switch, the globe with its text shown
while the pointer rests on it, and the French boxes to the right of the main
ones, at 1280 and at 800 pixels wide, open from the start when the screens
are shown in the second language. A French box is headed "French"; its full
name "… in French" is only read out by a screen reader, as "(French)" is on
a form's text boxes. "Setup" has no language control. In the forms windows
the French boxes as stated in Rule 16b; with one form language there are
none.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-29 (Rules 17, 18): step 3 offers "Choose One"
and then the six in the order stated, on a scratch journal and on one made
by hand. No tab of Settings › Workflow, Distribution, Website, Journal or
Users & Roles holds them, for the Journal Manager and the Site
Administrator, nor do the site's own settings. "Read Review" is preset to
the reviewer's choice; another one saved with "Confirm" shows on the
reviewer row and on the reviewer's own step 3, and "Cancel" changes nothing.
A press shows no recommendation in either place.

<a id="fn-s0"></a>
**s0** — Scratch journal: `POST scenarios/context` with a throwaway
`manager`, an `externalReviewer` and an `author` in `users[]` (a seeded
reviewer is not enrolled on a scratch context, so the reviewer must be
created there), then `POST scenarios/submission` with
`decisions: ['sendExternalReview']` and `reviewRounds: [{reviewers:
[{username, status: 'accepted'}]}]` where a request is needed; `review:`
and `reviewForms[]` passthrough keys (scenarios.md "Configuring a scratch
context") seed the configured ends where a scenario starts from them
(scenario 7 seeds an active form with no required item and two
`externalReviewer`s carrying it through `reviewForm:`, one `accepted` and
one `completed`; scenario 1's request is seeded before the save, at the
defaults; the context keys of scenarios 13 to 17 are in their own
footnotes). Access checks and scenario 12: the seeded journal `publicknowledge` with
`manager.maya`, `editor.diana`, `sectioneditor.ana`, `assistant.rita`,
`reviewer.julia`, `author.alex`, `reader.rosa` (passwords: the username
twice; `admin` / `admin`). Scenario 11: the seeded OPS server with
`manager.maya`; the journal and press controls, those of scenarios 16 and
17 included, with the same account.
The daily reminder task (scenario 15) is started with
`php lib/pkp/tools/scheduler.php test --name='PKP\task\ReviewReminder'`
from the application's folder, then the jobs it queued with
`php lib/pkp/tools/jobs.php run`; it goes over every journal of the install.
Mail is read in the mail catcher (Mailpit, `http://127.0.0.1:8025`),
scoped by the throwaway reviewer's address; scenario 1's absence read
needs a positive control the same way (scenarios.md "Mailpit"); only
scenario 15 expects mail.

<a id="fn-s1"></a>
**s1** — Scenario 1 exercises Rules 2, 3, 7 and the sliders' saving; the
Add Reviewer read is the effect end of Rules 3 and 7 (`ReviewerForm::
initData()`). The scratch journal starts at the install defaults (seed-facts
"Settings › Workflow › Review on the seeded journal", 2026-09-04).
Live-probed 2026-09-05 in parts (footnotes d, h): the sliders set by
keyboard saved and read back after a reload; "Open" and a 2-week response
deadline reached Add Reviewer. For the test author (2026-09-06): a mouse
drag lands where the pointer is released and is not pixel-exact (a drag
from the left end read 2), so the suite sets the slider by keyboard (focus
it, Home, then ArrowRight three times) and reads "3 days before due date"
in the box beside the slider (`displayedValue`, no input: footnotes d and
td4, 2026-12-29). The absent box about public comments: note td3, read beside
the "Review Type" radios in "Add Reviewer".

<a id="fn-s2"></a>
**s2** — Scenario 2: the context schema's `integer` and `min:0` rules and
the Vue form's per-field error rendering (footnote d). Live-probed
2026-09-05 with `abc`, `-1` and `2.5` (the decimal is refused like the
letters) in "Default Completion Deadline", the mode change in the same
edit unsaved after the refusal, both apps. The ""Save" after the refusal"
step: note td5, 2026-12-29.

<a id="fn-s3"></a>
**s3** — Scenario 3: the Vue tab switch keeps the page and the form's
state; only a reload re-reads the saved values. Live-probed 2026-09-05 on
"Setup" (a deadline and a slider) and "Reviewer Guidance" (a guideline
text) on both apps: no dialog on the switch, values still present on
return, saved values after the reload, no `beforeunload` prompt.
Live-probed 2026-09-28 (Rule 2), OJS and OMP, two runs: "Default Response
Deadline" changed from 4 to 9 and not saved, then a reload: no page-leave
question, and "Setup" read 4 once "Review" was opened again. The
"Through "Submission"" step presses the top tabs "Submission" and
"Review" with the edit still unsaved (footnote d, 2026-09-30: "Setup"
shown, address `#review`, the typed value kept); the reload after it
reads only the box, as every reload here (A4). The "Reviewer Guidance"
step: footnote d, 2026-12-29 (kept through "Submission", dropped by the
sidebar's "Distribution", no dialog).

<a id="fn-s4"></a>
**s4** — Scenario 4: `reviewGuidelines` and `competingInterests` saved
through the guidance form; the wizard's step 1 and 2 rendering is the
reviewer's-review spec's (`PKPReviewerReviewStep1Form`,
`PKPReviewerReviewStep2Form`). Live-probed 2026-09-05 on both apps
(footnote e). The reviewer's "Accept Review, Continue to Step #2" does
nothing until the privacy box is ticked ("This field is required." under
it otherwise).

<a id="fn-s5"></a>
**s5** — Scenario 5: `omp ReviewGuidanceForm` adds `internalReviewGuidelines`
before `reviewGuidelines`; `FieldShowEnsuringLink` (footnote e).
Live-probed 2026-09-05 on both apps: box order, the button in the sentence,
the window's "Close", the tick after "Save" and a fresh navigation. The
link in the three upload windows, and its absence in the Author's with the
box off: footnote e, 2026-12-29. The first submission is seeded with
`decisions: ['sendExternalReview', 'requestRevisions']`, the second with an
`accepted` reviewer; the box is ticked on screen, so the Author's window is
opened once before the tick.

<a id="fn-s6"></a>
**s6** — Scenario 6: `createReviewForm` → `updateReviewForm`;
`createReviewFormElement` → `updateReviewFormElement` with the listbuilder's
`possibleResponses`; `reviewFormPreview`; `activateReviewForm`; the Add
Reviewer list is `ReviewerForm::fetch()` over
`ReviewFormDAO::getActiveByAssocId()` with `manager.reviewForms.noneChosen`
"None / Free Form Review" as the empty choice, rendered only when at least
one form is active. Live-probed 2026-09-05 on both apps (footnote f): the
create, item and preview steps on one context, the activation and the Add
Reviewer list on another seeded with two inactive forms. The options: the
suites add each one with "Add Item", the text typed into the new
`newRowId[possibleResponse]` box and Enter, which lists it as a fixed row,
and press "Save" with no row open (every green run since 2026-09-05 on both
apps); a row still open at "Save" once raced the save and left the window
open. The "Unsaved changes left" question is the browser's own `confirm()`
dialog, accepted to go on each time it is asked; the "Delete an item"
no-notice read waits about five seconds after "OK" (live-probed
2026-11-30, both apps, footnote f). Test runs 2026-11-30, both apps: an
item window with "Draft question" typed and left by "Cancel" raised no
`confirm()` and added nothing, with or without "Single line text box"
chosen (on OMP no `update-review-form-element` was posted); the window's "Close" after the type was
chosen raised one (footnote f-a20); the form window's "Close" after going
on at "Form Items" raised a second (footnote f-a19). The row's "Edit"
pressed once after each close: with the harness's cut animations the
suites wait out the legacy window's 300 ms clean-up before the press
(patterns.md pitfall 4g, `pastLegacyModalCleanup`), which a person never
meets (footnote f, 2026-12-01: every first press opened the window with
the page's own animations, after "Close", Escape and "Save"). The
"Cancel" and Escape steps: footnote f, 2026-12-01 (Escape asked the
question with the focus on the window's heading). The "Escape in the
"Title" box", "The question declined" and "Leaving the page" steps:
footnote f, 2026-12-04; the declined question is the same `confirm()`
dismissed, and the leave-page question is the browser's `beforeunload`
dialog, accepted to go on. The "A saved option removed, then "Close"
or "Cancel"" step: footnote f, 2026-12-21 (the window's "Close" after
"No" was removed raised one `confirm()`, accepted to go on, and
"Cancel" none); "Close" and "Cancel" are pressed once the row has gone,
and nothing is saved, so nothing there touches A22 or A23. The "A
removed option" step: footnote f,
2026-12-18 (the listbuilder's red "×" removed the row with no
`confirm()`, and the item reopened with the rows left); the row removed
is the last one, on an item no review has answered, so nothing there
touches A22. "Save" is pressed once the row has gone (no
`tr.gridRowDeleted` left): pressed while the row fades, it keeps an
added row (footnote f-a23, 2026-12-21). The steps added for this version,
all live-probed 2026-12-29 on both apps: "Create Review Form" left by
"Close", Escape and "Cancel", "Preview Form" and the reload with a changed
"Title" (Rules 13a, 13d, 13e; `K4/k4.js`), and an added row, a retyped row
and an unticked box at the item window's "Close" (Rule 14a; `K5/k5.js`,
footnote f-a20). A changed box counts once it has lost the focus, which is
why the window's heading is clicked before Escape and the reload.

<a id="fn-s7"></a>
**s7** — Scenario 7: `reviewForms: [{title: 'Method check', elements: […]}]`
and a `reviewRounds[].reviewers[]` entry with `reviewForm: 'Method check'`
(scenarios.md); `getIncompleteCount()` 1 → `$canEdit` false →
`ReviewFormGridRow` without `edit`/`delete`, `editReviewForm.tpl` with tabs
0 and 1 disabled; `copyReviewForm()`. Live-probed 2026-09-05 on both apps
(footnote f): row 1 / 0, "Copy" and "Preview" only, the "Preview" window's
greyed tabs inert under a forced click, the copy at the bottom with
"Edit" / "Delete" and the same items. The second request is seeded
`completed` with `reviewForm:`, which a form with a required item refuses.
Live-probed 2026-12-29 (`K4/k4.js`): a completed review's "Edit" window has
no "Review Form" list, and its "OK" after the deactivation left the form on
the review. On this version neither "Edit" window has a box about public
comments (note td3), so a read of the absent list waits for the "Review
Type" radios.

<a id="fn-s8"></a>
**s8** — Scenario 8: `deactivateReviewForm` (confirmation
`manager.reviewForms.confirmDeactivate`) and `deleteReviewForm`
(`manager.reviewForms.confirmDelete`) on a form with both counts 0.
Live-probed 2026-09-05 on both apps (footnote f) with a second active form
present, so the Add Reviewer list shrank rather than vanished; the
zero-active end was read on the in-use form's deactivation (footnote
f-a2).

<a id="fn-s9"></a>
**s9** — Scenario 9 (OJS): the side tabs are note td1; the six options of
`select#recommendation` on step 3, after "Choose One", and the search for
them on every settings page are note td10 and footnote g, live-probed
2026-12-29. A press has no list on step 3 (*Reviewer's review*, scenario
15).

<a id="fn-s10"></a>
**s10** — Scenario 10 (OJS): `reviewRounds: [{reviewers: [{username, status:
'completed', recommendation: 'accept'}]}]`; the Site Administrator is
`admin`, a manager of every scratch journal. "Read Review" preset to the
reviewer's choice, its six options and "Cancel" changing nothing: note td10,
live-probed 2026-12-29. "Confirm" with another recommendation is driven by
*Reviewer assignment & management*, scenario 16.

<a id="fn-s11"></a>
**s11** — Scenario 11: footnote b and note td1, live-probed 2026-12-29 on
all three apps.

<a id="fn-s12"></a>
**s12** — Scenario 12: footnote c (`CanAccessSettingsPolicy`), live-probed
2026-09-06 on the seeded journal and press with `sectioneditor.ana`,
`assistant.rita`, `reviewer.julia` and `author.alex`, the typed address
`{journal}/management/settings/workflow`; the control with `manager.maya`.

<a id="fn-s13"></a>
**s13** — Scenario 13: `POST scenarios/context` with `review:
{numReviewsPerSubmission: 1}` and `reviewForms: [{title: 'Method check',
elements: [{question: 'Is the method sound?', type: 'radiobuttons',
options: ['Yes', 'No']}, {question: 'Other remarks', type: 'textarea',
included: false}]}]`, then the submission with `reviewRounds:
[{reviewers: [{username, status: 'accepted', reviewForm: 'Method
check'}]}]` (scenarios.md "reviewForms[]" and "reviewRounds[]"); the
review is submitted through the wizard on screen so the answers are the
scenario's (a `completed` seed carries a form only while no item is
required, and its answers are the seed's). The counts and the editor's
window: footnote f (0 / 1 after the submit; the item with `included` off
present in the editor's window, 2026-09-05); the round status lines before
and after "Confirm", which asks nothing: note td6, 2026-12-29.

<a id="fn-s14"></a>
**s14** — Scenario 14: `review: {numReviewsPerSubmission: 2}`; the first
submission with `reviewRounds: [{reviewers: [{username, status:
'completed'}, {username, status: 'declined'}]}]`, the second with two
`reviewRounds[]` entries, a `completed` reviewer in the first and two
`completed` ones with `confirmed: true` in the second (scenarios.md
"reviewRounds[]"). `useWorkflowDecisions.js` asks the question with
`checkMinimumConsideredReviews()` (lib/ui-library `0f33b2fc`), the count the
round status uses. Live-probed 2026-12-29 (note td6; `K2/k2.js`, part
`mincases`) on both apps, each state on a submission of its own. Test runs
2026-12-29 (OJS, OMP), on one submission: with the declined request
confirmed, "Request Revisions" still opened the question, and "Yes,
Continue" went on to the choice. On a press "Confirm" on a request with no
review needs a file under "Reviewer Files" (*Reviewer assignment &
management*, Rule 14d).

<a id="fn-s15"></a>
**s15** — Scenario 15: `review: {numWeeksPerResponse: 1, numWeeksPerReview:
1, reviewerAccessKeysEnabled: true, numDaysBeforeReviewResponseReminderDue:
14, numDaysBeforeReviewSubmitReminderDue: 14}`, the second journal with the
two deadlines alone, and `contactName` / `contactEmail` for the sender. A
seeded request is due a week from today, within the 14 days, so the first
run reminds it and no date has to be moved. The first submission's reviewers
are `invited`, `accepted` and `declined`; the second is `decisions:
['sendExternalReview', 'requestRevisions']` with an `invited` reviewer; the
third has two `reviewRounds[]` entries, the `invited` reviewer in the first.
The task: footnotes i and f-a1; by hand, the two commands of footnote s0,
which go over every journal of the install. The suites start it with
`POST scenarios/task` and `{task: 'reviewReminder', context}`, `context` the
journal's or press's path: one call for each of the two, which emails that
one's reviewers alone, and the emails are sent when it answers (scenarios.md
"POST scenarios/task"). Live-probed 2026-12-29 (footnote i, note td7;
`K2/k2.js`, parts `clock` and `log`) on both apps.

<a id="fn-s16"></a>
**s16** — Scenario 16: `context: {supportedLocales: ['en', 'fr_CA'],
supportedFormLocales: ['en', 'fr_CA']}` and an `accepted` reviewer. Live-probed
2026-12-29 (footnote e, note td9; `K3/k3.js`, the `lang` parts) on both apps.
Test runs 2026-12-29 (OJS, OMP): with the guidelines filled in French alone
and "Competing Interests" in English alone, saved together, the globe under
each read "1/2 languages completed".
The globe's text is always in the page for a screen reader; what the pointer
brings is the tooltip.

<a id="fn-s17"></a>
**s17** — Scenario 17: the same context keys, and `reviewForms: [{title: {en:
'Method check', fr_CA: 'Grille de méthode'}, elements: […]}]` with locale maps
for `question` and `options` (scenarios.md "reviewForms[]"), carried through
`reviewForm: 'Method check'`. The form in use cannot be edited, so the
windows are read on a second form. Every option has its French text, so
nothing here touches A31 or A32. Live-probed 2026-12-29 (note td9;
`K5/k5.js`, parts `lang` and `twinrow`) on both apps; while the cursor is in
"Item" its French box covers "Description".

<a id="fn-f-a1"></a>
**f-a1** — `PKP\task\ReviewReminder::executeActions()`: the
`numDaysAfterReviewResponseReminderDue` and
`numDaysAfterReviewSubmitReminderDue` checks live in the `else` branch of
`if ($reviewAssignment->getDateReminded() === null)`, so an assignment
never reminded is only ever considered for the "before" thresholds.
Live-probed 2026-10-04 (Rule 9d; A1) on OJS and OMP, `main` and
`stable-3_5_0`, on the default datasets, by the kept script
`shared/playwright/checks/issues/after-due-reminders-never-sent/walk.js`:
both "After Due Date" sliders at 1 day and both "Before Due Date" sliders
at "No reminder set" (the form then read "1 days after due date"); an
unanswered and an accepted request moved past their due dates in the
reviewer row's "Edit" window (both rows read "Overdue"); the task started
by hand with `php lib/pkp/tools/scheduler.php test
--name='PKP\task\ReviewReminder'` (it reported `DONE`), then the jobs it
queued run. Neither reviewer got a reminder, the Activity Log had
no reminder line, and both assignments' `date_reminded` stayed empty.
With the report's fix applied on `main`, the same steps sent "Will you
be able to review this for us?" (OMP "Manuscript Review Request") and
"A reminder to please complete your review" and logged both reminder
lines. The upgrade reach is read in the code: the 3.5 migration
`I5885_RenameReviewReminderSettingsName` renames 3.4's
`numDaysBeforeInviteReminder` and `numDaysBeforeSubmitReminder` (which
3.4 used as days after the due date) to the two "After Due Date"
settings and leaves the "Before" ones unset; the walk did not run an
upgrade. "Send Reminder" is no way round it (live-probed 2026-12-29, both
apps, on this version): the row offers it only once it reads "Overdue"; a
reminder sent then, on the due day or after it, was followed by no "After
Due Date" email on any later day, and one followed only after the due date
was moved later in "Edit" and passed again. Since:
pkp-lib 41b38eb240 (`pkp/pkp-lib#9612`, 2024-08-30), the reminder rewrite
that introduced the four sliders; 3.4 and 3.3 send their one overdue
reminder to any assignment not yet reminded (read in the code).
Issue report: [pkp-e2e#909](https://github.com/pkp/e2e/issues/909) ([docs/issues/U29-A1-after-due-reminders-never-sent.md](../../../../docs/issues/U29-A1-after-due-reminders-never-sent.md)).

<a id="fn-f-a2"></a>
**f-a2** — `ReviewFormGridHandler::deactivateReviewForm()` tests
`$request->checkCSRF() && isset($reviewForm) && $reviewForm->getActive()`
only; `ReviewFormGridCellProvider::getCellActions()` offers the toggle on
every row; the warning is `manager.reviewForms.confirmActivate`.
Live-probed 2026-09-05 on both apps on a form carried by an accepted and a
declined assignment: the untick asked the deactivation question, "OK"
showed "Your changes have been saved.", the row read unticked and 1 / 0
after a reload, Add Reviewer on the same submission had no "Review Form"
list (it was the only form), the accepted reviewer's step 3 still showed
the form's items, and re-ticking asked the activation question again.
Live-probed 2026-12-29 on this version, both apps: the same.

<a id="fn-f-a3"></a>
**f-a3** — Footnote h: `REVIEW_RESPONSE_DEFAULT_DUE_WEEKS = 3` versus
`REVIEW_SUBMIT_DEFAULT_DUE_WEEKS = 4`, against schema defaults of 4 and 4;
the schema's `nullable` lets the emptied box through. Live-probed
2026-09-05 on both apps: 0 / 0 and empty / empty both gave today + 21 and
today + 28 in Add Reviewer. Live-probed 2026-12-29 on this version: the
same, and "Setup" shows "0" or an empty box with its help text only.

<a id="fn-f-a4"></a>
**f-a4** — Footnote a: the side tabs' `<tabs :track-history="true">` writes
a one-part hash, and both side-tab groups read it back on load: a
"Submission" side tab's hash opens that side tab, and a "Review" side
tab's hash selects that side tab inside "Review" (pressing "Review" after
the reload shows it), but the top tabs do not open "Review" for it, so
"Submission" › "Disable Submissions" shows. Live-probed 2026-09-05 on OJS
and OMP, scratch contexts: reload on `…/workflow#reviewSetup` selected
"Submission" and "Disable Submissions" with the hash still in the address.
Live-probed 2026-09-28 (Rules 1a, 1b; A4), two runs per app, OJS and OMP
with OPS as the control ("Submission" only), as a scratch Journal Manager
on a scratch context: a reload on `#reviewSetup`,
`#reviewerGuidance` and `#reviewForms`
landed on "Submission" › "Disable Submissions" with the hash kept, and
pressing "Review" then showed that side tab, address `#review`; a reload
on each "Submission" side tab (`#disableSubmissions`, `#instructions`,
`#metadata`, `#components`) and on `#library` and `#emails` kept the tab. "Review" ›
"Reviewer Guidance" › "Setup" (`#reviewSetup`) fell back too; "Review" ›
"Review Forms" › "Submission" › "Review" showed "Review Forms" with the
address `#review`, and a reload opened "Review" › "Setup". The same at
three more permission levels, reading "Metadata" (OPS: "Metadata" and
"Components", kept) and "Reviewer Guidance" (fell back, then shown on
pressing "Review"): a scratch Editor (OJS, OMP; OPS has no manager-level
editor group), `admin` on the scratch context and `manager.maya` on
`publicknowledge` (reload only, nothing saved). No page-leave question,
no response of 400 or more, no console error. Candidate for
`app-changes.md` if a suite needs the tab after a reload. Re-driven
2026-09-30 (Rule 1a; A4), two runs, OJS, OMP and OPS, a scratch Journal
Manager, a scratch Editor (OJS, OMP) and `admin` on scratch contexts:
"Metadata" pressed, then a reload, kept the side
tab; the same side tab after "Review" (OPS "Preprint Server Library")
and "Submission" again read `#submission` and reloaded onto "Disable
Submissions", and pressing the side tab again made the reload keep it.
Every "Review" side tab and Rule 1b behaved as before. A "Setup" save
("Default Response Deadline", "Saved" beside the button) left
`#reviewSetup` in the address and its reload fell back the same way,
"Review" then showing "Setup" with the saved value; a "Metadata" save
kept "Metadata" through the reload on all three apps. No response of 400
or more, no console error, no browser dialog.
Live-probed 2026-12-29 on this version, both apps: the same.

<a id="fn-f-a5"></a>
**f-a5** — Footnote f: `reviewFormElementForm.tpl` defines
`togglePossibleResponses()` with the
`alert(manager.reviewFormElement.changeType)` for the type list's change
(its own comment says "onchange"), but the `{fbvElement type="select"}`
it renders carries no `onchange`, so the listbuilder is never disabled and
no warning fires; `ReviewFormElementForm::
execute()` stores `possibleResponses = null` for a text type. Live-probed
2026-09-05 on both apps: "Add Item" pressed with "Choose item type" still
selected added a row; a saved radio item with "Yes" / "No" switched to
"Extended text box" and saved showed "Your changes have been saved." and,
reopened, "No Items" under "Response Options"; `page.on('dialog')` recorded
nothing. Re-probed 2026-11-30 on both apps, two runs each: the same, also
after a reload, and switched back to a choice type the list stayed "No
Items". Since: the elided warning was wired when the listbuilder was
written; the age of the missing binding was not traced.
Live-probed 2026-12-29 on this version, both apps: the same.
Issue report: [pkp-e2e#910](https://github.com/pkp/e2e/issues/910) ([docs/issues/U29-A5-review-form-item-text-type-drops-options.md](../../../../docs/issues/U29-A5-review-form-item-text-type-drops-options.md)).

<a id="fn-f-a8"></a>
**f-a8** — Live-driven 2026-09-06 on OJS from the register entry alone, on
a fresh scratch journal: a form carried by one declined request read 0 / 0
with "Edit", "Copy", "Preview" and "Delete"; after "Delete" › "OK" the
declined request's "Edit" window listed "None / Free Form Review" selected.
Editing the questions under a declined request was not driven. First seen
2026-09-05 by the earlier build of this spec.
Live-probed 2026-12-29 on this version, both apps: the same.

<a id="fn-f-a9"></a>
**f-a9** — Live-driven 2026-09-06 on OJS and OMP from the register entry
alone, on a fresh scratch context each: an accepted request carrying an
active form; the form deactivated on "Review Forms" ("OK" on the
confirmation); the reviewer row's "Edit" window then listed only the
still-active forms with "None / Free Form Review" selected; "OK" unchanged
answered 200, the form's "In Review" went 1 → 0, and the reviewer's step 3
showed "For author and editor" and "For editor" instead of the questions.
The count still read 1 before the "OK", so the window's save does the
detaching. First seen 2026-09-05 by the earlier build of this spec.
Live-probed 2026-12-29 on this version, both apps: the same, the answers
back once the form was attached again and gone from the database once it was
deleted. With no other form active the "Edit" window had no "Review Form"
list and "OK" detached the form too; "Cancel" detached nothing, and a
completed review kept its form.
Issue report: [pkp-e2e#911](https://github.com/pkp/e2e/issues/911) ([docs/issues/U29-A9-edit-review-drops-deactivated-form.md](../../../../docs/issues/U29-A9-edit-review-drops-deactivated-form.md)).

<a id="fn-f-a16"></a>
**f-a16** — Footnote f: `ReviewFormElementForm` checks only `question`
(`questionRequired`) and `elementType`; nothing checks `possibleResponses`
for the multiple-response types, so `execute()` saves a choice element with
no options. On step 3, `reviewFormResponse.tpl` renders a `select` with only
its empty `defaultLabel` entry, and a radio `fieldset` or checkbox list with
no inputs; a required drop-down carries the browser's `required`, so
"Submit Review" posts nothing, while a required radio or checkbox element
passes the browser and fails `PKPReviewerReviewStep3Form`'s
`FormValidatorCustom` (`reviewer.submission.reviewFormResponse.form.responseRequired`)
on the server, which answers 200 with the form redrawn and its
notification box. Live-probed 2026-11-30 on OJS and OMP, two runs each
(scratch contexts, throwaway manager, reviewers, author and editor):
three choice items with no options, saved without a dialog and reopened
"No Items", also after a reload, no `possibleResponses` row stored; a
reviewer on the form with none required submitted (step 4, also after a
reload, `date_completed` set), the editor's "Review Details" listed the
drop-down question with "-" and the other two with nothing, and the
"Decline Submission" letter's copied reviews held the drop-down question
only; with all three required, "Submit Review" › "OK" twice sent no
request and the review stayed "not completed"; a form with a required
radio and a required checkboxes item alone posted, got the refusal and
stayed at step 3, not completed. The decision was left by "Cancel" ›
"Cancel Decision". No response of 500 or more, page error or console error
in any run. Kept script `shared/playwright/checks/U29/I30A/i30a.js`
(parts `forms`, `review`, `editor`, `qradio`).
Live-probed 2026-12-29 on this version, both apps: the three empty questions
the same. The refusal of the radio and checkbox questions was read by the
second: the notice gone about six seconds after "OK", nothing marked, the
"Recommendation" list reset {OJS}. A row added with "Add Item" and left
empty was stored, picked, submitted, and shown with no words in "Read
Review", the author's window and the decision letter.
Issue report: [pkp-e2e#1124](https://github.com/pkp/e2e/issues/1124) ([docs/issues/U29-A16-review-form-choice-question-no-options-saved.md](../../../../docs/issues/U29-A16-review-form-choice-question-no-options-saved.md)).

<a id="fn-f-a17"></a>
**f-a17** — Footnote f: the "Response Options" listbuilder sends its rows
with the item form's save; after the server's `questionRequired` refusal
the rows were still listed but the next, accepted save stored none
(`ReviewFormElementForm::execute()` unpacks the listbuilder's posted
rows; why the second post carries none was not traced). Live-probed
2026-11-30 on OJS and OMP, two runs each: a radio item with two rows
added after choosing the type, refused for an empty "Item", then saved
with the question, closed with "Your changes have been saved." and
reopened "No Items", no `possibleResponses` row stored; the control, a
row added before any type was chosen and saved in one go, was kept. No
response of 500 or more and no page error. Kept script
`shared/playwright/checks/U29/I30A/i30a.js` (part `isolate`).
Live-probed 2026-12-29 on this version, both apps, new items of the three
types and two refusals in a row: the same. On an item saved with "Yes", "No"
and "Maybe", a refused save lost an added "Perhaps", brought a retyped "No"
back as "No", and removed a "No" taken out with its "×".
Issue report: [pkp-e2e#1125](https://github.com/pkp/e2e/issues/1125) ([docs/issues/U29-A17-review-form-options-lost-after-refused-save.md](../../../../docs/issues/U29-A17-review-form-options-lost-after-refused-save.md)).

<a id="fn-f-a19"></a>
**f-a19** — Footnote f: the window's "Close" reaches `FormHandler`'s
`containerCloseHandler`, which asks `form.dataHasChanged` while the
form's change tracking says changed; going on at "Form Items" leaves that
tracking set although the "Review Form" tab, pressed again, reloads with
the saved title. Test runs 2026-11-30 on both apps: on OJS a run noted
one more `confirm()` at "Close" after the two the suite asserts, and a
probe the same (one at "Form Items", one at "Close"); on OMP a run
received two at "Close" where one was expected, and a probe saw "Form
Items" › "Close" ask twice, "Form Items" › "Review Form" › "Close" ask
once, and "Close" alone ask once. The list and the reopened form read
the saved title every time.
Live-probed 2026-12-29 on this version, both apps: the same after "Form
Items" and after "Preview Form"; declining at the tab kept "Review Form"
open with the changed "Title".
Issue report: [pkp-e2e#892](https://github.com/pkp/e2e/issues/892) ([docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md](../../../../docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md)).

<a id="fn-f-a20"></a>
**f-a20** — Footnote f: change tracking is a jQuery `change` on the
form's inputs (`FormHandler`, `$(':input', $form).change(…)`); "Item" is
a TinyMCE editor whose blur handler copies the text back to its textarea
without firing `change`, so typed text alone leaves the form unchanged.
The window's "Cancel" runs `cancelForm()`, which calls `unregisterForm()`
before `formCanceled` closes the modal, so it never asks; only "Close"
reaches `containerCloseHandler`. Test runs 2026-11-30: on OMP a run and
three probe runs on a scratch press, text typed then "Cancel" (twice),
typed then focus moved to "Item type" then "Cancel", typed then "Close"
(twice), the type changed then "Cancel", typed and the type changed then
"Cancel", the type changed then typed then "Cancel": no dialog; the type
changed then "Close", and typed plus the type changed then "Close": one
`confirm()`; nothing added in any case. On OJS two runs, text typed then
"Cancel", with and without "Single line text box" chosen: no dialog, the
window closed. The 2026-11-30 probe of footnote f
pressed the window's "Close", not "Cancel", after typing and changing
the type.
Live-probed 2026-12-29 on this version, OJS and OMP: "Close" asked nothing
with "Item", "Description" or a row still open typed, on a new item and a
saved one, nor with a form's "Description and Instructions" changed (also at
"Form Items"), the cursor in the box and out of it; it asked after a changed
type, a box ticked or unticked, and a row fixed, retyped or removed. The
form's description is a TinyMCE editor too.

<a id="fn-f-a21"></a>
**f-a21** — Footnote f: `updateReviewForm` answers with a
`DataChangedEvent` for the saved row, and the grid fetches it again
through `fetch-row`; that answer carries the stored order of every form,
and `GridHandler.resequenceRows()` throws on an id the page never
listed (the same throw as
[ONIX metadata export](U74-onix-metadata-export.md#a20) A20, there on
another table). Live-probed 2026-12-01 on OJS and OMP `main` (two runs each,
`rvaca` as the saving manager, `admin` creating the other form in a
second browser; `shared/playwright/checks/U29/I1201/u29-i1201.js`, part
`twotab`): first the same save before the other form existed, with no
page error and the row's controls showing "Edit"; then, after the other
form was created, the page error "Row with id N not found!" (N the other
form's id) after `GET …/grid/settings/review-forms/review-form-grid/fetch-row?rowId=<own id>`
answered 200, the row with the new title and no controls row after it,
its controls link showing nothing, the other form not listed, and the
page's jQuery request counter still up 30 seconds later. After a reload
both forms were listed and "Edit" opened on the saved title. The same
error came three more times by chance when two runs worked one list at
once. No response of 500 or more. Live-probed 2026-12-04 on OJS and
OMP `main` (two runs each, a scratch Journal (Press) manager saving
with a scratch Journal (Press) editor creating in a second browser, and
`admin` with two tabs of one browser;
`shared/playwright/checks/U29/INC1204/inc1204.js`, parts `stale` and
`copy`), with two forms listed: after the save, after "Copy" and after
the "Active" tick unticked and ticked (each "Confirm" asked, the notice
shown, the change stored after a reload), the page error "Row with id N
not found!" (N the other form's id) followed `GET …/review-form-grid/fetch-row`
answering 200, and neither listed form's arrow opened its controls,
their `tr.row_controls` left above the first row; after "Copy" the copy
came first with its controls and the copied form's controls line stayed
shown above the rows, its "Edit" opening the copied form, and after a
reload the copy was last. Another side tab and back changed nothing;
"Create Review Form" on the broken page fetched the whole list
(`fetch-grid`), listed the other form and gave every arrow its four
controls, as it did on an out-of-date page not yet broken; "Delete" on
such a page logged no error and left the arrows their controls but the
other form unlisted until a reload. The page's
jQuery request counter stayed at 1, also after the whole-list redraw.
No response of 500 or more.
Live-probed 2026-12-29 on this version, both apps: the same after "Save",
"Copy" and the "Active" tick both ways, with a second tab of one person too,
and also when the other manager's form was itself a copy.
Issue report: [pkp-e2e#1130](https://github.com/pkp/e2e/issues/1130) ([docs/issues/U29-A21-review-form-save-stale-list-loses-controls.md](../../../../docs/issues/U29-A21-review-form-save-stale-list-loses-controls.md)).

<a id="fn-f-a22"></a>
**f-a22** — Footnote f: the reviewer's form posts a radio or checkbox
answer as the option's position (`reviewFormResponse.tpl`,
`value=$smarty.foreach.responses.index`), while
`ReviewFormElementForm::deleteEntry()` unsets the deleted option's key
and nothing renumbers the rest (Alpha, Beta, Gamma, Delta without Beta is
stored as `{"0":"Alpha","2":"Gamma","3":"Delta"}`). The downloads look the
stored position up as a key: `PKPReviewController::generateXML()` (lib/pkp
`api/v1/reviews/`, lines 604–614, `isset()` and `array_key_exists()` on the
stored keys) and `reviewDownload.tpl` (lib/pkp
`templates/controllers/grid/users/reviewer/`, lines 75–90, the row marked
whose `$key` equals the answer), lib/pkp `8b5600c3fc`. They came with
d5d08a789a (pkp/pkp-lib#10226, 2024-11-14), so every 3.5.0 release has the
fault. The Read Review window (`readReview.tpl`), the wizard's step 3 and
the author's window (`authorReadReview.tpl`) all include
`reviewFormResponse.tpl`, which counts positions, and
`ReviewerComments::getReviewFormComments()` (the decision email) renumbers
the options first; a drop-down posts the key. So these read right. The
issue report's walk on `stable-3_5_0` (OJS and OMP, 2026-12-23, the kept
script
`shared/playwright/checks/issues/review-form-deleted-option-wrong-answer/walk.js`,
run with `PKP_E2E_LINE=stable-3_5_0`) read the window right and the XML and
the PDF wrong as the entry says. The impact is this version's: the report's
"high" is earned by editors' windows that show and save the wrong answer,
and it calls the downloads alone medium.
Live-probed 2026-12-29 on this version, both apps: the same.
Issue report: [pkp-e2e#1212](https://github.com/pkp/e2e/issues/1212) ([docs/issues/pkp-lib-13606-review-form-deleted-option-wrong-answer.md](../../../../docs/issues/pkp-lib-13606-review-form-deleted-option-wrong-answer.md)).

<a id="fn-f-a23"></a>
**f-a23** — Footnote f: the listbuilder's `save()`
(`ListbuilderHandler.js`) posts `deletions` (the row IDs the "×"
collected) and `changes` (every `.gridRow` whose `isModified` is 1),
and a row the "×" removed stays a `.gridRow` until the grid's
`fadeOut(500)` ends. `ListbuilderHandler::unpack()` applies the
deletions first and the changes after, so a fading row added in the
window is inserted and a fading saved row retyped in it is deleted and
written back with its new text. The fade came with lib/pkp 8f42c17a3c
(2012-11-26); the save collecting every modified row with the
listbuilder's rewrite a81a82cbdd (2011-04-13); lib/pkp `8b5600c3fc`
carries this JavaScript (read in the code, not driven). Live-probed 2026-12-21
(OJS `main` two runs, OMP `main` four, scratch contexts, a throwaway
manager and an inactive form of eleven "Radio buttons" items with
"Yes" and "No"; `shared/playwright/checks/U29/I1221/i1221.js`):
"Save" pressed alone 34–66 ms after the "×" (row opacity 0.99–1.0),
291–319 ms after (opacity 0.39–0.45) and 1.1 s after (the row gone).
"Maybe" added and removed: "Yes", "No", "Maybe" stored at the two
early presses (posted under `changes` as
`newRowId[possibleResponse][en]`), "Yes", "No" at the late one;
"No" retyped "Nope" and removed: "Yes", "Nope" at the early presses
(`deletions: " 2"` with a `changes` entry for row 2), "Yes" at the
late one; "No" untouched and removed: "Yes" at every timing. Every
save answered `status: true` with "Your changes have been saved." and
closed the window; the reopened item, the item after a page reload and
`review_form_element_settings.possibleResponses` agreed in every case.
No dialog, no response of 400 or more and no page error.
Live-probed 2026-12-29 on this version with the same script, both apps: the
same in every case.

<a id="fn-f-a24"></a>
**f-a24** — `FieldSlider.vue` uses PrimeVue's `Slider`. Live-probed
2026-12-29 on OJS and OMP, two runs each, the first and the fourth slider,
with Playwright's mouse in Chromium: a first drag from each start works; at
the press that fails the browser reports `dragstart` on the handle, that is,
it starts dragging selected text instead. A drag by hand has not been tried,
and is owed before an issue report.

<a id="fn-f-a25"></a>
**f-a25** — The context schema has `min:0` and no maximum, and the
`HasReviewDueDate` trait adds the weeks to today (footnote h). Live-probed
2026-12-29 on OJS and OMP, at least two runs each, the same number in both
boxes: 5000 gave 2122-10-27, 100000 gave 3943-07-13, 500000 gave 2009-09-01;
at 10000000 `GET grid/users/reviewer/reviewer-grid/show-reviewer-form`
answered `500`. The window reads the number at each opening, so a lower one
saved on "Setup" brings it back (read in the code).

<a id="fn-f-a26"></a>
**f-a26** — `selectStatusCell.tpl` prints the box with no label. Live-probed
2026-12-29 on OJS and OMP, two runs each: in the page's accessibility tree
each box is a `checkbox` with no name.

<a id="fn-f-a27"></a>
**f-a27** — Each tab press writes a hash as a new history entry
(`<tabs :track-history="true">`), and going back changes the hash without
the tabs following it reliably. Live-probed 2026-12-29, two runs on each
app, the page reached from the dashboard: "Review", "Reviewer Guidance",
"Emails" on OJS and OMP; "Submission", "Metadata", "Emails" on OPS.

<a id="fn-f-a28"></a>
**f-a28** — The back office's stylesheet removes the browser's list, quote
and paragraph styles; the class that gives part of them back
(`semantic-defaults`, with no rule for numbered lists and quotes) is on the
step 3 window and missing in `step2.tpl`. Live-probed 2026-12-29 on OJS and
OMP, two runs each, guidelines holding two paragraphs, a bulleted list, a
numbered list and a quote: step 2 and the step 3 window as stated, on OMP
for the external and the internal text. The report also covers the author
guidance, which is another feature's.
Issue report: [pkp-e2e#1319](https://github.com/pkp/e2e/issues/1319) ([docs/issues/pkp-lib-14128-lists-in-guidelines-shown-as-plain-lines.md](../../../../docs/issues/pkp-lib-14128-lists-in-guidelines-shown-as-plain-lines.md)).

<a id="fn-f-a29"></a>
**f-a29** — `ReviewFormDAO` counts the assignments with `declined <> 1` and
does not look at `cancelled`. Live-probed 2026-12-29 on OJS and OMP, two
runs each: after "Cancel Reviewer" the form's "In Review" kept its number
and its row offered "Copy" and "Preview" alone. `ReinstateReviewerForm`
changes the cancelled mark alone, so the reinstated request has its form
again (read in the code, not driven).

<a id="fn-f-a30"></a>
**f-a30** — `ReviewFormGridHandler::copyReviewForm()`,
`deactivateReviewForm()` and `deleteReviewForm()` answer
`JSONMessage(false)` with no text when the form is gone or in use, and the
confirmation window neither closes nor shows anything. `editReviewForm()`
calls `getId()` on a form it did not find (a `500`, "Call to a member
function getId() on null").
`ReviewFormElementsGridHandler::updateReviewFormElement()` throws "Invalid
review form information!" for a form in use (a `500`). Live-probed
2026-12-29 on OJS and OMP, two runs each, the page open in one browser while
a request was sent or the form deleted in another: as stated, the form and
the reviewer's copy of it unchanged. "Save" on the "Review Form" tab goes
through (Rule 12e).

<a id="fn-f-a31"></a>
**f-a31** — `ReviewFormElement::getLocalizedPossibleResponses()` returns the
French list when there is one and falls back only when there is none;
`reviewFormResponse.tpl` posts a radio or checkbox answer as its position in
the list shown (`$smarty.foreach.responses.index`), and a drop-down's as the
option's key. Live-probed 2026-12-29 on OJS and OMP, two runs each: "First",
"Second" and "Third" stored in English alone, then "Deuxième" and
"Troisième" typed in the item window, stored as `fr_CA={"1":…,"2":…}`; a
reviewer with French screens picked "Troisième" and one with English screens
"Third". The first one's answer read "Second" in "Read Review", the PDF, the
XML, the "Decline Submission" letter and their own page in English; the
second one's own page in French marked nothing. The drop-down read "Third"
everywhere. The case is the one the report of [A22](#a22) names in its fix
as left out.

<a id="fn-f-a32"></a>
**f-a32** — `ListbuilderHandler` posts both language boxes of a new row, and
`ReviewFormElementForm::insertEntry()` stores each value, an empty one
included, so the French list holds blanks and
`ReviewFormElement::getLocalizedPossibleResponses()` finds a French list to
show. Live-probed 2026-12-29 on OJS and OMP, two runs each: "One" and "Two"
typed in the English box alone were stored with `fr_CA=["",""]`; the
reviewer with French screens found two radio buttons, two tick boxes and two
drop-down entries with no words, and the last one picked read "Two" in the
editor's window, the files, the letter and the reviewer's own page in
English. A new row's English box alone: note td9. An option list with no
French key was shown in English.

<a id="fn-f-omp2"></a>
**f-omp2** — `omp locale/en/manager.po` overrides
`manager.setup.reviewOptions.restrictReviewerFileAccess.description` and
`manager.setup.reviewGuidelines`, and does not override
`manager.setup.reviewOptions.numWeeksPerReview` (lib/pkp wording), while
`ojs locale/en/manager.po` overrides the last one; `omp
ReviewGuidanceForm` adds `internalReviewGuidelines`
(`manager.setup.internalReviewGuidelines`); `manager.publication.library`
is "Publisher Library" in OJS and "Press Library" in OMP; the OMP locale
also overrides `emails.reviewResponseOverdueAuto.subject` to "Manuscript
Review Request" (footnote i). Live-probed 2026-09-05 on both apps
(footnotes d, e): every string as quoted; the subject read on the "Manage
Emails" page of the seeded journal and press 2026-09-06. The internal
box's toolbar is OMP3.
Live-probed 2026-12-29 on this version, both apps: the same.

<a id="fn-f-omp3"></a>
**f-omp3** — Footnote e: `omp ReviewGuidanceForm` adds
`internalReviewGuidelines` as a `FieldRichTextarea` with its own toolbar
list, shorter than the one `PKPReviewGuidanceForm` gives `reviewGuidelines`
and `competingInterests`. Live-probed 2026-09-05 on one scratch press and
again on a second 2026-09-06: "Internal Review Guidelines" shows five
toolbar buttons (Bold, Italic, Superscript, Subscript, Insert/edit link);
"External Review Guidelines" and "Competing Interests" show eight (plus
Blockquote, Bullet list, Numbered list).
Live-probed 2026-12-29 on this version: the same toolbars; a list and a
quote pasted into the internal box were there after "Save" and a reload,
step 2 showed the Internal Reviewer plain lines, and the step 3 window the
bullets only (note [f-a28](#fn-f-a28)).
Issue report: [pkp-e2e#907](https://github.com/pkp/e2e/issues/907) ([docs/issues/U29-OMP3-press-internal-guidelines-no-list-buttons.md](../../../../docs/issues/U29-OMP3-press-internal-guidelines-no-list-buttons.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Settings › Workflow › "Review" › "Setup" | sidebar Settings › Workflow → `{journal}/management/settings/workflow`, tab "Review" › "Setup"; saves `PUT api/v1/contexts/{id}` | AFFM-065 |
| "Review" › "Reviewer Guidance" | same page, side tab | AFFM-066 |
| "Review" › "Review Forms" list | same page, side tab (legacy grid) | GRID-047 · AFFM-067 (Create Review Form), AFFM-068 (Edit), AFFM-069 (Copy), AFFM-070 (Preview), AFFM-071 (Active tick), AFFM-072 (Delete), AFFM-073 (Order) |
| Review form window (tabs "Review Form", "Form Items", "Preview Form") | row "Edit" / "Preview" | AFFW-670 · GRID-046 · AFFM-074 (Create New Item), AFFM-075 (Edit item), AFFM-076 (Delete item), AFFM-077 (Order items) |
| "Response Options" list in the item window | item window | GRID-059 · GRID-060 |
| OMP legacy preview template (not rendered) | — | AFFW-669 |
| Automatic reminder clock | daily scheduled task, no screen | JOB-054 |

## Reference — code anchors

- `lib/pkp/templates/management/workflow.tpl` — the Workflow Settings page and its tabs
- `lib/pkp/pages/management/ManagementHandler.php` (`workflow()`, `hasReviewStage()`, `addReviewFormWorkflowSupport()`) · `ojs pages/management/SettingsHandler.php` · `omp pages/management/SettingsHandler.php` · `ops pages/management/SettingsHandler.php`
- `lib/pkp/classes/components/forms/context/PKPReviewSetupForm.php`, `PKPReviewGuidanceForm.php` · `omp classes/components/forms/context/ReviewGuidanceForm.php` · `lib/pkp/classes/components/forms/FieldShowEnsuringLink.php` · lib/ui-library `components/Form/fields/FieldSlider.vue`, `FieldShowEnsuringLink.vue`, `FieldOptions.vue`
- `lib/pkp/schemas/context.json`, `ojs schemas/context.json`, `omp schemas/context.json` — the settings' types, defaults and rules; `lib/pkp/api/v1/contexts/PKPContextController.php::edit()`
- `lib/pkp/controllers/grid/settings/reviewForms/` — `ReviewFormGridHandler.php`, `ReviewFormGridRow.php`, `ReviewFormGridCellProvider.php`, `ReviewFormElementsGridHandler.php`, `ReviewFormElementGridRow.php`, `form/ReviewFormForm.php`, `form/ReviewFormElementForm.php`, `form/PreviewReviewForm.php`
- `lib/pkp/controllers/listbuilder/settings/reviewForms/ReviewFormElementResponseItemListbuilderHandler.php`, `lib/pkp/controllers/listbuilder/settings/SetupListbuilderHandler.php`
- `lib/pkp/templates/manager/reviewForms/` (`reviewFormForm.tpl`, `reviewFormElementForm.tpl`, `previewReviewForm.tpl`), `lib/pkp/templates/controllers/grid/settings/reviewForms/editReviewForm.tpl`, `lib/pkp/templates/reviewer/review/reviewFormResponse.tpl`, `lib/pkp/templates/controllers/grid/common/cell/selectStatusCell.tpl`
- `lib/pkp/classes/reviewForm/` — `ReviewForm.php`, `ReviewFormDAO.php`, `ReviewFormElement.php`, `ReviewFormElementDAO.php`
- `lib/pkp/api/v1/reviews/PKPReviewController.php` (`generateXML()`), `lib/pkp/templates/controllers/grid/users/reviewer/reviewDownload.tpl` — the review downloads; `lib/pkp/classes/mail/traits/ReviewerComments.php` — the decision email's form block, which honours "Included in message to author"
- `lib/pkp/controllers/grid/users/reviewer/form/ReviewerForm.php`, `EditReviewForm.php`, `traits/HasReviewDueDate.php` — where the defaults land
- `lib/pkp/classes/submission/reviewAssignment/ReviewAssignment.php` (`getReviewerRecommendationOptions()`), `ojs templates/reviewer/review/reviewerRecommendations.tpl` — the fixed recommendations; `ojs templates/controllers/grid/users/reviewer/readReview.tpl`, `lib/pkp/templates/controllers/grid/users/reviewer/readReview.tpl` — the editor's window
- `lib/pkp/classes/task/ReviewReminder.php`, `lib/pkp/jobs/email/ReviewReminder.php`, `lib/pkp/classes/mail/mailables/ReviewRemindAuto.php`, `ReviewResponseRemindAuto.php`, `ojs classes/scheduler/Scheduler.php`, `omp classes/scheduler/Scheduler.php`
- `lib/pkp/classes/security/authorization/CanAccessSettingsPolicy.php`, `ojs registry/userGroups.xml`, `omp registry/userGroups.xml`
