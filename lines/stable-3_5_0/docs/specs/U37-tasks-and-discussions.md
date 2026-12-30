---
name: tasks-and-discussions
status: verified
---

# Discussions

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Everyone who works on a submission needs a place to talk about it: the
editor asks the author a question, the Copyeditor is asked to start, a
reviewer asks the editor about a file. Every workflow stage carries a list
for this, headed "Pre-Review Discussions" on the Submission stage, "Review
Discussions" on a review stage, "Copyediting Discussions" and "Production
Discussions"; a preprint server's one list is headed "Discussions". On it
a person opens a **discussion**, a named thread of messages between the
people ticked as its participants. Participants reply and attach files;
an editor or an assistant closes the discussion when it is done. Each
message reaches the other participants by email and in their Tasks panel. A
new discussion can start from one of the journal's **predefined
messages**, which are email templates kept with the journal's other
emails. <sup>a</sup> <sup>td1</sup>

A discussion is a conversation and nothing more: it has no due date, no
person responsible for it and nothing to start or complete, and no screen
lists its history. Nothing opens a discussion by itself when a submission
reaches a stage. <sup>td2</sup>

Which panels a stage shows, and to whom, belongs to the stage's feature:
*[Submission stage](U25-submission-stage.md)*, *[Review stage &
rounds](U26-review-stage-and-rounds.md)*, *[Copyediting
stage](U32-copyediting-stage.md#panels)* and *[Production
stage](U33-production-stage.md#panels)*; a reviewer meets the review
stage's list in the review form (*[Reviewer's
review](U28-reviewers-review.md#step-3)*), and a preprint server's Author
meets it on the "Discussions" page of the Preprint entries (*[Production
stage](U33-production-stage.md#author-view)*). This spec describes how the
list and its windows work once they are on screen. The header's Tasks
panel, where each message also lands, is a different screen
(*[Notifications
center](U05-notifications-center-and-email-preferences.md)*).
<sup>a</sup> <sup>td1</sup>

## Actors & permissions

Who may open a stage at all is the shared workflow gate,
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
The rows below use four terms. <sup>b</sup>

- **Manager-level**: the Site Administrator (while they also hold a
  manager-level role in the journal, as whoever creates a journal does),
  the Journal Manager, the Editor and the Production editor, in the
  journal, while they are not assigned to the submission, or are assigned
  in one of those roles. A Site Administrator without such a role can open
  no stage, so sees no list. An assigned Production editor may open only
  some stages, never the Submission stage, so never sees its list
  ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)).
  A preprint server's manager-level role is its Preprint Server
  Manager. <sup>b</sup> <sup>td3</sup> <sup>td15</sup>
- **The assigned role counts**: a manager-level person assigned to the
  submission in another role acts in that role on its lists. A Journal
  Manager assigned as Section Editor sees only the discussions they are a
  participant of, and has no "Delete". Three things still follow the roles
  the person holds in the journal, whatever they are assigned as: the
  predefined messages, "Leave Discussion" and deleting a reply.
  <sup>b</sup> <sup>td3</sup>
- **Assistant roles**: Copyeditor, Layout Editor, Proofreader and the
  journal's other assistants, assigned to the stage. <sup>b</sup>
  <sup>td4</sup>
- **Participant**: a person ticked under "Participants" of that
  discussion (Rule 7). <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the list and its rows** (Rules 1–3) | • Everyone who can open the stage sees the list. The Reviewer sees the review stage's list in the review form, from step 3 on, while their review is neither declined nor cancelled (on a press, see Rule 1a)<br>• Manager-level: every discussion of the stage, participant or not<br>• Everyone else (Section Editor, Guest Editor {OJS}, the assistant roles, Author, Reviewer): only the discussions they are a participant of <sup>b</sup> <sup>td4</sup> |
| **"Add discussion"** (Rules 6–11) | • Everyone who sees the list <sup>b</sup> <sup>td4</sup> |
| **Open a discussion** (its name; Rule 12) | • Everyone who sees the row <sup>b</sup> <sup>td4</sup> |
| **Reply** ("Add Message"; Rule 13) | • Everyone who sees the row, on a closed discussion too. A manager-level person who is not a participant becomes one by replying <sup>g</sup> <sup>td19</sup> |
| **"Edit"** (Rule 15) | • Manager-level people, Section Editors and Guest Editors {OJS}: every discussion they see, closed or not<br>• An assistant role, the Author, the Reviewer: only a discussion whose first message they wrote, for one hour after writing it ⚠ [A12](#a12) <sup>b</sup> <sup>td4</sup> <sup>td26</sup> |
| **"Delete"** a discussion (Rule 19) | • Manager-level people only: neither the Section Editor nor the person who opened it. Anyone may delete a row of their own that was never saved, the "—" of Rule 9 <sup>b</sup> <sup>td4</sup> |
| **Close or reopen** (the "Closed" box; Rule 17) | • Manager-level people, Section Editors and Guest Editors {OJS}: every discussion they see<br>• An assistant role: every discussion they are a participant of<br>• Author, Reviewer: never, the box is greyed on their own discussions too <sup>b</sup> <sup>td4</sup> |
| **"Order"** the list (Rule 4) | • Manager-level people, Section Editors and Guest Editors {OJS} <sup>b</sup> <sup>td6</sup> |
| **"Leave Discussion"** (Rule 16) | • The Site Administrator and whoever holds a Journal Manager, Editor or Production editor role in the journal, on a discussion they are one of three or more participants of <sup>k</sup> <sup>td27</sup> |
| **Delete a reply** (Rule 18) | • The person who wrote it<br>• On anybody's reply: the Site Administrator and whoever holds a manager-level, Section Editor, Guest Editor {OJS} or assistant role in the journal<br>• Nobody deletes the first message <sup>g</sup> <sup>td29</sup> |
| **Attach files** to a message (Rule 14) | • "Upload File": everyone who writes a message, but not in another person's discussion under "Edit" (Rule 15d)<br>• "Select Files" (files already on the submission): manager-level people, Section Editors, Guest Editors {OJS} and the assistant roles<br>• The Author, the Reviewer: never "Select Files" <sup>h</sup> <sup>td22</sup> <sup>td24</sup> |
| **Use a predefined message** (Rule 10) | • Whoever holds a manager-level, Section Editor, Guest Editor {OJS} or assistant role in the journal. The Author and the Reviewer have no drop-down for them <sup>f</sup> <sup>td15</sup> |
| **Change the predefined messages** (Settings bullet 1) | • Whoever may edit the journal's emails: the Journal Manager, the Editor, the Production editor and the Site Administrator (on a press or a preprint server, only one who also holds a manager-level role there) <sup>p</sup> <sup>td40</sup> |

## Fields & validation

**The "Add discussion" and "Update discussion" window** (Rules 6–11, 15).
<sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Participants" | At least two | A list of boxes, one per person offered (Rule 7), each "{full name}, {roles}". "Add discussion" opens with the signed-in person ticked, "Update discussion" with the discussion's participants. The refusals on "OK" are Rule 8's. <sup>d</sup> <sup>td7</sup> |
| "Choose a predefined message to use, or fill out the form below." | No | A drop-down, blank when the window opens, with one line per predefined message of the stage (Rule 10). Shown to the people Actors names. <sup>f</sup> <sup>td15</sup> |
| "Subject" | Yes | Empty, "OK" is refused with "This field is required." under it; with spaces only, with "A discussion subject is required." at the window's top. The window states no longest length, and a subject over 255 characters is not saved (Rule 11f). The subject names the discussion's row and window and heads its emails (Side effects). <sup>d</sup> <sup>e</sup> <sup>td10</sup> <sup>td17</sup> |
| "Message" | Yes | Rich text, with buttons for bold, italic, underline, links and images. Empty, with "Subject" filled, "OK" is refused with "Errors occurred processing this form" and "A discussion message is required." at the window's top; nothing marks the box (Rule 11a). Spaces alone pass and are saved as a blank message. In "Update discussion" it holds the discussion's first message (Rule 15). <sup>d</sup> <sup>e</sup> <sup>td10</sup> |
| "Attached Files" | No | A list under "Message" with "Search", "Upload File" and, for the people Actors names, "Select Files" (Rule 14). It reads "No Files" when empty. <sup>h</sup> <sup>td22</sup> |

**The reply form** (in the discussion's window, after "Add Message"; Rule
13). <sup>g</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Message" | Yes | Rich text like the box above. Empty, "OK" is refused with "Errors occurred processing this form" and "A discussion message is required." above it. Spaces alone pass and are saved as a blank message. <sup>g</sup> <sup>td19</sup> |
| "Attached Files" | No | As above (Rule 14). <sup>h</sup> <sup>td22</sup> |

## Rules & state

<a id="panel"></a>
1. **The list.** Under its heading (Purpose) stands a table with the
   columns "Name", "From", "Last Reply", "Replies" and "Closed", and "Add
   discussion" at its top right. No line of text introduces it. Both
   review stages of a press head their lists "Review Discussions". An
   empty list reads "No Items". The oldest discussion comes first, until
   someone reorders the rows (Rule 4). A stage has one list: on a second
   review round, the review stage's list still holds the first round's
   discussions. <sup>a</sup> <sup>td1</sup> <sup>td5</sup>
   - 1a. {OMP} On a press, step 3 of the review form shows the External
     Review's list to an Internal Review reviewer too, so the discussions
     they are in on Internal Review are not there. One they add there with
     their own box ticked is refused with "A selected participant is not
     assigned to this stage.". With it unticked, the discussion is saved
     only when two other people are ticked, two being the least (Rule 8a);
     on a book with a single editor it is refused too. A discussion saved
     this way stands on External Review: the ticked editors get its email,
     and find it in that stage's list once the book is sent to External
     Review. The reviewer, not being ticked, does not have it in their
     list. Once their review is submitted, the page shows the Internal
     Review's list, and "Add discussion" works. <sup>a</sup>
     <sup>td42</sup>
<a id="states"></a>
2. **Open or closed.** A discussion is open until its row's "Closed" box
   is ticked, and only that box says which. A closed row stays where it
   stood in the list, and the discussion's window does not say it is
   closed. <sup>c</sup> <sup>td28</sup>
<a id="row"></a>
3. **A row's cells.** <sup>c</sup> <sup>td5</sup>
   - 3a. "Name" is the discussion's subject, a link that opens its window
     (Rule 12). A discussion that was never saved reads "—" (Rule 9).
   - 3b. "From" is the username of whoever wrote the first message, with
     its date and time under it.
   - 3c. "Last Reply" shows the same for the newest reply, or "-" while
     there is none.
   - 3d. "Replies" counts the messages after the first, the empty one of
     Rule 13d included.
<a id="order"></a>
4. **"Order".** Once the list holds two rows, "Order" stands beside "Add
   discussion" for the people Actors names. Pressed, it lets the rows be
   dragged, with "Done" and "Cancel ordering" under the list.
   <sup>k</sup> <sup>td6</sup>
   - 4a. "Done" keeps the new order for everyone who opens the list; a
     discussion added later goes to the end. When a Section Editor who sees
     only some of the discussions presses "Done", the ones they do not see
     may change place too. <sup>td6</sup>
   - 4b. "Cancel ordering" puts the rows back. Leaving the page before
     "Done" asks nothing and loses the new order. <sup>td6</sup>
<a id="row-menu"></a>
5. **A row's actions.** The arrow before a row's name opens a strip under
   the row with "Edit" (Rule 15) and, in red, "Delete" (Rule 19), each
   shown only to whoever may use it (Actors). A closed discussion offers
   the same two. A row that offers neither has no arrow.
   <sup>b</sup> <sup>td4</sup>
<a id="add-window"></a>
6. **The "Add discussion" window.** "Add discussion" opens a side window
   of that name. From the top it holds "Participants" (Rule 7), the
   predefined messages (Rule 10), "Subject", "Message", "Attached Files"
   (Rule 14), the line "Required fields are marked with an asterisk: *",
   and "Cancel" and "OK" (Rule 11). A person assigned to the stage as the
   Author or in an assistant role also reads "You can update this
   discussion for 59 minutes." above the buttons (Rule 15c).
   <sup>d</sup> <sup>td7</sup>
<a id="offered"></a>
7. **Who is offered under "Participants".** Each person is listed as
   "{full name}, {roles}": every role the person holds in the journal at
   the level they are assigned with, or "Unassigned" for a person not
   assigned to the stage, such as a Journal Manager who opens the
   window. A person assigned to the stage in two roles of one level, such as
   Layout Editor and Proofreader, has both roles listed twice {OJS OMP}.
   <sup>d</sup> <sup>td7</sup>
   - 7a. Always: the signed-in person, and everyone assigned to the stage
     on the Participants panel (editors, assistant roles, the Author). A
     manager-level person who is not assigned is offered only to
     themselves. <sup>d</sup> <sup>td7</sup>
   - 7b. On a review stage, an editor (manager-level people, Section Editors
     and Guest Editors {OJS}) is also offered every reviewer of the
     submission, from every round, whatever became of the request: one who
     has not answered, who declined, whose request was cancelled or who has
     submitted the review is listed like one who accepted. Only "Unassign
     Reviewer", before an answer, takes the person off the list. An
     assistant role is offered no reviewer. <sup>m</sup> <sup>td8</sup>
   - 7c. To an Author, a review stage offers only the reviewers of an
     "Open" review who accepted, one cancelled afterwards included.
     <sup>m</sup> <sup>td9</sup>
   - 7d. To a Reviewer, the review stage offers themselves and the people
     assigned to the stage, never another reviewer. A reviewer whose own
     review is "Anonymous Reviewer/Anonymous Author" is not offered the
     Author; one whose review is "Anonymous Reviewer/Disclosed Author" is
     offered the Author and refused on "OK" if they tick them ⚠
     [A14](#a14). <sup>m</sup> <sup>td9</sup>
   - 7e. "Update discussion" offers the same people as "Add discussion"
     would, with the discussion's participants among them ticked. A person
     no longer assigned to the stage, and a reviewer taken off with
     "Unassign Reviewer", have no box in either. A participant who is not
     among the people offered has no box (Rule 15b).
     <sup>i</sup> <sup>td25</sup>
   - 7f. {OMP} On a press, a review stage also lists the reviewers of the
     other review stage, to an Author those of "Open" reviews. One who has
     no request on the stage at hand is refused on "OK" (Rule 8c).
     <sup>m</sup> <sup>td12</sup>
   - 7g. A reviewer reads "{full name}, Reviewer ({review type})", such as
     "Reviewer (Anonymous Reviewer/Anonymous Author)", with "Reviewer
     ({review type})" once more for each further request they had on the
     submission. <sup>m</sup> <sup>td8</sup>
<a id="save-refusals"></a>
8. **What "OK" refuses about participants.** Each refusal below, and that
   of an empty "Message", leaves the window open with "Subject", "Message",
   the predefined message and the attached files as they were. The
   "Participants" boxes go back to how the window opened, so "OK" pressed
   again is refused again. <sup>e</sup> <sup>td10</sup>
   - 8a. Fewer than two people ticked: "Please ensure that you have filled
     out the message field and included someone other than yourself in the
     discussion.". The same sentence comes when the message is filled in and
     one other person is ticked but one's own box is not: two people are the
     least. With two others ticked and their own box unticked, a person
     saves the discussion without themselves; the row names them under
     "From", but unless they are manager-level it is not in their own list.
     <sup>e</sup> <sup>td10</sup>
   - 8b. On a review stage, a discussion with a reviewer whose review is
     not "Open" may hold no second such reviewer, no Author and no
     reviewer of an "Open" review: "A discussion can not be created with
     the selected participants because it would impact the anonymity of the
     review process.". Editors and assistant roles may always join, unless
     they also review the submission: then they count as the reviewer they
     are. Reviewers of "Open" reviews may share a discussion with each other
     and with the Author. <sup>m</sup> <sup>td11</sup>
   - 8c. A ticked person who is neither assigned to the stage nor its
     reviewer: "A selected participant is not assigned to this stage.". A
     manager-level person's own box is let through. The boxes offer such
     a person only on a press's review stages (Rule 7f), or when someone is
     taken off the stage while the window is open.
     <sup>e</sup> <sup>td12</sup>
   - 8d. The reason stands under "Errors occurred processing this form" at
     the window's top. When the window is scrolled down so that its top is
     out of sight, the reason shows alone, as a notice at the top right of
     the page {OJS OMP}. Either way it disappears after a few seconds {OJS
     OMP}. <sup>e</sup> <sup>td11</sup>
<a id="unsaved-row"></a>
9. **The discussion exists once the window opens.** Pressing "Add
   discussion" already adds a row to the stage's list: named "—", with the
   person's username under "From". Manager-level people and the person who
   opened the window see it when the list next loads, and are offered "Edit"
   and "Delete" on it. Its name opens a window with an empty title, its
   opener as the one participant and a blank message.
   <sup>e</sup> <sup>td13</sup>
   - 9a. "OK" gives the row its subject; the window's "Close" control and
     Escape take it away. The "Cancel" link leaves it. When the person then
     leaves or reloads the page, the row sometimes goes and sometimes stays;
     closing the browser tab removes it. <sup>e</sup> <sup>td13</sup>
   - 9b. A manager-level person may delete the row while its window is still
     being filled in: "OK" then brings the browser's alert "Invalid
     discussion." and nothing can be saved. <sup>td13</sup>
   - 9c. A Journal Manager who pressed "Cancel" and, on the same page, opens
     the "—" row's "Edit", fills it in and presses "OK" has saved the
     discussion for everyone. When they then reload, go to another page or
     close the tab, the discussion is often deleted, without a question or
     message. A Section Editor's stays. <sup>e</sup> <sup>td13</sup>
<a id="templates-in-window"></a>
10. **Predefined messages.** The drop-down "Choose a predefined message to
    use, or fill out the form below." lists the stage's discussion email
    and the emails the journal keeps as its alternatives (Settings bullet
    1). "Update discussion" offers it too. <sup>f</sup> <sup>td15</sup>
    - 10a. Choosing one replaces "Subject" and "Message" with the email's
      subject and text at once. Nothing asks first, and what was typed is
      lost. "Participants" and "Attached Files" stay as they were.
      <sup>f</sup> <sup>td16</sup>
    - 10b. The submission's title and authors, the journal's name, the
      sender's name and the other placeholders are filled in at once. The
      recipient's name is not: "Message" reads "Dear {$recipientName},". On
      a press "Index Requested" also shows "Username:
      {$recipientUsername}". On "OK" each participant's email carries their
      own, while the discussion's first message shows the placeholder to
      everyone until someone rewrites it with "Edit" (Rule 15).
      <sup>f</sup> <sup>td16</sup>
    - 10c. Choosing the blank line again changes nothing: the email's
      subject and text stay in the fields, another message can be chosen,
      and "OK" saves what stands there. <sup>f</sup> <sup>td16</sup>
<a id="save-cancel"></a>
11. **"OK", "Cancel" and "Close".** <sup>e</sup> <sup>td13</sup>
    - 11a. "OK" with "Subject" empty sends nothing and puts "This field is
      required." under it, without a word on an empty "Message". With
      "Subject" filled, an empty "Message" is refused like the participants
      of Rule 8. <sup>td10</sup>
    - 11b. A successful "OK" closes the window with no notice; the list
      shows the discussion, and the emails and Tasks rows of Side effects
      go out. <sup>td10</sup>
    - 11c. "Cancel" closes the window at once and asks nothing, even when
      something was typed. The window's "Close" control and Escape close an
      unchanged window at once. After a box, a predefined message or the
      subject was changed, they make the browser first ask "The data on this
      form has changed. Do you wish to continue without saving?": its
      "Cancel" returns to the window as it was, its "OK" closes it.
      <sup>td13</sup>
    - 11d. After such a change, leaving the workflow page raises the
      browser's leave-page prompt, until the question's "OK" has closed the
      window. <sup>td14</sup>
    - 11e. "Close", Escape and leaving the page ask nothing, and the text is
      lost, when only "Message" was typed in, or after a refused "OK" until
      something is changed again. Escape also asks nothing while the cursor
      is still in "Subject", and does nothing from inside "Message".
      <sup>td13</sup> <sup>td14</sup>
    - 11f. A subject over 255 characters is not saved, and no message says
      so: "OK" stays greyed with a turning spinner, also after the subject is
      shortened. The window can only be left, its text is lost, and a "—"
      row stays in the list (Rule 9), after "Close" too. In "Update
      discussion" the discussion stays as it was. <sup>e</sup>
      <sup>td17</sup>
<a id="discussion-window"></a>
12. **The discussion's window.** A row's name opens a side window titled
    with the discussion's subject. <sup>g</sup> <sup>td18</sup>
    - Under "Participants" it lists each participant as "{full name}
      ({username})", without roles, and beside the heading stands "Edit"
      for whoever may edit (Rule 15).
    - Under "Messages" a table "Note", "From" holds one row per message,
      oldest first: its text, its attached files as links that download
      them, and the writer's username with the date and time.
    - Below stand "Add Message" (Rule 13) and, for whoever may leave,
      "Leave Discussion" (Rule 16).
<a id="reply"></a>
13. **Replying.** "Add Message" opens the reply form under the messages,
    with "Message", "Attached Files", "Cancel" and "OK". While the form is
    open, "Add Message" and "Leave Discussion" are not shown, and everyone
    else's list already counts one more reply, by this person.
    <sup>g</sup> <sup>td19</sup>
    - 13a. "OK" with "Message" empty is refused (Fields) and saves
      nothing. <sup>td19</sup>
    - 13b. "OK" saves the reply and closes the discussion's window. The
      row shows the writer and the time under "Last Reply" and one more
      under "Replies". The reply goes to every other participant (Side
      effects). <sup>td19</sup>
    - 13c. A closed discussion still takes replies. A reply from anyone but
      the writer of the first message reopens it: its "Closed" box is
      unticked again. The first writer's own reply leaves it closed.
      <sup>j</sup> <sup>td28</sup>
    - 13d. "Cancel" closes the form and the discussion's window, asks
      nothing and leaves an empty message, with any uploaded file. In the
      window only its writer sees it, and can delete it (Rule 18). When they
      leave or reload the page it sometimes goes; closing the browser tab
      removes it. The window's "Close" control and Escape leave none.
      <sup>g</sup> <sup>td20</sup>
    - 13e. A manager-level person whom someone else's edit takes off the
      discussion while they have its window open can still reply from it,
      and is a participant again. Anybody else is refused by a browser
      alert, "You do not have permission to access this discussion.", on
      "Add Message", or on "OK" when the form was already open; the window
      and the typed text stay. In the second case the row goes on counting
      their unsent message under "Replies", and no window shows it, so
      nobody can delete it. <sup>td21</sup>
    - 13f. While the empty message of Rule 13d is there, everyone else's row
      counts it under "Replies" and names the person under "Last Reply", and
      their Tasks row reads "{name} replied to {subject}: " in place of the
      real last reply. <sup>td20</sup> <sup>td36</sup>
    - 13g. Text typed in a reply is lost without a question by "Cancel",
      "Close", Escape, a reload or another address. <sup>td20</sup>
<a id="attach-files"></a>
14. **Attaching files.** "Attached Files" lists the message's files with
    their number, name, date and component, under "Search", "Upload File"
    and "Select Files" (Actors). The arrow of a file offers "More
    Information" (Rule 14e), "Edit" (its name) and "Delete" to everyone.
    <sup>h</sup> <sup>td22</sup>
    - 14a. "Upload File" opens "Upload a Discussion File", in three steps:
      "1. Upload File" asks for an "Article Component" ("Submission
      Component" on a press, "Preprint Component" on a preprint server)
      and the file, "2. Review Details" shows its name, "3. Confirm" ends
      with "Complete". When the message already has a file, step 1 first
      asks "If you are uploading a revision of an existing file, please
      indicate which file.", on "This is not a revision of an existing
      file". <sup>td22</sup>
    - 14b. "Select Files" opens a window of that name: "Files can be
      attached for inclusion in this discussion from the list below." over
      a list "Discussion Files" with the columns "Select", "Name" and
      "Component". It opens on the files of the discussion's own stage,
      those attached to the discussion's messages included; "Show files from
      all accessible workflow stages." adds the files of the other stages
      the person may open. A file ticked there is attached on "OK", as a
      copy: the submission's own list keeps its file. <sup>td23</sup>
    - 14c. On a preprint server the list never holds the preprint's galley
      files ⚠ [OPS2](#ops2). It reads "No Items" until a message of the
      discussion has a file, and then lists that file; "Show files from all
      accessible workflow stages." adds nothing. <sup>td23</sup>
    - 14d. Saved, each file is a link under its message and is attached to
      the message's emails. <sup>td22</sup>
    - 14e. "More Information" on an attached file opens "Information Center"
      for manager-level people and Section Editors. It fails for the people
      below. <sup>td22</sup>
      - An assistant role {OJS OMP} gets two alerts, "The current role does
        not have access to this operation." and "undefined", over a window
        that stays on "Loading".
      - The Author's window reads "The current role does not have access to
        this operation.".
      - The Reviewer's {OJS OMP} reads "You don't currently have access to
        that stage of the workflow.".
    - 14f. Once the file has gone up, the "Close" control of "Upload a
      Discussion File" does not undo it. In step 1 it asks "The data on this
      form has changed. Do you wish to continue without saving?", in step 2
      nothing. Once the window has closed, "Attached Files" does not show the
      file yet, but it goes out with the message. "Cancel" in step 1 takes
      the file away.
      <sup>td22</sup>
    - 14g. In a reply, "Select Files" opens with the first message's files
      ticked, so "OK" attaches copies of them again unless they are
      unticked; a file the reply already has stands unticked. In "Update
      discussion", unticking a file does not take it off. <sup>td23</sup>
    - 14h. The arrow of a file in "Select Files" offers the same three
      actions. Its "Delete" asks "Are you sure you wish to delete this item?
      This action cannot be undone." and removes the file itself, from the
      message or the stage's list it belongs to. On a file of "Submission
      Files" a Section Editor is refused: "The current user is not
      authorized to access the specified submission file."; once that alert
      is answered the question stays, its "OK" and "Cancel" both greyed,
      until Escape closes it {OJS OMP}. <sup>td23</sup>
<a id="edit"></a>
15. **"Edit".** "Edit", in the row's strip or beside "Participants" in the
    discussion's window, opens "Update discussion": the window of Rule 6
    with the discussion's participants, subject, first message and that
    message's files. <sup>i</sup> <sup>td24</sup>
    - 15a. "OK" rewrites the subject, the participants and the first
      message. Each newly ticked participant is sent the first message, with
      its files (Side effects); nobody else is told, but someone who ticks
      their own box gets it too when theirs is the first box of the list.
      The row's "From" keeps the first writer and the original time. No
      screen says that a discussion was edited; the Activity Log has only
      the emails and files an edit brings (Side effects).
      <sup>i</sup> <sup>td24</sup>
    - 15b. A participant who has no box in the window (Rule 7e), such as an
      unassigned Journal Manager when a Section Editor edits, or a disabled
      account, is taken off the discussion by "OK"; neither person is told,
      and no further message reaches them. When fewer than two of the people
      offered are ticked, "OK" is refused (Rule 8a), so a discussion between
      an unassigned Journal Manager and one Section Editor cannot be changed
      by that Section Editor, not even its subject, without adding someone ⚠
      [A20](#a20). <sup>i</sup> <sup>td25</sup>
    - 15c. An assistant role, the Author and the Reviewer are offered
      "Edit" for one hour after writing the first message ([A12](#a12)).
      To an assistant role or an Author assigned to the stage the window
      says how long is left: "You can update this discussion for 58
      minutes.". A Reviewer reads no such line. An Author's "OK" pressed
      after the hour, in a window opened within it, saves nothing and says
      nothing: the window stays, still reading the minutes that were left.
      Manager-level people and Section Editors have no limit.
      <sup>b</sup> <sup>td26</sup>
    - 15d. A file added or deleted under "Attached Files" is on the saved
      message at once, whether the window is then left by "OK", "Cancel" or
      "Close". On a discussion somebody else wrote, "Upload File" opens a
      window that reads only "You do not have access to this discussion
      message."; "Select Files" and "Delete" work. <sup>i</sup>
      <sup>td24</sup>
    - 15e. When "Edit" was pressed in the discussion's window, that window
      shows the new participants at once after "OK", and the new name and
      message when it is opened again. <sup>td24</sup>
<a id="leave"></a>
16. **"Leave Discussion".** The discussion's window offers it to the people
    Actors names, while the discussion has three or more participants. It
    asks "Leave Discussion", "If you leave this discussion you will no
    longer be notified of new messages. Would you like to leave the
    discussion?", with "OK" and "Cancel". "OK" closes the window and takes
    the person off the participants. A manager-level person still sees the
    row; one assigned as Section Editor no longer does once the list loads
    again. <sup>k</sup> <sup>td27</sup>
<a id="close"></a>
17. **Closing and reopening.** Ticking a row's "Closed" box closes the
    discussion at once, and unticking it reopens it. Neither asks
    anything, emails anyone or leaves a record. A reply can reopen a closed
    discussion too (Rule 13c). <sup>j</sup> <sup>td28</sup>
<a id="delete-reply"></a>
18. **Deleting a reply.** In the discussion's window, the arrow before a
    reply opens a strip with "Delete", for the people Actors names. It asks
    "Delete", "Are you sure you wish to delete this item? This action
    cannot be undone.", with "OK" and "Cancel". "OK" removes the message
    from the window at once; the row's "Replies" and "Last Reply" change
    when the list loads again. Nobody is emailed. The first message has no
    arrow. <sup>g</sup> <sup>td29</sup>
<a id="delete"></a>
19. **Deleting a discussion.** "Delete" in the row's strip asks the same
    question. "OK" removes the discussion with its messages, and the rows
    it gave people in their Tasks panel; nobody is emailed. "Cancel"
    changes nothing. Someone who presses the name of a discussion deleted
    since their list loaded gets a window that reads only "Invalid
    discussion.". <sup>z</sup> <sup>td30</sup>
<a id="roles-in-window"></a>
20. **Roles and anonymity in what people see.** A person's roles are
    printed only beside the boxes of "Add discussion" and "Update
    discussion" (Rule 7). The discussion's window gives names and
    usernames alone. The rules that keep reviewers and authors apart are
    Rules 7c, 7d and 8b, and the footer of a discussion's emails (Side
    effects). <sup>m</sup> <sup>td18</sup>
<a id="other-sources"></a>
21. **Discussions that other screens open.** Besides "Add discussion", they
    come from: <sup>l</sup> <sup>td31</sup>
    - a message sent from the Participants panel's "Assign" or "Notify"
      ([→ Notify](U35-stage-participants.md#notify)): the row carries the
      message's subject, with the sender under "From", and the sender and
      the person written to are its participants. The row shows once the
      stage is opened again (another entry of the workflow menu pressed,
      then the stage's own) or the page is loaded again. Sent to oneself,
      the sender is the only participant;
    - the submission wizard's comments box (*[Submission
      wizard](U21-submission-wizard.md)*): on submit, a discussion named
      "Comments for the Editor" ("Cover Note to Editor" on a press,
      "Comments for the Moderator" on a preprint server) on the Submission
      stage (Production on a preprint server), from the submitting author,
      with every editor, assistant and author assigned to that stage as
      participants. When a manager submits as a manager, it is from them,
      and on a journal and a press they are not a participant;
    - a recommending editor's recommendation (*[Editorial decision
      recording](U34-editorial-decision-recording.md#recommendation)*): a
      discussion named with the recommendation email's subject, from the
      recommending editor, with the deciding editors as its only
      participants. The recommending editor sees no row for it.
<a id="disabled-participants"></a>
22. **A disabled account.** A participant whose account is disabled stays
    named under "From" and in the window's "Participants" and "Messages".
    They are offered in neither "Add discussion" nor "Update discussion",
    so an edit by anybody takes them off (Rule 15b), and they receive no
    email or Tasks row. <sup>o</sup> <sup>td32</sup>
    - 22a. {OJS OMP} A recommendation still makes a disabled deciding editor
      a participant, without an email. <sup>l</sup> <sup>td32</sup>
    - 22b. {OPS} When a Moderator assigned to an unfinished submission has
      been disabled, an Author who submits it with comments is left on the
      Review step with "Submit" greyed and no message, although the
      submission has gone in and the discussion is there. <sup>l</sup>
      <sup>td32</sup>
<a id="languages"></a>
23. **Languages.** The list and its windows follow the interface language.
    In French a preprint server's list has no translated heading, nor has
    the Author's "Discussions" entry or the Moderator's role beside
    "Participants": each shows its text's internal name between hash signs,
    as on every screen (*[Languages &
    locales](U57-languages-and-locales.md)*). Predefined messages come in
    the interface language, each part (name, subject, text) in English
    where the email lacks a French one. <sup>ad</sup> <sup>td34</sup>

## Side effects

- **Emails.** Saving a new discussion emails every participant but the
  person who saves it, and a reply every participant but its writer. The
  subject is the discussion's subject, with "Re: " before it on a reply.
  The From line names the person who pressed "OK", the body is the message,
  with its files attached. An edit emails only the newly added participants,
  with the first message (Rule 15a). Closing, reopening, leaving and
  deleting email nobody. <sup>n</sup> <sup>td35</sup>
- **The email's last line** reads "Reply to this comment at #{submission
  number} {the first author's family name} or unsubscribe from emails sent
  by {journal name}.". With two or more contributors "et al." follows the
  name; an author without a family name is named by the given name. The copy
  of a reviewer whose review is "Anonymous Reviewer/Anonymous Author" leaves
  the name out. <sup>n</sup> <sup>ak</sup> <sup>td35</sup>
- **The "unsubscribe" link** of a reply's email opens "404 Not Found" once
  the next reply is saved or the person has replied themselves; that of a
  first message, once the discussion is deleted. <sup>n</sup>
  <sup>td35</sup>
- **Tasks rows.** A new discussion gives the same people a row in the
  header's Tasks panel, "{writer's full name} started a discussion:
  {subject}: {message}"; a reply gives "{writer's full name} replied to
  {subject}: {message}". A subject of more than 200 characters is cut to
  its first 200, ending "...". A message of up to 198 characters stands
  whole; from 199 on, its first 199 are followed by "...". An edit that takes
  a person off the discussion removes its rows from their panel. The panel
  itself is *[Notifications
  center](U05-notifications-center-and-email-preferences.md)*'s.
  <sup>n</sup> <sup>td36</sup>
- **One reply row.** A person has one reply row per discussion: a new
  reply's row replaces the last one's, and whoever writes the reply loses
  theirs and gets none. The row reads the discussion's newest message.
  After a reply is deleted it names the message before it, for that
  message's own writer too, and calls the first message a reply when no
  other is left. <sup>n</sup> <sup>td36</sup>
- **Who is not told.** The first message follows the person's "Discussion
  added." boxes and a reply their "Discussion activity." boxes (Settings
  bullet 3). A disabled account gets neither email nor row (Rule 22).
  <sup>n</sup> <sup>td37</sup>
- **The discussions other screens open** (Rule 21) send their own emails;
  the wizard's comments reach every participant, the submitting author
  included. They follow the person's "Discussion added." boxes only in
  part: <sup>l</sup> <sup>td31</sup>
  - With "Enable these types of notifications." unticked, the wizard's
    comments and a recommendation still arrive by email, without a Tasks
    row, and a "Notify" message not at all.
  - With "Do not send me an email for these types of notifications." ticked,
    the wizard's comments give the row alone; "Notify" and a recommendation
    send the email too.
- **The stage's notice box.** On Copyediting, and on a journal's
  Production, the first discussion saved on the stage, whoever its
  participants are, moves the notice of the submission's assigned Editor,
  Production editor, Section Editor and Guest Editor {OJS}; nobody else has
  the box. The page where the discussion was saved or deleted keeps the
  old text; the new one shows when the page is loaded again and, on a
  journal's Production, also on coming back to "Production" from another
  entry of the workflow menu. <sup>q</sup> <sup>td38</sup>
  - On Copyediting it moves from "Assign a copyeditor using the Assign link
    in the Participants list." to "Awaiting Copyedits.". A submission that
    skipped review has no box until its first discussion.
  - On a journal's Production it moves from "Assign a user to create galleys
    using the Assign link in the Participants list." to "Awaiting Galleys.".
  - Deleting the stage's last saved discussion moves it back to the "Assign
    a …" text, on a submission that skipped review too. With a "—" row
    (Rule 9) still in the list, it stays at the "Awaiting …" one.
  - On a journal's Production with no saved discussion, a "—" row leaves the
    "Assign a …" text standing when it appears, but the box can later turn
    to "Awaiting Galleys." all the same ([→ Production stage, Rule
    3b](U33-production-stage.md#notices)). <sup>td38</sup>
  - A press's Production box keeps "Awaiting approval."; a preprint server
    has no notice box ([→ Copyediting
    notices](U32-copyediting-stage.md#notices), [→ Production
    notices](U33-production-stage.md#notices)).
- **The submission's logs.** On the Activity Log (*Submission activity log
  & notes*) each email of a first message, an edit's included, is one line
  "An email has been sent: {subject}" per recipient. A reply's emails leave
  no line. Each file uploaded to a message adds two lines under the writer's
  name, "Revision "{file name}" was uploaded for file {number}." and "The
  metadata for file "{file name}" was edited by {username}."; a file picked
  with "Select Files" adds the first alone. Closing, reopening, leaving,
  deleting, and an edit that adds nobody and no file leave none.
  <sup>n</sup> <sup>td39</sup>

## Settings that modify behavior

- **The stage's predefined messages.** They are the journal's email
  templates, on the "Manage Emails" page, reached from Settings › Workflow
  › "Emails" by the link "Add and edit templates". Each stage has a
  discussion email there, described as "This email is sent when a
  discussion is created or replied to in the production stage." (or the
  stage's name), and it holds the stage's list.
  <sup>p</sup> <sup>td15</sup> <sup>td40</sup>
  - Install default on a journal: Submission "Discussion (Submission)" and
    "Assign Editor"; Review "Discussion (Review)" and "Assign Editor";
    Copyediting "Discussion (Copyediting)" and "Request Copyedit";
    Production "Discussion (Production)", "Assign Editor", "Galleys
    Complete" and "Ready for Production". The drop-down keeps this order.
  - On a press: the same, both review stages using the Review list, but
    Production lists "Discussion (Production)", "Assign Editor", "Index
    Completed", "Index Requested", "Galleys Complete" and "Ready for
    Production".
  - On a preprint server: "Discussion (Production)" and "Editor
    Assigned".
  - The "Discussion (…)" emails have the subject "A message regarding
    {journal name}" and the text "Please enter your message."; the others
    are letters about the submission that open "Dear {$recipientName},", on
    a press "Index Requested" and "Index Completed" "{$recipientName}:".
  - Editing one changes what choosing it fills in (Rule 10a); "Add
    Template" on a stage's discussion email adds a line to the stage's
    drop-down. "Remove" in that email's window takes a line out of it, those
    of the install included.
- **The journal's review type** (Settings › Workflow › Review, "Default
  Review Mode"; *[Review setup & review
  forms](U29-review-setup-and-review-forms.md)*) and each request's own
  review type (*[Reviewer assignment &
  management](U27-reviewer-assignment-and-management.md)*). Install default
  "Anonymous Reviewer/Anonymous Author": reviewers are never offered to the
  Author, nor the Author to them, and one reviewer shares a discussion with
  neither another reviewer nor the Author. "Anonymous Reviewer/Disclosed
  Author": the same, except that the reviewer is offered the Author
  ([A14](#a14)). "Open": the Author is offered the reviewer and they may
  share a discussion (Rules 7c, 7d, 8b). <sup>m</sup> <sup>td41</sup>
- **The person's "Discussion added." and "Discussion activity." boxes**
  (Profile › Notifications; *[Notifications
  center](U05-notifications-center-and-email-preferences.md)*). Each has
  "Enable these types of notifications.", ticked by default, and "Do not
  send me an email for these types of notifications.", unticked. The first
  unticked, the person gets neither email nor Tasks row; the second
  ticked, the row alone. "Discussion added." governs a discussion's first
  message, "Discussion activity." its replies. The discussions other
  screens open follow the first only in part (Side effects).
  <sup>n</sup> <sup>td37</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)**:
  who may open a stage, and so see its list. <sup>aj</sup>
- **[Submission stage](U25-submission-stage.md)**, **[Review stage &
  rounds](U26-review-stage-and-rounds.md)**, **[Copyediting
  stage](U32-copyediting-stage.md#panels)**, **[Production
  stage](U33-production-stage.md#panels)**: where the list stands on each
  stage, in the editorial and author views; the Production stage also owns
  the preprint server Author's "Discussions" page. The stage notices a save
  moves are theirs (Side effects). <sup>aj</sup>
- **[Reviewer's review](U28-reviewers-review.md#step-3)**: the review
  form's "Review Discussions" list on step 3 and on the completed review. On
  a press, an Internal Review reviewer finds another stage's list there
  (Rule 1a). <sup>aj</sup> <sup>td42</sup>
- **[Stage participants](U35-stage-participants.md#notify)**: who is
  assigned to a stage (and so offered, Rule 7a), and the "Assign" and
  "Notify" messages that open discussions (Rule 21). <sup>aj</sup>
- **[Reviewer assignment & management](U27-reviewer-assignment-and-management.md#unassign)**:
  the review types of Rules 7–8, and the cancel and unassign of Rule 7b.
  <sup>aj</sup>
- **[Submission wizard](U21-submission-wizard.md)**: the comments box whose
  text opens a discussion (Rule 21). <sup>aj</sup>
- **[Editorial decision recording](U34-editorial-decision-recording.md#recommendation)**:
  the recommendation discussion (Rule 21). <sup>aj</sup>
- **[Notifications center](U05-notifications-center-and-email-preferences.md)**:
  the Tasks panel, the two pairs of notification boxes, and the unsubscribe
  page the discussion email's footer links to. <sup>aj</sup>
- **[Submission files](U36-submission-files.md)**: the submission's files
  that "Select Files" offers; files attached to messages are this spec's.
  <sup>aj</sup>
- **Submission activity log & notes**: the email and file lines of Side
  effects. <sup>aj</sup>
- **Languages & locales**: a text French lacks (Rule 23;
  *[Languages & locales](U57-languages-and-locales.md)*). <sup>aj</sup>

## Canonical scenarios

Scenarios 1, 2, 7, 8, 11 and 12 run on scratch journals with throwaway
accounts: scenario 8 and the "Open" review of scenario 11 change the
journal's predefined messages and its review type, and the others read why
"OK" was refused, which an account is told once, on whichever of its open
pages asks first. Every other scenario runs on the seeded journal with
ready accounts and scratch submissions. The accounts and the tooling recipe
are in the footnote. <sup>s</sup>

1. **Open a discussion and reply**

   Given: Journal Manager, on the Production stage of a submission with a
   Section Editor and its Author assigned, whose list of discussions is
   empty and whose "Submission Files" list holds "article.pdf" {OJS OMP}.

   - **The list**: it is headed "Production Discussions" ("Discussions" on
     a preprint server), with "Add discussion" at its top right and no
     "Order"; the table has the columns "Name", "From", "Last Reply",
     "Replies" and "Closed" and reads "No Items" (Purpose; Rules 1, 4).
   - **The "Add discussion" window**: press "Add discussion": a side window
     of that name opens; under "Participants" the Journal Manager is
     listed as "{full name}, Unassigned", ticked, and, unticked, the
     Section Editor as "{full name}, Section editor" ("Series editor" on a
     press, "Moderator" on a preprint server) and the Author as "{full
     name}, Author"; below stand the drop-down "Choose a predefined message
     to use, or fill out the form below.", "Subject", "Message", "Attached
     Files" reading "No Files", "Cancel" and "OK" (Fields; Rules 6, 7, 7a).
   - **"OK"**: type "Figure permissions" in "Subject" and "Please confirm
     the permissions for figure 2." in "Message", tick the Section Editor
     and press "OK": the window closes with no notice, and the list shows
     the row "Figure permissions" with the Journal Manager's username, the
     date and the time under "From", "-" under "Last Reply", "0" under
     "Replies" and an unticked "Closed" box (Rules 3a–3d, 11b).
   - **The Section Editor's email and Tasks row**: the Section Editor's
     mailbox holds an email whose subject is "Figure permissions", whose
     From line names the Journal Manager and whose body is "Please confirm
     the permissions for figure 2." with the last line "Reply to this
     comment at #{submission number} {the first author's family name} or
     unsubscribe from emails sent by {journal name}."; the Section Editor's
     Tasks panel in the header holds the row "{the Journal Manager's full
     name} started a discussion: Figure permissions: Please confirm the
     permissions for figure 2." (Side effects).
   - **The Section Editor's view**: Section Editor: open the submission at
     Production: the arrow before "Figure permissions" opens a strip with
     "Edit" and no "Delete"; press the name: a side window titled "Figure
     permissions" opens; "Participants" lists the two as "{full name}
     ({username})", with "Edit" beside the heading; "Messages" holds one
     row, the text under "Note" and the Journal Manager's username with the
     date and time under "From"; "Add Message" stands below, and no "Leave
     Discussion" (Actors; Rules 5, 12, 16).
   - **The reply**: press "Add Message": the reply form opens under the
     messages, and "Add Message" is no longer shown; press "OK": "Errors
     occurred processing this form" and "A discussion message is required."
     show above "Message"; type "Permissions confirmed for figure 2." and
     press "OK": the discussion's window closes, and the row shows the
     Section Editor's username with the date and time under "Last Reply"
     and "1" under "Replies"; press "Figure permissions" again: the reply
     is the second row of "Messages" (Fields; Rules 12, 13, 13a, 13b).
   - **A reply given up**: in the same window press "Add Message", type
     "One more question." and press the window's "Close" control: it closes
     with no question; load the page again: "Replies" still reads "1"
     (Rules 13d, 13g).
   - **The Journal Manager's side**: Journal Manager: the mailbox holds an
     email with the subject "Re: Figure permissions", whose From line names
     the Section Editor and whose body is the reply; the Tasks panel holds
     the row "{the Section Editor's full name} replied to Figure
     permissions: Permissions confirmed for figure 2." (Side effects).
   - **"Select Files"** {OJS OMP}: Section Editor: press "Figure
     permissions", "Add Message" and, in "Attached Files", "Select Files":
     a window of that name reads "Files can be attached for inclusion in
     this discussion from the list below." over the list "Discussion
     Files", which does not hold "article.pdf"; tick "Show files from all
     accessible workflow stages.": "article.pdf", a file of the Submission
     stage, joins the list (Actors; Rule 14b).
   - **"Delete" refused in "Select Files"** {OJS OMP}: open the arrow
     before "article.pdf" and press "Delete": "Are you sure you wish to
     delete this item? This action cannot be undone." asks first; press
     "OK": the browser's alert reads "The current user is not authorized to
     access the specified submission file."; answer it and press Escape:
     the question closes and "Select Files" is still open (Rule 14h).
   - **A file of the submission attached** {OJS OMP}: tick "article.pdf"
     and press "OK": "Attached Files" lists it; type "The signed form is
     attached." in "Message" and press "OK"; press "Figure permissions"
     again: the third message shows a link "article.pdf" that downloads the
     file; the Journal Manager's email of this reply has "article.pdf"
     attached, and "Submission Files" still lists "article.pdf" (Rules 12,
     14b, 14d; Side effects).
   - **One Tasks row for the replies** {OJS OMP}: Journal Manager: the Tasks
     panel holds one row that begins "{the Section Editor's full name}
     replied to Figure permissions:", and it ends "The signed form is
     attached." (Side effects, "One reply row").
   - **A reply deleted**: Journal Manager: press "Figure permissions": the
     first message has no arrow; the arrow before the newest reply opens a
     strip with "Delete"; press it: "Delete" asks "Are you sure you wish to
     delete this item? This action cannot be undone."; press "Cancel": the
     reply stays; press "Delete" again and "OK": the reply leaves the
     window at once; load the page again: "Replies" is one less than before
     (Actors; Rule 18).
   - **Control**: the Journal Manager's strip under "Figure permissions"
     offers "Edit" and "Delete", where the Section Editor's offered "Edit"
     alone (Actors; Rule 5).

2. **What "Add discussion" refuses, and the ways out of the window**

   Given: Journal Manager, on the Production stage of a submission with a
   Section Editor assigned, whose list of discussions is empty, and the
   Section Editor in a second browser.

   - **An empty "Subject"**: press "Add discussion", then "OK" at once:
     "This field is required." shows under "Subject", nothing is said about
     "Message", and the window stays open (Fields; Rule 11a).
   - **An empty "Message"**: type "Layout question" in "Subject", tick the
     Section Editor and press "OK": "Errors occurred processing this form"
     and "A discussion message is required." show at the window's top (on a
     journal and a press they go after a few seconds, and with the window
     scrolled down the reason shows alone, as a notice at the page's top
     right); "Subject" still reads "Layout question", and the
     "Participants" boxes are as the window opened, the Section Editor's
     unticked (Fields; Rules 8, 8d, 11a).
   - **One participant**: type "Is the layout final?" in "Message" and
     press "OK" with only the Journal Manager ticked: "Please ensure that
     you have filled out the message field and included someone other than
     yourself in the discussion." shows in the same place, and the window
     keeps the subject and the message (Rules 8, 8a).
   - **A subject of spaces**: replace the subject with three spaces, tick
     the Section Editor and press "OK": "A discussion subject is required."
     shows in the same place (Fields).
   - **Saved after the refusals**: type "Layout question" in "Subject",
     tick the Section Editor again and press "OK": the window closes and
     the list shows "Layout question" (Rules 8, 11b).
   - **"Close" on an untouched window**: press "Add discussion", then the
     window's "Close" control: it closes with no question; reload the
     page: the list holds "Layout question" alone (Rules 9a, 11c).
   - **"Close" and Escape on a changed window**: press "Add discussion",
     type "Margin note" in "Subject" and "Please check the margins." in
     "Message", then tick the Section Editor and press "Close": the browser
     asks "The data on this form has changed. Do you wish to continue
     without saving?"; answer "Cancel": the window is as it was, "Subject"
     still reading "Margin note"; press Escape: the same question; answer
     "Cancel" (Rule 11c).
   - **Leaving the page with a changed window**: reload the page: the
     browser's leave-page prompt shows; choose to stay; press "Close" and
     answer the question with "OK": the window closes; reload the page: no
     prompt shows, and the list holds "Layout question" alone (Rules 9a,
     11c, 11d).
   - **Only "Message" typed**: press "Add discussion", type "Is anyone
     there?" in "Message" and press "Close": the window closes with no
     question (Rule 11e).
   - **The row of a window still open**: Section Editor: open the
     submission at Production, press "Add discussion" and leave the window
     open; Journal Manager: load the page again: the list shows a second
     row, named "—", with the Section Editor's username under "From" (Rules
     3a, 9).
   - **"Cancel"**: Section Editor: type "Cover question" in "Subject" and
     press "Cancel": the window closes with no question; stay on the page
     (Rule 11c).
   - **The "—" row deleted**: Journal Manager: load the page again: the "—"
     row is still there, and its strip offers "Edit" and "Delete"; press
     "Delete", then "OK" in the question: the row is gone (Actors; Rules 9,
     9a, 19).
   - **Control**: press "Add discussion", type "Layout answer" in
     "Subject" and "The layout is final." in "Message", tick the Section
     Editor and press "OK": the list shows "Layout answer", so the refusals
     were the window's rules (Rules 8a, 11b).

3. **Predefined messages in the "Add discussion" window**

   Given: Journal Manager, on the Production stage of a submission with a
   Section Editor and its Author assigned, on a journal whose predefined
   messages are the install default.

   - **The list**: press "Add discussion": the drop-down "Choose a
     predefined message to use, or fill out the form below." is blank and
     offers, in this order, "Discussion (Production)", "Assign Editor",
     "Galleys Complete" and "Ready for Production" (on a press "Discussion
     (Production)", "Assign Editor", "Index Completed", "Index Requested",
     "Galleys Complete" and "Ready for Production"; on a preprint server
     "Discussion (Production)" and "Editor Assigned") (Rule 10; Settings
     bullet 1).
   - **Choosing a message**: tick the Section Editor, type "Layout check"
     in "Subject", then choose "Discussion (Production)": nothing asks,
     "Subject" reads "A message regarding {journal name}", "Message" reads
     "Please enter your message.", and the Section Editor stays ticked
     (Rule 10a; Settings bullet 1).
   - **The blank line**: choose the blank line at the top of the drop-down:
     "Subject" and "Message" stay as they are (Rule 10c).
   - **A press's "Index Requested"** {OMP}: choose it: "Message" opens
     "{$recipientName}:" and holds "Username: {$recipientUsername}" (Rule
     10b; Settings bullet 1).
   - **A letter**: choose "Assign Editor" ("Editor Assigned" on a preprint
     server): "Message" holds a letter that opens "Dear {$recipientName},",
     and no other placeholder stands in it: it names the submission's title
     and its author, and the Journal Manager (on a preprint server the
     server instead); "Subject" names the journal (Rule 10b).
   - **The recipient's name on "OK"**: note the letter's subject and press
     "OK": the list shows a discussion with that subject; the Section
     Editor's email opens "Dear {the Section Editor's full name},", while
     the first message in the discussion's window opens "Dear
     {$recipientName}," (Rule 10b).
   - **Control**: Author: open the submission at Production (on a preprint
     server, the "Discussions" page of the preprint's entries) and press
     "Add discussion": the window holds "Participants", "Subject",
     "Message" and "Attached Files", and no drop-down (Actors).

4. **A discussion has no due date, no owner and nothing to start**

   Given: Journal Manager, on the Production stage of a submission with a
   Section Editor assigned, whose list holds the discussion "Update the
   references" that the Journal Manager opened with the Section Editor.

   - **The list**: its columns are "Name", "From", "Last Reply", "Replies"
     and "Closed", with none for a due date, an owner or a start; the strip
     of "Update the references" offers "Edit" and "Delete", and nothing
     that shows a history or turns the discussion into a task (Purpose;
     Rules 1, 5).
   - **"Add discussion"**: press it: the window holds "Participants", the
     predefined messages, "Subject", "Message" and "Attached Files", and no
     field for a due date or for a person responsible; press "Close"
     (Purpose; Rule 6).
   - **"Update discussion"**: press "Edit" in the strip: the same fields
     and no other; press "Close" (Rule 15).
   - **The discussion's window**: Section Editor: open the submission at
     Production and press "Update the references": the window holds
     "Participants", "Messages" and "Add Message", and no control to start
     or complete anything (Purpose; Rule 12).
   - **Control**: Section Editor: close the window and tick the "Closed"
     box of "Update the references": the box is ticked, also after a
     reload: open or closed is the one state a discussion has (Rules 2,
     17).

5. **Close and reopen a discussion**

   Given: Journal Manager, on the Production stage of a submission with a
   Section Editor assigned, whose list holds the discussions "Cover image"
   and "Second thread", in this order, both opened by the Journal Manager
   with the Section Editor.

   - **Closed from the row**: tick the "Closed" box of "Cover image":
     nothing asks and the box is ticked; after a reload it is still ticked,
     and "Cover image" still stands above "Second thread" (Rules 2, 17).
   - **The closed discussion**: its strip still offers "Edit" and "Delete";
     press "Cover image": the window offers "Add Message" and does not say
     that the discussion is closed (Rules 2, 5, 13c).
   - **The first writer's own reply**: press "Add Message", type "A note
     while the discussion is closed." and press "OK": the row shows "1"
     under "Replies", and its "Closed" box is still ticked; the Section
     Editor's Tasks panel holds the row "{the Journal Manager's full name}
     replied to Cover image: A note while the discussion is closed." (Rules
     13b, 13c; Side effects).
   - **Another participant's reply**: Section Editor: open the submission
     at Production, press "Cover image", then "Add Message", type "One more
     change to the cover." and press "OK": the row shows "2" under
     "Replies", and its "Closed" box is unticked; the Journal Manager
     receives the reply by email under the subject "Re: Cover image"; the
     Section Editor's Tasks panel no longer holds the row of the Journal
     Manager's reply (Rule 13c; Side effects, "One reply row").
   - **Reopened from the row**: Journal Manager: load the page again, tick
     the "Closed" box of "Cover image", then untick it: neither asks, and
     after a reload the box is unticked (Rule 17).
   - **The Section Editor closes**: Section Editor: tick the "Closed" box
     of "Second thread", which the Journal Manager opened: the box is
     ticked, also after a reload (Actors).
   - **Control**: from all this the Section Editor's mailbox gains one email
     about "Cover image", the Journal Manager's reply, and neither person's
     gains one about "Second thread": closing and reopening email nobody
     (Rule 17; Side effects).

6. **Edit a discussion, leave it, order the list, delete it**

   Given: Journal Manager, not assigned to the submission, on the
   Production stage with two Section Editors and its Author assigned, whose
   list holds "Proof corrections", which the Journal Manager opened with
   the first Section Editor and the Author, its first message "Please send
   your corrections.", and under it a second discussion, which the Journal
   Manager's "Notify" on the Participants panel sent to the second Section
   Editor with the message "Please check the figures.".

   - **The row's strip**: the arrow before "Proof corrections" opens a
     strip with "Edit" and, in red, "Delete", and nothing else (Rule 5).
   - **"Edit"**: press it: a window titled "Update discussion" opens;
     under "Participants" the Journal Manager, the first Section Editor and
     the Author are ticked and the second Section Editor is not; "Subject"
     reads "Proof corrections" and "Message" "Please send your
     corrections." (Rules 7e, 15).
   - **"Upload File"**: in "Attached Files" press "Upload File": "Upload a
     Discussion File" opens on "1. Upload File"; choose the first entry of
     "Article Component" ("Submission Component" on a press, "Preprint
     Component" on a preprint server), upload "profile-image-400.png", go
     on through "2. Review Details", which shows the file's name, to "3.
     Confirm" and press "Complete": "Attached Files" lists the file (Rules
     14, 14a).
   - **The edit saved**: replace the subject with "Final proof
     corrections" and the message with "Please send your final
     corrections.", tick the second Section Editor, untick the Author and
     press "OK": the window closes and the row reads "Final proof
     corrections", with the username, date and time it had before under
     "From" (Rule 15a).
   - **Who is told**: the second Section Editor receives an email whose
     subject is "Final proof corrections", whose body is "Please send your
     final corrections." and which has "profile-image-400.png" attached
     (Rule 15a; Side effects).
   - **The discussion's window**: press "Final proof corrections":
     "Participants" lists the Journal Manager and the two Section Editors,
     and the first message reads "Please send your final corrections." with
     a link "profile-image-400.png" that downloads the file (Rules 12, 14d,
     15a).
   - **"More Information"**: press "Edit" beside "Participants": "Update
     discussion" opens; the arrow before "profile-image-400.png" in
     "Attached Files" offers "More Information", "Edit" and "Delete"; press
     "More Information": "Information Center" opens; close it, then "Update
     discussion" and the discussion's window (Rules 14, 14e, 15).
   - **The Author's list**: Author: open the submission at Production (on a
     preprint server, the "Discussions" page of the preprint's entries):
     the list does not show "Final proof corrections" (Actors).
   - **The second Section Editor's open window**: second Section Editor:
     open the submission at Production and press "Final proof corrections":
     the window, of a discussion with three participants, has no "Leave
     Discussion"; press "Add Message", type "No corrections from me." and
     leave the window open (Actors; Rule 16).
   - **Taken off meanwhile**: Journal Manager: press "Final proof
     corrections", then "Edit" beside "Participants", untick the second
     Section Editor and press "OK": "Update discussion" closes, and the
     discussion's window no longer lists the second Section Editor (Rules
     15a, 15e).
   - **The reply refused**: second Section Editor: in the window still
     open, press "OK": the browser's alert reads "You do not have
     permission to access this discussion."; answer it: the window and the
     typed text stay; reload the page: the list no longer shows "Final
     proof corrections" (Actors; Rule 13e).
   - **Nothing saved**: Journal Manager: close the window and press "Final
     proof corrections" again: no message reads "No corrections from me."
     (Rule 13e).
   - **The discussion "Notify" opened**: load the page again: the row of
     the second discussion, the one "Notify" sent, names the Journal
     Manager under "From"; press "Edit" in its strip: "Message" holds
     "Please check the figures."; replace the subject with "Figure check"
     and the message with "Please check figures 2 and 3.", tick the first
     Section Editor and press "OK"; press "Figure check": "Participants"
     lists the Journal Manager and the two Section Editors, and "Messages"
     holds one message, "Please check figures 2 and 3." (Rules 15a, 21).
   - **"Leave Discussion"**: in the same window press "Leave Discussion":
     it asks "If you leave this discussion you will no longer be notified
     of new messages. Would you like to leave the discussion?" with "OK"
     and "Cancel"; press "OK": the window closes, and the row stays in the
     Journal Manager's list; press "Figure check": "Participants" lists the
     two Section Editors alone. The window of "Final proof corrections",
     with two participants, offers no "Leave Discussion" (Rule 16).
   - **"Order"**: press "Order" beside "Add discussion": "Done" and "Cancel
     ordering" show under the list; drag "Figure check" above "Final proof
     corrections" and press "Done": after a reload "Figure check" is first
     (Rules 4, 4a).
   - **The first Section Editor's list**: first Section Editor: open the
     submission at Production: "Figure check" is first, and "Order" is
     offered; press "Order", drag "Figure check" below the other row and
     press "Cancel ordering": "Figure check" is first again; stay on the
     page (Actors; Rules 4a, 4b).
   - **"Delete"**: Journal Manager: press "Delete" in the strip of "Final
     proof corrections": "Are you sure you wish to delete this item? This
     action cannot be undone." shows with "OK" and "Cancel"; press
     "Cancel": the row stays; press "Delete" again and "OK": the row is
     gone, also after a reload (Rule 19).
   - **Deleted since the list loaded**: first Section Editor: on the page
     still open press "Final proof corrections": a window opens that reads
     only "Invalid discussion."; the Tasks panel no longer holds the row
     "Proof corrections" gave the first Section Editor (Rule 19).
   - **Control**: the Author and the first Section Editor have no email
     with the subject "Final proof corrections", while the second Section
     Editor has one: the edit told only the newly added participant (Rule
     15a).

7. **The Author's discussions**

   Given: Author, on their submission at Production (on a preprint server,
   the "Discussions" page of the preprint's entries), with two Section
   Editors assigned and the Journal Manager not assigned; the list holds
   "Proof queries", a discussion the first Section Editor opened with the
   Author, and "Editorial notes", one the Journal Manager opened with the
   first Section Editor.

   - **The Author's list**: it shows "Proof queries" and not "Editorial
     notes"; the row has no arrow, and its "Closed" box is greyed (Actors;
     Rule 5).
   - **The reply**: press "Proof queries": there is no "Edit" beside
     "Participants"; press "Add Message": "Attached Files" offers "Search"
     and "Upload File" and no "Select Files"; type "The proofs look fine."
     and press "OK": the row shows the Author's username under "Last
     Reply", and the first Section Editor receives the reply by email under
     the subject "Re: Proof queries" (Actors; Rules 12, 13b, 14; Side
     effects).
   - **Who the Author is offered**: press "Add discussion": "Participants"
     lists the Author, ticked, and, unticked, the two Section Editors, and
     not the Journal Manager; there is no drop-down of predefined messages;
     above "Cancel" and "OK" stands "You can update this discussion for 59
     minutes." (Actors; Rules 6, 7, 7a).
   - **One other person alone**: type "Figure 3" in "Subject" and "Here is
     the corrected figure 3." in "Message", untick the Author's own box,
     tick the first Section Editor and press "OK": "Please ensure that you
     have filled out the message field and included someone other than
     yourself in the discussion." shows, and the boxes are as the window
     opened, the Author's ticked and the Section Editor's not (Rules 8,
     8a).
   - **An uploaded file**: tick the first Section Editor, press "Upload
     File" in "Attached Files", choose the first entry of "Article
     Component" ("Preprint Component" on a preprint server, "Submission
     Component" on a press), upload "profile-image-400.png", go on to "3.
     Confirm" and press "Complete"; press "OK": the list shows "Figure 3"
     with the Author's username under "From"; its window shows a link
     "profile-image-400.png" under the message that downloads the file
     (Rules 12, 14a, 14d).
   - **The Section Editor's email**: its subject is "Figure 3", its From
     line names the Author, and "profile-image-400.png" is attached; the
     Author's own mailbox holds no email with that subject (Side effects).
   - **The Author's own row**: the arrow before "Figure 3" opens a strip
     with "Edit" and no "Delete", and the "Closed" box is greyed; press
     "Edit": "Update discussion" says for how many minutes more the
     discussion can be updated; "Attached Files" lists
     "profile-image-400.png"; replace the subject with "Figure 3
     corrected" and press "OK": the row reads "Figure 3 corrected", and its
     window still shows the link "profile-image-400.png" (Actors; Rules 15,
     15a, 15c).
   - **The Journal Manager, not a participant**: Journal Manager: open the
     submission at Production: the list shows "Proof queries", "Editorial
     notes" and "Figure 3 corrected"; press "Figure 3 corrected":
     "Participants" does not list the Journal Manager; press "Add Message",
     then "Select Files" in "Attached Files": the list holds the first
     message's "profile-image-400.png", ticked; untick it and press "OK";
     type "Thank you, the figure is in." and press "OK"; press "Figure 3
     corrected" again: "Participants" lists the Journal Manager too, and
     the reply has no file under it; the Author and the first Section
     Editor each receive the reply under the subject "Re: Figure 3
     corrected" (Actors; Rules 13, 14b, 14g; Side effects).
   - **The replies the Author may delete**: Author: load the page again and
     press "Figure 3 corrected": the Journal Manager's reply has no arrow;
     in the window of "Proof queries" the Author's own reply has one, whose
     strip offers "Delete" (Actors; Rule 18).
   - **The file deleted under "Edit"**: press "Edit" in the strip of
     "Figure 3 corrected"; in "Attached Files" press "Delete" in the arrow
     of "profile-image-400.png" and confirm, then leave the window with its
     "Close" control: the first message in the discussion's window shows no
     link "profile-image-400.png" (Rules 14, 15d).
   - **A discussion without its writer**: press "Add discussion", type
     "Corrections list" in "Subject" and "The corrections are in the text."
     in "Message", untick the Author's own box, tick both Section Editors
     and press "OK": the window closes, and the Author's list does not show
     "Corrections list"; Journal Manager: load the page again: the list
     shows it, with the Author's username under "From" (Rule 8a).
   - **Control**: the Journal Manager's list also shows "Editorial notes",
     which the Author's list did not (Actors).

8. **The predefined messages are the journal's emails**

   Given: Journal Manager, on a scratch journal's Settings › Workflow, its
   predefined messages at the install default, with a Section Editor and an
   Author assigned to a submission at Production.

   - **Settings › Workflow**: no tab is about tasks or discussions; press
     "Emails", then the link "Add and edit templates": the page "Manage
     Emails" opens (Settings bullet 1).
   - **The stage's email**: "Discussion (Production)" is listed with "This
     email is sent when a discussion is created or replied to in the
     production stage."; open it with its "Edit": its window lists the
     stage's predefined messages, "Discussion (Production)" and "Assign
     Editor" ("Editor Assigned" on a preprint server) among them (Settings
     bullet 1).
   - **One edited**: in that window press "Edit" on "Discussion
     (Production)", replace the subject with "A production question" and
     the text with "Please write your question here.", and save (Settings
     bullet 1).
   - **One added**: press "Add Template", type "Proof check" as the name,
     "Final proof check" as the subject and "Please check the proofs." as
     the text, and save: "Proof check" is listed (Settings bullet 1).
   - **One removed**: press "Remove" on "Assign Editor" ("Editor Assigned"
     on a preprint server) and confirm: it is no longer listed (Settings
     bullet 1).
   - **The Section Editor's window**: Section Editor: open the submission
     at Production and press "Add discussion": the drop-down offers
     "Discussion (Production)" and "Proof check", and no "Assign Editor"
     ("Editor Assigned"); choose "Discussion (Production)": "Subject" reads
     "A production question" and "Message" "Please write your question
     here."; choose "Proof check": they read "Final proof check" and
     "Please check the proofs."; tick the Author and press "OK": the list
     shows "Final proof check" (Rules 10, 10a, 11b).
   - **The Author's window**: Author: open the submission at Production (on
     a preprint server, the "Discussions" page of the preprint's entries)
     and press "Add discussion": there is no drop-down of predefined
     messages (Actors).
   - **In "Update discussion"**: Journal Manager: open the submission at
     Production and press "Edit" in the strip of "Final proof check": the
     drop-down is blank and offers "Proof check"; choose "Discussion
     (Production)": "Subject" reads "A production question"; press "Close"
     and answer the browser's question with "OK": the row still reads
     "Final proof check" (Rules 10, 10a, 11c).
   - **The Section Editor refused**: Section Editor: open the address of
     the Journal Manager's "Manage Emails" page: it reads "The current role
     does not have access to this operation." (Actors).
   - **Control**: the Journal Manager, at the same address, has "Manage
     Emails" with "Discussion (Production)" in its list (Actors).

9. **Nothing opens a discussion by itself**

   Given: Journal Manager, on a new submission with a Section Editor and
   its Author assigned, sent in with no comment for the editor.

   - **The submission arrives**: open it at the Submission stage
     (Production on a preprint server): the list, headed "Pre-Review
     Discussions" ("Discussions" on a preprint server), reads "No Items"
     (Purpose; Rule 1).
   - **On to review** {OJS OMP}: send the submission to review (to External
     Review on a press): on the review round "Review Discussions" reads "No
     Items" (Purpose; Rule 1).
   - **On to Copyediting** {OJS OMP}: accept the submission: on Copyediting
     "Copyediting Discussions" reads "No Items" (Purpose; Rule 1).
   - **On to Production** {OJS OMP}: send it to production: on Production
     "Production Discussions" reads "No Items" (Purpose; Rule 1).
   - **The Section Editor's list**: Section Editor: open the submission at
     Production: the list reads "No Items" (Purpose).
   - **Control**: Journal Manager: on Production press "Add discussion",
     type "Layout question" in "Subject" and "Is the layout final?" in
     "Message", tick the Section Editor and press "OK": the list shows
     "Layout question", also in the Section Editor's browser after a
     reload: a discussion is there once a person opens it (Actors; Rule
     11b).

App-specific:

10. **{OJS OMP} The Copyeditor's discussions**

    Given: Copyeditor, on the Copyediting stage of a submission with a
    Section Editor and the Copyeditor assigned, whose "Copyediting
    Discussions" list holds "Copyedit the manuscript", which the Journal
    Manager opened with the Copyeditor, and "Editorial notes", which the
    Journal Manager opened with the Section Editor.

    - **The Copyeditor's list**: it shows "Copyedit the manuscript" and not
      "Editorial notes"; the row has no arrow, and its "Closed" box can be
      ticked (Actors; Rule 5).
    - **A reply with two files**: press "Copyedit the manuscript": there is
      no "Edit" beside "Participants"; press "Add Message": "Attached
      Files" offers "Upload File" and "Select Files"; press "Upload File",
      choose the first entry of "Article Component" ("Submission Component"
      on a press), upload "notes.md", go on to "3. Confirm" and press
      "Complete"; press "Upload File" again: step 1 now first asks "If you
      are uploading a revision of an existing file, please indicate which
      file.", on "This is not a revision of an existing file"; leave that,
      upload "profile-image-400.png" the same way, type "Copyedits done; my
      notes are attached." and press "OK": the row shows "1" under
      "Replies", and the reply in the window has a link for each file
      (Actors; Rules 13b, 14, 14a, 14d).
    - **Closed by the Copyeditor**: tick the row's "Closed" box: nothing
      asks, and the box is still ticked after a reload (Actors; Rule 17).
    - **The Copyeditor's own discussion**: press "Add discussion": the
      drop-down offers "Discussion (Copyediting)" and "Request Copyedit",
      and above "Cancel" and "OK" stands "You can update this discussion
      for 59 minutes."; type "Style question" in "Subject" and "Which style
      guide applies?" in "Message", tick the Section Editor and press "OK":
      the arrow before the new row opens a strip with "Edit" and no
      "Delete"; press "Edit", replace the subject with "Style guide
      question" and press "OK": the row reads "Style guide question"
      (Actors; Rules 6, 10, 15a; Settings bullet 1).
    - **The Journal Manager's side**: Journal Manager: the row of "Copyedit
      the manuscript" has its "Closed" box ticked; the mailbox holds the
      reply under the subject "Re: Copyedit the manuscript", its From line
      naming the Copyeditor, with "notes.md" and "profile-image-400.png"
      attached (Rule 17; Side effects).
    - **Control**: the Journal Manager's list shows "Editorial notes",
      which the Copyeditor's list did not (Actors).

    A preprint server has no Copyediting stage and no Copyeditor; the
    Author's own discussion in scenario 7 is its analogue.

11. **{OJS OMP} Reviewers and the Author on a review stage**

    Given: Section Editor, assigned to a submission in its first review
    round (External Review on a press) with its Author, two Reviewers who
    accepted and a third who has not answered, under the journal's default
    review type "Anonymous Reviewer/Anonymous Author"; and, on a second
    journal whose "Default Review Mode" is "Open", a Section Editor
    assigned to a submission in review with its Author, one Reviewer who
    accepted, one who has not answered and one who declined.

    - **Who the Section Editor is offered**: on the review round, press
      "Add discussion" on "Review Discussions": "Participants" lists the
      Section Editor, ticked, and, unticked, the Author and the three
      Reviewers, each Reviewer as "{full name}, Reviewer (Anonymous
      Reviewer/Anonymous Author)"; the drop-down offers "Discussion
      (Review)" and "Assign Editor" (Rules 7, 7a, 7b, 7g, 10; Settings
      bullet 1).
    - **Two reviewers**: type "Question for the reviewer" in "Subject" and
      "Please look again at figure 2." in "Message", tick the first two
      Reviewers and press "OK": "A discussion can not be created with the
      selected participants because it would impact the anonymity of the
      review process." shows for a few seconds, at the window's top or in a
      notice at the top right of the page, and the boxes are as the window
      opened (Rules 8, 8b, 8d).
    - **A reviewer with the Author**: tick the first Reviewer and the
      Author and press "OK": the same refusal (Rule 8b).
    - **Saved**: tick the first Reviewer alone and press "OK": the list
      shows "Question for the reviewer" with the Section Editor's username
      under "From" (Rules 3b, 8b).
    - **A reviewer unassigned**: take the third Reviewer off with "Unassign
      Reviewer" on the Reviewers panel, then press "Add discussion":
      "Participants" lists the first two Reviewers and not the third (Rule
      7b).
    - **The Reviewer's email**: the first Reviewer receives "Please look
      again at figure 2." by email under the subject "Question for the
      reviewer"; its last line reads "Reply to this comment at #{submission
      number} or unsubscribe from emails sent by {journal name}.", with no
      author's name after the number (Side effects). <sup>ak</sup>
    - **The Reviewer's list**: first Reviewer: open the review and go on to
      step 3 of the review form: its "Review Discussions" list shows
      "Question for the reviewer", the row with no arrow and a greyed
      "Closed" box; press it, then "Add Message": "Attached Files" offers
      "Upload File" and no "Select Files"; type "Figure 2 is fine now." and
      press "OK": the Section Editor receives the reply by email under the
      subject "Re: Question for the reviewer" (Actors; Rules 5, 13b; Side
      effects).
    - **Who the Reviewer is offered**: press "Add discussion" on the same
      list: "Participants" lists the Reviewer, ticked, and the Section
      Editor, and neither the Author nor the other Reviewer; there is no
      drop-down of predefined messages (Actors; Rule 7d).
    - **The Author on the review stage**: Author: open the submission at
      its review round: "Review Discussions" does not show "Question for
      the reviewer"; press "Add discussion": "Participants" lists the
      Author and the Section Editor and no Reviewer (Actors; Rule 7c).
    - **A second round**: Section Editor: record "Create New Review Round"
      and open "Review Round 2": "Review Discussions" still shows "Question
      for the reviewer", a discussion of the first round (Rule 1).
    - **An "Open" review, the Section Editor's list**: on the second
      journal, the Section Editor's "Add discussion" lists all three
      Reviewers, each as "{full name}, Reviewer (Open)": the one who
      accepted, the one who has not answered and the one who declined
      (Rules 7b, 7g).
    - **An "Open" review, the Author's discussion**: Author: on the same
      submission, press "Add discussion" on "Review Discussions":
      "Participants" lists the Reviewer who accepted, as "{full name},
      Reviewer (Open)", and neither of the other two; type "About point 3"
      in "Subject" and "Could you say more about point 3?" in "Message",
      tick the Reviewer and press "OK": the list shows "About point 3";
      Reviewer: the list at step 3 of the review form shows it too (Rules
      7c, 8b; Settings bullet 2).
    - **Control**: on the first journal, the Author's "Add discussion"
      listed no Reviewer, where the "Open" review's Author is offered one:
      the review type alone makes the difference (Rule 7c; Settings bullet
      2).

    A preprint server has no review stage, so this scenario has no
    analogue there.

12. **{OMP} A press's two review stages**

    Given: Series Editor, assigned to a monograph in Internal Review with
    one Reviewer who accepted, whose "Review Discussions" list holds
    "Chapter order", which the Series Editor opened with that Reviewer; and
    to a second monograph in External Review with one Reviewer who
    accepted there, after another Reviewer had accepted in its Internal
    Review.

    - **The Internal Review's list once the review is in**: Reviewer of the
      first monograph: open the review, submit it, and open its address
      again: "Review Discussions" shows "Chapter order"; press it, then
      "Add Message", type "Chapter 2 should come first." and press "OK":
      the row shows "1" under "Replies", and the Series Editor receives the
      reply by email under the subject "Re: Chapter order" (Rules 1a, 13b;
      Side effects).
    - **The Reviewer's own discussion**: press "Add discussion", type
      "Index terms" in "Subject" and "Shall I suggest index terms?" in
      "Message", tick the Series Editor and press "OK": the list shows
      "Index terms" (Rules 1a, 11b).
    - **The Series Editor's side**: Series Editor: "Review Discussions" on
      the first monograph's Internal Review shows "Chapter order" and
      "Index terms" (Rules 1, 1a).
    - **The other review stage's reviewer**: open the second monograph at
      External Review and press "Add discussion": "Participants" lists both
      Reviewers; type "Cover question" in "Subject" and "Does the cover fit
      the book?" in "Message", tick the Internal Review's Reviewer and
      press "OK": "A selected participant is not assigned to this stage."
      shows for a few seconds, at the window's top or in a notice at the
      top right of the page, and the boxes are as the window opened (Rules
      7f, 8, 8c, 8d).
    - **Control**: tick the External Review's Reviewer instead and press
      "OK": the list shows "Cover question", so the refusal was about the
      stage (Rules 8c, 11b).

    A journal has one review stage and a preprint server none, so this
    scenario has no analogue there.

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the empty message that "Cancel" leaves on a reply, in the row's count and in the others' Tasks row, and a Tasks row whose reply was deleted (Rules 13d, 13f; Side effects, "One reply row"): what "Cancel" leaves varies from one time to the next once the page is left
  - "Close" on "Upload a Discussion File" once the file has gone up (Rule 14f): whoever starts an upload seldom stops it half-way
  - "Delete" on a file inside "Select Files" that the person may delete, and unticking a file there in "Update discussion" (Rules 14g, 14h): the window is opened to pick files, not to remove them
  - "Upload File" while editing a discussion somebody else opened (Rule 15d): whoever has a file to add sends it with a reply
  - "More Information" on an attached file pressed by an assistant role, the Author or the Reviewer (Rule 14e): the file's link gives them the file
  - "Order" left before "Done", and a Section Editor's "Done" over rows they do not see (Rules 4a, 4b): the rows are seldom reordered, and where a hidden row lands varies
  - a manager-level person taken off a discussion while its window is open, who can still reply (Rule 13e): two people seldom work on one discussion in the same minute
  - an older email's "unsubscribe" link (Side effects, "The "unsubscribe" link"): the link is seldom pressed, and seldom in an email a later one has followed
  - a message of spaces only, saved blank (Fields)
  - a subject over 255 characters (Rule 11f): a subject is seldom longer than a line
  - a "—" row deleted while its window is still being filled in (Rule 9b)
  - a discussion a Journal Manager saved from the "—" row their "Cancel" left, often deleted when they leave the page (Rule 9c): filling in an abandoned row on the same page is not an ordinary week's action, and what is left varies from one time to the next
  - an assistant role on the review stage, offered no reviewer {OJS OMP} (Rule 7b): an assistant is seldom assigned to a review
  - an editor who also reviews the submission, counted as a reviewer {OJS OMP} (Rule 8b)
  - a person assigned to a stage in two roles of one level, their roles listed twice {OJS OMP} (Rule 7)
  - an editor who ticks their own box in "Update discussion" (Rule 15a)
  - "Leave Discussion" by a Journal Manager assigned as Section Editor, who then loses the row (Rule 16)
  - "Notify" sent to oneself, and a submission with comments that a manager submits as a manager (Rule 21)
  - the "Discussion added." boxes against the wizard's comments, a "Notify" message and a recommendation (Side effects, "The discussions other screens open"): few people change these boxes
  - an edit of the discussion the wizard's comments opened, by the submitting Author within the hour or by the Journal Manager, and of the recommendation's (Rules 15a, 15c, 21)
  - a participant whose account is disabled: still named in the row and the window, without a box, sent no email and no Tasks row (Rule 22; Side effects)
  - a recommendation with a disabled deciding editor {OJS OMP}, and an Author's submission with comments when the draft's Moderator is disabled {OPS} (Rules 22a, 22b): an editor is seldom disabled while assigned to a draft
- **Nothing new to test**:
  - the Editor, the Production editor and the Site Administrator (Actors, "Manager-level"; Actors, "Change the predefined messages"): the Journal Manager's offer, which the scenarios read as the Journal Manager
  - the Guest Editor {OJS} (Actors; Rule 15c): the Section Editor's offer, which scenarios 1, 5 and 11 read
  - the assistant roles other than the Copyeditor (Actors): the Copyeditor's offer, which scenario 10 reads
  - a manager-level person assigned in another role (Actors, "The assigned role counts"): that role's list, which scenarios 1, 7 and 10 read
  - "Show files from all accessible workflow stages." ticked by an assistant role {OJS OMP} (Rule 14b): the box scenario 1 ticks as the Section Editor
  - a reviewer whose request was cancelled or whose review is in {OJS OMP} (Rules 7b, 7c): listed like the one who accepted in scenario 11
  - the reason of a refused "OK" going after a few seconds {OJS OMP} (Rule 8d): scenarios 2, 11 and 12 read the reason itself
  - Escape with the cursor in "Subject" or "Message", and "Close" after a refused "OK" (Rule 11e): the silent close scenario 2 reads with only "Message" typed
  - text typed in a reply lost without a question by "Cancel", Escape, a reload or another address (Rule 13g): scenario 1 reads the same silence with "Close"
  - a file deleted in "Update discussion" and the window left with "OK" or "Cancel", or a file added there before "Cancel" or "Close" (Rule 15d): scenario 7 leaves the window with "Close" after a deletion
  - "et al." after the first author, and an author without a family name (Side effects, "The email's last line"): scenario 1 reads the line with one author
  - long texts cut in the Tasks rows (Side effects, "Tasks rows"): the rows of scenarios 1 and 5 with more words
  - the row of a "Notify" message showing on the next load only (Rule 21): scenario 6 reads the row itself
  - the texts French lacks on a preprint server and the predefined messages part French, part English (Rule 23): missing translations, which a test would only repeat
- **Register carries it**:
  - A14 (a reviewer of an "Anonymous Reviewer/Disclosed Author" review offered the Author and refused on "OK"; Rule 7d)
  - A20 (an edit that counts and keeps only the people who have a box; Rule 15b)
  - OPS2 (a preprint's galley files missing from "Select Files", which reads "No Items" until a message has a file; Rule 14c)
- **No seed**:
  - an edit an hour after the first message, refused to the Author, the assistant roles and the Reviewer, and an "OK" pressed after it in a window opened within it (Rule 15c; A12)
- **Owned by another feature**:
  - a Site Administrator without a manager-level role in the journal, who can open no stage and so sees no list (Actors, "Manager-level"; *Workflow screen & stage access*)
  - an assigned Production editor refused the Submission stage, and so its list (Actors, "Manager-level"; *Workflow screen & stage access* and *Stage participants*)
  - "Manage Emails" refused to a Site Administrator without a manager-level role on a press or a preprint server (Actors, "Change the predefined messages"; *Emails management*)
  - step 3 of an Internal Review reviewer's form, with the External Review's list {OMP} (Rule 1a; *Reviewer's review*); scenario 12 reads the list the submitted review shows
  - the comments-box discussion (Rule 21; *Submission wizard*, scenario 2) and the recommendation discussion (Rule 21; *Editorial decision recording*, scenario 5)
  - the person's "Discussion added." and "Discussion activity." boxes (Settings bullet 3; Side effects; *Notifications center*, scenarios 3 and 4 for the boxes, scenario 5 for a discussion's email)
  - the stage's notice box: who has it, when it changes, and a submission that skipped review {OJS OMP} (Side effects; *Copyediting stage*, scenario 3, and *Production stage*, scenario 3)
  - the stage's notice box with a "—" row in the list {OJS OMP} (Side effects; *Copyediting stage* and *Production stage*, whose "Left out" lists name it)
  - the Activity Log's email and file lines (Side effects; *Submission activity log & notes*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-22), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A12](#a12) | An hour after writing it, an Author, assistant or Reviewer can change nothing in their own discussion | ❓ | user-visible | — |
| [A14](#a14) | A reviewer of an "Anonymous Reviewer/Disclosed Author" review is offered the Author and refused on "OK" | ❓ | minor | — |
| [A20](#a20) | A discussion with fewer than two participants on offer cannot be saved from "Edit" | ❓ | minor | — |
| [OPS2](#ops2) | On a preprint server, "Select Files" never lists the preprint's galley files | ❓ | minor | — |

### All apps

<a id="a12"></a>
**A12 — The one-hour limit locks the whole discussion** · ❓ · user-visible.
An Author, an assistant role or a Reviewer is offered "Edit" on their own
discussion for an hour after writing it. After that they can change nothing
in it: not its subject, its participants or its files.
Question: should the hour bind the first message only? Lean: yes; the
limit protects what others have read, not the subject or the participants.
Basis: probe, 2026-12-22. <sup>[f-a12](#fn-a12)</sup> <sup>td26</sup>

<a id="a14"></a>
**A14 — A reviewer is offered an Author they may not add** · ❓ · minor.
A reviewer whose review is "Anonymous Reviewer/Disclosed Author" sees the
Author under "Participants"; ticking them and pressing "OK" is refused with
"A discussion can not be created with the selected participants because it
would impact the anonymity of the review process.".
Question: should the Author be left off the reviewer's list, as for an
"Anonymous Reviewer/Anonymous Author" review? Lean: yes; the refusal is
right (it keeps the reviewer hidden from the Author), the offer is not.
Basis: probe, 2026-12-22. <sup>[f-a14](#fn-a14)</sup> <sup>td9</sup>

<a id="a20"></a>
**A20 — A discussion with one participant on offer cannot be edited** · ❓ · minor.
"Update discussion" counts only the boxes it shows. When all but one of a
discussion's participants have no box (an unassigned Journal Manager, a
disabled account), "OK" is refused even for a new subject:
"Please ensure that you have filled out the message field and included
someone other than yourself in the discussion.". Ticking another person is
the only way to save.
Question: should an edit be allowed without a second box? Lean: yes; the
rule is for starting a discussion, and the reason shown does not fit.
Basis: probe, 2026-12-22. <sup>[f-a20](#fn-a20)</sup> <sup>td25</sup>

### OPS

<a id="ops2"></a>
**OPS2 — "Select Files" never lists a preprint's files** · ❓ · minor.
A preprint's files are its galleys. "Select Files" lists the submission's
production files, which a preprint server has no screen to add to, so the
galley files are not among them, with "Show files from all accessible
workflow stages." ticked too. The list reads "No Items" until a message of
the discussion has a file, and then offers that file back.
Question: should a preprint server offer "Select Files"? Lean: no, a
defect; hide it, or list the preprint's galley files.
Basis: probe, 2026-12-22. <sup>[f-ops2](#fn-ops2)</sup> <sup>td23</sup>

### Retired

<a id="a1"></a>
**A1 — On a press or a preprint server, saving a discussion or a reply shows an error and nobody is notified** · ✅ · retired. Not on this version.

<a id="a2"></a>
**A2 — The "Add" and "Edit" windows for a task or discussion show "Open for What? Open to What? Beyond Content" under the title** · ✅ · retired. Not on this version.

<a id="a3"></a>
**A3 — Whoever opens a discussion or replies gets their own message back by email and as a Tasks row** · ✅ · retired. Not on this version.

<a id="a4"></a>
**A4 — When adding a task or discussion, a "Find Template" search for "discussion" or "task" opens an "Error" window** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — Each template in the "Add" window says it fills "Participants", but choosing one never does** · ✅ · retired. Not on this version.

<a id="a6"></a>
**A6 — A task's owner is offered "Edit" but cannot save even a new due date on a task someone else opened** · ✅ · retired. Not on this version.

<a id="a7"></a>
**A7 — A press or preprint server refuses a discussion edit with a raw key, not the reason** · ✅ · retired. Not on this version.

<a id="a8"></a>
**A8 — An Author cannot save an edit of their discussion once its first message has an uploaded file** · ✅ · retired. Not on this version.

<a id="a9"></a>
**A9 — Editing a discussion that "Notify" or "Assign" opened adds a copy of its message instead of changing it** · ✅ · retired. Not on this version.

<a id="a10"></a>
**A10 — A task's "Due Date" before today is refused with a message about a start date** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — "Cancel" loses typed text silently** · ✅ · retired. Overturned: not a bug.

<a id="a13"></a>
**A13 — A closed task cannot be reopened** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — In French, the template search for a new task or discussion is labelled "find an email template"** · ✅ · retired. Not on this version.

<a id="a16"></a>
**A16 — A task due today is already overdue** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — A closed overdue task still asks for a reminder** · ✅ · retired. Not on this version.

<a id="a18"></a>
**A18 — Items other screens open record no start** · ✅ · retired. Not on this version.

<a id="a19"></a>
**A19 — The role line depends on who looks** · ✅ · retired. Not on this version.

<a id="a21"></a>
**A21 — A refused task or discussion window tells screen-reader users "Go to undefined" for the empty message box** · ✅ · retired. Not on this version.

<a id="a22"></a>
**A22 — The leave-page prompt after a discarded window** · ✅ · retired. Overturned: not a bug.

<a id="a23"></a>
**A23 — The convert hint shows to people who cannot convert** · ✅ · retired. Not on this version.

<a id="a24"></a>
**A24 — An assistant's "Workflow Files" stages show nothing** · ✅ · retired. Overturned: not a bug.

<a id="a25"></a>
**A25 — A discussion turned into a task reads "Begin Task Upon Saving", but the saved task is not begun** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — After "No" to a Tasks & Discussions box's question, a screen reader hears the box in the opposite state** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — During Login As, one reply is credited to two people** · ✅ · retired. Not on this version.

<a id="a28"></a>
**A28 — A converted discussion's History says it began as a task** · ✅ · retired. Not on this version.

<a id="a29"></a>
**A29 — A file attached to the first message in the "Add" window never shows in the discussion's History** · ✅ · retired. Not on this version.

<a id="a30"></a>
**A30 — A task loses its owner silently** · ✅ · retired. Not on this version.

<a id="a31"></a>
**A31 — A discussion's letter keeps "{$signature}" when its writer is not a participant: auto-added, or a manager stays out** · ✅ · retired. Not on this version.

<a id="a32"></a>
**A32 — A task's "Started" and "Closed" boxes, and every template's "Auto-add at stage" box, have names a screen reader cannot tell apart** · ✅ · retired. Not on this version.

<a id="a33"></a>
**A33 — A task's or discussion's History lists the lines one save writes within a second oldest first** · ✅ · retired. Not on this version.

<a id="a34"></a>
**A34 — An overdue task's "Edit" refuses every "Save" until its due date is moved to today or later** · ✅ · retired. Not on this version.

<a id="a35"></a>
**A35 — A Copyeditor is offered "Workflow Files" with no stage to choose** · ✅ · retired. Not on this version.

<a id="a36"></a>
**A36 — A manager's reply after being taken off a discussion gets "An unexpected error has occurred" instead of the reason** · ✅ · retired. Not on this version.

<a id="a37"></a>
**A37 — A site upgraded to 3.6 keeps the tasks table's old "status" column that a fresh install no longer has** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — A press's discussion window lists an External Review reviewer as "Internal Reviewer"** · ✅ · retired. Not on this version.

<a id="ops1"></a>
**OPS1 — The preprint server's "Assign Editor" template is empty** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-22: OJS
`be44590dc0` and OMP `7a0bff9e9f` (both lib/pkp `4d39123263`,
lib/ui-library `0f33b2fca9`), OPS `8cb07dd65d` (lib/pkp `9d0bd86381`,
lib/ui-library `71c96fb7a6`). The discussion handlers, forms, models,
policies, templates and scripts these notes cite are identical in the two
lib/pkp commits, and `src` in the two ui-library commits. Paths without an
app are under `lib/pkp/`. The notes td1 to td42 say what the screens
showed: unless one says otherwise, each was driven on OJS, OMP and OPS of
these commits, twice, on scratch contexts, in headless Chromium, and the
two runs agree.

<a id="fn-a"></a>
**a** — The list is `controllers/grid/queries/QueriesGridHandler.php`, one shared class with no app subclass; `initialize()` sets the heading per stage (`submission.queries.submission`, `.review` for both review stages, `.editorial`, `.production`), the "Add discussion" action and the five columns. `submission.queries.production` is each app's own text: "Production Discussions" in `ojs/locale/en/submission.po` and `omp/locale/en/submission.po`, "Discussions" in `ops/locale/en/submission.po`. The workflow page mounts it through `DiscussionManager.vue` (a `GridWrapper`): `workflowConfigEditorialOJS.js` and `workflowConfigAuthorOJS.js` on each stage; `useWorkflowConfigOMP.js` merges those with `workflowConfigEditorialOMP.js` (Internal Review) and `workflowConfigAuthorOMP.js`; `workflowConfigEditorialOPS.js` on Production, and `useWorkflowNavigationConfigOPS.js` adds the Author's "Discussions" page after "Galleys". The review form mounts it in `templates/reviewer/review/step3.tpl` and `reviewCompleted.tpl`. `loadData()` filters by submission and stage, never by review round. Rule 1a: `step3.tpl` builds the list's address with `WORKFLOW_STAGE_ID_EXTERNAL_REVIEW`, `reviewCompleted.tpl` with `$reviewAssignment->getStageId()`; OMP has its own `step1.tpl` but no `step3.tpl`. `QueryUserAccessibleWorkflowStageRequiredPolicy` opens both review stages to anyone with a review assignment, so the other list loads instead of failing.

<a id="fn-b"></a>
**b** — `controllers/grid/queries/QueriesAccessHelper.php`: `getCanListAll()` manager and site admin; `getCanCreate()` every workflow role; `getCanEdit()` manager, site admin and sub-editor always, assistant, author and reviewer while they wrote the head note less than an hour ago (`diffInHours() < 1`); `getCanDelete()` manager and site admin, and anyone on their own discussion with no subject; `getCanOpenClose()` manager, site admin, sub-editor, and an assistant who is a participant; `getCanOrder()` manager, site admin, sub-editor. The roles are those of the stage (`ASSOC_TYPE_ACCESSIBLE_WORKFLOW_STAGES`): `classes/user/Repository.php::getAccessibleWorkflowStages()` takes them from the person's stage assignments, and gives the manager-level roles on every stage only to somebody with no assignment in a role they still hold. `QueryUserAccessibleWorkflowStageRequiredPolicy` adds the reviewer role on the review stages for anyone with a review assignment. `QueriesGridRow::initialize()` puts "Edit" and "Delete" on the row without asking whether it is closed. Row access: `QueryAccessPolicy`, `internal/QueryAssignedToUserAccessPolicy`.

<a id="fn-c"></a>
**c** — `QueriesGridCellProvider::getTemplateVarsFromRowColumn()`: "From" is the head note's user and `dateCreated` in the journal's short date-time format, "Last Reply" the newest note's unless it is the head note, "Replies" the count of notes minus one (notes with no text included), "Closed" `selected` and `disabled` (`!getCanOpenClose()`). `QueryTitleGridColumn` makes the name a link, "—" for an empty title. `loadData()` orders by `seq`.

<a id="fn-d"></a>
**d** — `controllers/grid/queries/form/QueryForm.php::fetch()` and `templates/controllers/grid/queries/form/queryForm.tpl`. Offered: `Repo::user()->getCollector()->assignedTo(submission, stage)`, limited to 100, plus the signed-in person; the collector returns active accounts only. Label: `submission.query.participantTitle` "{$fullName}, {$userGroup}", the groups being all the person's active user groups in the journal whose role level is one they are assigned with, or `submission.status.unassigned`; the groups are gathered once per assignment, so two assignments of one level list them twice. `allowedEditTimeNotice` shows for an assignment with the assistant, author or reviewer role level; a reviewer has no stage assignment, so never reads it.

<a id="fn-e"></a>
**e** — `QueryForm::__construct()` creates the discussion, its opener as participant and an empty head note as soon as the window is fetched. Checks: `FormValidatorCustom` on `users` (more than one; `stageParticipants.notify.warning`), `subject` and `comment` required (the client's `common.required` text stops them first); `validate()` adds `editor.discussion.errorNotStageParticipant`, the person's own box excepted for a site admin or manager. A refused save returns the form fetched again, whose boxes come from the stored participants, not the posted `users`. The refusal's notice: `js/controllers/NotificationHandler.js`, whose `visibleWithoutScrolling_()` hands it to the page when its spot is off screen and whose `addTimerToNotifications()` fades it after 6 seconds. `notes.title` is a 255-character column and neither the form nor its script limits `subject`, so a longer one ends in a database error (Rule 11f). Leaving: `templates/form/formButtons.tpl` "Cancel", `js/controllers/form/CancelActionAjaxFormHandler.js` (the `deleteQuery` request, sent when the container closes), `js/controllers/form/FormHandler.js` and `js/controllers/SiteHandler.js` (`form.dataHasChanged`, the `beforeunload` prompt; the question's "OK" sends `unregisterAllForms`, which ends it). The "Cancel" link's own path (`FormHandler.js::cancelForm()`) closes the window without the `deleteQuery` request, but the handler stays bound to the page's `unload` and sends it then, when the browser still gets it out (Rule 9a). `QueriesAccessHelper::getCanDelete()` lets a manager delete any discussion and anyone else only their own with no subject, so the late request deletes a saved discussion for a manager alone (Rule 9c).

<a id="fn-f"></a>
**f** — `QueryForm::fetch()` fills the drop-down when `$user->hasRole([MANAGER, SUB_EDITOR, ASSISTANT], context)`, with the stage mailable's template (`controllers/grid/queries/traits/StageMailable.php`) and the templates `alternateTo` it. Choosing: `js/controllers/grid/queries/QueryFormHandler.js` posts to `QueriesGridHandler::fetchTemplateBody()`, which compiles subject and body with the submission, the context and the sender but no recipient; `QueryForm::execute()` stores the posted text, and the mailable fills `{$recipientName}` and `{$recipientUsername}` per email (`->recipients([$user])`). For the blank line the method, which declares a `JSONMessage`, returns nothing, and the request ends in a server error (Rule 10c). Lists: `ojs/registry/emailTemplates.xml`, `omp/registry/emailTemplates.xml`, `ops/registry/emailTemplates.xml`. OPS names its `EDITOR_ASSIGN_PRODUCTION` with `mailable.editorAssign.name` "Editor Assigned", the other two apps with `mailable.editorAssignedManual.name` "Assign Editor".

<a id="fn-g"></a>
**g** — `QueriesGridHandler::readQuery()`, `participants()`; `templates/controllers/grid/queries/readQuery.tpl`, `participants.tpl`; `js/controllers/grid/queries/ReadQueryHandler.js`. Messages: `QueryNotesGridHandler::loadData()` (by date, a note with no text only to its own writer), `QueryNotesGridRow::initialize()` (no action on the head note), `getCanManage()` (the writer, or anyone holding a manager, site admin, sub-editor or assistant role in the journal), `deleteNote()`. Reply: `form/QueryNoteForm.php` creates its note when the form is fetched, requires `comment` (`submission.queries.messageRequired`) and, on save, adds the writer to the participants when they are not among them. Its "Cancel" link closes the window without the `deleteNote` request that the "Close" control sends, and the page sends it on `unload` as in note e; `QueriesGridCellProvider` counts every note, with text or not.

<a id="fn-h"></a>
**h** — `controllers/grid/files/query/QueryNoteFilesGridHandler.php` (`setCanManage(true)` for the manager, site admin, sub-editor and assistant roles), `ManageQueryNoteFilesGridHandler.php`, `form/ManageQueryNoteFilesForm.php`, `templates/controllers/grid/files/query/manageQueryNoteFiles.tpl`. The component's label is `submission.upload.fileContents` in each app's own `locale/en/submission.po`.

<a id="fn-i"></a>
**i** — `QueriesGridHandler::editQuery()`, `updateQuery()`; `QueryForm::execute()` rewrites the head note's title and text, deletes every participant row and writes the ticked ones, and deletes the Tasks rows of whoever is gone. `fetch()` builds the boxes from the stage's assigned people, the reviewers and the signed-in person, never from the stored participants. `updateQuery()` notifies `array_diff(ticked, stored)` and takes the person saving out with `if ($key = array_search(…))`, which misses them at position 0. The edit itself writes no event-log line. The files list acts on the saved head note, and its upload asks `NoteAccessPolicy`, which lets only a note's writer change it.

<a id="fn-j"></a>
**j** — `QueriesGridCellProvider::getCellActions()` makes the box an `AjaxAction` with no confirmation; `QueriesGridHandler::openQuery()`, `closeQuery()` set `closed` and nothing else. `QueryNoteForm::execute()` reopens a closed discussion when the writer is not the head note's.

<a id="fn-k"></a>
**k** — `QueriesGridHandler::_getCurrentUserCanLeave()`: a manager or site admin role held in the journal (not the stage role), three or more participants, the person among them; `leaveQuery()`. Order: `initFeatures()` adds `classes/controllers/grid/feature/OrderGridItemsFeature.php` when `getCanOrder()`; the controls are `templates/controllers/grid/feature/gridOrderFinishControls.tpl` ("Done", "Cancel ordering"); `setDataElementSequence()` stores `seq` on the discussion, one order for everybody.

<a id="fn-l"></a>
**l** — `classes/query/Repository.php::addQuery()` (discussion, participants, head note, a Tasks row and an email for each participant), called by `addCommentsForEditorsQuery()` (`submission.submit.coverNote`; managers, sub-editors, assistants and authors assigned to the submission's stage; from the first author), by `controllers/grid/users/stageParticipant/form/PKPStageParticipantNotifyForm.php` and by `classes/decision/types/traits/IsRecommendation.php`. `addQuery()` does not leave the sender out, so the submitting author is among those told. It reads each participant with `Repo::user()->get()`, which returns nothing for a disabled account, so the wizard's submit ends in a server error on `getEmail()` once the discussion is stored (Rule 22b). `addQuery()` reads the blocked-email setting and never the blocked-notification one; the recommendation's email is the decision's own.

<a id="fn-m"></a>
**m** — `QueryForm::fetch()` on the two review stages reads every review assignment of the submission, without asking its stage, round or state: an editor (assigned manager or sub-editor, or an unassigned manager or site admin) is offered every reviewer; an author those of `SUBMISSION_REVIEW_METHOD_OPEN` with a confirmation date and not declined; a reviewer with a `SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS` assignment loses the authors. The label gains "Reviewer ({method})" once per assignment. `validate()` reads the assignments of the discussion's own stage: more than one reviewer who is not "Open", or one together with a person who is neither manager, sub-editor nor assistant, gives `editor.discussion.errorAnonymousParticipants`. Because `fetch()` asks no stage and `validate()` does, a press lists the other review stage's reviewers and refuses them (Rule 7f). A reviewer unassigned has no assignment left; one cancelled keeps theirs.

<a id="fn-n"></a>
**n** — First message: `QueriesGridHandler::updateQuery()` (`NOTIFICATION_TYPE_NEW_QUERY`, the stage mailable `classes/mail/mailables/Discussion{Submission,Review,Copyediting,Production}.php` with the signed-in person as sender, `logMailable()` with `DISCUSSION_NOTIFY`). Reply: `QueryNotesGridHandler::insertedNoteNotify()` (`NOTIFICATION_TYPE_QUERY_ACTIVITY`, the last one of the person deleted first, `common.re` before the title, no `logMailable()`). Footer: `classes/mail/traits/Discussion.php`, `Unsubscribe.php`. The "unsubscribe" link names the Tasks row's record (`allowUnsubscribe($notification)`), so it dies with that record. Row texts: `submission.query.new`, `submission.query.activity` in `classes/notification/managerDelegate/QueryNotificationManager.php`, which reads the newest note, with text or not, and cuts title and text with `Str::limit(…, 200)` (in the row the text is cut at 199: note td36). Boxes: `notification.type.queryAdded` "Discussion added.", `notification.type.queryActivity` "Discussion activity.".

<a id="fn-o"></a>
**o** — Disabled: `Repo::user()->getCollector()` returns active accounts, so a disabled one gets no box; `participants.tpl` and the cells read the user through the model, whatever its state; the notifying code of a new discussion, an edit and a reply skips an account `Repo::user()->get()` does not return.

<a id="fn-p"></a>
**p** — `management/settings/manageEmails`, linked by `manager.manageEmailTemplates.description` ("Add and edit templates") on the "Emails" tab. The four `Discussion…` mailables have `$supportsTemplates = true`, so the page offers "Add Template" on them; an added template is stored as `alternateTo` the stage's, which is what `QueryForm::fetch()` lists. Who may open the page: each app's `pages/management/SettingsHandler.php`, which gives the site admin role `settings` on OJS and not on OMP or OPS.

<a id="fn-q"></a>
**q** — `classes/notification/managerDelegate/PKPEditingProductionStatusNotificationManager.php`, called with the four notice types by `QueriesGridHandler::updateQuery()` and `deleteQuery()` on Copyediting and Production. `updateNotification()` writes one for each manager-level or sub-editor stage assignment and counts any discussion of the stage, one with no subject included.

<a id="fn-s"></a>
**s** — Accounts and tooling. Accounts: `docs/process/users.md` (the seeded roster; `admin`/`admin`, everyone else their username twice; throwaway accounts the username twice). Where each scenario runs: 3–6, 9 and 10 on the seeded journal, press or preprint server `publicknowledge`, with scratch submissions from `POST scenarios/submission` (submitter `author.alex`); 1, 2, 7, 8, 11 (each part on its own) and 12 on scratch contexts from `POST scenarios/context` with throwaway users, 8 and the "Open" part of 11 because they change the context, the others because the reason of a refused "OK" is a notice the server keeps for the account until any page of it fetches it, so a parallel test signed in as the same roster account would take it first. A scratch context's submit assigns no editor: its section editors are in `participants[]` as `sectionEditor`. Apps: 1–9 on OJS, OMP and OPS, 10 and 11 on OJS and OMP, 12 on OMP; inside 1, 3 and 9 the bullets badged so run on those apps alone. On `publicknowledge` the Journal Manager is `manager.maya`, the (first) Section Editor `sectioneditor.ana` and the second Section Editor of 6 `sectioneditor.omar` (`sectioneditor.ravi` on the preprint server), both assigned automatically through the submission's section (`ART`, the press's series `monographs`, `PRE`), the Copyeditor `copyeditor.carla`, the Author `author.alex`; on OJS and OMP `editor.diana` is assigned too and stands among the "Participants" boxes. Stages: Production is `decisions: ['skipExternalReview', 'sendToProduction']` on OJS and OMP and the submitted seed itself on OPS; Copyediting (10) `decisions: ['skipExternalReview']` with `participants: [{username: 'copyeditor.carla', role: 'copyeditor'}]`; the review round (11) `decisions: ['sendExternalReview']` with one `reviewRounds[]` entry holding the three reviewers. A discussion a given names is seeded with `tasks[]`, which on this version seeds discussions only and saves each as "Add discussion" › "OK" does, acting as its creator; its emails are faked, so a given discussion leaves nothing in a mailbox, and every step in a scenario's body is driven on screen, a reply, a closed box and an attached file included. Recipes: 1 — throwaway `manager`, `sectionEditor` and `author` users, `files: [{file: 'article.pdf'}]` on OJS and OMP (OPS refuses `files`), no `tasks`; 2 — the users of 1, no `tasks`, two browsers at once, the Section Editor's page kept open until the Journal Manager has deleted the "—" row, since leaving it can take the row away first (note td13); 3 — no `tasks`; 4 — `{title: 'Update the references', creator: 'manager.maya', participants: ['manager.maya', 'sectioneditor.ana']}`; 5 — "Cover image" and "Second thread", the same two people, in this order; 6 — `{title: 'Proof corrections', creator: 'manager.maya', participants: ['manager.maya', 'sectioneditor.ana', 'author.alex'], message: 'Please send your corrections.'}`, whose seeded Tasks rows are the ones "Delete" takes back, and the second discussion sent on screen from the Participants panel's "Notify" to the second Section Editor before the scenario starts, no seed key opening one; the second Section Editor's open window and the Journal Manager's "Edit" run in two browsers at once, and so do the first Section Editor's list and the "Delete"; 7 — the users of 1 and a second `sectionEditor`, both section editors in `participants[]`, "Proof queries" created by the first section editor with the author and "Editorial notes" by the manager with the first section editor; 8 — the users of 1 and one submission at Production, the emails at the install default; the Section Editor's refusal is the manager's "Manage Emails" address typed; 9 — a submitted seed without `commentsForEditor`, the decisions recorded on screen; 10 — `{title: 'Copyedit the manuscript', creator: 'manager.maya', participants: ['manager.maya', 'copyeditor.carla']}` and `{title: 'Editorial notes', creator: 'manager.maya', participants: ['manager.maya', 'sectioneditor.ana']}`; 11 — each part with throwaway `sectionEditor`, `author` and three `externalReviewer` users: the first on a context created without a `review` key, so at the default "Anonymous Reviewer/Anonymous Author", its reviewers seeded as `accepted`, `accepted` and `invited`; the "Open" part on one created with `review: {defaultReviewMode: 'open'}`, its reviewers `accepted`, `invited` and `declined`; "Unassign Reviewer" and the second round are driven on screen; 12 — throwaway `sectionEditor`, `author`, `internalReviewer` and `externalReviewer` users, two submissions with `decisions: ['sendInternalReview']` and `['sendInternalReview', 'sendExternalReview']`, each reviewer `accepted` in the `reviewRounds[]` entry of their own stage (`stage: 'internal'` or `'external'`), and "Chapter order" created by the section editor with the internal reviewer on the first. A seeded `accepted` reviewer lands on step 1 of the review form, which has no list; the list shows from step 3. No seed key ages a first message, so the past-the-hour state (Rule 15c) has no seed.

<a id="fn-z"></a>
**z** — `QueriesGridRow::initialize()` (`RemoteActionConfirmationModal`, `common.confirmDelete`, `grid.action.delete`), `QueriesGridHandler::deleteQuery()` (deletes the discussion, its notes and its notifications).

<a id="fn-ad"></a>
**ad** — `fr_CA`: every text of the list and its windows is in `locale/fr_CA/` of lib/pkp or the app, except `submission.queries.production` in `ops/locale/fr_CA/submission.po`, whose `msgstr` is empty (lib/pkp has no such key to fall back on); `classes/i18n/Locale.php` prints a missing text as `##key##`. `omp/locale/fr_CA/` also lacks the names of "Index Requested", "Index Completed" and "Galleys Complete" (`mailable.indexRequest.name`, `mailable.indexComplete.name`, `mailable.layoutComplete.name`). OPS's French also lacks the Moderator's role name (`default.groups.name.sectionEditor`).

<a id="fn-aj"></a>
**aj** — The call sites are in notes a (mounts), l (other sources), n (notifications, logs) and q (notices). Each neighbour's own claims are its spec's, which on this version may still be to write; the pointers name the rule that owns the subject.

<a id="fn-ak"></a>
**ak** — The authors left out of an anonymous reviewer's footer: `classes/mail/traits/Unsubscribe.php::setupUnsubscribeFooter()` calls `requiresAnonymization()` with the submission and blanks `{$authors}` and `{$authorsShort}` when a recipient of the mailable holds a `SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS` review assignment. `updateQuery()` and `insertedNoteNotify()` (note n) send one mailable per participant, so only that participant's copy loses the names. Read on screen in td35.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-22 (Purpose; Rule 1), as the manager and the Author on every stage: the headings are the quoted ones for both, on a press "Review Discussions" on Internal and on External Review; no text introduces the list. OPS: "Discussions" is the last of the Author's Preprint entries, after "Galleys", its page headed "Preprint: Discussions".

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-22 (Purpose): neither window, nor a discussion's window, nor a row's strip has a due date, an owner, a start or complete control or a history, and Settings › Workflow has no discussions tab. After "Send for Review", "Accept Submission" and "Send To Production" pressed on screen (OJS, OMP) the next stage's list reads "No Items".

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-22 (Actors, "Manager-level", "The assigned role counts"): the unassigned manager, Editor, Production editor and Site Administrator list every discussion, with "Edit", "Delete", "Order" and a live box; assigned as Editor, Production editor or (OPS) Preprint Server Manager the same. An assigned Production editor has no Submission stage. The manager and the Site Administrator assigned as Section Editor list only the discussions they are in, "Edit" without "Delete"; assigned as Copyeditor or Author they act as those. All kept the predefined messages, "Leave Discussion" in a discussion of three and "Delete" on somebody else's reply.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-22 (Actors rows 1–7; Rule 5), one person per level on every stage they open: rows, strips and boxes as the rows say, closed discussions the same; a press on the Author's greyed box changes nothing. The Reviewer has no list at steps 1 and 2, has it at step 3 and on the completed review; after a decline or a cancelled request the review's address reads "The current user is not assigned as a reviewer for the requested document.".

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-22 (Rules 1, 3): "No Items" when empty; cells as written on lists of 3 and of 30 rows; a reply does not move its row. OJS and OMP: the second round's list holds the first round's discussions and one added in the second stands under them.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-22 (Rule 4; Actors, "Order"): no "Order" with 0 or 1 row; after "Done" the order holds after a reload and for the Section Editor and the Author; a fourth discussion goes to the end. A row dragged and the page left before "Done": nothing asked, old order. After a Section Editor's "Done", rows hidden from them had moved in the manager's list; where one lands varied between two runs on OMP.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-22 (Rules 6, 7, 7a; Fields): parts, labels and ticks as written at every level. The minutes line reads for the assistant roles and the Author, not for manager-level people, Section Editors, Guest Editors or the Reviewer. A person assigned as Copyeditor alone reads "Copyeditor, Layout Editor" when they hold both. OJS and OMP: one assigned as Layout Editor and as Proofreader reads "Layout Editor, Proofreader, Layout Editor, Proofreader". OPS has no two such roles by default.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-22 on OJS and OMP (Rule 7b): the assigned Section Editor, Editor and Guest Editor (OJS), the unassigned manager, Editor, Production editor and Site Administrator are offered the reviewers who accepted, have not answered, declined, were cancelled and have completed, of both rounds, on either round's page; a reviewer unassigned is gone from the boxes. The Funding coordinator is offered none. A person asked in two rounds carries the label's "Reviewer (…)" twice.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-22 on OJS and OMP (Rules 7c, 7d; A14): of ten reviewers the Author is offered the "Open" ones who accepted or completed and the one cancelled after accepting, not the "Open" one who has not answered or who declined, nor any anonymous one. At step 3 and on the completed review each reviewer is offered their own box and the assigned people, no other reviewer; the Author is offered to "Open" and "Anonymous Reviewer/Disclosed Author". The latter ticking the Author is refused with the quoted sentence, with an editor alone saved.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-22 (Fields; Rules 8, 8a, 11a, 11b), at every level: with both boxes empty only "Subject" is marked and nothing is sent; with "Subject" alone filled the window comes back with "A discussion message is required." at its top. After each refusal the two texts, the predefined message and an attached file are kept and the boxes are the opening ones. One other person alone: Rule 8a's sentence. Two others without oneself: saved, listed afterwards for the manager and the Site Administrator, not for the Section Editor, the Copyeditor or the Author who saved it. Spaces in "Subject": refused at the top; spaces in "Message": saved, the first message blank.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-22 on OJS and OMP (Rules 8b, 8d): refused are two anonymous reviewers of either kind, either kind with the Author or with an "Open" reviewer, also when one declined, was cancelled or has completed, and in "Update discussion" too; saved are one anonymous reviewer with editors and the Funding coordinator, and "Open" reviewers with each other and the Author. A Section Editor who also accepted an anonymous request was refused with a second anonymous reviewer and saved with editors alone. Rule 8d: the reason at the window's top was gone when read eight seconds later; with 15 people listed and the window scrolled down to "OK" it came as a page notice alone, gone as soon. On OPS the reason was read at the window's top; its going, and a long window, were not driven there.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-22 (Rules 7f, 8c): refused with the quoted sentence were a Section Editor removed on the Participants panel (three apps) and a reviewer unassigned (OJS, OMP) while the window was open in another browser; the unassigned manager's own box is let through. OMP: on Internal Review and on External Review, the Series Editor and the unassigned Press Manager are offered the other stage's reviewer, and the Author the other stage's "Open" one; each is refused on "OK", while a reviewer with a request on both is saved.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-22 (Rules 9, 9a–9c, 11c, 11e): with the window open, the manager, the Site Administrator, the assigned Editor and the opener in another browser list "—"; the other people do not. "Close" and Escape remove it at once, "Cancel" leaves it at every level driven. Over both runs and the three apps, after "Cancel" and a reload or another address the row stayed 46 times of 72; closing the tab removed it 36 times of 36. The manager's "—" row filled in and saved from the same page: lost 17 times of 36 on a reload or another address, 18 of 18 on closing the tab; the Section Editor's 0 of 54. Only the unassigned manager was driven for Rule 9c. The browser's question came after a subject, a box or a predefined message changed; not after text in "Message" alone, nor after a refused "OK".

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-22 (Rules 11d, 11e): with a subject typed, a reload and another address each raise the browser's prompt, and staying keeps the window and its text; untouched, with "Message" alone typed, or after a refused "OK", nothing is asked. Once the question's "OK" had closed a changed window, by "Close" or Escape, the next load of the page raised no prompt, 68 times of 68 over both runs and the three apps; the same runs recorded one, each time, after an Escape that had asked nothing with the cursor in "Subject". A "—" row is left or not, as in td13.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-22 (Actors, "Manager-level", "Use a predefined message"; Rule 10; Settings bullet 1): the drop-down stands for the manager, Editor, Production editor, Section Editor, Guest Editor (OJS), Funding coordinator, Copyeditor and Layout Editor on every stage they open, not for the Author or the Reviewer; the lines and their order are the ones Settings gives, the same in "Update discussion". A Site Administrator whose manager role in the scratch journal was taken off gets, on the submission's workflow, an "Error" window, "The current role does not have access to this operation.", and no list; with the role back, list and drop-down.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-22 (Rules 10a–10c): each choice replaced subject and text and left the boxes and the file, with no question. Saved with one and with two others ticked, each email opens with that person's name, and the first message shows "{$recipientName}" to all; what is typed over it in "Update discussion" is what the window then shows. OMP "Index Requested" shows "Username: {$recipientUsername}" too, filled in the email. The blank line, in both windows and on every stage: POST `grid/queries/queries-grid/fetch-template-body` answers 500 with an empty body, no notice; the fields stay, another message can be chosen, "OK" saves.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-22 (Rule 11f): 255 characters are saved, plain and accented; 256 and 300 are not: POST `queries-grid/update-query` answers 500, "OK" stays greyed with its spinner, also after the subject is shortened, and a "—" row stands in the list after "Cancel" and after "Close". In "Update discussion" the discussion is unchanged.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-22 (Rules 12, 20): window as written at every level, the file downloading by its link; no role and no word about being closed anywhere in it. Several files of one message are listed newest first.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-22 (Rules 13, 13a, 13b; Actors, "Reply"), ten levels: the empty "OK" is refused with both texts on top of the form; a reply closes the window and the row changes on the same page; the unassigned managers and the Site Administrator stand under "Participants" after replying. While a Section Editor had the form open, the manager's list read one more under "Replies" with that person under "Last Reply". A reply of spaces is saved as a blank message.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-22 (Rules 13d, 13f, 13g), as manager, Section Editor, Copyeditor, Author and Reviewer: "Cancel", with the form untouched, typed in, refused once or holding a file, leaves the empty message; its writer's "Delete" puts the count right. Over both runs and the three apps, after "Cancel" and a reload or another address the message stayed 70 times of 114; closing the tab removed it 12 times of 12. "Close" and Escape left none in 126. A page left with the form still open left one 4 times of 36. No way out asked about typed text.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-22 (Rule 13e): the unassigned manager and the assigned Editor (OJS, OMP) replied and were participants again; the Section Editor, a manager assigned as Section Editor, the Copyeditor (OJS, OMP) and the Author got the alert. After refused replies the row counted more messages than any window showed, the manager's included, also after everybody had left the page.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-22 (Rules 14, 14a, 14d–14f; Actors, "Attach files"): labels, steps and links as written; "Upload File" for all, "Select Files" for all but the Author and the Reviewer. The next upload's step 1 asks about a revision; choosing one was not driven. "More Information" per role as Rule 14e says (the Guest Editor not driven); "Edit" and "Delete" work for everyone on their own upload. "Close" in step 1 (its question answered "OK") and in step 2: the file is on the saved message and in the email. "Cancel" in steps 2 and 3 was not driven.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-22 (Rules 14b, 14c, 14g, 14h; OPS2): the all-stages box adds a heading per other stage the person opens, none for the Copyeditor and the Layout Editor; the stage's own lists are the same before and after a file is picked. A reply's window opened with the first message's files ticked, an earlier reply's unticked; one file picked by hand went out with them. "Delete" by the Section Editor and the Layout Editor (OPS: the Moderator) removed a file from another person's message, and one from "Production Ready Files" (OJS, OMP); a file of "Submission Files" was refused with the quoted alert (OJS, OMP). Test runs of 2026-12-23 (OJS, OMP): with that alert answered, the dialog "Delete" was still over "Select Files", "OK" and "Cancel" both disabled, and Escape closed it alone; `Dialog.vue::fireCallback()` greys the buttons on a press and nothing ungreys them, and `RemoteActionConfirmationModalHandler.js::remoteResponse()` closes the question only on a successful answer. OPS: with a galley holding a PDF, the list shows it to nobody, box ticked or not.

<a id="fn-td24"></a>
**td24** — Live-probed 2026-12-22 (Rules 15, 15a, 15d, 15e; Actors, "Attach files"): every newly ticked person got one email with the message as edited and its file, and a Tasks row; a save that added nobody emailed nobody. The assigned Editor, first in the list, ticked themselves and was emailed by themselves; the unassigned manager, last in the list, was not. A file uploaded, picked or deleted was on the message after "Close" and after "Cancel" too. "Upload File" on another person's discussion was refused to the unassigned manager and the assigned Editor (OPS: assigned Preprint Server Manager), and worked for the first writer. A closed discussion stays closed when edited.

<a id="fn-td25"></a>
**td25** — Live-probed 2026-12-22 (Rules 7e, 15b; A20): the names offered are those of "Add discussion" for every viewer. The unassigned manager was dropped by an edit of the Section Editor, of the Author, of an assistant role (OJS, OMP) and of another manager, with no notice, and got neither email nor Tasks row for the next reply; an assigned Editor stayed. With the Section Editor alone on offer, a new subject and a new message were each refused, a second "OK" too; with the Author ticked it saved.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-12-22 (Rule 15c; Actors, "Edit"; A12): the line read 58 minutes two minutes in, for the assistant roles and the Author, never for the Reviewer. Read 61 to 72 minutes after the first message, the assistant roles', the Author's and the Reviewer's own rows have no arrow and their windows no "Edit"; manager-level people, Section Editors and Guest Editors keep both. The Author's "OK" after the hour, in a window opened at minute 57: no answer, window open, nothing saved.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-12-22 (Rule 16; Actors, "Leave Discussion"): offered among three or nine participants, not among two, nor to a manager who is not one of them, nor to the Section Editor, the Layout Editor or the Author. The manager, the Site Administrator, the Editor and the Production editor keep the row after a reload; a manager assigned as Section Editor has it until the list loads again.

<a id="fn-td28"></a>
**td28** — Live-probed 2026-12-22 (Rules 2, 13c, 17): the box saves at once and holds after a reload, the row in its place; no question, no email, no Tasks row, no Activity Log line. The first writer's reply leaves the discussion closed, each other level's reopens it.

<a id="fn-td29"></a>
**td29** — Live-probed 2026-12-22 (Rule 18; Actors, "Delete a reply"): arrows as the row says, none on the first message for anybody. After "OK" the message is gone and the window stays; the row behind it kept its count, also after the window was closed, until the list loaded again. No email.

<a id="fn-td30"></a>
**td30** — Live-probed 2026-12-22 (Rule 19): question as quoted; after "Cancel" the row stays; after "OK" it is gone, with the Tasks rows it gave the Section Editor and the Author, and no email. A Section Editor who pressed the deleted name on an old page got a window with "Invalid discussion." alone.

<a id="fn-td31"></a>
**td31** — Live-probed 2026-12-22 (Rule 21; Side effects, "The discussions other screens open"): "Notify" and "Assign", by the manager and the Section Editor; the row was not on the page the message was sent from, and its name is the predefined message's subject, or "A message regarding {journal name}" for a typed text. "Notify" on oneself: one participant, one email, one Tasks row. The wizard's comments reach the submitting Author by email and Tasks row; submitted by a manager, that manager is no participant on OJS and OMP and is one on OPS, where they are assigned. The recommendation (OJS, OMP): participants the deciding editors alone; the recommending editor's list lacks it. Boxes, "Enable …" unticked: comments and recommendation emailed without a row, "Notify" neither; "Do not send me an email …" ticked: comments a row alone, "Notify" and recommendation both. Live-probed 2026-12-30 (Rule 21; OJS, OMP, OPS, two runs each; `lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/K3/k3.js`, part `letters`): the row not on the page the message was sent from, there once another entry of the workflow menu and then the stage's own had been pressed, with no reload, and after a reload; the way back through the menu driven on the Submission stage (a preprint server's Production), the panel being the same component on every stage.

<a id="fn-td32"></a>
**td32** — Live-probed 2026-12-22 (Rules 22, 22a, 22b), a Copyeditor (OPS: a Moderator) disabled in Users & Roles: named in the row and the window, no box in either window, no email of a reply and, enabled again, no Tasks row for it; an edit by a manager and one by a Section Editor took them off. OJS and OMP: a recommendation with a disabled deciding editor lists them, without an email. OPS: with a disabled Moderator on the draft and text in the comments box, POST `api/v1/submissions/{id}/submit` answers 500 ("Call to a member function getEmail() on null"); the submission is in the Author's list as submitted and the discussion on Production. Without comments the submission completes.

<a id="fn-td34"></a>
**td34** — Live-probed 2026-12-22 (Rule 23), French chosen in the user menu: OJS and OMP headings, windows and questions are French. OPS shows `##submission.queries.production##` as the list's heading, the Author's menu entry and that page's title, and `##default.groups.name.sectionEditor##` beside each Moderator. Predefined messages: OJS all French; OMP "Index Completed", "Index Requested" and "Galleys Complete" have English names over French subjects and texts, and "Assign Editor" on the review stages and Production a French subject over the English text; OPS "Editor Assigned" a French name over an English subject and text.

<a id="fn-td35"></a>
**td35** — Live-probed 2026-12-22 (Side effects, "Emails", "The email's last line", "The "unsubscribe" link"), one writer per level: the others got one email each, the writer none; sender, subject, body and attachments as written; closing, reopening, deleting and leaving sent none. Footer read with one, two and three contributors and with an author without a family name. OJS and OMP: the copies of an "Anonymous Reviewer/Anonymous Author" reviewer (accepted, invited or completed) have no name, in a first message and in a reply; those of the other two types have it. "unsubscribe": the newest reply's link opens "Unsubscribe", an earlier one's and one's own after replying answer "404 Not Found".

<a id="fn-td36"></a>
**td36** — Live-probed 2026-12-22 (Side effects, "Tasks rows", "One reply row"; Rule 13f): wording as quoted; the subject cut at 200 characters in both kinds of row. After two replies by two people each has one reply row, the second writer none. With the last of two replies deleted the row names the earlier one, in its own writer's panel too; with both deleted it reads the first message as a reply. While a reply form was open, after "Cancel" and after that browser was closed, the row read "{name} replied to {subject}: " with nothing after it. An edit that took a person off removed both their rows. Live-probed 2026-12-24 on OJS, OMP and OPS (`disc`, K3 of the *Notifications center* build, `lines/stable-3_5_0/shared/playwright/checks/U05-stable-3_5_0/K3/k3.js`): opening messages of 197 and 198 characters stood whole, those of 199, 200 and 300 and a reply of 199 read as their first 199 and "..."; subjects of 199 and 200 stood whole, those of 201 and 250 read as their first 200 and "...".

<a id="fn-td37"></a>
**td37** — Live-probed 2026-12-22 (Settings bullet 3; Side effects, "Who is not told"): defaults as written for every level; four people changed one box each and a fifth none, then the manager opened a discussion with the five and replied: each box governed its own kind of message, as written.

<a id="fn-td38"></a>
**td38** — Live-probed 2026-12-22 (Side effects, "The stage's notice box"), each state on a fresh load: OJS and OMP Copyediting and OJS Production, on a submission accepted after review. The box, headed "Notification", stands for the assigned Editor, Production editor, Section Editor (a recommend-only one too) and Guest Editor (OJS), and for nobody else. A discussion of the Author alone and "Notify" both move it; closing one, or deleting one of two, does not. The page that saved or deleted keeps the old text. A submission sent on with review skipped: no box on Copyediting, then "Awaiting Copyedits.", then, the discussion deleted, "Assign a copyeditor …". With a "—" row left, deleting the last discussion changes nothing until the row is deleted. OPS: no box at any level. Live-probed 2026-12-29 (OJS Production; Copyediting not driven for either point): after a discussion was saved or deleted, "Title & Abstract" and then "Production" pressed in the menu, without a reload, showed the new text; with one, two and three "—" rows and no saved discussion the box still read "Assign a user…", and in both runs it read "Awaiting Galleys." on the landing after a later reload. Test run 2026-12-29 (OJS Production): the same through "Copyediting" and then "Production", while "Production" pressed with that entry open changed nothing.

<a id="fn-td39"></a>
**td39** — Live-probed 2026-12-22 (Side effects, "The submission's logs"): two recipients, two email lines, their "User" cell empty; a reply none. An uploaded file two lines, a picked one one, in a first message and in a reply. An edit that added a person left its email's line, one of the subject alone none. A file uploaded in "Add discussion" that was then cancelled keeps its two lines.

<a id="fn-td40"></a>
**td40** — Live-probed 2026-12-22 (Settings bullet 1; Actors, "Change the predefined messages"): the link opens "Manage Emails"; descriptions as quoted; a changed subject and text and an added template are what the drop-down then offers, and a letter of the install removed with "Remove" is gone from it. By its address the page opens for the manager, the Editor, the Production editor and the Site Administrator, who each saved a change; other roles read "The current role does not have access to this operation.", and so does, on OMP and OPS, a Site Administrator without a manager role there, while on OJS it opens.

<a id="fn-td41"></a>
**td41** — Live-probed 2026-12-22 on OJS and OMP (Settings bullet 2): "Default Review Mode" opens on the quoted default; changed on screen, new requests open on the chosen type and earlier ones keep theirs. The Author is offered to the reviewer in the two types named and offered the "Open" one alone.

<a id="fn-td42"></a>
**td42** — Live-probed 2026-12-22 on OMP (Rule 1a): with two discussions waiting on Internal Review, that stage's reviewer reads "No Items" at step 3; their own with the Series Editor is refused with the quoted sentence. After "Submit Review" the page lists both, and one added there is saved. The External Review's reviewer finds theirs at step 3. Walked again 2026-12-29 on OMP with the reviewer's own box unticked (`docs/issues/U37-omp-internal-reviewer-sees-external-discussions-stable-3_5_0.md`): saved on External Review with two editors ticked, who get the email and find it there once the book is sent to External Review; refused on a book with a single editor. This corrects the first walk's reading that unticking their own box is enough.

<a id="fn-a12"></a>
**f-a12** — `QueriesAccessHelper::getCanEdit()`, checked by `editQuery()` and again by `updateQuery()`, so a window opened within the hour and saved after it is refused too.

<a id="fn-a14"></a>
**f-a14** — `QueryForm::fetch()` drops the authors for `SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS` alone; `validate()` counts every method but `SUBMISSION_REVIEW_METHOD_OPEN` as anonymous.

<a id="fn-a20"></a>
**f-a20** — `QueryForm::__construct()`: the `users` check counts the posted boxes, on an edit as on a new discussion.

<a id="fn-ops2"></a>
**f-ops2** — `QueryNoteFilesCategoryGridDataProvider.php` lists Production by the production-ready file stage; a galley's file is stored under the proof stage. A preprint server's Production page has no "Production Ready Files" list (`workflowConfigEditorialOPS.js`).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The discussion list on each stage, editorial and author views | workflow › a stage › "{Stage} Discussions" | VUE-036 |
| The reviewer's list | review form step 3 and the completed review | VUE-037 |
| The preprint server Author's list (presence homed in *Production stage*) | workflow › Preprint › "Discussions" | AFFW-429 (rider) |
| "Add discussion" → "Add discussion" window | the list's top right | AFFW-507 |
| "Order" → "Done", "Cancel ordering" | the list's top right | — |
| A discussion's name → its window | a row | AFFW-508 |
| "Edit" → "Update discussion"; "Delete" → "OK", "Cancel" | a row's strip | AFFW-509, 512, 513 |
| The "Closed" box | a row | — |
| "Choose a predefined message to use, or fill out the form below." | the "Add discussion" window | AFFW-516 |
| "OK", "Cancel", "Close" | the "Add discussion" window | AFFW-514 |
| "Search", "Upload File", "Select Files" | "Attached Files" | AFFW-520, 521 |
| "Add Message" | the discussion's window | AFFW-519 |
| "Edit" | the discussion's window | AFFW-522 |
| "Leave Discussion" | the discussion's window | — |
| A reply's "Delete" | the discussion's window, "Messages" | — |
| The discussion emails, one per stage | the mail catcher; "Manage Emails" | MAIL-020, 021, 022, 023 |
| The predefined messages "Request Copyedit", "Assign Editor" (three stages), "Index Completed" and "Index Requested" {OMP}, "Galleys Complete", "Ready for Production" | the drop-down; "Manage Emails" | MAIL-076, 077, 078, 079, 080, 081, 082, 083 |
| "Discussion added." and "Discussion activity." | header Tasks panel, owned by *Notifications center* | NOTIF-040, 041 |

## Reference — code anchors

- List, windows and rights: `lib/pkp/controllers/grid/queries/` (`QueriesGridHandler.php`, `QueriesAccessHelper.php`, `QueriesGridCellProvider.php`, `QueriesGridRow.php`, `QueryTitleGridColumn.php`, `QueryNotesGridHandler.php`, `QueryNotesGridCellProvider.php`, `QueryNotesGridRow.php`, `form/QueryForm.php`, `form/QueryNoteForm.php`, `traits/StageMailable.php`).
- Attached files: `lib/pkp/controllers/grid/files/query/` (`QueryNoteFilesGridHandler.php`, `ManageQueryNoteFilesGridHandler.php`, `QueryNoteFilesGridDataProvider.php`, `QueryNoteFilesCategoryGridDataProvider.php`, `form/ManageQueryNoteFilesForm.php`).
- Model: `lib/pkp/classes/query/Query.php`, `QueryParticipant.php`, `Repository.php`; `lib/pkp/classes/note/Note.php`, `Repository.php`.
- Access: `lib/pkp/classes/security/authorization/QueryAccessPolicy.php`, `QueryWorkflowStageAccessPolicy.php`, `internal/QueryRequiredPolicy.php`, `internal/QueryAssignedToUserAccessPolicy.php`, `internal/QueryUserAccessibleWorkflowStageRequiredPolicy.php`; `lib/pkp/classes/user/Repository.php` (`getAccessibleWorkflowStages`).
- Emails and notices: `lib/pkp/classes/mail/mailables/DiscussionSubmission.php`, `DiscussionReview.php`, `DiscussionCopyediting.php`, `DiscussionProduction.php`, `lib/pkp/classes/mail/traits/Discussion.php`, `Unsubscribe.php`; `lib/pkp/classes/notification/managerDelegate/QueryNotificationManager.php`, `PKPEditingProductionStatusNotificationManager.php`; `registry/emailTemplates.xml` in each app.
- Callers: `lib/pkp/classes/decision/types/traits/IsRecommendation.php`, `lib/pkp/controllers/grid/users/stageParticipant/StageParticipantGridHandler.php`, `form/PKPStageParticipantNotifyForm.php`.
- Templates and scripts: `lib/pkp/templates/controllers/grid/queries/` (`readQuery.tpl`, `participants.tpl`, `form/queryForm.tpl`, `form/queryNoteForm.tpl`), `lib/pkp/templates/reviewer/review/step3.tpl`, `reviewCompleted.tpl`; `lib/pkp/js/controllers/grid/queries/QueryFormHandler.js`, `ReadQueryHandler.js`, `lib/pkp/js/controllers/form/CancelActionAjaxFormHandler.js`, `FormHandler.js`, `lib/pkp/js/controllers/SiteHandler.js`, `NotificationHandler.js`.
- ui-library: `src/managers/DiscussionManager/DiscussionManager.vue`; `src/pages/workflow/composables/useWorkflowConfig/` and `useWorkflowNavigationConfig/`.
- Locale: `lib/pkp/locale/en/submission.po` (`submission.query.*`, `submission.queries.*`), `editor.po`, `grid.po`, `manager.po` (`mailable.*.name`), `emails.po`; each app's `locale/en/submission.po` (`submission.queries.production`).
