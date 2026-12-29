---
name: reviewer-assignment-and-management
status: verified
---

# Reviewer assignment & management {OJS OMP}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Once a submission is in a review round, someone has to find the reviewers,
invite them, keep them on schedule, and read what they send back. That work
happens in the "Reviewers" panel on the review stage. An editor searches the
journal's reviewer pool, or creates a brand-new reviewer account, or enrolls
an existing user. They set the deadlines, the review type and the files the
reviewer may see. Then they follow each invitation through its life: they
remind an overdue reviewer, record a response the reviewer gave by email,
read the finished review, rate it and confirm it, and add the file {OJS} or
recommendation of a review that arrived some other way. They thank the
reviewer, or unassign and later reinstate them. This spec covers that panel
and every window it opens. The round machinery around it (round numbers, the
status box, the decision buttons) is the neighboring feature [→ round
machinery](U26-review-stage-and-rounds.md#rounds). What the reviewer themself
sees and does is the *Reviewer's review* feature. How review defaults and
forms are configured is *Review setup & review forms*.

OPS does not install a review stage or any reviewer role. A preprint server's
workflow goes straight from submission to Production, no "Reviewers" panel
exists on any screen, and its role settings offer no reviewer group. The
absence of the stage itself is documented with
[→ the review stage](U26-review-stage-and-rounds.md#rounds). The same
deliberate absence covers the review emails: OPS ships no reviewer-flow
email templates at all. <sup>p</sup>

On a press, everything in this file runs twice. The Internal Review stage and
the External Review stage each carry their own Reviewers panel with the same
controls. The reviewer pool differs by stage: searching the Add Reviewer
window offers the press's Internal Reviewers on the internal stage and its
External Reviewers on the external stage [OMP1](#omp1). The first page of the
window's opening list mixes both, and a reviewer of the other stage picked
from it is added to the round all the same ⚠ [OMP2](#omp2).
<sup>o</sup>

## Actors & permissions

The Reviewers panel stands on the editorial view of the review stage. Who
can open that stage at all is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
Within the panel, "review managers" below means:
Journal Manager, Editor, and an assigned Section Editor or Guest Editor. A
Site Administrator takes part through whatever journal role grants them
stage access. Holding no role in the journal, they are refused at the
workflow screen itself ([A3](#a3), retired) <sup>a</sup>.

A Section Editor or Editor who reviews the submission without being assigned
to it is kept off its stages ("You don't currently have access to that stage
of the workflow."; [→ a reviewing manager's access](U24-workflow-screen-and-stage-access.md#a4)).
Once assigned under "Participants", before or after the request, they get the
panel: their own row shows their name, and the "Reviewer" cell of every other
row of an anonymous review is empty. <sup>a</sup>

On the seeded installs the one assistant-level group the stage's assignment
dialog offers for this stage is Funding Coordinator. The Author reaches the
same workflow screen from My Submissions, but while reviews are underway they
get no Reviewers panel there: no table, no reviewer identities. Whether and
when a reduced read-only list of completed reviews appears is owned by
[→ reading reviews as the author](U26-review-stage-and-rounds.md#author-read-review).

| Action | Who may — and when |
|--------|--------------------|
| **See the Reviewers panel and its rows** | • Review managers, and assistant-level participants whose role covers the review stage (Funding Coordinator as installed): every round of the stage<br>• Author: no panel while reviews are underway (one who also edits the submission: last row). Any reduced list of completed reviews belongs to the neighboring feature (see the preamble) <sup>a</sup> |
| **See declined and cancelled rows** | • Review managers, and assistant-level participants whose role covers the review stage (Funding Coordinator as installed), with the rows' entries (Rule 3). A Copyeditor opens the stage on "You don't currently have access to that stage of the workflow.", with no table <sup>a</sup> |
| **Add a reviewer** (search & select, "Add Reviewer") | • Review managers: on any round, including past rounds, using the search, the filters, the list's further pages and the selection<br>• Assistant-level participants: on any round, including past rounds, but only by selecting from the list as the window opens. The search, the filters and the list's further pages answer "Error" / "The current role does not have access to this operation." / "OK" ⚠ [A51](#a51)<br>• The past-round oddity is recorded with the [→ round machinery](U26-review-stage-and-rounds.md#rounds) <sup>a</sup> |
| **"Create New Reviewer" / "Enroll Existing User"** | • Journal Manager, Editor, assigned Section Editor and Guest Editor: the two links inside the Add Reviewer window. A Site Administrator's access runs through such a journal role (see the preamble)<br>• Assistant-level participants: the two links never appear <sup>a</sup> |
| **Manage an assignment** (row actions: "Read Review", "Send Reminder", "Thank Reviewer", "Revert Decision", and the menu's "Review Details", "Email Reviewer", "Resend Review Request", "Edit", "Unassign Reviewer"/"Cancel Reviewer", "Reinstate Reviewer", "History") | • Review managers and assistant-level participants, depending on the assignment's state. Rule 3 says when each action appears and in which order the menu lists them; the operations are Rules 12–21; the Email Reviewer window is described under Fields<br>• Both groups read a review and rate it, add a file, {OJS} set the recommendation and press "Confirm" (Rules 14a–14d) <sup>a</sup> <sup>v2</sup> |
| **Log a reviewer's response** ("Log Response") | • Journal Manager and Editor, while the request is unanswered (Rule 20)<br>• A Section Editor or Guest Editor is offered the entry and its window, but "Log Response" there is refused (Rule 20) unless they also hold a Reviewer role in the journal<br>• An assistant-level participant is offered both too and is always refused <sup>v1</sup> |
| **Download a review** ("Download Review Form", Rule 15) | • Journal Manager and Editor<br>• A Section Editor, Guest Editor or assistant-level participant is offered the menu, and each of its four entries is refused (Rule 15) unless the account also holds a Reviewer role in the journal <sup>v1</sup> |
| **"Editorial Notes"** | • Site Administrator, Journal Manager, Editor, Section Editor, Guest Editor: about a user holding a Reviewer role, never about themself: their own row (see the preamble) has neither "Editorial Notes" nor "Login As"<br>• Assistant-level participants: the entry is absent <sup>l</sup> |
| **"Login As" the reviewer** | • Whoever may impersonate that reviewer. The row entry appears only then. The rule is [→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate) <sup>l</sup> |
| **Author on the workflow screen** | • An Author with no editorial role on the submission: none of the above, because the panel itself is absent (see the preamble)<br>• An Author also assigned to it as Section Editor or Editor: no panel from My Submissions. Opened from "Assigned to me", the stage shows them the panel, with empty "Reviewer" cells, the statuses, {OJS} the recommendations, and "Add Reviewer", "Read Review" and "More Actions". Each control opens a window with one sentence: "The current role does not have access to this operation." for a Section Editor, "Access denied." for an Editor ⚠ [A68](#a68) <sup>a</sup> |

## Fields & validation

**Add Reviewer window** (title "Add Reviewer"; opened by the panel's "Add
Reviewer" button). Its upper half is the reviewer search (Rules 5–8). While
the list shows, only "Close" leaves the window, at once. "Close", here and in
the windows below, is the arrow at the top left; its name is read out, not
shown. Once a reviewer is chosen, "Selected Reviewer" shows their name,
without an email address, with a "Change" link back to the search. "Change"
asks nothing and starts the window over: for the next reviewer picked, the
dates and the letter are the defaults again, and an entry freed with "Unlock"
(Rule 7) is locked again. <sup>v3</sup>

"Cancel" comes with the request form and never asks, whatever was changed:
the window closes and no reviewer is added. "Close" does the same with only a
reviewer chosen. After a changed due date, "Review Type" or "Do not send
email to Reviewer.", "Close" first asks "The data on this form has changed.
Do you wish to continue without saving?". Answered "Cancel", the question
leaves the window open with the change in place. Answered "OK", it closes the
window, and the Reviewers panel, on the page and after a reload, shows no row
for that reviewer. Unticked "Files To Be Reviewed" boxes are dropped without
the question, and so is a changed letter
([→ windows with a message](#message-windows)). <sup>d</sup>

The lower half holds the request form shared by all three add modes. Its
lines stand in the order of this table, with "Cancel" and "Add Reviewer"
under them:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Reviewer selection | yes | The request form below, and its submit button, stay hidden until a reviewer is chosen. The window offers no way to submit without one <sup>d</sup> |
| "Choose a predefined message to use, or fill out the form below." | no | Email template chooser. For a reviewer picked from the list it always shows. With no added templates it holds one option: "Review Request", or "Review Request Subsequent" for a reviewer whose button reads "Reassign" (Rule 8) ⚠ [A19](#a19). With added ones it lists those of both emails, on Round 1 too. "Create New Reviewer" and "Enroll Existing User" list the added templates of "Review Request", and show no chooser when there are none, on any round. A picked template fills the letter and is sent under its own subject ([A5](#a5), retired) <sup>d</sup> |
| "Email to be sent to reviewer" | no | Rich-text request letter, prefilled from the chosen template. Placeholders for name, deadlines and the review link are filled at send time. Effectively required: submitted with the letter emptied, here or in "Create New Reviewer", the window hangs with no word on screen, yet the reviewer is added and is sent the request email with a subject and no text ⚠ [A18](#a18). With "Do not send email to Reviewer." ticked the add goes through <sup>d</sup> |
| "Do not send email to Reviewer." | no | Checkbox. Skips the request email; the assignment is still created <sup>d</sup> |
| "Response Due Date" / "Review Due Date" (under "Important Dates") | yes | Date boxes with a calendar, prefilled per the journal's review setup (Rule 9). The permanent guidance "Review due date must be greater or equal to response due date." shows here and in the Edit window. What the boxes accept: [→ the due-date boxes](#due-date-boxes) <sup>f</sup> |
| "Files To Be Reviewed" | no | Collapsed file list with one checkbox per file of the round, all ticked by default. The inline warning "No Files Selected" appears here only when the round has no files at all. Unticking every box triggers no warning in this window (Rule 11) <sup>d</sup> |
| "Review Type" | yes | Radio group "Anonymous Reviewer/Anonymous Author", "Anonymous Reviewer/Disclosed Author", "Open". Preselected per the journal's review setup <sup>d</sup> |
| "Review Form" | no | Select, shown only when the journal has active review forms. Default "None / Free Form Review", or {OJS} the section's default form, preselected in all three ways of adding a reviewer (Rule 10) <sup>d</sup> |

<a id="due-date-boxes"></a>
**The due-date boxes** are the same in the Add Reviewer, Edit Review and
Resend Review Request windows. They take a calendar pick or a typed date:
<sup>f</sup>

- **Typed as year-month-day**, "2026-08-02" or "2030-3-4": saved as that date.
- **Typed in another order**: it looks accepted, but the date the box held
  before is silently saved ("11/12/2030" shows as "11122030") ⚠ [A16](#a16).
- **An impossible date**: saved as its text read one key earlier,
  "2030-02-30" as 2030-02-03 [A16](#a16).
- **A date already past**: accepted without any warning ⚠ [A17](#a17).
- **A review date before the response date**: refused with a notice at the top
  right, "There was an error adding the reviewer as review due date must be
  equal or greater than responde due date." ⚠ [A45](#a45), gone by itself
  within seconds. The window stays open and nothing is added or changed.
- **An emptied box**: "This field is required." shows at the box in "Add
  Reviewer" and "Resend Review Request", and nothing is sent. "Edit" answers
  with the notice "There was an error adding the reviewer. Please try again."
  ⚠ [A69](#a69); the window stays open and the dates are unchanged.
- **The calendar and a screen reader**: four windows hold these dates: "Add
  Reviewer", a reviewer row's "Edit" and "Resend Review Request", and "Edit
  Due Date" in a dashboard indicator's popover. The first one opened on a page
  lets a screen reader reach the calendar. In every later one opened on the
  same page without a reload, in any order, the calendar is hidden from screen
  readers, though the date box stays reachable ⚠ [A54](#a54).

**Create New Reviewer mode** (link "Create New Reviewer" inside the Add
Reviewer window) adds account fields above the shared form. The link "Back to
Search" at the top of the form returns to the list; what was typed is dropped
without a question. A refused form stays open with what was typed:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Given name | yes | Required in the site's primary language. Left empty: "This field is required." <sup>e</sup> |
| Family name | no | A family name in a language requires a given name in that language. Without one, a notice reads "You have added a family name for a language that is missing the given name. Please add a given name for this language." <sup>e</sup> |
| Affiliation | no | Free text <sup>e</sup> |
| "Reviewing Interests" | no | Tag field over the site-wide interests vocabulary. An interest already in use is suggested only once its whole word is typed: "limn" offers nothing, "limnology" offers it (*[User profile](U03-user-profile.md)*, Rule 8d) <sup>e</sup> |
| Username | yes | Hint: "The username must contain only lowercase letters, numbers, and hyphens/underscores.". A duplicate is refused with the notice "The selected username is already in use by another user.", other characters with "The username can contain only lower-case alphanumeric characters, underscores, and hyphens, and must begin and end with an alphanumeric character.". "Suggest" fills a lowercase proposal from the given name's first letter and the family name: Petra Fresh gives "pfresh", a given name alone "petra". With neither it fills nothing and says nothing <sup>e</sup> |
| Email | yes | Left empty: "This field is required."; malformed: "Please enter a valid email address.". A duplicate is refused with the notice "The selected email address is already in use by another user." <sup>e</sup> |
| Reviewer role select | yes | Shown only when more than one reviewer group serves the stage. Otherwise the single group is used silently <sup>e</sup> |
| "Appear on the masthead" checkbox | — | Shown ticked and disabled only while "Present a masthead based on user enrollments" and "Enable listing of reviewers on the masthead" (Settings › Website › "Appearance" › "Editorial Masthead") are both ticked; absent otherwise, as on a new journal or press. Informational only <sup>e</sup> |

**Enroll Existing User mode** (link "Enroll Existing User"; the form is
headed "Enroll an Existing User as Reviewer" and has the same "Back to
Search" link):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Search By Name" (user autocomplete) | yes | Searches users already enrolled in the journal who hold no reviewer role of any kind. On a press, membership in either stage's reviewer group excludes the user on both stages. A name that matches no such user, a reviewer's name included, lists a single suggestion, "No Matches", which can be picked like a name. Picked, it fills the box with "No Matches", and "Add Reviewer" then fails ⚠ [A50](#a50). "Add Reviewer" with the box empty is refused on the spot: the generic "This field is required." shows under the box, above its "Search By Name" label. A name typed and left without picking a suggestion is cleared when the box loses focus, so it is refused the same way. Enter pressed on a name typed and not picked answers with the notice "An existing user must be entered.", and nobody is added. Picking a user clears the message and the submit succeeds ([A14](#a14), retired) <sup>e</sup> |
| Reviewer role select | yes | Always shown. Even a single reviewer group renders as a one-option select, unlike Create New Reviewer, which then hides it <sup>e</sup> |
| "Appear on the masthead" checkbox | — | As in Create New Reviewer <sup>e</sup> |

**Closing the enroll form.** With a name typed in "Search By Name", a user
picked or a due date changed, "Close" first asks "The data on this form has
changed. Do you wish to continue without saving?". "OK" closes the window,
nobody added. Answered "Cancel", the window stays: a picked user stays too,
and a name only typed is cleared. The form's own "Cancel" closes at once,
and so does "Close" on an untouched form. <sup>e</sup>

**Edit Review window** (row action "Edit"; title "Edit Review"): the two due
dates, "Review Type" radios, the "Files To Be Reviewed" file list, and the
"Review Form" select; the submit button reads "OK". The select is offered only
while the review has not been submitted. Here, and only here, the "No Files
Selected" warning reacts to the checkboxes, appearing and disappearing as
boxes are ticked and unticked (Rule 11). The dates follow
[→ the due-date boxes](#due-date-boxes). After "OK" the window closes with no
notice. <sup>g</sup> <sup>v4</sup>

"Cancel" closes the window at once, even with a due date changed: nothing
asks, nothing is saved, and "Edit" opened again shows the old date. "Close"
asks first after a changed due date, "Review Type" or "Review Form": "The data
on this form has changed. Do you wish to continue without saving?". Answered
"Cancel", the question leaves the window open with the change in place.
Answered "OK", it closes the window and saves nothing: the row is unchanged,
and "Edit" opened again, on the same page or after a reload, shows the old
values. Files ticked or unticked bring no question, and those ticks are lost.
With nothing changed, "Close" closes at once. Escape asks as "Close" does,
except for a date just typed with the cursor still in its box: the second
Escape closes the window and the date is lost. <sup>g</sup> <sup>v4</sup>

**Send Review Reminder window** (row action "Send Reminder"; window title
"Review Reminder"): the reviewer's name and address (read-only); the
editable message "Email to be sent to reviewer", prefilled with the
journal's reminder email; and a read-only "Review Schedule" block of three
dates. The window offers no choice of message template, even where the
journal has alternates for the reminder email. While the reviewer has not responded
the dates are "Editor's Request", "Response Due Date" and "Review Due Date".
Once they have responded, "Response Due Date" gives way to "Review Acceptance
Date". The review due date shows in both variants. Submit button "Send
Reminder". <sup>h</sup> <sup>v5</sup>

**Thank Reviewer window** (row action "Thank Reviewer"): the reviewer's name
and email address (read-only), a prefilled thank-you message under "Email to
be sent to reviewer", and the "Do not send email to Reviewer." checkbox.
Submit "Thank Reviewer". <sup>j</sup>

**Unassign/Cancel window** (row action "Unassign Reviewer" while the request
is unanswered, "Cancel Reviewer" once it is answered): the prefilled notice
message "Email to be sent to reviewer", and the "Do not send email to
Reviewer." checkbox. The submit button reads "Unassign Reviewer" or "Cancel
Reviewer" to match (Rule 17).
**Reinstate Reviewer window**: the same shape, with the submit "Reinstate
Reviewer". Neither window offers a choice of message template.
<sup>v6</sup>
**Resend Review Request window** (on a declined row; no template chooser either):
the message "Email to be sent to reviewer", the "Do not send email to
Reviewer." checkbox, and under "Important Dates" fresh "Response Due Date"
and "Review Due Date" pickers; the buttons are "Cancel" and "Resend Review
Request". Each picker is preset from its own configured interval, exactly
as at add time ([A9](#a9), retired) (Rule 19). The window shows no date
guidance sentence, but the same date rule applies: a review due date
before the response due date is refused with the same notice [A45](#a45)
and a browser alert as well, and the window stays open ⚠ [A46](#a46). <sup>k</sup>

**Email Reviewer window** (row action "Email Reviewer"): "To" (read-only,
showing the reviewer's name), Subject and Body. Both are marked required,
but only the subject is enforced ⚠ [A13](#a13). With both empty, the one
error shown is "This field is required." under Subject. Submit button
"Send Email". The window then closes with no notice; the submission's activity
log gains "An email has been sent: {subject}". <sup>l</sup>

**Editorial Notes window** (row action "Editorial Notes"): one rich-text
field holding the notes kept about this reviewer, with the guidance "Record
notes about this reviewer that you would like to make visible to other
administrators, managers and all editors. Notes will be visible for future
review assignments." below it ⚠ [A4](#a4), then "Cancel" and "OK". "OK"
closes the window with no notice; a saved note shows only when the window is
opened again. <sup>l</sup>

**Log Response window** (row action "Log Response"): one required radio,
"Reviewer has accepted the invitation to review" / "Reviewer has declined the
invitation to review", under the prompt "Record the response on behalf of the
reviewer". Neither is chosen on a freshly loaded page; after an answer was
chosen for one reviewer, the window opens with it already chosen on every row
⚠ [A65](#a65). The window names the submission, not the reviewer. Submit "Log
Response"; the window then closes with no notice. <sup>k</sup> <sup>v1</sup>

<a id="message-windows"></a>
**Windows with a message or note box**, closed after a change or sent empty:
<sup>[f-a43](#fn-a43)</sup> <sup>[f-a64](#fn-a64)</sup>

- **Closing after a change to the text.** "Close" drops a change to the text
  alone without asking ⚠ [A43](#a43) in "Add Reviewer", "Send Reminder",
  "Resend Review Request", "Thank Reviewer", "Unassign Reviewer", "Cancel
  Reviewer", "Reinstate Reviewer", "Email Reviewer" (its Body) and "Editorial
  Notes"; in the last six so does Escape pressed outside the text box. Opened
  again, the window shows the text without the change. "Cancel" never asks in
  any of them. Where "Do not send email to Reviewer." is ticked as well, or
  the Subject of "Email Reviewer" is changed, "Close" first asks "The data on
  this form has changed. Do you wish to continue without saving?", and
  "Cancel" keeps the window with the changed text. Escape with the cursor in
  Subject drops the email unasked.
- **Sending an emptied message.** "Send Reminder", "Resend Review Request",
  "Thank Reviewer", "Unassign Reviewer", "Cancel Reviewer" and "Reinstate
  Reviewer" send the reviewer the email with its subject and no text, and the
  window hangs ⚠ [A64](#a64). "Add Reviewer" and "Email Reviewer" do the like
  ([A18](#a18), [A13](#a13)).

## Rules & state

1. **One table per round.** The "Reviewers" panel lists the selected round's
   review assignments. Each row is one reviewer of that round. There are five
   columns: "Reviewer" (full name), "Reviewer status", "Type" (review-type
   icons), "Actions" (the state's primary button or buttons, Rule 3) and
   "More Actions" (the ellipsis menu holding the remaining row actions). The
   same reviewer may sit on several rounds; each round shows only its own
   row. The rows stand in no fixed order, and no column sorts them
   ⚠ [A83](#a83). <sup>a</sup>
2. <a id="statuses"></a> **The status column.** Each row's status is
   recomputed from the assignment's real state every time the screen loads:

   | Status reads | When | Second line |
   |---|---|---|
   | "Request Sent" | Invitation out, no response, the response date today or later and the review date after today | none. The "Response due: {date}" line is missing here, though the date is set ⚠ [A7](#a7) |
   | "Request Accepted" | Reviewer accepted, the review date after today | "Review due: {date}" |
   | "Overdue" (red) | No response to a first request, and the response date has passed (a response date is in time all day) | "Response due: {date}" |
   | "Overdue" (red) | Accepted, and the review date is today or earlier: the row is already overdue on its review date ⚠ [→ Reviewer's review A18](U28-reviewers-review.md#a18) | "Review due: {date}" |
   | "Overdue" (red) | No response yet, the response date not passed, and the review date is today. This happens only when both dates fall on today, since the review date cannot come before the response date ⚠ [→ Reviewer's review A18](U28-reviewers-review.md#a18) | "Review due: {date}" |
   | "Request Declined" | Reviewer declined (hover: "The reviewer declined this review request.") | — |
   | "Request Resent" | Request re-sent after a decline, no response yet, even once its response date has passed ⚠ [A47](#a47) | "Response due: {date}", but the date shown is the review deadline ⚠ [A2](#a2) |
   | "Review Submitted" | Review in, no editor has opened its window yet; also after "Revert Decision" on a "Complete" row (Rule 16) | "Recommendation: {label}" {OJS} |
   | "Review Viewed" | An editor opened the review (Rule 14a), or had opened the request's window before the review came (Rule 14c) ⚠ [→ Submissions dashboard A29](U23-submissions-dashboard.md#a29); also after "Revert Decision" on a "Reviewer Thanked" row (Rule 16) | "Recommendation: {label}" {OJS} |
   | "Complete" | An editor pressed "Confirm" in the review's window (Rule 14b), or in the window of a request with no review (Rule 14d) | "Recommendation: {label}" {OJS}, where the review has one |
   | "Reviewer Thanked" | Thank-you sent or recorded; also a second "Confirm" on a reverted, previously thanked review (Rule 16) | "Recommendation: {label}" {OJS}, where the review has one |
   | "Request Cancelled" | Assignment cancelled (hover: "The editor cancelled this review request."), except one the reviewer had declined (Rule 17) | — |

   A "Competing Interests" badge is appended while the review carries an
   interest the reviewer declared, and stays once the policy that asked for
   it is emptied (Settings). An answer of "I do not have any competing
   interests" shows none.
   On a press, no recommendation line ever shows, because a press's review
   collects none [OMP1](#omp1). <sup>b</sup> <sup>v7</sup>
3. **What each status admits.** The row's offered actions follow the status.
   "Send Reminder" is the "Actions" button only in the "Overdue" states.
   "Read Review" is the button in "Review Submitted" and "Review Viewed".
   "Thank Reviewer" and "Revert Decision" are the buttons in "Complete", and
   "Revert Decision" alone in "Reviewer Thanked". The other states get no
   "Actions" button. The "More Actions" menu of a non-cancelled row offers,
   in order: "Review Details" (the same window the "Read Review" button
   opens, Rule 14a), "Email Reviewer", "Resend Review Request" only on
   "Request Declined", "Edit", the unassign entry ("Unassign Reviewer" while
   the request is unanswered, "Cancel Reviewer" once it is answered, Rule
   17), "History", then "Login As" and "Editorial Notes" per the Actors
   table, "Log Response" only while the request is unanswered, and "Send
   Review To ORCID" when the reviewer has an authenticated ORCID iD (Rule
   23). A request the reviewer never answered counts as answered from the
   moment an editor confirms it (Rule 14d): the row then offers "Cancel
   Reviewer" and no "Log Response". A cancelled row's menu opens with "Email
   Reviewer" and "Reinstate Reviewer", then "History" and the rest; it holds
   no "Review Details" and no "Edit". <sup>a</sup> <sup>v8</sup>
4. **The round's status line follows this table.** Adding reviewers,
   receiving reviews and confirming reviews move the round status box
   described in
   [→ the round status](U26-review-stage-and-rounds.md#round-status). This
   spec never restates those sentences.
5. <a id="search"></a> **Finding a reviewer.** The Add Reviewer window opens
   on "Locate a Reviewer": a searchable list of every user holding a
   reviewer role for the stage. Past 30 entries the list is paged behind a
   "View additional pages" bar.

   On a press the first page of the opening list does not honor the stage
   split. It holds the first 30 reviewers of both stages together, and a
   reviewer of the other stage selected from it is added. "Next" goes on in
   the stage's own pool alone, so past 30 reviewers some of the stage's own
   can stand on no page ⚠ [OMP2](#omp2).

   Each entry shows the name, affiliation and ORCID iD. The iD is a link
   showing the iD URL; an unauthenticated iD carries the suffix
   "(unauthenticated)" and an outline ORCID logo, an authenticated one the
   bare URL and the solid logo. It shows on a journal or press with ORCID
   turned off as well; the Reviewers table itself never shows an iD.
   <sup>v9</sup>

   The entry of a reviewer free to be chosen also shows the count of completed
   reviews ("0" for a reviewer never assigned), a "{N} active" badge only
   while the reviewer has at least one active review (a never-assigned
   reviewer's entry carries none), "Reviewer rating: {N}" stars, days since
   the last assignment, and reviewing interests. The days read "{N} days ago"
   from two days on, "Yesterday" for one day and also for a reviewer assigned
   today ⚠ [A36](#a36), and "Never assigned" for a reviewer never assigned.
   The entry of a reviewer already on the round, or locked (Rule 7), shows the
   name, the affiliation and its notice, but no completed count, last
   assignment, "{N} active" or "Same institution as author"; "Unlock" brings
   them.

   Every entry expands to full statistics, always shown: active reviews,
   "Reviews completed", "Review requests declined", "Review requests
   cancelled", "Days since last review assigned", "Average days to complete
   review". For a reviewer never assigned, "Days since last review assigned"
   carries no figure. "Reviewing Interests", "Editorial Notes" (when the viewer
   may read them) and "Biography" appear only when there is data; an empty
   section is omitted, not shown blank. <sup>c</sup>
6. **Search aids.** Who may use the search, the filters and the "View
   additional pages" bar is Actors row 3; an assistant-level participant is
   refused all three [A51](#a51). <sup>c</sup>
   - **"Search"** filters as the editor types and ignores capitals. It finds by
     name, email address, affiliation and reviewing interest. "Clear search
     phrase" restores the list. Search and filters are gone when the window is
     opened again.
   - **"Filters"**, a sidebar, has five sliders, each disabled until the enable
     button beside it is pressed. The filter then applies at once, from its
     own first value: "Rated at least" at 3 stars, "Reviews completed" at "10
     or more", "Days since last review assigned" at "0-365", "Active reviews
     currently assigned" at "0-20" and "Average days to complete review" at
     "75 or less". Pressing the same button again clears the filter and
     disables the slider.
   - **A reviewer never assigned** is gone from the list and from a search
     while any filter is enabled, even at its widest setting ⚠ [A28](#a28).
   - **"Submission Author List"**, above the list, shows the submission's
     author names with affiliations so the editor can spot conflicts: the
     first four in bold, the rest collapsed behind a "Show All {N} Authors" /
     "Show Less" toggle, which only a mouse click opens ⚠ [A71](#a71). Opened,
     every name is bold.
   - **"Same institution as author"** badges a reviewer whose affiliation
     matches an author's, capitals ignored.
7. **Locks and notices in the list.**
   - A reviewer already on this round, a declined or cancelled request
     included, carries a warning sign and "This reviewer has already been
     assigned to this review round." in place of "Select Reviewer", so they
     cannot be selected again. The entry is not dimmed.
   - A user who can see the author's identity is locked: anyone with any
     assignment on the submission, and every Journal Manager, Editor and
     Site Administrator. The lock reads "This reviewer is locked because they
     have been assigned a role which allows them to view the author's
     identity. Anonymous peer review can not be guaranteed. Would you like to
     unlock this reviewer anyway?" with an "Unlock" link. Unlocking frees the
     Select button for that entry, until "Change" is pressed (Fields).
     <sup>c</sup>
8. **Later rounds.** From Round 2 on, a reviewer whose previous-round review
   an editor has confirmed (the row there reads "Complete" or "Reviewer
   Thanked") stands at the top of the list, flagged "This reviewer completed a
   review in the last round.", and stays first through a search for somebody
   else. Their button
   reads "Reassign" instead of "Select Reviewer", and their request is "Request
   to review a revised submission". A reviewer whose row there still reads
   "Review Submitted" stands in the list like anyone, with "Select Reviewer".
   Everyone but a "Reassign" reviewer gets the first request (Side effects).
   <sup>c</sup> <sup>d</sup>
9. <a id="due-dates"></a> **Deadlines.** Every request carries a response due
   date (the date to accept or decline by) and a review due date. The
   defaults come from the journal's review setup, as weeks from today for
   each. When unset, the install falls back to 3 weeks for the response and
   4 for the review; the numbers belong to *Review setup & review forms*.
   On a site whose time zone is west of UTC (Settings), both dates are
   proposed one day too late ⚠ [A62](#a62).
   The review due date may not precede the response due date: "Add
   Reviewer", "Edit" and "Resend Review Request" refuse such a pair with a
   notice and accept equal dates (Fields). Nothing warns against a date
   already past ⚠ [A17](#a17).
   <sup>f</sup>
10. **Review type and form.** Each assignment carries its own review
    type (the three-way anonymity choice) and optionally one of the
    journal's review forms. The defaults come from the
    review setup and, for the form, {OJS} from the submission's section. The type
    gates the author's access to the finished review
    ([→ reading as the author](U26-review-stage-and-rounds.md#author-read-review)).
    What the reviewer wizard shows is the *Reviewer's review* feature. The
    form can be changed (Edit window) only until the review is submitted;
    afterwards the selector disappears. <sup>d</sup> <sup>g</sup>
11. **File access.** The reviewer sees exactly the round files ticked in the
    "Files To Be Reviewed" list, at add time and at any later "Edit".
    Editing replaces the whole selection with the current checkboxes. Which
    files populate that list is the round's Files for Review set
    ([→ Files for Review](U26-review-stage-and-rounds.md#review-files)). The
    "No Files Selected" warning appears in the Add window only when the
    round's list is empty. Only the Edit window shows and hides it reactively
    as boxes are ticked and unticked. Either way nothing blocks saving: an
    assignment can be created or saved with no files granted at all.
    <sup>d</sup> <sup>g</sup>
12. **Editing notifies the reviewer.** Saving the Edit window with a changed
    due date or review type puts a "Review assignment updated." task in the
    reviewer's own list and emails them the dates as saved ⚠ [A12](#a12)
    (Side effects). A changed due date does so on a declined and on a
    submitted row too, with an "Accept or Decline By" date ⚠ [A79](#a79). An
    edit that changes only files or the review form sends nothing. <sup>g</sup> <sup>v10</sup>
13. <a id="reminders"></a> **Reminders.** "Send Reminder" exists only while a
    row shows "Overdue". An editor cannot send the reminder form to an
    on-schedule reviewer; the free-form "Email Reviewer" window has no such
    gate. Sending stamps a dated "Reminder" milestone into the
    row's History (Rule 21).
    The reviewer's subsequent response erases that line ⚠ [A15](#a15).
    Separately, the install sends automatic reminder emails around each
    deadline. Their day-offsets are configured in *Review setup & review
    forms*, and each automatic send also lands in History.

    With one-click access on (Settings), a sent reminder carries a
    sign-in-free link of its own. The link in an earlier email opens a bare
    page reading "404 Not Found" once the editor opens the "Send Reminder"
    window, even when they leave it with "Cancel", and once the same reviewer
    is asked to review another submission of the journal
    ⚠ [→ Reviewer's review A9](U28-reviewers-review.md#a9). <sup>h</sup> <sup>v11</sup>
14a. <a id="read-review"></a> **The Read Review window.** The row's "Read
    Review" button opens a side window titled "Review: {submission title}".
    The menu's "Review Details" opens the same window titled "Review
    Details: {submission title}", and so do the buttons in the popover of
    the submissions dashboard's
    [→ review activity indicators](U23-submissions-dashboard.md#review-indicators):
    "View details" (review not yet submitted), "View unread recommendation"
    (submitted, not yet viewed) and "View recommendation" (viewed or
    confirmed), in the same words on a press. The rest of this rule is the window
    of a submitted review; what it shows on a request with no review yet is
    Rule 14c. From top to bottom it holds: <sup>i</sup> <sup>v12</sup>
    - the reviewer's name, with the "Download Review Form" menu beside it
      (Rule 15);
    - the guidance "Once this review has been read, press "Confirm" to
      indicate that the review process may proceed. If the reviewer has
      submitted their review elsewhere, you may upload the file below and
      then press "Confirm" to proceed.";
    - "Competing Interests" with the reviewer's statement, only where they
      declared one. An answer of "I do not have any competing interests"
      shows nothing here;
    - "Completed: {date and time}", the moment the review was submitted;
    - {OJS} "Recommendation: {label}", where the review has one;
    - on a review made without a review form, "Reviewer Comments" with the
      comment "For author and editor" and the editor-only one, headed "For
      editor" {OJS} / "For editor only" {OMP}. A comment left empty shows no
      heading, and with both empty "Reviewer Comments" is absent too. A long
      comment is cut short; "Read More" under it opens the whole of it in
      place, and nothing folds it again;
    - on a review made with a review form, the form's questions in place of
      the comments, each with its description, its required mark and the
      reviewer's answer, read-only. The form's title and description do not
      show. A choice question lists all its options with the reviewer's
      picked, an unanswered question shows empty, and a question kept out of
      the message to authors shows here as well. <sup>v13</sup>
      A "Drop-down box" question the reviewer left blank reads there as the
      question's first option ⚠ [A57](#a57);
    - "Reviewer Files", {OJS} "Recommendation" and "Reviewer rating", the
      parts an editor can change, and the buttons "Confirm" and "Cancel"
      (Rule 14b).

    Merely opening the window marks a submitted review viewed: once the
    window closes, the table reloads and the row reads "Review Viewed", and
    keeps reading it. A row returned to "Review Submitted" by "Revert
    Decision" (Rule 16) stays there when the window is opened again.
    <sup>v14</sup>
14b. <a id="modify-review"></a> **What an editor can change, and "Confirm".**
    What the reviewer wrote is read-only: an editor is offered no way to
    change a reviewer's comments, answers to a review form or
    competing-interests statement. The window takes three things from the
    editor: <sup>i</sup>
    - **"Reviewer Files"** lists the files the reviewer attached and those
      an editor added, each name a link that downloads the file, in the columns
      "Name", "Date" and "Component" (empty for these files). A "Search" link
      opens a search by name. "Upload File" above the list opens a three-step
      upload window ("1. Upload File", "2. Review Details", "3. Confirm"). A
      file added there is kept whether or not "Confirm" is pressed afterwards.
      One whose upload is left with "Close" on step 1 or 2 is kept too, but the
      list leaves it out until the Read Review window is opened again
      ⚠ [A61](#a61).
      A row's arrow shows "More Information", which opens the file's
      [→ "Information Center"](U36-submission-files.md#more-information);
      "Edit", which opens "Edit a file" with the name alone; and "Delete",
      which asks "Are you sure you wish to delete this item? This action cannot
      be undone.". Each upload, rename and delete adds a line to the activity
      log.
      <sup>v15</sup>
    - {OJS} **"Recommendation"**, a select under "Set or adjust the reviewer
      recommendation.", preset to the reviewer's own. It offers "Choose
      One", "Accept Submission", "Revisions Required", "Resubmit for
      Review", "Resubmit Elsewhere", "Decline Submission" and "See
      Comments", and is not required. With "Choose One" picked, "Confirm"
      keeps the recommendation the review had. <sup>v16</sup>
    - **"Reviewer rating"**: "No rating" or one to five stars, under "Rate
      the quality of the review provided. This rating is not shared with the
      reviewer.".

    A recommendation or rating is saved only by "Confirm". "Cancel" closes
    the window at once and drops them. "Close", Escape and a click beside the
    window first ask "The data on this form has changed. Do you wish to
    continue without saving?"; with nothing changed, or only a file added,
    they ask nothing. Leaving the page brings the browser's own question.
    <sup>v16</sup>

    **"Confirm"** asks nothing and shows no notice. The window closes and
    the row turns "Complete" (with the recommendation under the status
    {OJS}), offering "Thank Reviewer" and "Revert Decision"; a review
    thanked before a revert turns "Reviewer Thanked" instead (Rule 16). No
    further window opens by itself. The window can be opened and confirmed
    again on a "Complete" or "Reviewer Thanked" row, which keeps its status.
    <sup>v17</sup>

    {OJS} The request behind "Confirm" does not check the recommendation it
    is sent: one the window does not list, sent by hand, fails on the server
    or erases the reviewer's ⚠ [A60](#a60); the footnote gives it. <sup>[f-a60](#fn-a60)</sup>
14c. <a id="no-review-window"></a> **The window on a request with no
    review.** "Review Details" sits in the menu of every row that is not
    cancelled (Rule 3), so the window also opens on a request whose review
    is not submitted: unanswered, accepted, declined or re-sent. It holds
    the reviewer's name and the "Download Review Form" menu, the guidance
    paragraph, "Reviewer Files", {OJS} "Recommendation", "Reviewer rating" and
    the two buttons. "Recommendation" reads "Choose One", or the
    recommendation the reviewer kept with "Save for Later", with nothing
    saying it is unfinished. In place of the review it
    shows one dated line: <sup>v18</sup>
    - "Notified: {date and time}" on an unanswered request. A "Request
      Resent" row reads it too, with the date of the first request, not the
      resend's ⚠ [A42](#a42).
    - "Reminded: {date and time}" once an unanswered request was sent a
      reminder.
    - "Confirmed: {date and time}" on an answered request, accepted or
      declined alike.

    Nothing else the reviewer has saved so far shows as text, neither a
    comment, a form answer nor a declared interest; the files they have
    uploaded on step 3 are listed under "Reviewer Files". The downloads hold
    more (Rule 15). <sup>v18</sup>

    Opening the window leaves the row's status as it was. It does count as
    having viewed the review: when the reviewer later submits, the row
    reads "Review Viewed" at once, never "Review Submitted"
    ([→ Submissions dashboard A29](U23-submissions-dashboard.md#a29)).
    <sup>v14</sup>
14d. <a id="submit-for-reviewer"></a> **Confirming a request with no
    review.** This is how an editor records a review that arrived some other
    way, by email for example: open the window, add the file, {OJS} pick the
    recommendation, press "Confirm".
    - {OJS} "Confirm" goes through on an unanswered, accepted or re-sent
      request with nothing added and nothing picked. It asks nothing and says
      nothing. <sup>v19</sup>
    - {OMP} "Confirm" needs a file under "Reviewer Files"; a rating alone does
      not do. Without a file the window stays open and warns "No Files
      Uploaded" / "You have not uploaded any review files."; with one it goes
      through, and a file the reviewer uploaded on step 3 counts. The warning
      stays after an upload until "Confirm" is pressed again. <sup>v19</sup>

    The request then counts as accepted and completed at that moment, which
    replaces an earlier acceptance date. The row turns "Complete", with
    "Thank Reviewer" and "Revert Decision", and its menu becomes an answered
    request's (Rule 3). The reviewer is sent nothing and can no longer answer
    the request, and "Revert Decision" does not give it back to them: the row
    then reads "Review Submitted". No acceptance is logged and no acceptance
    email goes out (Side effects). <sup>v20</sup>
    - **A reviewer who had saved a draft** with "Save for Later" cannot finish
      it: the draft becomes the review. The window then reads "Completed:" and
      shows their comments or form answers, their declared interest and {OJS}
      their recommendation as a submitted review's. <sup>v20</sup>
    - **A reviewer who has the request open** at that moment gets no word of
      it: what they press next does nothing, and a review they were writing is
      lost ⚠ [A67](#a67).
    - **On a "Request Declined" row** "Confirm" goes through in the same way,
      but the row still reads "Request Declined", with neither "Thank
      Reviewer" nor "Revert Decision". "History" then shows "Declined" and
      "Completed", both at the moment of the press, and the reviewer's own list
      has the request under "Declined" and under "Completed". "Resend Review
      Request" still goes out from that row, email included, but the reviewer
      cannot answer it: "Accept Review, Continue to Step #2" is greyed out, and
      "Decline Review Request" fails on the server and does nothing to see.
      The row stays "Request Resent". <sup>v20</sup>
15. **Downloading a review.** The Read Review window's "Download Review
    Form" menu offers four exports: "Author-Only Sections Displayed" and
    "Editor Form Shows All Review Sections", each as PDF or XML. The files
    download through the browser, except in the cases below. Who gets them is
    in the Actors table: for anyone else each entry opens "Error" / "You are
    not authorized to access the requested resource." / "OK". <sup>i</sup>
    <sup>v21</sup>
    - **The author-only files** omit the editor-only comments and call the
      reviewer "Reviewer: {letter}". The letter counts the submission's review
      requests of every round, declined and unanswered ones included, in the
      order the app lists them at the moment of the download. So Round 2's
      only reviewer can be "C", and a letter can differ from the row's place
      in the "Reviewers" panel ⚠ [A84](#a84).
    - **On a review made with a review form**, all four list the form's
      questions with their answers, and the author-only ones leave out every
      question not marked "Included in message to author"
      ([→ form items](U29-review-setup-and-review-forms.md#items)). Where that
      leaves none, the author-only file has neither a question nor a comment
      block.
    - **The file name** is `submission_review_{submission}-{review}`, with
      ".pdf" or ".xml", for the author-only file and the full one alike
      ⚠ [A81](#a81).
    - **On a request with no review yet** the four entries work too. They give
      out what the reviewer kept with "Save for Later", both comments and
      {OJS} the recommendation included ⚠ [A77](#a77).

    In four places a file says something the window does not:
    - "Recommendation: Choose One" where there is no recommendation, on a
      press too ⚠ [A72](#a72);
    - in the XML, the day of the download as the day an unfinished review was
      completed ⚠ [A73](#a73);
    - "&" in a comment as `&amp;` ⚠ [A74](#a74);
    - in the PDF, under "Review Files", the files the author submitted
      ⚠ [A75](#a75).

    A review with no answer saved on its form, such as one whose questions are
    all "Radio buttons" or "Checkboxes", submitted with nothing ticked,
    downloads both PDFs laid out as a free-form review's, "None" under each
    comment block ⚠ [A56](#a56). <sup>[f-a56](#fn-a56)</sup>

    A form can hold a "Drop-down box" or "Radio buttons" question saved
    with no "Response Options"
    ([→ form items](U29-review-setup-and-review-forms.md#items)). On a
    review made with such a form, both XML entries fail every time: an
    "Error" window opens over the Read Review window with a programming
    error message and "OK", and no file arrives ⚠ [A58](#a58). The PDFs
    still download. <sup>[f-a58](#fn-a58)</sup>

    On an install where nobody has yet downloaded a review PDF or
    uploaded a library file, an email attachment, a plugin or import file, or an
    image (a logo or image on Settings › Website; a category, highlight,
    announcement or OJS issue cover image), both XML entries fail every
    time (a fresh install, or PKP's default test dataset as loaded): the
    browser leaves the workflow for a page reading
    `{"error":"You are not authorized to access the requested resource."}`
    and no file arrives ⚠ [A49](#a49). The first such download or upload,
    by anyone, makes both work for the whole install; a submission file
    does not, from the submission wizard, a workflow file list, a
    reviewer's files or a revision.
    <sup>[f-a49](#fn-a49)</sup>
16. **Thanking, and taking it back.** "Thank Reviewer" sends the
    acknowledgement, or only records it when the skip box is ticked. The row
    turns "Reviewer Thanked" and the on-screen notice reads "Thank you email
    sent to reviewer." or "Review marked as acknowledged. Email not sent.".
    "Revert Decision" asks "Unconsider this Review" / "Do you wish to mark
    this review as unconsidered?  The review history will be preserved."
    with "OK" and "Cancel". Confirming returns a
    "Complete" row to "Review Submitted" and a "Reviewer Thanked" row to
    "Review Viewed", with no notice either way. The acknowledgement itself
    survives the revert: "Confirm" in that "Review Viewed" row's window
    turns it "Reviewer Thanked" straight away, with "Revert Decision" alone
    and no second "Thank Reviewer": the revert takes back only the
    completion ([A27](#a27), retired). The review content is untouched; the
    activity log gains "{editor} has marked the round {n} review for
    submission {number} as unconsidered.". <sup>j</sup> <sup>v22</sup>
17. <a id="unassign"></a> **Unassign vs Cancel.** While the request is
    unanswered, the entry reads "Unassign Reviewer", and removing them
    deletes the row outright. The notice reads "Reviewer removed." and
    nothing of the invitation remains on the round. Once it is answered, by
    the reviewer's accept or decline or by an editor confirming the request
    (Rule 14d), the entry reads "Cancel Reviewer". Cancelling
    shows the notice "Reviewer cancelled.". The row then stays, as
    "Request Cancelled", for review managers and assistant-level
    participants alike. A declined request is the exception: its row stays
    "Request Declined", and a request re-sent from it cannot be answered
    ⚠ [A66](#a66). Both windows offer the same notice email, with a skip box
    (Fields). The reviewer keeps some entries that lead to a refusal
    ⚠ [A80](#a80). <sup>k</sup> <sup>v6</sup>
18. **Reinstate.** "Reinstate Reviewer" on a cancelled row restores the
    assignment to the state its dates imply (accepted, overdue, submitted…),
    with an optional notice email. The notice reads "Reviewer reinstated.".
    The reviewer's "Review pending." task does not come back ⚠ [A70](#a70).
    <sup>k</sup>
19. **Resend after a decline.** "Resend Review Request" on a declined row
    asks the reviewer to reconsider, with fresh response and review due dates
    (Fields), proposed as for a new request (Rule 9) ⚠ [A62](#a62), and an
    optional email. The notice reads "Request to reconsider
    the review assignment was sent." The row becomes "Request Resent" until
    the reviewer responds again ⚠ [A2](#a2). Its menu again offers "Unassign
    Reviewer" and "Log Response", because the request counts as unanswered
    once more. <sup>k</sup>
20. **Logging a response.** When a reviewer answers by email instead of
    clicking, "Log Response" records the acceptance or decline on their
    behalf. For a Section Editor, a Guest Editor or an assistant-level
    participant the entry and its window are there, but "Log Response" is
    refused with the notice "An unexpected error has occurred. Please reload
    the page and try again.", and the row stays as it was, unless a Section
    Editor or Guest Editor also holds a Reviewer role in the journal.
    <sup>v1</sup> For the
    others the row moves to "Request Accepted" or "Request Declined"
    exactly as if the reviewer had clicked. The reviewer receives no email,
    and the assigned editors get the same response notification a real
    reviewer click sends, with its From header set to the reviewer's own
    address. The entry exists only while the invitation is unanswered. When
    the reviewer answers while the window is open, theirs stands and the
    editor is not told ⚠ [A82](#a82).
    <sup>k</sup>
21. <a id="history"></a> **History.** "History" opens a side modal titled
    "History" listing the assignment's dated milestones, one line each,
    "{date and time} {milestone}" with the date in bold, oldest first. The
    milestones are:
    - "Assigned"
    - "Notified", the moment the request was sent
    - "Reminder"
    - "Confirm" or "Declined", the reviewer's answer
    - "Completed", the moment the review was submitted
    - "Acknowledged", the moment the reviewer was thanked

    A milestone the assignment has not reached is left out. An editor's
    "Confirm" on a submitted review adds no line. On a request with no review
    it sets both "Confirm" and "Completed" to that moment, and the day the
    reviewer accepted, if they had, is gone (Rule 14d). After "Resend Review
    Request" the "Declined" line is gone, no line stands for the re-sending,
    and "Notified" keeps the first request's date; the next answer adds its
    own line. Cancelling and reinstating add none. The assignment
    keeps one reminder date, overwritten by each reminder, so a reviewer
    reminded twice shows one "Reminder" line carrying the latest
    reminder's date. The reviewer's
    response erases the "Reminder" line ⚠ [A15](#a15). "Revert Decision"
    changes nothing in the list: the "Acknowledged" line stays.
    <sup>l</sup> <sup>v23</sup>
22. **Editorial Notes.** "Editorial Notes" opens the notes editors keep
    about a reviewer. Its guidance text names the audience: "administrators,
    managers and all editors" (Fields). The notes belong to the person, not
    the assignment: the same text appears, and is overwritten, wherever that
    reviewer is opened, on any submission ⚠ [A4](#a4). Of two editors who have
    it open at once, the last to save wins. The reviewer never sees them. They
    also surface read-only in the reviewer search (Rule 5) for those allowed. <sup>l</sup>
23. **ORCID deposit.** A row whose reviewer has an authenticated ORCID iD
    offers "Send Review To ORCID", with the confirm "Send this review to the
    reviewer's ORCID?". The action is intended for completed reviews but is
    offered in every state ⚠ [A1](#a1).

    {OJS} On a journal that uses ORCID's member API, the entry sends a
    submitted review to the reviewer's ORCID record, confirmed or not.
    "Confirm" in the review's window sends it by itself, and a second one
    updates the same ORCID entry. On ORCID's public API, with ORCID off, or on
    a press, the entry is offered and does nothing, silently. A Section
    Editor, Guest Editor or assistant-level participant is refused with "An
    unexpected error has occurred. Please reload the page and try again."
    ⚠ [→ ORCID integration A32](U04-orcid-integration.md#a32). The ORCID
    plumbing is the *ORCID integration* feature. <sup>i</sup>

## Side effects

- **Adding a reviewer** → the row appears with the notice "{name} was
  assigned to review this submission and sent an email notification.", or
  "{name} was assigned to review this submission and was not sent an email
  notification." with the skip box. The reviewer
  gets a "Review pending." task in their own task list. Unless skipped, they
  also get the request email, sent under the acting editor's name: "Request to
  review a revised submission" for a reviewer added with "Reassign" (Rule 8),
  "Invitation to review" {OJS} / "Manuscript Review Request" {OMP} for everyone
  else, on a later round or a past Round 1 too. When
  the journal has reviewer one-click access enabled, the email carries a
  sign-in-free review link. The landing is the *Reviewer's review* feature;
  the invitation record is
  [→ user invitations](U06-user-invitations.md#invitation-states). The
  assignment is logged in the submission's activity log. <sup>m</sup>
- **Creating a new reviewer** → a user account is created with a generated
  password. Unless the skip box is ticked, a welcome email ("Registration as
  Reviewer…") carries the username and that password. The account must
  change its password at first sign-in
  ([→ forced password change](U01-login-and-sessions.md)). The new account
  joins the chosen reviewer group. It is not on the public "Editorial
  Masthead" yet: where reviewers are listed there, "Peer Reviewers in Previous
  Year" names those who completed a review last year. <sup>e</sup>
- **Enrolling an existing user** → the user gains the chosen reviewer role
  permanently. No separate email is sent beyond the request itself.
  <sup>e</sup>
- **Editing an assignment** (date or type changed) → the reviewer task
  "Review assignment updated." plus the change-notice email, subject "Your
  review assignment has been changed for {journal}", with the just-saved
  deadlines. No box on the reviewer's Profile › Notifications stops the
  task. The email ends with a sentence offering to unsubscribe, whose link
  opens a page that does not offer this email type ⚠ [A12](#a12).
  <sup>g</sup> <sup>v10</sup>
- **Manual reminder** → the reminder email (subject "A reminder to please
  complete your review"), a "Notification sent." notice to the editor, a
  "Reminder" date in History (erased once the reviewer responds
  ⚠ [A15](#a15)), and an activity-log entry. Sent to a reviewer who is late
  with the answer alone, it says the review itself was expected by a date
  still ahead ⚠ [A78](#a78). <sup>h</sup>
- **Automatic reminders** → two emails go out from the journal's principal
  contact when the configured day-offsets are reached, before a deadline as
  well as after it (the clocks are in *Review setup & review forms*): the
  response reminder ("Will you be able to review this for us?" {OJS} /
  "Manuscript Review Request" {OMP}) and the review reminder ("A reminder to
  please complete your review"). Sent ahead of a date, they can speak of it as
  passed [A78](#a78). Each send stamps the History "Reminder" date and adds
  "An automatic reminder email was sent to to {reviewer}" to the activity log,
  with "to" twice. A reviewer response resets the reminder bookkeeping. That
  is the same reset that erases the History "Reminder" milestone
  ⚠ [A15](#a15). <sup>h</sup>
- **Confirming a review** (Rule 14b) → {OJS} on a journal that uses ORCID's
  member API, the review is deposited to the reviewer's authenticated ORCID
  record, if any (Rule 23; the consent flow belongs to *ORCID integration*).
  The activity log gains "Editor {editor} has confirmed a review for the round
  {n} review for submission {number}." only from a "Confirm" on a row already
  "Complete" or "Reviewer Thanked". The "Confirm" that completes the review
  adds no such line, the first time or after "Revert Decision", so the log
  does not say who completed it. The reviewer's submit already cleared their
  "Review pending." task (*Reviewer's review*). <sup>i</sup> <sup>v24</sup>
- {OJS} **Changing a recommendation** in the window (Rule 14b), or setting
  one on a request with no review (Rule 14d) → on "Confirm" the activity log
  gains "The recommendation for the round {n} review of submission {number}
  has been set by the editor, {editor}, on behalf of the reviewer,
  {reviewer}.". A "Confirm" that leaves the recommendation as it was adds no
  such line. Step 3 of the reviewer's own submitted review then shows the
  editor's choice. <sup>v24</sup>
- **Adding a file** to a review → the file is stored at once, before any
  "Confirm" (Rule 14b), and it also shows in the reviewer's own "Reviewer
  Files" on step 3, before and after their submit
  ([→ the reviewer's step 3](U28-reviewers-review.md#step-3)).
  <sup>v15</sup>
- **Confirming a request with no review** (Rule 14d) → the reviewer's
  "Review pending." task is removed. The activity log gains nothing, neither
  an "accepted" line for the reviewer nor one for the "Confirm"; {OJS} a
  recommendation picked is its only trace there. No acceptance email goes to
  the assigned editors, and the reviewer is sent nothing. <sup>v20</sup>
- **Thanking** → the acknowledgement email "Thank you for your review"
  (unless skipped) and the "Acknowledged" date in History. <sup>j</sup>
- **Unassigning/cancelling** → the notice email (unless skipped), the same
  for both: subject "Request for Review Cancelled", saying that the editors
  have decided to cancel the request to review the submission ({OJS} with
  "reivew" for "review" and "We apologize any inconvenience" in its text). The
  reviewer's "Review pending." task is removed. The activity log gains "The
  round {n} review by {reviewer} for submission {number} has been
  cleared.", for both. The reviewer stays in the submission's discussions
  they were part of, though pressing such a discussion's row in their Tasks
  list is refused [A80](#a80). <sup>k</sup> <sup>v6</sup> <sup>v25</sup>
- **Reinstating / resending** → the respective email (unless skipped; the
  reinstate notice asks "Can you still review something for {journal}?", with
  a slip in its text ⚠ [A76](#a76)) and a line in the submission's activity
  log. The reinstate's line reads "The round {n} review by {reviewer} for
  submission {number} has been reinitiated.", the resend's
  "Resent the request to review in round {n} to {reviewer} for submission
  {number}.". Each email sent adds "An email has been sent: {subject}". A
  reinstated reviewer does not get the "Review pending." task back
  [A70](#a70). The resend email asks the
  reviewer to "accept or decline the request by {date}", and that date is
  the response date the request had before the resend, not the "Response
  Due Date" picked in the window ⚠ [A44](#a44). <sup>k</sup>
- **Logging a response** → the same emails and bookkeeping as the reviewer's
  own accept or decline (owned by the *Reviewer's review* feature).
  <sup>k</sup>
- **Adding a suggested reviewer** → when the added or enrolled reviewer
  matches one of the author's reviewer suggestions, the suggestion is marked
  approved and disappears from the suggestions panel (the panel is the
  *Reviewer suggestions* feature). <sup>m</sup>

## Settings that modify behavior

All but the last of these live on other features' screens. They are listed
here for their effect on this panel. The configuration surfaces belong to *Review setup &
review forms* unless said otherwise. <sup>n</sup>

- **Default review type**: preselects the "Review Type" radios.
- **Weeks to respond / weeks to complete**: the due-date defaults (Rule 9).
- **Automatic reminder day-offsets**: arm the automatic reminder emails
  (Rule 13).
- **Reviewer one-click access**: adds the sign-in-free keyed link to the
  request and to the reminders, sent by an editor or automatic. The resend's
  email and the change notice give the plain address, which asks a signed-out
  reviewer to log in. The letter in "Add Reviewer" and "Send Reminder" shows
  the review link as a placeholder, and the resend's letter the plain address,
  whether the setting is on or off. A link lasts for the weeks set for
  completing a review plus four more, counted from the email, whatever due date
  the request carries; after that it opens "Invitation Unavailable". Rule 13
  says what ends it sooner. Turning the setting off ends the links already sent
  ("404 Not Found"). <sup>h</sup> <sup>v11</sup>
- **"Competing Interests"** (Settings › Workflow › Review, "Reviewer
  Guidance"; empty at install): with a policy text there, the reviewer is
  asked about competing interests, a declared one badges the row (Rule 2)
  and heads the submitted review in the Read Review window (Rule 14a).
  Emptied, new reviewers are not asked; a statement given while a policy was
  set keeps its badge and its place in the window. <sup>v7</sup>
- **Review forms**: populate the "Review Form" selects. {OJS} A section's
  default form is preselected in all three ways of adding a reviewer (section
  configuration is *Sections* territory).
- **Reviewer suggestions enabled** (workflow settings): the Add Reviewer
  window can be opened from a suggestion, arriving with that person
  preselected or prefilled. The suggestions panel itself is the *Reviewer
  suggestions* feature. <sup>d</sup>
- **The site's time zone** ("time_zone" in the general section of the
  installation's configuration file, UTC unless changed): decides which day
  is "today" for the proposed due dates (Rule 9). At UTC or east of it they
  are today plus the weeks set; west of it, one day later ⚠ [A62](#a62). <sup>n</sup>

## Cross-feature interactions

- **Review stage & rounds**: the stage screen, round machinery, round
  status box, Files for Review, and the author's read-only reviewers list.
  This spec owns everything inside the Reviewers panel and its windows.
- **Reviewer's review**: the reviewer's own experience, meaning the request
  landing, accept/decline, the wizard, and one-click access. Log Response
  (Rule 20) drives that feature's accept/decline path from the editor's
  side, and a request an editor confirms with no review (Rule 14d) ends it
  there.
- **Review setup & review forms**: every default named in Settings, the
  reminder clocks, and review-form authoring.
- **Reviewer suggestions**: the suggestions panel and its "add" entry into
  this feature's window.
- **User invitations**: the invitation record behind one-click review
  links.
- **Sign-in & sessions**: "Login As" on a reviewer row, and the forced
  password change a created reviewer account goes through.
- **Users management**: the reviewer role memberships this feature creates
  (Create/Enroll) are otherwise managed there.
- **Editorial decision recording**: decisions close rounds. Nothing in this
  panel records a decision.
- **ORCID integration**: the review deposit behind Rule 23.
- **Tasks & discussions**: the reviewer's "Review pending." task cleanup on
  unassignment, and which reviewers a discussion may include
  ([→ Tasks & discussions](U37-tasks-and-discussions.md)).

## Canonical scenarios

Scenarios 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 16, 20, 21 and 22 run on a
scratch journal with throwaway accounts: an editor whose notices no other
test reads (1, 5, 12), a Journal Manager who also holds the Reviewer role and
a reviewer pool past thirty (2), a fresh address (3), a user to enroll (4),
reviewers whose mailbox or task list is read (1, 6, 7, 9, 11, 12, 21), an
active review form (6, 9, 10, 21), one-click reviewer access switched on (6,
12), reviewers who write their review on their own screens (9, 10, 16, 21), a
review setup of the journal's own (20), a competing-interests policy (21) and
a Section Editor who also reviews (22). Every other scenario, and scenario
20's control, runs on the seeded journal with ready accounts and scratch
submissions. Each email is read in the mailbox of the address it was sent to.
The accounts, the passwords and the tooling recipe are in the footnote.
<sup>s</sup>

1. **Invite a reviewer**

   Given: Editor, on a round with review files, with two Reviewers of the
   journal not yet invited.

   - **"Add Reviewer"**: press it: the window opens on "Locate a Reviewer"
     with no request form and no submit button below the list. Search the
     first reviewer by name and press "Select Reviewer": "Selected Reviewer"
     shows the name, without an email address, with a "Change" link, and the
     request form appears below it with the prefilled request letter and the
     two due dates ("Response Due Date", "Review Due Date"), preset from the
     journal's review setup.
   - **"Change"**: set "Review Due Date" a week after its preset date and
     press "Change": the search shows again, and nothing asks. Select the
     same reviewer again: "Review Due Date" is back at its preset date.
   - **"Close" with a reviewer picked**: press "Close", the arrow at the
     window's top left: the window closes at once, nothing asks, and no row
     is added. Press "Add Reviewer" again and select the first reviewer.
   - **"Close" after a date change**: set "Review Due Date" a week after
     its preset date, by the calendar or by typing it as YYYY-MM-DD in the
     date box (this step does not check the calendar's screen-reader
     exposure, which this second window on the page lacks ⚠ [A54](#a54)).
     Press "Close": it asks "The data on this form has changed. Do you wish
     to continue without saving?". Press "Cancel": the window stays open
     with the changed date. Press "Close" again, then "OK": the window
     closes and the Reviewers panel shows no row for the reviewer, also
     after a page reload.
   - **"Close" after a change to "Review Type" or the skip box**: press "Add
     Reviewer", select the first reviewer, choose "Open" under "Review Type"
     and press "Close": it asks the same question. Press "OK": the window
     closes and no row is added. Press "Add Reviewer", select the first
     reviewer again, tick "Do not send email to Reviewer." and press "Close":
     it asks again. Press "OK": no row is added. Press "Add Reviewer" again
     and select the first reviewer.
   - **The add**: press "Add Reviewer": the notice reads "{name} was
     assigned to review this submission and sent an email notification."
     and the row reads "Request Sent" (its "Response due:" line is missing
     ⚠ [A7](#a7)). The reviewer's mailbox holds the request email
     ("Invitation to review" {OJS} / "Manuscript Review Request" {OMP}),
     sent under the Editor's name, and the submission's activity log
     records the assignment. Verify that the email's body holds the
     letter's text: a request submitted with the letter emptied creates
     the row without any feedback and sends an email with a subject and no
     text ⚠ [A18](#a18).
   - **"Editorial Notes"**: open the row's "More Actions" menu: it lists,
     in order, only "Review Details", "Email Reviewer", "Edit", "Unassign
     Reviewer", "History", "Login As", "Editorial Notes" and "Log Response".
     Press "Editorial Notes": the window shows one text field above the
     guidance "Record notes about this reviewer that you would like to make
     visible to other administrators, managers and all editors. Notes will be
     visible for future review assignments." ⚠ [A4](#a4).
   - **"Do not send email to Reviewer."**: add the second reviewer the same
     way with that box ticked: the notice reads "{name} was assigned to
     review this submission and was not sent an email notification." and
     the row reads "Request Sent".
   - **Control**: the second reviewer's mailbox holds no request email.
     <sup>s</sup>

2. **The list warns before anonymity breaks**

   Given: Journal Manager holding no Reviewer role, on a round with one
   reviewer invited and one whose request was declined, on a journal with
   over thirty Reviewers, one also a Journal Manager, the rest never
   assigned, one of them with the affiliation of the submission's author,
   "Harbour University".

   - **The opening list**: press "Add Reviewer": the submission's author is
     named in bold above the list, the "Filters" sidebar offers the five
     sliders "Rated at least", "Reviews completed", "Days since last review
     assigned", "Active reviews currently assigned" and "Average days to
     complete review", each slider disabled until the enable button beside
     it is pressed, and the list shows 30 entries above a "View additional
     pages" bar. Press the enable button beside "Reviews completed": that
     slider is enabled (a name search made while it stays enabled drops the
     never-assigned reviewers ⚠ [A28](#a28)). Press the same button again,
     now reading "Clear filter: Reviews completed": the slider is disabled
     again. Search one of the never-assigned reviewers by name: the entry
     shows the name, the completed count "0" and "Never assigned", with no
     "{N} active" badge.
   - **The other ways to search**: replace the name in "Search" with that
     reviewer's email address: their entry is listed. Replace it with
     "harbour university", in small letters: the reviewer who shares the
     author's affiliation is listed, badged "Same institution as author".
     Press "Clear search phrase": the list shows 30 entries again.
   - **A locked entry**: in "Locate a Reviewer", search the manager-reviewer
     by name: the entry is locked with "This reviewer is locked because they
     have been assigned a role which allows them to view the author's
     identity. Anonymous peer review can not be guaranteed. Would you like
     to unlock this reviewer anyway?", with no completed count, no "Never
     assigned" and no "Select Reviewer" button. Press "Unlock": the completed
     count "0", "Never assigned" and the "Select Reviewer" button appear.
     Select them, then press "Change" and search them again: the entry is
     locked again. Press "Unlock", select them and press "Add Reviewer":
     their row reads "Request Sent".
   - **Entries already on the round**: open "Add Reviewer" again and search
     the invited reviewer: the entry shows a warning sign and "This reviewer
     has already been assigned to this review round.", with no completed
     count and no "Select Reviewer" button. Search the reviewer who declined:
     the entry shows the same notice and no "Select Reviewer" button.
   - **Control**: the signed-in manager owns no row: "More Actions" on the
     invited reviewer's row offers "Editorial Notes". <sup>s</sup>

3. **Create a brand-new reviewer**

   Given: Journal Manager, in the Add Reviewer window of a round, with a
   fresh email address.

   - **"Back to Search"**: choose "Create New Reviewer", type "Petra" as the
     given name and press "Back to Search" at the top of the form: the list
     shows again, and nothing asks. Choose "Create New Reviewer" again: the
     given name is empty.
   - **"Create New Reviewer"**: the account fields stand above the request
     form, with no "Appear on the masthead" box (reviewers are not listed on
     a new journal). Type "Petra" as the given name, "Fresh" as the family
     name and the fresh address in Email, then press "Suggest" beside
     Username: "pfresh" appears.
   - **"Reviewing Interests"**: type "limnology" and press Enter: it stands
     in the field as a tag.
   - **What the form refuses**: empty the given name and press "Add
     Reviewer": "This field is required." shows and the window stays open.
     Type "Petra" back, replace the email with "petra.fresh" and press "Add
     Reviewer": "Please enter a valid email address." shows. Restore the
     fresh address, replace the username with "petra fresh", with a space,
     and press "Add Reviewer": the notice "The username can contain only
     lower-case alphanumeric characters, underscores, and hyphens, and must
     begin and end with an alphanumeric character." appears.
   - **Duplicates refused**: replace the username with the Journal Manager's
     own username and press "Add Reviewer": the notice "The selected username
     is already in use by another user." appears. Restore the suggested
     username, replace the email with the Journal Manager's own address and
     press "Add Reviewer": the notice "The selected email address is already
     in use by another user." appears.
   - **The add**: restore the fresh address and press "Add Reviewer": the
     row reads "Request Sent", and the journal's users list shows the new
     account with the Reviewer role.
   - **The search by interest**: press "Add Reviewer" again and type
     "limnology" into "Search": Petra Fresh's entry is listed.
   - **The new account's mailbox**: holds the welcome email ("Registration
     as Reviewer…") with the username and a password, and the request
     email.
   - **First sign-in**: sign in with that password: the "Change Password"
     form opens ([→ sign-in flows](U01-login-and-sessions.md)).
   - **Control**: the create form shows no reviewer role select, one
     reviewer group serving the stage. <sup>s</sup>

4. **Enroll an existing user**

   Given: Journal Manager, in the Add Reviewer window of a round, with an
   Author of the journal who holds no reviewer role.

   - **The enroll form's "Close"**: choose "Enroll Existing User", type the
     Author's name into "Search By Name" without picking a suggestion, and
     press "Close", the arrow at the window's top left: it asks "The data on
     this form has changed. Do you wish to continue without saving?". Press
     "OK": the window closes and no row is added. Press the panel's "Add
     Reviewer" again.
   - **"Enroll Existing User"**: choose it: the form is headed "Enroll an
     Existing User as Reviewer" with "Search By Name", a one-option
     reviewer role select, and no "Appear on the masthead" box. Press "Add
     Reviewer" with the field empty: "This field is required." shows under
     the box.
   - **A name typed, not picked**: type the Author's name and click outside
     the box without picking a suggestion: the name is cleared. Press "Add
     Reviewer": "This field is required." shows under the box again.
   - **Enter on a name not picked**: type the Author's name and press Enter
     without picking a suggestion: the notice "An existing user must be
     entered." appears and no row is added.
   - **The pick**: type the Author's name and pick them: the message
     clears. Press "Close": it asks "The data on this form has changed. Do
     you wish to continue without saving?". Press "Cancel": the window stays
     open with the Author still in the box. Press "Add Reviewer": the row
     reads "Request Sent".
   - **The users list**: the journal's users list shows the user now also
     holds the Reviewer role.
   - **Control**: typing the name of an existing reviewer into the same
     autocomplete finds no one: the list offers only "No Matches"
     ([A50](#a50)). <sup>s</sup>

5. **Deadlines are validated**

   Given: Editor, in the Add Reviewer window of a round with no files, with
   a reviewer selected.

   - **"Files To Be Reviewed"**: the list is empty and shows the inline
     warning "No Files Selected".
   - **Inverted dates**: set "Review Due Date" before "Response Due Date",
     press "Add Reviewer" and look at once: a notice at the top right, gone
     by itself within seconds, reads "There was an error adding the
     reviewer as review due date must be equal or greater than responde
     due date." [A45](#a45); no assignment is created and the window stays
     open.
   - **Control**: set "Review Due Date" to the same day as "Response Due
     Date" and press "Add Reviewer": the row appears.

6. **Edit an assignment, reviewer is told**

   Given: Editor, on a round with two review files and a "Request Sent"
   row, on a journal with an active review form and one-click reviewer
   access switched on, whose Reviewer is ready to sign in.

   - **"Edit", the dates**: open the row's "Edit": the "Edit Review" window
     shows the guidance "Review due date must be greater or equal to
     response due date.". Set "Review Due Date" before "Response Due Date",
     press "OK" and look at once: the notice "There was an error adding the
     reviewer as review due date must be equal or greater than responde
     due date." refuses it at the top right [A45](#a45) and the window
     stays open. Set "Review Due Date" a week after the original date and
     press "OK": the window closes with no notice.
   - **The reviewer's side**: Reviewer: before signing in, open the review
     link in the change notice their mailbox holds: the site asks them to log
     in. Sign in: the header's Tasks panel holds "Review pending." and
     "Review assignment updated." for the submission.
   - **"Close" with a changed date**: Editor: open "Edit" again, set "Review
     Due Date" two weeks after the original date and press "Close", the arrow
     at the window's top left: it asks "The data on this form has changed. Do
     you wish to continue without saving?". Press "Cancel": the window stays
     open with the new date in place. Press "Close" again, then "OK": the window closes and the row is
     unchanged. Open "Edit" again: it shows the date saved before. Press
     "Close" with nothing changed: the window closes at once.
   - **"Close" with another review type or form**: open "Edit", choose "Open"
     under "Review Type" and press "Close": it asks the same question. Press
     "OK", then open "Edit" again: the review type is the old one. Choose the
     journal's form under "Review Form" and press "Close": it asks again.
     Press "OK", then open "Edit" again: "Review Form" reads "None / Free Form
     Review".
   - **"Close" with other files ticked**: untick every file and press
     "Close": the window closes at once, nothing asks. Open "Edit" again:
     the files are ticked as before.
   - **"Files To Be Reviewed"**: untick every file: "No Files Selected"
     appears. Tick the first file back: the warning disappears. Press "OK".
   - **The reviewer's files**: Reviewer: "Respond to request" opens step 1:
     "Review Files" lists the first file alone.
   - **Control**: the reviewer's mailbox holds no second change notice and
     the Tasks panel no second "Review assignment updated.": a files-only
     edit sends nothing. <sup>s</sup>

7. **Remind an overdue reviewer**

   Given: Editor, on a round with three reviewers: one whose response date
   has passed without an answer, one who accepted and whose review date
   has passed, and one still on schedule, its review date after today.

   - **The overdue row**: reads "Overdue" in red with "Response due:
     {date}", and its button reads "Send Reminder".
   - **"Review Reminder"**: press "Send Reminder": the window shows the
     reviewer's name and address, the message under "Email to be sent to
     reviewer" with no choice of template, and the "Review Schedule" dates
     "Editor's Request", "Response Due Date" and "Review Due Date". Press
     "Send Reminder": the notice "Notification sent." appears and the
     reviewer's mailbox holds "A reminder to please complete your review".
   - **"History"**: open the row's "History": the "History" window lists
     "Notified" and "Reminder", each after its date and time. Check it before
     the reviewer responds, because their response erases the "Reminder" line
     ⚠ [A15](#a15).
   - **"Review Details" on the reminded request**: open the row's "More
     Actions" › "Review Details": the dated line reads "Reminded: {date and
     time}". Press "Cancel": the row still reads "Overdue".
   - **The overdue review**: the accepted reviewer's row reads "Overdue" in
     red with "Review due: {date}", and its button reads "Send Reminder".
     Press it: this time the "Review Schedule" dates are "Editor's
     Request", "Review Acceptance Date" and "Review Due Date". Press "Send
     Reminder" in the window: the notice "Notification sent." appears and
     the accepted reviewer's mailbox holds "A reminder to please complete
     your review".
   - **"Email Reviewer"**: on the on-schedule row open "Email Reviewer":
     "To" shows the reviewer's name. Type "A question about your review" in
     Subject and "Will you meet the review date?" in Body, then press "Send
     Email": the reviewer's mailbox holds that email.
   - **Control**: the on-schedule row, reading "Request Sent", offers no
     "Send Reminder" button. <sup>s</sup>

8. **Log a response on the reviewer's behalf**

   Given: Editor, on a "Request Sent" row.

   - **"Log Response"**: open it, choose "Reviewer has accepted the
     invitation to review", and press "Log Response": the row reads
     "Request Accepted" with "Review due: {date}".
   - **Control**: the "Log Response" entry is gone from that row's menu
     afterwards.

9. **Read, rate, confirm, thank**

   Given: Editor, on a round of a journal with an active review form, where
   one Reviewer has submitted a review with both comment blocks and a second
   Reviewer's request, with no review form, is unanswered; both Reviewers
   are ready to sign in.

   - **"Read Review"**: the row reads "Review Submitted". Press "Read
     Review": the window "Review: {submission title}" opens. It shows the
     reviewer's name, the guidance "Once this review has been read, press
     "Confirm" to indicate that the review process may proceed. If the
     reviewer has submitted their review elsewhere, you may upload the file
     below and then press "Confirm" to proceed.", the line "Completed: {date
     and time}" and the reviewer's comments split into "For author and
     editor" / "For editor" ({OMP}: "For editor only").
   - **The row after the window closes**: press "Cancel": the row reads
     "Review Viewed", also after a page reload.
   - **"Edit" after submission**: open the row's "Edit": the window offers
     no "Review Form" select.
   - **The unanswered row**: the second reviewer's row ("Request Sent") has
     no button where the first row shows "Read Review"; its "Edit" still
     offers the "Review Form" select.
   - **"Review Details" on the unanswered request**: open the second
     reviewer's "More Actions" › "Review Details": the window "Review
     Details: {submission title}" opens and its dated line reads "Notified:
     {date and time}". Press "Cancel": the second reviewer's row still reads
     "Request Sent".
   - **"Reviewer rating" and "Confirm"**: press the first row's "Read
     Review", choose four stars under "Reviewer rating" and press "Confirm":
     the window closes with no question and no notice, and the row turns
     "Complete" and offers "Thank Reviewer" and "Revert Decision".
   - **"Confirm" on a "Complete" row**: open the row's "More Actions" ›
     "Review Details": the same review shows in the window "Review Details:
     {submission title}", with the four stars still chosen. Press "Confirm":
     the row still reads "Complete", and the submission's activity log lists
     "Editor {editor} has confirmed a review for the round 1 review for
     submission {number}.".
   - **The reviewer's side**: Reviewer: sign in: the Tasks panel holds no
     "Review pending." for the submission.
   - **"Thank Reviewer"**: Editor: press it, then "Thank Reviewer" in the
     window: the notice reads "Thank you email sent to reviewer.", the row
     reads "Reviewer Thanked", and the thank-you is in the reviewer's
     mailbox. The row's "History" lists "Assigned", "Notified", "Confirm",
     "Completed" and "Acknowledged", each after its date and time.
   - **"Confirm" on a "Reviewer Thanked" row**: open the row's "More
     Actions" › "Review Details" and press "Confirm": the row still reads
     "Reviewer Thanked".
   - **"Revert Decision"**: press it and confirm "Unconsider this Review":
     the row returns to "Review Viewed" with no notice. "Read Review" shows
     the comments unchanged. Press "Cancel": the activity log lists "…as
     unconsidered.", and the row's "History" still lists "Acknowledged".
   - **Confirmed again after the revert**: press "Read Review", then
     "Confirm": the row reads "Reviewer Thanked" at once and offers "Revert
     Decision" alone, with no "Thank Reviewer".
   - **The second reviewer's review**: Reviewer (the second): sign in: their
     request for the submission still offers "Respond to request". Accept
     the request and submit a review.
   - **"Revert Decision" on "Complete"**: Editor: press that row's "Read
     Review" (its status is not checked here, because the Editor opened its
     window before the review came
     ⚠ [→ Submissions dashboard A29](U23-submissions-dashboard.md#a29)), then
     "Confirm": the row reads "Complete". Press "Revert Decision" and confirm
     "Unconsider this Review": the row reads "Review Submitted" with no
     notice. "Read Review" shows the comments unchanged. Press "Cancel": the
     row still reads "Review Submitted".
   - **"Close" in "Thank Reviewer"**: press that row's "Read Review", then
     "Confirm": the row reads "Complete" and offers "Thank Reviewer". Press
     "Thank Reviewer", type "Many thanks." at the end of the message, tick
     "Do not send email to Reviewer." and press "Close", the arrow at the
     window's top left: it asks "The data on this form has changed. Do you
     wish to continue without saving?". Press "Cancel": the window stays open
     with the changed message.
   - **Thank without email**: with "Do not send email to Reviewer." ticked,
     press "Thank Reviewer" in the window: the notice reads "Review marked
     as acknowledged. Email not sent." and the row reads "Reviewer
     Thanked".
   - **Control**: the second reviewer's mailbox holds no thank-you, while
     the first reviewer's holds one. <sup>s</sup>

10. **Download the review**

    Given: Editor, on a round of three Reviewers: one submitted a review
    without a review form, with both comment blocks and the file
    "reviewer-report.pdf"; a second submitted a review on a form of three
    questions, "Strengths", required, with the description "What does the
    work do well?", answered "A clear argument.", "Concerns", not ticked
    "Included in message to author" and answered "Check the sample size.",
    and "Overall quality", with the options "Good", "Fair" and "Poor", "Fair"
    picked; the third's request on the same form is unanswered.

    - **"Download Review Form"**: press the first Reviewer's "Read Review",
      open the menu and fetch "Author-Only Sections Displayed (PDF)" and
      "Editor Form Shows All Review Sections (PDF)": both download.
    - **The author-only file**: omits the editor-only remarks and calls the
      reviewer "Reviewer: {letter}" in place of their name.
    - **"Reviewer Files"**: the group lists "reviewer-report.pdf". Press
      its name: the file downloads. Open its row's arrow: it offers "More
      Information", "Edit" and "Delete".
    - **The letter**: press "Cancel", reload the page and find the first
      Reviewer's row in the "Reviewers" panel: the file's letter is "A" if it
      is the first row, "B" if the second, "C" if the third. Read the row's
      place now, not before the download ⚠ [A84](#a84).
    - **The form review**: press the second Reviewer's "Read Review": the
      window shows "Strengths" with its description, "*" as its
      required mark and "A clear argument.", "Concerns" with "Check the
      sample size.", and "Overall quality" with "Good", "Fair" and "Poor",
      "Fair" picked. The form's title is not shown, and there is no "Reviewer
      Comments" heading.
    - **The form review's files**: in the same window open "Download Review
      Form" and fetch all four entries, "Author-Only Sections Displayed" and
      "Editor Form Shows All Review Sections", each as PDF and as XML: all
      four download. The author-only files list "Strengths" with "A clear
      argument." and leave out "Concerns"; the full ones list both questions
      with their answers. The XML files are fetched after a review's PDFs,
      because on a fresh install both XML entries fail until a review PDF is
      downloaded ⚠ [A49](#a49).
    - **The form request not yet answered**: press "Cancel", then open the
      third Reviewer's "More Actions" › "Review Details": the dated line
      reads "Notified: {date and time}", with neither "Strengths" nor
      "Concerns" and no "Reviewer Comments" heading.
    - **Control**: the first review's full PDF file carries both comment
      blocks and the reviewer's name. <sup>s</sup>

11. **Unassign before, cancel after**

    Given: Editor, on a round with two reviewers: one invited and
    unanswered, and one who accepted; the unanswered Reviewer is ready to
    sign in.

    - **"Unassign Reviewer"**: on the unanswered row the menu entry reads
      "Unassign Reviewer". Open it: the window shows the notice under "Email
      to be sent to reviewer", with no choice of template, and the "Do not
      send email to Reviewer." box. Press "Unassign Reviewer": the notice
      reads "Reviewer removed." and the row is gone.
    - **The unassigned reviewer's side**: their mailbox holds the email
      "Request for Review Cancelled". Reviewer: sign in: the Tasks panel holds
      no "Review pending." for the submission.
    - **"Cancel Reviewer"**: Editor: on the accepted row the same menu entry
      reads "Cancel Reviewer". Open it and press "Cancel Reviewer": the
      notice reads "Reviewer cancelled.", the row stays as "Request
      Cancelled" (hover: "The editor cancelled this review request."), its
      menu offers "Reinstate Reviewer" and none of "Review Details", "Edit"
      and "Cancel Reviewer", and the reviewer's mailbox holds the same email,
      "Request for Review Cancelled".
    - **The activity log**: lists "The round 1 review by {reviewer} for
      submission {number} has been cleared." twice, once with each Reviewer's
      name.
    - **The cancelled reviewer in the search**: press "Add Reviewer" and
      search the cancelled Reviewer by name: the entry shows "This reviewer
      has already been assigned to this review round." and no "Select
      Reviewer" button. Press "Close", the arrow at the window's top left.
    - **"Reinstate Reviewer"**: press it in the cancelled row's menu, then
      "Reinstate Reviewer" in the window: the notice reads "Reviewer
      reinstated.", the row returns to its dated state ("Request Accepted" or
      "Overdue"), the reviewer's mailbox holds the reinstate notice ("Can you
      still review something for {journal}?"), and the activity log lists
      "The round 1 review by {reviewer} for submission {number} has been
      reinitiated.".
    - **Control**: the reinstated row's menu again offers "Review Details",
      "Edit" and "Cancel Reviewer", with no "Reinstate Reviewer" entry.
      <sup>s</sup>

12. **Decline, then ask again**

    Given: Editor, on a round of a journal with one-click reviewer access
    switched on, whose Reviewer declined the request.

    - **The declined row**: reads "Request Declined" (hover: "The reviewer
      declined this review request."), and its menu offers "Resend Review
      Request" and no "Log Response".
    - **"Review Details" and "History" on the declined request**: open "Review
      Details" from the menu: the dated line reads "Confirmed: {date and
      time}". Press "Cancel": the row still reads "Request Declined". Its
      "History" lists "Declined".
    - **"Resend Review Request"**: open it: the message, the "Do not send
      email to Reviewer." box and fresh "Response Due Date" and "Review Due
      Date" pickers, each preset from its own configured interval as at add
      time. Note the preset "Review Due Date".
    - **Inverted dates**: set "Review Due Date" before "Response Due Date"
      and press "Resend Review Request": the notice "There was an error
      adding the reviewer as review due date must be equal or greater than
      responde due date." shows at the top right [A45](#a45), a browser
      alert as well ⚠ [A46](#a46), and the window stays open.
    - **The resend**: set "Review Due Date" back to its preset date and
      press "Resend Review Request": the notice reads "Request to reconsider
      the review assignment was sent.", the row reads "Request Resent" (its
      "Response due:" line prints the review deadline ⚠ [A2](#a2)), and the
      reviewer's mailbox holds the reconsider request.
    - **"History" after the resend**: lists "Notified" and no "Declined".
    - **The email's review link**: Reviewer, signed out: open it: the site
      asks them to log in.
    - **The activity log**: Editor: the submission's activity log lists
      "Resent the request to review in round {n} to {reviewer} for submission
      {number}.", with the round's number, the Reviewer's name and the
      submission's own number in those places.
    - **Control**: the resent row's menu again offers "Unassign Reviewer"
      and "Log Response". <sup>s</sup>

App-specific:

13. **Two review stages, two reviewer pools** {OMP}

    Given: Press Editor, on a monograph in Internal Review, with an Internal
    Reviewer, an External Reviewer and an Author of the press.

    - **Internal Review's "Add Reviewer"**: search the Internal Reviewer by
      name: found. Search the External Reviewer by name: "No items found.".
      Assert through the search, because the window's opening, unsearched
      list does not apply the split ⚠ [OMP2](#omp2).
    - **Internal Review's "Enroll Existing User"**: type the External
      Reviewer's name into "Search By Name": no one is found, the list
      offers only "No Matches". Type the Author's name instead: found.
    - **External Review's "Add Reviewer"**: record "Send to External
      Review", press "Add Reviewer" there and repeat: now the External
      Reviewer is found and the Internal one is not [OMP1](#omp1).
    - **External Review's "Enroll Existing User"**: type the Internal
      Reviewer's name: only "No Matches" is offered.
    - **Control**: in the same form, the Author's name is still found.
      <sup>o</sup> <sup>s</sup>

14. **The recommendation runs through the table** {OJS}

    Given: Editor, on a round where one Reviewer's review was confirmed, its
    row "Complete" (the first "Confirm" of scenario 9), with a second
    Reviewer's submitted review unread.

    - **The status cell**: shows "Recommendation: {label}", the reviewer's
      recommendation, under "Complete".
    - **"Review Details"**: the window shows it on its "Recommendation:" line,
      and the "Recommendation" select under "Set or adjust the reviewer
      recommendation." is preset to it.
    - **The dashboard's "View unread recommendation"**: on the submissions
      dashboard list, click the second Reviewer's indicator in the
      submission's entry
      ([→ review activity indicators](U23-submissions-dashboard.md#review-indicators))
      and press "View unread recommendation" in its popover: the "Review
      Details: {submission title}" window opens, the same window the
      Reviewers panel opens, with the second Reviewer's recommendation on
      its "Recommendation:" line.
    - **The dashboard's "View recommendation"**: press "Cancel", reload the
      dashboard and click the same indicator: its popover now offers "View
      recommendation", which opens the same window.
    - **Control** {OMP}: a press's submitted review shows no recommendation
      in the Reviewers panel's "Review Details" or, once "Complete", its
      status cell [OMP1](#omp1). <sup>s</sup>

15. **No reviewer surfaces on a preprint server** {OPS}

    Given: Preprint Server Manager, on any preprint's workflow.

    - **The workflow screen**: no "Reviewers" panel exists on any of its
      screens.
    - **Users & Roles**: offers no reviewer group to assign.
    - **Email templates**: the server's email templates (Settings ›
      Workflow › Emails) hold no reviewer-flow template: no review request,
      no reminder, no cancel notice.
    - **Control**: the same workflow screen offers the Production stage's
      own controls, so the screen itself is working. <sup>p</sup>

16. **What the reviewer wrote stays; what an editor adds**

    Given: Editor, on a round with one submitted review, made without a
    review form, with both comment blocks, the "For author and editor" one
    several paragraphs long ({OJS}: and the recommendation "Accept
    Submission"), whose Reviewer is ready to sign in.

    - **The reviewer's comments**: press "Read Review": both comments stand
      as text, with no box to type in and no button that changes them. Under
      the long one press "Read More": the whole comment shows in place.
    - **"Upload File"**: press it above "Reviewer Files", attach
      "editor-notes.pdf" and complete the upload window's three steps, "1.
      Upload File", "2. Review Details" and "3. Confirm": the list shows
      "editor-notes.pdf".
    - **"Close" with only a file added**: press "Close", the arrow at the
      window's top left: the window closes at once, nothing asks. Press the
      row's "Read Review" again: "editor-notes.pdf" is still listed.
    - **The file's "Edit"**: open its row's arrow and press "Edit": the window
      "Edit a file" offers the name alone. Replace it with "Editor scan.pdf"
      and save: the list shows "Editor scan.pdf".
    - **"Cancel" with a rating chosen**: choose two stars under "Reviewer
      rating" ({OJS}: and "Decline Submission" under "Recommendation") and
      press "Cancel": the window closes at once, nothing asks. The submission's
      activity log has a new line for the upload and one for the rename. Press
      "Read Review" again: "No rating" is chosen ({OJS}: and "Accept
      Submission").
    - **"Close", Escape and a click beside the window**: choose two stars and
      press "Close": it asks "The data on this form has changed. Do you wish
      to continue without saving?". Press "Cancel": the window stays open
      with the two stars. Press Escape: it asks the same; press "Cancel".
      Click beside the window: it asks the same. Press "OK": the window
      closes. Press "Read Review" again: "No rating" is chosen.
    - **"Confirm"**: choose four stars ({OJS}: and "Revisions Required" under
      "Recommendation") and press "Confirm": the row reads "Complete" ({OJS}:
      with "Recommendation: Revisions Required", and the activity log lists
      "The recommendation for the round 1 review of submission {number} has
      been set by the editor, {editor}, on behalf of the reviewer,
      {reviewer}.").
    - **The reviewer's own review**: Reviewer: sign in and open step 3 of the
      submitted review: "Reviewer Files" lists "Editor scan.pdf" ({OJS}: and
      the recommendation is "Revisions Required").
    - **The file's "Delete"**: Editor: open the row's "More Actions" ›
      "Review Details", open the arrow beside "Editor scan.pdf" and press
      "Delete": it asks "Are you sure you wish to delete this item? This
      action cannot be undone.". Press "OK": the file is gone from the list.
      Press "Cancel": the activity log has a new line for the deletion.
    - **Control**: "Review Details" opened once more shows the four stars
      ({OJS}: and "Revisions Required") the Editor confirmed, beside the
      reviewer's comments as they were submitted: the window saves what is the
      editor's to add. <sup>s</sup>

17. **The Author sees no Reviewers panel**

    Given: Author, whose submission is in review with a reviewer's request
    underway.

    - **The review stage**: open the submission from My Submissions and
      its review stage: no "Reviewers" panel, no table, no "Add Reviewer"
      and no reviewer identity anywhere on the screen.
    - **Control**: Editor: the same submission's review stage lists the
      reviewer's row in the "Reviewers" panel. <sup>s</sup>

18. **An assistant-level participant's panel**

    Given: Funding Coordinator, assigned to the review stages of two
    submissions: the first's round has one reviewer invited, with a second
    Reviewer of the journal not yet invited to it, and the second's round
    holds one Reviewer's declined request and another Reviewer's cancelled
    assignment; the journal's four reviewers are too few to page the
    opening list (Rule 5).

    - **The panel**: the "Reviewers" panel lists the row with its five
      columns: "Reviewer", "Reviewer status", "Type", "Actions" and "More
      Actions".
    - **"Add Reviewer"**: press it: the window opens on "Locate a
      Reviewer" with no "Create New Reviewer" and no "Enroll Existing
      User" link.
    - **The row menu**: open the row's "More Actions" menu: it holds no
      "Editorial Notes" entry.
    - **The add from the opening list**: press "Add Reviewer" again and,
      without searching, press "Select Reviewer" on the second Reviewer's
      entry in the list as it opens, then press "Add Reviewer": the notice
      reads "{name} was assigned to review this submission and sent an
      email notification.". Reload the page: the second Reviewer's row
      reads "Request Sent", and their mailbox holds the request email
      ("Invitation to review" {OJS} / "Manuscript Review Request" {OMP}).
      The pick is made from the opening list because this role's search,
      filters and further pages are refused ⚠ [A51](#a51).
    - **The second submission's declined and cancelled rows**: open the
      second submission's review stage from the Dashboard: the "Reviewers"
      panel lists the declined Reviewer's row reading "Request Declined"
      (hover: "The reviewer declined this review request.") and the
      cancelled Reviewer's row reading "Request Cancelled" (hover: "The
      editor cancelled this review request."), each with "More Actions".
      Open the declined row's "More Actions" menu: it offers "Resend Review
      Request". Open the cancelled row's: it offers "Reinstate Reviewer" and
      none of "Review Details", "Edit" and "Cancel Reviewer".
    - **Control**: Editor: on the first submission the Add Reviewer window
      offers both links and the row's menu offers "Editorial Notes", and
      the second submission's "Reviewers" panel lists the same "Request
      Declined" and "Request Cancelled" rows. <sup>s</sup>

19. **A later round's request**

    Given: Editor, on Round 2 of a submission whose Round 1 had two
    reviewers, one whose review was confirmed and one whose row still reads
    "Review Submitted", with a third Reviewer of the journal never assigned.

    - **Round 2's panel**: lists no reviewer, while "Review Round 1" still
      lists the two reviewers' rows, "Complete" and "Review Submitted".
    - **"Add Reviewer" on Round 2**: press it: the reviewer whose review was
      confirmed sits at the top of the list, flagged "This reviewer completed
      a review in the last round.", with the button "Reassign".
    - **"Reassign"**: press it and, with the request letter prefilled, press
      "Add Reviewer": the row reads "Request Sent" on Round 2, and the
      reviewer's mailbox holds "Request to review a revised submission".
    - **The review nobody confirmed**: press "Add Reviewer" again and search
      the other Round 1 reviewer by name: their entry carries no flag and its
      button reads "Select Reviewer". Press it, then "Add Reviewer": the row
      reads "Request Sent", and their mailbox holds the first request
      ("Invitation to review" {OJS} / "Manuscript Review Request" {OMP}).
    - **Control**: the third reviewer's entry carries no flag and its
      button reads "Select Reviewer". <sup>s</sup>

20. **The journal's review setup presets the request**

    Given: Editor, on a round of a journal whose review setup allows one
    week to respond and two to complete and defaults the review type to
    "Open", with a Reviewer of the journal not yet invited.

    - **The request form**: press "Add Reviewer", search the reviewer by
      name and press "Select Reviewer": "Response Due Date" is preset to
      the date one week from today and "Review Due Date" to the date two
      weeks from today (each a day later on a site whose time zone is west
      of UTC ⚠ [A62](#a62)), and "Open" is the selected "Review Type".
    - **The add**: press "Add Reviewer": the row reads "Request Sent". Open
      the row's "Edit": the "Edit Review" window shows "Open" selected.
    - **Control**: Editor, on the seeded journal: the Add Reviewer window,
      with a reviewer selected, presets both dates four weeks from today and
      selects "Anonymous Reviewer/Anonymous Author". <sup>s</sup>

21. **A journal that asks about competing interests**

    Given: Journal Manager, on a round of a journal whose "Competing
    Interests" policy is set and which has an active review form of two
    text questions, "Strengths" and "Concerns". The round has six Reviewers.
    The first submitted a review answering "I do not have any competing
    interests". The second's and the third's requests are unanswered. The
    fourth accepted the request answering "I do not have any competing
    interests" on step 1 of their review, then typed "The methods need a
    second look." in "For author and editor" and "Check the second table."
    in "For editor" {OJS} / "For editor only" {OMP} on step 3 ({OJS}: and
    picked "Resubmit for Review" under "Recommendation") and pressed "Save
    for Later". The fifth accepted choosing "I may have competing interests"
    on step 1 with the statement "I advised the author's doctoral thesis.",
    then on step 3 uploaded "first-notes.pdf" and "second-notes.pdf" under
    "Reviewer Files" and deleted "first-notes.pdf", typing nothing and
    pressing no "Save for Later". The sixth, whose request carries the review
    form, accepted answering "I do not have any competing interests", then
    typed "A clear argument." under "Strengths" and "Check the sample size."
    under "Concerns" on step 3 and pressed "Save for Later".

    - **The submitted review**: the first Reviewer's row reads "Review
      Submitted" with no "Competing Interests" badge. Press "Read Review":
      the window shows no "Competing Interests" heading. Press "Cancel".
    - **A reviewer's saved draft**: open the fourth Reviewer's "More
      Actions" › "Review Details": the dated line reads "Confirmed: {date and
      time}", and neither "The methods need a second look." nor "Check the
      second table." shows anywhere in the window. {OJS} The "Recommendation"
      select reads "Resubmit for Review". Press "Cancel": the row still reads
      "Request Accepted".
    - **A reviewer's saved draft on a review form**: open the sixth
      Reviewer's "More Actions" › "Review Details": the dated line reads
      "Confirmed: {date and time}", and neither question nor its answer
      shows. Press "Cancel".
    - **A declared interest and files before the submit**: the fifth
      Reviewer's row reads "Request Accepted" with the "Competing Interests"
      badge. Open its "Review Details": the dated line reads "Confirmed: {date
      and time}", the statement "I advised the author's doctoral thesis." does
      not show, and "Reviewer Files" lists "second-notes.pdf" alone, with no
      "first-notes.pdf".
    - **An upload beside the reviewer's files**: in the same window press
      "Upload File", attach "editor-notes.pdf" and complete the upload
      window's three steps, "1. Upload File", "2. Review Details" and "3.
      Confirm": "editor-notes.pdf" is listed too. Press "Cancel" and open
      "Review Details" again: "editor-notes.pdf" is still listed. Press
      "Cancel".
    - **The reviewer's submit**: fifth Reviewer: sign in, open the request
      with "Finish review" and go to step 3: "Reviewer Files" lists
      "editor-notes.pdf" and "second-notes.pdf". The controls on the row of
      "editor-notes.pdf" are not checked: the "Edit" and "Delete" it offers
      the reviewer refuse them
      ⚠ [→ Reviewer's review A24](U28-reviewers-review.md#a24). Type "The
      argument holds." in "For author and editor" ({OJS}: and pick "Accept
      Submission" under "Recommendation") and submit the review.
    - **The declared interest in the submitted review**: Journal Manager:
      press the fifth Reviewer's "Read Review": the window shows "Competing
      Interests" with "I advised the author's doctoral thesis.". Press
      "Cancel".
    - **The unanswered request**: open the second Reviewer's "More Actions" ›
      "Review Details": the dated line reads "Notified: {date and time}"
      ({OJS}: and "Recommendation" reads "Choose One"). {OMP} Press "Cancel":
      the row still reads "Request Sent". {OJS} Press "Confirm" with nothing
      added: the window closes with no question and no notice, and the row,
      "Request Sent" before, reads "Complete".
    - **A review that came by email**: open the third Reviewer's "More
      Actions" › "Review Details". {OMP} Press "Confirm": the window stays
      open and warns "No Files Uploaded" / "You have not uploaded any review
      files.". Press "Upload File", attach "emailed-review.pdf" and complete
      the three steps: the file is listed ({OMP}: and the warning still
      shows). {OJS} Pick "Revisions Required" under "Recommendation". Press
      "Confirm": the row, "Request Sent" before, reads "Complete" ({OJS}: with
      "Recommendation: Revisions Required") and offers "Thank Reviewer" and
      "Revert Decision". Its "More Actions" menu offers "Cancel Reviewer" and
      no "Log Response", and its "History" lists "Confirm" and "Completed"
      with the same date and time. {OJS} The activity log lists "The
      recommendation for the round 1 review of submission {number} has been
      set by the editor, {editor}, on behalf of the reviewer, {reviewer}.".
    - **The third Reviewer's side**: Journal Manager: press the third
      Reviewer's "Thank Reviewer", then "Thank Reviewer" in the window. Third
      Reviewer: the mailbox has gained one email since the request, "Thank you
      for your review": "Confirm" sent nothing. Sign in: the Tasks panel holds
      no "Review pending." for the submission.
    - **The policy emptied**: Journal Manager: on Settings › Workflow ›
      Review, "Reviewer Guidance", empty "Competing Interests" and save it.
      Back on the submission's review stage, the fifth Reviewer's row still
      carries the "Competing Interests" badge, and its "Review Details" still
      shows "Competing Interests" with the statement.
    - **Control**: the first Reviewer's row carries no "Competing Interests"
      badge and their "Review Details" shows no "Competing Interests" heading.
      <sup>s</sup>

22. **A Section Editor who also reviews the submission**

    Given: Section Editor, holding a Reviewer role as well and assigned to a
    submission whose round has two reviewers under "Anonymous
    Reviewer/Anonymous Author": the Section Editor themself, who accepted, and
    a second Reviewer, whose request is unanswered.

    - **The panel**: the "Reviewers" panel lists two rows. The Section
      Editor's own row shows their name; the "Reviewer" cell of the other row
      is empty.
    - **Their own row's menu**: open its "More Actions": it offers "Review
      Details", "Email Reviewer", "Edit", "Cancel Reviewer" and "History", with
      no "Login As" and no "Editorial Notes".
    - **Control**: Journal Manager: the same panel shows both reviewers'
      names, and the menu of the Section Editor's row offers "Editorial
      Notes". <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "Confirm" on a "Request Resent" row with no review, and the reviewer's side of it (Rule 14d): an editor records a review on a reviewer's behalf in a rare week
  - an email template the journal added to "Review Request" or "Review Request Subsequent": listed in the chooser of "Add Reviewer", "Create New Reviewer" and "Enroll Existing User", filling the letter and sent under its own subject (Fields): few journals add a second request letter
  - the reviewer role select of "Create New Reviewer" when more than one reviewer group serves the stage (Fields): a journal seldom makes a second reviewer role
  - "Send Review To ORCID" with "Send this review to the reviewer's ORCID?" for a reviewer with an authenticated iD (Rules 3, 23): met only on a journal with ORCID enabled and a reviewer who linked an iD
  - the review link as a placeholder in the letter of "Add Reviewer" and "Send Reminder", and a one-click link running out after the review weeks plus four (Settings): one-click access is off by default, and an editor with it on reads past the placeholder
  - "Editorial Notes" read-only in the reviewer search (Rules 5, 22): read there only after someone saved a note on that reviewer, a rare week
  - the reviewer search entry expanded to its full statistics (Rule 5): opened only when an editor weighs candidates, not on every add
  - the ORCID iD link styles in the reviewer search (Rule 5): shown only for a reviewer who linked an iD
  - narrowing the reviewer search with a "Filters" slider, each filter from its own first value (Rule 6): a pool of a page or two is read whole, never narrowed
  - the "{N} active" badge on a reviewer with a review underway (Rule 5): read only when an editor weighs a busy reviewer against a free one, not on every add
  - an author-only file of a form review none of whose questions is marked "Included in message to author" (Rule 15): a form is seldom made with every question kept from the author
  - the family name refused in a language that has no given name (Fields, "Create New Reviewer"): met only on a journal with several form languages, by an editor who fills one name alone
- **Nothing new to test**:
  - the blank list sections omitted (Rule 5): seen only in an expanded entry
  - "Cancel" in the Add Reviewer window with a reviewer chosen and its "Review Due Date" changed, in the "Edit Review" window with a due date changed, and in the enroll form, closing without a question (Fields): a close control
  - "Close" in the other windows with a message box, with "Do not send email to Reviewer." ticked or the Subject of "Email Reviewer" changed (Fields): the question scenario 9 reads in "Thank Reviewer"
  - Escape in "Edit Review" (Fields): asks as "Close" does in scenario 6
  - the second ends of covered controls: an edit changing only the review type (Rule 12), the XML exports of a review made without a review form (Rule 15), a logged decline (Rule 20)
  - "Resend Review Request" accepting a review due date equal to the response due date (Rule 9): the same date rule scenario 5 presses in "Add Reviewer"
  - a reviewer whose previous-round row reads "Reviewer Thanked", at the top of the "Add Reviewer" list with "Reassign" (Rule 8): the same entry scenario 19 reads for a "Complete" one
  - an emptied due date refused in "Add Reviewer" and "Resend Review Request" (Fields): the "This field is required." other boxes answer with
  - a site time zone east of UTC (Settings, Rule 9): the proposed due dates are today plus the weeks set, as at UTC, where scenario 20 runs
  - the press's Internal Review stage running scenarios 1–12 as External Review does (Purpose; scenario 13 covers what differs)
- **Register carries it**:
  - A1 (the ORCID entry offered in every state; Rule 23)
  - A2 (a "Request Resent" row's "Response due:" line showing the review deadline; Rule 2)
  - A4 (one shared note per reviewer, rewritten from any submission, the last of two open windows winning; Rule 22)
  - A7 (a "Request Sent" row without its "Response due:" line; Rule 2)
  - A12 (the change notice's unsubscribe page omitting the type; Side effects)
  - A13 (Email Reviewer sending with an empty body; Fields)
  - A15 (the reviewer's response erasing the "Reminder" milestone; Rules 13, 21)
  - A16 (a typed date in another format, or one that does not exist, looking accepted while another date is saved; Fields)
  - A17 (past dates accepted without a warning; Fields, Rule 9)
  - A18 (an emptied request letter: the reviewer added, the email blank and the window hanging; Fields)
  - A19 (the template chooser with one option on every add; Fields)
  - A28 (a never-assigned reviewer gone from the list and the search while any filter is enabled; Rule 6)
  - A36 (a reviewer assigned today reading "Yesterday" in the reviewer search; Rule 5)
  - A42 (a re-sent request's window naming the first request's date; Rule 14c)
  - A43 (a change to the message or note alone dropped by "Close" unasked in every window that has one; Fields)
  - A44 (the resend email naming the request's old response date; Side effects)
  - A45 (the inverted-date notice speaking of "adding the reviewer" in the "Edit" and "Resend Review Request" windows, and misspelling "response"; Fields)
  - A46 (the "Resend Review Request" refusal adding a browser alert, with no guidance sentence in its window; Fields)
  - A47 (a re-sent request past its response date never reading "Overdue", with no "Send Reminder"; Rule 2)
  - A49 (both XML exports leading to an error page and no file until Rule 15's first download or upload; Rule 15)
  - A50 (the "No Matches" suggestion picked in "Enroll Existing User" and "Add Reviewer" failing on the server, the window hanging on a spinner; Fields)
  - A51 (an assistant-level participant's search, filters and further pages refused in the Add Reviewer window; Actors row 3)
  - A54 (the due-date calendar hidden from screen readers from the second date window opened on one page; Fields)
  - A56 (a review on a form with no answer saved exporting its PDFs as a free-form review's; Rule 15)
  - A57 (a drop-down question left blank reading as its first option; Rule 14a)
  - A58 (both XML entries failing with an "Error" window on a form with a choice question saved without options; Rule 15)
  - A60 ({OJS} a recommendation the journal does not have, sent by hand with "Confirm", failing on the server or erasing the reviewer's; Rule 14b)
  - A61 (a file whose upload is closed at step 1 or 2 left out of the Read Review window until it is opened again; Rule 14b)
  - A62 (both proposed due dates a day late on a site whose time zone is west of UTC; Rules 9, 19, Settings)
  - A64 (an emptied message sent as a blank email by six of the row's windows, which then hang; Fields)
  - A65 ("Log Response" opening with the answer chosen for the last reviewer; Fields)
  - A66 ("Cancel Reviewer" on a declined request changing nothing on the row, and the re-sent request that cannot be answered; Rule 17)
  - A67 (what a reviewer with the request open presses after an editor's "Confirm" doing nothing; Rule 14d)
  - A68 (the panel shown to an Author who also edits the submission, its every control refused; Actors row 10)
  - A69 (an emptied date in "Edit" answered with a notice that names no date; Fields)
  - A70 (a reinstated reviewer without the "Review pending." task; Rule 18, Side effects)
  - A71 ("Show All {N} Authors" out of the keyboard's reach; Rule 6)
  - A72 ("Recommendation: Choose One" in the downloads; Rule 15)
  - A73 (the XML dating an unfinished review's completion to the day of the download; Rule 15)
  - A74 ("&" printed as `&amp;` in the downloads; Rule 15)
  - A75 (the PDF's "Review Files" naming the author's files; Rule 15)
  - A76 (the slip in the reinstate email's text; Side effects)
  - A77 (the downloads giving out a draft the reviewer has not submitted; Rule 15)
  - A78 (reminders speaking of a date still ahead as passed; Side effects)
  - A79 (a changed date in "Edit" writing to a reviewer who declined or already submitted; Rule 12)
  - A80 (a removed reviewer's entries that lead to a refusal; Rule 17, Side effects)
  - A81 (the author-only and the full file downloading under one name; Rule 15)
  - A82 (a logged answer dropped without a word when the reviewer answered first; Rule 20)
  - A83 (the rows of the table in no fixed order; Rule 1)
  - A84 (the author-only file's letter counting every round's requests, and differing from the row's place; Rule 15)
  - OMP2 (the press's opening list mixing both stages' reviewers on its first page, and past 30 leaving some of the stage's own on no page; Rule 5)
  - *Reviewer's review* A9 (the one-click link of an earlier email ended once the editor opens "Send Reminder"; Rule 13)
  - *Submissions dashboard* A29 (a later submit reading "Review Viewed" at once when the editor had opened the window before; Rule 14c)
  - Rules 15 and 20 with Actors rows 6 and 7, which record their fault themselves, with no entry here ("Log Response" and "Download Review Form" offered to a Section Editor, a Guest Editor and an assistant-level participant, and refused)
  - Rule 14d, which records its two faults itself, with no entry here ("Confirm" turning a draft kept with "Save for Later" into the review, and "Confirm" on a "Request Declined" row)
  - Side effects "Confirming a review" and "Confirming a request with no review", which record their fault themselves, with no entry here (the "Confirm" that completes a review missing from the activity log)
  - Side effects "Automatic reminders" and "Unassigning/cancelling", which record their slips themselves, with no entry here ("to" twice in the log line; {OJS} "reivew" and "We apologize any inconvenience" in the notice)
- **No seed**:
  - the automatic reminder emails from the principal contact at the configured day-offsets, with their "Reminder" and log stamps (Rule 13, Side effects, Settings)
  - {OJS} a section's default "Review Form" preselected in the Add Reviewer window (Rule 10, Settings): the seed sets no default review form on a section
  - "Show All {N} Authors" over the reviewer search (Rule 6): the seed builds no submission with more than four contributors
- **Owned by another feature**:
  - a review manager who also reviews the submission without being assigned to it, kept off its stages (Actors preamble; *Workflow screen & stage access*, its finding A4)
  - a participant whose role does not cover the review stage, such as a Copyeditor, meeting "You don't currently have access to that stage of the workflow." (Actors row 2; *Workflow screen & stage access*, scenario 3)
  - a row already reading "Overdue" with "Send Reminder" on its review due date, accepted or, with both dates today, unanswered (Rules 2, 3; *Reviewer's review*, its finding A18)
  - "Login As" on a reviewer row (Actors row 9; *Sign-in & sessions*)
  - the ORCID deposit itself, from the menu entry and on completion (Rule 23, Side effects; *ORCID integration*)
  - the round status box, adds on a past round and the review type gating the author's access (Rules 4, 10, Actors row 3; *Review stage & rounds*)
  - the 3- and 4-week fallback when the review setup is unset (Rule 9; *Review setup & review forms*)
  - a logged response's emails and bookkeeping (Rule 20, Side effects; *Reviewer's review*)
  - the invitation record behind the request (Side effects; *User invitations*)
  - adding a suggested reviewer, and the window opened from a suggestion (Side effects, Settings; *Reviewer suggestions*)
  - the one-click keyed link in request and reminder emails (Settings; *Reviewer's review*)
  - an unassigned or cancelled reviewer staying in the submission's discussions (Side effects; *Tasks & discussions*)
  - a cancelled reviewer who also holds another role on the submission, and their place under "Participants" (Rule 17; *Stage participants*)
  - "View details" in the popover of a dashboard indicator, opening the window of a request with no review (Rule 14a; *Submissions dashboard*, scenario 9)
  - a created reviewer absent from the public "Editorial Masthead" until they have completed a review (Side effects; *Journal identity & about pages*, scenario 9)
  - the "Information Center" window a "Reviewer Files" row's "More Information" opens, and the two alerts and the "Loading" an assistant-level participant meets there (Rule 14b; *Submission files*, its findings A3 and A27)
  - new reviewers no longer asked about competing interests once the "Competing Interests" policy is emptied (Settings; *Reviewer's review*, scenario 13)
  - what the reviewer's own pages show and refuse once an editor has confirmed, cancelled or re-sent their request (Rules 14d, 17; *Reviewer's review*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-29), unreviewed unless an
entry notes otherwise; the team settles them on spec review. The summary is
sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A reviewer's row offers "Send Review To ORCID" before the review is submitted, and pressing it does nothing | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A2](#a2) | A reviewer's "Request Resent" row reads "Response due:" with the review deadline, not the response deadline | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A7](#a7) | Editors see no "Response due" date on a reviewer's "Request Sent" row in the Reviewers table | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A12](#a12) | A reviewer who unsubscribes through the "Your review assignment has been changed" email keeps getting it | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A13](#a13) | Email Reviewer with an empty Body sends the reviewer a blank email and leaves the window stuck | 🐞 | medium · crash: server | issues (claude), 2026-10-03 — re-verified |
| [A15](#a15) | A reviewer's response erases "Reminder" from the assignment's History and the Review Report | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A16](#a16) | A due date typed in another format, or one that does not exist, looks accepted on screen, but another date is saved | 🐞 | medium | issues (claude), 2026-12-07 — re-verified |
| [A18](#a18) | An editor who empties the review request letter gets no answer, while a blank invitation goes to the reviewer | 🐞 | medium · crash: server | issues (claude), 2026-10-03 — re-verified |
| [A19](#a19) | "Add Reviewer" shows a message chooser with one option, "Review Request", on every add | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OMP2](#omp2) | {OMP} A press's "Add Reviewer" list opens with both review stages' reviewers, offers the other stage's, and past 30 can skip the stage's own | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A36](#a36) | "Add Reviewer" list says "Yesterday" for a reviewer who was sent a request today | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A43](#a43) | A changed message or note is dropped by "Close" without asking in every reviewer window | 🐞 | medium | — |
| [A44](#a44) | The "Resend Review Request" email gives the reviewer the old response date, not the one the editor just picked | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A45](#a45) | Inverted review due dates: the refusal says "adding the reviewer" in Edit and Resend, and misspells "response" everywhere | 🐞 | low | issues (claude), 2026-10-13 — re-verified |
| [A46](#a46) | "Resend Review Request" with the review due date before the response date shows a "Please try again" alert, and the window never states the date rule | 🐞 | low | issues (claude), 2026-10-13 — re-verified |
| [A47](#a47) | A late, unanswered re-sent review request is not marked "Overdue" and offers no "Send Reminder" | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A49](#a49) | Both XML entries of "Download Review Form" open a "not authorized" page until a review PDF is downloaded | 🐞 | medium | issues (claude), 2026-10-15 — re-verified |
| [A50](#a50) | An editor who picks "No Matches" in "Enroll Existing User" gets a server error and a window stuck on a spinner | 🐞 | medium · crash: server | issues (claude), 2026-10-23 — re-verified |
| [A51](#a51) | A Funding coordinator's search, filters and "Next" in the Add Reviewer window are refused | 🐞 | medium | issues (claude), 2026-11-16 — re-verified |
| [A54](#a54) | From the second date window opened on a page, screen readers cannot reach the date calendar | 🐞 | medium | issues (claude), 2026-11-19 — re-verified |
| [A57](#a57) | A drop-down question the reviewer left blank reads as its first option in the Read Review window and the exports | 🐞 | medium | issues (claude), 2026-11-27 — re-verified |
| [A58](#a58) | On a review form with a drop-down or radio question saved without options, both XML entries of "Download Review Form" open an "Error" window and no file | 🐞 | medium · crash: server | issues (claude), 2026-11-30 — re-verified |
| [A60](#a60) | {OJS} Editor's unknown reviewer recommendation is logged as set, then fails on the server, or wipes the reviewer's | 🐞 | low · crash: server | issues (claude), 2026-11-30 — re-verified |
| [A62](#a62) | On a site west of UTC, "Add Reviewer" and "Resend Review Request" propose both due dates one day late | 🐞 | user-visible | — |
| [A64](#a64) | A message emptied in "Send Reminder", "Resend Review Request", "Thank Reviewer", "Unassign Reviewer", "Cancel Reviewer" or "Reinstate Reviewer" goes to the reviewer as a blank email, and the window hangs | 🐞 | user-visible · crash: server | — |
| [A65](#a65) | "Log Response" opens for the next reviewer with the answer chosen for the last one, and pressed at once records it | 🐞 | user-visible | — |
| [A66](#a66) | "Cancel Reviewer" on a declined request changes nothing on the row, and a request re-sent from it cannot be answered | 🐞 | user-visible | — |
| [A67](#a67) | A reviewer whose page is open when an editor confirms the request loses the review they are writing, with no message | 🐞 | user-visible · crash: server | — |
| [A28](#a28) | Any filter in "Add Reviewer", even at its widest setting, hides every reviewer never assigned | 🐞 | minor | — |
| [A61](#a61) | A reviewer file whose upload is closed before its last step is kept, but the Read Review window does not list it until it is opened again | 🐞 | minor | — |
| [A68](#a68) | An Author who also edits the submission is shown the "Reviewers" panel, and every control in it opens a window that only refuses | 🐞 | minor | — |
| [A69](#a69) | "Edit" with a due date emptied answers "There was an error adding the reviewer. Please try again." | 🐞 | minor | — |
| [A70](#a70) | A reinstated reviewer does not get the "Review pending." task back | 🐞 | minor | — |
| [A71](#a71) | "Show All {N} Authors" in "Add Reviewer" cannot be reached with the keyboard | 🐞 | minor | — |
| [A72](#a72) | A downloaded review with no recommendation reads "Recommendation: Choose One", on a press too | 🐞 | minor | — |
| [A73](#a73) | The XML of a review not yet submitted gives the day of the download as the day the review was completed | 🐞 | minor | — |
| [A74](#a74) | A downloaded review prints "&" in a comment as `&amp;` | 🐞 | minor | — |
| [A75](#a75) | The PDF's "Review Files" names the files the author submitted, not the review's | 🐞 | minor | — |
| [A76](#a76) | The reinstate email asks the reviewer to submit their "review request" | 🐞 | minor | — |
| [A84](#a84) | The letter that names a reviewer in the author-only file counts every round's requests, and can differ from the row's place in the "Reviewers" panel | 🐞 | minor | — |
| [A4](#a4) | Editorial Notes are one shared note per reviewer; saving it from one submission silently rewrites it everywhere, a colleague's text included | ❓ | user-visible | — |
| [A17](#a17) | The due-date pickers accept dates already past without any warning | ❓ | minor | — |
| [A42](#a42) | On a "Request Resent" row, the Review Details window reads "Notified:" with the first request's date, not the resend's | ❓ | minor | — |
| [A56](#a56) | A review on a form with no answer saved exports its PDFs as a free-form review's, reading "None" for both comment blocks | ❓ | minor | — |
| [A77](#a77) | "Download Review Form" hands an editor the draft of a review the reviewer has not submitted | ❓ | user-visible | — |
| [A78](#a78) | Reminders tell the reviewer the review "was expected" by a date still ahead | ❓ | minor | — |
| [A79](#a79) | Changing a date in "Edit" writes to a reviewer who has declined or already submitted | ❓ | minor | — |
| [A80](#a80) | A removed reviewer keeps entries that lead to a refusal | ❓ | minor | — |
| [A81](#a81) | A review's author-only file and its full one download under the same name | ❓ | minor | — |
| [A82](#a82) | An answer logged after the reviewer has answered themself is dropped without a word | ❓ | minor | — |
| [A83](#a83) | The rows of the "Reviewers" table stand in no fixed order | ❓ | minor | — |
| [OMP1](#omp1) | A press's review runs without reviewer recommendations, and with a per-stage reviewer pool (Internal vs External Reviewers) | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — A reviewer's row offers "Send Review To ORCID" before the review is submitted, and pressing it does nothing** · 🐞 · low.
A reviewer row whose reviewer has an authenticated ORCID iD shows "Send
Review To ORCID" in its menu in every state, including before the reviewer
has even responded. The action only makes sense for a completed review. The
entry shows on declined and cancelled requests too, which will never have a
review. Pressed early, it asks "Send this review to the reviewer's ORCID?",
and "OK" closes the question with no message; nothing is sent, and nothing
says so. Once the review is submitted, the entry starts the deposit on a
journal that uses ORCID's member API, which also sends a review on its own
once an editor confirms it. A press never sends reviews to ORCID, so there
the entry does nothing in any state. The fix is one condition on the menu
entry. Basis: probe, 2026-12-29. <sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — A reviewer's "Request Resent" row reads "Response due:" with the review deadline, not the response deadline** · 🐞 · low.
After an editor resends a review request to a reviewer who declined, the
reviewer's row in the Reviewers table reads "Request Resent" and
"Response due: {date}", but the date is the review deadline set in the
same window, not the response deadline. With a response due in two weeks
and a review in six, the row gives the six-week date as the day the
reviewer must answer by, until the reviewer answers. Only this row is
wrong: the reviewer's own list counts from the response deadline, and so,
as read from the code, does the automatic response reminder. The real date
is in the row's "Edit" window.
Basis: probe, 2026-12-29. <sup>[f-a2](#fn-a2)</sup>

<a id="a4"></a>
**A4 — Editorial Notes are one note per reviewer, everywhere** · ❓ ·
user-visible.
The "Editorial Notes" window is opened from one submission's reviewer row,
but the note it edits belongs to the reviewer as a person. The same text
shows for that reviewer on every other submission, and saving here
overwrites what a colleague wrote there. Two editors who have it open at
once overwrite each other: the last to save wins, and neither is told. The
window does name its audience
and future use: "Record notes about this reviewer that you would like to
make visible to other administrators, managers and all editors. Notes will
be visible for future review assignments.". It never says the note is one
shared text across submissions.
Question: is a single cross-submission note the intended design? Lean: the
storage is clearly deliberate (the search list shows the same note, and the
guidance promises future visibility), but the silent overwrite deserves a
word in the window.
Basis: probe, 2026-12-29. <sup>[f-a4](#fn-a4)</sup>

<a id="a7"></a>
**A7 — Editors see no "Response due" date on a reviewer's "Request Sent" row in the Reviewers table** · 🐞 · low.
When an editor has invited a reviewer who has not answered yet, the
reviewer's row in the submission's Reviewers table reads "Request Sent"
and nothing else. The "Response due: {date}" line under it is missing,
though the date is set and the row's "Edit" window shows it. An accepted
row prints "Review due: {date}" there, and a request past its response
date "Response due: {date}". The editor has to open "Edit" on each row
to see by when a reviewer should answer. Basis: probe, 2026-12-29.
<sup>[f-a7](#fn-a7)</sup>

<a id="a12"></a>
**A12 — A reviewer who unsubscribes through the "Your review assignment has been changed" email keeps getting it** · 🐞 · medium.
When an editor changes a reviewer's due dates or review type, the
reviewer gets "Your review assignment has been changed", whose footer
says "You can unsubscribe from this email at any time." The link opens
an "Unsubscribe" page that does not list this email. Pressing
"Unsubscribe" there reads "You have been unsubscribed … We'll no longer
send you those emails", and the next change sends the email again. The
profile's "Notifications" tab has no row for it either. The code that
sends the email does skip a reviewer who has opted out of it, but there is
nowhere to record that choice. Basis: probe, 2026-12-29.
<sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — Email Reviewer with an empty Body sends the reviewer a blank email and leaves the window stuck** · 🐞 · medium · crash: server.
The "Email Reviewer" window opens with an empty Body and marks both
Subject and Body as required, but only the Subject is checked. When an
editor writes a Subject and sends, the reviewer receives a blank email,
and the server then fails. The window stays open, says nothing, and its
"Send Email" button stays greyed out. The editor cannot tell that the
email went out, and it is missing from the submission's email log.
Closing the window and sending again sends the reviewer another blank
email. With both fields empty, the only error shown is "This field is
required." under Subject. The Body never shows one. Basis: probe, 2026-12-29.
<sup>[f-a13](#fn-a13)</sup>

<a id="a15"></a>
**A15 — A reviewer's response erases "Reminder" from the assignment's History and the Review Report** · 🐞 · low.
Sending a reminder stamps a dated "Reminder" milestone into the
assignment's History. Once the reviewer responds, the line is gone. When
the reviewer accepts or declines, the app clears the assignment's stored
reminder date. That clearing is what lets the automatic reminder about
the review go out later, but the History reads the same date, so its
line disappears, and the Review Report's "Date Reminded" column goes
empty for that reviewer. It happens to reminders the editor sends and to
automatic ones alike. The assignment keeps one reminder date, the
latest; a reminder about the review sent after the response stamps it
again and shows. The fix keeps the date through the response; dates
already cleared cannot be brought back. Basis: probe, 2026-12-29.
<sup>[f-a15](#fn-a15)</sup>

<a id="a16"></a>
**A16 — A due date typed in another format, or one that does not exist, is silently saved as another date** · 🐞 · medium.
The due-date boxes of "Add Reviewer", "Edit" and "Resend Review Request"
take a date typed as year, month and day, "2026-08-02" or "2030-3-4". A real
date typed in another order only looks accepted: "11/12/2030" shows as
"11122030", the window saves and closes, and the date the box held before is
stored, so the editor's correction does not happen. An impossible date is
stored as its text read one key earlier, whatever the box held: "2030-02-30"
as 2030-02-03, "2027-01-32" as 2027-01-03. It happens in both boxes, and the
reviewer is emailed the stored date: "Submit Review By: 2030-02-03". The
editor expects the window to refuse the date.
Basis: probe, 2026-12-29.
<sup>[f-a16](#fn-a16)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 settles what the report has as "read in the templates, not walked": "Review Due Date" in "Resend Review Request" (`resendRequestReviewerForm.tpl`) and "Response Due Date" in "Add Reviewer" and "Edit" save an impossible date as its text read one key earlier too ("Response Due Date" of the resend not tried with one), through the same `FormHandler` date box; and "2030-3-4", without the zeros, is saved as 2030-03-04, so what is dropped is a date in another order, not every date outside the box's format (2026-12-29)

<a id="a17"></a>
**A17 — Past due dates pass without a warning** · ❓ · minor.
The same pickers accept dates already in the past with no warning or
confirmation. Saved in "Add Reviewer" or "Edit", a past date turns the row
"Overdue" at once; after a resend the row stays "Request Resent"
([A47](#a47)).
Question: should the screen warn? Lean: arguably intentional, since this is
the only screen route to backdating a deadline, but a warning would cost
nothing.
Basis: probe, 2026-12-29. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — An editor who empties the review request letter gets no answer, while a blank invitation goes to the reviewer** · 🐞 · medium · crash: server.
An editor adds a reviewer with the request letter ("Email to be sent to
reviewer") emptied. The server fails: the window stays open, "Add
Reviewer" stays greyed out, and nothing on screen says what happened.
Yet the reviewer is added and sits at "Request Sent", and receives the
review request email ("Invitation to review" in a journal) with a
subject and no text: no link, no due dates, no message. The assignment
shares none of the round's review files with the reviewer, and the email
is missing from the submission's email log.

In "Create New Reviewer" the window hangs the same way. After a reload the
new account and its "Request Sent" row are there; the registration email has
arrived whole and the request email blank. With "Do not send email to
Reviewer." ticked the add goes through. The windows of a reviewer's row are
[A64](#a64).
Basis: probe, 2026-12-29. <sup>[f-a18](#fn-a18)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 widens the reach: "Create New Reviewer" (`ReviewerForm`, `EditorAction::addReviewer()`) hangs the same way with the account made and the request email blank ("Enroll Existing User" not tried); and it settles what the Cause has as "code, not walked": "Send Reminder" (`ReviewReminderForm`), "Thank Reviewer" (`ThankReviewerForm`) and the unassign, cancel, reinstate and resend windows (`PKPReviewerGridHandler::createMail()`) each send a blank email and answer a server error (2026-12-29)

<a id="a19"></a>
**A19 — "Add Reviewer" shows a message chooser with one option, "Review Request", on every add** · 🐞 · low.
When an editor picks a reviewer in the "Add Reviewer" window, the
request form shows "Choose a predefined message to use, or fill out the
form below." over a drop-down with a single option: "Review Request", or
"Review Request Subsequent" for a reviewer whose button reads "Reassign".
The chooser is meant for journals and presses that have written their own
versions of the review request emails (a manager adds them as extra
templates, under Settings › Workflow › Emails). Without such templates,
the default, it should not appear, yet it does on every add. Nothing is
lost: the letter is filled from that one template and sent as usual.
Where templates have been added, the chooser lists those of both emails,
on Round 1 too, and works. The other two ways to add a reviewer, "Create
New Reviewer" and "Enroll Existing User", show no chooser in this case.
Basis: probe, 2026-12-29. <sup>[f-a19](#fn-a19)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 corrects the one option's name, "Review Request Subsequent" for a "Reassign" reviewer on a later round (`handleReviewerAssign_()` in `AdvancedReviewerSearchHandler.js`, which the report has from the code), and the list with templates added: `AdvancedSearchReviewerForm::getEmailTemplates()` offers those of both emails on Round 1 too, where the report names "Review Request" and its added template alone; "Create New Reviewer" and "Enroll Existing User" without a chooser are now walked (2026-12-29)

<a id="a28"></a>
**A28 — Any filter in "Add Reviewer", even at its widest setting, hides every reviewer never assigned** · 🐞 · minor.
In "Locate a Reviewer", an editor presses the enable button beside any of the
five filters. Every reviewer who was never assigned leaves the list, and a
search for one by name answers "No items found.". The widest settings do it
too: "Active reviews currently assigned" at "0-20", "Average days to complete
review" at "75 or less", "Reviews completed" moved down to 0. "Days since last
review assigned" at "0-365" also drops everyone assigned today. Nothing says
that reviewers were left out, so an editor who narrows a long list loses its
newcomers. Clearing the filter brings them back. Expected: a reviewer with no
history stays in the list wherever the range includes 0.
Basis: probe, 2026-12-29. <sup>[f-a28](#fn-a28)</sup>

<a id="a36"></a>
**A36 — "Add Reviewer" list says "Yesterday" for a reviewer who was sent a request today** · 🐞 · low.
In the "Add Reviewer" window's list, each reviewer's entry says how long ago
they were last sent a review request. A reviewer sent one today reads
"Yesterday", and expanded, 0 for "Days since last review assigned". An editor
cannot tell a reviewer invited minutes ago from one invited the day before.
Only today's entries carry a wrong word. The other entries count whole
24-hour periods rather than calendar days, so "Yesterday" covers 24 to 48
hours back and "{N} days ago" can be one day short of the calendar. Nothing
is lost: the editor only judges how recently a reviewer was asked by a wrong
day. Fixing it touches both pkp-lib (a new "Today" label) and ui-library (the
count). Basis: probe, 2026-12-29. <sup>[f-a36](#fn-a36)</sup>

<a id="a42"></a>
**A42 — The Review Details window on a re-sent request names the first request's date** · ❓ · minor.
On a "Request Resent" row, the window's dated line (Rule 14c) reads
"Notified: {the date of the first request}", the same date as before
the decline, although the request went out again with the resend. An editor
checking when the reviewer was last asked reads the old date.
Question: should the dated line name the resend? Lean: yes, "Notified:
{the moment of the resend}", as the request is out again (Rule 19).
Basis: probe, 2026-12-29. <sup>[f-a42](#fn-a42)</sup>

<a id="a43"></a>
**A43 — A changed message or note is dropped by "Close" without asking in every reviewer window** · 🐞 · medium.
An editor adds a line to the message in "Thank Reviewer" and presses "Close".
The window closes at once with no question, and opened again it shows the
prefilled message without the line. "Add Reviewer", "Send Reminder", "Resend
Review Request", "Unassign Reviewer", "Cancel Reviewer", "Reinstate Reviewer",
the Body of "Email Reviewer" and "Editorial Notes" lose a changed text the
same way. In the last five of these and in "Thank Reviewer", Escape pressed
outside the text box does it too. The same windows ask "The data on this form
has changed. Do you wish to continue without saving?" once "Do not send email
to Reviewer." is ticked or the Subject changed, so only the text goes
unprotected. The editor expects the same question before the text is lost. It
is one fault of the shared form code, which never counts text typed into a box
with formatting buttons as a change; the same loss in the static page, custom
block and issue windows, on the Profile page and in a reviewer's own review is
reported with it
([Custom pages & blocks A19](U09-custom-pages-and-blocks.md#a19)).
Basis: probe, 2026-12-29. <sup>[f-a43](#fn-a43)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 adds a window to the report's list, "Add Reviewer", whose rewritten letter goes the same way while a changed date asks, and walks the ones the report has as "checked in the code": "Send Reminder", "Resend Review Request", "Cancel Reviewer", "Reinstate Reviewer", "Email Reviewer" and "Editorial Notes", all closing through `FormHandler`'s `containerCloseHandler()`; in "Email Reviewer" Escape with the cursor still in "Subject" drops a changed subject unasked (2026-12-29)

<a id="a44"></a>
**A44 — The "Resend Review Request" email gives the reviewer the old response date, not the one the editor just picked** · 🐞 · medium.
"Resend Review Request" on a declined reviewer's row offers new
"Response Due Date" and "Review Due Date" fields, preset to today plus
the journal's or press's default response and review times. Its email
asks the reviewer to "accept or decline the request by {date}", but that
date is the response date the request had before the resend, not the one
in the window. With "Response Due Date" set to 2026-10-20, the email
read "by 2026-11-09".

The preset dates are new ones, so even an editor who changes nothing
sends a date the request no longer has. Nobody is warned. The default
email names no review date, so only the response date is wrong.

It happens on every resend of a declined request. When the old response
date has already passed, as for a request declined long ago, the email
asks for an answer by a date already gone.
Basis: probe, 2026-12-29. <sup>[f-a44](#fn-a44)</sup>

<a id="a45"></a>
**A45 — Inverted review due dates: the refusal says "adding the reviewer" in Edit and Resend, and misspells "response" everywhere** · 🐞 · low.
An editor picks a review due date earlier than the response due date,
then presses "Add Reviewer" in the "Add Reviewer" window, "OK" in
"Edit", or "Resend Review Request" in the "Resend Review Request"
window. Each refuses with the same notice: "There was an error adding
the reviewer as review due date must be equal or greater than responde
due date." In "Add Reviewer" the only fault is the typo "responde". In
"Edit" and "Resend Review Request" the reviewer is already on the round
and nothing is being added, so the notice also names the wrong action.
The refusal itself is right.
Basis: probe, 2026-12-29. <sup>[f-a45](#fn-a45)</sup>

<a id="a46"></a>
**A46 — "Resend Review Request" with the review due date before the response date shows a "Please try again" alert, and the window never states the date rule** · 🐞 · low.
In the "Resend Review Request" window, an editor who sets the review due
date before the response due date and presses "Resend Review Request"
gets two messages. A short-lived notice at the top right of the page
refuses the dates. A browser alert also opens: "There was an error
requesting the reviewer to reconsider the review invitation. Please try
again." "Try again" suggests a temporary failure, but the only problem
is the dates. Unlike "Add Reviewer" and "Edit", this window never shows
the guidance "Review due date must be greater or equal to response due
date.", so the editor learns the rule only when the request is refused.
Basis: probe, 2026-12-29. <sup>[f-a46](#fn-a46)</sup>

<a id="a47"></a>
**A47 — A late, unanswered re-sent review request is not marked "Overdue" and offers no "Send Reminder"** · 🐞 · medium.
An editor resends a review request that the reviewer declined, and the
reviewer then lets the new response date pass without answering. The
reviewer's row in "Reviewers" still reads "Request Resent", in plain
text, with no "Send Reminder" on the row or in its "More Actions" menu.
The round's status still reads "Awaiting responses from reviewers." A
request that was never re-sent and is late in the same way reads
"Overdue" in red and offers "Send Reminder".

So the editor is not told that this reviewer is late, and has to write
to them with "Email Reviewer" instead of sending the reminder.

Once the reviewer accepts, the row behaves normally again: a missed
review date shows "Overdue" as for any other request.
Basis: probe, 2026-12-29. <sup>[f-a47](#fn-a47)</sup>

<a id="a49"></a>
**A49 — Both XML entries of "Download Review Form" open a "not authorized" page until a review PDF is downloaded** · 🐞 · medium.
An editor opens a review's "Read Review" window, presses "Download
Review Form" and picks "Editor Form Shows All Review Sections (XML)" or
"Author-Only Sections Displayed (XML)". Instead of a file, the browser
leaves the workflow for a page reading
`{"error":"You are not authorized to access the requested resource."}`,
however often the entry is pressed.

It happens until the install's temporary files folder exists. The first
review PDF downloaded by anyone, on any review, creates it and makes
both XML entries work from then on, but nothing on screen says so.

Uploading a logo, an email attachment or a library file creates the
folder too; submission and review files do not. So a new journal or
press whose only uploads so far are submissions and reviews meets it
at its first XML review download, and so does PKP's default test
dataset as loaded.
Basis: probe, 2026-12-29. <sup>[f-a49](#fn-a49)</sup>

<a id="a50"></a>
**A50 — An editor who picks "No Matches" in "Enroll Existing User" gets a server error and a window stuck on a spinner** · 🐞 · medium · crash: server.
When an editor enrolls "No Matches" as a reviewer, the app fails on the
server. "Enroll Existing User" searches only people in the journal who
are not yet reviewers. A name that finds nobody, a reviewer's name
included, gets a single suggestion, "No Matches", and the editor can
pick it, by a click or by Arrow Down and Enter, like a name. "Add
Reviewer" then fails on the server: the window stays open with a spinner
beside a greyed-out "Add Reviewer", nothing on screen says what
happened, and after a reload the Reviewers panel shows that nobody was
added.
The editor expected either that "No Matches" could not be picked or that
the form would say a user is needed, as it does when the box is empty.
The editor has to leave the window, and a request letter they had already
written is lost with it.
Basis: probe, 2026-12-29. <sup>[f-a50](#fn-a50)</sup>

<a id="a51"></a>
**A51 — A Funding coordinator's search, filters and "Next" in the Add Reviewer window are refused** · 🐞 · medium.
A Funding coordinator assigned to a submission is offered "Add
Reviewer", and a reviewer chosen from the list the window first shows
is added. Every way of changing that list is refused with "Error" /
"The current role does not have access to this operation." / "OK":
typing in "Search", "Clear search phrase", a filter's "Add filter" and
"Clear filter" buttons, and "Next". The refusal comes while they type;
Enter afterwards does nothing. After "OK" the controls no longer
match the list: the box keeps the typed name, the filter button still
shows the filter as applied, and the page bar reads page 2, over the
list the window first showed.
So the coordinator can choose only among the first 30 entries, the
reviewers with the oldest accounts; anyone registered later cannot be
reached on screen.
It happens on every review round, past rounds included, and on a
press's Internal Review. Funding coordinator is the one default
assistant role with review-stage access;
any other is refused too, as read from the code.
Since: 2018-01 · Basis: probe, 2026-12-29. <sup>[f-a51](#fn-a51)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 corrects the trigger the Summary, step 6 and Observed name: the list is asked for while the name is typed, so the "Error" window (`PKPUserController::getReviewers()` refused by `getGroupRoutes()`) opens before Enter, and Enter afterwards sends nothing (2026-12-29)

<a id="a54"></a>
**A54 — From the second date window opened on a page, screen readers cannot reach the date calendar** · 🐞 · medium.
A Journal Manager or an assigned Section Editor opens a window with a date
box: "Add Reviewer", "Edit" or "Resend Review Request" in a reviewer row's
"More Actions", or "Edit Due Date" in the popover of a review activity
indicator on the submissions dashboard. They close it and open another such
window on the same page without reloading. In the first window, a screen
reader reaches the calendar that opens under a date box. In the second window
and every later one, the calendar is hidden from screen readers, though it is
on screen and takes a mouse click. The page has one calendar for all its date
boxes, so any date window opened later on the page loses it, not only the
reviewer windows: in OJS also the issue's "Date published", in OMP a
chapter's "Date published".
OJS's subscription dates go the same way, as read from the code.
A screen-reader user can still type the date into the box, which is announced as "Response Due Date" with its current value
("2026-12-16") and nothing about the format. A date typed in another format
is silently dropped and the box's earlier date is saved. A keyboard user
without a screen reader is not affected: the calendar's keys (Ctrl with the
arrow keys moves the day, Enter picks it) work from the date box in every
window. The silently dropped date is [A16](#a16).
Since: 2025-07 (3.5.0-2) · Basis: probe, 2026-12-29. <sup>[f-a54](#fn-a54)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 settles what the report has as "not checked on screen" and "Not driven": the "Resend Review Request" window's calendar is reachable when it is the page's first and hidden when it is a later one, and opened first it hides the calendar of those that follow; OJS's issue and OMP's chapter "Date Published" behave the same (the subscription dates still not driven), each through `SideModal.vue` and the one calendar of `$.pkp.controllers.form.FormHandler` (2026-12-29)

<a id="a56"></a>
**A56 — A review on a form with no answer saved exports its PDFs as a free-form review's** · ❓ · minor.
A review on a review form with no answer saved downloads both PDF entries,
but they read as a free-form review's: "Reviewer Comments", "For author and
editor" "None" and, in the full PDF, "For editor" {OJS} / "For editor only"
{OMP} "None". Its XML files and its Read Review window list the form's
questions, unanswered. A reader of the PDF cannot tell that a form was used.
A reviewer's own submit reaches the state: on a form whose questions are all
"Radio buttons" or "Checkboxes", submitted with nothing ticked, nothing is
saved. A reviewer's own submit on a form with a text or drop-down question
saves answers even when they are left blank, and its PDFs list the questions.
Question: should the PDF of a review on a form with nothing answered
list the form's questions unanswered, as the XML files and the window
do? Lean: yes, since a reviewer's own blank submit reaches the state.
Basis: probe, 2026-12-29. <sup>[f-a56](#fn-a56)</sup>

<a id="a57"></a>
**A57 — A drop-down question the reviewer left blank reads as its first option in the Read Review window and the exports** · 🐞 · medium.
A reviewer leaves an optional "Drop-down box" question of the review
form blank and submits the review. The question's first option is
recorded as their answer: the editor's Read Review window shows it
under the question, and so do the exports, so the editor reads an
answer the reviewer never gave. The reviewer's own submitted review shows
it as their answer too.

The blank is saved in the database as the first option, not only shown
that way, so every review already submitted this way holds it. Nobody is told.
A blank radio-button or checkbox question stays blank.

A new review form question is optional until its "Required" box is
ticked, so any drop-down question left optional is affected.
([→ the reviewer's step 3](U28-reviewers-review.md#step-3))
Basis: probe, 2026-12-29. <sup>[f-a57](#fn-a57)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 walks two places the report has as "read in the code": the reviewer's own read-only copy of the review shows the first option as their answer, and both PDF exports (`reviewDownload.tpl`) print it, beside the XML exports (`PKPReviewController::generateXML()`) the Summary names alone (2026-12-29)

<a id="a58"></a>
**A58 — On a review form with a drop-down or radio question saved without options, both XML entries of "Download Review Form" open an "Error" window and no file** · 🐞 · medium · crash: server.
The app fails on the server when anyone downloads, as XML, a review
made on a form that has a "Drop-down box" or "Radio buttons" question
saved with no "Response Options". The form editor saves such a
question with no warning, the reviewer meets it on step 3 with an
empty drop-down or with no radio button at all, and the review
submits. In the review's "Read Review" window, "Download Review
Form" › "Editor Form Shows All Review Sections (XML)" and "Author-Only
Sections Displayed (XML)" each open an "Error" window holding a
programming error message, and no file arrives, every time.

The two PDF entries of the same menu do download. A form whose
questions are all radio buttons or checkboxes, left unanswered, gives a
PDF laid out as a review written without a form, with no question in it
([A56](#a56)); any other form's PDF holds the questions and answers.

A "Checkboxes" question saved with no options does not stop the XML
download, and neither does a question that has options and that the
reviewer left unanswered.
The form editor's save is described in Review setup & review forms ([→ form items](U29-review-setup-and-review-forms.md#items)).

Basis: probe, 2026-12-29. <sup>[f-a58](#fn-a58)</sup>

<a id="a60"></a>
**A60 — {OJS} Editor's unknown reviewer recommendation is logged as set, then fails on the server, or wipes the reviewer's** · 🐞 · low · crash: server.
The Read Review window's "Confirm" also sends the "Recommendation" it
shows. The window lists only valid ones, but the server checks none of
them, so an editor meets this only with a request built by hand. With a
number far too large, such as 99999, the app fails on the server. Before it
fails, the submission's Activity Log has already recorded that the editor
set the recommendation on the reviewer's behalf. Nothing is stored, so the
log reports a change that never happened.

Another number the journal does not have, such as 9, does not fail. It is
stored in place of the reviewer's recommendation, marks the review
"Complete" and adds the same log row; the row and the window then show no
recommendation. A value that is not a number erases the recommendation with
the same result. A press handles the same request without a
recommendation and only marks the review complete.

Basis: probe, 2026-12-29. <sup>[f-a60](#fn-a60)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 corrects what the Summary says of an unknown number on 3.5: only one too large for the column fails (99999); 9 answers normally, `ReviewerGridHandler::reviewRead()` stores it over the reviewer's recommendation through the untyped setter, and `PKPReviewerGridHandler::reviewRead()` marks the review complete, so a small unknown number loses data as "abc" does (2026-12-29)

<a id="a61"></a>
**A61 — A reviewer file whose upload is closed before its last step is kept, but the Read Review window does not list it** · 🐞 · minor.
In the Read Review window an editor presses "Upload File", attaches a file
and presses "Close" on "1. Upload File" or "2. Review Details". Nothing asks,
and "Reviewer Files" lists nothing new, so the editor takes the upload for
dropped. The file has stayed with the review: once the Read Review window is
opened again, the list shows it. The upload window's own "Cancel" on step 1
does drop the file. Expected: the list shows a file that was kept, or "Close"
drops it.
Basis: probe, 2026-12-29. <sup>[f-a61](#fn-a61)</sup>

<a id="a62"></a>
**A62 — On a site west of UTC, "Add Reviewer" and "Resend Review Request" propose both due dates one day late** · 🐞 · user-visible.
On a site whose time zone (the `time_zone` setting) is west of UTC, as in
the Americas, "Response Due Date" and "Review Due Date" open one day later
than today plus the weeks the journal set. With three weeks set for the
response, a request made on 22 December proposes 13 January, not 12
January. It happens at any hour of the day, in "Resend Review Request" and
in all three ways to add a reviewer: one picked from the list, "Create New
Reviewer" and "Enroll Existing User". At UTC or east of it, the proposed
dates are right.

Nothing tells the editor that the dates are off. Left as proposed in "Add
Reviewer", they are saved: the request email, the row's "Edit" window and
the reviewer's own page all give the late dates, so the reviewer gets a
day more than the journal's review setup allows. An editor who notices can
change both dates before sending.

The same fault puts the dates in some file lists a day off, "Files To Be
Reviewed" in "Add Reviewer" among them
(*[Submission files](U36-submission-files.md#a32)* A32).
Since: 2024-09-06 (about two years) · Basis: probe, 2026-12-29. <sup>[f-a62](#fn-a62)</sup>

<a id="a64"></a>
**A64 — A message emptied in "Send Reminder", "Thank Reviewer" or four more reviewer windows goes out as a blank email, and the window hangs** · 🐞 · user-visible · crash: server.
An editor empties the message in "Send Reminder", "Resend Review Request",
"Thank Reviewer", "Unassign Reviewer", "Cancel Reviewer" or "Reinstate
Reviewer" and presses the window's button. The reviewer receives the email with
its subject and no text, and the app then fails on the server. The window stays
open with its button greyed out, and no notice says what happened.

A thank-you or a reminder leaves no trace: the row still offers "Thank
Reviewer", and "History" gets no "Reminder" line, so the editor sends it again.
The other four have gone through behind the hung window. Once it is closed, the
row reads "Request Resent" after a resend; after a page reload the row is gone,
reads "Request Cancelled", or is back in its state. Expected: the window
refuses an empty message. "Add Reviewer" ([A18](#a18)) and "Email Reviewer"
([A13](#a13)) have the same gap.
Basis: probe, 2026-12-29. <sup>[f-a64](#fn-a64)</sup>

<a id="a65"></a>
**A65 — "Log Response" opens for the next reviewer with the answer chosen for the last one** · 🐞 · user-visible.
A Journal Manager logs a decline for one reviewer and opens "Log Response" on
the next row. "Reviewer has declined the invitation to review" is already
chosen, and "Log Response" pressed at once records that second reviewer as
declined. The choice is kept even when the first window was closed without
sending, on every row, until the page is reloaded. The window names the
submission and not the reviewer, so nothing on it says whose answer is about to
be recorded. Expected: no answer chosen when the window opens.
Basis: probe, 2026-12-29. <sup>[f-a65](#fn-a65)</sup>

<a id="a66"></a>
**A66 — "Cancel Reviewer" on a declined request changes nothing on the row, and a request re-sent from it cannot be answered** · 🐞 · user-visible.
An editor presses "Cancel Reviewer" on a "Request Declined" row. The notice
says "Reviewer cancelled.", but the row still reads "Request Declined" with the
same menu. "Resend Review Request" on it then says "Request to reconsider the
review assignment was sent." and the email goes out, but the row turns "Request
Cancelled", with "Reinstate Reviewer" and "Log Response" in its menu. The
reviewer who follows the email finds no request: its address answers "The
current user is not assigned as a reviewer for the requested document.".
Expected: the row reads "Request Cancelled" as soon as it is cancelled, or the
re-sent request is open.
Basis: probe, 2026-12-29. <sup>[f-a66](#fn-a66)</sup>

<a id="a67"></a>
**A67 — A reviewer whose page is open when an editor confirms the request loses the review they are writing, with no message** · 🐞 · user-visible · crash: server.
An editor presses "Confirm" on a request with no review (Rule 14d) while the
reviewer has it open. The reviewer then presses "Accept Review, Continue to
Step #2", "Decline Review Request", "Save for Later" or "Submit Review": the app
fails on the server, the page stays as it was, and nothing says why. Opened
again, step 3 is read-only and without what they typed, and the editor's window
has none of it either. Expected: a message that the request is closed, and the
text kept. The reviewer's own screens are
[→ the reviewer's step 3](U28-reviewers-review.md#step-3).
Basis: probe, 2026-12-29. <sup>[f-a67](#fn-a67)</sup>

<a id="a68"></a>
**A68 — An Author who also edits the submission is shown the "Reviewers" panel, and every control in it opens a window that only refuses** · 🐞 · minor.
A Section Editor or Editor who is the submission's Author as well opens it from
"Assigned to me". The review stage shows the "Reviewers" panel with empty
"Reviewer" cells and "Add Reviewer", "Read Review" and "More Actions" offered in
full. Each opens a window holding one sentence, "The current role does not have
access to this operation." for a Section Editor, "Access denied." for an Editor.
Opened from My Submissions, the same submission has no panel. The refusal is
right; the controls should not be offered. The decision buttons offered to the
same person are
[→ Workflow screen & stage access A13](U24-workflow-screen-and-stage-access.md#a13).
Basis: probe, 2026-12-29. <sup>[f-a68](#fn-a68)</sup>

<a id="a69"></a>
**A69 — "Edit" with a due date emptied answers "There was an error adding the reviewer. Please try again."** · 🐞 · minor.
An editor empties "Review Due Date" in a reviewer row's "Edit" and presses
"OK". The notice reads "There was an error adding the reviewer. Please try
again.", though nobody is being added, no date is named, and trying again cannot
help. The window stays open and the dates are unchanged. "Add Reviewer" and
"Resend Review Request" say "This field is required." at the box, which is what
"Edit" should say.
Basis: probe, 2026-12-29. <sup>[f-a69](#fn-a69)</sup>

<a id="a70"></a>
**A70 — A reinstated reviewer does not get the "Review pending." task back** · 🐞 · minor.
"Cancel Reviewer" removes the "Review pending." task from the reviewer's Tasks
list, and "Reinstate Reviewer" does not return it. The list reads "No Items"
while the review stands again under "Action Required by me" with "Finish
review". Reinstated with "Do not send email to Reviewer." ticked, the reviewer
is told nothing at all. Expected: the task is back with the review.
Basis: probe, 2026-12-29. <sup>[f-a70](#fn-a70)</sup>

<a id="a71"></a>
**A71 — "Show All {N} Authors" in "Add Reviewer" cannot be reached with the keyboard** · 🐞 · minor.
Above the reviewer list, a submission with more than four authors shows the
first four and "Show All {N} Authors". That toggle is plain text that answers a
mouse click: a screen reader is not told it is a button, and Tab does not stop
at it. An editor without a mouse cannot read the other authors there, the ones
to check for conflicts of interest. Expected: a button.
Basis: probe, 2026-12-29. <sup>[f-a71](#fn-a71)</sup>

<a id="a72"></a>
**A72 — A downloaded review with no recommendation reads "Recommendation: Choose One", on a press too** · 🐞 · minor.
"Choose One" is the empty line of a journal's "Recommendation" list, not a
recommendation, and a press has none at all. Both PDFs and both XML files of
"Download Review Form" print it for a request with no review and for one closed
with "Confirm" and nothing picked. Expected: no recommendation line.
Basis: probe, 2026-12-29. <sup>[f-a72](#fn-a72)</sup>

<a id="a73"></a>
**A73 — The XML of a review not yet submitted gives the day of the download as the day the review was completed** · 🐞 · minor.
On an unanswered, declined or unfinished request, both XML entries of "Download
Review Form" hold a "Current Submission Review Completed" date with today's day,
month and year. The PDF leaves the date out. Expected: no completion date before
the review is submitted.
Basis: probe, 2026-12-29. <sup>[f-a73](#fn-a73)</sup>

<a id="a74"></a>
**A74 — A downloaded review prints "&" in a comment as `&amp;`** · 🐞 · minor.
A reviewer's comment typed as "Smith & Sons" reads `Smith &amp; Sons` in both
PDFs of "Download Review Form", and the XML has the same fault. The Read Review
window shows it right, and so do the files where the same words answer a review
form's question.
Basis: probe, 2026-12-29. <sup>[f-a74](#fn-a74)</sup>

<a id="a75"></a>
**A75 — The PDF's "Review Files" names the files the author submitted, not the review's** · 🐞 · minor.
Every PDF of "Download Review Form" ends with the heading "Review Files" over
the names of the files on the Submission stage. Neither the file the reviewer
attached nor the one sent out for review is named. With no file on the
Submission stage the heading stands over nothing, even where the reviewer
attached one. The XML names no file. Expected: the files of the review.
Basis: probe, 2026-12-29. <sup>[f-a75](#fn-a75)</sup>

<a id="a76"></a>
**A76 — The reinstate email asks the reviewer to submit their "review request"** · 🐞 · minor.
The email "Can you still review something for {journal}?", sent by "Reinstate
Reviewer", asks the reviewer to "submit your review request". The review is
meant: the request is the editor's, and the reviewer has nothing of that name to
submit.
Basis: probe, 2026-12-29. <sup>[f-a76](#fn-a76)</sup>

<a id="a77"></a>
**A77 — "Download Review Form" hands an editor the draft of a review the reviewer has not submitted** · ❓ · user-visible.
On a request whose reviewer pressed "Save for Later", the four entries of
"Download Review Form" hold both draft comments and {OJS} the draft
recommendation. The Read Review window leaves the comments out, and nothing in
the file says "draft". On an unanswered or declined request the file is an empty
review.
Question: should a review be offered for download before it is submitted? Lean:
no; the window itself keeps the draft's text from the editor.
Basis: probe, 2026-12-29. <sup>[f-a77](#fn-a77)</sup>

<a id="a78"></a>
**A78 — Reminders tell the reviewer the review "was expected" by a date still ahead** · ❓ · minor.
A reviewer late with the answer alone is sent, by "Send Reminder", "We were
expecting to have this review by {review due date}", weeks before that date, and
not a word on the late answer. The automatic review reminder sent ahead of its
date says the same. {OMP} The automatic response reminder sent ahead says "We
were hoping to have your response by {date}, and this email has been
automatically generated and sent with the passing of that date.".
Question: should each letter fit the date it is sent for? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a78](#fn-a78)</sup>

<a id="a79"></a>
**A79 — Changing a date in "Edit" writes to a reviewer who has declined or already submitted** · ❓ · minor.
"Edit" stays in the menu of a declined and of a submitted row. A due date
changed there sends the reviewer the "Review assignment updated."
task and "Your review assignment has been changed for {journal}", with an
"Accept or Decline By" date, though they have nothing left to answer.
Question: should a reviewer with nothing left to do hear of the change? Lean: no.
Basis: probe, 2026-12-29. <sup>[f-a79](#fn-a79)</sup>

<a id="a80"></a>
**A80 — A removed reviewer keeps entries that lead to a refusal** · ❓ · minor.
After "Cancel Reviewer" on a review they had completed, the reviewer's
"Completed" list still holds it with "View", which answers "The current user is
not assigned as a reviewer for the requested document.". After "Unassign
Reviewer" or "Cancel Reviewer", a discussion they were part of keeps its row in
their Tasks list, and pressing it answers "The current role does not have access
to this operation.".
Question: should these entries go with the assignment? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a80](#fn-a80)</sup>

<a id="a81"></a>
**A81 — The author-only file and the full one download under the same name** · ❓ · minor.
Both PDFs of a review arrive as `submission_review_{submission}-{review}.pdf`,
and both XML files under the same name with ".xml". An editor who saves both, to
pass one on to the author, tells them apart only by opening them, and the full
one holds the comments meant for the editor.
Question: should the name say which file it is? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a81](#fn-a81)</sup>

<a id="a82"></a>
**A82 — An answer logged after the reviewer has answered themself is dropped without a word** · ❓ · minor.
An editor has "Log Response" open while the reviewer declines on their own. The
editor then logs an acceptance: the window closes as after a success, no notice
shows, and the row and the activity log have the reviewer's decline alone. The
reviewer's own answer rightly stands.
Question: should the editor be told that theirs was not recorded? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a82](#fn-a82)</sup>

<a id="a83"></a>
**A83 — The rows of the "Reviewers" table stand in no fixed order** · ❓ · minor.
Reviewers added one after another are not always listed in that order, and no
column sorts them. An editor coming back to a round with several reviewers looks
for each row anew.
Question: should the rows keep the order the reviewers were added in? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a83](#fn-a83)</sup>

<a id="a84"></a>
**A84 — The letter that names a reviewer in the author-only file counts every round's requests, and can differ from the row's place in the "Reviewers" panel** · 🐞 · minor.
The author-only file calls the reviewer "Reviewer: {letter}" in place of their
name. An editor expects "A", "B" and "C" to be the round's first, second and
third row. But the letters run on through every round: with two reviewers in
Round 1, Round 2's only reviewer was "C" on a journal and "B" on a press. On a
journal the letter also differed from the place the row had when the editor
looked, a moment before the download: the third row's file read "B", and in
another round the second row's read "C". The rows themselves have no fixed order
([A83](#a83)). The file holds the right review; only the name in it cannot be
relied on when the editor and the author speak of "Reviewer B".
The letter that differs from the row was not met on a press, and nobody saw one
review's file change its letter from one download to the next.
Basis: test run and probe, 2026-12-29. <sup>[f-a84](#fn-a84)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Per-stage reviewer pools, no recommendations** · ✅ · intended
divergence.
A press runs this feature on both of its review stages, each with its own
reviewer pool. Searching the Add Reviewer list on Internal Review finds the
users holding the Internal Reviewer role, and on External Review those with
External Reviewer. The first page of the window's opening list does not apply
that split; that defect is OMP2. A press's review also collects no reviewer
recommendation, so the status cell's recommendation line and the Read
Review window's recommendation line and select simply do not exist
there. The author-facing side of that
same absence is recorded with the review stage (its finding "No reviewer
recommendation on a press").
Basis: probe, 2026-12-29.
<sup>[f-omp1](#fn-omp1)</sup>

<a id="omp2"></a>
**OMP2 — A press's "Add Reviewer" list opens with both review stages' reviewers, offers the other stage's, and past 30 can skip the stage's own** · 🐞 · medium.
On a press, the "Add Reviewer" window of Internal Review opens on the first 30
reviewers of the press, External Reviewers included, and External Review's
window likewise lists the Internal Reviewers. The entries do not say which stage
a reviewer belongs to. An editor who picks from this page can add a reviewer of
the other stage: the reviewer is added to the round, sent the request and given
the round's files, and nothing warns the editor. The press's split between its
internal and external reviewers does not hold.

With more than 30 reviewers, "Next" goes on in the stage's own pool alone, from
its 31st reviewer. With 32 of each kind, some of the stage's own stand on
neither page; with 20 of each, "Next" reads "No items found.". A search finds
them and keeps to the stage's own reviewers, and once a search is cleared, or
page 1 pressed again, the list holds the stage's own alone.
Basis: probe, 2026-12-29. <sup>[f-omp2](#fn-omp2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 widens the reach past 30 reviewers: `PKPSelectReviewerListPanel` builds page 1 from both pools, while "Next" asks `PKPUserController::getReviewers()` for the stage's own pool from its 31st reviewer, so with 32 of each kind 15 of the stage's own stood on neither page and with 20 of each "Next" read "No items found."; a cleared search, or page 1 pressed again, lists the stage's own alone (2026-12-29)

### OPS

### Retired

<a id="a3"></a>
**A3 — The "role-less site admin" was a Journal Manager** · ✅ · retired. Not reproduced.

<a id="a5"></a>
**A5 — Alternate templates listed under the wrong access check** · ✅ · retired. Gone: the feature was reverted upstream (pkp/pkp-lib#10403).

<a id="a6"></a>
**A6 — Assistant-level participants see a shorter reviewers table** · ✅ · retired. Fixed upstream (pkp/pkp-lib#14027, for pkp/pkp-lib#14025).

<a id="a9"></a>
**A9 — The Resend window presets dates correctly** · ✅ · retired. Not reproduced.

<a id="a10"></a>
**A10 — "Review Viewed" does not mean viewed** · ✅ · retired. Fixed upstream.

<a id="a11"></a>
**A11 — The change notice tells the reviewer the old deadlines** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13162).

<a id="a14"></a>
**A14 — The enroll "required" error is ordinary validation** · ✅ · retired. Not reproduced.

<a id="a20"></a>
**A20 — Four dialogs lose their editor under minified scripts** · ✅ · retired. Not on this version.

<a id="ops1"></a>
**OPS1 — The missing unassign template is deliberate** · ✅ · retired. Overturned: not a bug.

<a id="a8"></a>
**A8 — Inverted due dates are refused without a word** · ✅ · retired. Overturned: not a bug.

<a id="a24"></a>
**A24 — A modification save completes an incomplete review** · ✅ · retired. Not on this version.

<a id="a25"></a>
**A25 — The dashboard popover's window drops the recommendation** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — A re-completed review skips "Complete" once it was thanked** · ✅ · retired. Ruled intended.

<a id="a33"></a>
**A33 — Review Details names an older thank as the latest step** · ✅ · retired. Not on this version.

<a id="a34"></a>
**A34 — "Reviewer Reminded" is untranslated in other languages** · ✅ · retired. Not on this version.

<a id="a35"></a>
**A35 — History drops the thank after "Revert Decision"** · ✅ · retired. Not on this version.

<a id="a40"></a>
**A40 — On a press, recording a reviewer's competing interests in "Modify Review" submitted an empty review for them** · ✅ · retired. Not on this version.

<a id="a41"></a>
**A41 — The log rows of a review submitted with no comment** · ✅ · retired. Not on this version.

<a id="omp5"></a>
**OMP5 — A press accepted an empty save as the reviewer's review** · ✅ · retired. Not on this version.

<a id="omp3"></a>
**OMP3 — A press's reviewer removal and cancel emails print "{$journalName}" where the press's name belongs** · ✅ · retired. Not on this version.

<a id="omp4"></a>
**OMP4 — On a press, "Mark as Complete" closed a review request that had no review** · ✅ · retired. Not on this version.

<a id="a37"></a>
**A37 — After "Resend Review Request", the activity log prints "{$submissionid}" where the submission's number belongs** · ✅ · retired. Fixed upstream (pkp/pkp-lib#14083).

<a id="a21"></a>
**A21 — An early rating shows "No rating" after it is saved** · ✅ · retired. Not on this version.

<a id="a22"></a>
**A22 — The Review Details window tells the editor to "upload the file below", but it has no upload control** · ✅ · retired. Not on this version.

<a id="a23"></a>
**A23 — The recommendation shows twice, under two labels** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — A reviewer removed with "Unassign Reviewer" gets the email under the subject "Your review … has been cancelled"** · ✅ · retired. Not on this version.

<a id="a29"></a>
**A29 — "Modify Review" reads as an edit where it submits a review** · ✅ · retired. Not on this version.

<a id="a30"></a>
**A30 — "Modify Review" on a declined request is offered, then refused** · ✅ · retired. Not on this version.

<a id="a31"></a>
**A31 — An assistant-level participant is offered a "Modify Review" they cannot save** · ✅ · retired. Not on this version.

<a id="a32"></a>
**A32 — A review window closed quickly can leave the review unread on screen** · ✅ · retired. Not on this version.

<a id="a38"></a>
**A38 — Which other requests keep a removed reviewer in discussions** · ✅ · retired. Not on this version.

<a id="a39"></a>
**A39 — The activity log's "View changes" reads "Competing Interests declared: YES" for a reviewer who declared none** · ✅ · retired. Not on this version.

<a id="a48"></a>
**A48 — A review-form answer written as markup may run as script when "View changes" opens the review-form change** · ✅ · retired. Not on this version.

<a id="a52"></a>
**A52 — On a press, recording only a reviewer's competing interests submits an empty review in their name** · ✅ · retired. Not on this version.

<a id="a53"></a>
**A53 — A review submitted for the reviewer with nothing changed leaves no trace in the activity log** · ✅ · retired. Not on this version.

<a id="a55"></a>
**A55 — On a review with answers saved on a review form, both PDF entries of "Download Review Form" open an "Error" window and no file** · ✅ · retired. Not on this version.

<a id="a59"></a>
**A59 — "Modify Review" opens with the required "Recommendation" empty when the review's own recommendation has been switched off, yet the save keeps it** · ✅ · retired. Not on this version.

<a id="a63"></a>
**A63 — After some refusals in "Modify Review", "Save Changes" stays disabled and everything entered has to be entered again** · ✅ · retired. Not on this version.

<a id="omp6"></a>
**OMP6 — On a press, the Review Details windows introduce a review form with "The questions this journal asks reviewers to answer."** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

"The 2026-12-29 drives" in these notes are of this version: OJS and OMP, two
runs or more an app, each run on scratch journals and presses of its own, OPS as
the control; ojs `1838d13871`, omp `079b6c4f8`, ops `807f78b9f5`, lib/pkp
`8b5600c3fc`, ui-library `0f33b2fc`. Roles: Journal Manager (Press Manager),
Editor, Section Editor (Series Editor), {OJS} Guest Editor, Funding Coordinator,
a site administrator with and without the manager role, and the reviewers
themselves. A press was driven on both review stages wherever a round is named.
Kept scripts: `lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K1/k1.js`
to `K6/k6.js`: K1 the panel, rows, menus, History and Log Response; K2 the Add
Reviewer window; K3 dates, reminders and one-click links; K4 the submitted
review's window, thanking and ORCID; K5 the window with no review and the
downloads; K6 removing, reinstating, emailing and notes.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-29 (Actors rows 6, 7; Rules 15, 20; K1, K5). "Log
Response": the Journal Manager, the Editor, `admin` as manager, and a Section
Editor or Guest Editor who is also a Reviewer in the journal got through; a
Section Editor, a Guest Editor, a Funding Coordinator, and a Funding Coordinator
who is also a Reviewer were answered 401, the window staying open with the
choice in it and the row unchanged after a reload. The downloads: the same
roles refused, but a Funding Coordinator who is also a Reviewer in the journal
let through; a Reviewer role in another journal did not help a Section Editor.
"Log Response" with no choice showed "This field is required.". Code:
`PKPReviewController::getRouteGroupMiddleware()` admits Site Administrator,
Manager and Reviewer for the whole `reviews` API, before each route's own list
(`confirmReview`: Sub-editor; the export routes: Sub-editor and Assistant), and
`HasRoles` (lib/pkp `classes/middleware/`) answers with
`api.403.unauthorized`. The four entries go through `useFetch`, whose error
window prints that text; "Log Response" is a form
(`WorkflowLogResponseModal.vue`), whose `error()` prints `common.unknownError`
in a notice for any status but 400, 403, 404 and 422.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-29 (Actors row 5, Rule 14b; K1, K4): Section
Editor, Guest Editor and Funding Coordinator each rated a submitted review,
added a file, {OJS} changed the recommendation and pressed "Confirm"; all three
were there on reopening. No role was offered a way to change comments, form
answers or the statement. The Funding Coordinator carried every other row action
through. Code: `PKPReviewerGridHandler::__construct()` leaves only
`createReviewer`, `enrollReviewer` and `gossip` out of the assistant's
operations.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-29 (Fields, Add Reviewer window; K2): the labels in
the table's order in all three modes; the name alone beside "Change", no option
about showing the review publicly; no "Cancel" while the list shows; after
"Change" the unlocked entry locked again and dates and letter back to the
defaults. Code: `advancedSearchReviewerForm.tpl` renders `#selectedReviewerName`
alone; `reviewerFormFooter.tpl`.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-29 (Fields, Edit Review window; K3): each field
changed alone, then "Cancel", "Close" (answered both ways) and Escape. Files
alone were dropped by "Close" unasked. With a date typed and the cursor still in
its box, the first Escape shut the calendar and the second closed the window.
"Review Form" was offered on unanswered, accepted and declined rows and not on a
submitted one. The save showed no notice.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-29 (Fields, Send Review Reminder window; K3), with
an alternate template added to the reminder email: five roles saw no template
chooser; labels and dates as in Fields, on an unanswered and on an accepted
overdue row. Code: `reviewReminderForm.tpl`, `ReviewReminderForm::initData()`.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-29 (Fields; Rules 17, 18; Side effects; K6), by every
role, with and without the email: titles, buttons, notices, one subject for
unassigning and cancelling, the log lines, and the task gone from the reviewer's
list, as written. Code: one form, `UnassignReviewerForm`, serves both
(`unassignReviewerForm.tpl` picks the submit label by `dateConfirmed`), mailable
`ReviewerUnassign`, key REVIEW_CANCEL.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-29 (Rule 2, Settings "Competing Interests"; K1, K4):
one reviewer per state of the table, on the page and after a reload, titles,
second lines, colors and hovers as written, {OMP} on both stages with no
recommendation line. The badge came with the reviewer's step 1, stayed after the
submit and after the policy was emptied, and did not show for "I do not have any
competing interests".

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-29 (Rule 3; K1): the menus entry by entry in every
state, as Journal Manager, Editor, Section Editor, Guest Editor and Funding
Coordinator. Code: `useReviewerManagerConfig.js::getItemActions()`.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-29 (Rule 5; K2), with ORCID off and on: the iD's
link, suffix and logos as written, no iD in the Reviewers table.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-29 (Rule 12, Side effects; K3): a new review date, a
new response date and a new type each brought one task and one email with the
dates as saved; files alone, the form alone or nothing brought neither. With
every box of Profile › "Notifications" off, task and email still came. The
email's Unsubscribe page listed ten emails on OJS and eight on OMP, this one not
among them.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-29 (Rule 13, Settings "Reviewer one-click access";
K3): the request's link opened the review until the "Send Reminder" window was
opened, and read "404 Not Found" with the window open and after "Cancel", no
email sent since; the same after a second request in the journal; a second
reminder ended the first one's link. With 6 weeks set, a link sent on 29
December, for a review due 9 February, was good until 9 March: the end date was
read in the database and then moved into the past there to see "Invitation
Unavailable".

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-29 (Rule 14a; K4): the window from "Read Review",
from "Review Details" and from the dashboard's popover, on reviews with both
comments, one, the other and none, with and without a declared interest, as each
role; the popover's three button texts. Code: `readReview.tpl` (lib/pkp) and
each app's wrapper of the same name.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-29 (Rule 14a; K4), on a form with one question of
each of the six types: text boxes read-only, choices disabled.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-29 (Rules 14a, 14c; K4, K5): the row "Review Viewed"
after "Cancel", "Close" and Escape, closed 0.1 to 0.6 seconds after the press
too; a reverted row still "Review Submitted" after two openings; a request opened
before its review came turned "Review Viewed" at the submit. Code:
`readReview()` sets the viewed mark while it builds the window, on any
assignment still marked new, submitted or not.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-29 (Rule 14b, Side effects "Adding a file"; K4):
every role added, renamed and deleted a file. The editor's file showed on the
reviewer's step 3 on an unanswered, an accepted and a submitted request; that
the reviewer's "Edit" and "Delete" on it refuse is *Reviewer's review* finding
A24. An upload left early is finding A61. Code:
`EditorReviewAttachmentsGridHandler` (add, edit, delete, notes) and
`AddFileLinkAction` (`editor.submissionReview.uploadAttachment`).

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-29 (Rule 14b; K4): each of the six recommendations
preset, "Choose One" keeping the stored one with no log line, one to five stars
saved and cleared; "Close", Escape and a click beside the window answered both
ways.

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-29 (Rule 14b; K4): every role pressed "Confirm", on
the page and after a reload, and again on a "Complete" and a "Reviewer Thanked"
row.

<a id="fn-v18"></a>
**v18** — Live-probed 2026-12-29 (Rule 14c; K5): the window on an unanswered,
reminded, accepted, declined and re-sent request, as every role. An accepted
request that had been reminded read "Confirmed:". A draft saved on step 3, with
and without a review form: {OJS} its recommendation and its file showed, nothing
else of it.

<a id="fn-v19"></a>
**v19** — Live-probed 2026-12-29 (Rule 14d; K5): OJS "Confirm" with nothing entered
on an unanswered, an accepted and a re-sent request; OMP's warning, no request
sent, the row unchanged; the warning still there after an upload, gone with the
next "Confirm", and back when the file was taken out again. "Close" after a
refusal asked nothing unless the rating was changed.

<a id="fn-v20"></a>
**v20** — Live-probed 2026-12-29 (Rule 14d, Side effects; K5): "History" at the
minute of the press, no log line, no email to the reviewer, the Editor, the
Section Editor, the Journal Manager or the Author (the control, a reviewer's own
acceptance, logged a line and mailed the editors); the request under
"Completed" with "View", its buttons greyed out; after "Revert Decision" the row
"Review Submitted", the task not back. The declined row's resend: "Decline Review
Request" sent `POST reviewer/saveDeclineReview/{submission}`, answered 500. Code:
`PKPReviewerGridHandler::reviewRead()` sets `dateConfirmed` and `dateCompleted`
to the moment of "Confirm" and leaves `declined`, which
`ReviewAssignment::getStatus()` tests first.

<a id="fn-v21"></a>
**v21** — Live-probed 2026-12-29 (Rule 15; K5): the four files of reviews made with
and without a form, opened and read. In that drive, on submissions of one round,
the letters followed the panel's rows and stayed the same through "Confirm" and
"Edit". What the letters count over two rounds, and a letter that differs from
the row's place: finding A84, note f-a84.

<a id="fn-v22"></a>
**v22** — Live-probed 2026-12-29 (Rule 16; K4): both reverts, after a thank sent
and one skipped, by every role; the dialog, the notices and the log line as
written.

<a id="fn-v23"></a>
**v23** — Live-probed 2026-12-29 (Rule 21; K1, K6): the lines of a request reminded
twice, accepted, declined, re-sent, submitted, confirmed, thanked, reverted,
cancelled, reinstated, and confirmed with no review. Code:
`PKPReviewerGridHandler::reviewHistory()`, `workflow/reviewHistory.tpl`.

<a id="fn-v24"></a>
**v24** — Live-probed 2026-12-29 (Side effects; K4): the activity log after each
"Confirm": none at the first, one line at the second, none at the one after
"Revert Decision" (after a thank too), one from a "Reviewer Thanked" row; {OJS}
with another recommendation picked at the first, the "…has been set by the
editor…" line alone, and the editor's choice on step 3 of the reviewer's
submitted review. Code: `PKPReviewerGridHandler::reviewRead()` stores through
`Repo::reviewAssignment()->edit()`, which changes a clone, and then asks
`isRead()` of the assignment it read before the save; that is true only for one
already considered.

<a id="fn-v25"></a>
**v25** — Live-probed 2026-12-29 (Side effects; K6): the reviewer still a
participant of the discussion after "Unassign Reviewer" and after "Cancel
Reviewer", on the page and after a reload, also after a reinstatement. Code:
`UnassignReviewerForm::execute()` touches no discussion.

<a id="fn-a"></a>
**a** — Code read 2026-12-28 at the tips of `stable-3_5_0`: ojs
`1838d13871`, omp `079b6c4f8`, ops `807f78b9f5`, lib/pkp `8b5600c3fc` (all
three), ui-library `0f33b2fc` (ojs and omp). Every code citation in these
notes that names no other commit is of these. Panel: ui-library
`managers/ReviewerManager/ReviewerManager.vue` (VUE-046), mounted by the
external-review block of `workflowConfigEditorialOJS.js` in both apps; OMP's
internal-review block mounts the same component. Columns, top button, row
actions: `useReviewerManagerConfig.js`. Server operations:
`PKPReviewerGridHandler` (lib/pkp `classes/controllers/grid/users/reviewer/`):
manager, site admin and sub-editor have all of them, an assistant all but
`createReviewer`, `enrollReviewer` and `gossip`; stage gate
`WorkflowStageAccessPolicy`, then `ReviewRoundRequiredPolicy` or
`ReviewAssignmentRequiredPolicy`. Author denial: `authorize()` blocks
`_getAuthorDeniedOps()` (every changing operation) for anyone with an author
assignment on the submission, an editorial role beside it included, and
`_getAuthorDeniedAnonymousOps()` (`readReview`, `reviewHistory`,
`reviewRead`, `sendEmail`, `gossip`) when the review type is anonymous or
double-anonymous. App chains: OJS `ReviewerGridHandler` overrides
`reviewRead` for the recommendation (GRID-086), OMP's subclass is empty
(GRID-098). Row menu (Rule 3): `getItemActions()`, whose unassign entry and
"Log Response" key on the assignment's `dateConfirmed`; the two titles of
the review window come from `reviewerReadReview()` and
`reviewerReviewDetails()` in `useReviewerManagerActions.js`, which open the
same legacy window. Declined and cancelled rows:
`PKP\submission\maps\Schema::getPropertyReviewAssignments()` skips them
unless `canSeeAllReviewAssignments()` finds manager, sub-editor, site admin
or assistant among the roles the user is assigned in at that stage (the
assistant since pkp/pkp-lib#14025's fix, `267d603d27` on this branch).
Assignment data: `reviewAssignment.json` (SET-020), with `canLoginAs`,
`canGossip`, `reviewerHasOrcid`, `competingInterests`. Site-admin gate:
note f-a3. Live-probed 2026-08-02 on OJS and OMP `main`, the same component:
the five headers; no panel for the submitting author while a review is
under way. Live-probed 2026-12-29 (Actors, Rules 1–4; K1): a Section Editor
and an Editor who review the submission, refused while unassigned and given
the panel once assigned, whichever came first; the Funding Coordinator's
panel on a past and a current round; a Copyeditor on the submission with the
no-access sentence and no table; an unassigned Section Editor and a role-less
site administrator with the "Error" window; the round's status box moving
with the rows.

<a id="fn-b"></a>
**b** — Status machine: `ReviewAssignment::getStatus()` (order: declined →
cancelled → request-resent → due-date arithmetic → thanked/complete/viewed/
received). The viewed state is
set when the window is built (note i, v14); the table reloads when any of its
windows closes (`finishedCallback`). Cell rendering:
`useReviewerManagerConfig.js::getCellStatusItems` — titles quoted in Rule 2
from `editor.review.requestSent` "Request Sent", `.requestAccepted`,
`common.overdue`, `editor.review.requestDeclined`(+`.tooltip`),
`.requestCancelled`(+`.tooltip`), `.reviewSubmitted`, `.reviewViewed`,
`common.complete`, `editor.review.reviewerThanked`,
`editor.review.ReviewerResendRequest` "Request Resent"; sub-lines
`editor.review.responseDue` "Response due: {$date}" / `.reviewDue` "Review
due: {$date}" (the Request Sent cell renders no sub-line live — finding
A7); badge `reviewer.competingInterests`. Overdue math
(`ReviewAssignment::getStatus()`): a response is overdue once its date has
ended, from the next day on; a review is overdue from the start of its due
date (`$reviewDueTime < strtotime('tomorrow')`, the date's 23:59:59 against
tomorrow's midnight), and an unanswered request whose review date is today
reads "Overdue" / "Review due: {date}" by the same test; both dates fall
back to end-of-day when no time is stored. The recommendation line:
`getCellStatusItems()` prints `submission.recommendation` "Recommendation:
{$recommendation}" from a fixed table of six labels
(`RecommendationTranslations`), only where the assignment carries one; a
press's reviews carry none (note f-omp1). Live-probed 2026-08-02: all eleven statuses
driven on OJS with titles, second lines, red "Overdue" styling and both
hover tooltips as quoted (a five-state OMP spot-check matched; the two
deviations are findings A7 and A2). The "Competing Interests" badge
renders from the assignment's `competingInterests` when it is non-empty
(`useReviewerManagerConfig.js`). Driven 2026-10-07 (Rules 2, 3, 13; OJS and OMP `main`, whose
`getStatus()` is line for line this version's; two runs
each, as a Journal Manager or Press Manager and as the assigned Section
Editor or Series Editor, read as landed and after a reload; dates set in
the row's "Edit" window, which stores no time): an accepted request due
today and an unanswered one whose response and review dates were both
today read "Overdue" in red with "Review due: {today}" and "Send
Reminder", and the unanswered one kept "Unassign Reviewer" and "Log
Response" in its menu; an unanswered request with its response date today
and its review date two weeks out read "Request Sent", an accepted one due
tomorrow "Request Accepted", neither with "Send Reminder"; a response and
a review due yesterday read as above. The reminder sent from both
due-today rows showed "Notification sent." and a dated reminder line
in History, and the row still read "Overdue". The reviewer's side of the
same boundary is the *Reviewer's review* finding A18, driven 2026-10-05.
Kept script `shared/playwright/checks/U27/I07/i07.js`, phase `due`.
Live-probed 2026-12-29 (K1): the same, and note v7.

<a id="fn-c"></a>
**c** — Search surface: legacy form template `advancedSearchReviewerForm.tpl`
mounts `AdvancedSearchReviewerContainer.vue` (VUE-016; AFFW-621, 213–214) →
`SelectReviewerListPanel.vue` (AFFW-215, 217..220) and
`SelectReviewerListItem.vue` (AFFW-221..224). Data:
`AdvancedSearchReviewerForm::fetch()` builds
`PKPSelectReviewerListPanel` — apiUrl `users/reviewers` (the endpoint is the
users API's reviewers listing, owned by *Users management*; API-047 rider),
filters exactly as Rule 6 (`reviewer.list.filterRating` "Rated at least",
`.completedReviews`, `.daysSinceLastAssignmentDescription`,
`.activeReviewsDescription`, `.averageCompletion`), item labels
`reviewer.list.*` quoted in Rules 5–8 (`currentlyAssigned`, `warnOnAssign`,
`warnOnAssignUnlock` "Unlock", `reviewerSameInstitution`,
`assignedToLastRound`, `reassign` "Reassign", `neverAssigned`, `biography`,
`empty` "No reviewers found", filter
`showOnlyReviewersFromPreviousRound` "Assigned to Earlier Round"). Lock
roster (`warnOnAssignment`): all user ids with any stage assignment on the
submission + every manager/site-admin (comment: cannot guarantee anonymous
review); unlock is client-side per item (`isWarningBypassed`). Same-
institution badge: client-side affiliation string match against the
publication's author affiliations. Last-round list: assignments of round
N-1 with status complete/thanked. Author list aid: `submissionAuthorList`
labels, collapse guard `authorCount > 4` (AFFW-213/214). Interests roster
for the tag field and display: the site-wide interests vocabulary, served by
the interests lookup (API-048; mounted ojs+omp — OPS mounts only the generic
vocab controller, an install fact consistent with the absence paragraph).
Live-probed 2026-08-02 (OJS + OMP): the five filters and their strings as
quoted, each slider disabled until its per-filter enable button is pressed;
pagination past 30 entries (30 per page, "View additional pages"); expanded
entries omit the interests/notes/biography sections entirely when empty;
the author list bolds the first four names behind "Show All {N} Authors" /
"Show Less"; the same-institution badge fired on a live case-insensitive
affiliation match; round 2 hoisted the last-round reviewer to the top with
the notice and "Reassign" button. The locale string "Assigned to Earlier
Round" (`reviewer.list.showOnlyReviewersFromPreviousRound`) is wired to no
control — neither the Vue panel nor the PHP filter config references it, and
the live Filters sidebar shows exactly the five sliders; an orphaned string,
recorded here rather than in the register. ORCID display top-up probe
2026-08-07 (OJS; scratch journal, scratch reviewer with a DB-seeded `orcid`
user setting — no seeded reviewer carries an iD): with `orcidIsVerified`
unset, the entry rendered the iD as a new-tab link reading
"https://orcid.org/0000-0002-1825-0097 (unauthenticated)" — the
`orcid.unauthenticated` suffix appended by
`Identity::getOrcidDisplayValue()` — beside the outline (hollow) ORCID
logo (`OrcidUnauthenticated` icon); with `orcidIsVerified` set, the same
entry showed the bare iD URL, no suffix, beside the solid green logo
(`Orcid` icon). Both icons are decorative SVGs with no accessible name, so
the "(unauthenticated)" suffix is the only textual marker
(`SelectReviewerListItem.vue`: `item.orcid` → link, `item.orcidIsVerified`
→ icon, `item.orcidDisplayValue` → visible text). Test run 2026-09-13
(OJS and OMP, scenario 2, one run each): a never-assigned reviewer's entry
read the name, the completed count "0" and "Never assigned", with no
"active" text anywhere in it — `SelectReviewerListItem.vue` renders the
active badge only while `item.reviewsActive` is non-zero (`v-if=
"item.reviewsActive && canSelect"`), so "{N} active" is a conditional
badge, not a headline every entry shows; the earlier "0 active" reading
never appears. Neither suite asserts the badge either way. The count
filter's exclusion of never-assigned reviewers is finding A28 (note
f-a28). The list panel, its item and its PHP configuration are the same code here
and on the `main` that was driven. Driven 2026-09-28 (OJS and OMP, two runs each, browser and server
at UTC, 06:04–06:29; entries read in another journal's window and in the
assigning journal's own): a reviewer whose request was sent that morning
read "Yesterday" collapsed and "0" under "Days since last review assigned"
expanded (finding A36, note f-a36); one whose last review was backdated a
day read "Yesterday" and 1; two days, "2 days ago" and 2; a reviewer never
assigned "Never assigned", with no figure under "Days since last review
assigned". Live-probed 2026-12-29 (Rules 5–8; K2): "Search" without Enter, by
email address, affiliation and interest; each slider's first value; the
entries of assigned and locked reviewers, whose rating and interests are left
out by the code (`canSelect`), not looked at on screen; an Editor who is also
a reviewer, with no assignment on the submission, locked; the assigned entry's
look beside the others'; "Reassign" for a reviewer whose Round 1 row read
"Complete" and "Select Reviewer" for one still at "Review Submitted". Driven
2026-12-29 (Rule 8; OJS, one run; seeded reviews, the thank-you sent from the
row's "Thank Reviewer" window): in Round 2's "Add Reviewer" list the reviewer
whose Round 1 row read "Reviewer Thanked" stood at the top beside the one at
"Complete", both with the notice and "Reassign"; the one at "Review Submitted"
stood below a never-assigned reviewer, with no notice and "Select Reviewer".
The "Reviewer Thanked" case was not driven on OMP, whose list is built by the
same code.

<a id="fn-d"></a>
**d** — Add form shell: `ReviewerForm` (defaults: review method from context
`defaultReviewMode`, else double-anonymous; section review form via
`section->getReviewFormId()`); footer template `reviewerFormFooter.tpl`
(AFFW-634..641; labels quoted in Fields:
`stageParticipants.notify.chooseMessage`,
`editor.review.personalMessageToReviewer`, `editor.review.skipEmail`,
`editor.review.importantDates`(+`.notice`), `submission.task.responseDueDate`,
`editor.review.reviewDueDate`, `editor.submissionReview.restrictFiles`
"Files To Be Reviewed" / `.hide`, `.reviewType`,
`submission.reviewForm`, `editor.submission.noReviewerFilesSelected`
"No Files Selected"); file list = `LimitReviewFilesGridHandler` (GRID-026)
over the round's review-file stage. Selection validation
`editor.review.mustSelect` "You must select a reviewer"
(AdvancedSearchReviewerForm) is a server-side backstop only — live-probed
2026-08-02: the request form and its submit button stay hidden until a
reviewer is chosen, so the screen cannot trip the message. Selected-reviewer
sub-form `advancedSearchReviewerAssignmentForm.tpl` (AFFW-623/624; "Change"
link = `manager.reviewerSearch.change`; it renders
`#selectedReviewerName` alone). Execute path:
`EditorAction::addReviewer()` — duplicate-in-round and has-reviewer-role
checks (`_isValidReviewer`), assignment stamped notified/new, ticked files
granted per assignment (`ReviewFilesDAO::grant`), trivial notice
`notification.addedReviewer`/`.addedReviewerNoEmail`. Template roster:
REVIEW_REQUEST for everyone but a last-round reviewer ("Reassign"), who gets
REVIEW_REQUEST_SUBSEQUENT, both plus all their alternates, with no
access check; the `hasCustomTemplates = count > 1` chooser gate
is meant to hide the chooser with only one template, but the unconditional
subsequent-template append always satisfies it, so the chooser always
renders (finding A19, note f-a19). The empty-letter failure mode of the
same form is finding A18 (note f-a18). Files-warning wiring: the
change-driven show/hide of `noFilesWarning` exists only in the Edit
window's handler (`EditReviewFormHandler.js`); the Add window's handler
(`AdvancedReviewerSearchHandler.js`) has no reference to it — live-probed
2026-08-02 (claim check): untick-all in Add showed no warning and saved
(row created, zero grants), while the warning rendered in Add over a
zero-file round, and the Edit window showed/hid it reactively. Suggestion
entry: `reviewerSuggestionId` prefills
selection (search), or name/email/affiliation (create), or user (enroll) —
`getReviewerForm()`; approval side effect note m. Driven 2026-09-28 (OJS
and OMP, two runs each, on a journal with an active review form and on
one without): "Cancel" pressed with a reviewer selected closed the window
with no browser or window dialog and no request sent; the same drive
timed the request letter's fill (note f-a18). Driven 2026-10-15 (OJS, PKP's
default test dataset, the Journal editor, two runs): a reviewer searched
and picked with "Select Reviewer", nothing typed in the letter, then the
window's top-bar "Close" closed it at once, with no browser dialog, no
question and no notice. OMP was not driven (the searched reviewer was
already on the round); both apps run the same lib/pkp and ui-library
commits (`b17fadae59`, `47b565cb`) for this window. Kept script
`shared/playwright/checks/U27/H15/h15.js`, phase `rawkey`. Driven
2026-11-18 (OJS and OMP `main`, scratch contexts, the Journal Manager or
Press Manager and an assigned Section Editor or Series Editor, two runs
per app; kept script `shared/playwright/checks/U27/I18/i18.js`): with a
reviewer picked alone, the top "Close" closed the window with no dialog.
With a reviewer picked and "Review Due Date" moved by a calendar pick
from 2026-12-16 to 2026-12-28, "Close" raised the browser's own
`confirm()` with the text of `form.dataHasChanged`, as the Edit window's
"Close" does (note g); dismissed, the window stayed
open with 2026-12-28; accepted, it closed. "Cancel" after the same change
closed the window with no dialog. After each, the picked reviewer had no
row on the page or after a reload. Live-probed 2026-12-29 (Fields, Rules 8,
10, 11; K2): "Close" after each kind of change, and "Cancel" after each; the
choosers with added templates of both emails, per mode and role; the first
request's subject for a never-assigned, a declined and an unconfirmed reviewer,
a created and an enrolled one on Round 2, and for one added to a past Round 1.
The section's default form was stored in the database, not on the section's
window; nothing on a press sets one, by the code.

<a id="fn-e"></a>
**e** — `CreateReviewerForm`: validators quoted in Fields (username unique +
alphanumeric via `FormValidatorUsername`, email valid + unused, given name
required in site primary locale, family-name-needs-given-name custom check,
user group required); template `createReviewerForm.tpl` (AFFW-626..630;
"Suggest" button → username suggestion op; user-group select rendered only
with >1 reviewer group for the stage — `getUserGroupsByStage`; masthead
checkbox disabled+checked). Account creation: generated password
(`Validation::generatePassword()`), `mustChangePassword` set (the forced
change itself is *Sign-in & sessions*'), interests stored via the user-
interests repository, group joined with masthead flag on. Welcome mail
`ReviewerRegister` (MAIL-038, key REVIEWER_REGISTER) carrying the password;
reply-to = journal principal contact; skipped by `skipEmail`.
`EnrollExistingReviewerForm`: autocomplete op
`getUsersNotAssignedAsReviewers` (excludes holders of any reviewer group in
the context); validation: `FormValidator` required on `userId` and
`userGroupId` only; `isValidUserAndGroup` (user exists, has no reviewer
role, group is a reviewer group of this context) runs in `execute()`
after `(int)` casts and throws `invalid user or userGroup ID` (an
uncaught 500, A50) rather than refusing the form;
`GridHandler::noAutocompleteResults()` answers `[{label: 'No Matches',
value: ''}]`, and jQuery UI fills the empty value from the label, so
`AutocompleteHandler.itemSelected` writes "No Matches" into the hidden
`userId` (main and `stable-3_5_0` identical); template
`enrollExistingReviewerForm.tpl` (AFFW-631..633). Live-probed 2026-08-02
(OJS + OMP, plus a two-group OJS scratch journal): the create-mode group
select is hidden with one reviewer group and shown with two; the enroll
form is headed "Enroll an Existing User as Reviewer" and always renders the
group select; the "Appear on the masthead" checkbox was present, ticked and
disabled in both modes (since pkp/pkp-lib#13370's second part, merged
2026-10-23, it shows only while the masthead is based on enrollments and
reviewers are listed, both modes; walked on OJS and OMP, `main` and
stable-3_5_0, by that PR review); duplicate username/email refusals surface as toasts
(strings quoted in Fields); "Suggest" filled "petra" from the given name Petra alone;
the enroll autocomplete lists only users already enrolled in the context
and excludes holders of ANY of its reviewer groups — on an OMP internal
round, External Reviewers were excluded too; the empty-submit validation
message is the generic "This field is required." and clears on pick
(retired finding A14, note f-a14) — claim check 2026-08-02: an enroll
driven end-to-end on a scratch journal granted the role and produced a
"Request Sent" row. Same probe: the welcome mail carried
the username and generated password and first sign-in landed on the "Change
Password" screen; an enrolled user held the reviewer role permanently
afterwards (visible in the journal's users list). Live-probed
2026-10-23 (OJS and OMP `main`, OJS `stable-3_5_0`; PKP's default test
dataset, the Journal editor or Press editor, two runs per app and line;
note f-a50): the enroll form's frame as above, the select's one option
"Reviewer" on OJS and "External Reviewer" on OMP's External Review; an
empty "Add Reviewer" showed "This field is required." between the box
and its "Search By Name *" label, which the legacy form prints below the
field, with no request sent; a name typed and left unpicked was cleared
on blur and refused the same way; a user picked after the refusal
cleared the message and the add saved; with a name typed and unpicked,
the top "Close" asked the question quoted in Fields, and "OK"
closed the window (no Add Reviewer window left). The existing reviewer's
name ("Janssen") listed only "No Matches". Live-probed 2026-12-29 (Fields, Side
effects; K2): the refusals and notices, "Suggest", the interest typed in part
and in full, Enter in "Search By Name", the ways out of the enroll form, as
written. "Back to Search" was pressed in "Create New Reviewer" and seen in
"Enroll Existing User". The public "Editorial Masthead" did not name a reviewer
created or enrolled that day.

<a id="fn-f"></a>
**f** — Due dates: `HasReviewDueDate` trait — context
`numWeeksPerResponse`/`numWeeksPerReview`, fallbacks 3/4 weeks, both
end-of-day today-based. Validators: both dates required
(`editor.review.errorAddingReviewer`), review ≥ response
(`FormValidatorDateCompare`, message
`editor.review.errorAddingReviewer.dateValidationFailed` — "…must be equal
or greater than responde due date", typo as shipped, finding A45). The
refusal shows that message as a page notice (live-probed 2026-10-05, OJS
and OMP, `stable-3_5_0` ojs `c1cee76b95` / omp `9c5e24246`; finding A8,
the 2026-08-02 reading of a silent refusal, is retired; control: equal dates on the same path
succeed). The same pair guards the Edit and Resend windows (finding A46
for the Resend window's extra alert). Defaults live-probed 2026-08-02: each
date arrived as today + its own configured week count, independently (2/6
weeks on a scratch journal, 4/8 cross-check on the baseline; the 3/4-week
unset fallback was not exercised). That holds with the site's `time_zone`
at UTC or east of it; west of it, finding A62 (note f-a62). The pickers' wrong-format-input discard
and missing past-date guard are findings A16/A17 (notes f-a16, f-a17).
Live-probed 2026-12-29 (Rule 9, the due-date boxes; K3): 1 and 10 weeks set on
the screen, then emptied, proposed as such and as 3 and 4 weeks in all four
windows; the inverted, equal, past, impossible, short and emptied dates in each
window; the emptied "Edit" is finding A69.

<a id="fn-g"></a>
**g** — `EditReviewForm` (template `editReviewForm.tpl`, AFFW-642..644):
review-form select rendered only while `!getDateCompleted()`; execute
revokes all file grants then re-grants the ticked ones; a change to either
due date or the review method creates the reviewer task
NOTIFICATION_TYPE_REVIEW_ASSIGNMENT_UPDATED (NOTIF-048, task level; text
`notification.type.reviewAssignmentUpdated` "Review assignment updated.")
and sends `EditReviewNotify` (MAIL-026, key REVIEW_EDIT) with
`allowUnsubscribe`, suppressed when the reviewer blocked that notification
type's emails; changing only files or the form skips both. The mail is
built from the assignment as read again after the edit, so it carries the new
dates (finding A11, retired; same order in `EditReviewForm::execute()`
here); the email type is offered
neither on the profile's notification
settings nor on the unsubscribe page its footer links to (finding A12).
Seen on this
version 2026-12-28 (OJS, OMP): a changed date asked on the window's "Close"
and was dropped without a question on "Cancel" (note v4). On `main`, whose
form handler is the same, 2026-09-28 and 2026-09-29: the question is the
browser's own `confirm()` with `form.dataHasChanged` (`FormHandler`
`containerCloseHandler()`), after a retyped review due date or another
review type, never on an untouched form; dismissed, the window stayed open
with the change; accepted, it closed with no request and the old values
stood. The 2026-12-29 drives: notes v4 and v10.

<a id="fn-h"></a>
**h** — Manual reminder: Vue guard statuses RESPONSE_OVERDUE/REVIEW_OVERDUE
(AFFW-488); form `ReviewReminderForm` (template `reviewReminderForm.tpl`,
AFFW-646..648; the schedule readout branches on `getDateConfirmed()`; no
template chooser), mailable
`ReviewRemind` (MAIL-042, key REVIEW_REMIND), editor sender; stamps
`dateReminded`; success notice `notification.sentNotification`; event log
`submission.event.reviewer.reviewerReminded`. The window's message is filled
with the one-click URL variable masked, so editors never see a live
reviewer link. Automatic
reminders: scheduled task
`PKP\task\ReviewReminder` (JOB-054, owned by *Review setup & review forms* —
clock thresholds `numDaysBefore/AfterReviewResponseReminderDue`,
`numDaysBefore/AfterReviewSubmitReminderDue`) dispatches one queued job per
due assignment — `PKP\jobs\email\ReviewReminder` (JOB-012) sending
`ReviewResponseRemindAuto` (MAIL-046, key REVIEW_RESPONSE_OVERDUE_AUTO) or
`ReviewRemindAuto` (MAIL-043, key REVIEW_REMIND_AUTO) from the journal's
principal contact, with one-click link when enabled; stamps
`dateReminded` + `reminderWasAutomatic`, email-logged and event-logged
(`reviewerRemindedAuto`). A reviewer response resets both reminder fields
(`ReviewerAction::confirmReview`), re-arming the automatic clock for the
next phase — the reset that also erases the History "Reminder" line,
observed live (finding A15, note f-a15). Live-probed 2026-08-02 (OJS + OMP; claim check re-drove
the manual path as a Section Editor — the overdue row's Actions button
reads "Send Reminder" and a "Request Sent" row's menu offers no reminder
entry): window title
"Review Reminder"; the "Review Schedule" readouts as in Fields ("Editor's
Request" · "Response Due Date" · "Review Due Date", the response field
giving way to "Review Acceptance Date" once confirmed); toast "Notification
sent."; reminder subject "A reminder to please complete your review". The driven
runs are of `main`, the form's fields the same here but for the chooser.
One-click access (scratch journal): the request email carried a keyed
invitation URL that landed a fresh logged-out browser authenticated on the
reviewer request page; the sent reminder resolved the preview's placeholder
to a fresh keyed URL of its own (new id and key); edit-change notices
carried plain links even with one-click on. Live-probed 2026-12-29 (Rule 13,
Side effects, Settings; K3): the "Before Due Date" automatic reminders of both
kinds, by running the scheduled task: subjects, sender, History line, log line
and, with one-click access on, their sign-in-free link; no send where no
day-offset is set. The resend's email and the change notice carried the plain
address, which asked a signed-out reviewer to log in. The doubled "to" of the
log line is in this version's locale file.

<a id="fn-i"></a>
**i** — The review window is a legacy form in a Vue side window. Server:
`PKPReviewerGridHandler::readReview()` (fetch, and the viewed mark) and
`reviewRead()` ("Confirm"); template lib/pkp
`templates/controllers/grid/users/reviewer/readReview.tpl`, wrapped by each
app's template of the same name: OJS adds
`reviewer/review/reviewerRecommendations.tpl` with
`reviewer.article.selectRecommendation.byEditor` "Set or adjust the reviewer
recommendation." and `required=false` (AFFW-664) and attaches
`AjaxFormHandler`; OMP adds nothing (AFFW-665) and attaches
`ReadReviewHandler`, which refuses the submit while the review is not
completed and the files list is empty (`#noFilesWarning`,
`editor.review.noReviewFilesUploaded` "No Files Uploaded" /
`.details` "You have not uploaded any review files."). Heading and download
menu: ui-library `ReviewerManagerReadReviewModal.vue`. Content of a completed
review: `reviewer.submission.competingInterests` only when the statement is
not empty; `common.completed.date`; `submission.recommendation`; then
`reviewer/review/reviewFormResponse.tpl` when the assignment has a review
form, else each comment under `submission.comments.canShareWithAuthor` /
`.cannotShareWithAuthor` ("For editor" in OJS's locale, "For editor only" in
lib/pkp's, which OMP uses). Not completed: one of `common.confirmed.date`,
`.reminded.date`, `.notified.date`, `.assigned.date`, the first that is set
in that order. Files: `EditorReviewAttachmentsGridHandler` over
`ReviewerReviewAttachmentGridDataProvider`. "Confirm" (`common.confirm`)
stores the rating or clears it, sets the considered flag and
`dateConsidered`, on a review not completed `dateConfirmed` and
`dateCompleted` too, deletes the reviewer's "Review pending." task
(NOTIF-019), and runs `SendReviewToOrcid`; its log line depends on the
assignment as read before the save (note v24). OJS's override
first compares the posted `recommendation` with the stored one and, when it
is not empty and differs, sets it and logs
`log.review.reviewRecommendationSetByProxy`. Downloads (Rule 15):
`editor.review.download`, `editor.review.authorOnly`,
`editor.review.allSections`, each with "(PDF)" and "(XML)" →
`reviews/{submission}/{review}/export-pdf` or `export-xml` with
`authorFriendly`, then `exports/{file}` (`PKPReviewController`); the PDF's
layout is `reviewDownload.tpl` (AFFW-668). Author-friendly variants print
"Reviewer: {letter}" and skip the editor-only comments and the questions
whose element is not `getIncluded()`. No window changes the reviewer's own
words: no operation of the handler stores comments, form answers or a
competing-interests statement. Seen on this version 2026-12-28 (OJS, OMP):
the two titles and "Confirm" on a completed and on an unanswered request,
*Submissions dashboard* note v11. The 2026-12-29 drives: notes v12 to v24.
Rule 23, live-probed 2026-12-29 (K4) with a stand-in answering for ORCID:
deposits from the entry before and after "Confirm", from "Confirm" itself, and
an update at the second; nothing sent on the public API, with ORCID off, or on a
press; Section Editor, Guest Editor and Funding Coordinator refused.

<a id="fn-j"></a>
**j** — `ThankReviewerForm` (template `thankReviewerForm.tpl`, AFFW-645):
mailable `ReviewAcknowledgement` (MAIL-034, key REVIEW_ACK), stamps
`dateAcknowledged` (status → Thanked), notices
`notification.reviewerThankedEmail` / `notification.reviewAcknowledged`
(skip variant). Revert: confirm dialog (AFFW-490/506; title
`editor.review.unconsiderReview` "Unconsider this Review", body
`…unconsiderReviewText`) → op `unconsiderReview` sets considered =
UNCONSIDERED (status falls back to Received, or Viewed when previously
thanked — `getStatus()` branch), logs `log.review.reviewUnconsidered`;
review content and note history untouched (handler comment). Live-probed
2026-08-02 (OJS): revert returned a "Complete" row to "Review Submitted"
and a "Reviewer Thanked" row to "Review Viewed", with no toast either way;
both thank notices verbatim, and the thank-you-mail / suppressed-mail
controls both passed. Claim check 2026-08-02: the same journey re-driven as
a Section Editor on OJS and on the OMP twin — both revert directions
identical; the OMP thank mail "Thank you for your review" arrived under the
acting editor's name. A second completion of the reverted, previously thanked row lands
straight on "Reviewer Thanked": `dateAcknowledged` is never cleared
(finding A27, note f-a27). The driven runs are of `main`; `ThankReviewerForm`,
`unconsiderReview()` and `getStatus()` are the same here. The 2026-12-29
drives: note v22.

<a id="fn-k"></a>
**k** — Unassign and cancel: one form, `UnassignReviewerForm` over
`ReviewerNotifyActionForm` (template `unassignReviewerForm.tpl`, AFFW-649/650;
operations `unassignReviewer`, `updateUnassignReviewer`). Its submit label
reads `editor.review.cancelReviewer` when `dateConfirmed` is set, else
`editor.review.unassignReviewer`. On submit: no response → the assignment is
deleted; answered → flagged cancelled with a date. Either way the reviewer's
task (NOTIF-019) is deleted and the notice mail goes unless skipped, mailable
`ReviewerUnassign` (MAIL-041) with key REVIEW_CANCEL, whose subject is
"Request for Review Cancelled" in both apps; notices
`notification.removedReviewer` / `.cancelledReviewer`; log
`log.review.reviewCleared` for both. None of the reviewer windows but "Add
Reviewer" offers a template chooser. The form touches no discussion (note
v25). Reinstate: `ReinstateReviewerForm`
(AFFW-651) clears the cancelled flags, mail `ReviewerReinstate` (MAIL-039,
key REVIEW_REINSTATE), notice `notification.reinstatedReviewer`, log
`log.review.reviewReinstated`. Resend: `ResendRequestReviewerForm`
(AFFW-652; live-probed 2026-08-02 on a distinct-interval journal: each
picker arrives preset from its own interval, as at add time — the
once-recorded collapse is retired finding A9, note f-a9) clears declined,
sets
`requestResent`, nulls `dateConfirmed`, sets both dates; mail
`ReviewerResendRequest` (MAIL-040, key REVIEW_RESEND_REQUEST), notice
`notification.reviewerResendRequest`; status REQUEST_RESEND until the next
response; event log `log.review.reviewerResendRequest`.
Log Response: side modal `WorkflowLogResponseModal.vue` (VUE-067,
AFFW-501/505) posting the log-response form (radio labels quoted in Fields
from `editor.review.logResponse.form.*`) to the reviews API `confirmReview`
op (API-032 rider) → `ReviewerAction::confirmReview` — acts only while
`dateConfirmed` is null; stamps the response, resets reminder bookkeeping,
sends the editor-side response acknowledgement mails owned by the
*Reviewer's review* feature, declines also void the one-click invitation.
Vue action guard `!reviewAssignment.dateConfirmed` (AFFW-501). Live-probed
2026-08-02 (OJS, OMP where noted): notices as quoted; after a resend the
row's menu again offered "Unassign Reviewer" and "Log Response"; the
unassigned reviewer's own dashboard lost the assignment (before/after, both
apps). Log
Response (both apps): accept → "Request Accepted", decline → "Request
Declined", no mail to the reviewer, and the assigned editors received the
same response mails a real reviewer click sends, From set to the reviewer's
address. The driven
runs of this note are of `main`; the resend, reinstate and response code is
the same here. Live-probed 2026-12-29 (Fields, Rules 17–20, Side effects; K1,
K3, K6): the windows, notices, log lines and emails as written; the reinstate's
log line; a reinstated row in the five states its dates imply.

<a id="fn-l"></a>
**l** — Email: `EmailReviewerForm` (template `emailReviewerForm.tpl`,
AFFW-653; subject/body validators `email.subjectRequired`/
`email.bodyRequired`, but live-probed 2026-08-02 on OJS and OMP only the
subject's error renders — as "This field is required." — and a subject-only
submit sends with an empty body, finding A13; "To" shows the reviewer's
name — the earlier username reading came from throwaway accounts whose name
equals their username (claim check 2026-08-02, seeded "Paul Reviewer");
submit button "Send Email"), plain mailable from/reply-to the acting
editor, email-logged. History: op `reviewHistory` → `workflow/reviewHistory.tpl`
(AFFW-498/708) listing the dated milestones quoted in Rule 21, sorted by
date, blanks skipped. Label keys: `common.assigned`,
`common.notified`, `common.reminder`, `common.confirm` or `common.declined`,
`common.completed` (`dateCompleted`), `common.acknowledged`
(`dateAcknowledged`), shown "{date} {label}" with the date in bold. Gossip: op guarded by
`Repo::user()->canCurrentUserGossip()` — viewer must hold manager, site
admin or sub-editor in the context, target must hold a reviewer role, never
self; assistants additionally lack the op in the role map (note a); form
`ReviewerGossipForm` (template `reviewerGossipForm.tpl`, AFFW-654) reads and
writes the user-level gossip field (finding A4). Login As: row entry on
`canLoginAs` (AFFW row action; the flag and flow are
[→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate));
confirm text `grid.user.confirmLogInAs`. Live-probed 2026-08-02 (OJS +
OMP): History opens as a side modal titled "History"; milestones observed
verbatim "Assigned · Notified · Confirm · Completed · Acknowledged", dated
"YYYY-MM-DD hh:mm AM/PM", blanks omitted (the bare-verb "Confirm" is as
shipped). The row-menu entry is labeled "Editorial Notes" — the internal
name "gossip" never appears on screen; the window's guidance text is quoted
in Fields, and a note written on one submission was read back verbatim from
another (finding A4). The
assignment has one reminder date, which the manual and the automatic
reminder each set to the current date, so the one "Reminder" line carries the
latest. Live-probed 2026-12-29 (Actors rows 8, 9; Fields; Rule 22; K1, K6): who
is offered "Editorial Notes" and "Login As"; no notice after "Send Email" or a
saved note; the note read and overwritten from another submission, and on none
of the reviewer's own pages.

<a id="fn-m"></a>
**m** — Add-reviewer side effects: task NOTIFICATION_TYPE_REVIEW_ASSIGNMENT
(NOTIF-019, task level, text `notification.type.reviewAssignment` "Review
pending.", linking to the reviewer's submission page); request mail
`ReviewRequest` (MAIL-044, key REVIEW_REQUEST), or for a "Reassign" reviewer
`ReviewRequestSubsequent` (MAIL-045, key REVIEW_REQUEST_SUBSEQUENT), sender
= acting editor, body = the edited personal message; with
`reviewerAccessKeysEnabled` a `ReviewerAccessInvite` invitation is created
and its one-click URL substituted into the mail (invitation lifecycle
[→ user invitations](U06-user-invitations.md#invitation-states); the landing is
the *Reviewer's review* feature). Event log `log.review.reviewerAssigned`;
email log records the request (the request/subsequent event-type switch
compares the round number against an unrelated status constant that happens
to equal 1 — behaviorally correct today, footnote-only). Suggestion
approval: after any successful add, a pending suggestion matching the
reviewer's email (or the one the window was opened from) is marked approved
with reviewer attached — the panel is the *Reviewer suggestions* feature.
Live-probed 2026-08-02 (OJS + OMP): success notices verbatim, skip-email
suppressed the mail (positive and negative controls), sender = the acting
editor; request subjects "Invitation to review" (OJS) / "Manuscript Review
Request" (OMP), and "Request to review a revised submission" with the
reconsider wording for the subsequent-round template. Claim check
2026-08-02: a UI-added reviewer's own Tasks list showed "Review pending."
with the submission title (OMP). Test run 2026-09-12 (OJS and OMP, scenario 1): the skip-email notice
reads the full sentence "{name} was assigned to review this submission and
was not sent an email notification." (`notification.addedReviewerNoEmail`);
the shorter quote the spec once carried never appears. Live-probed 2026-12-29
(Side effects; K2): notices, task, sender, one-click link and log line as
written; a matching suggestion approved in all three modes, an unrelated add
approving nothing.

<a id="fn-n"></a>
**n** — Settings inventory (config surfaces owned elsewhere): context data
`defaultReviewMode`, `numWeeksPerResponse`, `numWeeksPerReview`,
`numDaysBefore/AfterReviewResponseReminderDue`,
`numDaysBefore/AfterReviewSubmitReminderDue`, `reviewerAccessKeysEnabled`,
review forms + section default
(`section.reviewFormId`), `reviewerSuggestionEnabled`, `competingInterests`
(the "Competing Interests" policy text; empty at install, seed-facts.md).
Site configuration: `[general] time_zone` in `config.inc.php`, which
`PKPApplication::initializeTimeZone()` applies (note f-a62). Live-probed
2026-12-29 (K2, K3): each setting at both ends.

<a id="fn-o"></a>
**o** — OMP parameterization: `APP\controllers\grid\users\reviewer\
ReviewerGridHandler` (omp) is an empty subclass (GRID-098);
`workflowConfigEditorialOMP.js` mounts ReviewerManager on the internal stage
(no `recommendations` prop) and inherits the OJS external-review block
through the config deep-merge. Stage split: reviewer groups are fetched per
stage (`getUserGroupsByStage`), and the seeded press assigns the Internal
Reviewer group to Internal Review and External Reviewer to External Review;
file grants use the internal-review file stage on the internal stage. The
recommendation absence: OMP's `readReview.tpl` captures nothing where OJS's
includes the select (note i), and a press's reviewer form asks for none, so
the assignment never carries one (note f-omp1).
Live-probed 2026-08-02: the stage split held for the searched roster —
positive and negative name searches on both stages, and the underlying
reviewers listing filtered per stage — while the window's opening list
showed both groups on either stage (finding OMP2, note f-omp2); the OMP
read-review window rendered no recommendation control. Live-probed 2026-12-29
(K1, K2): the same on both stages; past the first page, note f-omp2.

<a id="fn-p"></a>
**p** — OPS absence, install facts: the preprint server's stage roster is
Production only and it seeds no reviewer user groups (glossary roles table:
no reviewer keys in the OPS group roster); no workflow config block mounts a
ReviewerManager; the OPS `vocabs` API entry point mounts only the generic
vocabulary controller, not the reviewer-interests one (API-048). The
review-stage absence itself is owned by *Review stage & rounds* (its
scenario 14); scenario 15 here probes only the reviewer-specific surfaces.
Live-probed 2026-08-02: no Reviewers panel anywhere on a preprint's
workflow (stage tree: Production only), no Reviewer role in the Roles list,
a "Reviewer" role filter returning zero users, with Production's own
controls rendering as the positive control. One install nuance: the generic
"Create New Role" permission-level list still offers "Reviewer" — an
application-level enum; no reviewer group is seeded and none is reachable.
Live-probed 2026-12-29 (OPS; K1, K6): the same, as manager, Moderator and
Author, and "Manage Emails" lists 18 templates, none for a reviewer.

<a id="fn-s"></a>
**s** — Scenario seeding. The seeded journal or press is `publicknowledge`;
roster accounts sign in with the username doubled as the password:
`editor.diana` is the Editor, `manager.maya` the Journal Manager,
`assistant.rita` the Funding Coordinator, `author.alex` the Author, and
`reviewer.julia`, `reviewer.paul`, `reviewer.amara` and `reviewer.adam` the
Reviewers (OMP splits julia/paul as External and amara/adam as Internal
Reviewers). Submissions are scratch, built through `POST scenarios/submission`
(scenarios.md) with `decisions: ['sendExternalReview']` (OMP:
`['skipInternalReview']` with `reviewRounds[].stage: 'external'`) for a
submission in Round 1 and `reviewRounds[].reviewers[]` for the reviewer state
(`invited`, `accepted`, `declined`, `completed`). Review files are uploaded
through the round's Files for Review panel first, or seeded with
`reviewRounds[].files[]`. A reviewer named in the seed cannot be selected in
"Add Reviewer" again, so a scenario that adds through the screen keeps a spare
reviewer out of the seed. Scratch journals come from `POST scenarios/context`
with throwaway `users[]` (role keys `manager`, `editor`, `sectionEditor`,
`author`, `externalReviewer`); the mail catcher is Mailpit, read by the
recipient's address and, for a roster reviewer, scoped by the scratch
submission's title. Overdue rows are produced with a passed due date rather
than waited for. A review with the editor-only comment, a file, a declared
interest, answers on a form or a draft is made on the reviewer's own screens,
because no seed key builds one: `completed` with `comments` carries the "For
author and editor" block alone.

Per scenario:

- 1: a scratch journal (OMP: press) with a throwaway `editor` (OMP: a
  throwaway `manager`), an `author` who submits, and two throwaway
  `externalReviewer` accounts, both kept out of the round's seed and added on
  screen; the add's notices are read by an account no other test signs in as,
  and the second reviewer's mailbox, which must hold no request, is that
  test's alone. The acting account manages the journal and the two reviewers
  hold roles in it alone, so their rows offer "Login As" ([→ who may
  impersonate whom](U01-login-and-sessions.md#who-may-impersonate)), and no
  account on the test install holds an authenticated ORCID iD (note f-a1), so
  no row offers "Send Review To ORCID".
- 2: a scratch journal with a throwaway `manager`, an `author` with
  `affiliation: 'Harbour University'`, a user holding
  `['externalReviewer', 'manager']`, one `externalReviewer` seeded `invited`
  and one `declined`, and thirty more throwaway `externalReviewer` accounts
  never assigned, one of them with the author's `affiliation`, so the opening
  list pages.
- 3: a scratch journal; the fresh address is a throwaway mailbox never used
  before. The created account stays on the install, so "pfresh" is free only
  once: a suite types a family name of its own and expects "p" and that name
  in small letters, and an interest word of its own in place of "limnology".
- 4: a scratch journal with a throwaway `author` to enroll and an
  `externalReviewer` for the control.
- 5: a scratch journal (OMP: press) with a throwaway `editor` (OMP: a
  throwaway `manager`), an `author` who submits, and a throwaway
  `externalReviewer` kept out of the round's seed; no file is seeded or
  uploaded. The inverted-date refusal's notice is a form-error notice the app
  hands to whichever of the signed-in account's pages loads next, so on the
  seeded journal a parallel test signed in as the same roster editor can take
  it before the scenario looks.
- 6: a scratch journal with `review: {reviewerAccessKeysEnabled: true}`,
  `reviewForms[]` holding one active form, and a throwaway `externalReviewer`
  seeded `invited` without a form; the round's two files are seeded with
  `reviewRounds[].files[]`, which gives both to the seeded reviewer as "Add
  Reviewer" does. Files uploaded to the round after the request stand unticked
  in the row's "Edit" window (test run 2026-12-29, OJS), so a suite that
  uploads them there ticks both and saves before the "Close" bullets. The
  files are read on the reviewer's step 1, which lists them before any answer
  while "Restrict File Access" is off, the scratch journal's install default
  (seed-facts.md; *Reviewer's review*, its Rule 7).
- 7: a scratch journal with three throwaway reviewers, two seeded `invited`
  and one `accepted`; one invited reviewer is given a past response date
  through the Edit window (the screen's only route to backdating, finding
  A17), and the accepted one past response and review dates the same way.
- 8: a roster reviewer seeded `invited`. The acting account is `editor.diana`
  or `manager.maya`, never a Section Editor, whom "Log Response" refuses (Rule
  20).
- 9: a scratch journal with `reviewForms[]` holding one active form, a
  throwaway reviewer seeded `accepted` who submits the review on their own
  screen with both comment blocks, and a second throwaway reviewer seeded
  `invited` without a review form.
- 10: a scratch journal with `reviewForms[]` holding one active form of three
  `elements[]`: a `smalltextfield` with `required: true` and a `description`,
  a `smalltextfield` with `included: false`, and a `radiobuttons` with
  `options`. Two throwaway `externalReviewer` accounts are seeded `accepted`,
  each submitting the review on their own screen: the first without a review
  form, with both comment blocks and "reviewer-report.pdf" under "Reviewer
  Files" on step 3, the second with `reviewForm` naming the form. A third is
  seeded `invited` with the same `reviewForm`. The Editor holds the role
  `editor` or `manager`, the two the downloads work for (Rule 15).
- 11: a scratch journal with two throwaway reviewers, one seeded `invited`,
  the other `accepted`.
- 12: a scratch journal (OMP: press) with
  `review: {reviewerAccessKeysEnabled: true}`, a throwaway `manager`, an
  `author` who submits, and a throwaway `externalReviewer` seeded `declined`;
  the refusal's and the resend's notices are read by an account no other test
  signs in as (as in 5), and the submission's number in the activity log's
  line is the seeded submission's id.
- 13: a monograph seeded `decisions: ['sendInternalReview']` with
  `reviewRounds[].stage: 'internal'`; "Send to External Review" recorded on
  screen.
- 14: two reviewers seeded `completed`, each with a `recommendation`;
  "Confirm" is pressed for the first on screen. The press control runs on a
  monograph with a `completed` reviewer.
- 15: any seeded preprint.
- 16: a scratch journal (OMP: press) with a throwaway `editor` (OMP:
  `manager`), an `author` and an `externalReviewer` seeded `accepted`, who
  submits the review on their own screen with both comment blocks, the first
  of several paragraphs, and {OJS} "Accept Submission".
- 17: `author.alex` submits, `reviewer.julia` seeded `invited`.
- 18: `assistant.rita` assigned through `participants[]` as `funding`,
  `reviewer.julia` seeded `invited`, `reviewer.paul` kept out of the seed as
  the second Reviewer the Coordinator adds from the opening list; the second
  submission, `assistant.rita` assigned the same way, holds `reviewer.julia`
  seeded `declined` and `reviewer.paul` seeded `accepted` and then cancelled
  through `editor.diana`'s "Cancel Reviewer" on screen before the Coordinator
  signs in (no scenario key seeds a cancelled assignment, scenarios.md).
- 19: two roster reviewers seeded `completed` on Round 1, the first with
  `confirmed: true`, and "Create New Review Round" recorded on screen (the
  wizard belongs to *Review stage & rounds*); a third roster reviewer is the
  never-assigned control. On a press the External pool of the roster holds two
  reviewers, so the control there needs a throwaway one or a scratch press.
- 20: a scratch journal created with the `review` passthrough
  (`numWeeksPerResponse: 1`, `numWeeksPerReview: 2`,
  `defaultReviewMode: 'open'`; scenarios.md "Configuring a scratch context")
  and a throwaway `externalReviewer` kept out of the round's seed; the control
  is a scratch submission on `publicknowledge` with a spare roster reviewer,
  the seeded journal being at the install defaults (seed-facts.md: both
  deadlines 4 weeks, "Anonymous Reviewer/Anonymous Author").
- 21: a scratch journal (OMP: press) created with the `review` passthrough
  setting `competingInterests` to a policy text and `reviewForms[]` holding
  one active form of two `smalltextfield` elements, and six throwaway
  `externalReviewer` accounts. The first is seeded `completed`, which records
  the "I do not have any competing interests" answer. The other five are
  seeded `invited`, the sixth with `reviewForm` naming the form; the fourth,
  the fifth and the sixth sign in, accept on step 1 and fill step 3 as the
  scenario's given says (the wizard is *Reviewer's review*; no scenario key
  seeds a draft or a declared statement). The policy is emptied on screen in
  "Reviewer Guidance" (the screen is *Review setup & review forms*).
- 22: a scratch journal with a throwaway `manager`, an `author`, a user
  holding `['sectionEditor', 'externalReviewer']`, assigned through
  `participants[]` as `sectionEditor` and seeded `accepted` in the round, and
  a second `externalReviewer` seeded `invited`; the review type is the install
  default.

<a id="fn-a1"></a>
**f-a1** — `useReviewerManagerConfig.js::getItemActions`: the guard reads
`reviewAssignment.reviewerHasOrcid && pkp.const.
REVIEW_ASSIGNMENT_STATUS_COMPLETE` — the second operand is the constant
itself (truthy, value 8), not a comparison with `statusId`, so only the
ORCID half gates. `reviewerHasOrcid` requires `orcidIsVerified` on the
reviewer account (note a). Live-probed 2026-12-29 (K4): the entry offered at
"Request Sent", "Request Accepted", "Request Declined", "Request Cancelled",
"Review Submitted", "Complete" and "Reviewer Thanked", absent for an unverified
iD and for none; pressed in the four states without a review, nothing sent and
nothing said; with a stand-in answering for ORCID, the deposit of a submitted
review arrived (note i).
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Issue report: [pkp-e2e#684](https://github.com/pkp/e2e/issues/684) ([docs/issues/U27-A1-send-review-to-orcid-offered-before-complete.md](../../../../docs/issues/U27-A1-send-review-to-orcid-offered-before-complete.md)).

<a id="fn-a2"></a>
**f-a2** — `getCellStatusItems`, case REQUEST_RESEND: `message:
t('editor.review.responseDue', {date: formatShortDate(reviewAssignment.
dateDue)})` — the label key is response-due, the value passed is `dateDue`
(the review deadline); every other state pairs the label with its own date.
Live-confirmed 2026-08-02 (OJS): with response due 2026-08-20 and review
due 2026-09-10 set in the Resend window, the resent row's cell read
"Response due: 2026-09-10". Re-driven in the claim check (2026-08-02, as a
Section Editor) with a second distinct pair — response +10 days / review
+20 days — and the cell again printed the review date under the
response-due label.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K1): response due in two weeks, review in six, the row reading
the six-week date. The automatic response reminder's count from the response
deadline comes from `ReviewReminder` alone: reminders were seen on first
requests only.
Issue report: [pkp-e2e#681](https://github.com/pkp/e2e/issues/681) ([docs/issues/U27-A2-request-resent-row-shows-review-deadline.md](../../../../docs/issues/U27-A2-request-resent-row-shows-review-deadline.md)).

<a id="fn-a3"></a>
**f-a3** — Disproof live-probed 2026-08-02 (claim check, OJS): a throwaway
account holding ONLY the site-level administrator group opened the workflow
URL and was refused with the Error dialog "The current role does not have
access to this operation." — no Workflow heading rendered; positive
control: the same account rendered the full Administration page.
Methodology note, worth keeping: the seeded `admin` account is enrolled as
Journal Manager in every journal of this install (its user-group rows
include each journal's manager group), so the earlier "site admin was
offered both links and completed an add" observations — made with `admin` —
were observations of a Journal Manager. The handler's role map does admit
ROLE_ID_SITE_ADMIN to `createReviewer`/`enrollReviewer`, but the
stage-access policy stops a role-less site admin before any panel op is
reachable.
The stage-access gate is the *Workflow screen & stage access* feature's.

<a id="fn-a4"></a>
**f-a4** — `ReviewerGossipForm::execute()` writes `User::setGossip()` — a
field of the user record, no submission or assignment key. The reviewer
search list serves the same field per user (`gossipLabel`, note c), which is
also why the search shows it identically everywhere. Live-probed 2026-08-02
(OJS): a note saved on one submission's row was read back verbatim from
another submission's row for the same reviewer, and read-only in the search
expander; the window's guidance text is quoted in the entry and was
re-observed verbatim as a Section Editor in the claim check (2026-08-02;
the cross-submission overwrite was not re-driven).
Live-probed 2026-12-29 (K6): a note read and overwritten from another
submission by another editor; with the window open for two editors at once, the
last save alone was kept. Whether one shared note per reviewer is intended was
raised in public: pkp/pkp-lib#3658 (closed as outdated, 2022) and
pkp/pkp-lib#9456 (an open feature request).

<a id="fn-a7"></a>
**f-a7** — Live-probed 2026-08-02 (OJS + OMP): every fresh invitation's
status cell rendered the title alone; the response due date was set and
visible in the Edit window. The code holds the
`editor.review.responseDue` sub-line for this cell (note b); the live cell never
shows it.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K1): the same, "Edit" showing both dates.
Issue report: [pkp-e2e#680](https://github.com/pkp/e2e/issues/680) ([docs/issues/U27-A7-request-sent-row-no-response-due.md](../../../../docs/issues/U27-A7-request-sent-row-no-response-due.md)).

<a id="fn-a9"></a>
**f-a9** — Disproof live-probed 2026-08-02 (claim check; OJS scratch
journal with intervals set to 2/6 weeks): the Resend pickers arrived preset
response +2 weeks and review +6 weeks — each from its own interval, exactly
as a new request's (note f). Code agrees: `ResendRequestReviewerForm` takes
its defaults from the same due-dates trait as the Add form. Recorded so the
entry doesn't come back: the original observation ran where the two
intervals were equal, making "both preset to the response interval"
indistinguishable from correct behavior.

<a id="fn-a12"></a>
**f-a12** — Live-probed 2026-08-02 (OJS; shared forms): the
assignment-changed email type appears neither in the profile's notification
settings roster nor on the unsubscribe page the email's footer links to.
Re-driven in the claim check (2026-08-02) by fetching the actual
unsubscribe link out of a live change notice: the page lists eleven email
types (issues, submissions, discussions, announcements, tasks, statistics)
— the changed-assignment type absent. The suppression guard itself: note g.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K3): "You have been unsubscribed", and the next change was mailed.
Issue report: [pkp-e2e#699](https://github.com/pkp/e2e/issues/699) ([docs/issues/U27-A12-review-change-email-unsubscribe-ignored.md](../../../../docs/issues/U27-A12-review-change-email-unsubscribe-ignored.md)).

<a id="fn-a13"></a>
**f-a13** — Live-probed 2026-08-02 (OJS + OMP; the OMP subject-only send
was the claim check's, delivered with an empty body): a subject-only submit
delivered a
mail with an empty body on both apps; a both-empty submit showed "This
field is
required." under Subject only — the body's error node never renders
(note l).
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K6): the same on both apps, twice a run, the blank emails
missing from the activity log's email lines.
Issue report: [pkp-e2e#728](https://github.com/pkp/e2e/issues/728) ([docs/issues/U27-A13-email-reviewer-sends-empty-body.md](../../../../docs/issues/U27-A13-email-reviewer-sends-empty-body.md)).

<a id="fn-a14"></a>
**f-a14** — Disproof live-probed 2026-08-02 (claim check; OJS, the sequence
driven in both orders): zero "This field is required." messages before or
after picking a user; submitting with the field empty produced the generic
message, picking a user then cleared it, and the subsequent submit
succeeded (row "Request Sent"). The earlier observation's screen state
matches the empty-submit-then-pick order — the post-submit message was read
as a post-pick one.

<a id="fn-a15"></a>
**f-a15** — Settled 2026-08-02 (claim check, OJS; the entry's own recipe
run exactly): reminder sent → History read "Assigned / Notified / Reminder"
(the stamp verbatim "2026-08-02 01:53 PM Reminder" on the same-day probe);
an acceptance logged on the same row → History read "Assigned / Notified /
Confirm" — the Reminder milestone gone and the reminder stamp cleared.
The two earlier conflicting observations are both explained: one read
History before the response, one after. Mechanism: the response path resets
both reminder fields (note h), erasing the line.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K3): an acceptance and a decline each clear the line and the
Review Report's "Date Reminded", after a manual and an automatic reminder.
Issue report: [pkp-e2e#682](https://github.com/pkp/e2e/issues/682) ([docs/issues/U27-A15-reviewer-response-erases-reminder-history.md](../../../../docs/issues/U27-A15-reviewer-response-erases-reminder-history.md)).

<a id="fn-a16"></a>
**f-a16** — Rescoped by the claim check, live-probed 2026-08-02 (OJS + OMP;
the Add, Edit and Resend windows share the picker widget): a date typed in
the field's own Y-m-d format synced to the hidden field while typing,
survived save and reopen, and appeared in downstream mails (typed
2026-10-11, end-to-end); input in another format — typed 10/20/2026 — left
the visible field showing "10202026" while the hidden field silently kept
the prior value, which was what the form submitted. The earlier
"calendar picks only" reading was over-broad; the wrong-format half of the
symptom stands. Re-driven 2026-09-28 (Edit window; OJS and OMP, two runs
each; the Editor and an assigned Section or Series Editor): a date typed
from the keyboard as YYYY-MM-DD saved, read back on the row ("Review due:
{date}") and in "Edit" on the same page and after a reload, and reached
the change notice ("*Submit Review By:* {date}"); typed as MM/DD/YYYY it
showed "11122026" and kept the old date (the save answered 200, nothing
sent). A date set with a script's `fill()` behaves like the wrong format,
which is how an earlier "typed dates are not saved" reading arose.
Walked 2026-10-01 (OJS and OMP, `main` and `stable-3_5_0`, `dbarnes` on
Julie Janssen's row of the dataset's submission 12, on OMP 17, both dates
2026-10-30): "2030-02-30" typed key by key into the Edit window's "Review
Due Date" and "OK" closed the window with no message (the save answered
200); "Edit" opened again read 2030-02-03, "Response Due Date" unchanged.
On `main` (OJS and OMP) the reviewer's change notice ("Your review
assignment has been changed for {journal}") read "Submit Review By:
2030-02-03"; the walk on `stable-3_5_0` did not read the mail. The hidden
field holds the last text that read as a date while the keys were typed
(jQuery UI's `_doKeyUp` updates the `altField` only on a parse), and
`FormHandler.prototype.submitHandler_` checks only an emptied box.
Live-probed 2026-12-29 (K3): "2030-02-30" in "Review Due Date" of all three
windows; "2027-01-32" in "Response Due Date" of "Add Reviewer" and "Edit", not
tried in the resend; the emails of those two gave the stored date; "2030-3-4"
saved as 2030-03-04 in "Edit". Kept script of the walk:
`shared/playwright/checks/issues/impossible-typed-date-saved-wrong/walk.js`.
Issue report: [pkp-e2e#230](https://github.com/pkp/e2e/issues/230) ([docs/issues/U13-OJS8-impossible-typed-date-saved-wrong.md](../../../../docs/issues/U13-OJS8-impossible-typed-date-saved-wrong.md)).

<a id="fn-a17"></a>
**f-a17** — Live-probed 2026-08-02 (OJS + OMP): past response and review
due dates saved through the Edit window with no warning — the probes'
overdue rows were produced exactly this way; only the review-after-response
comparison guards the pair (note f).
Live-probed 2026-12-29 (K3): no warning in the three windows; "Overdue" at once after
"Add Reviewer" and "Edit", "Request Resent" after a resend.

<a id="fn-a18"></a>
**f-a18** — Live-probed 2026-08-02 (claim check; OJS + OMP, once per app on
scratch submissions, the letter cleared through the screen): the form's
POST returned HTTP 500 with an empty body and nothing surfaced — no error,
no toast, no error page; after reload the panel showed the reviewer at
"Request Sent" with a fully functional row menu, and the mail catcher held
zero request mails for the probe's tag (positive control: a normal add
delivered "Invitation to review"). Mechanism lean: the assignment row is
written before the mailable is composed; the empty body throws during mail
composition, after the DB writes, outside any transaction. The empty
letter without a clearing (measured 2026-09-28, OJS and OMP, two runs
each, with and without an active review form): "Select Reviewer" copies
the template into the letter's TinyMCE client-side, and a press before
that editor has initialised, 60–177 ms after the search box shows, leaves
the letter empty for good; a press after it filled the letter 8 times of
8 per app. No person presses that fast.
The issue report's walk (2026-10-03, OJS and OMP, `main` and
`stable-3_5_0`, PKP's default test dataset) found the reviewer's mailbox
holding the request email with an empty body (HTML `" \r\n"`, no text
part); the 2026-08-02 read of zero request mails is superseded.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K2): the same, `POST reviewer-grid/update-reviewer` answering
500; "Create New Reviewer" with the letter emptied, `POST
reviewer-grid/create-reviewer` 500, the account made, "Registration as
Reviewer…" whole and the request blank. "Enroll Existing User" was not tried.
Issue report: [pkp-e2e#685](https://github.com/pkp/e2e/issues/685) ([docs/issues/U27-A18-emptied-request-letter-half-adds-reviewer.md](../../../../docs/issues/U27-A18-emptied-request-letter-half-adds-reviewer.md)).

<a id="fn-a19"></a>
**f-a19** — Live-probed 2026-08-02 (claim check; OJS with two acting roles
and OMP, baseline contexts DB-checked to hold zero alternates of the
request template): the chooser section and its one-option select ("Review
Request") rendered on every baseline add. Mechanism:
`AdvancedSearchReviewerForm::getEmailTemplates()` appends the
subsequent-round request template unconditionally on every round, so the
count-based chooser gate (note d) always passes; the subsequent entry then
drops out of the rendered select, or "Review Request" does for a last-round
reviewer, leaving a single visible option. Adjacent
to finding A5, retired: no alternate access check exists.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K2): the option read "Review Request", and "Review Request
Subsequent" on "Reassign"; with templates added to both emails, four roles were
offered them all on Round 1.
Issue report: [pkp-e2e#722](https://github.com/pkp/e2e/issues/722) ([docs/issues/U27-A19-reviewer-template-chooser-nothing-to-choose.md](../../../../docs/issues/U27-A19-reviewer-template-chooser-nothing-to-choose.md)).

<a id="fn-a27"></a>
**f-a27** — `unconsiderReview()` resets only the considered flag,
`dateAcknowledged` is never cleared, and `ReviewAssignment::getStatus()`
ranks a set acknowledged date above a completed one, so the acknowledgement
wins again on the next "Confirm". Seen on `main` 2026-09-12 (OJS and OMP);
live-probed 2026-12-29 on this version (K4), after a sent and a skipped thank.

<a id="fn-a28"></a>
**f-a28** — Test run 2026-09-13 (scenario 2, one run per app). OMP: the
suite's name search for a throwaway never-assigned reviewer, made after
pressing "Add filter: Reviews completed" with the slider at its minimum,
ended on "No items found." with the "Clear filter: Reviews completed"
button showing; the same search after clearing the filter found the entry
(the suite now clears first). OJS: the suite searches with the filter still
enabled and passes, yet the screen it recorded that day read the same way
— the search box holding the name, "Clear filter: Reviews completed"
shown, the list "No items found." — once the filtered list had loaded; the
assertion had matched the entry before that load, so the pass is a race,
not a journal difference. Mechanism lean: the reviewers listing's
completed-reviews clause compares the count against a per-reviewer
statistics row a never-assigned reviewer does not have
(`lib/pkp/classes/user/Collector.php`, the completed-reviews `when`
clause), so the comparison fails for them at any value. Neither suite asserts
the filtered result. Live-probed 2026-12-29 (K2; both apps, two runs): each of
the five filters enabled at its first value and moved to its widest, the list
and a search for a never-assigned reviewer read each time; "Reviews completed"
starts at "10 or more" and was moved to 0.

<a id="fn-a36"></a>
**f-a36** — Driven 2026-09-28 (OJS and OMP, two runs each; browser and
server at UTC, drives 06:04–06:29 UTC, so no day boundary was near): a
throwaway reviewer invited that morning on one scratch journal read "1
active … 0 · Yesterday" collapsed and "0" under "Days since last review
assigned" expanded, in the other journal's Add Reviewer window and in the
assigning journal's own; a reviewer whose completed review was backdated
one day read "Yesterday" and 1, one backdated two days "2 days ago" and
2. The press's Internal Review opening list likewise showed every
reviewer assigned that morning as "Yesterday". Mechanism:
`SelectReviewerListItem.vue` `daysSinceLastAssignmentLabelCompiled`
prints `reviewer.list.daysSinceLastAssignment` ("{$days} days ago") only
for a figure above 1, and `reviewer.list.daySinceLastAssignment`
("Yesterday") for any figure of 1 or less, 0 included; the figure is the
whole days since `dateLastReviewAssignment`, floored at 0, so the hour
does not matter.
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OJS and OMP; the issue report has the runs.
Live-probed 2026-12-29 (K2): 5 hours ago "Yesterday" and 0; 30 and 47 hours "Yesterday"
and 1; 49 hours "2 days ago" and 2.
Issue report: [pkp-e2e#724](https://github.com/pkp/e2e/issues/724) ([docs/issues/U27-A36-reviewer-assigned-today-reads-yesterday.md](../../../../docs/issues/U27-A36-reviewer-assigned-today-reads-yesterday.md)).

<a id="fn-a42"></a>
**f-a42** — Live-probed 2026-12-29 (K5): the re-sent row's window read
"Notified:" and the first request's minute, after a resend several minutes
later. Where the request had been reminded before the decline it read the same:
the reviewer's answer clears the reminder date. Code:
`ResendRequestReviewerForm::execute()` clears `declined` and nulls
`dateConfirmed` but stamps no new send date, and `readReview.tpl` prints the
first set of confirmed, reminded, notified and assigned (note i): the old
`dateNotified`.

<a id="fn-a43"></a>
**f-a43** — Walked 2026-10-01 (OJS and OMP, `stable-3_5_0`, `dbarnes`; the dataset's submission 7, Review round 1, on OMP submission
12, Internal Review round 1): on Aisla McCrae's "Request Sent" row,
"Unassign Reviewer", " u09ir9 extra line" added at the end of the
message, the panel's "Close": no question, and the window opened again
read the template's text. The same on Paul Hudson's row, its review
confirmed, in "Thank Reviewer". Control: the line plus "Do not send email
to Reviewer." ticked made "Close" ask, and "Cancel" kept the panel with
the line. Mechanism: `$.pkp.controllers.form.FormHandler` learns of a
change only from a DOM `change` on an `:input`; the TinyMCE editor's
only hook, `tinyMCEInitHandler_()`, copies the text on `blur` and reports
no change, so `containerCloseHandler()` finds no `formChangesTracked`.
Thank Reviewer and Unassign both run on
`AjaxFormHandler` here. By the code, not walked: the same in a participant's
"Notify". Live-probed 2026-12-29 (K2, K3, K4, K6): the nine windows of the
entry, with the cursor in the text box and out of it; Escape was not tried in
"Add Reviewer", "Send Reminder" and "Resend Review Request", and does nothing
with the cursor in the message. Kept script of the walk:
`shared/playwright/checks/issues/static-page-content-change-lost-on-close/review.js`.
Issue report: [pkp-e2e#375](https://github.com/pkp/e2e/issues/375) ([docs/issues/U09-A19-static-page-content-change-lost-on-close.md](../../../../docs/issues/U09-A19-static-page-content-change-lost-on-close.md)).

<a id="fn-a44"></a>
**f-a44** — Walked 2026-10-03 (OJS `main`, `dbarnes`, the dataset's
submission 12, after `jjanssen` declined): "Resend Review Request" with
"Response Due Date" 2026-10-17 and "Review Due Date" 2026-11-14 picked
from the calendars; the resend email in the mail catcher read "by 2026-10-30", the request's response date
before the resend. Mechanism: `ReviewerNotifyActionForm::initData()`,
which `ResendRequestReviewerForm` inherits, fills the
`REVIEW_RESEND_REQUEST` template's variables (`{$responseDueDate}`
among them) into `personalMessage` with `Mail::compileParams()` when the
window opens, from the assignment as it stands; `execute()` stores the
picked dates and sends the message as it was filled in. A press runs the same
lib/pkp form and template, with no override in OMP (read in the code
2026-10-05). Seen during the walk behind the A2 issue report
([docs/issues/U27-A2-request-resent-row-shows-review-deadline.md](../../../../docs/issues/U27-A2-request-resent-row-shows-review-deadline.md)),
which names it as a separate fault; that walk read the stored dates
(the two picked) on 3.5.
Walked on `stable-3_5_0` 2026-10-13 (ojs `5fc74d6213` with lib/pkp
`f4f8fcdbc0`, omp `486cbf9eb` with `8094f06bf5`).
Live-probed 2026-12-29 (K3): the window set to 2027-01-19, the email "by 2026-12-09".
Issue report: [pkp-e2e#958](https://github.com/pkp/e2e/issues/958) ([docs/issues/U27-A44-resend-email-names-old-response-date.md](../../../../docs/issues/U27-A44-resend-email-names-old-response-date.md)).

<a id="fn-a45"></a>
**f-a45** — Live-probed 2026-10-05 (OJS and OMP, main and
stable-3_5_0, manager and sub-editor level, two runs each): the notice
quoted in the entry is `editor.review.errorAddingReviewer.dateValidationFailed`
(note f), shown unchanged by "Add Reviewer", "Edit" and "Resend Review
Request" after an inverted pair; the misspelling is in the shipped en
locale on both lines.
Walked on `stable-3_5_0` at ojs `5fc74d6213` (lib/pkp `f4f8fcdbc0`), OJS and
OMP, 2026-10-13.
Live-probed 2026-12-29 (K3): the three windows, as manager and Section Editor.
Issue report: [pkp-e2e#959](https://github.com/pkp/e2e/issues/959) ([docs/issues/U27-A45-inverted-review-dates-notice-says-adding.md](../../../../docs/issues/U27-A45-inverted-review-dates-notice-says-adding.md)).

<a id="fn-a46"></a>
**f-a46** — Live-probed 2026-10-05 (OJS and OMP, main and
stable-3_5_0, manager and sub-editor level, two runs each): the Resend
form posts to `update-resend-request-reviewer`, which answers 200 with
`status: false` and the content "There was an error requesting the
reviewer to reconsider the review invitation. Please try again."; the
page shows it through a native `alert()` about 130–145 ms after the
date-validation notice (note f-a45). The window reads "Email to be sent
to reviewer", "Do not send email to Reviewer.", "Important Dates" with the
two pickers, and "Cancel" / "Resend Review Request", with no guidance
sentence; "Add Reviewer" and "Edit" show it in the same runs.
Walked on `stable-3_5_0` at ojs `5fc74d6213` (lib/pkp `f4f8fcdbc0`), OJS and
OMP, 2026-10-13.
Live-probed 2026-12-29 (K3): the same.
Issue report: [pkp-e2e#960](https://github.com/pkp/e2e/issues/960) ([docs/issues/U27-A46-resend-inverted-dates-try-again-alert.md](../../../../docs/issues/U27-A46-resend-inverted-dates-try-again-alert.md)).

<a id="fn-a47"></a>
**f-a47** — Mechanism: `ReviewAssignment::getStatus()` returns
REQUEST_RESEND while the request is flagged re-sent and unconfirmed,
before it compares any due date (note b's order), so the due-date
arithmetic that yields the overdue states is never reached; the cell's
"Send Reminder" follows the overdue states only (Rule 3). Live-probed
2026-10-05 (OJS and OMP, main and stable-3_5_0, two runs each, re-read
after a reload): four re-sent requests (default dates; response date
yesterday and review date three weeks out, picked in the Resend window;
default dates then the response date moved to yesterday through "Edit";
response and review dates both in the past) all read "Request Resent"
with no red styling and no button, review_assignments `request_resent=1`
with no confirmation date, and their menu offered "Unassign Reviewer" and
"Log Response". Control: a first request moved to yesterday
through "Edit" read "Overdue" in red with "Response due: {date}" and
"Send Reminder". First read in the code 2026-10-03, while tracing
finding A2.
Walked on `stable-3_5_0` at ojs `5fc74d6213` (lib/pkp `f4f8fcdbc0`), OJS and
OMP, 2026-10-13.
Live-probed 2026-12-29 (K1): the same, beside a late first request as the control.
Issue report: [pkp-e2e#961](https://github.com/pkp/e2e/issues/961) ([docs/issues/U27-A47-resent-request-never-overdue.md](../../../../docs/issues/U27-A47-resent-request-never-overdue.md)).

<a id="fn-a49"></a>
**f-a49** — Live-probed 2026-10-15 (OJS and OMP, PKP's default test
dataset for `main` as loaded, the Journal editor or Press editor, two
runs each, each order on a freshly reset install; lib/pkp `b17fadae59`
in both apps). The files folder held no `temp` folder at the start. With
none, "Editor Form Shows All Review Sections (XML)" pressed twice and
then "Author-Only Sections Displayed (XML)": `GET
…/api/v1/reviews/{submission}/{review}/export-xml?authorFriendly=0|1`
answered 200 with a temporary file id, then the page navigated to
`…/api/v1/reviews/{submission}/exports/{id}`, which answered 403 with
`api.403.unauthorized`; no download event, and still no `temp` folder.
The server log at each press: `PHP Warning: DOMDocument::save(<files>/temp/submission_review_10-15.xml):
Failed to open stream: No such file or directory` (in
`PKPReviewController`) and `filesize(): stat failed …` (in
`TemporaryFileManager`). "Editor Form Shows All Review Sections (PDF)"
then downloaded `submission_review_{submission}-{review}.pdf` and the
`temp` folder existed; the XML entry then downloaded
`submission_review_{submission}-{review}.xml`. Control, PDF first on a
fresh reset: the PDF downloaded and both XML entries after it. No
response of 500 or more and no page error in any run. Mechanism:
`PKPReviewController::generatePDF()` writes through
`FileManager::writeFile()`, which creates the missing folder;
`generateXML()` calls `DOMDocument::save()` on
`TemporaryFileManager::getBasePath()` directly, which does not, and both
then register the path with `createTempFileFromExisting()` whatever was
written; `getExportedFile()` answers 403 when
`TemporaryFileManager::downloadById()` fails. The XML export arrived
with the review download (pkp-lib `d5d08a789a`, 2024-07-01);
Walked on `stable-3_5_0` the same day with the same result (ojs
`ca763c91cd`, omp `a70bbb9c4`, lib/pkp `4045d9241e`), whose `generateXML()`
has the same `$xml->save()` call. Kept script `shared/playwright/checks/U27/H15/h15.js`,
`PHASES=dl`, `ORDER=xml-first|pdf-first`. Submission-file upload
against library upload, live-probed 2026-10-19 (OJS `main`, ojs
`6b4323ced7` / lib/pkp `042726ebf6`, and `stable-3_5_0`, ojs
`007c2cd0d6` / lib/pkp `092ec34b0f`; PKP's default test dataset as
loaded, the Journal editor, submission 10; two runs each with the
submission upload first, one more on `main` with the library upload
first; every run from a freshly reset install with no `temp` folder):
a PDF uploaded through the Submission stage's "Submission Files" ›
"Upload" wizard (`file-upload-wizard/upload-file` 200) and completed
was listed after a reload, yet left no `temp` folder, and the XML entry
answered 403 before and after it with the same log lines; a Publisher
Library "Add a file" upload (`library-file-admin-grid/upload-file` 200)
created `temp` as soon as the file was up, before its "OK", and the
XML entry then downloaded `submission_review_10-15.xml` (`…/exports/{id}`
200, `attachment`). Library first, the later submission upload left
`temp` untouched and the XML still downloaded. Each refused XML press
leaves a `temporary_files` row of size 0. Mechanism of the rest: the image,
logo, email-attachment, plugin and import uploads go through
`TemporaryFileManager::handleUpload()` as the library upload does; the
submission wizard's, reviewers' and revision files go through
`app()->get('file')->add()` from PHP's upload as the workflow wizard
does. Live-probed 2026-12-29 (K5; an own copy of the install, the folder
removed before each): every upload Rule 15 names, on both apps. The XML entry
was then pressed after the library file and the website image (it downloads) and
after an editor's file on a review, a reviewer's own and a workflow list's (it
fails); after the others the folder itself was read. Kept script
`shared/playwright/checks/U27/H19/h19.js`, `ORDER=sub|lib`.
Issue report: [pkp-e2e#998](https://github.com/pkp/e2e/issues/998) ([docs/issues/U27-A49-review-form-xml-download-error-page.md](../../../../docs/issues/U27-A49-review-form-xml-download-error-page.md)).

<a id="fn-a50"></a>
**f-a50** — Live-probed 2026-10-23 (OJS and OMP `main`, OJS
`stable-3_5_0` the same; PKP's default test dataset, the Journal editor
or Press editor, OJS submission 12 in Review and OMP submission 2 in
External Review, round 1; two runs per app and line). The autocomplete
`GET …/reviewer-grid/get-users-not-assigned-as-reviewers` answered
`{"status":true,"content":[{"label":"No Matches","value":""}]}` for a
string nobody has ("Zqxwvu") and for a dataset reviewer's family name
("Janssen"; on OMP an Internal Reviewer only, searched on External
Review). Picking the entry wrote "No Matches" into the box and into the
hidden `userId`, and leaving the box kept both. "Add Reviewer" sent
`POST …/$$$call$$$/grid/users/reviewer/reviewer-grid/enroll-reviewer`,
which answered 500 with an empty body, twice per run; the server log
read `PHP Fatal error: Uncaught Exception: invalid user or userGroup ID`
in `EnrollExistingReviewerForm.php` (`execute()`). Read 5 s later: the
window open, a spinner beside the disabled "Add Reviewer", no field
message, no notice; after a reload the Reviewers panel was unchanged.
No page script error. Mechanism (main and 3.5 identical, note e): the
form's only checks are `FormValidator` "required" on `userId` and
`userGroupId`; `isValidUserAndGroup()` runs in `execute()` after `(int)`
casts and throws; `GridHandler::noAutocompleteResults()` answers the
entry with an empty `value`, jQuery UI's autocomplete fills an empty
`value` from the label, and `AutocompleteHandler.itemSelected` writes it
into the hidden field. Control, every run: a copyeditor of the dataset
picked and submitted saved (200; the notice "{name} was assigned to
review this submission and sent an email notification." and a "Request
Sent" row, kept after a reload). OPS has no review stage (no "Reviewers"
panel, no "Add Reviewer" on a preprint). Kept script
`shared/playwright/checks/U27/I23A/i23a.js`.
On `stable-3_5_0`: ojs `0b1ae35f04`, omp `a150eee76b`, 2026-10-23.
Live-probed 2026-12-29 (K2): the same, by a click and by the keys.
Issue report: [pkp-e2e#1068](https://github.com/pkp/e2e/issues/1068) ([docs/issues/U27-A50-enroll-reviewer-no-matches-hangs.md](../../../../docs/issues/U27-A50-enroll-reviewer-no-matches-hangs.md)).

<a id="fn-a51"></a>
**f-a51** — Driven 2026-11-16 (OJS and OMP `main`, pkp-lib `3ed5d1c3b3`,
ojs `925ed49f3b`, omp `92dd31031`, ui-library `836c01b5`; two independent
runs per app, each on its own scratch journal or press). Accounts: a
throwaway Funding Coordinator assigned to the stage, the one default
assistant-level group the stage's "Assign" roster offers (OJS: "Journal
editor", "Section editor", "Guest editor", "Funding coordinator",
"Translator", "Author"; OMP: "Press editor", "Series editor", "Funding
coordinator", "Author", "Volume editor", "Translator"; a Copyeditor, Layout
Editor or Proofreader placed on the submission is refused the stage), with
an assigned Section Editor (Series Editor) and a Journal editor (Press
editor) as the controls. On the current round, on round 1 of a submission
on round 2 (opened by its `workflowMenuKey=workflow_3_<round 1 id>`
address, heading "Workflow: Review (Round 1)" / "Workflow: External Review
(Round 1)") and on OMP's Internal Review round, the Coordinator's Enter in
"Search" sent `GET api/v1/users/reviewers?…searchPhrase=<name>…`, which
answered 401 and opened the "Error" dialog; so did "Clear search phrase"
(`searchPhrase` empty), "Add filter: Rated at least" (`reviewerRating=3`),
its "Clear filter", and "Next" on a context with 31 spare reviewers
(`offset=30`). A name typed without Enter sent nothing and left the list
as it was. After "OK" the search box held the typed name over the opening
list; after "Next" the bar read "2" current, "Previous" enabled, "Next"
disabled, over Pat01–Pat30 Pagerly; the filter's state was read from the
page (`Clear filter: Rated at least`), the snapshot under the open dialog
carrying nothing of the window behind it. A reviewer selected from the
opening list, then "Add Reviewer": the legacy `update-reviewer` POST
answered 200 with the notice, and after a reload the row read "Request
Sent", on all three round kinds. Controls, the same steps for the Section
Editor and the Journal editor: 200 throughout, the search listing the one
match, "Rated at least" reading "No items found." for never-rated
reviewers and "Clear filter" restoring the list, "Next" showing the 31st
entry. The run records hold six 401s on the reviewers listing per OJS run
and seven per OMP run (the Internal Review search), all the
Coordinator's, no 5xx and no page error. Mechanism:
`PKPUserController::getGroupRoutes()` (lib/pkp `api/v1/users/`) admits
`reviewers` only for `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER` and
`ROLE_ID_SUB_EDITOR`, since the listing was added in 2018-01, the same on
`stable-3_5_0` and in `PKPUserHandler` on `stable-3_4_0` and
`stable-3_3_0` (code read 2026-11-16); `PKPReviewerGridHandler` gives
`ROLE_ID_ASSISTANT` the add operations, since 2015 (note a). Kept
script `shared/playwright/checks/U27/K16a/k16a.js` (parts `add`, `past`,
`page`, `int`); the 2026-11-13 sighting's script
`shared/playwright/checks/U26/K13b/k13b.js` (part `fc`) ran twice per app
the same day with the same result.
Walked on `stable-3_5_0` 2026-11-16 (ojs `6cfc46e6fc` with lib/pkp
`bb17ba1380`, omp `3f0fd0a7d` with `5af8e67ab4`, ui-library `fd00e45f`), and
met again 2026-12-28 in the *Submissions dashboard* build (kept script
`lines/stable-3_5_0/shared/playwright/checks/U23-stable-3_5_0/K4/k4.js`).
Live-probed 2026-12-29 (K2): the refusal opened while the name was typed; Enter
afterwards sent nothing. The other assistant roles with review-stage access come
from the route's role check alone, which does not look at the group.
Issue report: [pkp-e2e#1105](https://github.com/pkp/e2e/issues/1105) ([docs/issues/U27-A51-assistant-add-reviewer-search-refused.md](../../../../docs/issues/U27-A51-assistant-add-reviewer-search-refused.md)).

<a id="fn-a54"></a>
**f-a54** — Live-probed 2026-11-18 (OJS and OMP `main`, scratch contexts,
the Journal Manager or Press Manager and an assigned Section Editor or
Series Editor, two runs per app; kept script
`shared/playwright/checks/U27/I18/i18.js`). Each level opened windows
one after another on one page, each closed by "Cancel" or by "Close"
answered "OK", in three sequences: "Edit Due Date" three times from the
dashboard popover; on the workflow, the row's "Edit" twice, then "Add
Reviewer"; on a fresh workflow page, "Add Reviewer", then the row's
"Edit". In the first window of each page `#ui-datepicker-div` had
no `aria-hidden` and exposed 31 day links, "Prev"/"Next" and the
comboboxes "Select month"/"Select year" (Chromium's accessibility tree:
33 links, 2 comboboxes, a table). In every later window it carried
`aria-hidden="true"` and `data-aria-hidden="true"`: an empty
`ariaSnapshot()`, pruned from the accessibility tree (`ariaHiddenElement`,
a day `ariaHiddenSubtree`), while the date box read as textbox "Response
Due Date" / "Review Due Date". The mark was gone after each close and
back at the next open. A day clicked in the hidden calendar still set the
visible box and the posted field (2026-12-16 to 2026-12-27 or
2026-12-28); the first such click logged Chromium's console warning
"Blocked aria-hidden on an element because its descendant retained
focus…" (a warning, no page error; no response of 400 or more in any
run). The windows were left unsaved and the rows kept 2026-12-16.
Mechanism: the page holds one jQuery UI calendar, `#ui-datepicker-div`,
appended to the body when the page's first date box is set up
(`$.pkp.controllers.form.FormHandler`, its `.datepicker` init), which
happens only once the first window is open. Each side window
(`lib/ui-library/src/components/Modal/SideModal.vue`, reka-ui
`DialogRoot`) marks every body child outside itself `aria-hidden` with
`data-aria-hidden` when it opens, and lifts the mark when it closes; from
the second window on, the calendar is one of those children. Live-probed
2026-12-29 (K3), as Editor and Section Editor: "Resend Review Request" opened
first, reachable, then hidden for those after it; opened second or later,
hidden; {OJS} an issue's and {OMP} a chapter's "Date Published" opened twice on
a page, the same. The subscription dates were not driven.
Walked on `stable-3_5_0` 2026-11-19 (ojs `4032f3dd7d`, omp `496c50188`,
lib/pkp `ab7f581349`, ui-library `fd00e45f`).
Issue report: [pkp-e2e#1106](https://github.com/pkp/e2e/issues/1106) ([docs/issues/U27-A54-later-date-window-calendar-hidden-screen-reader.md](../../../../docs/issues/U27-A54-later-date-window-calendar-hidden-screen-reader.md)).

<a id="fn-a56"></a>
**f-a56** — Live-probed 2026-12-29 (K5): a form with only an optional "Radio
buttons" question and one with only "Checkboxes", each submitted with nothing
ticked: the PDFs read "Reviewer Comments" and "None", the XML files and the
window listed the question. A form with a text or drop-down question submitted
blank kept its questions in the PDF. Mechanism: `reviewDownload.tpl` takes its
free-form branch (`editor.review.reviewerComments`, `common.none`) whenever
no form response is stored, whatever form the assignment carries, and a blank
radio or checkbox question stores none.

<a id="fn-a57"></a>
**f-a57** — Live-probed 2026-11-23 (Rule 14a; two runs per app): on "I27 All", whose drop-down item lists "I27 Drop Low" first,
the reviewer's wizard submitted with every item left blank ({OJS} with
"Accept Submission"). Review Details then read "I27 Q drop-down I27 Drop
Low" and the full XML `<meta-value>I27 Drop Low</meta-value>`; the
stored response has `response_type` `int` and value `0`. The checkbox
and radio items left blank stored nothing and read unanswered.
Mechanism: the select posts its empty default, and
`PKPReviewerReviewStep3Form::execute()` stores a drop-down answer as `int`,
so `""` becomes `0`, the first option. Walked on `stable-3_5_0` 2026-11-27
(ojs `810ed373fe`, omp `d1c296edb`): the read-only drop-down in the Read
Review window shows the first option.
Kept script
`shared/playwright/checks/U27/I27/i27.js`.
Live-probed 2026-12-29 (K4, K5): the window, both PDFs, both XML files and the stored
answer; the reviewer's own submitted review shows the first option as well.
Issue report: [pkp-e2e#1113](https://github.com/pkp/e2e/issues/1113) ([docs/issues/U27-A57-review-form-blank-drop-down-reads-first-option.md](../../../../docs/issues/U27-A57-review-form-blank-drop-down-reads-first-option.md)).

<a id="fn-a58"></a>
**f-a58** — Live-probed 2026-11-27 (Rule 15; OJS and OMP `main`, ojs
`d37c63cc7c` / omp `39fc76c2b`, lib/pkp `44b36bf802`; a scratch journal
and a scratch press, two runs each; the Journal Manager or Press Manager
and the assigned Section Editor or Series Editor). Forms made on screen:
"I27I Drop none" with one optional "Drop-down box" item and "I27I Radio
none" with one optional "Radio buttons" item, each saved with no
response options ("Your changes have been saved.", no warning, the item
reopening with "No Items" under "Response Options"; no
`possibleResponses` setting stored); controls "I27I With opts" (a
drop-down and a radio item with options) and "I27I Radio opts". The
reviewer's step 3 showed an empty select and no radio button, and the
submit with everything blank went through. Each XML entry on the two
no-options reviews, at both levels, sent `GET
…/api/v1/reviews/{submission}/{review}/export-xml?authorFriendly=0|1`,
answered 500 with `{"error":"array_key_exists(): Argument #2 ($array)
must be of type array, null given"}` twice per press (the client retries
a failed GET once); the "Error" window read "array_key_exists():
Argument #2 ($array) must be of type array, null given" over "OK", no
file arrived within 4 s and no page notice showed, and after "OK"
Review Details was open again. The radio form's PDFs downloaded laid out as a
free-form review's (f-a56). Both controls' XML entries downloaded. Mechanism:
`PKPReviewController::generateXML()` reads the element's localized
possible responses, null when none were saved, and passes them to
`array_key_exists()` in its radio/drop-down branch, an uncaught
TypeError. Kept script `shared/playwright/checks/U27/I27I/i27i.js`
(`PARTS=forms`).
Walked on `stable-3_5_0` 2026-11-30 (ojs `398e14dd45`, omp `43679571f`,
lib/pkp `aa38b5c7bc`) with the same XML result; there the drop-down form's
PDFs downloaded, with the question.
Live-probed 2026-12-29 (K5): the same, 500 twice per press; "Checkboxes" without
options gave all four files.
Issue report: [pkp-e2e#1117](https://github.com/pkp/e2e/issues/1117) ([docs/issues/U27-A58-review-form-choice-no-options-xml-error-window.md](../../../../docs/issues/U27-A58-review-form-choice-no-options-xml-error-window.md)).

<a id="fn-a60"></a>
**f-a60** — Walked on `stable-3_5_0` 2026-11-30 (ojs `398e14dd45`, omp
`43679571f`, lib/pkp `aa38b5c7bc`), signed in as `dbarnes`. Sent from the
browser's console: `POST
…/$$$call$$$/grid/users/reviewer/reviewer-grid/review-read` with
`recommendation` 99999, then "abc". 99999: HTTP 500 after one
`log.review.reviewRecommendationSetByProxy` event; `review_assignments.recommendation`
is a `smallInteger` the number overflows, and nothing is stored. "abc": 200,
the recommendation erased, the review complete, the same event with no
recommendation in it. Mechanism: OJS `ReviewerGridHandler::reviewRead()`
calls the untyped `setRecommendation()` and logs before
`PKPReviewerGridHandler::reviewRead()` stores. On OMP both answered 200 and
the review was marked complete. PostgreSQL; MySQL not checked. Kept script
`shared/playwright/checks/issues/unknown-recommendation-logged-then-server-error/walk.js`.
Live-probed 2026-12-29 (K4): 99999 answered 500 (`POST reviewer-grid/review-read`); 9
answered 200, was stored and logged, the row "Complete" with no recommendation;
"abc" as before. A press ignored the value each time.
Issue report: [pkp-e2e#1116](https://github.com/pkp/e2e/issues/1116) ([docs/issues/U27-A60-unknown-recommendation-logged-then-server-error.md](../../../../docs/issues/U27-A60-unknown-recommendation-logged-then-server-error.md)).

<a id="fn-a61"></a>
**f-a61** — Live-probed 2026-12-29 (K4; both apps, two runs): the file attached, "Close" on
"1. Upload File" and on "2. Review Details"; "Reviewer Files" still without it
20 seconds later, and with it once the Read Review window was opened again.
"Cancel" on step 1 dropped the file; on step 2 it was not tried.

<a id="fn-a62"></a>
**f-a62** — Driven 2026-12-23 (Rules 9, 19; OJS and OMP `main`, lib/pkp
`9329705245`, a scratch journal and press set to 3 and 5 weeks, two runs
per app and zone, each zone a server of its own with that `time_zone`).
Read in the date boxes, "Response Due Date" / "Review Due Date":

- "UTC", 23 December: 2027-01-13 / 01-27, as expected.
- "America/Vancouver", 22 December between 22:36 and 23:01, UTC already on
  the 23rd: 2027-01-13 / 01-27, where 01-12 / 01-26 was due.
- "America/Sao_Paulo", 23 December around 03:00, UTC on the same day:
  2027-01-14 / 01-28, where 01-13 / 01-27 was due.
- "Pacific/Auckland", 23 December: 2027-01-13 / 01-27, as expected.

The Journal Manager or Press Manager read them in "Add Reviewer" with a
listed reviewer selected, "Create New Reviewer", "Enroll Existing User"
and "Resend Review Request"; the assigned Section Editor or Series Editor
in "Create New Reviewer" only. One listed reviewer was added per run with
the dates as proposed: the stored dates, the request email (in the two
western zones), the "Edit" window and the reviewer's step 1 gave the same
late dates. The other forms were not submitted. That the hour plays no
part is read in the code. Mechanism: `HasReviewDueDate::getDueDates()`
returns the last second of the site's day as a timestamp; the date box
(`form/textInput.tpl`) prints it through `date_format`, and
`PKPTemplateManager::smartyDateFormat()` hands the number to
`new \Carbon\Carbon()`, which reads it in UTC, where west of UTC that
second already falls on the next day. The modifier came with
`pkp/pkp-lib#9303` (`22c03902e1`, 2024-09-06). `stable-3_5_0` has the same
code at `8b5600c3fc`. Live-probed 2026-12-29 (K3), servers at UTC,
"America/Vancouver", "Atlantic/Azores" and "Pacific/Auckland", all four windows:
both dates a day late in the two western zones, right in the others. The emails' own dates, a day early
east of UTC (seen here with "Pacific/Auckland": 01-12 / 01-26 in the
request email), are the same mistake in another class, with an issue
report of their own that names this cause too and says its fix does not
cover it: [pkp-e2e#1289](https://github.com/pkp/e2e/issues/1289) ([docs/issues/pkp-lib-10579-review-emails-dates-day-early-east-of-utc.md](../../../../docs/issues/pkp-lib-10579-review-emails-dates-day-early-east-of-utc.md)).
Kept script `shared/playwright/checks/U36/I2-1223/check.js`
(`PART=zone`; `ZONES=near` for São Paulo).

<a id="fn-a64"></a>
**f-a64** — Live-probed 2026-12-29 (K3, K4, K6; both apps, two runs, all six windows). Each press
answered 500: `POST …/grid/users/reviewer/reviewer-grid/` followed by
`send-reminder`, `update-resend-request-reviewer`, `thank-reviewer`,
`update-unassign-reviewer` (unassign and cancel) or
`update-reinstate-reviewer`. The mail catcher held each email with its subject
and an empty body. The notice of an unassign, cancel or reinstate ("Reviewer
removed." and its like) came late, with the notice of the editor's next action.
Control: a rewritten message went out as typed. Mechanism: the cause of A18, the
log of the sent mailable refusing an empty body, whose issue report names these
windows.

<a id="fn-a65"></a>
**f-a65** — Live-probed 2026-12-29 (K1; both apps, two runs): the choice carried to the next row after a
send, after "Close" and after Escape, and gone after a reload; pressed untouched,
the second row turned "Request Declined". Code: ui-library
`reviewerLogResponse()` in `useReviewerManagerActions.js` hands every opening
the page's one `logResponseForm` object, and `useForm()` changes it in place.

<a id="fn-a66"></a>
**f-a66** — Live-probed 2026-12-29 (K1, seen again in K6; both apps, two runs). Code:
`ReviewAssignment::getStatus()` tests declined before cancelled (note b), and
`ResendRequestReviewerForm::execute()` clears `declined` alone, so the cancelled
flag shows once the request is re-sent.

<a id="fn-a67"></a>
**f-a67** — Live-probed 2026-12-29 (K5; both apps, two runs; the reviewer's page open on step 1 and on
step 3 while the editor pressed "Confirm"): `POST
reviewer/saveStep/{submission}` with `step=1` and `step=3`, and `POST
reviewer/saveDeclineReview/{submission}`, each answered 500.

<a id="fn-a68"></a>
**f-a68** — Live-probed 2026-12-29 (K1; both apps, two runs; one Author also a Section Editor, one also
an Editor on the submission). Code: `PKPReviewerGridHandler::authorize()` refuses
every operation to an account with an author assignment, an editorial role beside
it included (note a), while the panel is drawn from the editorial view alone.

<a id="fn-a69"></a>
**f-a69** — Live-probed 2026-12-29 (K3; both apps, two runs): "Review Due Date" emptied in the three
windows; "Response Due Date" was not. The notice is
`editor.review.errorAddingReviewer` (note f).

<a id="fn-a70"></a>
**f-a70** — Live-probed 2026-12-29 (K6; both apps, two runs): the reviewer's Tasks list and dashboard read
before the cancel, after it and after the reinstatement, with the email and
without. Code: `UnassignReviewerForm::execute()` deletes the task
(NOTIF-019); `ReinstateReviewerForm` creates none.

<a id="fn-a71"></a>
**f-a71** — Live-probed 2026-12-29 (K2; both apps, two runs), read in the page's markup: the toggle has no
button role and no place in the Tab order; Tab itself was not pressed.
`AdvancedSearchReviewerContainer.vue`.

<a id="fn-a72"></a>
**f-a72** — Live-probed 2026-12-29 (K5; both apps, two runs): an unanswered, a declined and a confirmed
request, all four files; in the XML the text stands as
`peer-review-recommendation`.

<a id="fn-a73"></a>
**f-a73** — Live-probed 2026-12-29 (K5; both apps, two runs): the XML of an unanswered, a declined and a
draft review against the PDF of the same.

<a id="fn-a74"></a>
**f-a74** — Live-probed 2026-12-29 (K5; both apps, two runs): the same words typed as a comment and as a
form answer.

<a id="fn-a75"></a>
**f-a75** — Live-probed 2026-12-29 (K5; both apps, two runs): "article.pdf" on the Submission stage,
"notes.md" sent out for review, "by-the-reviewer.txt" attached; only the first
was named.

<a id="fn-a76"></a>
**f-a76** — Live-probed 2026-12-29 (K6; both apps, two runs), read in the mail catcher; key
REVIEW_REINSTATE.

<a id="fn-a77"></a>
**f-a77** — Live-probed 2026-12-29 (K5; both apps, two runs): the files of a request with a draft saved on
step 3, of an unanswered one and of a declined one.

<a id="fn-a78"></a>
**f-a78** — Live-probed 2026-12-29 (K3; both apps): "Send Reminder" on a row late with the answer alone,
the review due three weeks on; the automatic reminders sent a week before their
date by a "Before Due Date" day-offset.

<a id="fn-a79"></a>
**f-a79** — Live-probed 2026-12-29 (K3; both apps, two runs): "Review Due Date" changed on a declined row
and on a submitted one.

<a id="fn-a80"></a>
**f-a80** — Live-probed 2026-12-29 (K6; both apps, two runs): "View" on a cancelled review that had been
submitted and on one that had been confirmed; the discussion's row in Tasks after
an unassignment and after a cancellation.

<a id="fn-a81"></a>
**f-a81** — Live-probed 2026-12-29 (K5; both apps, two runs), the names read at the download.
`PKPReviewController` names the file by submission and review alone.

<a id="fn-a82"></a>
**f-a82** — Live-probed 2026-12-29 (K1; both apps, two runs). `ReviewerAction::confirmReview` acts only
while `dateConfirmed` is empty (note k).

<a id="fn-a83"></a>
**f-a83** — Live-probed 2026-12-29 (K1; both apps): four reviewers invited one after another, listed in
another order on some landings, and the same seeded round listed differently in
two runs. A row moving within one visit was seen in one run, on OJS only, and is
not claimed. Driven again 2026-12-29 (both apps, two runs, twelve rounds of three
submitted reviews): rounds seeded alike landed in different orders, and no row
moved while the reviews were opened one after another, nor on a fresh landing.

<a id="fn-a84"></a>
**f-a84** — Every round counted: driven 2026-12-29 (both apps, two runs, one
submission each; two reviewers in Round 1, a third alone in Round 2, the PDF
read): "C" twice on OJS, "B" twice on OMP. The letter beside the row: test run
2026-12-29 (OJS alone, CI run 52477015976, a fresh install, scenario 10, one
round of three): listed third on landing, the file read "Reviewer: B"; on the
retry, listed second, "Reviewer: C"; no other review's window was opened in
between. By hand the same day (both apps, two runs, an install with over a
thousand review requests) all 36 letters of twelve one-round submissions matched
the row's place, the first review's file fetched three times in each with one
letter. Code: with `authorFriendly` set, `PKPReviewController::generatePDF()` and
`generateXML()` walk the submission's review assignments, filtered by submission
and not by round, and take the letter of the last one held by the same reviewer.
Neither that query nor the panel's (`classes/submission/maps/Schema.php`) names
an order, so the database gives the rows as it reads them. Opening the reviews
changed the order the rows are stored in for seven of the twelve rounds; that a
small install lists them in that order, which would explain the CI run, is
inferred, not seen. On one round the XML and the PDF of a review carried the same
letter (note v21's drive); that the XML counts every round too is by the code. By
the code alone, not seen: a reviewer on two rounds has one letter for both
reviews; two files fetched at different moments can carry the same letter for two
reviewers.

<a id="fn-omp1"></a>
**f-omp1** — Mechanism in notes b, i, o: OMP's review window and its
reviewer's form offer no recommendation, so an assignment carries none;
reviewer groups are resolved per stage via
`getUserGroupsByStage($contextId, $stageId, ROLE_ID_REVIEWER)`. The
author-side absence and the empty "Recommendation:" letter label are
recorded in review-stage-and-rounds (its own register), probed live
2026-07-31.

<a id="fn-omp2"></a>
**f-omp2** — Live-probed 2026-08-02 (OMP, both stages; re-driven in the
claim check the same day): the opening roster
listed Internal and External Reviewers alike on an internal and an external
round; name searches filtered correctly per stage (positive and negative
controls), as did the underlying reviewers listing queried per stage.
Mechanism: the server-rendered panel builds its initial list without the
review-stage filter that its own request parameters carry
(`PKPSelectReviewerListPanel`); the search's refetch goes through the
reviewers listing, which applies it. Driven 2026-09-28 (OMP, two runs;
Internal Review, Round 1, as the Press Editor): the opening list showed a
person holding only External Reviewer beside an Internal Reviewer; a
search for him answered "No items found." while the Internal Reviewer
was found; after a reopen, "Select Reviewer" on him in the opening list
and "Add Reviewer" showed "{name} was assigned to review this submission
and sent an email notification." under the heading "Internal Review
(Round 1)", the add request answering 200 with `status: true`; his row
read "Request Sent" on the same page and after a reload, and signed in as
him, his list showed "Please accept or decline this request by …" with
"Respond to request", the review page opening on "1. Request".
Walked on `stable-3_5_0` (ojs `c1cee76b95`, omp `9c5e24246`), 2026-10-03, OMP; the issue report has the runs.
Live-probed 2026-12-29 (K1, K2): 32 of each kind, page 1 held 15 of the stage's own,
page 2 the last two, and 15 stood on neither; 20 of each, "Next" read "No items
found." and the page bar was gone; both stages alike.
Issue report: [pkp-e2e#723](https://github.com/pkp/e2e/issues/723) ([docs/issues/U27-OMP2-press-add-reviewer-list-both-stages.md](../../../../docs/issues/U27-OMP2-press-add-reviewer-list-both-stages.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Reviewers panel | workflow → Review → Review Round {N} → "Reviewers" | VUE-046 · AFFW-486, 488..501, 503 |
| Add Reviewer window | Reviewers panel → "Add Reviewer" | AFFW-621..624 · VUE-016 · AFFW-213..215, 217..224 |
| Create New Reviewer | Add Reviewer window → link | AFFW-626..630 · MAIL-038 |
| Enroll Existing User | Add Reviewer window → link | AFFW-631..633 |
| Shared request form footer | all three add modes | AFFW-634..641 · GRID-026 |
| Default (fallback) add form | add modes without a search surface | AFFW-625 |
| Edit Review window | row menu → "Edit" | AFFW-642..644 · GRID-026 · MAIL-026 · NOTIF-048 |
| Send Reminder window | row button (overdue only) | AFFW-646..648 · MAIL-042 |
| Automatic reminder emails | scheduled, per due assignment | JOB-012 · MAIL-043, 046 |
| Read Review window | row button "Read Review" · row menu → "Review Details" · dashboard popover | AFFW-655..663 · VUE-068 · AFFW-504, 657 |
| Review export (download) | Read Review window → "Download Review Form" | AFFW-668 |
| {OJS} recommendation control | Read Review window | AFFW-664 · GRID-086 |
| {OMP} recommendation absence | Read Review window | AFFW-665 · GRID-098 |
| Thank Reviewer window | row button | AFFW-645 · MAIL-034 |
| Revert / ORCID confirm dialogs | row actions | AFFW-490, 506 |
| Unassign / Cancel window | row menu | AFFW-649..650 · MAIL-041 |
| Reinstate window | row menu (cancelled rows) | AFFW-651 · MAIL-039 |
| Resend Request window | row menu (declined rows) | AFFW-652 · MAIL-040 |
| Email Reviewer window | row menu | AFFW-653 |
| Editorial Notes window | row menu → "Editorial Notes" | AFFW-654 |
| Log Response side modal | row menu | AFFW-501, 505 · VUE-067 |
| History side modal | row menu → "History" | AFFW-498, 708 |
| Reviewer task ("Review pending.") | reviewer's task list | NOTIF-019 |
| Reviewer interests lookup | create form + search list | API-048 |
| Assignment data shape | review assignments on the submission payload | SET-020 |
| Request emails | keys REVIEW_REQUEST / REVIEW_REQUEST_SUBSEQUENT | MAIL-044, 045 |

## Reference — code anchors

- `lib/pkp/classes/controllers/grid/users/reviewer/PKPReviewerGridHandler.php` — every window's operations (`readReview`, `reviewRead`, …), role map, author denial
- `lib/pkp/templates/controllers/grid/users/reviewer/readReview.tpl` + `ojs/…/readReview.tpl`, `omp/…/readReview.tpl` — the Read Review window
- `lib/pkp/js/controllers/grid/users/reviewer/ReadReviewHandler.js` — {OMP} the file check on "Confirm"
- `lib/pkp/controllers/grid/files/attachment/EditorReviewAttachmentsGridHandler.php` — "Reviewer Files"
- `lib/pkp/api/v1/reviews/PKPReviewController.php` — log response, downloads, ORCID deposit
- `ojs/controllers/grid/users/reviewer/ReviewerGridHandler.php` (recommendation by proxy) · `omp/…/ReviewerGridHandler.php` (empty)
- `lib/pkp/controllers/grid/users/reviewer/form/` — `ReviewerForm`, `AdvancedSearchReviewerForm`, `CreateReviewerForm`, `EnrollExistingReviewerForm`, `EditReviewForm`, `ReviewReminderForm`, `ThankReviewerForm`, `UnassignReviewerForm`, `ReinstateReviewerForm`, `ResendRequestReviewerForm`, `EmailReviewerForm`, `ReviewerGossipForm`, `traits/HasReviewDueDate`
- `lib/pkp/classes/template/PKPTemplateManager.php::smartyDateFormat()` — prints the proposed due dates in the date boxes
- `lib/pkp/classes/submission/action/EditorAction.php` — assignment creation + request mail
- `lib/pkp/classes/submission/reviewAssignment/ReviewAssignment.php` — status machine; `lib/pkp/schemas/reviewAssignment.json`
- `lib/pkp/classes/submission/maps/Schema.php::getPropertyReviewAssignments()` — row serialization and visibility
- lib/ui-library `src/managers/ReviewerManager/` — table, cells, actions, log-response modal; `ReviewerManagerReadReviewModal.vue` — the review window's heading and download menu
- lib/ui-library `src/components/ListPanel/users/SelectReviewerListPanel.vue` · `SelectReviewerListItem.vue` + `lib/pkp/classes/components/listPanels/PKPSelectReviewerListPanel.php` — reviewer search
- `lib/pkp/classes/submission/reviewer/ReviewerAction.php` — response recording (log response)
- `lib/pkp/jobs/email/ReviewReminder.php` (send) · `lib/pkp/classes/task/ReviewReminder.php` (clock, owned by review setup)
- `lib/pkp/classes/mail/mailables/` — `ReviewRequest`, `ReviewRequestSubsequent`, `ReviewerRegister`, `EditReviewNotify`, `ReviewRemind`, `ReviewRemindAuto`, `ReviewResponseRemindAuto`, `ReviewAcknowledgement`, `ReviewerUnassign`, `ReviewerReinstate`, `ReviewerResendRequest`
- `lib/pkp/api/v1/vocabs/PKPInterestController.php` — interests lookup
