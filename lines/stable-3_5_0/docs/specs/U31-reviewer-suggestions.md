---
name: reviewer-suggestions
status: verified
---

# Reviewer suggestions {OJS OMP}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

While making a submission, an author may name people they think should
review it, each with a reason. Editors see that list on the workflow screen
and, once the submission is in review, can turn a name into a real review
request in one move. The feature is off until a manager switches on
"Reviewer Suggestion at Submission" in the review settings. This spec covers
the wizard's "Reviewer Suggestions" step with its "Add Reviewer Suggestion"
window, the "Reviewer Suggestions" panel of the wizard's Review step, the
workflow screen's "Reviewers Suggested by Author" panel, and the "Select a
Reviewer from Reviewer Suggestions" list inside the Add Reviewer window.
<sup>a</sup>

The wizard itself is
[→ submission wizard](U21-submission-wizard.md#steps); the Add Reviewer
window and everything that follows a request are
[→ reviewer assignment & management](U27-reviewer-assignment-and-management.md#search).
<sup>p</sup>

A preprint server installs no Review settings tab, so "Reviewer Suggestion
at Submission" cannot be switched on there: its submission wizard has no
"Reviewer Suggestions" step and its workflow screen no "Reviewers Suggested
by Author" panel. <sup>a</sup>

## Actors & permissions

**Terms used below.** A **draft** is a submission the author has started and
not yet submitted (the wizard is still open on it). A **pending
suggestion** is one that has not yet been turned into a reviewer (Rule 11).
<sup>p</sup>

The **editorial roles** of this spec are Journal Manager, Editor, a
Production Editor not assigned to the submission, a Site Administrator who
also holds Journal Manager in the journal (a journal enrols the one who
creates it), and Section Editor and Guest Editor assigned to the stage (a
press installs no Guest Editor role). The Funding Coordinator, the one
assistant-level role that reaches the review stage
([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)),
is named where it differs. <sup>a</sup>

A Production Editor assigned to the submission as Production Editor gets
"You don't currently have access to that stage of the workflow." on the
Submission and Review stages, so neither the panel nor "Add Reviewer". A
Site Administrator whose Journal Manager role in the journal was ended sees
the panel only on submissions assigned to them as Section Editor, or never
when Reader is the role they have left
([→ Workflow screen & stage access, A8](U24-workflow-screen-and-stage-access.md#a8)).
<sup>a</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Suggest reviewers** ("Add Reviewer Suggestion", "Edit", "Delete" on the wizard step) | • Author: on their own draft, while "Reviewer Suggestion at Submission" is on (Rules 2–5); after the final "Submit" no screen offers a change (Rule 7)<br>• Journal Manager, Editor, Production Editor, Site Administrator: on any author's draft, the same wizard step; the Editor Dashboard's "Active submissions" and "All in submission stage" views, and "Needs editor" while the draft has no editor, list it as "Incomplete" with one button, "Complete submission", which opens it<br>• Section Editor or Guest Editor {OJS} assigned to the draft as a participant: the same step on that draft, opened with "Complete submission" from "Assigned to me", "Active submissions" or "All in submission stage"<br>• Section Editor or Guest Editor {OJS} not assigned to it, another Author, Reviewer, Reader: no screen offers another's draft, and typing its address lands on the access-denied page<br>• Funding Coordinator assigned to the draft: "Complete submission" is offered on its row ([→ incomplete submissions, Rule 9c](U23-submissions-dashboard.md#activity)), and pressing it opens the access-denied page, "The current role does not have access to this operation." <sup>a</sup> <sup>t1</sup> <sup>t18</sup> |
| **See the "Reviewers Suggested by Author" panel** (workflow screen, Submission and Review stages) | • Journal Manager, Editor, Production Editor not assigned to the submission, Site Administrator, assigned Section or Guest Editor: whenever the submission carries a suggestion to list (Rule 8)<br>• Funding Coordinator: never. While the setting is on, a dialog titled "Error" opens on both stages instead, with or without a suggestion on the submission: "The current role does not have access to this operation.", with one button, "OK" ⚠ [A1](#a1)<br>• Author: never; the author view carries no such panel <sup>a</sup> <sup>t19</sup> |
| **"Add Reviewer" from a suggestion** (the row's "…" menu on the Review stage) | • Journal Manager, Editor, Production Editor not assigned to the submission, Site Administrator, assigned Section or Guest Editor: while the Review stage is the submission's current stage (Rule 9); the request follows the Add Reviewer window's own rules (*Reviewer assignment & management*)<br>• Funding Coordinator: never, since the panel does not show for them (the row above) <sup>a</sup> <sup>t19</sup> |
| **"Select Reviewer" on a suggestion inside the Add Reviewer window** | • Whoever opened the Add Reviewer window, while the suggestion is pending and the person is not yet on the round (Rule 10)<br>• Funding Coordinator: offered on every entry. A person holding a Reviewer role is added like any other. On a person with no account it opens the "Create New Reviewer" form, on one with an account and no Reviewer role "Enroll an Existing User as Reviewer"; either form's "Add Reviewer" is refused with a browser alert, "The current role does not have access to this operation.", and the form stays open ⚠ [A5](#a5). Closing that second window opens the "Error" dialog of the panel's row above over the first one, and closing the first opens it once more [A1](#a1) <sup>a</sup> <sup>t20</sup> |

## Fields & validation

The "Add Reviewer Suggestion" window (also the "Edit" window, prefilled).
Its "Save" first asks for the required boxes: each empty one shows "This
field is required.", and the foot of the window, beside "Save", reads
"Please correct {N} errors." ("Please correct one error." for a single one)
with "Jump to next error", which always goes to the first flagged box. A
screen reader also gets a list there that is not on show, one
"Go to {box}: {message}" for each flagged box.

The address and the ORCID iD are checked once the required boxes are filled.
A refusal then flags the box in the same way and also shows the page notice
"The form was not saved because 1 error(s) were encountered. Please correct
these errors and try again."

"Save" cannot be pressed again until every flagged box has changed: changing
one box clears its own message and the count drops by one, and "Save" comes
back with the last one. <sup>b</sup> <sup>t21</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Given Name" | yes | One box per form language (Rule 13) <sup>b</sup> |
| "Family Name" | no | One box per form language (Rule 13) <sup>b</sup> |
| "Email address" | yes | Must be an email address ("This is not a valid email address."). Two suggestions on the same submission cannot share an address: the second is refused with "The email has already been taken." under the box, and so is an "Edit" that changes an entry to another entry's address; but the same address typed in another case is accepted as a second entry ⚠ [A6](#a6). The signed-in author's own address is accepted like any other <sup>b</sup> <sup>t3</sup> |
| "ORCID iD" | no | Shown after "Email address" only while the journal's ORCID functionality is enabled (*ORCID integration*). Only an iD written in full, as "https://orcid.org/0000-0002-1825-0097", saves; a bare "0000-0002-1825-0097" or anything else is refused with "The ORCID iD you specified is invalid. Please include the full URI (e.g. "https://orcid.org/0000-0002-1825-0097")." Once saved, the iD shows again only in the wizard's "Edit" window, before the submission is sent ⚠ [A2](#a2) <sup>b</sup> <sup>t16</sup> |
| "Affiliation" | yes | One box per form language (Rule 13) <sup>b</sup> |
| "Reasons for suggesting reviewer" | yes | Rich text; the help under the label reads "Please share why you are recommending this reviewer and mention is there are any potential conflict of interest." ⚠ [A11](#a11). One box per form language (Rule 13) <sup>b</sup> |

## Rules & state

<a id="step"></a>
1. **Where it starts.** With "Reviewer Suggestion at Submission" on, the
   submission wizard carries a step "Reviewer Suggestions" between "For the
   Editors" and "Review". Beside the panel (above it on a narrow window)
   the step shows the journal's guidance text, which arrives as "When
   submitting, you have the option to suggest several potential reviewers.
   …" (the "For Reviewer Suggestion" setting); the default text misspells
   "valuable" as "valueable" ⚠ [A7](#a7). <sup>c</sup> <sup>t15</sup>
2. **The step's panel.** The panel is headed "List of Reviewer
   Suggestions", one level under the step's own "Reviewer Suggestions"
   heading, with an "Add Reviewer Suggestion" button. Each entry shows the person's full
   name, their affiliation as a badge, and the email address on the line
   below, with "Edit" and "Delete" on the right. With no entry the panel
   reads "No items found.". <sup>c</sup> <sup>t4</sup>
3. **Adding.** "Add Reviewer Suggestion" opens the side window of that
   name (Fields). "Save" adds the entry to the panel and closes the window.
   A suggestion is stored the moment "Save" is pressed, not when the author
   presses "Continue": it survives "Save for Later" and is listed again
   when the draft is reopened. <sup>c</sup> <sup>t5</sup>
4. **Editing.** "Edit" opens the same window, titled "Edit", with the
   entry's values filled in; "Save" replaces the entry in place. Once the
   page is loaded again the list has no fixed order. Closing the window
   without "Save", or reloading the page, drops what was typed, with no
   warning. <sup>d</sup>
5. **Deleting.** "Delete" asks "Are you sure you want to remove this
   suggestion? This action can not be undone." in a dialog titled "Delete
   Reviewer Suggestion", with the buttons "Delete Reviewer Suggestion" and
   "Cancel". Confirming removes the entry at once. <sup>d</sup>
6. **The Review step.** The wizard's Review step lists the suggestions
   under a heading "Reviewer Suggestions" with an "Edit" button that
   returns to the step: each entry shows the full name, the email address
   and the affiliation, not the reason. With no suggestion the block shows
   the warning "No reviewers have been suggested for this submission."
   instead. Suggestions are optional: the warning never blocks "Submit".
   <sup>e</sup> <sup>t17</sup>
7. **After submitting.** The author's own view of the workflow screen shows
   no suggestions panel on any stage, so once the submission is in, the
   author can neither see nor change what they suggested ⚠ [A4](#a4). The
   entries are kept for the editors. In a wizard still open on the step in
   another browser tab, "Save" and "Delete" change nothing any more, and
   "Save" does not say why ⚠ [A13](#a13). <sup>e</sup>
<a id="panel"></a>
8. **The editors' panel.** On the editorial view of the workflow screen a
   panel headed "Reviewers Suggested by Author" sits under the Participants
   panel, on the Submission stage and on the Review stage. It appears only
   while "Reviewer Suggestion at Submission" is on and there is at least one
   suggestion to list. Each row shows the person's initials, full name, affiliation and
   the author's reason. On a press the panel belongs to the External Review
   stage; the Internal Review stage shows none ⚠ [OMP1](#omp1). <sup>f</sup>
   - 8a. On the Submission stage the panel lists every suggestion, those
     already turned into reviewers included, with no action on any row. A
     draft's workflow screen shows it likewise, but opens only by its typed
     address, `…/workflow/access/<number>` (start and number as in the
     wizard's;
     [→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses)).
     <sup>f</sup> <sup>t6</sup>
   - 8b. On the Review stage the panel lists only pending suggestions. While
     the Review stage is the submission's current stage, each row ends in a
     "…" menu (named "{name} More Actions" to screen readers) holding one
     action, "Add Reviewer". Once the submission has moved on to
     Copyediting, the rows show without the menu. A submission declined in
     review keeps the menus: Review is still its current stage. With two
     rounds, both rounds' pages show the panel with its menus; "Add
     Reviewer" adds to the round whose page is open, and the row leaves
     both. <sup>f</sup>
   - 8c. When the last pending suggestion is turned into a reviewer, the
     panel disappears from the Review stage. <sup>f</sup>
   - 8d. Switching "Reviewer Suggestion at Submission" off hides the panel
     on every stage and the list inside Add Reviewer (Rule 10). A draft that
     holds suggestions loses the wizard step and its block on the Review
     step. The suggestions are kept, and all of these return with them when
     the setting is switched on again. <sup>f</sup> <sup>t7</sup>
     <sup>t22</sup>
<a id="add-from-panel"></a>
9. **"Add Reviewer" from a suggestion.** The row's "Add Reviewer" opens the
   Add Reviewer window in one of three modes, chosen by the suggested email
   address: <sup>g</sup>
   - *The address belongs to an account holding a Reviewer role in this
     journal*: the window opens on "Selected Reviewer" showing the name on
     that account, without an email address, skipping "Locate a Reviewer",
     with the "Review Request" message and both due dates already filled;
     the editor changes what they want and presses "Add Reviewer". For a
     person who is also an editor assigned to the submission the window shows
     no warning, although "Locate a Reviewer" locks the same person behind
     one ⚠ [A16](#a16). <sup>t8</sup> <sup>t23</sup>

     When the person is already a reviewer on the round while their
     suggestion is still pending (as [A6](#a6) can leave it), the row
     still offers "Add Reviewer", and pressing "Add Reviewer" in the window
     fails: no message shows, the button turns grey, the window stays open
     and the suggestion stays in the panel ⚠ [A12](#a12).
   - *The address belongs to an account without a Reviewer role in this
     journal*, such as a reviewer of another journal or someone whose
     Reviewer role has ended: the window opens on the form "Enroll an
     Existing User as Reviewer". "Search By Name" already holds that user
     ("{name} ({email})"), under the account's name, not the one the author
     typed, and "Enroll the user with this reviewer user group" is set to the
     journal's reviewer role ("Reviewer"; on a press "External Reviewer").
     The editor presses "Add Reviewer".
   - *No active account carries the address*: the window opens on the form
     "Create New Reviewer" with "Given Name", "Family Name", "Email address"
     and "Affiliation" filled from the suggestion; the editor types a
     "Username" (or presses "Suggest") and presses "Add Reviewer". With
     "Username" left empty, "Add Reviewer" is refused with "This field is
     required." under the box and the suggestion stays pending. For a person
     whose account is disabled the form opens in the same way, but its "Add
     Reviewer" is always refused ⚠ [A14](#a14).
   - 9a. **After "Add Reviewer".** In all three modes the person added joins
     the Reviewers panel. When that person is the suggested one, the
     suggestion leaves the "Reviewers Suggested by Author" panel at once,
     with no reload (Rule 11). <sup>g</sup>
   - 9b. **Closing without adding.** The suggestion stays in the panel.
     "Cancel" never asks. The "Close" arrow at the top asks nothing when only
     the message was changed. Once another box was changed (a "Username"
     typed, a due date, "Review Type", "Do not send email to Reviewer.", the
     name in "Search By Name"), it first asks "The data on this form has
     changed. Do you wish to continue without saving?"
     ([→ windows with a message](U27-reviewer-assignment-and-management.md#message-windows)).
     A "Username" filled in by "Suggest" does not count. <sup>g</sup>
     <sup>t24</sup>
   - 9c. **"Back to Search".** The "Create New Reviewer" and "Enroll an
     Existing User as Reviewer" forms carry this link, which turns the window
     into the Reviewers panel's own Add Reviewer window (Rule 10); "Selected
     Reviewer" has no such link. <sup>g</sup>
   - 9d. **A row that is out of date.** The panel does not refresh by itself.
     When a colleague has just added the suggested person, the row still
     offers "Add Reviewer", and pressing it opens an empty window under an
     "Error" dialog ⚠ [A15](#a15). <sup>g</sup>
<a id="add-window"></a>
10. **The suggestions list inside Add Reviewer.** When the Reviewers
    panel's own "Add Reviewer" is pressed while the setting is on and the
    submission has pending suggestions, the window opens with a list "Select
    a Reviewer from Reviewer Suggestions" above "Locate a Reviewer". Each
    entry shows the full name, affiliation and reason, and a "Select
    Reviewer" button (named "Select undefined" to screen readers
    ⚠ [A8](#a8)). An entry whose person is already a reviewer on this round,
    one who has declined included, while the suggestion is still pending
    (Rule 11 says how) shows the notice "This reviewer has already been
    assigned to this review round." and no button. <sup>h</sup>
    <sup>t13</sup>
    - 10a. "Select Reviewer" on a person holding a Reviewer role selects them
      in this same window, as "Select Reviewer" in "Locate a Reviewer" does:
      it changes to "Selected Reviewer" with a "Change" link and no email
      address. The name shown is the one the author typed, not the
      account's. <sup>h</sup> <sup>t25</sup>
    - 10b. "Select Reviewer" on anyone else opens a second "Add Reviewer"
      window on top, on the "Enroll an Existing User as Reviewer" or the
      "Create New Reviewer" form, prefilled as in Rule 9. Closing it discards
      what was typed; when it asks first is as in Rule 9b. Its "Back to
      Search" opens a whole further Add Reviewer window inside it instead of
      returning to the first window's list ⚠ [A10](#a10). <sup>h</sup>
      <sup>t24</sup>
    - 10c. When the second window's "Add Reviewer" adds the suggested person,
      that window closes, the entry leaves the suggestions list (its emptied
      row stays as a gap until the first window is reopened ⚠ [A9](#a9)) and
      the new reviewer appears under "Locate a Reviewer" with the same notice
      and no button. When it adds somebody else (Rule 11), the entry stays,
      and "Locate a Reviewer" in the first window does not list the person
      added until that window is opened again. <sup>h</sup> <sup>t9</sup>
    - 10d. The first window stays open until the editor closes it, with the
      "Close" arrow at its top, Escape or a press beside it; none of them
      asks. <sup>h</sup>
    - 10e. On a press the list appears in the Add Reviewer window of the
      Internal Review stage as well, although that stage shows no panel
      (Rule 8). <sup>h</sup> <sup>t10</sup>
<a id="approval"></a>
11. **What turns a suggestion into a reviewer.** The Add Reviewer window's
    "Add Reviewer" retires a suggestion the moment it puts a reviewer whose
    account email equals the suggested address on any round of the
    submission, from whichever route the editor took (Rule 9, Rule 10, or
    "Locate a Reviewer" picking the same person). The suggestion stays
    pending in these cases: <sup>i</sup> <sup>t11</sup>
    - Somebody else was added: a reviewer created under a different email
      address, another user picked in the enroll form's "Search By Name", or
      another reviewer chosen after "Back to Search".
    - The reviewer came onto the round without that window (scenario 3's
      given seeds one). The entry then shows Rule 10's notice.
    - The suggested address differs only in capitals from the account of a
      person holding a Reviewer role, on a site whose database is PostgreSQL,
      and that person was selected in one of the Add Reviewer window's lists,
      not added from the suggestion's own row ([A6](#a6)).
12. **Once matched, always matched.** A suggestion that has been turned
    into a reviewer never returns to the Review stage's panel or to the Add
    Reviewer list, even when that reviewer is later unassigned or
    cancelled; it stays listed on the Submission stage (Rule 8a)
    ⚠ [A3](#a3). <sup>i</sup> <sup>t12</sup>
13. **Languages.** Name, affiliation and reason are entered per form
    language; "Email address" and "ORCID iD" have one box. The window opens
    with the boxes of the journal's primary language. The required marks
    stand on those alone, and a suggestion filled in the other language only
    is refused. With a second form language the window has a button named for
    it (for example "French"), which adds that language's boxes and takes
    them away again; on screens in that language they are open from the
    start. The site's primary language always counts as a form language
    here, so a journal in French with French alone under "Forms" offers
    English boxes too. <sup>b</sup>

## Side effects

- Adding, editing or deleting a suggestion sends no email, raises no
  notification and writes nothing to the activity log. <sup>k</sup>
- Turning a suggestion into a reviewer records, where no screen shows it,
  which reviewer and which editor it became; the request email, the new
  reviewer's welcome email and the log rows of that "Add Reviewer" are the
  Add Reviewer window's own (*Reviewer assignment & management*).
  <sup>k</sup> <sup>t14</sup>

## Settings that modify behavior

- **"Reviewer Suggestion at Submission"** (Settings › Workflow › Review ›
  "Setup"; *Review setup & review forms*): off on a fresh install and on the
  seeded journal. On, the wizard gains the "Reviewer Suggestions" step
  (Rule 1), the editors' panel shows on the Submission and Review stages
  (Rule 8), the Add Reviewer window opens with the list of suggestions
  (Rule 10), and an assigned Funding Coordinator meets the "Error" dialog
  (Actors). Switched off again, all of it goes and the suggestions are kept
  (Rule 8d). <sup>t22</sup>
- **"For Reviewer Suggestion"** (Settings › Workflow › Submission, "Author
  Guidance"; *Submission intake configuration*): the guidance text the
  step shows with its panel, with a default text (Rule 1). A custom text
  shows on the next wizard visit; a wizard already open keeps the old one
  until it is opened again. With the box emptied the step shows no text.
- **"Enable ORCID functionality"** (Settings › Users & Roles › ORCID;
  *ORCID integration*): off by default; on, the suggestion window gains
  the "ORCID iD" box (Fields).
- **Form languages** (Settings › Website › Setup › Languages, "Forms";
  *Languages & locales*): one on the seeded and scratch journals; each
  further language adds a button for its own name, affiliation and reason
  boxes to the window (Rule 13).

## Cross-feature interactions

- **Submission wizard** owns the step rail, the gate that adds the
  "Reviewer Suggestions" step, the Review step's chrome and "Submit"; this
  spec owns what the step and its Review block show. <sup>p</sup>
- **Review setup & review forms** owns the "Reviewer Suggestion at
  Submission" checkbox
  ([→ review setup](U29-review-setup-and-review-forms.md#access)); this
  spec states only its effects. <sup>p</sup>
- **Submission stage** and **Review stage & rounds** own the workflow
  screen's stage layout and name the panel's place under Participants
  ([→ Submission stage panels](U25-submission-stage.md#panels),
  [→ review rounds](U26-review-stage-and-rounds.md#rounds)); the panel's
  content and actions are Rule 8 here. <sup>p</sup>
- **Reviewer assignment & management** owns the Add Reviewer window, its
  "Locate a Reviewer", "Create New Reviewer" and "Enroll Existing User"
  modes, the request email and the Reviewers panel row that results; this
  spec owns the suggestions list inside the window (Rule 10) and the
  matching that retires a suggestion (Rule 11). <sup>p</sup>
- **ORCID integration** owns "Enable ORCID functionality", which adds the
  "ORCID iD" box to the suggestion window (Fields). <sup>b</sup>
- **Workflow screen & stage access** owns who reaches which stage; the
  Actors table starts from that gate. <sup>p</sup>
- **Submission intake configuration** owns the "Author Guidance" boxes,
  including "For Reviewer Suggestion" (Rule 1). <sup>p</sup>

## Canonical scenarios

Scenario 1's control and scenario 6 run on the seeded journal and preprint
server with ready accounts, the others on scratch journals with "Reviewer
Suggestion at Submission" on and throwaway accounts. Printed usernames and
addresses are stand-ins: accounts are install-wide, so use new ones in each
scenario and its quoted texts. Accounts, passwords and the tooling recipe
are in the footnote. <sup>s</sup>

1. **The author suggests reviewers on a draft**

   Given: Author, on their own draft, to which a Section Editor is assigned
   as a participant.

   - **The step**: open the draft's wizard; the step "Reviewer Suggestions"
     sits between "For the Editors" and "Review". On it, the guidance text
     beside the panel (above it on a narrow window) begins "When submitting,
     you have the option to suggest several potential reviewers." (the
     default text misspells "valuable" [A7](#a7)), and the panel, headed
     "List of Reviewer Suggestions" with an "Add Reviewer Suggestion"
     button, reads "No items found.".
   - **The Review step with no suggestion**: press "Continue": the "Review"
     step shows, under the heading "Reviewer Suggestions", the warning "No
     reviewers have been suggested for this submission."; press that
     block's "Edit" to return to the step.
   - **The required boxes**: press "Add Reviewer Suggestion" and then
     "Save" with every box empty: "This field is required." shows under
     "Given Name", "Email address", "Affiliation" and "Reasons for
     suggesting reviewer", the foot of the window, beside "Save", reads
     "Please correct 4 errors." with "Jump to next error", and "Save" cannot
     be pressed. Type Kay in "Given Name": its message clears, the foot
     reads "Please correct 3 errors." and "Save" still cannot be pressed.
     Type Suggested in "Family Name", kay.suggested@mail.test in "Email
     address" and Public Knowledge University in "Affiliation": "Save" still
     cannot be pressed. Type "Expert in open access publishing; no conflict
     of interest." in "Reasons for suggesting reviewer": "Save" can be
     pressed again.
   - **Adding**: press "Save": the window closes and the panel lists "Kay
     Suggested" with the badge "Public Knowledge University", the address
     on the line below, and "Edit" and "Delete" on the right. Add a second
     entry the same way (Lee in "Given Name", Second in "Family Name",
     lee.second@mail.test in "Email address", Second University in
     "Affiliation", "Knows the corpus." in "Reasons for suggesting
     reviewer").
   - **A malformed address**: press "Add Reviewer Suggestion", type
     kay.suggested in "Email address" and press "Save" with the other boxes
     empty: "This field is required." shows under "Given Name",
     "Affiliation" and "Reasons for suggesting reviewer", and no message
     under "Email address". Type Sol in "Given Name", Self in "Family Name",
     Self University in "Affiliation" and "Works on the same corpus." in
     "Reasons for suggesting reviewer" and press "Save": "This is not a
     valid email address." shows under "Email address", the foot of the
     window reads "Please correct one error.", and the page notice reads
     "The form was not saved because 1 error(s) were encountered. Please
     correct these errors and try again."
   - **The same address twice**: in the same window change "Email address"
     to kay.suggested@mail.test: the message under it clears; press "Save":
     it is refused with "The email has already been taken." under "Email
     address" and the panel keeps two entries (the same address typed in
     capitals would be accepted as a third [A6](#a6)).
   - **The Author's own address**: in the same window change "Email address"
     to the address of the Author's own account and press "Save": the window
     closes and the panel lists "Sol Self" as a third entry.
   - **Editing**: press "Edit" on Kay's entry: the window is titled "Edit"
     with her values filled in; change "Affiliation" to Open University
     and close the window without "Save": no warning shows and the
     entry's badge still reads "Public Knowledge University". Press "Edit"
     again, change "Affiliation" to Open University and reload the page: no
     question shows, and on the "Reviewer Suggestions" step, opened again,
     the window is gone and the badge still reads "Public Knowledge
     University". Press "Edit" once more, change "Affiliation" to Open
     University and press "Save": the entry's badge reads "Open
     University".
   - **Deleting**: press "Delete" on Lee's entry: a dialog titled "Delete
     Reviewer Suggestion" asks "Are you sure you want to remove this
     suggestion? This action can not be undone."; press "Cancel": the
     entry stays; press "Delete" again and then "Delete Reviewer
     Suggestion": the entry is gone.
   - **"Save for Later"**: press "Save for Later" and reopen the draft from
     My Submissions: the step lists "Kay Suggested" again.
   - **The Journal Manager on the draft**: Journal Manager: the Editor
     Dashboard's "All in submission stage" view lists the draft as
     "Incomplete" with one button, "Complete submission"; press it: the
     draft's wizard opens; on its "Reviewer Suggestions" step, "Kay
     Suggested" is listed with "Edit" and "Delete", and "Add Reviewer
     Suggestion" is offered.
   - **The Section Editor on the draft**: Section Editor: the Editor
     Dashboard's "Assigned to me" view lists the draft; press its "Complete
     submission": the draft's wizard opens. On its "Reviewer Suggestions"
     step press "Edit" on "Sol Self", change "Affiliation" to Self College
     and press "Save": the badge reads "Self College". Press "Delete" on the
     same entry and then "Delete Reviewer Suggestion": the entry is gone.
     Press "Add Reviewer Suggestion", type Pat in "Given Name", Peer in
     "Family Name", pat.peer@mail.test in "Email address", Peer College in
     "Affiliation" and "Reviews in this field." in "Reasons for suggesting
     reviewer" and press "Save": the panel lists "Pat Peer".
   - **Another Author at the draft's address**: another Author of the
     journal: type the address the draft's wizard has in the address bar:
     the access-denied page shows and no wizard.
   - **The Review step and "Submit"**: Author: reopen the draft from My
     Submissions: the "Reviewer Suggestions" step lists "Kay Suggested" and
     "Pat Peer". Press "Continue": the "Review" step's "Reviewer
     Suggestions" block, with its "Edit" button, shows the full name, the
     email address and the affiliation of both, and no reason. Press
     "Submit" and confirm in the dialog that follows: the submission is in.
   - **"Submit" with no suggestion**: on a second draft of the same
     Author, walked to the "Review" step with nothing added on its
     "Reviewer Suggestions" step: the block shows the warning "No
     reviewers have been suggested for this submission."; press "Submit"
     and confirm in the dialog that follows: the submission is in.
   - **The author's view after submitting**: open the first submission
     from My Submissions: no stage of the author's view shows a
     suggestions panel [A4](#a4).
   - **The Journal Manager's read**: Journal Manager, on the same
     submission's Submission stage: under the Participants panel,
     "Reviewers Suggested by Author" lists "Kay Suggested" and "Pat Peer",
     each with initials, affiliation (Kay's "Open University") and reason,
     and no action on either row.
   - **Control**: on the seeded journal, where "Reviewer Suggestion at
     Submission" is off, a new draft's wizard has no "Reviewer
     Suggestions" step, and on a submission of that journal in review
     round 1 the Journal Manager's Submission and Review stages show no
     "Reviewers Suggested by Author" panel and the Reviewers panel's "Add
     Reviewer" window opens with no "Select a Reviewer from Reviewer
     Suggestions" list. <sup>s1</sup>

2. **The editor turns suggestions into reviewers from the panel**

   Given: Journal Manager, on a submission in review round 1 whose three
   suggestions are Kay Suggested (her address belongs to an account holding
   the Reviewer role), Lee Second (the address belongs to the account of
   Leona Second, whose Reviewer role has ended) and Nova Newcomer (no account
   carries the address); the journal also has Rae Reader, an account without
   a Reviewer role whom nobody suggested.

   - **Submission stage**: under the Participants panel, "Reviewers
     Suggested by Author" lists all three with initials, full name,
     affiliation and reason, and no action on any row.
   - **Review stage**: the same panel lists the three, and each row ends in
     a "…" menu, named "{name} More Actions" to screen readers, holding one
     action, "Add Reviewer".
   - **Kay's row, an account with the Reviewer role**: press "Add
     Reviewer": the Add Reviewer window opens on "Selected Reviewer"
     showing her name and no email address, with no "Locate a Reviewer", the
     "Review Request" message and both due dates already filled. Press
     "Cancel": the window closes without asking and Kay stays in the panel.
     Open it again, type "Please reply within a week." at the end of the "Review
     Request" message and press the "Close" arrow: the window closes
     without asking and Kay stays in the panel. Open it again and press
     "Add Reviewer": the Reviewers panel lists Kay, and her row leaves
     "Reviewers Suggested by Author" at once, with no reload.
   - **Lee's row, another user picked**: press "Add Reviewer": the window
     opens on "Enroll an Existing User as Reviewer" with "Search By Name"
     holding "Leona Second (lee.second@mail.test)", the name on the account
     and not the one the author typed, and "Enroll the user with this
     reviewer user group" set to "Reviewer" (on a press "External
     Reviewer"). In "Search By Name" pick Rae Reader instead and press "Add
     Reviewer": the Reviewers panel lists Rae, and Lee's row stays in
     "Reviewers Suggested by Author" with its "…" menu.
   - **Lee's row, a former reviewer's account**: press "Add Reviewer" on the
     row again: "Search By Name" holds "Leona Second (lee.second@mail.test)"
     as before. Press "Add Reviewer": the Reviewers panel lists Leona, and
     Lee's row is gone from "Reviewers Suggested by Author".
   - **Nova's row, closed without adding**: press "Add Reviewer": the window
     opens on "Create New Reviewer" with "Given Name", "Family Name", "Email
     address" and "Affiliation" filled from the suggestion. Type nova in
     "Username" and press the "Close" arrow: it asks "The data on this form
     has changed. Do you wish to continue without saving?"; press "OK": the
     window closes and Nova stays in the panel. Press "Add Reviewer" on the
     row again, press "Suggest" beside "Username", which fills the box, and
     press the "Close" arrow: the window closes without asking and Nova
     stays in the panel.
   - **Nova's row, "Email address" changed**: press "Add Reviewer" on the row
     again and change "Email address" to nova.other@mail.test, type
     novaother in "Username" and press "Add Reviewer": the Reviewers panel
     lists Nova, and Nova's row stays in "Reviewers Suggested by Author"
     with its "…" menu, the suggestion still pending because the address
     differs.
   - **Nova's row, no account**: press "Add Reviewer" on the row again:
     the window opens on "Create New Reviewer" with the four boxes filled
     as before. Press "Add Reviewer" with "Username" empty: "This field is
     required." shows under the box and Nova stays in the panel. Type nova
     in "Username" and press "Add Reviewer": the Reviewers panel lists
     Nova a second time, and "Reviewers Suggested by Author" disappears
     from the Review stage.
   - **Mailboxes**: Kay's holds the review request; Nova's, at the
     suggested address, the new reviewer's welcome email and the request.
     <sup>s</sup>
   - **Submission stage again**: "Reviewers Suggested by Author" still
     lists all three, with no action on any row.
   - **A submission moved on to Copyediting**: on a second submission of
     the same journal, moved on to Copyediting after review round 1 with
     its one suggestion, Kim Kept, still pending, open the Review stage:
     "Reviewers Suggested by Author" lists Kim with no "…" menu on the
     row; the Submission stage lists Kim with no action either.
   - **A submission declined in review**: on a third submission of the same
     journal, declined in review round 1 with its one suggestion, Dana
     Still, pending, open the Review stage: "Reviewers Suggested by Author"
     lists Dana, and the row's "…" menu holds "Add Reviewer".
   - **A submission with two review rounds**: on a fourth submission of the
     same journal, in review round 2 with its one suggestion, Remy Round (an
     account holding the Reviewer role), pending, open "Review Round 2" and
     then "Review Round 1": each page's "Reviewers Suggested by Author" lists
     Remy with the "…" menu. On the "Review Round 1" page press "Add
     Reviewer" in the row's menu and "Add Reviewer" in the window: that
     page's Reviewers panel lists Remy and "Reviewers Suggested by Author"
     disappears. Open "Review Round 2": its Reviewers panel does not list
     Remy, and it shows no "Reviewers Suggested by Author".
   - **Control**: a submission of the same journal with no suggestion shows
     the panel on neither stage. <sup>s2</sup>

3. **The suggestions list inside Add Reviewer**

   Given: Journal Manager, on a submission in review round 1 whose four
   suggestions are Kay Suggested and Dee Declined (both on the round from the
   start, not through "Add Reviewer", so their suggestions are still pending:
   Rule 11; Dee has declined the request), Pat Peer (the address belongs to
   the account of Patrick Peer, who holds the Reviewer role and is not on the
   round) and Nova Newcomer (no account carries the address).

   - **The list**: press the Reviewers panel's own "Add Reviewer": the
     window opens with a list "Select a Reviewer from Reviewer
     Suggestions" above "Locate a Reviewer". Pat's and Nova's entries show
     the full name, affiliation and reason with a "Select Reviewer" button
     (named "Select undefined" to screen readers [A8](#a8)); Kay's and
     Dee's show the notice "This reviewer has already been assigned to this
     review round." and no button.
   - **Pat's entry, an account with the Reviewer role**: press "Select
     Reviewer" on Pat's entry: this same window changes to "Selected
     Reviewer" with the name "Pat Peer", as the author typed it, a "Change"
     link and no email address; press "Add Reviewer": the Reviewers panel
     lists Patrick Peer. Press the Reviewers panel's "Add Reviewer" again:
     the list no longer has Pat's entry.
   - **Nova's entry, cancelled**: press "Select Reviewer" on Nova's entry:
     a second "Add Reviewer" window opens on top, on "Create New Reviewer"
     with "Given Name", "Family Name", "Email address" and "Affiliation"
     filled from the suggestion. Type nova in "Username" and press the inner
     window's "Cancel": it closes without asking, and Nova's entry still
     shows its "Select Reviewer" button; press "Select Reviewer" on Nova's
     entry again: the inner window opens with "Username" empty, what was
     typed discarded.
   - **Nova's entry, another email address**: in the inner window change
     "Given Name" to Nora and "Email address" to nora.newcomer@mail.test,
     type nora in "Username" and press "Add Reviewer": the inner window
     closes, Nova's entry stays in the list with its "Select Reviewer"
     button, and "Locate a Reviewer" does not list Nora. Press the "Close"
     arrow at the top of the outer window and press the Reviewers panel's
     "Add Reviewer" again: Nova's entry is still in the list, and "Locate a
     Reviewer" now lists Nora.
   - **Nova's entry, no account**: press "Select Reviewer" on Nova's entry,
     type nova in "Username" and press "Add Reviewer": the inner window
     closes, Nova's entry leaves the list (its emptied row stays as a gap
     [A9](#a9)), Nova appears under "Locate a Reviewer" with the notice
     Kay's entry shows and no button, and the outer window stays open.
   - **After closing**: press the "Close" arrow at its top: the Reviewers
     panel lists Kay, Dee, Patrick, Nora and Nova, and the Review stage's
     "Reviewers Suggested by Author" lists Kay and Dee alone, each with the
     "…" menu.
   - **Control**: on a submission of the same journal with no suggestion,
     "Add Reviewer" opens with no "Select a Reviewer from Reviewer
     Suggestions" list. <sup>s3</sup>

4. **The Funding Coordinator on a submission with suggestions**

   Given: Funding Coordinator assigned to a submission in review round 1
   whose two suggestions are Kay Suggested (an account holding the Reviewer
   role) and Nova Newcomer (no account).

   - **The two stages**: open the Submission stage and then the Review
     stage: each opens under a dialog titled "Error" in place of "Reviewers
     Suggested by Author" [A1](#a1); press its "OK" each time and go on.
   - **The list inside Add Reviewer**: on the Review stage, press the
     Reviewers panel's "Add Reviewer": the window opens with "Select a
     Reviewer from Reviewer Suggestions" listing both, each with "Select
     Reviewer". Press "Select Reviewer" on Kay's entry: this same window
     changes to "Selected Reviewer" with her name, a "Change" link and no
     email address; press "Add Reviewer": the Reviewers panel lists Kay (the
     "Error" dialog opens again as the window closes [A1](#a1); press "OK").
   - **"Create New Reviewer" as this role**: press the Reviewers panel's
     "Add Reviewer" again and "Select Reviewer" on Nova's entry: a second
     window opens on "Create New Reviewer", filled in; type nova in
     "Username" and press its "Add Reviewer": a browser alert reads "The
     current role does not have access to this operation."; press "OK":
     the form stays open with nova still in "Username", and the Reviewers
     panel does not gain Nova [A5](#a5). Press the "Close" arrow of the
     second window and then of the first; after each, press "OK" in the
     "Error" dialog [A1](#a1).
   - **Control**: Journal Manager, on the same submission's Review stage:
     no dialog opens and "Reviewers Suggested by Author" lists Nova and not
     Kay; on the Submission stage it lists both. <sup>s4</sup>

5. **Internal Review offers the list without the panel** {OMP}

   Given: Press Editor, on a monograph in Internal Review round 1 whose two
   suggestions are Nova Newcomer (no account) and Kay Suggested.

   - **Internal Review stage**: open it: no "Reviewers Suggested by Author"
     panel shows [OMP1](#omp1).
   - **The list inside Add Reviewer**: press the Reviewers panel's "Add
     Reviewer": the window opens with "Select a Reviewer from Reviewer
     Suggestions" above "Locate a Reviewer", listing both. Press "Select
     Reviewer" on Nova's entry: a second "Add Reviewer" window opens on
     "Create New Reviewer", filled from the suggestion; type nova in
     "Username" and press "Add Reviewer": the inner window closes and
     Nova's entry leaves the list; press the "Close" arrow: the internal
     round's Reviewers panel lists Nova.
   - **External Review stage**: record the decision "Send to External
     Review" and open the External Review stage: "Reviewers Suggested by
     Author" lists Kay only, her row ending in the "…" menu with "Add
     Reviewer"; the Reviewers panel's "Add Reviewer" window has Kay's
     entry alone under "Select a Reviewer from Reviewer Suggestions"; the
     round's Reviewers panel starts empty.
   - **Control**: the Submission stage's "Reviewers Suggested by Author"
     lists both, with no action, so the missing panel is Internal
     Review's alone. <sup>s5</sup>

6. **No suggestions on a preprint server** {OPS}

   Given: Author and Preprint Server Manager, on the seeded preprint
   server.

   - **The wizard**: Author: start a new submission; the wizard has no
     "Reviewer Suggestions" step.
   - **The setting**: Preprint Server Manager: Settings › Workflow has no
     "Review" tab, so "Reviewer Suggestion at Submission" cannot be
     switched on.
   - **The workflow screen**: the workflow screen of a posted preprint
     shows no "Reviewers Suggested by Author" panel.
   - **Control**: on a journal with the setting on, the same wizard carries
     the step (scenario 1) and the same screen the panel (scenario 2).
     <sup>s6</sup>

7. **Suggest a reviewer on a journal with two form languages** {OJS OMP}

   Given: Author, on their own draft in a journal whose primary language is
   English and which has French ticked beside it under "Forms".

   - **The "French" button**: on the "Reviewer Suggestions" step press "Add
     Reviewer Suggestion": the window opens with English boxes alone and a
     button "French". Press "French": a French box joins "Given Name",
     "Family Name", "Affiliation" and "Reasons for suggesting reviewer",
     while "Email address" keeps its one box. Press "French" again: the
     French boxes are gone.
   - **French filled alone**: press "French", type Camille in the French
     "Given Name", Université Laval in the French "Affiliation", "Elle
     connaît le domaine." in the French "Reasons for suggesting reviewer"
     and camille.roy@mail.test in "Email address", and press "Save": it is
     refused, with "This field is required." under the English "Given Name",
     "Affiliation" and "Reasons for suggesting reviewer".
   - **English filled too**: type Camille in the English "Given Name", Laval
     University in the English "Affiliation" and "Knows the field." in the
     English "Reasons for suggesting reviewer" and press "Save": the window
     closes and the panel lists "Camille" with the badge "Laval University".
   - **Screens in French**: open the draft with "/fr_CA" in place of "/en" in
     its address, go on to the same step and press the button at the panel's
     heading that adds a suggestion: the window opens with the French and the
     English boxes both on show.
   - **Control**: on a journal with English alone under "Forms" (scenario 1)
     the window has no "French" button. <sup>s7</sup>

8. **The setting switched off and on again** {OJS OMP}

   Given: Journal Manager, on a journal with "Reviewer Suggestion at
   Submission" on, which holds an Author's draft with one suggestion, Kay
   Suggested, and a submission in review round 1 with one pending suggestion,
   Nova Newcomer.

   - **The setting on**: the Review stage of the submission in review lists
     Nova under "Reviewers Suggested by Author", with the "…" menu.
   - **Switched off**: on Settings › Workflow › Review › "Setup" untick the
     box of "Reviewer Suggestion at Submission" and press "Save".
   - **The workflow screen**: on the submission in review, neither the
     Submission nor the Review stage shows "Reviewers Suggested by Author",
     and the Reviewers panel's "Add Reviewer" window opens with "Locate a
     Reviewer" and no "Select a Reviewer from Reviewer Suggestions" list.
   - **The draft's wizard**: on the Editor Dashboard's "All in submission
     stage" view press the draft's "Complete submission": the wizard has no
     "Reviewer Suggestions" step, and its "Review" step no "Reviewer
     Suggestions" block.
   - **Switched on again**: tick the same box and press "Save": both stages of
     the submission in review list Nova under "Reviewers Suggested by
     Author", on the Review stage with the "…" menu, and the "Add Reviewer"
     window lists Nova under "Select a Reviewer from Reviewer Suggestions".
     The draft's wizard has the "Reviewer Suggestions" step again, with "Kay
     Suggested" on it and in the "Review" step's block.
   - **Control**: while the box is unticked, both stages still show the
     Participants panel, and the draft's wizard still has "For the Editors"
     and "Review". <sup>s8</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a journal in French with French alone under "Forms", whose suggestion window offers English boxes too (Rule 13): few journals leave the site's primary language out of their forms
  - "Reviewers Suggested by Author" on a draft's own workflow screen (Rule 8a): it opens only by its typed address
- **Nothing new to test**:
  - Editor, assigned Section Editor and Guest Editor, a Production Editor not assigned to the submission, and Site Administrator (the Journal Manager's offer, scenarios 2 and 3)
  - Editor, Production Editor and Site Administrator on another's draft (Actors row 1; the Journal Manager's offer, scenario 1)
  - {OJS} a Guest Editor assigned to a draft (Actors row 1; the Section Editor's offer, scenario 1)
  - Reviewer and Reader (no screen offers them anything)
  - the first Add Reviewer window closed with Escape or a press beside it (Rule 10d; scenario 3 closes it with its "Close" arrow)
  - "Jump to next error" pressed again (Fields; it goes to the same box)
  - an "Edit" that changes an entry to another entry's address (Fields "Email address"; the refusal scenario 1 meets on adding)
  - "Close" asking after another changed box, a due date or "Review Type" (Rule 9b; the question scenario 2 meets after a typed "Username")
  - "Back to Search" on a form opened from the panel's row (Rule 9c; it leads to the window scenario 3 opens)
  - "Select Reviewer" in the window's list on a person with an account and no Reviewer role (Rule 10b; the second window of scenario 3, on the form scenario 2 fills)
- **Register carries it**:
  - A2 (the "ORCID iD" box with "Enable ORCID functionality" on)
  - A3 (a matched suggestion after the reviewer is unassigned or cancelled)
  - A6 (the same address accepted in another case)
  - A9 (the emptied entry's blank row)
  - A10 (the inner window's "Back to Search")
  - A12 (the panel's "Add Reviewer" on a suggested person already on the round, or added meanwhile by somebody else)
  - A5's "Enroll an Existing User as Reviewer" path for the Funding Coordinator (scenario 4 runs the "Create New Reviewer" one)
  - A13 ("Save" on the step in a second tab, after "Submit")
  - A14 (a suggested person whose account is disabled)
  - A15 (the panel's "Add Reviewer" on a row that is out of date)
  - A16 (a suggested reviewer who is also an editor on the submission)
- **Owned by another feature**:
  - the "For Reviewer Suggestion" guidance text (*Submission intake configuration*)
  - an assigned Production Editor's "You don't currently have access to that stage of the workflow." and a Site Administrator whose Journal Manager role was ended (*Workflow screen & stage access*)
  - the Funding Coordinator's "Complete submission" on a draft's row (*Submissions dashboard*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-29), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | The Funding Coordinator gets an error dialog on the stage instead of the suggestions panel | 🐞 | user-visible | issues (claude), 2026-10-04 — re-verified |
| [A5](#a5) | A Funding coordinator is offered "Add Reviewer" on a suggested person without an account, then refused | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A6](#a6) | A reviewer suggested twice in other capitals stays pending after being added, and adding them again fails | 🐞 | medium · crash: server | issues (claude), 2026-10-04 — re-verified |
| [A7](#a7) | The default reviewer-suggestion guidance authors read on submission misspells "valuable" as "valueable" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A8](#a8) | In Add Reviewer's suggestions list, screen readers hear every "Select Reviewer" button as "Select undefined" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A9](#a9) | After an editor adds a suggested reviewer in the Add Reviewer window, the suggestions list keeps an empty row | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A10](#a10) | "Back to Search" in a suggested reviewer's window nests a second search whose "Add Reviewer" shows raw code | 🐞 | medium · crash: script | issues (claude), 2026-10-04 — re-verified |
| [A11](#a11) | Authors suggesting a reviewer read "mention is there are any potential conflict of interest" for "if there are any potential conflicts" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A12](#a12) | Editors get a silent server error from "Add Reviewer" on a suggested person already reviewing the round | 🐞 | low · crash: server | issues (claude), 2026-10-07 — re-verified |
| [A13](#a13) | After "Submit", "Save" on a suggestion in a second tab fails without giving the reason | 🐞 | minor | — |
| [A14](#a14) | "Add Reviewer" on a suggested person whose account is disabled opens "Create New Reviewer", which always refuses them | 🐞 | minor | — |
| [A15](#a15) | "Add Reviewer" on a suggestion a colleague has just added opens an empty window under an "Error" dialog | 🐞 | minor · crash: server | — |
| [A2](#a2) | An ORCID iD typed on a suggestion is seen again only in the wizard's "Edit" window | ❓ | minor | — |
| [A3](#a3) | A matched suggestion is offered nowhere again, even after the reviewer is unassigned or cancelled | ❓ | minor | — |
| [A4](#a4) | The author loses sight of their suggestions the moment they submit | ❓ | minor | — |
| [A16](#a16) | "Add Reviewer" on a suggestion does not show the warning "Locate a Reviewer" gives for a person who can see the author's identity | ❓ | minor | — |
| [OMP1](#omp1) | Internal Review shows no panel, yet its Add Reviewer window offers the suggestions | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — The Funding Coordinator gets an error dialog on the stage instead of the suggestions panel** · 🐞 · user-visible.
A Funding Coordinator assigned to a submission opens its Submission or
Review stage on a journal with "Reviewer Suggestion at Submission" on, and
expects the stage as usual, with "Reviewers Suggested by Author" when the
author suggested someone. Instead a dialog titled "Error" opens, "The
current role does not have access to this operation.", with one button,
"OK", also when the submission carries no suggestion. No panel shows, so the
coordinator learns of the suggestions only inside the Add Reviewer window.
After "OK" the rest of the stage works, but the dialog comes back each time
either stage is opened, by the dashboard's "View" too, and each time a
window of the Review stage is closed ("Add Reviewer", "Upload/Select Files",
a reviewer's "Edit", "Library", "Notify"; not "Add discussion"), also when a
reviewer was just added. With the setting off no dialog opens. On a press's
Internal Review stage none opens with the stage, on closing the Add Reviewer
window or on adding a listed reviewer; closing the second window of
[A5](#a5) opens it there as well.
Basis: probe, 2026-12-29. <sup>f-a1</sup> <sup>t19</sup>

<a id="a2"></a>
**A2 — An ORCID iD typed on a suggestion is seen again only in the wizard's "Edit" window** · ❓ · minor.
With ORCID enabled the suggestion window offers an "ORCID iD" box and
checks its shape, but the saved iD shows again only in the wizard's "Edit"
window, before the submission is sent: not in the wizard's panel, the Review
step, the editors' panel or the Add Reviewer list, and the "Create New
Reviewer" form opened from the suggestion has no ORCID box, so the new
account never gets it.
Question: should the iD reach the editors and the created reviewer, or
should the box go? Lean: carry it into the panel row and the new reviewer's
profile; collecting a value no editor sees is the worse outcome.
Basis: probe, 2026-12-29. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — A matched suggestion is offered nowhere again** · ❓ · minor.
An editor turns a suggestion into a reviewer and later unassigns or cancels
that reviewer. The suggestion does not come back to the Review stage's
"Reviewers Suggested by Author" panel or to the Add Reviewer list; it is
still listed on the Submission stage (Rule 8a) but offered nowhere.
Question: should unassigning restore the suggestion? Lean: intended; the
suggestion served its purpose. An unassigned reviewer can be selected again
in "Locate a Reviewer", and a cancelled one is brought back with "Reinstate
Reviewer" in their row's menu.
Basis: probe, 2026-12-29. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — The author loses sight of their suggestions on submitting** · ❓ · minor.
After the final "Submit", the author's view of the workflow screen has no
suggestions panel on any stage, so the author cannot re-read what they
suggested, let alone correct a typo in an email address.
Question: should the author's view list the suggestions read-only? Lean:
list them read-only on the Submission stage; the author's own input is
otherwise invisible to them.
Basis: probe, 2026-12-29. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A Funding coordinator is offered "Add Reviewer" on a suggested person without an account, then refused** · 🐞 · low.
A Funding coordinator assigned to a submission whose author suggested
reviewers is offered to turn a suggested person who has no account into
a reviewer. "Select Reviewer" in the "Add Reviewer" window opens a second
window on "Create New Reviewer", filled in. Its "Add Reviewer" is refused
with a browser alert, "The current role does not have access to this
operation.", the form stays open and the person is not on the round. A
suggested person who has an account but no reviewer role opens the "Enroll an
Existing User as Reviewer" form instead and meets the same refusal. The
coordinator's role may not create reviewer accounts, and for that reason the
"Add Reviewer" window does not show the coordinator its own "Create New
Reviewer" link.

After the refusal "Cancel" and the "Close" arrow both close the second window
without asking and drop what was typed. The "Error" dialog of [A1](#a1) then
opens over the first window, also when the second was closed with nothing
sent. The first window's list is unchanged, and the dialog opens once more
when that window is closed. It needs "Reviewer Suggestion at Submission"
switched on.
Basis: probe, 2026-12-29. <sup>f-a5</sup> <sup>t20</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (OJS, OMP) walked what the report has as read in the code, "Enroll an Existing User as Reviewer" (`REVIEWER_SELECT_ENROLL_EXISTING`, `enrollReviewer`): the same browser alert, the form stays open, nobody is added; and it adds what follows the refusal, the second window closing unasked and the "Error" dialog over the first one, on closing it unsent too, and again on closing the first; the Cause (`PKPReviewerGridHandler::__construct()`, `SelectReviewerSuggestionListItem.vue` `select()`) is not touched (2026-12-29)

<a id="a6"></a>
**A6 — A reviewer suggested twice in other capitals stays pending after being added, and adding them again fails** · 🐞 · medium · crash: server.
An author suggesting reviewers while submitting adds a person, then adds
them again with the address typed in other capitals
("Kay.Suggested@Mailinator.com" after "kay.suggested@mailinator.com").
The same address typed exactly is refused with "The email has already
been taken."; this one is accepted as a second entry for the same
person. The editors then see the person twice in "Reviewers Suggested by
Author", with nothing to tell the two apart. Once an editor adds the
person as a reviewer from one entry, the other stays in the panel as a
pending suggestion for good: its "Add Reviewer" opens on the person's
new account, and pressing "Add Reviewer" there fails on the server with
no message and the window left open ([A12](#a12)). No screen removes the entry. It
happens on journals and presses whose database is PostgreSQL. The same
stuck entry follows from a single suggestion whose address differs only
in capitals from a reviewer's existing account, once the editor adds
that reviewer through the Add Reviewer window's list of suggestions.
Basis: probe, 2026-12-29. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — The default reviewer-suggestion guidance authors read on submission misspells "valuable" as "valueable"** · 🐞 · low.
On the submission form's "Reviewer Suggestions" step, the text beside the
list says "This can help streamline the review process and provide
valueable input for the editorial team." The text is the journal's "For
Reviewer Suggestion" guidance (Settings › Workflow › "Submission" ›
"Author Guidance"), which every journal and press gets by default. Only
the English text is misspelt. Each journal and press holds its own copy
of the text, made when it was created or upgraded to 3.5. Correcting the
default reaches only those created afterwards: existing ones keep the
misspelt copy until a manager edits the box. Basis: probe, 2026-12-29.
<sup>f-a7</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (OJS, OMP) read the guidance text to the left of the list at 1280 pixels and wider, and above it only at 1024 and narrower, where the report's Summary and step 8 say "above"; its Cause (`default.submission.step.reviewerSuggestions` in `lib/pkp/locale/en/default.po`) is not touched (2026-12-29)

<a id="a8"></a>
**A8 — In Add Reviewer's suggestions list, screen readers hear every "Select Reviewer" button as "Select undefined"** · 🐞 · low.
In "Select a Reviewer from Reviewer Suggestions" every "Select Reviewer"
button carries the hidden name "Select undefined", where the same button
in "Locate a Reviewer" reads "Select {name}". That hidden name is what a
screen reader reads out for the button, so a screen-reader user cannot
tell the entries' buttons apart; sighted use is unaffected. The list is
in the Add Reviewer window of a submission's review round, on a journal
or press that has switched on "Reviewer Suggestion at Submission" and
whose author suggested reviewers. Basis: probe, 2026-12-29.
<sup>f-a8</sup>

<a id="a9"></a>
**A9 — After an editor adds a suggested reviewer in the Add Reviewer window, the suggestions list keeps an empty row** · 🐞 · low.
An editor turns a reviewer suggestion into a reviewer from the Add
Reviewer window's "Select a Reviewer from Reviewer Suggestions" list:
"Select Reviewer" on the entry opens a second "Add Reviewer" window on
top. After pressing "Add Reviewer" in that second window, the entry's
text leaves the list but its row stays behind as blank space, with
nothing in it to click. Closing the window and opening it again clears
the gap. Nothing is lost: the reviewer is added, and the remaining
entries work. It happens for a suggested person who has no account or no
Reviewer role; one who already holds the Reviewer role is selected in
the same window and is unaffected. The list needs "Reviewer Suggestion
at Submission", which is off by default. Basis: probe, 2026-12-29.
<sup>f-a9</sup>

<a id="a10"></a>
**A10 — "Back to Search" in a suggested reviewer's window nests a second search whose "Add Reviewer" shows raw code** · 🐞 · medium · crash: script.
An editor opens Add Reviewer and presses "Select Reviewer" on an
author's suggestion. A second "Add Reviewer" window opens over the
first, on a form that would create that person's account (or give an
existing account the Reviewer role). If the editor then decides to
invite someone else, "Back to Search" is that form's only link back to
the list. Pressing it does not bring the list back: the second window
fills with a complete second copy of the Add Reviewer search (the
submission's authors, the suggestions, "Locate a Reviewer"), while the
first window stays open beneath it. The editor can pick a reviewer in
that second search and the window shows the choice, but its "Add
Reviewer" takes the browser off the workflow to a page of raw code
reading
`{"status":false,"content":"","elementId":"0","events":[]}`. No review
request goes to the reviewer. Nothing was created or changed before
this: the form was only shown, so no account, role or review assignment
exists. The browser's Back button returns to the workflow, under the notice
"You must select a reviewer". "Create New Reviewer", "Enroll Existing User",
"Change" and "Cancel" in the second search do nothing.

Two things there do work. "Select Reviewer" on a suggestion for a person
with no account or without the Reviewer role opens a third window, whose
"Add Reviewer" adds that person. And a reviewer picked in the second search
is chosen in the first window as well: closing the second one ("Close",
Escape or a press beside it, none of which asks) shows them there on
"Selected Reviewer", and "Add Reviewer" there sends the request.

Each "Back to Search" also makes the page's script fail twice, which shows
only in the browser's console. It happens on a journal or press with
"Reviewer Suggestion at Submission" switched on, and only for a suggested
person with no account or without the Reviewer role: only those open the
second window. A person who already reviews for the journal is selected in
the first window.
Basis: probe, 2026-12-29. <sup>f-a10</sup> <sup>t26</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (OJS, OMP) shows that the Summary's "That second search does not work" is too wide: "Select Reviewer" on a suggestion there opens a third window that adds the person, while "Create New Reviewer", "Enroll Existing User", "Change" and "Cancel" there do nothing; the choice also lands in the first window, which sends the request once the second is closed, a way round the report has only as picking the reviewer again; and the inner "Enroll an Existing User as Reviewer" window, which the report has as read in the code, is walked and does the same; the Cause (`ReviewerForm::getAdvancedSearchAction()`, `EnrollExistingReviewerForm::fetch()`, `AdvancedReviewerSearchHandler`, `AddReviewerFormHandler`, `SelectReviewerSuggestionListItem.vue` `select()`) is not touched (2026-12-29)

<a id="a11"></a>
**A11 — Authors suggesting a reviewer read "mention is there are any potential conflict of interest" for "if there are any potential conflicts"** · 🐞 · low.
An author who suggests a reviewer on the submission form's "Reviewer
Suggestions" step opens "Add Reviewer Suggestion" and reads, under
"Reasons for suggesting reviewer": "Please share why you are
recommending this reviewer and mention is there are any potential
conflict of interest." It should say "mention if there are any potential
conflicts of interest". The same help shows when the author presses
"Edit" on a suggestion already in that step's list. The German and
Slovenian translations carry slips of their own. Basis: probe,
2026-12-29. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — Editors get a silent server error from "Add Reviewer" on a suggested person already reviewing the round** · 🐞 · low · crash: server.
On the Review stage, an editor presses "Add Reviewer" on a row of
"Reviewers Suggested by Author" for a person who is already a reviewer
on the round. The Add Reviewer window opens with that person already
picked, and its "Add Reviewer" button fails on the server. No message
shows and the window stays open. The button stays grey with the spinner
turning, so it cannot be pressed again there; "Close" leaves without
asking. There are two ways in:

- **Two windows open at once**, on any database. Two editors (or one editor
  in two browser tabs) open the same suggestion's "Add Reviewer", and the
  second one to press it after the first has added the person gets the
  error. The "Enroll an Existing User as Reviewer" and "Create New Reviewer"
  forms fail in the same way; no second account is made. The suggestion is
  gone from the panel once the page is loaded again.
- **A row left behind for good**, on PostgreSQL only. The suggested address
  differs in letter case from the reviewer's account
  ([pkp-e2e#856](https://github.com/pkp/e2e/issues/856)), and the person was
  added in "Locate a Reviewer" or as [A6](#a6) says. The panel keeps offering
  "Add Reviewer" on a person already reviewing, and every press fails. No
  screen lets the editor remove the row. Added from its own row, such a
  suggestion leaves the panel as any other.

Fixing pkp-e2e#856 stops new rows of that second kind; the first way in,
and the server failing where it should refuse, remain (Rule 9).
Basis: probe, 2026-12-29. <sup>f-a12</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (OJS, OMP) adds that the button stays grey under a turning spinner, that the two-editors way in fails the same on "Enroll an Existing User as Reviewer" and "Create New Reviewer" (`enroll-reviewer`, `create-reviewer`), with no second account and the row gone after a reload, and that the letter-case row is left behind only when the person is added by another route than that row; the Cause's two throws (`ReviewerForm::execute()` through `_isValidReviewer()`, `PKPReviewerGridHandler::getReviewerForm()`) are the same, and the fix's check on `reviewerId`, which leaves the Create and Enroll forms out, is to be tried on those two (2026-12-29)

<a id="a13"></a>
**A13 — After "Submit", "Save" on a suggestion in a second tab fails without giving the reason** · 🐞 · minor.
The author submits in one browser tab with the wizard's "Reviewer
Suggestions" step still open in another. There "Save" in "Add Reviewer
Suggestion" or "Edit" keeps the window open under the notice "An unexpected
error has occurred. Please reload the page and try again." "Delete Reviewer
Suggestion" opens a dialog titled "Error" that does give the reason: "Add,
update or delete of reviewer suggestion for completed submission is
restricted." None of them changes anything. Expected: that reason on "Save"
too.
Basis: probe, 2026-12-29. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — "Add Reviewer" on a suggested person whose account is disabled opens "Create New Reviewer", which always refuses them** · 🐞 · minor.
The form opens filled in, as if no account carried the address. With a
"Username" given, "Add Reviewer" is refused with the page notice "The
selected email address is already in use by another user."; the window, what
was typed and the suggestion stay. Nothing says that the account is disabled.
Expected: to be told so, in place of a form that cannot succeed.
Basis: probe, 2026-12-29. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — "Add Reviewer" on a suggestion a colleague has just added opens an empty window under an "Error" dialog** · 🐞 · minor · crash: server.
"Reviewers Suggested by Author" does not refresh by itself, so an editor's
open page still offers "Add Reviewer" on a person a colleague has added
meanwhile. Pressing it fails on the server: the window opens with nothing in
it, under a dialog titled "Error", "An unexpected error has occurred. Please
reload the page and try again.", with "OK". "OK" leaves the empty window; its
"Close" arrow closes it, and the panel then drops the row. It is the same
whether the person holds the Reviewer role, has an account without it or has
none. Expected: a message that the person has been added already. (With both
editors' windows open before the first press, the failure is
[A12](#a12)'s.)
Basis: probe, 2026-12-29. <sup>f-a15</sup>

<a id="a16"></a>
**A16 — "Add Reviewer" on a suggestion does not show the warning "Locate a Reviewer" gives for a person who can see the author's identity** · ❓ · minor.
For a reviewer who is also an editor assigned to the submission, "Locate a
Reviewer" shows "This reviewer is locked because they have been assigned a
role which allows them to view the author's identity. …" with "Unlock"
([→ Reviewer assignment & management](U27-reviewer-assignment-and-management.md#search),
Rule 7). The suggestion's "Add Reviewer" opens on "Selected Reviewer" with
that person and adds them as Anonymous Reviewer/Anonymous Author with no such
text.
Question: should the suggested person carry the same warning? Lean: yes, the
warning is there to be read before the request goes out.
Basis: probe, 2026-12-29. <sup>f-a16</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Internal Review shows no panel, yet its Add Reviewer window offers the suggestions** · ❓ · minor.
On a press the "Reviewers Suggested by Author" panel appears on the
Submission and External Review stages only. The Internal Review stage
shows no panel, but its Add Reviewer window still opens with "Select a
Reviewer from Reviewer Suggestions" above "Locate a Reviewer", and a
suggestion turned into an internal reviewer there is gone from the External
Review panel and list later on, while that round's Reviewers table starts
empty.
Question: do the author's suggestions apply to internal review? Lean: the
panel's absence is the intent (suggestions target external review) and the
list inside Internal Review's Add Reviewer is the leak.
Basis: probe, 2026-12-29. <sup>f-omp1</sup>

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` (3.5.0.7), 2026-12-29: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS).
"Live-probed 2026-12-29" is the drive of this version (the commits above) on
OJS and OMP, with OPS for its absences, on scratch contexts and PostgreSQL,
each fact in at least two runs per app. Its kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U31-stable-3_5_0/K1/k1.js` (who
sees and does what, the setting on and off, the Funding Coordinator),
`K2/k2.js` (the wizard, the suggestion window, languages, ORCID),
`K3/k3.js` (the editors' panel and its "Add Reviewer", side effects) and
`K4/k4.js` (the list inside Add Reviewer, what retires a suggestion). The
probes dated 2026-09-06 were driven on the apps' development line; they stay
as the history of a claim whose code reads the same here. The walks dated
October 2026 are the issue reports'; each took in `stable-3_5_0`, at the
commits the report names.

<a id="fn-a"></a>
**a** — Roles. The service behind every screen here is `PKP\API\v1\reviewers\suggestions\ReviewerSuggestionController` (`submissions/{submissionId}/reviewers/suggestions`: `GET`, `GET {suggestionId}`, `POST`, `PUT {suggestionId}`, `DELETE {suggestionId}`); `getRouteGroupMiddleware()` gates the whole group on `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR` and `ROLE_ID_AUTHOR`, not `ROLE_ID_ASSISTANT` (finding A1), and `authorize()` adds `SubmissionAccessPolicy` plus, for `add`/`edit`/`delete`, `SubmissionIncompletePolicy` with the message `user.authorization.submission.complete.reviewerSuggestionRestrict` ("Add, update or delete of reviewer suggestion for completed submission is restricted."), so writes work only on a draft. The wizard is `PKP\pages\submission\PKPSubmissionHandler` (roles Author, Section Editor, Manager, Site Admin). The editors' panel is pushed by `workflowConfigEditorialOJS.js` only (`getSecondaryItems` of `WORKFLOW_STAGE_ID_SUBMISSION` and `WORKFLOW_STAGE_ID_EXTERNAL_REVIEW`, guarded by `pageInitConfig.publicationSettings.isReviewerSuggestionEnabled`, which `PKPDashboardHandler` sets from the context's `reviewerSuggestionEnabled`); `workflowConfigAuthorOJS.js` and `workflowConfigAuthorOMP.js` never push `ReviewerSuggestionManager`, so the author view has none. The row action opens `ReviewerGridHandler::showReviewerForm`, whose `PKPReviewerGridHandler::__construct()` grants review-round operations to Manager, Site Admin and Sub-editor, and to Assistant minus `createReviewer`, `enrollReviewer` and `gossip`. OPS: `ops/schemas/context.json` has no `reviewerSuggestionEnabled`, `ops/schemas/submission.json` no `reviewerSuggestions`, `ops/api/v1/submissions/index.php` does not mount the controller (OJS and OMP do), and `PKPReviewSetupForm::addReviewSuggestionControl()` adds the checkbox only when the context schema carries the property. Live-probed 2026-09-06 (Purpose; the OPS absence; Actors terms and rows 1–4), OJS and OMP scratch journals with the setting switched on through Settings › Workflow › Review, OPS scratch server and `publicknowledge` read-only on all three: the seeded `admin`, whom a scratch journal enrols as its Journal Manager, saw the panel on both stages and the row's "Add Reviewer" menu; OMP's `registry/userGroups.xml` defines no guest-editor group (OJS's does); the panel and menu showed for manager, editor, section editor and (OJS) guest editor, never for the author's view; the Funding Coordinator's dialog is note f-a1. Row 1: the manager opened a draft's wizard with the step by its address and from the Editor Dashboard ("All in submission stage", the row "Incomplete" › "Complete submission"; the dashboard has no "Incomplete" view); a section editor, another author, a reviewer and a reader typing the address landed on `user/authorizationDenied?message=user.authorization.roleBasedAccessDenied` (the unassigned sub-editor fails `SubmissionAccessPolicy` on a draft). OPS: no Review tab under Settings › Workflow on the scratch server or `publicknowledge`, `settings/workflow#review` changes nothing, the wizard has no such step (`PKPSubmissionHandler::getSteps()`: Details, Upload Files, Contributors, For Readers, Review), and the manager's workflow screen of a posted preprint shows Production Tasks & Discussions and Participants only. Live-probed 2026-12-29 (Purpose; Actors terms and rows 1–4; the OPS absence), OJS, OMP, OPS: the panel on both stages, the row's menu and the window's list for manager, editor, an unassigned Production Editor, assigned section editor, (OJS) assigned guest editor and `admin` as Journal Manager, each of whom added one person from the row and one from the list. A Production Editor assigned as such: "You don't currently have access to that stage of the workflow." on both stages, as an assigned Copyeditor and Layout Editor. `admin` with the manager role ended (in the database) and signed in anew: with Reader left, every page under the "Error" dialog and no panel; with Section Editor left, the panel on an assigned submission, and on any other a script error, `TypeError: object is not iterable (cannot read property Symbol(Symbol.iterator))`, with nothing below the header (*Workflow screen & stage access* A8). The author's view: no panel on any stage. On the Roles list the Funding coordinator is the one Assistant role with Submission and Review ticked; the press's list has no Guest Editor. OPS: no "Review" tab for the manager and the Site Administrator, on the seeded server and on one made on "Create Server"; the wizard's five steps as above; no panel on an unposted or a posted preprint.

<a id="fn-p"></a>
**p** — Pointers and definitions. These sentences say where another spec's rules live, or define a term whose claims are Rules 2–5 and 11; they claim no screen of this spec's own and were declared, not driven, at the 2026-09-06 claim check. The screen facts they carry in passing were seen that day on the chunk snapshots: the panel sits under "PARTICIPANTS" on both stages; the setting's box reads "Allow authors to suggest potential reviewers at submission process"; the Add Reviewer window's "Locate a Reviewer", "Create New Reviewer" and "Enroll Existing User" modes exist as *Reviewer assignment & management* describes them. They were declared again at the 2026-12-29 drive; the five anchors the Cross-feature bullets link exist in this version's specs.

<a id="fn-b"></a>
**b** — The window is `PKP\components\forms\submission\ReviewerSuggestionsForm` (id `reviewerSuggestions`, `POST`): `FieldText('givenName', isMultilingual, isRequired)`, `FieldText('familyName', isMultilingual)`, `FieldText('email', isRequired)`, `FieldText('affiliation', isMultilingual, isRequired)`, `FieldRichTextarea('suggestionReason', isMultilingual, isRequired, label reviewerSuggestion.suggestionReason, description reviewerSuggestion.suggestionReason.description)`, and `FieldText('orcidId', label user.orcid, tooltip orcid.about.orcidExplanation)` inserted `FIELD_POSITION_AFTER 'email'` when `OrcidManager::isEnabled()`. Server rules, `formRequests/AddReviewerSuggestion::rules()`: `givenName` required, `familyName` sometimes, `email` required + `email` + `Rule::unique('reviewer_suggestions')` scoped to the submission (`EditReviewerSuggestion` ignores the row being edited), `affiliation` required, `suggestionReason` required, `orcidId` nullable + `orcid`; `HasMultilingualRule` takes the context's `getSupportedFormLocales()` plus the site primary locale. Messages: `validator.required` "This field is required.", `validator.email` "This is not a valid email address."; the `orcid` rule's message as shown is "The ORCID iD you specified is invalid. Please include the full URI (e.g. "https://orcid.org/0000-0002-1825-0097")." (not `validator.orcid`'s "This is not a valid ORCID."), and it refuses the bare 16-digit form as well. The submit button is `FormComponent`'s default `common.save` "Save". Upstream `cypress/tests/data/60-content/ZzeddSubmission.cy.js` presses "Save" empty and expects "This field is required." on `givenName`, `email`, `affiliation` and `suggestionReason`. Live-probed 2026-09-06 (Fields; Rule 13; the ORCID cross-feature line), OJS and OMP: the on-screen label read "Email" (`* Required`) there and is "Email address" on this version (below); the help under "Reasons for suggesting reviewer" reads, letter for letter, "Please share why you are recommending this reviewer and mention is there are any potential conflict of interest." (the "is there" is the screen's); "Save" on the empty window shows the four "This field is required." messages plus the summary "Please correct 4 errors. Go to Given Name: This field is required. … Jump to next error" (where it stands and which part is on show: note t21) and leaves "Save" disabled; test run 2026-09-06 (scenario 1), OJS and OMP: with "Given Name" alone filled, three "This field is required." and "Please correct 3 errors. Go to Email … Go to Affiliation … Go to Reasons for suggesting reviewer …" stayed up and "Save" stayed disabled (the first run's "Save" press resolved to the disabled button 24 times), still disabled after "Email" and "Affiliation", enabled only once the reason was typed (lib/ui-library `FormPage.vue` disables the button while any error remains on the form's page); `not-an-email` gets the email message; a second entry with the same address, and an edit to another entry's address, get "The email has already been taken." (`validator.unique`, the `Rule::unique` match is case-sensitive: the same address in capitals saved as a second entry, finding A6); `1234` and the bare `0000-0002-1825-0097` get the ORCID message, `https://orcid.org/0000-0002-1825-0097` saves; the box carries the tooltip "ORCID is an independent non-profit organization … Learn more at https://orcid.org.". Languages: a scratch context has one form language until French is ticked under Settings › Website › Setup › Languages "Forms"; then the window opens with the single `-en` boxes and a "French" button that adds `givenName-fr_CA`, `familyName-fr_CA`, `affiliation-fr_CA` and a second reason editor (`…suggestionReason-control-fr_CA_ifr`), while `email` and `orcidId` stay single. ORCID: Settings › Users & Roles › ORCID, "Enable ORCID functionality" unticked removes the "ORCID iD" box, ticked restores it; a scratch context created with `orcid: {enabled: true}` arrives with it ticked. Live-probed 2026-12-29 (Fields; Rule 13), OJS and OMP: the boxes in order "Given Name", "Family Name", "Email address", "ORCID iD" (ORCID on), "Affiliation", "Reasons for suggesting reviewer", the same in "Add Reviewer Suggestion" and "Edit". The empty "Save" sends nothing; a malformed address, a taken one and a wrong iD come back from the server with the page notice (note t21). Three malformed addresses, spaces alone in "Given Name" and "Affiliation", the taken address on add and on "Edit" refused; the twin in capitals, the same address on another draft, an entry with no family name and the signed-in author's own address saved. "Jump to next error" pressed three times stayed at "Given Name" (the shared form's fault, no entry here). ORCID: `1234`, the bare iD, `http://…`, `orcid.org/…`, a wrong last digit and a trailing slash refused. Languages: `PKPSubmissionHandler` hands the form `getSupportedFormLocales()` plus the site's primary locale. With English and French ticked under "Forms", English screens open the English boxes and a "French" button that adds and, pressed again, removes the French ones, French screens open both sets, and French boxes filled alone are refused; a journal in French with French alone ticked shows both sets on English screens, and French boxes with an English button on French ones; with one form language the window has one set on French screens too.

<a id="fn-c"></a>
**c** — `PKPSubmissionHandler::getSteps()` inserts `getReviewerSuggestionsStep()` (id `reviewerSuggestions`, name and reviewName `submission.reviewerSuggestions` "Reviewer Suggestions", section description the context's `reviewerSuggestionsHelp`, review template `submission/review-reviewer-suggestions.tpl`) after the editors step when `reviewerSuggestionEnabled`; `getReviewerSuggestionsListPanel()` builds `PKP\components\listPanels\ReviewerSuggestionsListPanel` (id `reviewerSuggestions`, title "List of Reviewer Suggestions", `canEditPublication` true). `ReviewerSuggestionsListPanel.vue`: header button `grid.action.addReviewerSuggestion` "Add Reviewer Suggestion" and the per-item `common.edit` / `common.delete` are guarded by `publication.status !== STATUS_PUBLISHED && canEditPublication`, always true in the wizard; item title `localize(item.fullName)` + `Badge` `localize(item.affiliation)`, subtitle `item.email`; `formSuccess()` after a `POST` pushes the returned item into `submission.reviewerSuggestions` (`SubmissionWizardPage.vue::setReviewerSuggestion`), so the store is the API, not the wizard's autosave. `ListPanel.vue` falls back to `common.noItemsFound` "No items found." when no `emptyLabel` is given, and this panel gives none. `reviewerSuggestionsHelp` defaults to `default.submission.step.reviewerSuggestions` (migration `I4787_AddReviewSuggestionHelp`) and is edited in `SubmissionGuidanceSettings::addReviewSuggestionGuidanceDetail()` (`FieldRichTextarea('reviewerSuggestionsHelp')`, label `submission.forReviewerSuggestion` "For Reviewer Suggestion", description `manager.setup.workflow.reviewerSuggestionsHelp.description`), a form headed `manager.setup.workflow.guidance` "Author Guidance". Live-probed 2026-09-06 (Rules 1–3), OJS and OMP: the rail ends in For the Editors, "5 Reviewer Suggestions", "6 Review" (`getSteps()` puts Details, Upload Files and Contributors before them); the default guidance in full is "When submitting, you have the option to suggest several potential reviewers. This can help streamline the review process and provide valueable input for the editorial team. Please choose reviewers who are expert in your field and have no conflict of interest with your work. This feature aims to enhance the review process and support a more efficient experience for both authors and editorial team." (the misspelling is in `default.submission.step.reviewerSuggestions`, finding A7); the panel has "Add Reviewer Suggestion" and reads "No items found." when empty; its title is `submission.reviewerSuggestions.list` "List of Reviewer Suggestions" at `h3` under the step's `h2` "Reviewer Suggestions" (pkp/pkp-lib#9358, lib/pkp `6e1d2ebaa0` and lib/ui-library `59b506c784`, 2026-12-16; walked that day on `stable-3_5_0`, OJS and OMP, at the merged tips with `shared/playwright/checks/sync/pkp-lib-9358/outline.js`); an entry shows the full name, the affiliation as a badge, the address on the next line, "Edit" and "Delete"; each "Save" is its own `POST …/reviewers/suggestions` before any "Continue", and entries survive "Save for Later" and a reopen from My Submissions ("Complete submission" on the Incomplete row). Live-probed 2026-12-29 (Rules 1–3; Settings "For Reviewer Suggestion"), OJS and OMP: the step, the default text and the panel as above; the guidance text to the left of the panel at 1280 and 1920 pixels, above it at 1024, 768 and 400; a custom text on the next wizard visit, the old one in a wizard already open, no text at all with the box emptied; the default text also on a journal and a press made on "Create Journal" / "Create Press". One request per "Save", also on a double click; the entry kept when the page was left at once with no "Continue".

<a id="fn-d"></a>
**d** — `ReviewerSuggestionsListPanel.vue::openEditModal()` fetches `GET …/suggestions/{id}`, fills the form, sets `method: 'PUT'` and titles the side modal `grid.action.edit` "Edit"; `openDeleteModal()` opens `openDialog({title: grid.action.deleteReviewerSuggestion, message: grid.action.deleteReviewerSuggestion.confirmationMessage, actions: [{label: grid.action.deleteReviewerSuggestion, isWarnable}, {label: common.cancel}]})` and on confirm sends `POST` with `X-Http-Method-Override: DELETE`, then filters the item out of `submission.reviewerSuggestions`. Strings: "Delete Reviewer Suggestion", "Are you sure you want to remove this suggestion? This action can not be undone." (the message takes no name, although the call passes one), "Cancel". The upstream Cypress test cancels once and confirms once, expecting one then zero `li.listPanel__item`. Live-probed 2026-09-06 (Rules 4–5), OJS and OMP: the "Edit" window opens prefilled, the reason included, and "Save" replaces the entry in place; the window's close control with an unsaved change closed it at once with no dialog and the entry unchanged; the delete dialog's "Cancel" keeps the entry and "Delete Reviewer Suggestion" removes it down to "No items found.". Live-probed 2026-12-29 (Rules 4–5), OJS and OMP: as above; the edited entry in its place on the open page and last after a reload in both runs, in its old place in a trial run (`maps/Schema.php` asks for no order); "Close", Escape and a press beside the window, on "Add Reviewer Suggestion" and on "Edit", with the caret in the changed box and out of it, closed unasked and kept nothing; a reload with the window open the same, with no browser question.

<a id="fn-e"></a>
**e** — `lib/pkp/templates/submission/review-reviewer-suggestions.tpl`: `h3` `{$step.reviewName}`, an "Edit" `pkp-button` calling `openStep('reviewerSuggestions')`, then either a `notification type="warning"` with `submission.wizard.noReviewerSuggestions` when `!submission.reviewerSuggestions?.length`, or one `li` per suggestion with `localize(fullName)`, `email`, `localize(affiliation)`. No submit-time validation names `reviewerSuggestions` (`api/v1/submissions` has no reference), so the empty warning is advisory. After submit the author has no reading surface (note a) and the API refuses writes (`SubmissionIncompletePolicy`). Live-probed 2026-09-06 (Rules 6–7), OJS and OMP: the Review step's block is headed "Reviewer Suggestions" with "Edit" (which lands on "5 Reviewer Suggestions"), each entry the full name, then the address, then the affiliation, no reason; with none, the warning "No reviewers have been suggested for this submission." and "Submit" then the dialog's "Submit" complete the submission ("Submission complete"). Rule 7: the author's workflow view of submissions with no, one and a seeded suggestion showed no panel or text on Submission, Review (OMP: Internal and External Review), Copyediting or Production, while the manager's view of the same submissions showed "Reviewers Suggested by Author". Live-probed 2026-12-29 (Rules 6–7), OJS and OMP: as above, on submissions with suggestions, with none and in review; after "Submit" the draft's old address and the browser's Back both show "Submission complete". The second tab is note f-a13.

<a id="fn-f"></a>
**f** — `ReviewerSuggestionManager.vue`: root `v-if="reviewerSuggestionManagerStore.reviewerSuggestionsList.length > 0"`, heading `editor.submission.reviewerSuggestions` "Reviewers Suggested by Author", one `li` per item with `UserAvatar` (`displayInitials`), `fullName`, `affiliation`, `suggestionReason` (`v-strip-unsafe-html`), and a `DropdownActions` (`button-variant="ellipsis"`, label `` `${fullName} ${common.moreActions}` ``) rendered `v-if="atActiveReviewStage()"`. `reviewerSuggestionManagerStore.js`: `relativeUrl` is `…/reviewers/suggestions?approved=false` when `props.reviewRoundId` is set (the Review stage) and `…/reviewers/suggestions` otherwise (the Submission stage, whose config passes `selectedReviewRound?.id`, undefined there); `reviewerSuggestionsList` further drops items with `reviewerId` only when `reviewRoundId` is set; `atActiveReviewStage()` = `reviewRoundId && submissionStageId === WORKFLOW_STAGE_ID_EXTERNAL_REVIEW && submissionStageId === submission.stageId`. `getMany()` honours `?approved=` through `scopeWithApproved`. OMP: `useWorkflowConfigOMP.js` deep-merges `workflowConfigEditorialOJS` with `workflowConfigEditorialOMP`, which overrides only `getActionItems` of the Submission stage and defines `WORKFLOW_STAGE_ID_INTERNAL_REVIEW` with its own `getSecondaryItems` (no `ReviewerSuggestionManager`), so the panel inherits on Submission and External Review and is absent on Internal Review; `atActiveReviewStage()` is false on stage 2 regardless. Setting off: `isReviewerSuggestionEnabled` false → the item is never pushed; the rows stay in `reviewer_suggestions`. Upstream Cypress ("Submission has reviewer suggestion section visible") expects the heading with no "More Actions" button on the Submission stage, no heading after `disableReviewerSuggestion()`, and one "More Actions" per suggestion once the submission is in review. Live-probed 2026-09-06 (Rule 8, 8a–8d, both ends), OJS and OMP, as manager, section editor and site admin: the panel under "PARTICIPANTS" on the Submission stage and Review round 1; none on a submission with no suggestion, none once the last pending one was matched, none on Copyediting; rows read initials, full name, affiliation, reason; the Submission stage kept all four rows with no button after three were matched and after Copyediting, the Review stage went 4 → 3 → 2 → 1 with a "{name} More Actions" button holding one item, "Add Reviewer", and after "Accept Submission" listed the pending row without the menu; untick and "Save" removed the panel from every stage, tick and "Save" brought it back with the same names. OMP: no panel on Internal Review, the panel on the External Review round. Live-probed 2026-12-29 (Rules 8, 8a–8d), OJS and OMP, manager and section editor: the panel, its rows and their menus as above in submission, in review, in Copyediting, in Production, after a return from Copyediting (the menus back) and with review skipped; a submission declined in review keeps the menus, and "Add Reviewer" there opened the window (nobody was added). On a submission with two rounds both pages carried the panel with its menus; added from Round 1's page, the person stood under Round 1 with Round 2 "No Items", and the row had left both. A draft's workflow screen, opened by its address (`dashboard/editorial?workflowSubmissionId={id}`, where `workflow/access/{id}` lands for a draft as well: *Workflow screen & stage access*, Rule 2a), lists the draft's suggestions on "Submission" with no menu.

<a id="fn-g"></a>
**g** — `useReviewerSuggestionManagerActions.js::reviewerSuggestionApprove()` opens the legacy modal `grid.users.reviewer.ReviewerGridHandler` op `showReviewerForm` titled `editor.submission.addReviewer` "Add Reviewer" with `reviewerSuggestionId` and `selectionType` = `REVIEWER_SELECT_ADVANCED_SEARCH` when `existingUserId && hasExistingReviewerRole`, `REVIEWER_SELECT_ENROLL_EXISTING` when `existingUserId` only, else `REVIEWER_SELECT_CREATE`. `PKPReviewerGridHandler::getReviewerForm()` loads the `ReviewerSuggestion`, throws on an unknown id and on `isApproved()`, and hands it to the form. Prefill: `AdvancedSearchReviewerForm::initData()` sets `reviewerId` to the existing user and `fetch()` assigns `reviewerName` (`existingUser->getFullName()`) and nothing for the email, so `advancedSearchReviewerForm.tpl` skips its `{if !isset($reviewerId)}` block ("Locate a Reviewer") and shows `editor.submission.selectedReviewer` "Selected Reviewer"; `EnrollExistingReviewerForm::initData()` sets `userId` and `selectedUser` = `fullName (email)`; `CreateReviewerForm::initData()` sets `familyName`, `givenName`, `email`, `affiliation` (not `orcidId`). Each template carries `reviewerSuggestionId` as a hidden field. The model's `existingUser` is `Repo::user()->getByEmail($this->email)` and `hasExistingReviewerRole` is `existingUser->hasRole([ROLE_ID_REVIEWER], contextId)`. Live-probed 2026-09-06 (Rule 9, all three modes), OJS and OMP: "Selected Reviewer" (what stands beside it: note t23) with no "Locate a Reviewer" and no suggestions list, the "Review Request" template already in the message box under "Choose a predefined message to use, or fill out the form below." and both due dates set four weeks out; "Enroll an Existing User as Reviewer" with "Search By Name*" holding "{name} ({email})", "Enroll the user with this reviewer user group*" set to its only option ("Reviewer" on OJS, "External Reviewer" on OMP), a ticked masthead box and "Back to Search" above; "Create New Reviewer" with "Given Name*", "Family Name", "Email address*", "Affiliation" filled, "Username*" empty with "Suggest", "Reviewing Interests", "Masthead", the file under "Files To Be Reviewed" preselected; "Add Reviewer" with "Username" empty sent nothing and showed "This field is required." under the box; each successful "Add Reviewer" (`update-reviewer`, `enroll-reviewer`, `create-reviewer`, 200) put "{name} / Request Sent" in the Reviewers table and the browser re-fetched `…/reviewers/suggestions?approved=false`, the row gone with no reload; the header "Close" with text typed in the message, and the form's "Cancel", closed the window with no question and the row still listed; "Back to Search" on the Create and Enroll forms showed the full window with the suggestions list, "Selected Reviewer" offers no "Change" and no such link. Live-probed 2026-12-29 (Rule 9), OJS and OMP: the three modes as above, with no masthead box on either form under the default "Editorial Masthead" settings (*Reviewer assignment & management*, Fields); the page notice "{name} was assigned to review this submission and sent an email notification." after each add. "Edna Reeder", suggested for the account "Enidmg Reader", stood in "Search By Name" as the account's name; a reviewer of another journal, a former reviewer (added) and the submission's own author opened the same form. With another user picked there, or another reviewer chosen after "Back to Search", that person was added and the suggestion stayed. "Back to Search" asks nothing and drops what was typed. The panel out of date is note f-a15.

<a id="fn-h"></a>
**h** — `PKPSelectReviewerListPanel::getConfig()` adds `suggestionTitle` (`editor.submission.findAndSelectReviewerFromSuggestions` "Select a Reviewer from Reviewer Suggestions"), `suggestions` (`ReviewerSuggestion::withSubmissionIds()->withApproved(false)`) and `reviewerSuggestionsApiUrl` whenever the context's `reviewerSuggestionEnabled` is set, on every stage the window opens for (OMP internal review included, hence OMP1). `SelectReviewerListPanel.vue` renders the suggestions `ListPanel` `v-if="suggestions.length > 0"` above the reviewer list, each item a `SelectReviewerSuggestionListItem` `v-if="!item.approvedAt"` with `currently-assigned` = `currentlyAssigned.includes(item.existingUserId)`. The item shows `fullName`, `affiliation`, `suggestionReason`, the notice `reviewer.list.currentlyAssigned` "This reviewer has already been assigned to this review round." when assigned, and a `PkpButton` `selectReviewerLabel` (`editor.submission.selectReviewer` "Select Reviewer") `v-if="canSelect"` (false when assigned). `select()`: with `existingUserId && hasExistingReviewerRole` it emits `pkp.eventBus 'selected:reviewer'` with the user's id and `localize(item.fullName)`, the name typed on the suggestion (the event the reviewer list's own button emits with its whole item; `AdvancedReviewerSearchHandler::handleReviewerAssign_()` writes `fullName` alone); otherwise `useLegacyGridUrl().openLegacyModal()` opens a second `showReviewerForm` modal titled "Add Reviewer" with `selectionType` chosen as in note g and `reviewerSuggestionId`; its close callback calls `updateReviewerSuggestionList(id)`, which re-reads the suggestion with `include_reviewer_data` and, when `approvedAt` is set, marks it approved (the item's `v-if` hides it) and pushes `r.reviewer` into the reviewer list and `currentlyAssigned`. Upstream Cypress ("Add non exist suggested reviewer from Add Reviewer list") presses "Select Reviewer", fills the username in the last "Add Reviewer" dialog, presses its "Add Reviewer", then presses "Close" on the remaining dialog. Live-probed 2026-09-06 (Rule 10, both ends, manager, section editor and site admin), OJS and OMP: the window's headings in order "Add Reviewer", "Submission Author List", "Select a Reviewer from Reviewer Suggestions", "Locate a Reviewer"; no list on a submission without suggestions and none with the setting off; the seed-invited reviewer's entry showed "This reviewer has already been assigned to this review round." and no button; "Select Reviewer" on a person with the Reviewer role rewrote the same window to "Selected Reviewer" with "Change", as the reviewer list's own button does; on anyone else a second "Add Reviewer" dialog stacked (three dialogs counted) on the Create or Enroll form; after its "Add Reviewer" the inner dialog closed, a notice "{name} was assigned to review this submission and sent an email notification." showed, the entry's text left the list while its `li` stayed empty (finding A9), the new reviewer sat under "Locate a Reviewer" with the assigned notice and no button, and the outer window's only close control was one `button.DialogClose`, the "<" arrow named "Close"; the inner "Cancel" (`a.cancelButton`) with a username typed closed it with no question; "Back to Search" in the inner window rendered a full Add Reviewer inside it (author list, suggestions list, "Locate a Reviewer", an empty "Selected Reviewer … Change" block), a fourth dialog stacked from it, and the console logged `The handler "$.pkp.controllers.grid.users.reviewer.AdvancedReviewerSearchHandler" has already been bound to the selected element!` and the same for `AddReviewerFormHandler` (finding A10); the suggestion entries' "Select Reviewer" had the accessible name "Select undefined" against "Select {name}" in the reviewer list (finding A8). OMP: the Internal Review window carried the list; a no-account suggestion added there went onto the internal round and later off the External Review panel and list. Live-probed 2026-12-29 (Rule 10), OJS and OMP, as manager, editor, section editor, `admin` and (OJS) guest editor: the list, its place and its entries as above; the notice also for a reviewer who has accepted or declined, and per round (a reviewer on round 1 alone has none in round 2's window). The first window closed with the arrow, Escape and a press beside it, none asking. After the second window added a reviewer under another address, or another user picked in the enroll form, the entry stayed in the list and that person was missing under "Locate a Reviewer" until the window was opened again, then listed with the notice.

<a id="fn-i"></a>
**i** — `ReviewerForm::execute()` (the parent of all three modes), after creating the assignment: `$this->reviewerSuggestion ??= ReviewerSuggestion::withSubmissionIds([submissionId])->withApproved(false)->withEmail($reviewer->getData('email'))->first()`, then `if ($this->reviewerSuggestion?->hasExistingReviewerRole && $this->reviewerSuggestion->existingUser->getId() == $reviewerId) approveAndAttachReviewer(now, $reviewerId, $currentUser->getId())`. For Create and Enroll the suggestion is the one passed by id, and its `existingUser`/`hasExistingReviewerRole` (cached attributes) are first read after the user was created and enrolled, so they match when the email is unchanged; a changed email leaves `existingUser` null. `ReviewerSuggestion::approvedAt()` and `reviewerId()` are `Attribute::set` closures returning `$this->fresh()?->approvedAt ?? $value`, so neither can be cleared once set; nothing in `PKPReviewerGridHandler::unassignReviewer()` / `cancelReviewer()` touches `reviewer_suggestions`. Table `reviewer_suggestions` (`ReviewerSuggestionsMigration`, columns `approved_at`, `approver_id`, `reviewer_id`; `I11673_AddMissingApprovalToReviewerSuggestion` for upgrades); the feature ships with 3.5.0 (`I4787_InstallReviewerSuggestion`, 2025). Live-probed 2026-09-06 (Rules 11–12), OJS and OMP: a reviewer picked through "Locate a Reviewer" with no use of the list retired his suggestion, as did the list's own path, the inner Enroll and the inner Create; a reviewer created from the row's window with "Email" changed to another address appeared in the Reviewers table while the suggestion stayed in the panel and the list; on a two-round submission a reviewer added from round 2's list left round 1's panel and list too. After "Unassign Reviewer" (before a response) and after "Cancel Reviewer" (after "Accept Review, Continue to Step #2"; the row reads "Request Cancelled") the suggestion was in neither the Review stage's panel nor the list, and the Submission stage's panel still listed the name. Live-probed 2026-12-29 (Rules 11–12), OJS and OMP: retired by the row, by the window's list, by "Locate a Reviewer", and by the window's own "Create New Reviewer" and "Enroll Existing User" with the suggested address, on either of two rounds; left pending by another address and by another user picked in the enroll form. After "Unassign Reviewer" "Locate a Reviewer" offered the person again (and they were added again); after "Cancel Reviewer" and after a decline it showed the assigned notice and no button. A suggestion in other capitals than the account's was retired when added from its own row and stayed after "Locate a Reviewer" (note f-a12) and after the window's list (note f-a6).

<a id="fn-k"></a>
**k** — No mailable, `Notification` type or `SubmissionLog` event references `ReviewerSuggestion` (`grep -r ReviewerSuggestion lib/pkp/classes/mail lib/pkp/classes/notification lib/pkp/classes/log` is empty); the controller's `add`/`edit`/`delete` write the model and return it. `approveAndAttachReviewer()` writes `approved_at`, `approver_id`, `reviewer_id` only. The request email, `ReviewerRegister` welcome email and the grid's log rows are `ReviewerForm::execute()` / `CreateReviewerForm::execute()` as documented in *Reviewer assignment & management*. Live-probed 2026-09-06 (Side effects), OJS and OMP: add, edit and delete on a draft sent nothing to the suggested or the author's address (counted per recipient; the mail catcher sits at its 500-message cap); after the submit the Activity Log held "Article submitted" (OJS) / "Initial submission completed." (OMP) and the needs-an-editor email row only; after each "Add Reviewer" from the panel it gained "{name} has been assigned to review submission {id} for review round 1." and "An email has been sent: Invitation to review" (OJS) / "Manuscript Review Request" (OMP), no row naming a suggestion; the no-account address received "Registration as Reviewer with {journal}" and the request, the others the request only. Live-probed 2026-12-29 (Side effects), OJS and OMP: the counts of activity-log, email-log and notification rows did not move after an add, an edit and a delete; the stored suggestion named the reviewer's and the pressing editor's accounts after every add, by every role, and nothing on the pages visited shows them; each add gave one assignment row, one email row and one request email.

<a id="fn-s"></a>
**s** — Tooling. A scratch journal with the feature on: `POST scenarios/context` with `review: {reviewerSuggestionEnabled: true}` and `users[]` holding the throwaway `author`, `editor` (manager level) or `sectionEditor`, plus one `externalReviewer` for the "account with a Reviewer role" path and one `reader` for the "account without a Reviewer role" path (the seeded reviewers are not enrolled on a scratch context). The wizard scenario starts from `POST scenarios/submission` with `submitted: false` and opens `submission?id={id}` as the author. The editor-side scenarios need suggestions on a submitted submission: `POST scenarios/submission` takes `reviewerSuggestions[]` (`givenName` required, `familyName`, `email` required and unique within the list, `affiliation`, `suggestionReason`; the context must carry `review.reviewerSuggestionEnabled: true`; OPS refuses the key), built 2026-09-06 and byte-identical in the database to a suggestion typed on the step. An address once turned into a reviewer holds the Reviewer role for every other submission of the context, so the Create and Enroll paths need a fresh address per submission; the "ORCID iD" box needs `orcid: {enabled: true}` on the context; a second form language is `context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}` in the create call, the state of French ticked under Settings › Website › Setup › Languages "Forms". A declined submission is `decisions: ['sendExternalReview', 'decline']`; two rounds are two `reviewRounds[]` entries; a former reviewer is `roles: ['reader']` with `pastRoles: [{role: 'externalReviewer'}]`. The Funding Coordinator path needs a scratch `funding` participant on the submission (`assistant.rita` is assigned to nothing on `publicknowledge`). The default-off control runs on `publicknowledge` (seed-facts: "Reviewer Suggestion at Submission" off) with `author.alex` for the draft and `manager.maya` for the editorial reads of a submission seeded in review there (`decisions: ['sendExternalReview']`, one `reviewRounds[]` entry; no `reviewerSuggestions[]`, which the seed refuses where the setting is off). A submission in Copyediting is `decisions: ['sendExternalReview', 'accept']` with one `reviewRounds[]` entry, `reviewerSuggestions[]` riding on it as on any seed; the preprint-server absence with `author.alex` and `manager.maya` on OPS. Emails are read in Mailpit by the recipient's address (PRINCIPLES A8; the catcher sits at its cap, note k, so a suite matches the fresh recipient and the tag-bearing title). Usernames belong to the install, so each scenario types a username of its own in "Create New Reviewer": the body's `nova` stands for it, and the suites tag the typed username per run as they do the fresh addresses. Passwords: the username twice; `admin`/`admin`.

<a id="fn-s1"></a>
**s1** — Scenario 1: Rules 1–7 and Fields, Actors row 1, on a scratch journal with a throwaway `author`, a second one for the refused address, a `sectionEditor` and an `editor`; `POST scenarios/submission` with `submitted: false` and the `sectionEditor` in `participants[]`, opened at `submission?id={id}` as the author, and a second such draft for the same `author` for the "Submit" with no suggestion (the wizard's own required file is uploaded on each before "Submit"). The four "This field is required." messages and the "Please correct 4 errors." summary are note b; the malformed, taken and own addresses are notes b and t21; the "Edit" window closed, and the page reloaded, with a change typed is Rule 4 (note d); the reopen route is My Submissions' "Complete submission"; the Journal Manager's opening of the draft is Actors row 1 (note t1), as the throwaway `editor`, from the Editor Dashboard's "All in submission stage" view; the Section Editor's opening of it and the refused address are note t18; the Journal Manager's read after the submit is Rule 8a. The control runs on `publicknowledge` (the setting off, seed-facts) as `author.alex` for the draft and as `manager.maya` for the panel and list absences on a submission seeded in review there (note s), Rules 8 and 10 at the setting's off end.

<a id="fn-s2"></a>
**s2** — Scenario 2: Rules 8a–8c, 9 (all three modes) and 11, as the scratch `editor`; `POST scenarios/submission` with `reviewRounds` for round 1 and `reviewerSuggestions[]` holding the throwaway `externalReviewer`'s address, the address of a former reviewer (note s) whose account name differs from the suggested one, and a fresh address (note s: the Create and Enroll paths need a person who holds no Reviewer role in the context yet); one more `reader` is the user picked in "Search By Name" (note g). The "Close" arrow after typing, and after "Suggest", is Rule 9b (notes g, t24). The "Email address" change on Nova's row uses a second fresh address that no account and no suggestion of the context carries, and a username of its own, so the account it creates matches nothing and the row's second "Add Reviewer" still opens "Create New Reviewer" (note i; the suite picks both fresh addresses per run). The mailbox read is Side effects' second bullet, in Mailpit by each address (note s). The Copyediting read is Rule 8b's last sentence (note f, note t6): a second `POST scenarios/submission` on the same journal with `decisions: ['sendExternalReview', 'accept']`, one `reviewRounds[]` entry and `reviewerSuggestions[]` holding one more fresh address. The declined and the two-round submissions (Rule 8b, note f) are seeded as note s says, the second with the address of a second `externalReviewer`. The control is one more `POST scenarios/submission` in review with no `reviewerSuggestions`.

<a id="fn-s3"></a>
**s3** — Scenario 3: Rule 10 (10a to 10d, the assigned notice, the inner window's close with a username typed: note h) and Rule 11, as the scratch `editor`; `reviewRounds[].reviewers[]` seeds two `externalReviewer`s on round 1, the second with `status: 'declined'`, while `reviewerSuggestions[]` carries their addresses (the seeded assignment leaves the suggestion pending: note h), a third `externalReviewer`, whose account name differs from the suggested one, for the in-window select (note t25), and a fresh address for the inner "Create New Reviewer"; the address typed over it is a second fresh one (note h); that address and the typed username are scenario 3's own (note s), so the account it creates is not scenario 2's. The suite finds Nova under "Locate a Reviewer" by searching her name before reading the notice, and reads Nora's absence there without a search, since the drive read the list as it stood. The control reuses scenario 2's no-suggestion submission.

<a id="fn-s4"></a>
**s4** — Scenario 4: Actors rows 2 and 4, passing through A1 and A5, which no test asserts (notes t19, t20), as a scratch `funding` participant on the submission (note s); `reviewerSuggestions[]` with the `externalReviewer`'s address and a fresh address. The "Enroll an Existing User as Reviewer" path for this role is note f-a5.

<a id="fn-s5"></a>
**s5** — Scenario 5 (OMP): Rule 8's press sentence, Rule 10e, OMP1 and Rule 11, as the scratch `editor`; `POST scenarios/submission` with `reviewRounds` for the internal round and `reviewerSuggestions[]` holding a fresh address and one more; "Send to External Review" is the Review stage's decision wizard (note t10).

<a id="fn-s6"></a>
**s6** — Scenario 6 (OPS): the absence paragraph and note a, on `publicknowledge` as `author.alex` and `manager.maya`; the posted preprint is any seeded one.

<a id="fn-s7"></a>
**s7** — Scenario 7: Rule 13 and Fields (note b), as a throwaway `author` on a scratch journal with the two form languages of note s; `POST scenarios/submission` with `submitted: false`. The French address is `{journal}/fr_CA/submission?id={id}`; the button that adds a suggestion is the first one in the suggestions panel, whose heading has no French text.

<a id="fn-s8"></a>
**s8** — Scenario 8: Rule 8d (notes f, t7, t22), as the scratch `editor`; one `POST scenarios/submission` with `submitted: false` and one in review, each with `reviewerSuggestions[]` holding a fresh address. The setting is switched on the screen, on a journal of the scenario's own.

<a id="fn-t1"></a>
**t1** — Settled, live-probed 2026-09-06 (Actors row 1), OJS and OMP: the Journal Manager opened the author's draft with the full wizard, the "Reviewer Suggestions" step and "Add Reviewer Suggestion" included, both by the draft's address and from the Editor Dashboard's "All in submission stage" view ("Incomplete", "Complete submission"); the dashboard has no "Incomplete" view. The section editor, another author, a reviewer and a reader were refused at the address (note a). Live-probed 2026-12-29 on this version: note t18.

<a id="fn-t3"></a>
**t3** — Settled, live-probed 2026-09-06 (Fields "Email address"), OJS and OMP: the second suggestion with the same address was refused with "The email has already been taken." under the box (`validator.unique`) and the panel kept one entry; the same address in capitals saved as a second entry (finding A6). Live-probed 2026-12-29, OJS and OMP: the same (note b).

<a id="fn-t4"></a>
**t4** — Settled, live-probed 2026-09-06 (Rule 2), OJS and OMP: the empty panel reads "No items found.". Live-probed 2026-12-29, OJS and OMP: the same.

<a id="fn-t5"></a>
**t5** — Settled, live-probed 2026-09-06 (Rule 3), OJS and OMP: after "Save for Later" and a reopen from My Submissions ("Complete submission" on the Incomplete row) the step listed the same entries; the step a draft reopens on is *Submission wizard*'s. Live-probed 2026-12-29, OJS and OMP: the same (note c).

<a id="fn-t6"></a>
**t6** — Settled, live-probed 2026-09-06 (Rules 8a, 8b), OJS and OMP: after three of four suggestions were matched the Submission stage listed all four with no button and nothing marking the matched ones; after "Accept Submission" the Review stage listed the pending row without its "…" menu. Live-probed 2026-12-29, OJS and OMP: the same (note f).

<a id="fn-t7"></a>
**t7** — Settled, live-probed 2026-09-06 (Rule 8d), OJS and OMP: unticked and saved ("Saved"), no panel on any stage; ticked and saved, the panel back with the same names and the Review stage's "…" menus. Live-probed 2026-12-29, OJS and OMP: the same (note t22).

<a id="fn-t8"></a>
**t8** — Settled, live-probed 2026-09-06 (Rule 9, first mode), OJS and OMP: the window opened on "Selected Reviewer" (note t23), no "Locate a Reviewer", the "Review Request" message and both dates filled; "Add Reviewer" as is put "{name} / Request Sent" in the Reviewers table, the row left the panel at once, and one request email ("Invitation to review" on OJS, "Manuscript Review Request" on OMP) reached the reviewer. Live-probed 2026-12-29, OJS and OMP: the same (note t23).

<a id="fn-t9"></a>
**t9** — Settled, live-probed 2026-09-06 (Rules 10b, 10c), OJS and OMP, manager and section editor: the inner "Add Reviewer" window opened on "Create New Reviewer" with the four boxes filled for a no-account suggestion and on "Enroll an Existing User as Reviewer" with "{name} ({email})" and the reviewer role preset for the reader's; after its "Add Reviewer" the inner window closed by itself, the outer stayed open, the entry left the list (its row a gap, finding A9), the new reviewer showed under "Locate a Reviewer" with the assigned notice, and the "<" arrow named "Close" closed the outer window onto an already refreshed panel. Live-probed 2026-12-29, OJS and OMP: the same (note h).

<a id="fn-t10"></a>
**t10** — Settled, live-probed 2026-09-06 (Rule 10e; OMP1), OMP: the Internal Review stage showed no "Reviewers Suggested by Author" panel; its Reviewers "Add Reviewer" opened with "Submission Author List", "Select a Reviewer from Reviewer Suggestions" and "Locate a Reviewer" in that order; a no-account suggestion added from it read "{name} / Request Sent" on the internal round; after "Send to External Review" the External Review panel and its window's list carried the other suggestions only and the round's Reviewers table read "No Items"; the Submission stage still listed every suggestion. Live-probed 2026-12-29, OMP, as manager and as section editor: the same with an internal reviewer, an external one, a person without the role and one without an account added there; the External Review panel and list held only the ones still pending.

<a id="fn-t11"></a>
**t11** — Settled, live-probed 2026-09-06 (Rule 11), OJS and OMP: with "Email" changed to another unused address in "Create New Reviewer" before "Add Reviewer", the new reviewer read "Request Sent" and the suggestion stayed in the panel and in the window's list. Live-probed 2026-12-29, OJS and OMP: the same, from the row and from the list.

<a id="fn-t12"></a>
**t12** — Settled, live-probed 2026-09-06 (Rule 12), OJS and OMP: after "Unassign Reviewer" (the row menu offered "Review Details", "Edit", "Unassign Reviewer", "Email Reviewer", "History", "Login As", "Editorial Notes", "Log Response") and after "Cancel Reviewer" on an accepted request, the suggestion returned to neither the Review stage's panel nor the list, while the Submission stage still listed it (note i, which also says what "Locate a Reviewer" shows afterwards). Live-probed 2026-12-29, OJS and OMP: the same, and after a decline.

<a id="fn-t13"></a>
**t13** — Settled, live-probed 2026-09-06 (Rule 10), OJS and OMP: the entry of a reviewer already on the round showed "This reviewer has already been assigned to this review round." and no "Select Reviewer" button; the same person in "Locate a Reviewer" carried the same notice and no button. Live-probed 2026-12-29, OJS and OMP: the same (note h).

<a id="fn-t14"></a>
**t14** — Settled, live-probed 2026-09-06 (Side effects), OJS and OMP: the Activity Log gained the assignment row and the "An email has been sent: …" row only, no row naming a suggestion; the mailbox held the request (and, for a created account, the "Registration as Reviewer with {journal}" welcome) and nothing else (note k). Live-probed 2026-12-29, OJS and OMP: the same (note k).

<a id="fn-t15"></a>
**t15** — Settled, live-probed 2026-09-06 (Rule 1), OJS and OMP: Settings › Workflow › Submission has the sub-tab "Author Guidance" whose last box is "For Reviewer Suggestion" with the default text (note c); a custom text saved there ("Saved") showed with the step's panel on the next wizard visit (where it stands: note c). Live-probed 2026-12-29, OJS and OMP: the same (note c).

<a id="fn-t16"></a>
**t16** — Settled, live-probed 2026-09-06 (Fields "ORCID iD"; A2), OJS and OMP: with ORCID on the box "ORCID iD" sits after the address (order Given Name, Family Name, Email, ORCID iD, Affiliation; the third reads "Email address" on this version); `1234` and the bare `0000-0002-1825-0097` were refused with the full-URI message, `https://orcid.org/0000-0002-1825-0097` saved; the saved iD showed in the author's "Edit" window (its "ORCID iD" box) and nowhere else: not the wizard panel, the Review step, the editors' panel on either stage, the row's Add Reviewer window, or the "Create New Reviewer" form it opened on, which has no ORCID input among its 33 inputs. Live-probed 2026-12-29, OJS and OMP: the same; the saved iD also showed in "Edit" for the Journal Manager on the same draft.

<a id="fn-t17"></a>
**t17** — Settled, live-probed 2026-09-06 (Rule 6), OJS and OMP: the block's heading, entry lines, "Edit" target, the empty warning and the completed "Submit" are as note e records. Live-probed 2026-12-29, OJS and OMP: the same (note e).

<a id="fn-t18"></a>
**t18** — Live-probed 2026-12-29 (Actors row 1), OJS and OMP: the draft of another account stood in "Active submissions", "All in submission stage" and, without an editor, "Needs editor" for the Journal Manager, Editor, Production Editor and Site Administrator, "Incomplete" with "Complete submission" alone; add, edit and delete went through for each, on the page and after a reload. A Section Editor put on the draft with "Participants" › "Assign" (a recommend-only one too) and (OJS) a Guest Editor had it in "Assigned to me", "Active submissions" and "All in submission stage", and all three went through. The unassigned ones, another author, a reviewer, a reader, an unassigned Funding Coordinator and a Copyeditor had no row, and the draft's address landed on `user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`. So did "Complete submission" on the row of an assigned Funding Coordinator. The Site Administrator with Reader alone left still opened the wizard and saved, each page under the "Error" dialog. Code: `PKPSubmissionHandler::__construct()` admits Author, Sub-editor, Manager and Site Admin; `SubmissionAccessPolicy` lets a sub-editor through on an assignment only.

<a id="fn-t19"></a>
**t19** — Live-probed 2026-12-29 (Actors rows 2 and 3; A1), OJS and OMP, an assigned Funding Coordinator: the dialog on "View" from the dashboard, on each opening of "Submission" and "Review", with and without a suggestion, and on both entries after the move to Copyediting (that stage itself gives the no-access text); none with the setting off. After "OK" no panel, and the stage works. It came back on closing "Add Reviewer" (nothing done, or a listed reviewer added), "Upload/Select Files", a reviewer's "Edit", "Library" and "Notify", not after "Add discussion". On a press's Internal Review round none, except on closing the second window that "Select Reviewer" opened. Code: the store of `ReviewerSuggestionManager` fetches the list when the stage's column is built and again on every data change (`useDataChanged()`); the press's Internal Review config has no such component, and the second window's close calls `SelectReviewerListPanel.vue::updateReviewerSuggestionList()`, a `GET …/suggestions/{id}` the role is refused.

<a id="fn-t20"></a>
**t20** — Live-probed 2026-12-29 (Actors row 4; A5), OJS and OMP, the same Funding Coordinator: every pending suggestion listed with "Select Reviewer"; a person holding a Reviewer role added ("Request Sent"); on a person with no account ("Create New Reviewer") and on one with an account and no Reviewer role ("Enroll an Existing User as Reviewer") "Add Reviewer" gave the browser alert, the form stayed with what was typed, no account was made and nobody was added. "Cancel" and the "Close" arrow then closed the second window unasked, and the "Error" dialog opened over the first one, also after a "Cancel" with nothing sent, and once more on closing the first. Sending clears the form's change mark (`FormHandler::submitFormWithoutValidation()`); unsent, a typed "Username" makes "Close" ask, read as Journal Manager (note t24).

<a id="fn-t21"></a>
**t21** — Live-probed 2026-12-29 (Fields), OJS and OMP: "Please correct 4 errors." and "Jump to next error" stand in the form's foot, left of "Save"; the last wording is "Please correct one error."; the "Go to {box}: …" list is one pixel square, one entry per flagged box, reachable by keyboard. "Save" came back with the last flagged box changed, whatever its new value. The empty "Save" sent nothing and raised no notice; a wrong address or iD with the required boxes filled was refused by the server, flagged in the same way, with the page notice "The form was not saved because 1 error(s) were encountered. Please correct these errors and try again." Code: `FormPage.vue` renders `FormErrors` in its footer row, whose `form.errorA11y` buttons sit in a `-screenReader` list; `form.errorOne`, `form.errorMany`, `form.errorGoTo`.

<a id="fn-t22"></a>
**t22** — Live-probed 2026-12-29 (Rule 8d; Settings, first bullet), OJS and OMP, off, on, off and on again through Settings › Workflow › "Review" › "Setup": off, no step and no block on the Review step of the draft, no panel on either stage for manager and section editor, no list in the Add Reviewer window, no dialog for the Funding Coordinator; on, all of it back with the same names. Off on a journal and a press made on "Create Journal" / "Create Press" and on the seeded ones. Code: `PKPSubmissionHandler::getSteps()`, `PKPSelectReviewerListPanel::getConfig()` and `PKPDashboardHandler` each read `reviewerSuggestionEnabled`.

<a id="fn-t23"></a>
**t23** — Live-probed 2026-12-29 (Rule 9, first mode), OJS and OMP: "Rowena Reviver", suggested for the account "Rowan Reviewer", opened as "Selected Reviewer" "Rowan Reviewer", with no address, no "Change", no "Back to Search" and no "Locate a Reviewer"; a changed message, date and "Review Type" were applied. On a press an account that is an Internal Reviewer alone opens this mode on External Review too. Code: `advancedSearchReviewerForm.tpl` has the one span `selectedReviewerName`, filled from `reviewerName` (note g).

<a id="fn-t24"></a>
**t24** — Live-probed 2026-12-29 (Rules 9b, 10b), OJS and OMP, all three forms, in the row's window and in the second one: "Close" asked the quoted question after a typed "Username", a due date, "Review Type", "Do not send email to Reviewer." and another name in "Search By Name", and not after the message alone or a "Username" from "Suggest"; "OK" closes, "Cancel" keeps the window and the value; the form's "Cancel" never asked; opened again, the form had its defaults. Escape and a press beside the window ask once the changed box has been left and close unasked while the caret is in it (in a date box the first Escape leaves the window open); leaving the page brings the browser's own warning. Code: `FormHandler::containerCloseHandler()` asks once a box has reported a change (`formChangesTracked`), which a text box does when it is left and the formatted-text message never does.

<a id="fn-t25"></a>
**t25** — Live-probed 2026-12-29 (Rule 10a), OJS and OMP: "Rowena Reviver", suggested for the account "Rowan Reviewer", selected in the list: "Selected Reviewer" "Rowena Reviver" with "Change" and no address; "Change" brought the lists back (a typed message dropped unasked), and the same person selected under "Locate a Reviewer" read "Rowan Reviewer". After "Add Reviewer" the notice and the Reviewers row named the account (note h).

<a id="fn-t26"></a>
**t26** — Live-probed 2026-12-29 (A10), OJS and OMP, as manager from "Create New Reviewer" and as section editor from "Enroll an Existing User as Reviewer": a reviewer picked in the nested search and its "Add Reviewer" pressed led to the page of raw code, with no assignment, email, account or role made; the browser's Back returned to the workflow under "You must select a reviewer". The rest is note f-a10.

<a id="fn-f-a1"></a>
**f-a1** — `ReviewerSuggestionManager` is pushed for every editorial-view visitor of the stage and its store fetches the list on mount; `useFetch` then calls `modalStore.openDialogNetworkError()`, which shows the response's error text under the title `common.error` "Error". Live-probed 2026-09-06, OJS and OMP, as a scratch `funding` participant: `GET …/api/v1/submissions/{id}/reviewers/suggestions[?approved=false]` is answered 401 with "The current role does not have access to this operation." (not the 403 `api.403.unauthorized` the middleware `HasRoles` would give) and the dialog shows that text with one "OK"; the same on the Submission stage and Review round 1, with suggestions and without; none on a journal with the setting off; after "OK" the stage was usable and the coordinator went on to open "Add Reviewer". Walked 2026-10-04 on `stable-3_5_0`, OJS and OMP, PKP's default dataset with `svogt` given "Funding coordinator" and assigned on a submission in review round 1 with two suggestions: the dialog "Error" / "The current role does not have access to this operation." / "OK" on both stages, and no panel. Live-probed 2026-12-28 on this version for *Submission stage* (Rule 1e), OJS and OMP: the dialog on "Submission" with suggestions, without, and after the move to Review, again on each return to the entry, none with the setting off (`lines/stable-3_5_0/shared/playwright/checks/U25-stable-3_5_0/K1/k1.js`, part `suggfc`). Cause: `ReviewerSuggestionController::getRouteGroupMiddleware()` lists no `ROLE_ID_ASSISTANT` (note a); pkp/pkp-lib#13191 (`44ef66eb90`) adds it and is not in this version. Live-probed 2026-12-29, OJS and OMP: note t19.

<a id="fn-f-a5"></a>
**f-a5** — `PKPReviewerGridHandler::__construct()` grants `ROLE_ID_ASSISTANT` the review-round operations minus `createReviewer`, `enrollReviewer` and `gossip` (note a), and `AdvancedSearchReviewerForm::fetch()` adds the "Create New Reviewer" / "Enroll Existing User" link actions only for `ROLE_ID_MANAGER` and `ROLE_ID_SUB_EDITOR`, but `SelectReviewerSuggestionListItem.vue::select()` opens `showReviewerForm` with `selectionType` `REVIEWER_SELECT_CREATE` for any role that reached the window. Live-probed 2026-09-06, OJS (two runs) and OMP (one run): the Funding Coordinator's "Select Reviewer" on a no-account suggestion opened "Create New Reviewer" prefilled; its "Add Reviewer" posted `reviewer-grid/create-reviewer`, answered 200, and the form stayed open, the Reviewers table still "No Items" (that probe dismissed a browser alert without recording it). Walked 2026-10-04 (Actors row 4; scenario 4), OJS and OMP, `main` and `stable-3_5_0`, PKP's default dataset as a Funding coordinator: the answer is `{"status": false, "content": "The current role does not have access to this operation."}`, which `$.pkp.classes.Handler.prototype.handleJson()` shows with `alert()`; after "OK" the form still held the typed username and the Reviewers table read "No Items"; no server or script error. The role's "Select Reviewer" on an enrolled reviewer gave the "Selected Reviewer … Change" request form. The panel's own "Add Reviewer" is out of this role's reach here (finding A1). Live-probed 2026-12-29, OJS and OMP: both forms refused alike, the Enroll path included, and what follows on closing the windows (note t20).
Issue report: [pkp-e2e#849](https://github.com/pkp/e2e/issues/849) ([docs/issues/U31-A5-funding-coordinator-create-reviewer-from-suggestion-does-nothing.md](../../../../docs/issues/U31-A5-funding-coordinator-create-reviewer-from-suggestion-does-nothing.md)).

<a id="fn-f-a2"></a>
**f-a2** — Note t16 (live-probed 2026-09-06: the saved iD in the "Edit" window's box only). `CreateReviewerForm::initData()` copies `familyName`, `givenName`, `email`, `affiliation` only; `ReviewerSuggestionManager.vue`, `SelectReviewerSuggestionListItem.vue`, `ReviewerSuggestionsListPanel.vue` and `review-reviewer-suggestions.tpl` render no `orcidId`; `ReviewerSuggestionsListPanel.vue::openEditModal()` fills the form from `GET …/suggestions/{id}`, which carries it. Live-probed 2026-12-29, OJS and OMP: the same, in "Edit" for the author and for the Journal Manager on the draft; the account created from the suggestion holds no iD.

<a id="fn-f-a3"></a>
**f-a3** — Notes t12 and i (live-probed 2026-09-06, unassign and cancel, OJS and OMP). The attribute setters keep the first `approved_at` and `reviewer_id`; the grid's unassign and cancel paths never touch the table; the Review stage's panel and the window's list query `withApproved(false)`, the Submission stage's panel queries without the filter and shows the row. Live-probed 2026-12-29, OJS and OMP: the same (note i); "Reinstate Reviewer" was seen in the cancelled reviewer's menu, not pressed.

<a id="fn-f-a4"></a>
**f-a4** — Note a: no author workflow config pushes the manager; the API's `getMany` would answer the Author, but no author screen calls it after the wizard. Live-probed 2026-09-06 (note e, Rule 7), OJS and OMP: every stage tab of the author's view, with and without suggestions, showed no panel or list. Live-probed 2026-12-29, OJS and OMP: the same (note e).

<a id="fn-f-a6"></a>
**f-a6** — `AddReviewerSuggestion::rules()`'s `Rule::unique` on `reviewer_suggestions` is a plain SQL equality on the stored `email`, case-sensitive on the test installs' Postgres (a MySQL collation may fold case); nothing lower-cases the input. Live-probed 2026-09-06 (note b), OJS and OMP: "KAY.…@MAIL.TEST" saved beside "kay.…@mail.test" on the same draft. Live-probed 2026-12-29, OJS and OMP, the whole chain on PostgreSQL: the exact twin refused, the twin in capitals listed, two rows alike in the panel, the first added on "Create New Reviewer", the second still pending and its "Add Reviewer" answered 500 (`POST …/reviewer-grid/update-reviewer`); the same for a single suggestion in other capitals than an account's, added from the window's list.
Issue report: [pkp-e2e#856](https://github.com/pkp/e2e/issues/856) ([docs/issues/U31-A6-reviewer-suggestion-same-address-other-case.md](../../../../docs/issues/U31-A6-reviewer-suggestion-same-address-other-case.md)).

<a id="fn-f-a7"></a>
**f-a7** — `lib/pkp/locale/en/default.po`, `default.submission.step.reviewerSuggestions`: "…provide valueable input for the editorial team…", copied into every new context's `reviewerSuggestionsHelp` by `I4787_AddReviewSuggestionHelp`. Live-probed 2026-09-06 (note c), OJS and OMP, on the step and in the "For Reviewer Suggestion" box. Live-probed 2026-12-29, OJS and OMP: the misspelling on the step, in the box and on a journal and a press made on "Create Journal" / "Create Press"; the text's place is note c.
Issue report: [pkp-e2e#852](https://github.com/pkp/e2e/issues/852) ([docs/issues/U31-A7-reviewer-suggestion-guidance-misspells-valuable.md](../../../../docs/issues/U31-A7-reviewer-suggestion-guidance-misspells-valuable.md)).

<a id="fn-f-a8"></a>
**f-a8** — `SelectReviewerSuggestionListItem.vue` renders the button's screen-reader span as `{{ t('common.selectWithName', {name: fullName}) }}`, but the component defines no `fullName` property (the name is `item.fullName`, localized only inside `select()`), so the interpolation yields "undefined"; the reviewer list's `SelectReviewerListItem.vue` passes `item.fullName`. Live-probed 2026-09-06 (note h), OJS and OMP: the button's text "Select Reviewer Select undefined" on every suggestion entry, its visible half hidden from screen readers. Live-probed 2026-12-29, OJS and OMP: accessible name "Select undefined" on every suggestion entry, "Select Rowan Reviewer" in "Locate a Reviewer".
Issue report: [pkp-e2e#844](https://github.com/pkp/e2e/issues/844) ([docs/issues/U31-A8-suggestion-select-reviewer-named-undefined.md](../../../../docs/issues/U31-A8-suggestion-select-reviewer-named-undefined.md)).

<a id="fn-f-a9"></a>
**f-a9** — `SelectReviewerListPanel.vue::updateReviewerSuggestionList()` marks the item approved and the item's inner `v-if="!item.approvedAt"` hides its content, while the `ListPanel`'s `li` for the item stays rendered. Live-probed 2026-09-06 (note h), OJS and OMP: `window.panels[0].items[1].lines: []` after the inner add, the row gone after the window was reopened. Live-probed 2026-12-29, OJS and OMP, both forms, manager and section editor: the same; each further add leaves one more empty row, and a person selected in the same window leaves none.
Issue report: [pkp-e2e#845](https://github.com/pkp/e2e/issues/845) ([docs/issues/U31-A9-suggestion-added-reviewer-leaves-blank-row.md](../../../../docs/issues/U31-A9-suggestion-added-reviewer-leaves-blank-row.md)).

<a id="fn-f-a10"></a>
**f-a10** — The "Back to Search" link is `ReviewerForm::getAdvancedSearchAction()`, an `AjaxAction` on `reloadReviewerForm` with `selectionType` `REVIEWER_SELECT_ADVANCED_SEARCH` that replaces the form's content inside whichever modal holds it; from the inner modal the advanced-search form, suggestions list included, renders inside the inner dialog while the outer one still shows its own, and the grid handlers are bound twice. Live-probed 2026-09-06 (note h), OJS and OMP: three, then four, "Add Reviewer" dialogs stacked; console errors `The handler "$.pkp.controllers.grid.users.reviewer.AdvancedReviewerSearchHandler" has already been bound to the selected element!` and the same for `AddReviewerFormHandler`. Walked 2026-10-04 on `stable-3_5_0`, OJS and OMP, for the report: the nested search, the two console errors and the third window; the nested "Add Reviewer" was read in the code there (note t26). Live-probed 2026-12-29, OJS and OMP, both forms: the same two script errors for each "Back to Search" (the second names `$.pkp.controllers.grid.users.reviewer.form.AddReviewerFormHandler`); the last press walked (note t26). In the nested search "Create New Reviewer", "Enroll Existing User", "Change" and "Cancel" did nothing visible; "Select Reviewer" on a suggestion opened the third window and its "Add Reviewer" added the person and retired the suggestion; the reviewer picked stood in the first window on "Selected Reviewer" once the second was closed, and "Add Reviewer" there sent the request. With nothing picked the first window worked as before.
Issue report: [pkp-e2e#841](https://github.com/pkp/e2e/issues/841) ([docs/issues/U31-A10-back-to-search-nests-add-reviewer-window.md](../../../../docs/issues/U31-A10-back-to-search-nests-add-reviewer-window.md)).

<a id="fn-f-a11"></a>
**f-a11** — `lib/pkp/locale/en/submission.po`, `reviewerSuggestion.suggestionReason.description`, the `FieldRichTextarea('suggestionReason')` description (note b). Live-probed 2026-09-06 (note b; the K4 window snapshots), OJS and OMP, verbatim in the "Add Reviewer Suggestion" and "Edit" windows. Live-probed 2026-12-29, OJS and OMP: the same in both windows.
Issue report: [pkp-e2e#853](https://github.com/pkp/e2e/issues/853) ([docs/issues/U31-A11-reviewer-suggestion-reason-help-is-there.md](../../../../docs/issues/U31-A11-reviewer-suggestion-reason-help-is-there.md)).

<a id="fn-f-a12"></a>
**f-a12** — `useReviewerSuggestionManagerActions.js::getItemActions()` gives every pending row "Add Reviewer" with no look at the round's reviewers, while `SelectReviewerSuggestionListItem.vue` hides its button when `currentlyAssigned` holds the person (note h). `reviewerSuggestionApprove()` opens `showReviewerForm` on the existing account in `REVIEWER_SELECT_ADVANCED_SEARCH` (note g); on save `ReviewerForm::execute()` finds `_isValidReviewer()` false for a reviewer already on the round and throws `Exception('Invalid reviewer id.')` instead of returning a form error. Walked 2026-10-04 (Rule 9, first mode), OJS and OMP, `main` and `stable-3_5_0`, PostgreSQL, PKP's default dataset, in the A6 report's walk ([pkp-e2e#856](https://github.com/pkp/e2e/issues/856)), which names this fault separate from A6 and out of its scope: through A6's second entry after the person was added from the first, and through a single suggestion "AGallego@Mailinator.com" after the dataset reviewer holding agallego@mailinator.com was added through the window's list (note f-a6). The row's window opened on "Selected Reviewer" with the person's name; its "Add Reviewer" posted `reviewer-grid/update-reviewer`, answered 500, with the log line `PHP Fatal error:  Uncaught Exception: Invalid reviewer id. in lib/pkp/controllers/grid/users/reviewer/form/ReviewerForm.php`; no message showed, the window stayed open, the row stayed in the panel, and the window's list showed the entry with the assigned notice and no "Select Reviewer". Live-probed 2026-12-29, OJS and OMP, PostgreSQL. Row still pending (a reviewer seeded on the round; a suggestion in other capitals after "Locate a Reviewer"): `POST …/reviewer-grid/update-reviewer` answered 500, "Invalid reviewer id.". Two editors, both windows open: 500 on `update-reviewer`, `enroll-reviewer` and `create-reviewer`, "Not allowed to add reviewer suggestion as reviewer that has already been approved" (`PKPReviewerGridHandler::getReviewerForm()`); one account made, the row gone after a reload; one editor in two tabs the same, "Selected Reviewer" driven. After each the button stayed disabled beside the turning spinner.
Issue report: [pkp-e2e#936](https://github.com/pkp/e2e/issues/936) ([docs/issues/U31-A12-suggestion-panel-add-reviewer-already-on-round.md](../../../../docs/issues/U31-A12-suggestion-panel-add-reviewer-already-on-round.md)).

<a id="fn-f-a13"></a>
**f-a13** — Live-probed 2026-12-29 (Rule 7), OJS and OMP: with the draft submitted in another tab, `POST` and `PUT …/reviewers/suggestions` and the delete were each answered 401 with `user.authorization.submission.complete.reviewerSuggestionRestrict` and its text (note a); the stored suggestions were unchanged. lib/ui-library `Form.vue` shows the server's `errorMessage` for 403 and 404 only and `common.unknownError` for the rest; the delete goes through the dialog of `ajaxErrorCallback()`, which shows it.

<a id="fn-f-a14"></a>
**f-a14** — Live-probed 2026-12-29 (Rule 9, third mode), OJS and OMP: a suggestion with the address of a disabled account opened "Create New Reviewer" filled in; "Add Reviewer" with a "Username" posted `create-reviewer`, answered 200 with `status: false`, the notice as quoted, the window open and its button usable. `ReviewerSuggestion::existingUser` is `Repo::user()->getByEmail($this->email)`, whose `$allowDisabled` defaults to false, while the form's own check on the address, `getByEmail($email, true)` in `CreateReviewerForm`, counts the disabled ones too.

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-12-29 (Rule 9d), OJS and OMP, two editors, the second's page opened before the first one's add, for all three kinds of person: `GET …/reviewer-grid/show-reviewer-form` answered 500, twice for each press, the log reading "Not allowed to add reviewer suggestion as reviewer that has already been approved" (`PKPReviewerGridHandler::getReviewerForm()`, which throws on `isApproved()`).

<a id="fn-f-a16"></a>
**f-a16** — Live-probed 2026-12-29 (Rule 9, first mode), OJS and OMP: a Section Editor of the submission who also holds the Reviewer role, locked with "Unlock" in "Locate a Reviewer", opened from the row on "Selected Reviewer" and was added, "Request Sent", Anonymous Reviewer/Anonymous Author. `AdvancedSearchReviewerForm` hands its list `warnOnAssignment`, which `SelectReviewerListItem.vue` turns into the lock; with a reviewer already chosen by the suggestion the window shows no list.

<a id="fn-f-omp1"></a>
**f-omp1** — Note t10 (live-probed 2026-09-06, OMP: both halves hold, the internal add retires the suggestion for the External Review panel and list, that round's Reviewers table "No Items"). Note f (panel absent on `WORKFLOW_STAGE_ID_INTERNAL_REVIEW`; `atActiveReviewStage()` requires stage 3) against note h (`PKPSelectReviewerListPanel` adds the list on any stage); `ReviewerForm::execute()` matches by email whatever the stage (note i). Live-probed 2026-12-29, OMP: the same (note t10).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Reviewer Suggestions" step and panel (wizard) | `{journal}/submission?id={id}` → step "Reviewer Suggestions" | AFFW-157 · AFFW-158 · AFFW-159 |
| "Add Reviewer Suggestion" / "Edit" side window | the step's button and each entry's "Edit"; `POST` / `PUT api/v1/submissions/{id}/reviewers/suggestions[/{suggestionId}]` | AFFW-160 · VUE-099 |
| "Delete Reviewer Suggestion" dialog | each entry's "Delete"; `DELETE api/v1/submissions/{id}/reviewers/suggestions/{suggestionId}` | AFFW-159 · API-031 |
| "Reviewers Suggested by Author" panel (editorial view) | `{journal}/dashboard/editorial?workflowSubmissionId={id}` → Submission; → Review › round; `GET api/v1/submissions/{id}/reviewers/suggestions[?approved=false]` | AFFW-576 · VUE-048 · API-031 |
| Row "…" › "Add Reviewer" | the panel, current round | AFFW-575 |
| "Select a Reviewer from Reviewer Suggestions" list | the Add Reviewer window ("Locate a Reviewer" mode) | AFFW-216 |
| "Select Reviewer" on a suggestion | the list | AFFW-225 |

## Reference — code anchors

- `lib/pkp/api/v1/reviewers/suggestions/ReviewerSuggestionController.php`; `formRequests/AddReviewerSuggestion.php`, `EditReviewerSuggestion.php`; `resources/ReviewerSuggestionResource.php` · `ojs api/v1/submissions/index.php`, `omp api/v1/submissions/index.php` (no OPS mount)
- `lib/pkp/classes/submission/reviewer/suggestion/ReviewerSuggestion.php`; `lib/pkp/classes/submission/maps/Schema.php` (`getPropertyReviewerSuggestions()`, `summarizeReviewerSuggestion()`); `lib/pkp/classes/migration/install/ReviewerSuggestionsMigration.php`, `upgrade/v3_5_0/I4787_InstallReviewerSuggestion.php`, `I4787_AddReviewSuggestionHelp.php`, `I11673_AddMissingApprovalToReviewerSuggestion.php`; `ojs/schemas/context.json`, `submission.json` (and OMP's)
- `lib/pkp/classes/components/forms/submission/ReviewerSuggestionsForm.php`, `SubmissionGuidanceSettings.php` (`addReviewSuggestionGuidanceDetail()`); `lib/pkp/classes/components/forms/context/PKPReviewSetupForm.php` (`addReviewSuggestionControl()`); `lib/pkp/classes/components/listPanels/ReviewerSuggestionsListPanel.php`, `PKPSelectReviewerListPanel.php`
- `lib/pkp/pages/submission/PKPSubmissionHandler.php` (`getReviewerSuggestionsStep()`, `getReviewerSuggestionsListPanel()`); `lib/pkp/templates/submission/wizard.tpl`, `review-reviewer-suggestions.tpl`; `lib/pkp/pages/dashboard/PKPDashboardHandler.php` (`isReviewerSuggestionEnabled`)
- `lib/pkp/classes/controllers/grid/users/reviewer/PKPReviewerGridHandler.php` (`getReviewerForm()`); `lib/pkp/controllers/grid/users/reviewer/form/ReviewerForm.php` (`execute()`), `AdvancedSearchReviewerForm.php`, `CreateReviewerForm.php`, `EnrollExistingReviewerForm.php`; `lib/pkp/templates/controllers/grid/users/reviewer/form/advancedSearchReviewerForm.tpl`, `advancedSearchReviewerAssignmentForm.tpl`, `createReviewerForm.tpl`, `enrollExistingReviewerForm.tpl`; `lib/pkp/js/controllers/grid/users/reviewer/AdvancedReviewerSearchHandler.js`, `lib/pkp/js/controllers/form/FormHandler.js` (`containerCloseHandler()`)
- lib/ui-library `src/components/ListPanel/reviewerSuggestions/ReviewerSuggestionsListPanel.vue`, `ReviewerSuggestionsEditModal.vue`; `src/components/ListPanel/users/SelectReviewerListPanel.vue`, `SelectReviewerSuggestionListItem.vue`, `SelectReviewerListItem.vue`; `src/components/Form/Form.vue`; `src/managers/ReviewerSuggestionManager/ReviewerSuggestionManager.vue`, `reviewerSuggestionManagerStore.js`, `useReviewerSuggestionManagerActions.js`; `src/pages/workflow/WorkflowPageOJS.vue`, `WorkflowPageOMP.vue`, `composables/useWorkflowConfig/workflowConfigEditorialOJS.js`, `workflowConfigEditorialOMP.js`, `useWorkflowConfigOMP.js`; `src/components/Container/SubmissionWizardPage.vue`; `src/composables/useFetch.js`, `src/stores/modalStore.js`
- `lib/pkp/locale/en/submission.po` (`submission.reviewerSuggestions`, `editor.submission.reviewerSuggestions`, `editor.submission.findAndSelectReviewerFromSuggestions`, `submission.wizard.noReviewerSuggestions`, `reviewerSuggestion.suggestionReason*`, `submission.forReviewerSuggestion`), `grid.po` (`grid.action.*ReviewerSuggestion*`), `manager.po` (`manager.setup.reviewOptions.reviewerSuggestionEnabled*`), `user.po` (`user.authorization.submission.complete.reviewerSuggestionRestrict`), `default.po` (`default.submission.step.reviewerSuggestions`)
- upstream tests: `lib/pkp/cypress/support/command_reviewer_suggestion.js`; `ojs cypress/tests/data/60-content/ZzeddSubmission.cy.js`
