---
name: stage-participants
status: verified
---

# Stage participants

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every submission has a team: the editors, assistants and authors who work
on it. The **Participants** panel, in the right-hand column of the
workflow screen's stages (Rule 1), is where that team is managed. A
Journal Manager or Editor, or a Section Editor assigned to the
submission, adds a person with **"Assign"**: they choose the person and the role the person holds on this
submission, decide whether an editor may only recommend decisions and
whether the person may change the publication's details, and may send the
person a message that also opens a discussion. The same panel changes those
two limits later ("Edit"), takes a person off the submission ("Remove") and
starts a discussion with one participant ("Notify"). Being listed here is
what lets a Section Editor, a Guest Editor or an assistant open the
submission at all
([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)).
Some participants arrive without anyone pressing "Assign": the author who
submitted, and the editors a section is set up to receive, who are told by
an automatic email that this spec also describes (except on a preprint
server, [OPS3](#ops3)). <sup>a</sup>

This spec covers the panel, its three windows ("Assign Participant", "Edit
Assignment", "Notify"), the "Remove Participant" dialog, the recommend-only
limit and the metadata permission as properties of an assignment, and the
automatic "Editor Assigned (Auto)" email. What the two limits then do is
described where they show: recording a recommendation in *[Editorial decision
recording](U34-editorial-decision-recording.md#recommendation)*, the
deciding editor's view of it in *[Review stage &
rounds](U26-review-stage-and-rounds.md#recommendations)*, the permission to
edit in *[Publication metadata](U40-publication-metadata.md#edit-gate)*.
"Login As" on a participant's row and "Logout as {name}" at the top of the
panel belong to *[Login & sessions](U01-login-and-sessions.md#who-may-impersonate)*. <sup>q</sup>

On a journal or press, the dashboard's "Needs editor" view offers an
"Assign Editor" button that opens the same "Assign Participant" window as
the panel's "Assign"
(*[Submissions dashboard](U23-submissions-dashboard.md#activity)*). <sup>r</sup>

Apart from that button, the panel is the only place these actions live: no
older participants list is shown anywhere. <sup>o</sup>

## Actors & permissions

**Terms used below.** An **assignment** is one person in one role on one
submission; a **participant** is a person with at least one assignment. Each
role has a **stage set**, the stages it works in (Settings › Users & Roles ›
Roles; see [→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)),
and an assignment shows on every stage of its role's set (Rule 2). The
**editor roles** are the roles an assignment can make a deciding or
recommending editor: Editor and Production editor (both manager-level),
Section Editor and Guest Editor; on a preprint server, Preprint Server
Manager and Moderator. The **manager-level roles** are Journal Manager,
Editor and Production editor. "Deciding editor" and "recommending editor"
are the [glossary's](GLOSSARY.md#roles-and-access). A Site Administrator
below is one who holds a journal role. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the Participants panel** (Rule 1) | • Journal Manager; Editor; a Production editor who is not assigned to the submission: on every stage of every submission<br>• A Journal Manager or Editor who is on the submission in another role, or is reviewing it, gets what that role gets ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)): as its Copyeditor, the panel on Copyediting only; as only its Author, the panel on every stage of the editorial view; as its reviewer, no panel<br>• A Production editor assigned to the submission in that role: on Copyediting and Production only; Submission and Review (on a press also Internal Review) show "You don't currently have access to that stage of the workflow." instead ⚠ [A8](#a8). One assigned as its Section Editor: on every stage<br>• Section Editor; Guest Editor; assistant roles: on the stages they may open of a submission they are assigned to ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access))<br>• Author: never; the author's view of the workflow has no Participants panel<br>• Reviewer; Reader: never; they do not reach the workflow screen <sup>a</sup> <sup>b</sup> <sup>v1</sup> |
| **"Assign"** (Rules 3–6) | • Journal Manager; Editor; Site Administrator; a Production editor who is not assigned to the submission: on every stage. Not a Journal Manager or Editor who is on the submission only as its Copyeditor or its Author<br>• An assigned Section Editor, Guest Editor or Production editor (a Moderator on a preprint server): on the stages they are assigned to, a recommending editor included, a stage the submission has not reached too<br>• Assistant roles: never; for them the panel offers "Notify" and nothing else <sup>b</sup> <sup>v1</sup> |
| **"Edit"** (row menu; Rule 8) | • Journal Manager; Editor; Site Administrator; a Production editor, assigned or not: on every row. Not a Journal Manager or Editor who is on the submission only as its Copyeditor or its Author<br>• An assigned Section Editor or Guest Editor: on the rows of other people, never on their own and never on a row whose role is manager-level (Journal editor, Production editor; Preprint Server manager on a preprint server). A recommending one is not offered it on a Section Editor's or Guest Editor's row either. Their "OK" saves nothing ⚠ [A1](#a1) <sup>b</sup> <sup>td3</sup> |
| **"Remove"** (row menu; Rule 10) | • Everyone offered "Assign", on every row: their own, the Author's and the manager-level rows included, which "Edit" does not offer them ⚠ [A2](#a2) <sup>b</sup> <sup>td10</sup> |
| **"Notify"** (row menu; Rule 11) | • Everyone who sees the panel, the assistant roles included: on every row, their own included <sup>b</sup> |
| **Set the recommend-only limit** ("Assignment privileges" box; Rules 4, 8) | • Whoever assigns or edits, on an assignment in an editor role. "Edit Assignment" never shows the box to anyone on their own row as Section Editor or Guest Editor (Rule 8c), nor to a recommending editor on this stage <sup>e</sup> <sup>h</sup> |
| **Grant or withdraw the metadata permission** ("Permissions" box; Rules 4, 8) | • Whoever assigns or edits, on an assignment in any role but a manager-level one (a manager-level assignment always holds the permission); "Edit Assignment" never shows it to anyone on their own row as Section Editor or Guest Editor (Rule 8c) <sup>e</sup> <sup>h</sup> |
| **"Login As"** (row menu) and **"Logout as {name}"** (top of the panel) | • Owned by *[Login & sessions](U01-login-and-sessions.md#who-may-impersonate)* |
| **Receive "Editor Assigned (Auto)"** (Rule 12) | • Each editor on the submission when it arrives, already assigned to the draft or assigned automatically, in an editor role that works on the Submission stage, once per person; not a person assigned through "Assign" afterwards<br>• On a preprint server: nobody [OPS3](#ops3) <sup>l</sup> <sup>td12</sup> |

## Fields & validation

**The "Assign Participant" window** (Rule 3). Everything above the two boxes
sits under the heading "Locate a User". A note "Required fields are marked
with an asterisk: *" closes the form, though no field carries an asterisk.
<sup>d</sup> <sup>e</sup> <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| The role list (an unlabelled drop-down, first under "Locate a User") | yes, preselected | The roles offered on this stage, by permission level (the table below). The first listed is preselected: always a role of the highest level offered, and on a stage whose highest level holds two roles either of them. Choosing another role hides both boxes (Rule 4c) [A9](#a9); the list of people follows the new role only after "Search" (Rule 3) <sup>d</sup> |
| "Search User By Name" | no | Narrows the list of people, on "Search" or Enter, to those of the chosen role whose name, username, email address or affiliation contains the text, in any letter case <sup>d</sup> |
| "Search" | — | Reloads the list of people for the chosen role and name, with nobody chosen in it (Rule 6b) <sup>d</sup> |
| The list of people: a choice button, "Name", "Assignments", "Affiliation", "Reviewing interests" | one person | Everyone holding the chosen role in the journal, minus those already assigned in that role (Rule 3). "Assignments" counts the journal's submissions the person is assigned to or has a review request on that was neither declined nor cancelled, an author's unsubmitted draft and a completed review included; published, scheduled and declined submissions are not counted. Only the choice button chooses a person: pressing the name does nothing. Twenty rows show, with "20 of {total} items" and a "Load more" link under the list; "Load more" shows the rest, and scrolling loads nothing. "OK" with nobody chosen assigns nobody ⚠ [A4](#a4) <sup>d</sup> |
| "Assignment privileges": "This participant is only allowed to recommend an editorial decision and will require an authorised editor to record editorial decisions." | no | Shown once a person is chosen, for an editor role only; ticked at the start when the role itself is set to recommend only (Rule 4) <sup>e</sup> |
| "Permissions": "Allow this person to make changes to the publication, such as the title, abstract, metadata and other publication details. You may wish to revoke this privilege if the submission has received a final check and is ready for publication." | no | Shown once a person is chosen, for every role but the manager-level ones; ticked at the start when the role's "Permit submission metadata edit." is on (Rule 4) <sup>e</sup> |
| "Choose a predefined message to use, or fill out the form below." | no | Opens on a blank entry, followed by the stage's predefined messages (Rule 5a). Choosing one replaces the text of "Message" with the message's text; choosing the blank entry again leaves that text standing <sup>f</sup> <sup>v5</sup> |
| "Message" | no | Rich text. Sent under the subject of the predefined message chosen or, with the list on its blank entry, of the stage's "Discussion (…)" (Rule 5b). The letters ("Assign Editor", on a preprint server "Editor Assigned"; "Request Copyedit", "Ready for Production", "Galleys Complete", "Index Requested", "Index Completed") show the recipient's name as a tag reading "NAME" ("EDITOR" in "Galleys Complete" and "Index Completed"), and {OMP} "Index Requested" also the recipient's username as a tag; the email and the discussion carry the recipient's name and username there when the letter goes out with its entry still chosen (otherwise: Rule 5b). The letters end with the sender's "Signature" (*[User profile](U03-user-profile.md)*), or their full name when none is saved, except the Submission stage's "Assign Editor" and a preprint server's "Editor Assigned" ([A15](#a15)), and {OMP} "Galleys Complete" and "Index Completed", which end with the sender's name <sup>f</sup> <sup>v2</sup> |
| "Cancel", "OK" | — | Rule 6 <sup>d</sup> |

**Roles offered by "Assign"**, install defaults: every role whose stage set
includes the stage, no reviewer role ever (Rule 3). The list gives them by
permission level, as the panel orders its rows (Rule 1). Roles of one
level come in no fixed order among themselves, and may show in another
order the next time the window opens. Below, a semicolon separates two
levels and a comma two roles of one level. <sup>d</sup>

| Stage | Journal | Press | Preprint server |
|-------|---------|-------|-----------------|
| Submission | Journal editor; Section editor, Guest editor; Funding coordinator; Author, Translator | Press editor; Series editor; Funding coordinator; Author, Volume editor, Translator | — <sup>d</sup> |
| Internal Review | — | as Submission | — <sup>d</sup> |
| Review (External Review) | as Submission | as Submission | — <sup>d</sup> |
| Copyediting | Journal editor, Production editor; Section editor, Guest editor; Copyeditor, Marketing and sales coordinator; Author, Translator | Press editor, Production editor; Series editor; Copyeditor, Marketing and sales coordinator; Author, Volume editor, Chapter Author, Translator | — <sup>d</sup> |
| Production | Journal editor, Production editor; Section editor, Guest editor; Designer, Indexer, Layout Editor, Proofreader; Author, Translator | Press editor, Production editor; Series editor; Designer, Indexer, Layout Editor, Proofreader; Author, Volume editor, Chapter Author, Translator | Preprint Server manager; Moderator; Author [OPS1](#ops1) <sup>d</sup> |

**The "Edit Assignment" window** (Rule 8). <sup>h</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Participant" | shown, fixed | "{name} ({role})", the person's name in bold; neither can be changed <sup>h</sup> |
| "Assignment privileges" | no | The recommend-only box of the "Assign" window, ticked as the assignment stands; shown per Rule 8 <sup>h</sup> |
| "Permissions" | no | The metadata box of the "Assign" window, ticked as the assignment stands; shown per Rule 8 <sup>h</sup> |
| "No changes can be made to this participant" | — | Shown under "Participant" in place of both boxes when neither is shown (Rule 8c); "Cancel" and "OK" stay <sup>h</sup> |
| "Cancel", "OK" | — | Rule 8 <sup>h</sup> |

**The "Notify" window** (Rule 11). <sup>j</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Start Discussion" | — | A heading over the sentence "Begin a discussion between yourself and {name}." <sup>j</sup> |
| "Choose a predefined message to use, or fill out the form below." | no | As on the "Assign" window (Rule 5), the blank entry chosen again included; "Notify" from there: Rule 11b <sup>j</sup> |
| "Message" | yes | Rich text. "Notify" with it empty (a box of only spaces is not empty, Rule 5b) keeps the window open, and a warning at the top right of the page reads "Please ensure that you have filled out the message field and included someone other than yourself in the discussion.". The warning goes by itself after about five seconds, and the window itself shows no reason. No discussion is added <sup>td11</sup> |
| "Notify" | — | The window's only button; there is no "Cancel" <sup>j</sup> |

## Rules & state

<a id="panel"></a>
1. **The panel.** In the editorial view every stage entry shows a box
   headed "Participants" in its right-hand column, a stage the submission
   has not reached included
   ([→ the status box](U24-workflow-screen-and-stage-access.md#status-box)).
   The one exception is a press's Internal Review before that stage starts
   {OMP}: its entry has no Participants panel and shows only the line
   "Current Submission Language: {language}" and, under it, a "Status" box
   reading "The Internal Review stage has not yet been initiated.".
   "Assign" sits at the right of the heading for the roles Actors names.
   Below, one row per assignment whose role's stage set includes this stage
   (Rule 2); reviewers are never listed here. A row shows a round badge with
   the person's initials, their full name, under it the role's name as the
   Roles screen spells it ("Section editor", "Journal editor", "Author"),
   and, for a recommend-only assignment, a third line "Only allowed to
   recommend an editorial decision". At the row's right a "More Actions"
   button ("…") opens the row's menu: "Edit", "Notify", "Login As" and
   "Remove", in that order, each only for the roles Actors names. Rows are
   ordered by permission level (manager-level roles first, then Section and
   Guest Editors, then the assistant roles, then Author and the other
   author-level roles) and, within a level, grouped by role. A person
   assigned in two roles has two rows. <sup>a</sup>
<a id="assignment"></a>
2. **One assignment, every stage of its role.** An assignment belongs to
   the submission, not to the stage whose "Assign" made it. It is listed on
   every stage in its role's stage set: a Section Editor assigned from the
   Submission stage is listed on Submission, Review, Copyediting and
   Production, and a Copyeditor assigned from Copyediting is listed on
   Copyediting alone. "Edit" and "Remove" act on the assignment on every
   stage at once. A person holds at most one assignment per role on a
   submission: once assigned in a role they leave that role's list of
   people in "Assign"; assigned again in another role, they get a second
   row. <sup>c</sup>
<a id="assign-window"></a>
3. **The "Assign Participant" window.** "Assign" opens a side panel titled
   "Assign Participant" (Fields). Its role list offers the roles whose
   stage set includes this stage, never a reviewer role, by permission
   level and in no fixed order within a level (the table in Fields).
   As installed, the Journal Manager and Press Manager roles have no stage
   set and so are not offered (what gives them one: Settings, "Stage
   Assignment"); a preprint server's manager role works on Production and
   is offered there [OPS1](#ops1). The list of people shows
   everyone who holds the chosen role in the journal, the role started and
   not ended, except those already assigned to this submission in that
   role (Rule 2). It opens on the first listed role's people. After choosing
   another role, the list, and the person chosen in it, stay the previous
   role's until "Search" is pressed; "OK" then assigns nobody (Rule 6b).
   <sup>d</sup>
<a id="boxes"></a>
4. **The two boxes on "Assign".** Both are hidden until a person is chosen
   in the list. Then: <sup>e</sup>
   - 4a. "Assignment privileges" (the recommend-only limit) appears when
     the chosen role is an editor role. It starts ticked when the role
     itself is set to recommend only on the Roles screen (Settings); at
     install no role is. <sup>e</sup>
   - 4b. "Permissions" (the metadata permission) appears for every role
     but a manager-level one, and starts ticked when the role's "Permit
     submission metadata edit." is on (Settings): at install on for
     Section Editor (and Moderator); off for Guest Editor, the assistant
     roles and, on a journal or press, Author and the other author-level
     roles (Translator; on a press also Volume editor and Chapter Author);
     on for Author on a preprint server. An assignment in a manager-level
     role always carries the permission. <sup>e</sup>
   - 4c. Choosing another role, or pressing "Search", hides both boxes
     again and unticks "Assignment privileges". "Permissions" keeps any
     tick it had: the next person chosen shows it ticked, whatever the new
     role's "Permit submission metadata edit." says, and "OK" saves it
     that way ⚠ [A9](#a9). <sup>e</sup>
   - 4d. Choosing another person in the same list leaves both boxes as
     they stand. <sup>e</sup>
<a id="predefined-messages"></a>
5. **The message.** The message is optional on "Assign". <sup>f</sup>
   - 5a. The list "Choose a predefined message…" opens on a blank entry,
     followed by the stage's predefined messages: the email templates kept
     under the stage's "Discussion (…)" email on "Manage Emails" (Settings;
     the install's set is the table below). Every person who opens the
     window is offered the same ones. Choosing one replaces the text of
     "Message" with the template's text (Fields); the "Discussion (…)"
     templates' text is "Please enter your message.". A template added on
     "Manage Emails" is used as the installed ones are, except for a
     recipient's name in its text (Rule 5b). <sup>f</sup> <sup>v3</sup>
     <sup>v14</sup>
   - 5b. On "OK" a message goes out whenever "Message" is not empty;
     what it sends is in Side effects. One of only spaces counts as filled
     and is sent: a blank email, and a discussion whose first entry is
     blank. With a predefined message chosen it
     goes out under the subject of that template, which for all but "Galleys
     Complete" differs from the name the list shows (the second table
     below); with the list on its blank
     entry, under the subject of the stage's "Discussion (…)", "A message
     regarding {journal name}". <sup>g</sup> <sup>td4</sup> <sup>v4</sup>
     The email always has the recipient's name. The discussion and the
     recipient's Tasks row read "{$recipientName}" in its place when a
     letter is sent with the list back on its blank entry, and when the
     message is one added on "Manage Emails" that holds the name
     ⚠ [A21](#a21). <sup>[f-a21](#fn-a21)</sup>
   - 5c. A press's two review stages, Internal Review and External Review,
     offer the same two messages. <sup>f</sup> <sup>v3</sup>
   - 5d. A preprint server's letter to a new editor is called "Editor
     Assigned", and choosing it fills "Message" as any other does.
     <sup>f</sup> <sup>v3</sup>
   - 5e. "Message" takes a moment to load after the window opens, and the
     list can be used before it has. A predefined message chosen in that
     moment shows its text in "Message" and then loses it, or never shows
     it: once the box has loaded it is empty, the list still showing the
     message chosen ⚠ [A20](#a20). On an ordinary link the box has loaded
     before a person can choose. On Chrome's "Slow 4G" link the moment
     lasts about one second in "Notify" and two in "Assign Participant";
     on "3G", about four and six and a half.
     <sup>[f-a20](#fn-a20)</sup> <sup>v17</sup>

   The lists, in the order shown: <sup>v3</sup>

   | Stage | Journal | Press | Preprint server |
   |-------|---------|-------|-----------------|
   | Submission | "Discussion (Submission)", "Assign Editor" | the same | — <sup>f</sup> |
   | Internal Review | — | "Discussion (Review)", "Assign Editor" | — <sup>f</sup> |
   | Review (External Review) | "Discussion (Review)", "Assign Editor" | the same | — <sup>f</sup> |
   | Copyediting | "Discussion (Copyediting)", "Request Copyedit" | the same | — <sup>f</sup> |
   | Production | "Discussion (Production)", "Assign Editor", "Galleys Complete", "Ready for Production" | "Discussion (Production)", "Assign Editor", "Index Completed", "Index Requested", "Galleys Complete", "Ready for Production" | "Discussion (Production)", "Editor Assigned" <sup>f</sup> |

   The subject each goes out under: <sup>v4</sup>

   | Predefined message | Subject of its email and discussion |
   |--------------------|-------------------------------------|
   | "Discussion (…)", every stage | "A message regarding {journal name}" <sup>g</sup> |
   | "Assign Editor", every stage | "You have been assigned as an editor on a submission to {journal name}" <sup>g</sup> |
   | "Editor Assigned" {OPS} | "You have been assigned as a moderator on a submission to {server name}" <sup>g</sup> |
   | "Request Copyedit" | "Submission {number} is ready to be copyedited for {journal initials}" <sup>g</sup> |
   | "Ready for Production" | "Submission {number} is ready for production at {journal initials}" <sup>g</sup> |
   | "Galleys Complete" | "Galleys Complete" <sup>g</sup> |
   | "Index Requested" {OMP} | "Request Index" <sup>g</sup> |
   | "Index Completed" {OMP} | "Index Galleys Complete" <sup>g</sup> |

   {journal initials} is blank when the journal has none set: the subject
   then ends on "for" or "at". <sup>v4</sup>
6. **"OK" and "Cancel" on "Assign".** <sup>d</sup>
   - 6a. With a person chosen, "OK" saves the assignment with the boxes as
     ticked, closes the window and refreshes the panel, which lists the new
     row (Rule 2); a notice at the top right of the page reads "User added
     as a stage participant.". <sup>k</sup> <sup>td1</sup>
   - 6b. With nobody chosen, or with a person chosen under the previous
     role (Rule 3), "OK" shows the form again on the first role and its
     people, assigns nobody and gives no reason [A4](#a4). Nobody is chosen
     either once "Search" has been pressed after the choice: it drops the
     person. <sup>td5</sup> <sup>v6</sup>
   - 6c. "Cancel" closes the window with nobody assigned and never asks.
     The window's close control ("<") and Escape always ask first, even
     when nothing was changed, in a box reading "The data on this form has
     changed. Do you wish to continue without saving?": "OK" closes the
     window, "Cancel" keeps it as it was. While the caret is in "Message",
     Escape does nothing. Leaving the page while the window is open
     (another address, a reload) raises the browser's leave-page box, also
     when nothing was changed. Nothing is saved either way. Once "Cancel"
     has closed the window, leaving the page asks nothing, unless the
     role list or "Search User By Name" was changed in the window and
     "Search" was not pressed after it ⚠ [A18](#a18). Then the next leave
     (a reload, a link, the browser's back button, closing the tab) raises
     the leave-page box, also after a refused "OK" (Rule 6b); accepted on a
     reload, a second reload asks nothing. <sup>d</sup> <sup>td2</sup> <sup>v6</sup>
<a id="anonymous-reviewer"></a>
7. **Choosing someone who reviews anonymously** {OJS OMP}. A person with
   a review request on this submission appears in the list only through
   another role they hold, since no reviewer role is offered (Rule 3).
   While the submission sits in a review stage, choosing such a person
   whose request is not declined and whose review type is "Anonymous
   Reviewer/Anonymous Author" or "Anonymous Reviewer/Disclosed Author"
   shows nothing, and "OK" assigns them ⚠ [A11](#a11). <sup>n</sup>
<a id="edit-window"></a>
8. **"Edit Assignment".** The row menu's "Edit" opens a side panel titled
   "Edit Assignment" showing the participant and the role (Fields), no
   message, and the boxes, ticked as the assignment stands: <sup>h</sup>
   - 8a. "Assignment privileges" when the row's role is an editor role,
     unless the row is the editing person's own as Section Editor or Guest
     Editor, or the person editing is a recommending editor on this stage;
     <sup>h</sup>
   - 8b. "Permissions" when the row's role is not manager-level, unless the
     row is the editing person's own as Section Editor or Guest Editor;
     <sup>h</sup>
   - 8c. neither box: the sentence "No changes can be made to this
     participant" in their place, under "Participant". With "Edit" offered
     as Actors says, two people get this: a recommending editor on the
     stage who opens a manager-level row, their own included; and a
     Journal Manager, Editor or Production editor who opens their own row
     as Section Editor, recommending or not. "OK" there still closes the
     window with "The stage assignment has been changed."
     ⚠ [A12](#a12). <sup>h</sup> <sup>v15</sup>
   - 8d. "OK" saves the boxes, closes the window and refreshes the panel,
     where the row gains or loses "Only allowed to recommend an editorial
     decision"; a notice at the top right of the page reads "The stage
     assignment has been changed.". <sup>k</sup> <sup>td1</sup>
   - 8e. A Section Editor's or Guest Editor's "OK" saves nothing: the
     window shows its form again with the boxes as they were before
     [A1](#a1). <sup>td3</sup> <sup>v15</sup>
   - 8f. "Cancel" closes the window and saves nothing, without asking,
     whatever was changed. After a change, the window's close control and
     Escape ask "The data on this form has changed. Do you wish to continue
     without saving?": "Cancel" keeps the window open, "OK" closes it and
     leaves the workflow open. Reloading the page after a change raises the
     browser's leave-page box. With nothing changed, the close control and
     Escape close the window at once. Nothing is saved in any of these
     ways. <sup>d</sup> <sup>h</sup> <sup>v15</sup>
<a id="recommend-only"></a>
9. **What the two limits do.** The recommend-only limit makes the
   participant a recommending editor on every stage their role covers: on
   a review stage they record a recommendation instead of a decision, and
   only while a deciding editor is also assigned
   ([→ recording a recommendation](U34-editorial-decision-recording.md#recommendation),
   [→ the deciding editor's view](U26-review-stage-and-rounds.md#recommendations));
   what it leaves on the other stages is each stage's own rule. It limits
   whoever holds it, an Editor's assignment included. <sup>p</sup>
   <sup>td9</sup> The metadata permission is one of the ways past the
   publication pages' edit gate
   ([→ the edit gate](U40-publication-metadata.md#edit-gate)). <sup>e</sup>
<a id="remove"></a>
10. **"Remove".** The row menu's "Remove" (in red) opens a dialog titled
    "Remove Participant" reading "You are about to remove this participant
    from all stages." with "OK" (in red) and "Cancel". "Cancel" changes
    nothing. "OK" deletes the assignment on every stage (Rule 2) and
    refreshes the panel; the person's other assignments stay. A Section
    Editor may remove their own row. When no other assignment lets them
    in, an "Error" window reading "The current role does not have access to
    this operation." follows at once, and again whenever they open the
    submission
    ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)).
    A person in a manager-level role may remove their own row too and keeps
    their access to the submission. <sup>i</sup> <sup>td10</sup>
    <sup>v7</sup>
<a id="notify"></a>
11. **"Notify".** The row menu's "Notify" opens a side panel titled
    "Notify" (Fields) addressed to that row's person. <sup>j</sup>
    - 11a. "Notify" with a predefined message chosen and "Message" filled
      sends the message as Side effects describe and closes the window,
      and a notice at the top right of the page reads "Notification sent
      to users.". <sup>j</sup> On a preprint server the notice nearly
      always shows instead in a box headed "Notification" at the top of the
      Production entry, above "Discussions", and nothing at the top right;
      now and then it shows at the top right and no box is left
      ⚠ [OPS4](#ops4). <sup>[f-ops4](#fn-ops4)</sup> <sup>v8</sup>
    - 11b. With the list never touched, "Notify" with a message typed
      sends it under the subject of the stage's "Discussion (…)" and closes
      the window as in 11a. Set back to its blank entry after a predefined
      message, the list leaves that message's text in "Message", and
      "Notify" sends what stands there under the same "Discussion (…)"
      subject (the recipient's name in it: Rule 5b). <sup>g</sup>
      <sup>v5</sup>
    - 11c. While the list "Choose a predefined message…" has not been
      touched, the window's close control ("<") closes the window at
      once, a typed message included. Once a predefined message has been
      chosen, even if typed over or set back to the blank entry, the close
      control asks first, as on "Edit Assignment" (Rule 8f): "Cancel" keeps
      the window as filled, "OK" closes it. Nothing is sent either way.
      <sup>j</sup>
    - 11d. Escape does as the close control does (11c), whether or not a
      predefined message has been chosen, and leaves the workflow open;
      while the caret is in "Message" it does nothing. Reloading the page
      with a predefined message chosen raises the browser's leave-page box;
      with only a typed message the page reloads at once and the text is
      gone. After the reload no discussion is added and no email goes out.
      <sup>j</sup> <sup>v5</sup>
    - 11e. "Notify" with "Message" empty sends nothing and leaves the
      window open; the reason shows for a few seconds only (Fields,
      "Message"). A message of only spaces is sent (Rule 5b).
      <sup>td11</sup> <sup>v5</sup>
    - 11f. From one's own row the message goes to oneself, as an email and
      a discussion with no other participant
      ([→ discussions other screens open](U37-tasks-and-discussions.md#other-sources)),
      although the warning for an empty "Message" asks for "someone other
      than yourself". The window then reads "Begin a discussion between
      yourself and {own name}.". <sup>v5</sup>
<a id="auto-email"></a>
12. **The automatic assignment email.** When a submission arrives, the
    editors on it are emailed: those already assigned, an editor submitting
    in that role included (Rule 12c), and those its section (or, on a
    journal or press, its category) assigns automatically (*[Submission wizard](U21-submission-wizard.md)*).
    <sup>l</sup> <sup>td12</sup> <sup>v9</sup>
    - 12a. Every editor then assigned to the submission in an editor role
      that works on the Submission stage gets one email, even when they
      hold two such roles. A Production editor or a Funding
      coordinator on the submission gets none, and neither does a Funding
      coordinator assigned automatically. A Production editor is not
      assigned automatically as installed: the role does not work on the
      Submission stage, so "Editorial Assignments" does not offer it. People
      ticked there in a role that has since lost the Submission stage are
      still assigned, without the email ⚠ [A23](#a23). A preprint server
      sends this email to nobody ⚠ [OPS3](#ops3). <sup>l</sup>
      <sup>td12</sup> <sup>v9</sup>
    - 12b. The email, "You have been assigned as an editor on a submission
      to {journal name}", comes from the journal's contact. It carries a
      link to the submission, its title, authors and abstract, and asks
      the editor to send it for review or decline it ⚠ [OJS1](#ojs1).
      <sup>l</sup> <sup>td12</sup>
    - 12c. An Editor who submits as "Journal editor" ("Press editor") gets
      this email about their own submission. "Submit As" on the wizard's
      start page asks for the role unless they have no other. It offers
      neither a Journal Manager nor a Production editor their role. It
      offers "Section editor" ("Series editor"), which "Begin Submission"
      refuses: "You are not allowed to submit in this user role."
      ([Submission wizard A14](U21-submission-wizard.md#a14)).
      <sup>td12</sup> <sup>v9</sup>
    - 12d. A person who opted out on their Notifications tab
      (Settings) gets none. Unticking "Enable these types of
      notifications." on the same row does not stop it
      ([Notifications center A20](U05-notifications-center-and-email-preferences.md#a20)).
      <sup>l</sup> <sup>td12</sup> <sup>v9</sup>
    - 12e. An automatic assignment carries its role's recommend-only
      setting and metadata default (Rule 4): an editor assigned in a role
      set to recommend only is a recommending editor from the start, their
      row reading "Only allowed to recommend an editorial decision".
      <sup>l</sup> <sup>v10</sup>
<a id="disabled"></a>
13. **A disabled or removed person, and an ended role.** An assignment
    stays when the person's account is disabled (Settings › Users & Roles ›
    "Disable User") or when they are removed from the journal ("Remove
    User" there), until an editor removes it. The panel then leaves their
    row out on every stage of the assignment, so nothing offers "Edit",
    "Notify" or "Remove" for it ⚠ [A19](#a19). Once the account is enabled
    again, or the role given back, the row is back as it was. "Assign" does
    not offer a disabled person in any role. The discussions they are in
    keep naming them
    ([→ disabled participants](U37-tasks-and-discussions.md#disabled-participants)).
    <sup>[f-a19](#fn-a19)</sup> <sup>v16</sup>
    - 13a. Ending only the role the person is assigned in ("Remove Role" on
      their "Edit" page), while they keep another, leaves the row on the
      panel with "Edit", "Notify", "Login As" and "Remove", although the
      person no longer reaches the submission. "Remove Role" refuses a
      person's only role: "You cannot remove the role. At least one role
      must be assigned to the user." <sup>v16</sup>

## Side effects

- **On "Assign" ("OK").** The Activity Log gains "{name} ({username}) was
  assigned to this submission as a {role}.", its "User" column showing
  the assigned person, not the one who assigned ⚠ [A14](#a14). For an
  assignment in an editor role, the task "A new article has been
  submitted to which an editor needs to be assigned." ("A new
  monograph…" on a press, "A new preprint … to which a moderator needs to
  be assigned." on a preprint server) leaves the Tasks panel of every
  Journal Manager, Editor and Production editor in the journal
  (*[Notifications center](U05-notifications-center-and-email-preferences.md)*,
  Rule 6's roster), and on a journal or press the submission leaves the
  dashboard's "Needs editor" view {OJS OMP}, though its row keeps the
  "Assign Editor" button while the only editor may only recommend
  (*[Submissions dashboard](U23-submissions-dashboard.md#activity)*).
  No email goes out unless a message does (next bullet). <sup>k</sup>
  <sup>v11</sup>
- **On a message sent from "Assign" or "Notify".** Rule 5 says when one is
  sent. <sup>g</sup>
  - The person receives an email from the signed-in sender, its subject the
    one Rule 5's second table gives (with no predefined message chosen, the
    stage's "Discussion (…)" one), its
    body the "Message" text, with the discussion footer and unsubscribe
    link *[Notifications center](U05-notifications-center-and-email-preferences.md)*
    describes. The Submission stage's "Assign Editor" email, and a preprint
    server's "Editor Assigned", end with two footers ⚠ [A15](#a15).
    <sup>v2</sup> <sup>v4</sup>
  - When the mail server cannot be reached the email is lost and the sender
    is not told: "Notify" and "OK" end as they do when it is sent, and the
    discussion and the Tasks row are there. The Activity Log has the same
    "An email has been sent" line as for one that left ⚠ [A22](#a22).
    <sup>v12</sup>
  - The email and the Tasks row below follow the "Enable these types of
    notifications." box on the "Discussion added." row of the person's
    Notifications tab: with it unticked neither comes, though the
    discussion still opens and the sender still sees "Notification sent
    to users.". The row's "Do not send me an email for these types of
    notifications." box is ignored: the email still arrives ⚠ [A16](#a16).
    <sup>td7</sup>
  - A discussion named with the email's subject opens on the stage's
    discussions list ("Pre-Review Discussions", "Review Discussions",
    "Copyediting Discussions", "Production Discussions"; "Discussions" on a
    preprint server), with the person and the sender as its participants,
    the message as its first entry and the sender's username under "From".
    The list shows it once the stage is opened again (another entry of the
    workflow menu pressed, then the stage's own) or the page is loaded
    again
    ([→ discussions other screens open](U37-tasks-and-discussions.md#other-sources)).
    <sup>v4</sup>
  - The person's Tasks panel gains "{sender} started a discussion:
    {subject}: {message}". <sup>v4</sup>
  - "Request Copyedit", "Ready for Production" and "Index Requested" also
    give the person a task of their own
    (*[Copyediting stage](U32-copyediting-stage.md)*,
    *[Production stage](U33-production-stage.md)*); "Assign Editor" ("Editor
    Assigned" on a preprint server) gives
    none, on any stage ⚠ [A6](#a6), and neither do "Galleys Complete" and
    {OMP} "Index Completed". <sup>td6</sup>
  - On Copyediting, and on a journal's Production, the message's discussion
    moves the stage's notice box on, from telling the editor to assign
    someone to awaiting their work
    ([→ Copyediting notices](U32-copyediting-stage.md#notices),
    [→ Production notices](U33-production-stage.md#notices)). An
    assignment without a message leaves the notice telling the editor to
    assign someone, a finding those stages record
    ([Copyediting's](U32-copyediting-stage.md#a3),
    [Production's](U33-production-stage.md#ojs1)).
  - The Activity Log gains "Notification sent to users." under the
    sender's name and, unless the person has switched the notification off
    ("Enable these types of notifications." above), "An email has been
    sent: {subject}" with a "View Email" link. An "OK" with
    "Message" empty adds neither.
    <sup>td7</sup> <sup>v4</sup>
- **On "Edit" ("OK").** No email. The Activity Log gains the same
  "{name} ({username}) was assigned to this submission as a {role}." line
  as a new assignment ⚠ [A7](#a7), its "User" column showing the edited
  person [A14](#a14). <sup>k</sup> <sup>td8</sup>
- **On "Remove" ("OK").** No email and no notice. The Activity Log gains a
  line with the name in quotation marks, "{name}" ({username}) is removed
  as a {role}.; its "User" column shows the removed person [A14](#a14). On
  Copyediting, and on a journal's Production, the notice box stays as it
  was ("Awaiting Copyedits."; "Awaiting Galleys.") while any discussion
  remains on the stage
  ([→ Copyediting notices](U32-copyediting-stage.md#notices),
  [→ Production notices](U33-production-stage.md#notices)). On a journal or
  press, removing the last editor of a submission on the Submission stage
  or on Review puts it back in the dashboard's "Needs editor" view, with
  its "Assign Editor" button on the Submission stage only {OJS OMP}. A
  submission left with
  an editor who may only recommend does not go back
  (*[Submissions dashboard](U23-submissions-dashboard.md#activity)*).
  <sup>i</sup> <sup>v7</sup>
- **On an automatic assignment.** The email of Rule 12, once per editor
  (never on a preprint server, [OPS3](#ops3)), each logged in the Activity
  Log as "An email has been sent: You have been assigned as an editor on a
  submission to {journal name}". <sup>l</sup> <sup>td12</sup>

## Settings that modify behavior

- **A role's "Stage Assignment" boxes** (Settings › Users & Roles › Roles,
  the role's "Edit"; *Roles configuration*). Install defaults: the Roles
  table of Fields follows from them; the Journal Manager and Press Manager
  roles have none, the Preprint Server manager has Production. Each ticked
  stage lists the role's assignments there (Rule 2) and offers the role in
  that stage's "Assign" (Rule 3); unticking a stage takes both away there.
  The form does not untick a role's last stage
  ([Copyediting stage A10](U32-copyediting-stage.md#a10)); the box on the
  role's row in the list does. The form shows no stage boxes for the
  manager-level roles and Reader. On a journal or press, "OK" on a
  manager-level role's form stores every stage for the role, even with
  nothing changed: the role, "Journal manager" ("Press manager") included,
  is then offered by "Assign" on every stage, its assignments are listed on
  every stage, and an assigned Production editor opens every stage
  ([A8](#a8)).
  <sup>d</sup> <sup>m</sup> <sup>v13</sup>
- **A role's "This role is only allowed to recommend a review decision and
  will require an authorised editor to record a final decision."** (the
  same form, under "Role Options"; on every role's form, but it can be
  ticked only on a manager-level role's, the Journal Manager's included,
  and on a Section Editor's or Guest Editor's). Off for
  every role at install. On: the "Assign" window's "Assignment privileges"
  box starts ticked for that role (Rule 4a), and an automatic assignment in
  that role is recommend-only (Rule 12e).
  Assignments made before are left as they are. <sup>m</sup>
  <sup>v10</sup> <sup>v13</sup>
- **A role's "Permit submission metadata edit."** (the same form). At
  install: on for Editor, Production editor and Section Editor (Moderator),
  off for Guest Editor, the assistant roles and, on a journal or press,
  Author and the other author-level roles (Translator; on a press also
  Volume editor and Chapter Author), on for Author on a preprint server;
  always on for the manager-level roles. The "Permissions" box starts from
  it (Rule 4b), and changing it rewrites the permission of every existing assignment in that
  role, on every submission of the journal. <sup>m</sup>
- **The stage's predefined messages** are email templates on the "Manage
  Emails" page (Settings › Workflow › "Emails", the link "Add and edit
  templates"). Each stage's "Discussion (…)" email there holds that stage's
  list (Rule 5a; the install's set is the table there): "Add Template" adds
  a message, "Edit" changes one's name, subject and text, and "Remove"
  takes one out, the install's own letters included. The stage's
  "Discussion (…)" message cannot be removed, only edited and, once
  changed, "Reset"; its subject is the one a message goes out under with
  the list on its blank entry (Rule 5b). No setting limits a message to
  some roles
  (*[Tasks & discussions](U37-tasks-and-discussions.md#templates-in-window)*).
  <sup>f</sup> <sup>g</sup> <sup>v14</sup>
- **The email "Editor Assigned (Auto)"** ("Moderator Assigned (Auto)" on a
  preprint server; Settings › Workflow › Emails, *Emails management*): the
  subject and body of Rule 12's email. A preprint server lists it and lets
  it be edited but never sends it [OPS3](#ops3). <sup>l</sup> <sup>td12</sup>
- **The editors a section or category receives automatically** (the
  "Editorial Assignments" boxes of a section's or category's form,
  *[Sections](U17-sections.md#editorial-assignments)*): who is assigned on
  submission. Those in an editor role that works on the Submission stage
  get Rule 12's email. The list also offers Funding coordinators {OJS OMP},
  who are assigned but not emailed. A preprint server's category offers
  nobody ([Categories OPS1](U16-categories.md#ops1)).
  <sup>l</sup> <sup>td12</sup> <sup>v9</sup>
- **"Do not send me an email…" on the person's Notifications tab**
  (*[Notifications center](U05-notifications-center-and-email-preferences.md)*),
  on the row "A new article, "Title," has been submitted." under
  "Submission Events"; on a press the row reads "A new monograph, "Title,"
  has been submitted.", on a preprint server "A new preprint , "Title", has
  been submitted." (the stray space is
  [that tab's finding](U05-notifications-center-and-email-preferences.md#ops2)).
  Unticked at install; ticked, Rule 12's email is not sent to that person.
  The row's other box, "Enable these types of notifications.", does not
  stop it (Rule 12d).
  <sup>l</sup> <sup>td12</sup>

## Cross-feature interactions

- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)*:
  what an assignment lets a person open, the author's view without this
  panel, and the Participants column on a stage not yet reached. This spec
  owns only who is assigned.
- *[Submissions dashboard](U23-submissions-dashboard.md#activity)*: the
  "Assign Editor" button that opens this spec's "Assign Participant"
  window, and the "Needs editor" view an editor assignment ends {OJS OMP}.
- *[Submission wizard](U21-submission-wizard.md)*: the automatic assignment
  on submission; this spec owns the email it sends.
- *[Sections](U17-sections.md#editorial-assignments)* and
  *[Categories](U16-categories.md)*: the windows whose "Editorial
  Assignments" name the people assigned automatically.
- *[Editorial decision recording](U34-editorial-decision-recording.md#recommendation)*
  and *[Review stage & rounds](U26-review-stage-and-rounds.md#recommendations)*:
  what a recommending editor does and what the deciding editor sees; this
  spec owns the limit's box. *[Submission stage](U25-submission-stage.md#a2)*,
  *[Copyediting stage](U32-copyediting-stage.md)* and
  *[Production stage](U33-production-stage.md)* say what a recommending
  editor is offered on those stages.
- *[Copyediting stage](U32-copyediting-stage.md)* and
  *[Production stage](U33-production-stage.md)*: the notice boxes that tell
  an assigned editor to use "Assign" (Copyediting on a journal and a press;
  Production on a journal only), and the tasks "Request Copyedit", "Ready
  for Production" and "Index Requested" raise.
- *[Publication metadata](U40-publication-metadata.md#edit-gate)*: what the
  metadata permission allows.
- *[Login & sessions](U01-login-and-sessions.md#who-may-impersonate)*:
  "Login As" and "Logout as {name}" on this panel.
- *[Notifications center](U05-notifications-center-and-email-preferences.md)*:
  the "Discussion added." and "needs an editor" rows, the discussion
  email's footer, and the opt-out box of Rule 12.
- *[Tasks & discussions](U37-tasks-and-discussions.md#other-sources)*: the
  discussions a message opens, and the "Manage Emails" templates that supply
  the predefined messages.
- [Roles configuration](U54-roles-configuration.md): the stage sets and the
  two role options of Settings.
- [Submission activity log & notes](U38-submission-activity-log-and-notes.md):
  the screen the log lines land on.

## Canonical scenarios

Every scenario runs on a scratch journal with throwaway accounts, since
each reads a mailbox or a notice, needs a role the ready accounts lack or
changes a role's options. The accounts, their passwords, the mail catcher
and the tooling recipe are in the footnote. <sup>s</sup>

1. **Assign a Section Editor with "Assign Editor"** {OJS OMP}

   Given: Editor, on a scratch journal, on the Submission stage of a
   submission with no editor assigned, the journal holding two Section
   Editors and a Journal Manager.

   - **The "Assign Participant" window**: on the "Participants" panel,
     which lists the Author's row, press "Assign": a side panel titled
     "Assign Participant" opens; under "Locate a User" the role list offers
     "Journal editor" first, then "Section editor" and "Guest editor" in
     either order, then "Funding coordinator", then "Author" and
     "Translator" in either order, with "Journal editor" preselected and no
     "Journal manager" and no reviewer role (on a press: "Press editor",
     then "Series editor", then "Funding coordinator", then "Author",
     "Volume editor" and "Translator" in any order); neither "Assignment
     privileges" nor "Permissions" shows (Rules 3, 4; Fields).
   - **Another role and "Search"**: choose "Section editor": the list of
     people stays as it was; press "Search": the list shows the two Section
     Editors (Rule 3).
   - **The two boxes**: choose the first Section Editor: "Assignment
     privileges" appears unticked and "Permissions" appears ticked (Rules
     4a, 4b).
   - **Another person, same role**: tick "Assignment privileges", untick
     "Permissions" and choose the second Section Editor: "Assignment
     privileges" stays ticked and "Permissions" unticked; choose the first
     Section Editor again, untick "Assignment privileges" and tick
     "Permissions" (Rule 4d).
   - **The predefined message**: "Choose a predefined message to use, or
     fill out the form below." opens on a blank entry followed by
     "Discussion (Submission)" and "Assign Editor"; choose "Assign Editor":
     "Message" fills with the letter, the recipient's name shown as a tag
     reading "NAME" (Rule 5a; Fields "Message").
   - **"OK"**: press it: the window closes, a notice at the top right of
     the page reads "User added as a stage participant.", and the panel
     lists a new row above the Author's: a round badge with the Section
     Editor's initials, their full name, and "Section editor" under it
     (Rules 1, 6a).
   - **The other stages**: select "Review", "Copyediting" and "Production"
     in the workflow menu in turn: each entry's "Participants" panel lists
     the Section Editor's row; on a press "Internal Review" has no
     "Participants" panel and shows only the line "Current Submission
     Language: English" and a "Status" box reading "The Internal Review
     stage has not yet been initiated." {OMP} (Rules 1, 2).
   - **The Section Editor's mailbox**: holds an email from the Editor with
     the subject "You have been assigned as an editor on a submission to
     {journal name}", its body the letter with the Section Editor's name
     where "NAME" stood, and the discussion footer with its unsubscribe
     link [A15](#a15) (Rule 5, the subjects; Side effects).
   - **The discussion**: select "Submission" in the workflow menu, without
     loading the page again: the stage's discussions list ("Pre-Review
     Discussions") shows a discussion "You have been assigned as an editor
     on a submission to {journal name}"; open it: its participants are the
     Section Editor and the Editor, and its first entry is the message (Side
     effects).
   - **The Section Editor's Tasks panel**: Section Editor: sign in and open
     the header's Tasks panel: it lists "{sender} started a discussion: You
     have been assigned as an editor on a submission to {journal name}:
     {message}" [A6](#a6) (Side effects).
   - **The Journal Manager's Tasks panel and dashboard**: Journal Manager:
     sign in and open the header's Tasks panel: it no longer lists "A new
     article has been submitted to which an editor needs to be assigned.";
     the dashboard's "Needs editor" view no longer lists the submission
     (Side effects).
   - **The Activity Log**: Editor: press "Activity Log" in the workflow's
     header: the log holds "{name} ({username}) was assigned to this
     submission as a Section editor." [A14](#a14), "Notification sent to
     users." under the Editor's name, and "An email has been sent: You have
     been assigned as an editor on a submission to {journal name}" with a
     "View Email" link (Side effects).
   - **"Assign" again**: press "Assign", choose "Section editor" and press
     "Search": the list shows the second Section Editor and not the first
     (Rule 2).
   - **"Cancel" and the close control**: choose the second Section Editor
     and press "Cancel": the window closes without a question; press
     "Assign" and then the window's close control ("<"): a box asks "The
     data on this form has changed. Do you wish to continue without
     saving?"; press the box's "Cancel": the window stays; press "<" again
     and the box's "OK": the window closes; press "Assign" and reload the
     page: the browser's leave-page box appears; confirm the reload; after
     each, the panel lists one Section editor row only (Rule 6c).
   - **Escape**: press "Assign", click into "Message" and press Escape:
     nothing happens and the window stays; press the window's title and
     then Escape: a box asks "The data on this form has changed. Do you wish
     to continue without saving?"; press the box's "OK": the window closes,
     and the panel lists one Section editor row only (Rule 6c).
   - **Control**: before "OK", the Journal Manager's Tasks panel listed "A
     new article has been submitted to which an editor needs to be
     assigned." and the "Needs editor" view listed the submission (Side
     effects).

   A preprint server has no Submission stage; scenario 9 is its analogue.

2. **A Section Editor assigns a Copyeditor with "Request Copyedit"** {OJS OMP}

   Given: Section Editor with no "Signature" saved in their profile, on a
   scratch journal with its initials set, assigned to a submission at
   Copyediting (on a press, one that has been through Internal Review and
   External Review), the journal holding twenty-one Copyeditors, none of
   them assigned to it, the first of whom alone has the affiliation "Harbour
   University".

   - **The role list at Copyediting**: on the Copyediting entry's
     "Participants" panel press "Assign": the role list offers "Journal
     editor" and "Production editor", then "Section editor" and "Guest
     editor", then "Copyeditor" and "Marketing and sales coordinator", then
     "Author" and "Translator", each pair in either order, one of the first
     pair preselected (on a press: "Press editor" and "Production editor"
     in either order, then "Series editor", then "Copyeditor" and
     "Marketing and sales coordinator" in either order, then "Author",
     "Volume editor", "Chapter Author" and "Translator" in any order)
     (Rule 3; Fields).
   - **"Copyeditor" and "Search"**: choose "Copyeditor": the list of people
     stays as it was; press "Search": twenty rows
     show, with "20 of 21 items" and a "Load more" link under the list;
     scroll to the list's end: no further row loads; press "Load more": the
     list shows all twenty-one Copyeditors (Rule 3; Fields).
   - **"Search User By Name"**: type the first Copyeditor's username and
     press "Search": the list shows that person alone; it does the same for
     their email address typed instead, and for "harbour university", their
     affiliation in small letters (Fields).
   - **The box**: choose the first Copyeditor: "Permissions" appears
     unticked, and "Assignment privileges" does not appear (Rules 4a, 4b).
   - **"Request Copyedit"**: the predefined messages are "Discussion
     (Copyediting)" and "Request Copyedit"; choose "Request Copyedit":
     "Message" fills with the letter, the recipient's name shown as the tag
     "NAME"; press "OK": the notice "User added as a stage participant."
     shows at the top right of the page, and the panel lists the
     Copyeditor's row with "Copyeditor" under the name (Rules 5a, 6a;
     Fields "Message").
   - **The Production entry**: select "Production" in the workflow menu:
     its "Participants" panel lists no Copyeditor row (Rule 2).
   - **The review stages' messages** {OMP}: select "Internal Review" in the
     workflow menu and press "Assign": the predefined messages are
     "Discussion (Review)" and "Assign Editor"; press "Cancel", select
     "External Review" and press "Assign": they are the same two; press
     "Cancel" (Rules 5a, 5c).
   - **The Copyeditor's mailbox**: holds an email from the Section Editor
     with the subject "Submission {number} is ready to be copyedited for
     {journal initials}", its body the letter with the Copyeditor's name
     where "NAME" stood, ending with the Section Editor's full name above
     the discussion footer (Rule 5, the subjects; Fields "Message"; Side
     effects).
   - **The Copyeditor's screen**: Copyeditor: sign in and open the
     submission at "Copyediting": the "Participants" panel has no "Assign",
     and each row's "More Actions" menu offers "Notify" and nothing else;
     the header's Tasks panel lists "{sender} started a discussion:
     Submission {number} is ready to be copyedited for {journal initials}:
     {message}" (Actors rows "Assign", "Edit", "Remove", "Notify"; Side
     effects).
   - **Control**: the Section Editor's panel shows "Assign" at its heading
     and "Edit" and "Remove" in the Copyeditor's row menu, which the
     Copyeditor's panel never offers (Actors rows "Assign", "Edit",
     "Remove").

   A preprint server has no Copyediting stage and no Copyeditor.

3. **Change an assignment with "Edit"**

   Given: Journal Manager, on a scratch journal, on the Submission stage
   (Production on a preprint server) of a submission with two Section
   Editors assigned, each with the metadata permission and without the
   recommend-only limit.

   - **"Edit Assignment"**: on the "Participants" panel press the first
     Section Editor's "More Actions" button ("…") and choose "Edit": a side
     panel titled "Edit Assignment" shows "Participant" as "{name} (Section
     editor)", the name in bold, "Assignment privileges" unticked,
     "Permissions" ticked, and no message box (Rule 8; Fields "Edit
     Assignment").
   - **Both boxes changed**: tick "Assignment privileges", untick
     "Permissions" and press "OK": the window closes, a notice at the top
     right of the page reads "The stage assignment has been changed.", and
     the row gains a third line, "Only allowed to recommend an editorial
     decision" (Rules 1, 8d).
   - **"Edit" again**: open the same row's "Edit": "Assignment privileges"
     is ticked and "Permissions" unticked; press "Cancel": the window
     closes (Rules 8, 8f).
   - **Escape and a reload with a box changed**: open the same row's "Edit",
     untick "Assignment privileges" and press Escape: a box asks "The data
     on this form has changed. Do you wish to continue without saving?";
     press the box's "Cancel": the window stays; press Escape again and the
     box's "OK": the window closes and the workflow stays open; open the
     row's "Edit" again, untick "Assignment privileges" and reload the page:
     the browser's leave-page box appears; confirm the reload: the row still
     reads "Only allowed to recommend an editorial decision" (Rule 8f).
   - **Another stage** {OJS OMP}: select "Production" in the workflow menu:
     the Section Editor's row there also reads "Only allowed to recommend an
     editorial decision" (Rule 2).
   - **Back to the start**: open the row's "Edit" once more, untick
     "Assignment privileges", tick "Permissions" and press "OK": the notice
     "The stage assignment has been changed." shows and the row loses its
     third line (Rule 8d).
   - **Control**: the second Section Editor's row shows its name and
     "Section editor" and no third line throughout (Rules 1, 2).

4. **What an assigned editor may change on the panel**

   Given: two Section Editors, an Editor (a Preprint Server Manager on a
   preprint server), a Production editor {OJS OMP} and three Journal
   Managers of a scratch journal, with two submissions. On the first, which
   is on Review (External Review on a press, Production on a preprint
   server), the first Section Editor is assigned as a deciding editor, the
   second Section Editor and the Editor are assigned limited to
   recommendations, its Author is assigned and, on a journal or press, the
   second Journal Manager is assigned as its Copyeditor and the third is
   reviewing it. The second, on the Submission stage (Production on a
   preprint server), was submitted by the second Journal Manager as its
   Author, and the first Section Editor is assigned to it. The Production
   editor and the first Journal Manager are assigned to nothing.

   - **The deciding Section Editor**: First Section Editor: sign in and open
     the first submission: "Assign" sits at the panel's heading; the menu of
     their own row offers "Notify" and "Remove" and no "Edit"; the Editor's
     row offers no "Edit"; the second Section Editor's row offers "Edit",
     which opens "Edit Assignment" with "Assignment privileges" ticked and
     "Permissions" ticked; press "Cancel": the window closes without a
     question (Actors rows "Assign", "Edit", "Remove"; Rules 8a, 8b, 8f).
   - **The recommending Section Editor**: Second Section Editor: sign in and
     open the first submission: "Assign" sits at the heading; the deciding
     Section Editor's row offers no "Edit"; the Author's row offers "Edit",
     which opens "Edit Assignment" with "Permissions" and no "Assignment
     privileges"; press "Cancel" (Actors rows "Assign", "Edit"; Rule 8b).
   - **The recommending Editor**: Editor: sign in and open the first
     submission: the deciding Section Editor's row offers "Edit", which
     opens "Edit Assignment" with "Permissions" and no "Assignment
     privileges"; press "Cancel" (Actors row "Set the recommend-only limit";
     Rule 8a).
   - **The Production editor not assigned** {OJS OMP}: Production editor:
     sign in and open the first submission: its "Participants" panel carries
     "Assign" at the heading and "Edit" in every row's menu, the Editor's
     included; select "Submission", "Copyediting" and "Production" in the
     workflow menu: each entry shows the panel with "Assign" (Actors rows
     "See the Participants panel", "Assign", "Edit").
   - **A Journal Manager who is its Copyeditor** {OJS OMP}: Second Journal
     Manager: sign in, open the first submission and select "Submission",
     "Production" and "Copyediting" in the workflow menu: only "Copyediting"
     shows a "Participants" panel; it has no "Assign", and the deciding
     Section Editor's row offers "Notify" and "Login As" and nothing else
     (Actors rows "See the Participants panel", "Assign", "Edit", "Remove").
   - **A Journal Manager who is its Author**: Second Journal Manager: type
     the second submission's address, the one the browser shows while the
     first Journal Manager has it open (the second Journal Manager's own row
     for it on the editorial dashboard has no "View":
     [→ conflict rows, Rule 9a](U23-submissions-dashboard.md#activity)): the
     "Participants" panel shows with no "Assign", and the Section Editor's
     row offers "Notify" and "Login As" and nothing else (Actors rows "See
     the Participants panel", "Assign", "Edit", "Remove").
   - **A Journal Manager who is reviewing it** {OJS OMP}: Third Journal
     Manager: sign in, type the first submission's address, taken the same
     way (their row for it has no "View" either), and select
     "Submission", "Copyediting" and "Production" in the workflow menu:
     neither the stage it opened on nor any of these shows a "Participants"
     panel (Actors row "See the Participants panel").
   - **Control**: first Journal Manager, not assigned: open the first
     submission: the panel has "Assign", and the menus of the deciding
     Section Editor's row and of the Editor's row offer "Edit", the two rows
     on which the deciding Section Editor had none; open the second
     submission: the panel has "Assign", and the Section Editor's row offers
     "Edit" and "Remove" (Actors rows "Assign", "Edit", "Remove").

5. **Remove a participant**

   Given: Journal Manager, on a scratch journal, on the Submission stage
   (Production on a preprint server) of a submission whose only editor is a
   Section Editor who, on a journal or press, is also assigned as
   Copyeditor; and a second submission, on Review (External Review on a
   press, Production on a preprint server), to which an Editor (a second
   Preprint Server Manager on a preprint server) is assigned and, on a
   journal or press, a second Section Editor limited to recommendations.

   - **The dialog**: in the Section Editor's row press "More Actions" and
     choose "Remove", shown in red: a dialog titled "Remove Participant"
     reads "You are about to remove this participant from all stages." with
     "OK" in red and "Cancel"; press "Cancel": the row stays (Rule 10).
   - **"OK"**: choose "Remove" again and press "OK": the Section editor row
     is gone from the panel (Rule 10).
   - **The other stages** {OJS OMP}: select "Review", "Copyediting" and
     "Production" in the workflow menu: no entry lists a Section editor row
     for the person, and "Copyediting" still lists their Copyeditor row
     (Rules 2, 10).
   - **The Activity Log**: press "Activity Log" in the workflow's header:
     the log holds a line with the name in quotation marks, "{name}"
     ({username}) is removed as a Section editor. (Side effects).
   - **The dashboard** {OJS OMP}: the "Needs editor" view lists the
     submission again, with its "Assign Editor" button (Side effects).
   - **An Editor's own row**: Editor (the second Preprint Server Manager on a
     preprint server): sign in, open the second submission, choose "Remove"
     in their own row and press "OK": the row is gone, no "Error" window
     opens, and the submission stays open with "Assign" at the panel's
     heading; load the page again: it opens the same way (Rule 10).
   - **Only a recommending editor left** {OJS OMP}: Journal Manager: the
     "Needs editor" view does not list the second submission, whose only
     editor is now the second Section Editor, limited to recommendations
     (Side effects).
   - **The last editor removed on Review** {OJS OMP}: open the second
     submission, choose "Remove" in the second Section Editor's row and
     press "OK": the "Needs editor" view lists the submission, without an
     "Assign Editor" button (Side effects).
   - **Control**: before "OK", the first submission's panel listed the
     Section editor row and, on a journal or press, the "Needs editor" view
     did not list that submission (Rule 1; Side effects).

6. **Notify a participant**

   Given: Journal Manager, on a scratch journal, on the Submission stage
   (Production on a preprint server) of a submission with two Section
   Editors assigned, the second of whom has unticked "Enable these types of
   notifications." on the "Discussion added." row of their Notifications
   tab, the journal also holding a third Section Editor assigned to nothing
   and a message added under the stage's "Discussion (Submission)" email on
   "Manage Emails" (Settings › Workflow › "Emails" › "Add and edit
   templates"), its name "Reference check", its subject "Citations to check"
   and its text "Please check the citations.".

   - **The "Notify" window**: in the first Section Editor's row press "More
     Actions" and choose "Notify": a side panel titled "Notify" shows the
     heading "Start Discussion" over "Begin a discussion between yourself
     and {name}.", the list "Choose a predefined message to use, or fill out
     the form below.", "Message", and one button, "Notify", with no
     "Cancel" (Rule 11; Fields "Notify").
   - **"Message" empty**: press "Notify": the window stays open, a warning
     at the top right of the page reads "Please ensure that you have filled
     out the message field and included someone other than yourself in the
     discussion.", and the stage's discussions list ("Pre-Review
     Discussions"; "Discussions" on a preprint server) gains no discussion
     (Fields "Notify").
   - **A predefined message**: choose "Discussion (Submission)"
     ("Discussion (Production)" on a preprint server, here and in every
     step below): "Message" reads "Please enter your message." [A20](#a20);
     replace it with "Please check the reference list." and press "Notify":
     the window closes and a notice at the top right of the page reads
     "Notification sent to users."; on a preprint server the notice nearly
     always shows instead, here and in every step below, in a box headed
     "Notification" at the top of the Production entry [OPS4](#ops4)
     (Rules 5a, 11a; Side effects).
   - **The first Section Editor's mailbox**: holds an email from the
     Journal Manager with the subject "A message regarding {journal name}",
     its body "Please check the reference list." followed by the discussion
     footer and its unsubscribe link (Rule 5, the subjects; Side effects).
   - **The discussion**: press "Contributors" in the workflow menu and then
     "Submission" ("Production" on a preprint server), without loading the
     page again, here and before every later look at the list: the stage's
     discussions list shows "A message regarding {journal name}"; open it:
     its participants are the first Section Editor and the Journal Manager,
     and its first entry is "Please check the reference list." (Side
     effects).
   - **The discussion's creator**: back on the stage's discussions list, the
     discussion's row shows the username of the Journal Manager, the sender,
     under "From" (Side effects).
   - **The first Section Editor's Tasks panel**: First Section Editor: sign
     in and open the header's Tasks panel: it lists "{sender} started a
     discussion: A message regarding {journal name}: Please check the
     reference list." (Side effects).
   - **The Activity Log**: Journal Manager: press "Activity Log" in the
     workflow's header: the log holds "Notification sent to users." under
     the Journal Manager's name and "An email has been sent: A message
     regarding {journal name}" with a "View Email" link (Side effects).
   - **"Notify" to the second Section Editor**: send the same message
     through the second Section Editor's row: the window closes with
     "Notification sent to users." and the discussions list shows a second
     "A message regarding {journal name}" (Side effects).
   - **The second Section Editor's mailbox and Tasks panel**: the mailbox
     holds no email "A message regarding {journal name}"; Second Section
     Editor: sign in and open the header's Tasks panel: it lists no row for
     the discussion (Side effects).
   - **The close control**: Journal Manager: open the submission's
     Submission stage (Production on a preprint server); in the first
     Section Editor's row choose "Notify", type "Draft note." in "Message",
     leaving the list "Choose a predefined message…" untouched, and press
     the window's close control ("<"): the window closes at once, without a
     question; choose "Notify" in the same row again, choose "Discussion
     (Submission)" and press "<": a box asks "The data on this form has
     changed. Do you wish to continue without saving?"; press the box's
     "Cancel": the window stays, "Message" still reading "Please enter your
     message."; press "<" again and the box's "OK": the window closes; the
     stage's discussions list gains no discussion and the first Section
     Editor's mailbox holds no new email (Rule 11c).
   - **Escape and a reload, a predefined message chosen**: choose "Notify"
     in the first Section Editor's row, choose "Discussion (Submission)" and
     press Escape: the same box asks "The data on this form has changed. Do
     you wish to continue without saving?"; press its "OK": the "Notify"
     window closes and the workflow stays open; choose "Notify" in that row
     again, choose "Discussion (Submission)" and reload the page: the
     browser's leave-page box appears; confirm the reload: the stage's
     discussions list gains no discussion and the first Section Editor's
     mailbox holds no new email (Rule 11d).
   - **Escape and a reload, only a typed message**: choose "Notify" in the
     first Section Editor's row, type "Draft note." in "Message" and press
     Escape with the caret still in the box: nothing happens, the window
     stays and "Message" still reads "Draft note."; reload the page: it loads
     again at once, with no leave-page box; the stage's discussions list
     gains no discussion and the first Section Editor's mailbox holds no new
     email (Rule 11d).
   - **Back to the blank entry**: choose "Notify" in the first Section
     Editor's row and choose "Discussion (Submission)": "Message" reads
     "Please enter your message."; choose the list's blank entry again:
     "Message" still reads "Please enter your message."; replace it with
     "Please confirm the funding statement." and press "Notify": the window
     closes with "Notification sent to users."; the first Section Editor's
     mailbox holds a second email from the Journal Manager with the subject
     "A message regarding {journal name}", its body "Please confirm the
     funding statement."; the stage's discussions list shows a third "A
     message regarding {journal name}" (Rule 11b; Side effects).
   - **The message added on "Manage Emails"**: choose "Notify" in the first
     Section Editor's row: the list "Choose a predefined message…" offers
     "Reference check"; choose it: "Message" reads "Please check the
     citations."; press "Notify": the window closes with "Notification sent
     to users."; the first Section Editor's mailbox holds an email from the
     Journal Manager with the subject "Citations to check", its body "Please
     check the citations."; the stage's discussions list shows a discussion
     "Citations to check" (Rules 5a, 5b; Settings bullet 4; Side effects).
   - **"Assign" cancelled, then a reload**: press "Assign", choose
     "Section editor" ("Series editor" on a press, "Moderator" on a
     preprint server, here and in the next bullet), press "Search", choose
     the third Section Editor and press "Cancel": the window closes without
     a question; reload the page: no leave-page box appears, and the
     "Participants" panel lists no row for the third Section Editor (Rule
     6c).
   - **"Assign" with a typed message**: press "Assign", choose "Section
     editor", press "Search", choose the third Section Editor, leave the
     list "Choose a predefined message…" on its blank entry, type "Please
     take over the reference checks." in "Message" and press "OK": the
     window closes, a notice at the top right of the page reads "User added
     as a stage participant.", and the panel lists the third Section
     Editor's row; the third Section Editor's mailbox holds an email from
     the Journal Manager with the subject "A message regarding {journal
     name}", its body "Please take over the reference checks."; the stage's
     discussions list shows a fourth "A message regarding {journal name}"
     (Rules 5b, 6a; Side effects).
   - **A message of only spaces**: choose "Notify" in the first Section
     Editor's row, type three spaces in "Message" and press "Notify": the
     window closes with "Notification sent to users."; the first Section
     Editor's mailbox holds a third email "A message regarding {journal
     name}", with no message text in it; the stage's discussions list shows
     a fifth "A message regarding {journal name}", whose first entry is
     blank (Rules 5b, 11e).
   - **"Notify" on one's own row**: First Section Editor: open the
     submission's Submission stage (Production on a preprint server) and
     choose "Notify" in their own row: the window reads "Begin a discussion
     between yourself and {own name}.", and the list "Choose a predefined
     message…" offers "Reference check", as it did to the Journal Manager;
     type "Compare the two reference lists." in "Message" and press "Notify":
     the window closes with "Notification sent to users."; their mailbox
     holds an email from themselves with the subject "A message regarding
     {journal name}", its body "Compare the two reference lists."; the
     discussion that opens with that message has the first Section Editor as
     its only participant (Rules 5a, 11f).
   - **Control**: the first Section Editor's email, sent the same way,
     reached their mailbox, so the second one's empty mailbox is not a slow
     delivery (Side effects).

7. **A role's options: recommend only, and no metadata permission**

   Given: Journal Manager, on a scratch journal whose roles keep their
   install options, on the Submission stage (Production on a preprint
   server) of two submissions that each have a Section Editor assigned, the
   second one's also holding the Reader role; a third Section Editor and an
   Editor (a second Preprint Server Manager on a preprint server) assigned
   to neither; a fourth Section Editor ticked under "Editorial Assignments"
   of the journal's second section, "Reviews"; and an Author with an
   unsubmitted draft in "Reviews".

   - **An assignment before the change**: on the first submission open the
     Section Editor's "Edit": "Assignment privileges" is unticked and
     "Permissions" ticked; press "Cancel" (Rule 8).
   - **The Role Options**: open Settings › Users & Roles › Roles and the
     "Section editor" role's "Edit"; under "Role Options" tick "This role
     is only allowed to recommend a review decision and will require an
     authorised editor to record a final decision.", untick "Permit
     submission metadata edit." and save the form (Settings bullets 2, 3).
   - **The existing assignments**: on each submission open the Section
     Editor's "Edit": "Permissions" is unticked and "Assignment privileges"
     still unticked; press "Cancel"; neither row reads "Only allowed to
     recommend an editorial decision" (Settings bullets 2, 3).
   - **A new assignment**: on the first submission press "Assign", choose
     "Section editor", press "Search" and choose the third Section Editor:
     "Assignment privileges" appears ticked and "Permissions" appears
     unticked; press "OK": the new row reads "Only allowed to recommend an
     editorial decision" (Rules 4a, 4b, 6a).
   - **An automatic assignment**: Author: sign in, finish the draft in the
     submission wizard and press "Submit"; Journal Manager: open that
     submission: the panel lists the fourth Section Editor's row, reading
     "Only allowed to recommend an editorial decision"; open the row's
     "Edit": "Assignment privileges" is ticked and "Permissions" unticked;
     press "Cancel" (Rule 12e).
   - **One of two roles ended**: under Settings › Users & Roles open the
     "Edit" page of the second submission's Section Editor, press "Remove
     Role" beside "Section editor" and confirm with "Remove Role"; open the
     second submission: the panel still lists their row, its menu offering
     "Edit", "Notify", "Login As" and "Remove"; that Section Editor: sign in
     and open the address of the second submission's workflow: the submission
     does not open (Rule 13a).
   - **Control**: on the first submission press "Assign" again and, with
     "Journal editor" preselected ("Preprint Server manager" on a preprint
     server), choose the Editor (on a preprint server, the second Preprint
     Server Manager): "Assignment privileges" appears unticked, that role
     being left as it was, and no "Permissions" box shows (Rules 4a, 4b).

8. **The automatic "Editor Assigned (Auto)" email** {OJS OMP}

   Given: Author, on a scratch journal, with a draft submission to which an
   Editor, a Section Editor, a second Section Editor who ticked "Do not
   send me an email…" on the "A new article, "Title," has been submitted."
   row of their Notifications tab, a person holding both the Editor and
   the Section Editor role (assigned in both), a Production editor and a
   Funding coordinator are already assigned, the journal also holding a
   second Editor, not assigned, who holds the Author role too.

   - **"Submit"**: finish the draft in the submission wizard and press
     "Submit" (Rule 12).
   - **The editors' mailboxes**: the Editor, the first Section Editor and
     the person holding both roles each hold exactly one email "You have
     been assigned as an editor on a submission to {journal name}", from
     the journal's contact, carrying a link to the submission, its title,
     authors and abstract, and asking the editor to send it for review or
     decline it [OJS1](#ojs1) (Rules 12a, 12b).
   - **The link**: Editor: open the email's link: the submission's
     workflow opens (Rule 12b).
   - **The Activity Log**: press "Activity Log" in the workflow's header:
     the log holds "An email has been sent: You have been assigned as an
     editor on a submission to {journal name}" once for each of the three
     people emailed (Side effects).
   - **An editor's own submission**: second Editor: sign in, start a new
     submission, choose "Submit As" › "Journal editor" on the wizard's
     start page, finish the wizard and press "Submit": their mailbox holds
     the email "You have been assigned as an editor on a submission to
     {journal name}" about their own submission (Rule 12c).
   - **Control**: the second Section Editor, the Production editor and the
     Funding coordinator hold no such email, while the first Section
     Editor's arrived from the same "Submit" (Rules 12a, 12d).

   A preprint server sends this email to nobody [OPS3](#ops3), so the
   scenario has no run there.

App-specific:

9. **{OPS} Assign a Moderator on a preprint server**

   Given: Preprint Server Manager, on a scratch preprint server, on the
   Production stage of a submitted preprint with no Moderator assigned,
   the server holding a Moderator, a second Author and a second Preprint
   Server Manager.

   - **The role list**: on the "Participants" panel press "Assign": the
     role list offers "Preprint Server manager", "Moderator" and "Author",
     "Preprint Server manager" preselected [OPS1](#ops1) (Rule 3; Fields).
   - **"Moderator"**: choose "Moderator", press "Search" and choose the
     Moderator: "Assignment privileges" appears unticked and "Permissions"
     ticked (Rules 4a, 4b).
   - **The predefined message**: the list opens on a blank entry followed by
     "Discussion (Production)" and "Editor Assigned"; choose "Editor
     Assigned": "Message" fills with the letter, the recipient's name shown
     as a tag reading "NAME"; choose "Discussion (Production)": "Message"
     reads "Please enter your message." in its place; replace it with
     "Please moderate this preprint." and press "OK": the notice "User added
     as a stage participant." shows at the top right of the page, and the
     panel lists the Moderator's row with "Moderator" under the name (Rules
     5a, 5d, 6a; Fields "Message").
   - **The Moderator's mailbox**: holds an email from the Preprint Server
     Manager with the subject "A message regarding {server name}", its body
     "Please moderate this preprint." followed by the discussion footer and
     its unsubscribe link (Rule 5, the subjects; Side effects).
   - **The Activity Log**: press "Activity Log" in the workflow's header:
     the log holds "{name} ({username}) was assigned to this submission as
     a Moderator." (Side effects).
   - **"Author"**: press "Assign", choose "Author", press "Search" and
     choose the second Author: "Permissions" appears ticked and
     "Assignment privileges" does not appear; press "Cancel" (Rules 4a,
     4b).
   - **Control**: press "Assign" and choose the second Preprint Server
     Manager from the preselected role's list: "Assignment privileges"
     appears and no "Permissions" box shows (Rules 4a, 4b).

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - "Cancel" on "Edit Assignment" after a box was changed, and its close control asking first (Rule 8f): scenario 3 reads the same question with Escape
  - a Production editor assigned as Section Editor, and an Editor who is on the submission only as its Copyeditor or its Author (Actors rows 1–3): the panels scenario 4 reads for the deciding Section Editor and the second Journal Manager
  - what "Assignments" counts and leaves out (Fields "Assign Participant"): a number beside a name, on the list of people scenario 1 reads
  - pressing a person's name in the list of people, which chooses nobody (Fields "Assign Participant"): the scenarios choose with the button
  - "Permissions" starting unticked for a Translator and, on a press, a Volume editor and a Chapter Author (Rule 4b): the unticked box scenario 2 reads for the Copyeditor
  - a subject ending on "for" or "at" with no journal initials set (Rule 5): a wording variant
  - {OMP} "Index Completed" giving no task (Side effects): the silent counterpart *Production stage* describes
  - "Enable these types of notifications." unticked on the "has been submitted" row, the assignment email still sent (Rule 12d): a fault *Notifications center* records
  - the warning on an empty "Message" going by itself after about five seconds (Fields "Notify"; Rule 11e): scenario 6 reads the warning itself
- **Register carries it**:
  - A1 (a Section Editor's or Guest Editor's "OK" on "Edit Assignment" saving nothing; Rule 8e)
  - A2 ("Remove" offered on the rows "Edit" is not, a Section Editor's own row and its "Error" window included; Actors row "Remove"; Rule 10)
  - A4 ("OK" with nobody chosen, after "Search" too, or with a person listed under the previous role, assigning nobody; Rule 6b)
  - A6 ("Assign Editor" giving no task of its own; Side effects; scenario 1 marks it)
  - A7 ("Edit" logged as a new assignment; Side effects "On Edit")
  - A8 (a Production editor assigned to the submission refused its Submission and Review stages; Actors row "See the Participants panel")
  - A9 (a "Permissions" tick carried over to another role; Rule 4c)
  - A11 (a person who reviews the submission anonymously chosen with no warning; Rule 7)
  - A12 ("OK" on "No changes can be made to this participant" reporting a change, for a recommending editor on a manager-level row and for a manager-level person on their own row as Section Editor; Rule 8c)
  - A14 (the Activity Log's "User" column naming the participant; Side effects; scenario 1 marks it)
  - A15 (two footers on the Submission stage's "Assign Editor" email; Side effects; scenario 1 marks it)
  - A16 (the "Do not send me an email…" box on "Discussion added." ignored; Side effects)
  - A18 (the leave-page box on leaving the page after the role list or the name box was changed without "Search" and "Cancel" closed "Assign Participant", with or without a refused "OK" before it; Rule 6c)
  - A19 (a disabled participant, or one removed from the journal, left off the panel while still assigned; Rule 13)
  - A20 (a predefined message chosen while "Message" is still loading, the box empty once it has loaded; Rule 5e; scenario 6 marks it)
  - A21 (the recipient's name missing from the discussion a message opens; Rule 5b)
  - A22 (the Activity Log claiming an email while the mail server cannot be reached; Side effects "On a message sent")
  - A23 (people ticked in a role that lost the Submission stage still assigned to new submissions; Rule 12a)
  - OJS1 (the automatic email naming "Send to Review"; Rule 12b; scenario 8 marks it)
  - OPS3 (no automatic assignment email on a preprint server; Rule 12a; scenario 8 notes it)
  - OPS4 (a preprint server's "Notification sent to users." after "Notify" nearly always showing in the Production entry's "Notification" box; Rule 11a; scenario 6 marks it)
- **Owned by another feature**:
  - the Author's view without a Participants panel (Actors row "See the Participants panel"; *Workflow screen & stage access*, scenario 7)
  - "Login As" in the row menu and "Logout as {name}" at the top of the panel (Actors; *Login & sessions*, scenario 8)
  - the dashboard row with no "View" for a Journal Manager who is the submission's Author or, on a journal or press, is reviewing it (Actors row "See the Participants panel"; *Submissions dashboard*, scenario 10)
  - what the recommend-only limit leaves a recommending editor on each stage (Rule 9; *Editorial decision recording*, scenario 5, and *Review stage & rounds*, scenario 11)
  - what the metadata permission allows (Rule 9; *Publication metadata*, scenario 12)
  - the tasks "Request Copyedit", "Ready for Production" and "Index Requested" raise (Side effects; *Copyediting stage*, scenario 3, and *Production stage*, scenario 3)
  - the stage's notice box after an assignment, a message or a removal, {OMP} Production's unchanged one included (Side effects; *Copyediting stage*, scenarios 3 and 4, and *Production stage*, scenario 3)
  - the dashboard's "Assign Editor" opening the "Assign Participant" window (Purpose; *Submissions dashboard*, scenario 8)
  - a role's stage unticked on the Roles screen, the last one included, and every stage stored by "OK" on a manager-level role's form (Settings bullet 1; *Roles configuration*)
  - a stage's predefined messages edited, reset and removed (Settings bullet 4; *Emails management*)
  - the "Editor Assigned (Auto)" template edited (Settings bullet 5; *Emails management*)
  - the editors a section receives automatically, a Funding coordinator among them (Settings bullet 6; *Submission wizard*, scenario 11)
  - {OPS} a category's window offering nobody to assign (Rule 12; Settings bullet 6; *Categories*)
  - "Submit As" refusing "Section editor" (Rule 12c; *Submission wizard*)
  - "Remove Role" refusing a person's only role (Rule 13a; *User invitations*, scenario 8)
  - a removed person's place in the stage's discussions (Rule 10; *Tasks & discussions*)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-22), unreviewed unless an
entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A Section Editor's or Guest Editor's "OK" on a participant's "Edit Assignment" saves nothing and shows the form again | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A4](#a4) | "OK" on "Assign Participant" with nobody chosen, after "Search" too, or with a person from the previous role's list, assigns nobody and gives no reason | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A6](#a6) | The "Assign Editor" message gives the new editor no "You have been assigned as an editor" task | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A7](#a7) | Changing a participant's assignment with "Edit" adds a "was assigned to this submission" line to the Activity Log | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A9](#a9) | In "Assign Participant", the "Permissions" box stays ticked after the editor chooses another role | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A11](#a11) | No warning opens when an editor assigns, as a participant, a person who reviews the submission anonymously | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A12](#a12) | "OK" on the "No changes can be made to this participant" window reports "The stage assignment has been changed." | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A14](#a14) | The Activity Log's "User" column names the participant who was assigned or removed, not the editor who did it | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A15](#a15) | The Submission stage's "Assign Editor" message, on a preprint server "Editor Assigned", ends "This is an automated message from…" instead of the editor's signature | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A16](#a16) | A message sent with "Notify" is emailed to a participant who opted out of emails for new discussions | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A18](#a18) | After "Cancel" closes "Assign Participant", reloading or leaving the page raises the browser's leave-page box | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A19](#a19) | A disabled or removed participant drops off the workflow's Participants panel but stays assigned | 🐞 | medium | issues (claude), 2026-12-08 — re-verified |
| [A20](#a20) | On a slow link, a predefined message chosen soon after "Notify" or "Assign Participant" opens is lost: "Message" ends up empty | 🐞 | user-visible | — |
| [A21](#a21) | The discussion a message opens can read "Dear {$recipientName}," where the person's name belongs | 🐞 | user-visible | — |
| [A22](#a22) | With the mail server unreachable, the Activity Log still says that the email of "Notify" or "Assign" was sent | 🐞 | minor | — |
| [OJS1](#ojs1) | A journal's "Editor Assigned" email tells the editor to select "Send to Review"; the button reads "Send for Review" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OPS3](#ops3) | A preprint server never emails its moderators that a new preprint was assigned to them | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [OPS4](#ops4) | On a preprint server, "Notification sent to users." nearly always shows in a box in the Production stage instead of at the top right | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A2](#a2) | A Section Editor may "Remove" rows they may not "Edit": their own and manager-level ones; one who may only recommend, another section or guest editor's too | ❓ | minor | — |
| [A8](#a8) | A Production editor assigned to a submission can open fewer of its stages than one who is not assigned | ❓ | minor | — |
| [A23](#a23) | People ticked under "Editorial Assignments" whose role has lost the Submission stage leave the section's window but are still assigned to new submissions | ❓ | minor | — |
| [OPS1](#ops1) | A preprint server offers its manager role in "Assign" | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — A Section Editor's or Guest Editor's "OK" on a participant's "Edit Assignment" saves nothing and shows the form again** · 🐞 · medium.
A Section Editor or, on a journal, a Guest Editor assigned to a
submission (a Series Editor on a press, a Moderator on a preprint server)
is offered "Edit" on the Participants rows of the Author, the assistants
and, unless they may only recommend, the other section and guest editors,
never on their own. The "Edit Assignment" window shows the "Permissions" box,
and on another section or guest editor's row also "Assignment
privileges".
Pressing "OK" is expected to save the boxes and close the window.
Instead the window shows its form again with the boxes as they were,
with no notice and no reason, and nothing is saved.
A Journal Manager or Editor making the same change on the same row saves
it.
Since: 2026-04-10 · Basis: probe, 2026-12-30. <sup>[f-a1](#fn-a1)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 widened who meets it: a journal's Guest Editor too, whom the Summary and "Who" leave out; and narrowed it on one row: a Section Editor who may only recommend is not offered "Edit" on another section editor's row (`canCurrentUserEditParticipant()`) (2026-12-30)

<a id="a2"></a>
**A2 — "Remove" is offered where "Edit" is refused** · ❓ · minor.
A Section Editor may not "Edit" their own row or a manager-level row (an
Editor's, a Production editor's), and a recommending Section Editor or
Guest Editor may not "Edit" another Section Editor's or Guest Editor's
row; "Remove" is offered on all of them and deletes the assignment. On a
journal or press a recommending editor can so take the deciding editor off
the submission, which leaves the recommending editor unable to record
anything until someone assigns a new one.
Question: should "Remove" follow the same row rules as "Edit"? Lean: yes;
the rows a person may not change should not be removable by them either.
Basis: probe, 2026-12-30. <sup>[f-a2](#fn-a2)</sup>

<a id="a4"></a>
**A4 — "OK" on "Assign Participant" with nobody chosen, after "Search" too, or with a person from the previous role's list, assigns nobody and gives no reason** · 🐞 · medium.
In the "Assign Participant" window, an editor who presses "OK" with
nobody chosen in the list of people expects to be told that a person is
needed. Instead the window shows its form again, emptied: the role list
is back on its first role with that role's people, and a predefined
message chosen and a message typed for the participant are gone. There
is no message, and nobody is assigned.
"OK" gives the same result in a second case, with a person chosen. The
role list does not reload the list of people until "Search" is pressed,
and nothing in the window says so. An editor who chooses a person and
then another role still sees the earlier role's people with that person
chosen, and "OK" assigns nobody, because the person does not hold the
role now chosen. In a third case the editor chooses a person and then
presses "Search": the list loads again with nobody chosen, and "OK"
assigns nobody.
Nothing is stored wrong. The window staying open, where it closes after
an assignment, is the only sign that nobody was assigned.
Basis: probe, 2026-12-30. <sup>[f-a4](#fn-a4)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 found a third way in, which the report does not have: a person chosen and "Search" pressed after it, which loads the list again with nobody chosen; the cause it names (`AddParticipantForm::validate()`, no user) is the same as for "Nobody chosen" (2026-12-30)

<a id="a6"></a>
**A6 — The "Assign Editor" message gives the new editor no "You have been assigned as an editor" task** · 🐞 · low.
When an editor assigns a participant, or messages one with "Notify",
and chooses the predefined message "Assign Editor", the person it is
sent to gets no task for the assignment. Their Tasks panel is expected
to gain "You have been assigned as an editor to the submission
"{title}"."; it gains only the discussion row, "{sender} started a
discussion: You have been assigned as an editor on a submission to
{journal name}: {message}".
Only that row is missing: the person is assigned, and the email and the
discussion arrive. The other request messages still give a task beside
their discussion row; "Request Copyedit", for one, gives "You have been
asked to review copyedits for "{title}".".
It was seen on every stage of a journal and a press that offers the
message, and on the Production stage of a preprint server, where it is
listed as "Editor Assigned".
Basis: probe, 2026-12-30. <sup>[f-a6](#fn-a6)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 saw on screen, on OJS and OMP, what the Summary has as "the same fault by the code": no task from "Assign Editor" on Review and Production either, nor on a press's Internal Review (2026-12-30)

<a id="a7"></a>
**A7 — Changing a participant's assignment with "Edit" adds a "was assigned to this submission" line to the Activity Log** · 🐞 · low.
An editor opens "Edit" on a participant's row of the workflow's
Participants panel to change "Permissions" (whether the person may edit
the publication's details) or "Assignment privileges" (whether an editor
may only recommend a decision). After "OK", the submission's Activity
Log gains "{name} ({username}) was assigned to this submission as a
{role}.", the line a new assignment writes, where a line saying the
assignment was changed is expected. "OK" with no box touched adds the
same line.
The log shows an assignment that did not happen and holds no record of
the change that did. The edit itself is saved.
Basis: probe, 2026-12-30. <sup>[f-a7](#fn-a7)</sup>

<a id="a8"></a>
**A8 — Assigning a Production editor narrows the stages they can open** · ❓ · minor.
A Production editor who is not assigned to a submission opens every stage
of it and gets the whole Participants panel there, "Assign", "Edit" and
"Remove" included, as an Editor does. Once assigned to the submission as
Production editor, the same person opens only Copyediting and Production;
Submission and Review (on a press also Internal Review) show "You don't
currently have access to that stage of the workflow." instead. Being
assigned takes away access the role gave them. It ends when a manager has
pressed "OK" on the role's form, which gives the role every stage
(Settings, "Stage Assignment").
Question: should an assignment narrow a Production editor's reach to the
stages of that role? Lean: no; the assignment replacing the role's
journal-wide access looks unintended.
Basis: probe, 2026-12-30. <sup>[f-a8](#fn-a8)</sup>

<a id="a9"></a>
**A9 — In "Assign Participant", the "Permissions" box stays ticked after the editor chooses another role** · 🐞 · low.
In "Assign Participant", an editor who chooses a person in a role that
starts with "Permissions" ticked, such as Section editor, and then
changes the role to one that starts without it, such as Author, sees
"Permissions" ticked for the person chosen next. The editor expects the
box to start from the new role's setting, as "Assignment privileges"
does. "OK" saves the assignment with the tick.
That person may then change the submission's title, abstract and other
publication details, although their role's "Permit submission metadata
edit." is off, until an editor unticks the box under the row's "Edit"
or removes the person with "Remove". The editor can also untick the box
before "OK".
On a preprint server the fault shows only after a manager has switched
a role's "Permit submission metadata edit." off: as installed, every
role "Assign" offers there has it on.
Basis: probe, 2026-12-30. <sup>[f-a9](#fn-a9)</sup>

<a id="a11"></a>
**A11 — No warning opens when an editor assigns, as a participant, a person who reviews the submission anonymously** · 🐞 · medium.
In "Assign", an editor chooses a person who reviews the submission
anonymously. A warning is meant to open, saying that this person "will
have access to the author's identity". Nothing opens, and "OK" assigns
the person with "User added as a stage participant.".
From then on the reviewer can open the submission's workflow as one of
its editors. The author is named there, on their row of the
"Participants" panel and in the Activity Log, to a reviewer who, with the
type "Anonymous Reviewer/Anonymous Author", is not meant to have the name.
The line under the title has no author and "Contributors" reads "No items
found.", where a manager sees both filled.
It happens while the submission is in a review stage. Besides being a
reviewer, the person must hold a role in the journal that can be
assigned on a review stage, such as Section editor. Their review of
this submission must be of the type "Anonymous Reviewer/Anonymous
Author" or "Anonymous Reviewer/Disclosed Author" and not declined. A
preprint server has no review and is not affected.
The fault is one line of script. The effort is medium because the fix
also has to be shipped as a rebuilt script bundle in each app.
Basis: probe, 2026-12-30. <sup>[f-a11](#fn-a11)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 saw the author's name in other places than the report has it: on the author's row of the "Participants" panel and in the Activity Log, while the line under the title had no author and "Contributors" read "No items found."; the report's Impact puts the name in the workflow's heading (2026-12-30)

<a id="a12"></a>
**A12 — "OK" on the "No changes can be made to this participant" window reports "The stage assignment has been changed."** · 🐞 · low.
A Journal manager, Journal editor or Production editor (Press manager,
Press editor; Preprint Server manager) whose own assignment on a
submission is ticked "only allowed to recommend an editorial decision"
opens "Edit" on the Participants row of a person assigned in one of
those roles, their own row included. A person in one of those roles who is
assigned to the submission as Section editor (Series editor, Moderator),
limited or not, opens "Edit" on that own row. In both cases the window
reads "No changes can be made to this participant", yet its "OK" can be
pressed and closes the window with the notice "The stage assignment has
been changed."
Nothing is lost: the assignment stays as it was, and only the notice
misleads. "Cancel" closes the window without it.
The same "OK" also adds a line to the submission's activity log, but
every "Edit Assignment" save does that, a real one included: it is a
separate fault ("Edit" is logged as a new assignment) and is not counted
here. The proposed fix is one condition in the window's template that
disables "OK" when there is nothing to change.
Basis: probe, 2026-12-30. <sup>[f-a12](#fn-a12)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 found a second person who meets it: a Journal or Press Manager, a Preprint Server manager or a Production editor who is assigned to the submission as Section editor and opens "Edit" on that own row, limited to recommendations or not (`AddParticipantForm::_isChangeRecommendOnlyAllowed()` and `_isChangePermitMetadataAllowed()` both answer no there); the report's "Who" has the recommend-only person alone (2026-12-30)

<a id="a14"></a>
**A14 — The Activity Log's "User" column names the participant who was assigned or removed, not the editor who did it** · 🐞 · medium.
When an editor assigns a participant to a submission or removes one, the
submission's Activity Log gains a line such as "Minoti Inoue (minoue)
was assigned to this submission as a Section editor."; changing an
assignment writes the same "was assigned" line. The "User" column of
that line is expected to name the editor who did it, as it does on the
line "Notification sent to users.". It names the participant.
The log therefore never shows who assigned, changed or removed a
participant; no screen that does is known.
The line of a removal has the name in quotation marks, "Minoti Inoue"
(minoue) is removed as a Section editor.; its "User" is Minoti Inoue too.
No setting is involved: every such line of every submission reads this
way (that lines written long ago do too is read from the code).
Basis: probe, 2026-12-30. <sup>[f-a14](#fn-a14)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 corrects one sentence of the Summary: "as it does on the log's other lines" does not hold for the lines "An email has been sent: …", whose "User" is empty; "Notification sent to users." is a line that names the editor (2026-12-30)

<a id="a15"></a>
**A15 — The Submission stage's "Assign Editor" message, on a preprint server "Editor Assigned", ends "This is an automated message from…" instead of the editor's signature** · 🐞 · low.
An editor who assigns a participant on the Submission stage and chooses
the predefined message "Assign Editor", or on a preprint server's
Production stage "Editor Assigned", sends a letter that closes, after
"Kind regards,", with "— This is an automated message from {journal
name}." where the editor's own signature is expected. The discussion
footer that follows it ("— Reply to this comment at #{submission
number} {authors} or unsubscribe from emails sent by {journal name}.")
is expected; only the "automated message" line is wrong, and with it
the email ends with two footers.
The letter opens a discussion the recipient can reply to, yet it says
it is automated and names nobody. The line is the journal's or press's
email signature: one that changed its signature under Settings gets its
own signature there, which is still not the editor's. On a journal or
press the Review and Production stages' "Assign Editor" letters close with
the sender's signature, or their full name when they have saved none.
The wrong text is stored when the site is installed, so
a fix corrects new installs only; an existing one keeps the line until
a manager edits the message on "Manage Emails". The fix is
medium because it changes each app's own files and adds a text in every
language.
Basis: probe, 2026-12-30. <sup>[f-a15](#fn-a15)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 adds to one sentence of the Summary: the Review and Production stages' "Assign Editor" letters close with the sender's signature only when they have saved one, and with their full name otherwise (2026-12-30)

<a id="a16"></a>
**A16 — A message sent with "Notify" is emailed to a participant who opted out of emails for new discussions** · 🐞 · low.
On the profile's Notifications tab, the row named "Discussion added."
has a box "Do not send me an email for these types of notifications.".
A person ticks it, and a message an editor sends them with "Notify" on
the workflow's Participants panel still arrives in their mailbox.
Only "Notify" and "Assign" with a message ignore the box: "Add
discussion" on the stage's discussions panel sends that person no email.
A person who unsubscribes through the email keeps getting these emails
too. Its "unsubscribe" link opens a page listing the email types, all
ticked; "Unsubscribe" there answers "You have been unsubscribed" and ticks
this same box, and the next "Notify" is still emailed.
Basis: probe, 2026-12-30. <sup>[f-a16](#fn-a16)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 saw on screen, on OJS, OMP and OPS, both things the report has as "read in the code and not tried on screen": "Assign" with a message emailing a person who ticked the box, and "Notify" still emailing one who had unsubscribed through the email's link; the report says the severity would be medium once the second is seen (2026-12-30)

<a id="a18"></a>
**A18 — After "Cancel" closes "Assign Participant", reloading or leaving the page raises the browser's leave-page box** · 🐞 · low.
In the "Assign Participant" window, an editor picks a role in the role
list, or types in "Search User By Name", and closes the window with
"Cancel" without pressing "Search" after that. The next time the editor
leaves the page (a reload, a link, the browser's back button, closing the
tab), the browser asks whether to leave, as if a form with unsaved changes were still open. No window is
open and nothing is unsaved. Once the box is accepted, the page goes on
as asked, the "Participants" panel unchanged, and a second reload asks
nothing. The same happens when "OK" was pressed first and
refused: the editor picked a person, then a role that person does not
hold, and "OK" showed the window's form again before "Cancel" closed it.
Basis: probe, 2026-12-30. <sup>[f-a18](#fn-a18)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 found a second trigger, on the same filter form (`searchUserFilter.tpl`): a name typed in "Search User By Name" with no "Search", then "Cancel"; the Summary and "Who" name the role list alone (2026-12-30)

<a id="a19"></a>
**A19 — A disabled or removed participant drops off the workflow's Participants panel but stays assigned** · 🐞 · medium.
A manager disables a participant's account (Settings › Users & Roles ›
"Disable User"), or removes the person from the journal ("Remove
User"). From then on the submission's "Participants" panel no longer
lists that person, on any stage, although they are still assigned.

The editor cannot see who is still assigned, and has no row to "Edit",
"Notify" or "Remove", the only place where an assignment is ended. The
discussions the person is in still name them, so the panel and the
discussions disagree.

Taking away a role hides the row only when it was the person's last
role in the journal; with another role left, the row stays. People
removed from a journal while it ran 3.4 drop off the same way after the
upgrade.
Since: 3.5.0 (pkp/ui-library#418, pkp/pkp-lib#7495) · Basis: probe, 2026-12-30. <sup>[f-a19](#fn-a19)</sup>

<a id="a20"></a>
**A20 — On a slow link, a predefined message chosen soon after "Notify" or "Assign Participant" opens is lost: "Message" ends up empty** · 🐞 · user-visible.
In the "Notify" and "Assign Participant" windows, the list "Choose a
predefined message…" can be used before "Message" has finished loading.
A person who chooses a message in that time sees its text in "Message"
and expects it to stay. Instead, when the box finishes loading, the text
is gone and the box is empty, while the list still shows the message
chosen. No error shows.
On Chrome's "Slow 4G" link "Notify" lost a message chosen up to 0.4
seconds after the list appeared and kept one chosen at 0.8 seconds;
"Assign Participant" lost it up to 0.8 seconds and kept it at 1.2. On
"3G" "Notify" lost it at 1.2 seconds and kept it at 3, and "Assign
Participant" still lost it at 3, the longest tried. The text stayed in view
for up to about two and a quarter seconds before it went; on "3G", a
message chosen at once in "Assign Participant" never showed its text. On an
ordinary link the box has loaded before a person can choose.
A person who does not notice loses the message. "OK" on "Assign
Participant" then assigns the person and sends nothing: no email, no
discussion, and on Copyediting the stage's notice still asks for a
copyeditor to be assigned (Rule 5b).
Basis: probe, 2026-12-30. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — The discussion a message opens can read "Dear {$recipientName}," where the person's name belongs** · 🐞 · user-visible.
A letter sent from "Assign" or "Notify" is expected to carry the
recipient's name in the email and in the discussion it opens. In two cases
only the email has it:
- the editor chooses a letter, chooses the list's blank entry again, which
  leaves the letter in "Message" with the name shown as the tag "NAME", and
  presses "OK" or "Notify";
- a manager has added a message on "Manage Emails" with the recipient's
  name put into its "Body" through "Insert Content", and an editor chooses
  it and sends it. "Message" itself then shows "{$recipientName}" and no
  tag.

The discussion's first entry, which both participants read, and the
recipient's Tasks row keep "{$recipientName}" in place of the name.
Basis: probe, 2026-12-30. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — With the mail server unreachable, the Activity Log still says that the email of "Notify" or "Assign" was sent** · 🐞 · minor.
An editor sends a message from "Notify" or "Assign" while the mail server
cannot be reached. No email leaves, and nothing on screen says so. The
Activity Log is expected not to claim an email; it gains "An email has
been sent: {subject}" with a "View Email" link, the same as for one that
left. The person still has the message as a discussion and a Tasks row.
Basis: probe, 2026-12-30. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — People whose role has lost the Submission stage are still assigned to a section's new submissions, though its window no longer lists them** · ❓ · minor.
On a journal or press, a manager unticks Submission for "Section editor"
("Series editor") on Settings › Users & Roles › "Roles". The window of a
section that had Section Editors ticked under "Editorial Assignments" no
longer lists them
(*[Sections](U17-sections.md#editorial-assignments)*). The next submission
to the section still has them on its Review, Copyediting and Production
panels, not on Submission, and none of them is emailed. Opening the
section's window and pressing "Save" ends it.
Question: should they still be assigned? Lean: no; a manager can neither
see nor untick them.
Basis: probe, 2026-12-30. <sup>[f-a23](#fn-a23)</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — A journal's "Editor Assigned" email tells the editor to select "Send to Review"; the button reads "Send for Review"** · 🐞 · low.
When an author submits to a journal, each editor assigned automatically
through the section's "Editorial Assignments" gets the email "You have
been assigned as an editor on a submission to {journal name}". Its English
text asks them to forward the submission "by selecting "Send to Review"".
No button has that name: the Submission stage's button reads "Send for
Review".
The editor still finds the button: of the stage's three ("Send for
Review", "Accept and Skip Review", "Decline Submission") only one sends the
submission to review. A journal manager can correct the sentence under
Settings › Workflow › Emails › "Editor Assigned (Auto)".
The reach is narrow. Only journals installed on 3.4 or later hold the
sentence; a journal upgraded from 3.3 still sends the older letter, which
names no button. A press's email names its own button correctly, and a
preprint server's email names none. The French text is right; the other
translations were not checked.
Basis: probe, 2026-12-30. <sup>[f-ojs1](#fn-ojs1)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 corrects one sentence of the Summary: the button is not "the only one about review on that stage", "Accept and Skip Review" stands beside it; it is the only one that sends the submission to review (2026-12-30)

### OPS

<a id="ops1"></a>
**OPS1 — The preprint server's manager is offered in "Assign"** · ✅ · —.
A journal's or press's manager role has no stage set and never appears in
"Assign"; a preprint server's "Preprint Server manager" role works on
Production and is offered there, next to "Moderator" and "Author". An
install difference in the roles, not in the panel.
Basis: probe, 2026-12-30. <sup>[f-ops1](#fn-ops1)</sup>

<a id="ops3"></a>
**OPS3 — A preprint server never emails its moderators that a new preprint was assigned to them** · 🐞 · medium.
A preprint server lists "Moderator Assigned (Auto)" under Settings ›
Workflow › Emails and lets it be edited, but never sends it. When an
author submits a preprint, the Moderators named under the section's
"Editorial Assignments" are added to it as on a journal, but "You have
been assigned as a moderator on a submission to {server name}" is not
sent to any of them: no send is attempted and the preprint's Activity Log
records none.
The managers' "A new submission needs an editor to be assigned" email is,
by design, sent only when nobody was assigned automatically; Moderators
put on the draft beforehand do not stop it. So on a server whose
section names Moderators, no email at all says that a preprint waits for
moderation. A server with no Moderators under "Editorial Assignments" is
not affected: nobody is assigned there and the managers get their email.
Basis: probe, 2026-12-30. <sup>[f-ops3](#fn-ops3)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 corrects one sentence of the Summary: the managers' "A new submission needs an editor to be assigned" is sent when nobody was assigned automatically, also when Moderators are already on the draft; the report has "only when nobody was assigned" (2026-12-30)

<a id="ops4"></a>
**OPS4 — On a preprint server, "Notification sent to users." nearly always shows in a box in the Production stage instead of at the top right** · 🐞 · low.
On a preprint server, an editor who sends a participant a message with
"Notify" gets the confirmation "Notification sent to users." nearly every
time in a box headed "Notification" at the top of the workflow's main
column, above "Discussions". The editor expects it as a notice at the top
right of the page. A journal and a press show it there, and so does the
preprint server for "Assign" and "Edit".
In the check of 2026-12-30, 80 of 84 presses of "Notify" did this; the
others showed the notice at the top right and took away a box left by the
press before.
The message is sent. The box sits in a place that is otherwise empty on
a preprint server, so it covers nothing. It goes away with "OK" on "Edit",
"Assign" or "Remove", or when the page is loaded again. A second "Notify"
while it stands usually changes nothing on the page, so nothing says that
this message went out too. The fix is one condition in the component that
draws the box.
Basis: probe, 2026-12-30. <sup>[f-ops4](#fn-ops4)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 corrects "Every "Notify" on a preprint server does this": 4 of 84 presses showed the notice at the top right and left no box, all of them presses in a row on one page; and "the editor's next action" that removes the box is an "OK" on "Edit", "Assign" or "Remove" or a reload, not the next "Notify", after which nothing on the page says that the message went out; the cause it names, two fetches racing for the notice, is not touched (2026-12-30)

### Retired

<a id="a3"></a>
**A3 — On a stage whose "Discussion (…)" template was deleted, a message typed in "Assign" or "Notify" with no predefined message chosen is not emailed and the window fails** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — A message sent from "Notify" or "Assign" opens a discussion listed as created by its recipient** · ✅ · retired. Not on this version.

<a id="a10"></a>
**A10 — Templates added in Settings cannot be used** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — An automatic assignment's recommend-only limit was never seen** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — "Notify" after the list is set back to blank was never seen** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — A press's Internal Review offers no "Assign Editor" message in "Assign Participant" and "Notify"** · ✅ · retired. Not on this version.

<a id="omp2"></a>
**OMP2 — On a press upgraded from 3.5, Internal Review's "Discussion (Review)" fills "Message" with a sentence about emails** · ✅ · retired. Not on this version.

<a id="ops2"></a>
**OPS2 — On a preprint server, choosing the predefined message "Assign Editor" leaves "Message" unfilled** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-30: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. A probe dated 2026-12-30
was driven on this version, every fact in two runs per app, on journals,
presses and preprint servers made for it; the kept checks are under
`lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/`: `K1/k1.js`
(the panel, the roles), `K2/k2.js` ("Assign Participant"), `K3/k3.js` (the
messages), `K4/k4.js` ("Edit", "Remove", "Notify") and `K5/k5.js` (the
automatic assignment). Unless a note names this version, the older probes
it dates were driven on the apps' development line; they stay as the
history of the claim.

<a id="fn-a"></a>
**a** — The panel is the Vue `lib/ui-library/src/managers/ParticipantManager/ParticipantManager.vue` (heading `editor.submission.stageParticipants` "Participants"; each row a `UserAvatar` with `displayInitials`, then the item-info components `ParticipantManagerItemInfoName`, `ParticipantManagerItemInfoRole` (`stageAssignmentUserGroup.name`) and, when `recommendOnly`, `ParticipantManagerItemInfoRecommendOnly` (`participantManager.onlyAllowedToRecommend` "Only allowed to recommend an editorial decision"); the row menu is `DropdownActions` with `button-variant="ellipsis"`, labelled "{fullName} More Actions" (`common.moreActions`)). Its list is `GET submissions/{id}/participants/{stageId}` (`PKPSubmissionController::getParticipants()`, route group gated to `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`, `ROLE_ID_ASSISTANT`), whose users come from `user/Collector::assignedTo($submissionId, $stageId)` joined through `user_group_stage`, and whose per-user `stageAssignments` come from `user/Repository::stageAssignmentsForUsers()`, which drops `ROLE_ID_REVIEWER` groups. `participantManagerStore.participantsList` makes one entry per stage assignment and sorts by `roleId`, then `userGroupId`. The panel is pushed by `getSecondaryItems` of every stage in `pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js` (Submission, External Review, Editing, Production), of Internal Review in `workflowConfigEditorialOMP.js`, and reaches OPS's Production through `useWorkflowConfigOPS`'s `deepMerge` of the OJS config; the author configs (`workflowConfigAuthor*.js`) push none. The submitter's own row is the Author-group stage assignment the wizard's submit creates. Live-probed 2026-09-22 (Purpose; Actors row 1; Rules 1, 2; all three apps): the panel in the right-hand column of every stage entry, stages not yet reached included, except a press's Internal Review before it is initiated, whose entry reads "The Internal Review stage has not yet been initiated."; the rows, their three lines, the menu order "Edit", "Notify", "Login As", "Remove" and the row order as described; a Section editor assigned from Submission listed on every later stage, the same person assigned as Copyeditor listed on Copyediting alone, and "Remove" taking the Section editor row off every stage while the Copyeditor row stays. Live-probed 2026-12-30 on this version (Purpose; Rule 1; OJS, OMP, OPS): held; notes v1, v7. Test run 2026-12-30 on this version (Rule 1; scenario 1; OMP, as a Press editor): the Internal Review entry before that stage started held the line "Current Submission Language: English" and, under it, the "Status" box with that sentence, nothing else and no "Participants" panel.

<a id="fn-b"></a>
**b** — Offers: `ParticipantManager/useParticipantManagerConfig.js`. `getTopItems()` pushes "Assign" (`common.assign`) when `useCurrentUser::hasCurrentUserAtLeastOneAssignedRoleInStage(submission, stageId, [ROLE_ID_MANAGER, ROLE_ID_SITE_ADMIN, ROLE_ID_SUB_EDITOR])` holds, read from the stage's `currentUserAssignedRoles` (for an unassigned manager-level user the global-role fallback of `submission/maps/Schema::getPropertyStages()`). `getItemActions()` pushes "Edit" (`common.edit`) when that holds and `canCurrentUserEditParticipant()` does (a Manager or Site Admin role anywhere in the journal: every row; else an assigned `ROLE_ID_SUB_EDITOR`: not the own row, not a row whose `roleId` is `ROLE_ID_MANAGER` or `ROLE_ID_SITE_ADMIN`, and a current user with a `recommendOnly` assignment not on a `ROLE_ID_SUB_EDITOR` row), "Notify" (`submission.stageParticipants.notify`) always, "Login As" (`grid.action.logInAs`) when `participant.canLoginAs`, and "Remove" (`common.remove`, warnable) on the "Assign" condition alone. Server: `StageParticipantGridHandler::__construct()` gives `ROLE_ID_ASSISTANT` `fetchGrid`, `fetchCategory`, `fetchRow`, `viewNotify`, `fetchTemplateBody`, `sendNotification`, and `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`, `ROLE_ID_SUB_EDITOR` those plus `addParticipant`, `deleteParticipant`, `saveParticipant`, `fetchUserList`; `authorize()` adds `WorkflowStageAccessPolicy` for the posted `stageId`. The Production editor is a `ROLE_ID_MANAGER` group with stages Copyediting and Production (`registry/userGroups.xml`, OJS and OMP). The Author's view mounts no panel (note a), and the workflow screen is closed to Reviewer and Reader ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)). The code of this feature is identical in the three apps: `lib/pkp/controllers/grid/users/stageParticipant/`, `…/userSelect/`, the two templates folders, `classes/security/Validation.php` and `lib/ui-library/src/managers/ParticipantManager/` diff clean between the three checkouts, and no app subclasses or overrides any of them; the apps differ only in their registry files (roles, stage sets, templates) and locale strings, each noted where it matters. Live-probed 2026-09-22 (Actors; all three apps, one account per role level): the offers per row as tabled; an unassigned Production editor (journal, press) given "Assign" on every stage and "Edit" on every row; an assigned one refused Submission and Review (A8); the assistant roles offered "Notify" alone; the Author's view with no panel; Reviewer and Reader refused the workflow with "The current role does not have access to this operation.". Live-probed 2026-12-30 on this version (Actors): note v1.

<a id="fn-c"></a>
**c** — `stage_assignments` (`classes/migration/install/RolesAndUserGroupsMigration.php`) holds `submission_id`, `user_group_id`, `user_id`, `date_assigned`, `recommend_only`, `can_change_metadata`, unique on (submission, group, user), and no stage column; `StageAssignment::scopeWithStageIds()` reaches a stage through the group's `userGroupStages`. `Repo::stageAssignment()->build()` is `firstOr()` on (submission, user, group). `StageParticipantGridHandler::deleteParticipant()` deletes the one row, so every stage loses it; the dialog says so (`editor.submission.removeStageParticipant.description` "You are about to remove this participant from <strong>all</strong> stages."). Live-probed 2026-09-22 (Rule 2; all three apps): the Rule 2 part of note a; a person once assigned in a role gone from that role's list of people in "Assign", by name and in the full list, and still offered under their other role. Live-probed 2026-12-30 on this version (Rule 2; OJS, OMP, OPS): held, with "Edit" pressed on Production and "Remove" pressed on Copyediting taking effect on every stage.

<a id="fn-d"></a>
**d** — The window: `ParticipantManager/useParticipantManagerActions.js::participantAssign()` opens the legacy `StageParticipantGridHandler` op `addParticipant` in a side modal titled `editor.submission.addStageParticipant` "Assign Participant"; `form/AddParticipantForm::fetch()` renders `templates/controllers/grid/users/stageParticipant/addParticipantForm.tpl`, which loads `UserSelectGridHandler` (title `editor.submission.findAndSelectUser` "Locate a User"). Its filter `templates/controllers/grid/users/userSelect/searchUserFilter.tpl` has the unlabelled select `filterUserGroupId` (options `Repo::userGroup()->getUserGroupsByStage()` without `ROLE_ID_REVIEWER`, the first preselected; the query orders by `role_id` alone (`UserGroup::scopeOrderByRoleId()`), so the groups of one role (`ROLE_ID_MANAGER` 16, `ROLE_ID_SUB_EDITOR` 17, `ROLE_ID_ASSISTANT` 4097, `ROLE_ID_AUTHOR` 65536) come in whatever order the database returns them, which a group's row being rewritten changes), the text box `manager.userSearch.searchByName` "Search User By Name" and the button `common.search` "Search". Columns: the radio `userSelectRadioButton.tpl`, `common.name` "Name", `common.assignments` "Assignments" (`UserSelectGridCellProvider::getCountUserAssignments()`: the context's `STATUS_QUEUED` submissions `assignedTo` the user, a draft's status too), `user.affiliation` "Affiliation", `user.interests` "Reviewing interests"; `InfiniteScrollingFeature` with 20 items (on screen a "Load more" link, `a.pkp_linkaction_moreItems`). Rows: `user/Collector::filterExcludeSubmissionStage()`, users in the group whose group is in `user_group_stage` for the stage, whose membership is active (`date_start` passed, `date_end` not), and who have no `stage_assignments` row in that group on this submission. `js/controllers/grid/users/stageParticipant/form/AddParticipantFormHandler.js` copies the select into the form's `userGroupId` on change; the grid reloads only on the filter form's submit. The form's buttons are `{fbvFormButtons}` with their defaults `common.cancel` "Cancel" and `common.ok` "OK". The roles table is each app's `registry/userGroups.xml` `stages` attribute (OJS: Journal editor 1,3,4,5; Production editor 4,5; Section editor and Guest editor 1,3,4,5; Copyeditor 4; Designer, Indexer, Layout Editor, Proofreader 5; Funding coordinator 1,3; Marketing and sales coordinator 4; Author and Translator all; the manager group none. OMP adds stage 2 to Press editor, Series editor, Funding coordinator, Author, Volume editor, Translator; Chapter Author 4,5; no Guest editor. OPS: Preprint Server manager, Moderator, Author at 5), names from the app locale (`default.groups.name.*`). The closing prompt: `js/controllers/form/FormHandler.js::containerCloseHandler()` asks `confirm(form.dataHasChanged)` ("The data on this form has changed. Do you wish to continue without saving?") when it counts the form as changed, which "Assign Participant" always is and "Edit Assignment" is after a change; the footer's "Cancel" closes without it; `SiteHandler` binds `beforeunload`. Live-probed 2026-09-19 (Fields roles table, Copyediting and Production rows; Rules 3, 6; all three apps, while checking the Copyediting and Production stages): the role lists of those two rows exactly as tabled, with no Journal manager or Press manager and with Preprint Server manager on the preprint server; the list of people following a newly chosen role only after "Search"; "Cancel" after a person was chosen assigning nobody; leaving the window with an unsaved change raising the browser's leave prompt and saving nothing. Live-probed 2026-09-22 (Fields "Assign Participant"; the roles table; Rules 3, 6; all three apps): every stage's role list as tabled, the journal's Review stage listing Translator before Author; the asterisk note with no asterisk on any field; twenty rows with "20 of {total} items" and "Load more", scrolling loading nothing; "Assignments" counting open review requests as well as assignments and leaving out published submissions and declined requests; a role ended on the Users screen dropping the person from that role's list; "OK" after another role was chosen without "Search" assigning nobody (A4); "Cancel" never asking, the close control always asking, the browser's leave-page box on another address or a reload. Code read 2026-09-26 (Fields roles table and role list; Rule 3; scenarios 1, 2): the order within a level is not fixed; an OJS run of 2026-09-24 on a reset database showed the journal's Copyediting list with "Marketing and sales coordinator" before "Copyeditor", the reverse of what the 2026-09-19 and 2026-09-22 probes saw, and the 2026-09-22 probe's "Translator" before "Author" on the Review stage is the same tie. Live-probed 2026-12-30 on this version (Fields "Assign Participant"; the roles table; Rules 3, 6; OJS, OMP, OPS; `K2/k2.js`, parts `win`, `search`, `counts`, `start`, `ended`, `order`, `redraw`): the columns, the twenty rows and "Load more" as tabled; the name box finding a person by given and family name, a part of the affiliation, username and email address, in lower case too, and nobody of another role; "Assignments" counting an author's unsubmitted draft, a completed review and an open request, and not a published, scheduled or declined submission, a declined request or a cancelled one (its state set in the database); the press on a name choosing nobody. The start half of Rule 3 was driven with the membership's start date set in the database: thirty days ahead the person was gone from the role's list, with a past date back in it. The role order inside a level changed after a role's form was saved with nothing changed (OJS, OMP).

<a id="fn-e"></a>
**e** — The boxes: `js/controllers/grid/users/stageParticipant/form/StageParticipantNotifyHandler.js`. `updateRecommendOnly()` shows `.recommendOnlyWrapper` when `userIdSelected` changes and the chosen group is in `possibleRecommendOnlyUserGroupIds` (`AddParticipantForm::initialize()`: every `ROLE_ID_MANAGER` and `ROLE_ID_SUB_EDITOR` group) and ticks it when the group is in `recommendOnlyUserGroupIds` (groups with `recommendOnly`); `updateSubmissionMetadataEditPermitOption()` shows `.submissionEditMetadataPermit` unless the group is in `notChangeMetadataEditPermissionRoles` (the `ROLE_ID_MANAGER` groups) and ticks it when the group has `permitMetadataEdit`; a change of `userGroupId` hides both, and on screen only the recommend-only box comes back unticked (A9). `AddParticipantForm::execute()` forces `canChangeMetadata` true for a `ROLE_ID_MANAGER` group. Labels: `stageParticipants.options` "Assignment privileges", `stageParticipants.recommendOnly`, `stageParticipants.submissionEditMetadataOptions` "Permissions", `stageParticipants.canChangeMetadata`. Defaults (`registry/userGroups.xml`): `permitMetadataEdit` on the manager, editor, production-editor and section-editor groups of OJS and OMP and on the manager, section-editor and author groups of OPS; `recommendOnly` on none. What the permission allows: `submission/maps/Schema` and [→ the edit gate](U40-publication-metadata.md#edit-gate). Live-probed 2026-09-09 (Rule 4b; all three apps, for the publication-metadata spec): the "Permissions" box unticked by default for a Copyeditor and for the journal's and press's Author, ticked for the preprint server's Author; ticking it let the person save. Live-probed 2026-09-22 (Rule 4 at both ends; all three apps): the boxes hidden until a person is chosen, shown and pre-ticked per role at install and on a scratch journal with the Role Options changed; a manager-level assignment made with no box carrying the permission. Live-probed 2026-12-30 on this version (Rule 4; Fields; OJS, OMP, OPS; `K2/k2.js`, parts `roles`, `carry`, `perm`, `mgrlevel`): every role's starting ticks, at install and with the Role Options changed; Translator, Volume editor and Chapter Author starting without "Permissions"; both boxes kept when another person of the same role was chosen; after "Search" both hidden, "Assignment privileges" unticked and "Permissions" still ticked for the next person.

<a id="fn-f"></a>
**f** — The list: `form/PKPStageParticipantNotifyForm::fetch()`, for a user with `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR` or `ROLE_ID_ASSISTANT` in the context, takes the stage's mailable (`controllers/grid/queries/traits/StageMailable.php`: `DiscussionSubmission`, `DiscussionReview` for Internal and External Review alike, `DiscussionCopyediting`, `DiscussionProduction`), lists that mailable's own email template first and then every template `alternateTo` it (`Repo::emailTemplate()->getCollector()`), by name, with no test of the user's groups; the select is `defaultValue="" defaultLabel=""`, hence the blank first entry. Choosing one posts to `StageParticipantGridHandler::fetchTemplateBody()`, which returns the template's `body` compiled with the mailable's data (the sender's signature included, the recipient's name not) and the tags of `getEmailVariableNames()`; for the blank entry it finds no template and returns nothing, so the script's callback, which sets the text into the editor, has nothing to set. The templates are each app's `registry/emailTemplates.xml`: OJS `DISCUSSION_NOTIFICATION_SUBMISSION`, `…_REVIEW`, `…_COPYEDITING`, `…_PRODUCTION`, `COPYEDIT_REQUEST`, `EDITOR_ASSIGN_SUBMISSION`, `EDITOR_ASSIGN_REVIEW`, `EDITOR_ASSIGN_PRODUCTION`, `LAYOUT_REQUEST`, `LAYOUT_COMPLETE`; OMP the same plus `INDEX_REQUEST`, `INDEX_COMPLETE`; OPS `DISCUSSION_NOTIFICATION_PRODUCTION` and `EDITOR_ASSIGN_PRODUCTION` only, the second named `mailable.editorAssign.name` "Editor Assigned" with the text `emails.editorAssign.body`. The other names: "Discussion (Submission)" and its Review, Copyediting and Production siblings, "Assign Editor", "Request Copyedit", "Ready for Production", "Galleys Complete", "Index Requested", "Index Completed"; the discussion templates' text is `emails.discussion.body` "Please enter your message.". Tags: `recipientName` is `user.name` "NAME", or `user.role.editor` "EDITOR" for `LAYOUT_COMPLETE` and `INDEX_COMPLETE`; `recipientUsername` is `user.username`, and only `INDEX_REQUEST`'s text holds it. Endings: `{$contextSignature}` in the Submission stage's `EDITOR_ASSIGN_SUBMISSION` (OJS, OMP) and in OPS's letter; `{$senderName}` in OMP's `LAYOUT_COMPLETE` and `INDEX_COMPLETE`; `{$signature}` in the others, which `SenderEmailVariable` fills with the sender's full name when they have saved none. Order and names as *[Tasks & discussions](U37-tasks-and-discussions.md#templates-in-window)* saw them on this version in "Add discussion". Live-probed 2026-09-22 (Rule 5; all three apps, as Journal Manager, assigned Section Editor and Copyeditor): the lists opening on a blank entry; choosing one replacing typed text, and the blank entry chosen again leaving it; the letters' "NAME" and "EDITOR" tags (the box holds `{$recipientName}`), the recipient's name in the email and the discussion. Live-probed 2026-12-30 on this version (Fields "Message"; Rule 5; OJS, OMP, OPS): notes v2, v3, v5, v14.

<a id="fn-g"></a>
**g** — Sending: `PKPStageParticipantNotifyForm::execute()` acts only when `message` is set: `sendMessage()` takes the posted template by key, or the stage mailable's own template when the key is blank or unknown; creates the `Query` on the stage with the recipient and, when different, the sender as `QueryParticipant`s; writes the head `Note` from the sender, its title the template's `subject` compiled for the submission, its contents the message; and raises `NOTIFICATION_TYPE_NEW_QUERY` at task level for the recipient (`submission.query.new` "{$creatorName} started a discussion: {$noteTitle}: {$noteContents}"). The note's text is compiled with the variables of `getEmailVariableNames()` for the template's key alone, which gives none for a "Discussion (…)" or an added template (A21). Only when that notification is created (the recipient has not switched the type off) is the stage's mailable sent, from the signed-in user, with the template's subject, body the message, with `allowUnsubscribe()`. It then switches on the template key (`COPYEDIT_REQUEST`, `LAYOUT_REQUEST`, `INDEX_REQUEST` add their assignment tasks; `EDITOR_ASSIGN` is no predefined message's key, A6), logs the email, and re-reads the Copyediting and Production notice types while the submission sits in either stage. The subjects are each app's `locale/en/emails.po` and lib/pkp's: `emails.discussion.subject`, `emails.editorAssign.subject`, `emails.copyeditRequest.subject`, `emails.layoutRequest.subject`, `emails.layoutComplete.subject`, `emails.indexRequest.subject`, `emails.indexComplete.subject`. After `sendMessage()` returns, `_logEventAndCreateNotification()` writes an event-log entry `SUBMISSION_LOG_MESSAGE_SENT` (`informationCenter.history.messageSent` "Notification sent to users.") and the trivial notice `stageParticipants.history.messageSent` "Notification sent to users.". Nothing on this path reads the recipient's "Do not send me an email…" choice (A16). `AddParticipantForm::isMessageRequired()` is false; the Notify form requires `message` and `userId`. Live-probed 2026-09-19 and 2026-09-22 (Rule 5b; Side effects "On a message sent"; all three apps): the recipient's email from the assigning editor with the discussion footer; a participant assigned with the message box empty, or with a predefined message chosen and its text then deleted, receiving no email and no Tasks row; the discussion's window listing sender and recipient, its first entry the message. Live-probed 2026-12-30 on this version (Rule 5b; Side effects; OJS, OMP, OPS): notes v4, v5, v12.

<a id="fn-h"></a>
**h** — Edit: `useParticipantManagerActions.js::participantEdit()` opens op `addParticipant` with `assignmentId`, titled `editor.submission.editStageParticipant` "Edit Assignment". `addParticipantForm.tpl`'s `{if $assignmentId}` branch shows `stageParticipants.selectedUser` "Participant" as `<b>{name}</b> ({group})`, the recommend-only box under `{if $isChangeRecommendOnlyAllowed}`, the metadata box under `{if $isChangePermitMetadataAllowed}`, else `stageParticipants.noOptionsToHandle` "No changes can be made to this participant", and no message area (`{if !isset($assignmentId)}`). `AddParticipantForm::_isChangeRecommendOnlyAllowed()`: false for a `ROLE_ID_SUB_EDITOR` row that is the current user's own, false when the current user holds a `recommendOnly` assignment on the stage, else true only for `ROLE_ID_MANAGER` and `ROLE_ID_SUB_EDITOR` groups; `_isChangePermitMetadataAllowed()`: false for the current user's own `ROLE_ID_SUB_EDITOR` row and for `ROLE_ID_MANAGER` groups. `execute()`'s edit branch writes only the allowed flags. `saveParticipant()` first checks `Validation::canEditParticipant()` (A1), and on success raises `notification.editStageParticipant` "The stage assignment has been changed.". Live-probed 2026-09-22 (Fields "Edit Assignment"; Rule 8; all three apps): the window as tabled; the boxes per row and viewer as Rule 8 says; "No changes can be made to this participant" under "Participant", with "Cancel" and "OK", for a recommending Editor on a manager-level row, their own included; "Cancel" closing without a question after a box was changed, the close control asking, nothing saved either way. Live-probed 2026-12-30 on this version (Fields "Edit Assignment"; Rule 8; OJS, OMP, OPS): note v15.

<a id="fn-i"></a>
**i** — Remove: `useParticipantManagerActions.js::participantRemove()` opens a dialog titled `editor.submission.removeStageParticipant` "Remove Participant", message `editor.submission.removeStageParticipant.description`, actions `common.ok` (warnable) and `common.cancel`, style negative; "OK" posts `deleteParticipant` and opens the network-error dialog when the answer is not a success. `StageParticipantGridHandler::deleteParticipant()` checks the CSRF token and that the assignment belongs to the submission, deletes it, re-reads the editor-assignment notices and, for the Copyediting and Production stages, the stage notice types, and logs `SUBMISSION_LOG_REMOVE_PARTICIPANT` (`submission.event.participantRemoved`, the name in quotation marks). The dashboard's "Needs editor" view and "Assign Editor" button read the submission's `editorAssigned` ([→ the activity cell](U23-submissions-dashboard.md#activity)). Live-probed 2026-09-22 (Rule 10; Side effects "On Remove"; all three apps): the dialog as described; the row gone from every stage, the person's other row kept; no email, no notice, the log line; the notice box unchanged after the Copyeditor or Layout Editor who had been sent a request was removed; the submission back under "Needs editor" with "Assign Editor" after its only Section Editor was removed, on a journal and a press, a preprint server having no such view. Live-probed 2026-12-30 on this version (Rule 10; Side effects "On Remove"; OJS, OMP, OPS): note v7.

<a id="fn-j"></a>
**j** — Notify: `useParticipantManagerActions.js::participantNotify()` opens op `viewNotify` with the row's `userId`, titled `submission.stageParticipants.notify` "Notify"; `templates/controllers/grid/users/stageParticipant/form/notify.tpl`: section `stageParticipants.notify.startDiscussion` "Start Discussion" with `stageParticipants.notify.startDiscussion.description` "Begin a discussion between yourself and {$userFullName}.", `stageParticipants.notify.chooseMessage`, `stageParticipants.notify.message` "Message" (required), `common.requiredField`, and `{fbvFormButtons … hideCancel=true submitText="submission.stageParticipants.notify"}`. `StageParticipantGridHandler::sendNotification()` validates (message and user required; the server's refusal text is `stageParticipants.notify.warning` "Please ensure that you have filled out the message field and included someone other than yourself in the discussion.", shown as a warning notice at the top right of the page), runs `execute()` and answers success with the `stageStatusUpdated` event. Live-probed 2026-09-22 (Fields "Notify"; Rule 11; all three apps): note td11; "Notify" with a predefined message and a typed message closing the window with "Notification sent to users."; the close control closing the window at once with only a typed message in it, nothing asked and nothing sent. Live-probed 2026-09-29 (Rule 11c, 11d; all three apps, two runs each, as Journal Manager, Section editor (Series editor, Moderator) and, on a journal and a press, Copyeditor): the close control asking after a predefined message was chosen, typed over or not, or chosen and set back to the blank entry; "Cancel" keeping the window as filled, "OK" closing it; the window closing at once untouched or with only a typed message, also after the box lost focus; Escape, with the focus on the list after a predefined message was chosen, asking the same and its "OK" closing the window only; a reload after a predefined message was chosen and typed over raising the browser's leave-page box with no text of the app's own; no discussion added (read after a reload too), no email. Control: a message sent through the same window reaching the recipient and opening a discussion. Code: `lib/pkp/js/controllers/form/FormHandler.js` marks the form changed on a `change` event of its inputs (the list) and asks through `confirm(form.dataHasChanged)` in `containerCloseHandler()`; typing in the rich-text box raises no such event; `SiteHandler` binds `beforeunload`. Test runs 2026-09-22 (Rule 11; scenario 6; all three apps): "Notification sent to users." at the top right of the page after "Notify", on a preprint server once in the Production entry's "Notification" box instead; the walk of 2026-10-01 found the box after every "Notify" on a preprint server (note f-ops4). Live-probed 2026-12-30 on this version (Fields "Notify"; Rule 11; OJS, OMP, OPS): notes v5, v8.

<a id="fn-k"></a>
**k** — `StageParticipantGridHandler::saveParticipant()`, after `execute()`: for a `ROLE_ID_MANAGER` group it re-reads the per-stage editor-assignment notices; for every stage with a `ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR` assignment it deletes the submission's `NOTIFICATION_TYPE_EDITOR_ASSIGNMENT_REQUIRED` rows, every user's (the task `notification.type.editorAssignmentTask`: "A new article has been submitted to which an editor needs to be assigned.", "A new monograph…", on OPS "A new preprint has been submitted to which a moderator needs to be assigned."); it raises the trivial notice `notification.addedStageParticipant` "User added as a stage participant." for a new row, else `notification.editStageParticipant`; and it logs `SUBMISSION_LOG_ADD_PARTICIPANT` with `submission.event.participantAdded` "{$userFullName} ({$username}) was assigned to this submission as a {$userGroupName}." on both branches (A7), `userId` the signed-in user (the impersonator when impersonating), and the participant's name as the entry's `userFullName`, which `EventLogEntry::getUserFullName()` shows in the "User" column in preference to `userId` (A14; `deleteParticipant()` does the same). It answers `DAO::getDataChangedEvent()`, on which `components/Modal/AjaxModalWrapper.vue` triggers `notifyUser`, the page's fetch of pending notices. Live-probed 2026-09-22 (Side effects "On Assign", "On Edit"; Rules 6a, 8d; all three apps): note td1; the log line with the assigned person in its "User" column; the needs-an-editor task leaving the Tasks panel of every Journal Manager and every Editor on an editor assignment, and staying on a Funding coordinator's (a preprint server's: an Author's); the submission leaving "Needs editor" on a journal and a press. Live-probed 2026-12-30 on this version (Side effects "On Assign", "On Edit"; OJS, OMP, OPS): notes v11, td8.

<a id="fn-l"></a>
**l** — `classes/context/SubEditorsDAO.php::assignEditors()`, called on submit: builds an assignment for each sub-editor of the section and of the submission's categories who still holds the group (`Repo::stageAssignment()->build(…, $userGroup->recommendOnly)`, the metadata flag from the group's default), raises `NOTIFICATION_TYPE_SUBMISSION_SUBMITTED` for each, then emails every stage assignment of the submission with `ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR` whose group works on `WORKFLOW_STAGE_ID_SUBMISSION` (so also an editor who submits in that role, whose assignment the wizard made); every OPS role works on Production only (`registry/userGroups.xml` `stages="5"`), so a preprint server emails nobody (OPS3); skipping a user whose `BLOCKED_EMAIL_NOTIFICATION_KEY` settings hold `NOTIFICATION_TYPE_SUBMISSION_SUBMITTED` (the Notifications tab's "Do not send me an email…" box on "A new article, "Title," has been submitted.") and anyone already emailed. The mailable is `PKP\mail\mailables\EditorAssigned` (`mailable.editorAssigned.name` "Editor Assigned (Auto)"; OPS app locale "Moderator Assigned (Auto)"), template key `EDITOR_ASSIGN` (template name `mailable.editorAssign.name` "Editor Assigned"), from the context's `contactEmail` / `contactName`; subject `emails.editorAssign.subject` "You have been assigned as an editor on a submission to {$contextName}" (OJS, OMP app locale; OPS "…as a moderator on a submission to {$contextName}"); body `emails.editorAssign.body` per app (OJS "…please forward the submission to the review stage by selecting "Send to Review"…", OMP "…"Send to Internal Review"…", OPS "…Please post the preprint once you are satisfied…"); logged as `SubmissionEmailLogEventType::EDITOR_ASSIGN`. The call runs for the submission's own context, whichever it is, so the assignment and the email are made in every journal, press and server. Live-probed 2026-09-22 (Rule 12): note td12. Live-probed 2026-12-30 on this version (Rule 12): notes v9, v10.

<a id="fn-m"></a>
**m** — Roles: `controllers/grid/settings/roles/form/UserGroupForm.php` and `templates/controllers/grid/settings/roles/form/userGroupForm.tpl`: the stage boxes `grid.roles.stageAssignment` "Stage Assignment", and under `settings.roles.roleOptions` "Role Options" the boxes `settings.roles.recommendOnly` "This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision." (kept only for `getRecommendOnlyRoles()`: `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`) and `settings.roles.permitMetadataEdit` "Permit submission metadata edit." (forced on for `NOT_CHANGE_METADATA_EDIT_PERMISSION_ROLES`). `execute()`: when `permitMetadataEdit` changes, every `StageAssignment` of the group in the context gets `canChangeMetadata` set to it; a change of `recommendOnly` touches no assignment. The manager-level groups are `ROLE_ID_MANAGER`, the Journal Manager's own included, so its form takes the recommend-only tick; the form's script hides the stage boxes of the roles with forbidden stages (`roleForbiddenStagesJSON`) and of the manager-level ones. Live-probed 2026-09-19 (Settings bullet 1; all three apps, Settings › Users & Roles › Roles): the manager role's row with every stage box empty on OJS and OMP and ticked on OPS; every other role's stages set through its "Edit" form. Live-probed 2026-09-22 (Settings bullets 2, 3; all three apps): the recommend-only box on every role's form, tickable on the editor roles only and greyed out on the others, ticked on the Section Editor role, "Assign" starting with "Assignment privileges" ticked while two earlier assignments stayed as they were; "Permit submission metadata edit." unticked on that role unticking "Permissions" on its existing assignments on two submissions. `execute()` stores every workflow stage for a group whose role is in `RoleDAO::getAlwaysActiveStages()` (the manager-level ones), whatever the form posted, and calls `_assignStagesToUserGroup()` only when a stage is posted, so a form with every box cleared leaves the stages as they were. Live-probed 2026-12-30 on this version (Settings bullets 1 to 3): note v13.

<a id="fn-n"></a>
**n** — `AddParticipantForm::fetch()`: while the submission's `stageId` is Internal or External Review it collects the reviewer ids of the submission's review assignments with `SUBMISSION_REVIEW_METHOD_ANONYMOUS` or `SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS` that are not declined, and passes them with `editor.submission.addStageParticipant.form.reviewerWarning` and `common.ok`; `StageParticipantNotifyHandler.js::maybeTriggerReviewerWarning()` is to open a `ConfirmationModalHandler` with that text, an "OK" and no cancel button when the chosen user is among them, but it tests the chosen value, read from the form as text, with `indexOf` against a list of numbers, so it never matches (A11). Nothing refuses the assignment afterwards. Live-probed 2026-09-22 (Rule 7; journal and press): note f-a11. Live-probed 2026-12-30 on this version (Rule 7; journal and press): note f-a11.

<a id="fn-o"></a>
**o** — The legacy grid `PKP\controllers\grid\users\stageParticipant\StageParticipantGridHandler` still renders its own list (`fetchGrid`, `fetchRow`, `fetchCategory`, rows `StageParticipantGridRow`, the empty text `editor.submission.noneAssigned` "None Assigned", its own "Assign" and "Logout as" link actions) and answers `fetchUserList`, but no template, page or Vue component of the three checkouts loads those ops; the Vue panel calls only `addParticipant`, `saveParticipant`, `deleteParticipant`, `viewNotify`, `sendNotification` and `fetchTemplateBody` (`useParticipantManagerActions.js`, the form templates). The dashboard's "Assign Editor" is `pages/dashboard/dashboardPageStore.js::participantAssign()`, the same action with the submission's current `stageId`. The per-stage notices `NOTIFICATION_TYPE_EDITOR_ASSIGNMENT_SUBMISSION`, `…_EXTERNAL_REVIEW`, `…_EDITING`, `…_PRODUCTION` (and OMP's `…_INTERNAL_REVIEW`; texts `notification.type.editorAssignment` "An editor must be assigned before review is initiated. Please add editor using the Participants list." and its editing and production siblings) are still created and deleted by `EditorAssignmentNotificationManager::updateNotification()` for no user, but no screen fetches them (`WorkflowNotificationDisplay.vue` asks for the copyediting and production types only; `WorkflowHandler::getEditorAssignmentNotificationTypeByStageId()` has no caller). Code-verified 2026-09-22; recorded as dead-surface candidates in the campaign's unassigned list.

<a id="fn-p"></a>
**p** — `submission/maps/Schema::getPropertyStages()`: for each of the current user's assignments in a `ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR` group it sets `isCurrentUserDecidingEditor` when the assignment is not `recommendOnly` and `currentUserCanRecommendOnly` on the group's stages when it is, whatever the group's role, so an Editor's (`ROLE_ID_MANAGER`) recommend-only assignment counts too; the global-role fallback that makes an unassigned manager a deciding editor applies only to a user with no assignment at all. Which decisions a recommending editor gets per stage: `checkDecisionPermissions()` and `decision/Repository::getDecisionTypesMadeByRecommendingUsers()`, described by the stage and decision specs. Live-probed 2026-09-22 (Rule 9): note td9. Live-probed 2026-12-30 on this version (Rule 9): note td9.

<a id="fn-q"></a>
**q** — Live-probed 2026-09-22 (Purpose, the scope paragraph; all three apps): the three windows and the "Remove Participant" dialog as the sections below describe; "Login As" in the row menu of Journal Manager, Site Administrator, Editor and Production editor viewers, on other people's rows only, asking "Log in as this user? All actions you perform will be attributed to this user."; while impersonating, the panel's first item "Logout as {the user's full name}", which returns to the same submission. The linked passages exist. Live-probed 2026-12-30 on this version (Purpose; OJS, OMP, OPS; `K1/k1.js`): held.

<a id="fn-r"></a>
**r** — Live-probed 2026-09-22 (Purpose; journal and press): the dashboard's "Needs editor" view listing a submission with no editor; its row's "Assign Editor" opening "Assign Participant" with the Submission stage's roles, search and predefined messages, as the panel's "Assign" does; assigning a Section Editor there taking the submission out of the view. A preprint server's dashboard has no "Needs editor" view. The button is `pages/dashboard/dashboardPageStore.js::participantAssign()` (note o). Live-probed 2026-12-30 on this version (Purpose; journal and press, the preprint server as control; `K1/k1.js`): held.

<a id="fn-s"></a>
**s** — Where each scenario runs: every scenario on a scratch context from `POST scenarios/context` whose `users[]` are throwaway accounts (password the username twice, address `<username>@mail.test`), every mailbox read in the mail catcher scoped by that address. Scratch submissions come from `POST scenarios/submission` with a throwaway `author` as submitter. `participants[]` of `{username, role, recommendOnly?, canChangeMetadata?}` writes the row "Assign" writes, without its email or log line, each box defaulting to the role's option; a user seeded there is not offered by that submission's "Assign", so a person a scenario assigns on screen is seeded in the context only. The automatic assignment happens in every context, for the people its section or category names; a scratch context's sections name nobody unless the seed says so, so a scratch submission has no editor unless seeded. No given is set on screen: the boxes of a Notifications tab are the account's `notifications` key. Recipes: 1 — `editor`, `manager`, two `sectionEditor`s and the author; a submitted seed with no participants, which carries the needs-an-editor task and the "Needs editor" state the wizard's submit leaves. 2 — `context.acronym` for the journal initials; a `sectionEditor` (a seeded account has no signature) as participant on a seed at Copyediting (`sendExternalReview`, `accept`; on a press `sendInternalReview`, `sendExternalReview`, `accept`, with one `internal` and one `external` round) and twenty-one `copyeditor` users, the first with `affiliation: 'Harbour University'`. 3 — a `manager` in the context and a submitted seed with two `sectionEditor` participants, the first edited, the second the control; throwaway accounts because a notice is shown once, in whichever of the account's open sessions asks for it first, so that another session of a shared account can take it. 4 — first submission: at Review (`sendExternalReview`; on a press `skipInternalReview`; a plain submitted seed on the server), participants a `sectionEditor`, a second `sectionEditor` and an `editor` (`manager` on the server) with `recommendOnly: true`, and on a journal or press the second Journal Manager as `copyeditor`, the third as the round's reviewer (`reviewRounds[].reviewers[]`); second submission: a submitted seed whose `submitter` is the second Journal Manager, with the first `sectionEditor` as participant. The second Journal Manager has the roles `manager`, `author` and, on a journal or press, `copyeditor`, the third `manager` and `externalReviewer`; a `productionEditor` (journal, press) and the first `manager` in the context only; the submissions whose dashboard row has no "View" are opened at `dashboard/editorial?workflowSubmissionId={id}`. 5 — one user with the roles `sectionEditor` and `copyeditor` (the first alone on the server), seeded as participant in both on a submitted seed; a second seed at Review (as in 4) with an `editor` (a second `manager` on the server) and, on a journal or press, a `sectionEditor` with `recommendOnly: true`. 6 — two `sectionEditor` participants, the second with `notifications: {notificationNewQuery: {enabled: false}}`, and a third `sectionEditor` in the context only; "Reference check" is the context key `emailTemplates[]`, with `alternateTo` `DISCUSSION_NOTIFICATION_SUBMISSION` (`DISCUSSION_NOTIFICATION_PRODUCTION` on the server). 7 — two submitted seeds, each with a `sectionEditor` participant, the second one's also holding `reader`; a third `sectionEditor` and an `editor` (a second `manager` on the server) in the context; `sections[]` (`series[]` on a press) with a second entry "Reviews", named in the fourth `sectionEditor`'s `sections` (`series`); a `submitted: false` draft in it by the `author`, with a file for the wizard (`files[]`; `galleys[]` on the server); the Role Options are changed on screen, since the context key `roles` saves them before any assignment exists. 8 — a `submitted: false` draft with the participants of the given (the person holding both roles seeded twice, once per role), the opt-out seeded as that Section Editor's `notifications: {notificationSubmissionSubmitted: {email: false}}`, and the second `editor` holding `author` too; the wizard's submit needs a file with a genre (seed-facts). 9 — two `manager`s, a `sectionEditor` (Moderator) and two `author`s on a scratch server; a submitted seed with no participants. Live-probed 2026-09-22 (all three apps): seeded `participants[]` rows listed on the panel and missing from that submission's "Assign" list; a seeded `recommendOnly` row reading "Only allowed to recommend an editorial decision". Test run 2026-12-30 on this version (OJS, OMP, OPS): scenario 3 on a scratch context, "The stage assignment has been changed." read after each of its two "OK"s; scenario 4 with the second Journal Manager, and on OJS and OMP the third, opening the submission at that address, the panel as the scenario says. On the dashboard of the second (OJS, OPS) the row of their own submission read "You cannot access this submission as a Journal Manager since you are the author. To view it, go to "My Submissions"" and had no button, the other submission's row "View".

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-22 (Rules 6a, 8d; all three apps, as Journal Manager on a scratch submission): "User added as a stage participant." after "Assign" and "The stage assignment has been changed." after "Edit", each a notice at the top right of the page about half a second after "OK", with no further action; the panel listing the new row, and the edited row's new third line, at once. Code: note k. Live-probed 2026-12-30 on this version (OJS, OMP, OPS): both notices again, "User added…" 0.3 to 1.1 seconds after "OK", "The stage assignment…" mostly within 2 seconds.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-22 (Rule 6c; all three apps): "Cancel" closing "Assign Participant" with no question, before and after a person was chosen and a message typed; the close control asking "The data on this form has changed. Do you wish to continue without saving?" every time, untouched included, its "Cancel" keeping the window with the choice made and its "OK" closing it; another address or a reload with the window open raising the browser's leave-page box, untouched included; nobody assigned after any of them. Code: note d. Live-probed 2026-10-09 (Rule 6c, a reload after "Cancel"; all three apps, as the manager of a scratch context, two runs or more): no `beforeunload` dialog on a reload after "Cancel" closed the window with a role chosen and "Search" pressed, with a person then chosen, and after "OK" with nobody chosen; one on every reload after "OK" with a person chosen under the previous role and "Cancel" (A18's footnote). Walked 2026-10-21 (Rule 6c, leaving after "Cancel"; all three apps, `main` and 3.5): another role chosen with no "Search", then "Cancel", raising the leave-page box once on the next reload, link, back or closed tab (A18's footnote). "Cancel" on an untouched window followed by a reload was not driven. Live-probed 2026-12-30 on this version (Rule 6c): note v6.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-22 (Actors row "Edit"; Rule 8e; all three apps, a journal's Guest Editor too): an assigned Section Editor (Moderator) ticking "Permissions" on the Author's row, or unticking it on another Section Editor's row, and pressing "OK": the window showing its form again with the box as before, no notice, and "Edit" reopened showing the old state; the Journal Manager's and the Production editor's same steps saving. The Section Editor's own row and an Editor's row offering "Notify" and "Remove" only. Code: note b and A1's footnote. Live-probed 2026-12-30 on this version : note v15.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-22 (Rules 5b, 11; all three apps, two scratch journals each): "Discussion (Submission)" ("Discussion (Production)" on a preprint server) chosen in "Assign" and in "Notify" sending the email and opening the discussion. What the untouched list sends on this version: notes v4 and v5. Code: note g. Live-probed 2026-12-30 on this version : notes v4, v5.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-22 (Rule 6b; A4; all three apps): "OK" with nobody chosen, and "OK" with a person chosen under the previous role after another role was chosen without "Search": the form shown again on the first role, no message, no field error, no notice, a second "OK" the same, nobody new on the panel. Code: A4's footnote. Live-probed 2026-12-30 on this version (Rule 6b; A4; OJS, OMP, OPS; `K2/k2.js`, parts `cancel`, `win`, `search`): the same, and a third case: a person chosen, "Search" pressed, nobody chosen in the new list, "OK" showing the form again with no message and nobody added.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-22 (Side effects, the tasks bullet; A6; all three apps): "Assign Editor" from the Submission, Review and Production stages giving the new editor only the "{editor} started a discussion: …" row; "Request Copyedit" giving the Copyeditor "You have been asked to review copyedits for "{title}".", "Ready for Production" "You have been asked to review layouts for "{title}".", "Index Requested" on a press "You have been asked to create an index for "{title}"."; "Galleys Complete" giving no task. Code: A6's footnote. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K3/k3.js`, parts `letters`, `recv`): "Assign Editor" from Submission, Review, a press's Internal Review and Production, and a preprint server's "Editor Assigned", giving the discussion row alone; the three tasks as quoted; "Galleys Complete" and, on a press, "Index Completed" giving none.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-22 (Side effects, the Notifications-tab and log bullets; A16; all three apps): the log lines "Notification sent to users." under the sender and "An email has been sent: {subject}" with "View Email"; a recipient with "Enable these types of notifications." unticked on "Discussion added." getting neither email nor Tasks row while the discussion opened and the log carried "Notification sent to users." alone; a recipient with "Do not send me an email…" ticked getting the email and the Tasks row. Code: note g. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K3/k3.js`, part `ends`; `K4/k4.js`, part `optout`): both boxes as above; the "An email has been sent" line with an empty "User".

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-22 (Side effects "On Edit"; A7; all three apps): no email to the edited person; each "Edit" › "OK" adding "{name} ({username}) was assigned to this submission as a Section editor." ("Series editor", "Moderator") to the Activity Log, two edits two lines. Code: note k. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K4/k4.js`, part `save`): five presses of "OK", one with no box touched, five lines, the edited person in "User", no email; a Section Editor's "OK" (Rule 8e) adding none.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-22 (Rule 9; journal and press): an Editor assigned with "Assignment privileges" ticked, with a deciding Section Editor also assigned, offered "Recommend Revisions", "Recommend Accept" and "Recommend Decline" on the review round, and no action button at all once no deciding editor was assigned; an unassigned Editor on the same round offered "Request Revisions", "Accept Submission", "Create New Review Round", "Cancel Review Round" and "Decline Submission". On a preprint server a recommend-only Preprint Server manager is offered "Post the preprint" without "Decline Submission". Code: note p. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K4/k4.js`, part `limits`): the same buttons, on a press's Internal Review also "Recommend Send to External Review"; none without a deciding editor; "Send for Review" ("Send to Internal Review") on Submission, none on Copyediting, "Schedule For Publication" on Production.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-22 (Actors row "Remove"; Rule 10; A2; all three apps): an assigned Section Editor's "Remove" › "OK" on an Editor's (a Preprint Server manager's) row removing it; on their own row removing it, with the "Error" window "The current role does not have access to this operation." at once and on every later opening of the submission; a recommending Section Editor offered "Remove" on the deciding Section Editor's row and on the manager-level rows, and left with no action button on the round after removing the deciding one. Code: A2's footnote. Live-probed 2026-12-30 on this version : notes v1, v7.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-22 (Fields "Notify"; all three apps): "Notify" with "Message" empty keeping the window open, the warning "Please ensure that you have filled out the message field and included someone other than yourself in the discussion." at the top right of the page, nothing under the box, no discussion added. Code: note j. Live-probed 2026-12-23 (Fields "Notify"; Rule 11e; `main`, all three apps, two runs each; the page's messages read every 100 ms for 12 seconds): "Notify" with "Message" empty, pressed with the window's top on screen and again in a browser window 480 pixels high scrolled down to the button; each time the warning at the top right of the page, in view, for 5.0 to 5.2 seconds, no message inside the window, the window open. `Page.vue` gives every page notice 5000 ms. Kept check `shared/playwright/checks/U36/I2-1223/check.js` (`PART=windows`). Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K4/k4.js`, part `notify`): the warning in view from about 0.2 to 5.5 seconds after the press; with only spaces in "Message" the message sent (note v5).

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-22 (Rule 12; all three apps, on scratch journals, presses and servers): editors seeded on an unsubmitted draft and the draft submitted by its author through the wizard; each Journal editor and Section editor got exactly one "You have been assigned as an editor on a submission to {journal name}", a person holding both roles one, from the journal's contact, its link opening the submission's Submission stage; the Production editor, the Funding coordinator, the Author and the Journal Manager got none; a Section editor who had ticked "Do not send me an email…" on "A new article, "Title," has been submitted." got none; an editor submitting as "Journal editor" ("Press editor") got one about their own submission; the Notifications-tab rows read as Settings quotes them. A press the same. A preprint server, on two servers, sent it to nobody, the manager who submitted as "Preprint Server manager" included. A submission seeded on the install's first journal listed its section's editors on the panel with the emails logged (none logged on a preprint server). The automatic assignment on this version: note v9. Code: note l. Live-probed 2026-12-30 on this version : notes v9, v10.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-30 on this version (Actors; OJS, OMP, OPS; `K1/k1.js`, parts `roles`, `others`, `recs`, `unreached`, `edit`): the offers per row as tabled. A recommending and a deciding Section Editor on a submission still at Submission had "Assign" beside "Participants" on every stage entry, unreached ones included (a press's Internal Review has no panel before it starts); an unreached "Production" offered all of that stage's roles. A Copyeditor on Copyediting: no "Assign", "Notify" alone in every row's menu. A recommending Section Editor or Guest Editor had no "Edit" on a Section or Guest Editor's row, a recommending Editor had it on every row. A Journal Manager and an Editor assigned as Copyeditor (OJS, OMP): "You don't currently have access to that stage of the workflow." but on Copyediting, and there "Notify" and "Login As" in the menus, "Notify" alone on their own row; a manager reviewing the submission (OJS, OMP): that sentence on every stage; a manager who was only its Author: the panel without "Assign", the same two entries, read on the stage the submission stood at. A Production editor assigned as Section Editor (OJS, OMP) had every stage, "Assign" and "Edit". Code: note b.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-30 on this version (Fields "Message"; Side effects; A15; OJS, OMP, OPS; `K3/k3.js`, parts `letters`, `levels`, `fresh`): the tags "NAME", "EDITOR" ("Galleys Complete", "Index Completed") and "USERNAME" ("Index Requested"); name and username filled in in the email and the discussion of each letter sent with its entry chosen; the endings as tabled for a sender with a "Signature", and the sender's full name for one without; the discussion footer on every email, two footers on the Submission stage's "Assign Editor" and a preprint server's "Editor Assigned" alone. Code: note f.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-30 on this version (Rules 5a, 5c, 5d; the lists; OJS, OMP, OPS; `K3/k3.js`, parts `letters`, `levels`, `fresh`): each stage's entries in the order tabled, the same for the Journal Manager, Site Administrator, Editor, Production editor, assigned Section Editor and Guest Editor in both windows, and for a Funding coordinator, Copyeditor and Layout Editor in "Notify", also on a journal, press and server made on the "Create" form; each choice filling "Message", over a typed text too; "Please enter your message." on every stage; "Editor Assigned" filling its letter. Code: note f.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-30 on this version (Rule 5b; the subjects; Side effects "On a message sent"; OJS, OMP, OPS; `K3/k3.js`, parts `letters`, `recv`, `ends`, `notice`): each email from the signed-in sender, email and discussion under the subject tabled, the number being the submission's; with no initials set "Submission {number} is ready to be copyedited for" and "… is ready for production at" with nothing after; the row with the sender's username under "From", not on the page the message was sent from, there after a reload, and after another menu entry and back (driven on the Submission stage, a preprint server's Production); the two participants, the first entry, the Tasks row and the two log lines; "OK" with the letter's text deleted sending nothing and logging the assignment alone. A message of only spaces from "Assign": an email with no text, a discussion with a blank first entry. The notice box moved on with any message on Copyediting (OJS, OMP) and on a journal's Production; a press's Production read "Awaiting approval." before and after. Code: note g.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-30 on this version (Rules 5a, 5b, 11b to 11f; OJS, OMP, OPS; `K3/k3.js`, part `ends`; `K4/k4.js`, parts `notify`, `leave`): a letter chosen and the blank entry chosen again leaving the letter in "Message" with no error, and "OK" and "Notify" sending it under "A message regarding {journal name}", as with the list never touched. The ways out of "Notify", as manager, Section Editor and Copyeditor: Escape doing nothing with the caret in "Message", else as the close control; a reload asking after a predefined message, and with only a typed one asking nothing, the text gone. Only spaces: "Notification sent to users.", one discussion and one email more. On one's own row: "Begin a discussion between yourself and {own name}.", an email to oneself and a discussion of one participant. Code: notes f, g.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-30 on this version (Rules 6b, 6c; A18; OJS, OMP, OPS; `K2/k2.js`, parts `ways`, `cancel`, `leave`, `dirty`, `redraw`): the window left untouched, with a person chosen, and with a text typed with the caret in and out of "Message": "Cancel" asking nothing, "<" always asking, Escape asking except with the caret in "Message", a reload and another address raising the leave-page box; nobody assigned. After "Cancel" with the role list changed, changed and set back, or a name typed, and no "Search": the box once on a reload, the side menu's "Start A New Submission", the back button and a closed tab, and not on the second reload; none once "Search" was pressed, after "<", or after "OK" with nobody chosen on an untouched window. Code: note d, A18's footnote.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-30 on this version (Rule 10; Side effects "On Remove"; OJS, OMP, OPS; `K4/k4.js`, parts `ways`, `remove`, `notice`, `noticeend`, `needs`): the dialog; rows removed by a manager and by a Section Editor gone from every stage at once and on reopening, a second row of the person kept; no notice, no email, the log line with the name in quotation marks and the removed person in "User". A Section Editor's own only row: the "Error" window at once and on reopening; with a second assignment they stayed in. An Editor's and a Preprint Server manager's own row removed: no "Error", the same panel and buttons, also on reopening. The notice box kept "Awaiting Copyedits." (OJS, OMP) and "Awaiting Galleys." (OJS) while any discussion stood, and read "Assign a copyeditor…" or "Assign a user to create galleys…" again once the last one was deleted (Production in one run). "Needs editor" (OJS, OMP): back with "Assign Editor" after the last editor left Submission; back with "Assign Reviewers" and no "Assign Editor" on Review; not back with a recommending editor left. Code: note i.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-30 on this version (Rule 11a; OPS4; OJS, OMP, OPS; `K4/k4.js`, part `place`): on the preprint server 42 presses of "Notify" in each run, as manager and as Moderator, in a row, after "Edit", "Assign" and "Remove", and on a freshly loaded page: the notice in the "Notification" box on all but one and three of them, those at the top right with no box, every one within a row of presses on one page; no press without a notice, all 84 emails arrived; the box gone after "OK" on "Edit", "Assign" or "Remove" and after a reload. On a journal and a press every press at the top right, twelve a run. Code: note f-ops4.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-30 on this version (Rules 12 to 12d; Settings; OJS, OMP, OPS; `K5/k5.js`, parts `ticks`, `auto`, `prefs`, `submitas`, `mailable`, `stage`, `fresh`): on two contexts of each install and one made on the "Create" form, editors on the draft, those ticked under the section and one ticked under a category (OJS, OMP) assigned or kept, and each emailed once by the journal's contact, a person with two rows once; none for a Production editor or Funding coordinator on the draft or a Funding coordinator ticked; a preprint server emailing nobody, its category window showing the heading and no box. The Production editor role was offered under "Editorial Assignments", and its person assigned and emailed, only once the role held the Submission stage. An Editor who submitted as "Journal editor" ("Press editor") got the email and, with the managers, "A new submission needs an editor to be assigned"; as "Author" not the first. A Section Editor who is also an Author, picking "Section editor" ("Series editor"), was refused at "Begin Submission" with "You are not allowed to submit in this user role." under "Submit As" (OJS, OMP). "Enable these types of notifications." unticked: still emailed; "Do not send me an email…" ticked: not. One log line per person emailed, "User" empty. Code: note l.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-30 on this version (Rule 12e; Settings bullets 2, 3; OJS, OMP, OPS; `K5/k5.js`, part `limited`; `K1/k1.js`, part `options`): with the recommend-only box ticked on the Section Editor (Moderator) and Editor roles and "Permit submission metadata edit." unticked on the first, the next submission's automatic rows read "Only allowed to recommend an editorial decision", "Assignment privileges" ticked and "Permissions" unticked under "Edit"; with the roles as installed neither. Assignments made before kept no limit, while their "Permissions" followed the role. Code: note l.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-30 on this version (Side effects "On Assign"; OJS, OMP, OPS; `K2/k2.js`, parts `needs`, `log`): the task in each app's words on the Tasks panel of two managers, an Editor and a Production editor (two managers on the preprint server), staying after a Funding coordinator (an Author) was assigned and leaving for all of them after a deciding, a recommending and a manager-level editor; the submission out of "Needs editor" in the three cases, its row under "Active submissions" keeping "Assign Editor" with only the recommending one (OJS, OMP); no email for an assignment with no message. Code: note k.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-30 on this version (Side effects, the mail server; A22; OJS, OMP, OPS; `K3/k3.js`, part `down`, on a server of its own with the mail port closed): "Notify" and "Assign" with a message closing the window with "Notification sent to users." and no error, no email, the discussion and the Tasks row there, and the log reading "An email has been sent: …" with "View Email". Control: the mail server up. Code: `Mailer::sendSymfonyMessage()` catches the `TransportException` and only writes it to the error log, so the form's own catch, which would show `email.compose.error`, cannot run, and `logMailable()` runs as after a sent email.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-30 on this version (Settings bullets 1 to 3; OJS, OMP, OPS; `K1/k1.js`, parts `settings`, `options`): no "Stage Assignment" boxes on the forms of the manager-level roles and Reader; the recommend-only box tickable on the manager's own, Editor, Production editor, Section and Guest Editor forms and greyed on the others; "Permit submission metadata edit." as listed. A Funding coordinator's Submission unticked in the form: row and role gone from that stage alone. A Copyeditor's (Moderator's) only stage unticked in the form: "Your changes have been saved." and still ticked; in the list: "Copyeditor role unassigned from Copyediting stage.", row and role gone. "OK" on the Production editor's form with nothing changed (OJS, OMP): the role offered and its assignment listed on every stage, the assigned person opening them all; on the manager's own form the same for "Journal manager" ("Press manager"), with a browser alert "Access denied." and the Settings pages gone for every manager. A preprint server's manager role has its one stage already. Code: note m.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-30 on this version (Rule 5a; Settings bullet 4; OJS, OMP, OPS; `K3/k3.js`, parts `tpl`, `tags`): "Add Template", with "Name", "Subject" and "Body" the form's only fields; the added message listed for the manager, a Section Editor and a Copyeditor and sent under its own subject; "Assign Editor" edited and sent with its new text and subject; an added one and an installed one gone from both lists after "Remove"; "Discussion (…)" with "Edit" and, once changed, "Reset", its changed subject on a message sent with the list on its blank entry. Code: note f.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-30 on this version (Rule 8; A1, A12; OJS, OMP, OPS; `K4/k4.js`, parts `edit`, `save`, `nochange`, `ways`): the boxes per row for nine viewers. "OK" by a Section Editor, a recommending one and a Guest Editor (OJS), on the Author's, the Copyeditor's and other editors' rows: the window staying with the old box, no notice, nothing changed after a reload; by the manager on the same rows: saved. A manager (three apps) and a Production editor (OJS, OMP) assigned as Section Editor: "No changes can be made to this participant" on that own row, "OK" there closing with the notice and one log line; an Editor so assigned, and the Guest Editor role, were not driven. After a changed box Escape asking as the close control and a reload raising the leave-page box; with nothing changed neither. Code: note h, A1's footnote.

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-30 on this version (Rule 13; A19; OJS, OMP, OPS; `K1/k1.js`, part `disabled`): "Disable User": the row gone on every stage for the manager and a Section Editor, the person not offered in "Assign" in their other role, still named in the discussion; "Enable User": the row back with its recommend-only line and unticked "Permissions". "Remove User": the same, the row back once the role was given again. "Remove Role" on the assigned role with another left: the row and its four menu entries staying while the person was refused the submission; on the other role: nothing changed; on an only role: refused with the sentence quoted. Code: A19's footnote.

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-30 on this version (Rule 5e; OJS, OMP, OPS; `K3/k3.js`, part `slow`): the times of note f-a20; the choices at 0.4, 0.8 and 1.2 seconds on OJS alone, those at once and at 3 seconds on the three apps.

<a id="fn-a1"></a>
**f-a1** — Live-probed 2026-09-22 (all three apps, a journal's Guest Editor too): note td3. `Validation::canEditParticipant()` (added by pkp/pkp-lib#12497, on this version lib/pkp `75e92f8dd5`, 2026-04-10) lets a Manager or Site Admin through, and for anyone else looks up the current user's assignments with `StageAssignment::withStageIds([$stageAssignment->stageId])`. A `StageAssignment` has no `stageId` (the table has no stage column, note c), so the lookup runs with a null stage, finds nothing and returns false for every Section Editor and Guest Editor; `StageParticipantGridHandler::saveParticipant()` then answers `new JSONMessage(true, $form->fetch($request))`, which redraws the form in the window without saving. The panel's own test (`useCurrentUser::canCurrentUserEditParticipant()`) offers the button on those rows. A new assignment through "Assign" is not affected (the check runs only with an `assignmentId`). Live-probed 2026-12-30 on this version : note v15.
Issue report: [pkp-e2e#311](https://github.com/pkp/e2e/issues/311) ([docs/issues/U35-A1-section-editor-edit-assignment-saves-nothing.md](../../../../docs/issues/U35-A1-section-editor-edit-assignment-saves-nothing.md)).

<a id="fn-a2"></a>
**f-a2** — Live-probed 2026-09-22 (all three apps): note td10. `useParticipantManagerConfig.js::getItemActions()` pushes "Remove" on the "Assign" condition alone, while "Edit" also needs `canCurrentUserEditParticipant()` (note b); `StageParticipantGridHandler::deleteParticipant()` checks only the CSRF token and that the assignment belongs to the submission, with no counterpart of `Validation::canEditParticipant()`. What a recommending editor sees with no deciding editor assigned is *[Review stage & rounds](U26-review-stage-and-rounds.md#recommendations)*'. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K1/k1.js`, part `recs`): note v1. On a review round (OJS, OMP) a recommending Section Editor had "Recommend Revisions", "Recommend Accept" and "Recommend Decline", none after removing the deciding editor, and the three again once a manager had assigned a new one; a recommending Moderator had "Post the preprint" before and after.

<a id="fn-a4"></a>
**f-a4** — Live-probed 2026-09-22 (all three apps): note td5. `AddParticipantForm::validate()` returns `Repo::userGroup()->userInGroup($userId, $userGroupId) && Repo::userGroup()->get($userGroupId) && parent::validate()`: with no user, or with a user who does not hold the newly chosen role, the first test is false and `parent::validate()`, which would record the `userId` check's message, never runs; `saveParticipant()` answers the redrawn form with no error. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K2/k2.js`, part `search`): note td5. "Search" loads the list of people anew with no radio button ticked, so the form posts no user.
Issue report: [pkp-e2e#348](https://github.com/pkp/e2e/issues/348) ([docs/issues/U35-A4-assign-participant-ok-assigns-nobody-no-reason.md](../../../../docs/issues/U35-A4-assign-participant-ok-assigns-nobody-no-reason.md)).

<a id="fn-a6"></a>
**f-a6** — Live-probed 2026-09-22 (all three apps): note td6. `sendMessage()`'s `switch ($templateKey)` raises `NOTIFICATION_TYPE_EDITOR_ASSIGN` (`notification.type.editorAssign` "You have been assigned as an editor to the submission "{$title}".") only for the key `EDITOR_ASSIGN`; the installed "Assign Editor" templates carry `EDITOR_ASSIGN_SUBMISSION`, `EDITOR_ASSIGN_REVIEW` and `EDITOR_ASSIGN_PRODUCTION` (`registry/emailTemplates.xml`; OPS's "Editor Assigned" is `EDITOR_ASSIGN_PRODUCTION`), so they fall to the default branch, which only logs. No other code raises that task. Live-probed 2026-12-30 on this version : note td6.
Issue report: [pkp-e2e#351](https://github.com/pkp/e2e/issues/351) ([docs/issues/U35-A6-assign-editor-message-gives-no-task.md](../../../../docs/issues/U35-A6-assign-editor-message-gives-no-task.md)).

<a id="fn-a7"></a>
**f-a7** — Live-probed 2026-09-22 (all three apps): note td8. Note k: `saveParticipant()` logs `SUBMISSION_LOG_ADD_PARTICIPANT` with `submission.event.participantAdded` on the edit branch as well, where only the trivial notice distinguishes the two. Live-probed 2026-12-30 on this version : note td8.
Issue report: [pkp-e2e#350](https://github.com/pkp/e2e/issues/350) ([docs/issues/U35-A7-edit-assignment-logged-as-assignment.md](../../../../docs/issues/U35-A7-edit-assignment-logged-as-assignment.md)).

<a id="fn-a8"></a>
**f-a8** — Live-probed 2026-09-22 (journal and press): an unassigned Production editor opening every stage of a submission with "Assign" and every row's "Edit"; the same role assigned to a submission opening Copyediting and Production, and the Submission and Review entries (a press's Internal Review too) showing "You don't currently have access to that stage of the workflow.". Code, not traced further: an assigned user's stages come from their assignments' roles, and the fallback that gives a manager-level user every stage applies only to a user with no assignment on the submission (`submission/maps/Schema::getPropertyStages()`, note p). Live-probed 2026-12-30 on this version (OJS, OMP; `K1/k1.js`, parts `roles`, `others`, `settings`): as above; after "OK" on the role's form the assigned Production editor opened every stage (note m).

<a id="fn-a9"></a>
**f-a9** — Live-probed 2026-09-22 (all three apps; on a preprint server with the Author's default switched off): a Section Editor (Moderator) chosen with "Permissions" ticked, the role switched to Funding coordinator (Author), whose default is off, and a person chosen: the box shown ticked; "OK"; that row's "Edit" showing it ticked. After the switch the box is hidden but still ticked. Code: note e. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K2/k2.js`, parts `carry`, `perm`): the tick kept through a manager-level role in between and saved; the Author saved with it had "Save" on "Title & Abstract" and changed the title, one without it had "Save" greyed.
Issue report: [pkp-e2e#339](https://github.com/pkp/e2e/issues/339) ([docs/issues/U35-A9-permissions-tick-carries-to-other-role.md](../../../../docs/issues/U35-A9-permissions-tick-carries-to-other-role.md)).

<a id="fn-a11"></a>
**f-a11** — Live-probed 2026-09-22 (journal and press): a reviewer on round 1 with "Anonymous Reviewer/Anonymous Author", found under their Funding coordinator and Translator roles and chosen on the Submission stage and on the review stage, and a reviewer with "Anonymous Reviewer/Disclosed Author" on a scratch journal set to that type, and a press's Internal Review: no warning, and "OK" assigning them with "User added as a stage participant.". The window's data listed the right reviewers (not declined, anonymous types only, "Open" left out). Controls with no warning expected: a declined reviewer, a person with no review, Copyediting, and an "Open" review. Cause: note n. The warning dates from 2018; when the check broke was not traced. Live-probed 2026-12-30 on this version (OJS, OMP; `K2/k2.js`, part `rev`): no warning and "OK" assigning, for both anonymous types, on Review and a press's Internal Review and from the Submission entry; as the reviewer: the author named on the panel and in the Activity Log, no author under the title, "No items found." under "Contributors", both filled for a manager.
Issue report: [pkp-e2e#338](https://github.com/pkp/e2e/issues/338) ([docs/issues/U35-A11-anonymous-reviewer-assign-no-warning.md](../../../../docs/issues/U35-A11-anonymous-reviewer-assign-no-warning.md)).

<a id="fn-a12"></a>
**f-a12** — Live-probed 2026-09-22 (all three apps): a recommending Editor opening "Edit" on an Editor's, a Production editor's or (preprint server) a Preprint Server manager's row, their own included, and pressing "OK": the window closing with "The stage assignment has been changed.". Code: note h; the save runs the edit branch of note k. Live-probed 2026-12-30 on this version : note v15.
Issue report: [pkp-e2e#345](https://github.com/pkp/e2e/issues/345) ([docs/issues/U35-A12-no-changes-window-ok-reports-change.md](../../../../docs/issues/U35-A12-no-changes-window-ok-reports-change.md)).

<a id="fn-a14"></a>
**f-a14** — Live-probed 2026-09-22 (all three apps): the "User" column of "… was assigned …" lines naming the assigned person when a Journal Manager or a Section Editor assigned them, of the lines "Edit" writes naming the edited person, and of "… was removed …" lines naming the removed person; "Notification sent to users." lines naming the sender. Cause: note k. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K2/k2.js`, part `log`): the same for an assignment by a manager and by a Section Editor, an "Edit" and a removal; "User" empty on the "An email has been sent" lines.
Issue report: [pkp-e2e#349](https://github.com/pkp/e2e/issues/349) ([docs/issues/U35-A14-activity-log-names-participant-not-editor.md](../../../../docs/issues/U35-A14-activity-log-names-participant-not-editor.md)).

<a id="fn-a15"></a>
**f-a15** — The Submission stage's letter (OJS, OMP `EDITOR_ASSIGN_SUBMISSION`) and OPS's `EDITOR_ASSIGN_PRODUCTION` end with `{$contextSignature}`, the others with `{$signature}` (note f). Seen on this version on a preprint server while the profile's "Signature" was driven (2026-12-24, `lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js`, part `sig`). Live-probed 2026-09-22 (journal and press): the Submission stage's "Assign Editor" email ending "— This is an automated message from {journal name}." and then the discussion footer; the Review and Production letters, and the other messages, with the footer alone. The first closing is part of the template's own text, which the discussion email then adds its footer to (note g). Live-probed 2026-12-30 on this version : note v2; a journal's changed signature in place of the line.
Issue report: [pkp-e2e#344](https://github.com/pkp/e2e/issues/344) ([docs/issues/U35-A15-assign-editor-email-two-footers.md](../../../../docs/issues/U35-A15-assign-editor-email-two-footers.md)).

<a id="fn-a16"></a>
**f-a16** — Live-probed 2026-09-22 (all three apps): note td7. The email is sent whenever the discussion's task-level notification is created, which follows "Enable these types of notifications." only (note g). Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K4/k4.js`, part `optout`): the box ticked: "Notify" and "Assign" with a message emailing the person, "Add discussion" not; "unsubscribe" in a "Notify" email opening the page of email types, "Unsubscribe" answering "You have been unsubscribed", the box then ticked on the Notifications tab, the next "Notify" still emailed. Control: a person who ticked nothing emailed by "Add discussion" too.
Issue report: [pkp-e2e#336](https://github.com/pkp/e2e/issues/336) ([docs/issues/U35-A16-notify-message-ignores-email-opt-out.md](../../../../docs/issues/U35-A16-notify-message-ignores-email-opt-out.md)).

<a id="fn-a18"></a>
**f-a18** — Live-probed 2026-10-09 (Rule 6c; all three apps, as the Journal / Press / Preprint Server Manager of a scratch context, on the Submission stage's panel, Production on the preprint server; four runs on OJS, three each on OMP and OPS; kept check `shared/playwright/checks/U46/I09/i09.js`, phase `assign`): "Section editor" ("Series editor", "Moderator") chosen in the role list, "Search", a person chosen, "Author" chosen in the role list with no "Search", "OK" (the form shown again on the first role, nobody assigned, no notice: A4's second case), "Cancel" (the window closed, no dialog), then `page.reload()`: a `beforeunload` dialog in every run, with no text of the application's own; accepted, the page reloaded and the panel's rows were as before. Controls, each ending in a reload that raised no dialog: "OK" with nobody chosen on an untouched window, then "Cancel" (the same runs); "OK" with nobody chosen, then a person chosen under a searched role and "OK", which assigned (the same runs, and once per run as the assigned Section editor / Series editor / Moderator); the same role, "Search" and person, then "Cancel" with no "OK" (two runs per app); the role and "Search" alone, then "Cancel" (two runs per app). No response of 400 or more and no page error in any run. Not driven: another address in place of the reload; the sequence as an assigned Section Editor; "OK" with nobody chosen after the role list or "Search" was used; a second "Assign" opened before the reload. Walked 2026-10-21 (Rule 6c; the whole entry; OJS, OMP and OPS on `main` and `stable-3_5_0`, PKP's default test dataset, as `dbarnes` on the Submission stage's panel of OJS submission 4, OMP submission 3 and OPS submission 1; kept check `shared/playwright/checks/issues/assign-participant-cancel-reload-leave-box/walk.js`): "Assign", "Section editor" ("Series editor", "Moderator") chosen with no "Search", "Cancel" (the window closed, no dialog), then a reload: one `beforeunload` dialog with no text of the application's own; accepted, the page reloaded with the panel's four rows unchanged, and a second reload raised none. The refused-"OK" sequence above, run the same way, gave the same. With `MODE=leave`, on `main` on the three apps, after "Assign", the role and "Cancel": closing the workflow (Escape) and following the side menu's "Start A New Submission", the browser's back button, and closing the tab each ran the page's `beforeunload`; 3.5 was walked by reload only. Control: the role, "Search", then "Cancel" and a reload: no dialog. No response of 400 or more and no page error. Cause, read in the code on both lines: the people list's own filter form (`templates/controllers/grid/users/userSelect/searchUserFilter.tpl`) is bound to `AddParticipantFormHandler` without `trackFormChanges: false`, unlike every other grid filter, so a change of the role list runs `FormHandler.formChange()` and `SiteHandler.registerUnsavedFormElement_()` lists it; only its "Search" submit sends `unregisterChangedForm`, while "Cancel" (`FormHandler::cancelForm()` › `unregisterForm()`) releases `#addParticipantForm` alone; after a refused "OK" the redrawn window brings a new filter and the old one stays listed; `SiteHandler.pageUnloadHandler_()` asks while one is listed, and a page load starts an empty list. The option was dropped by pkp/pkp-lib 2dbe15f07c (pkp/pkp-lib#7894, 2022); restoring it, tried on `main` on the three apps, removed both dialogs. The galley window (*Galleys*) does not share it: a refused "Save", "Cancel" and a reload raised no dialog in the same probe. Live-probed 2026-12-30 on this version : note v6, the name box included; its text field sits in the same filter form.
Issue report: [pkp-e2e#1055](https://github.com/pkp/e2e/issues/1055) ([docs/issues/U35-A18-assign-participant-cancel-reload-leave-box.md](../../../../docs/issues/U35-A18-assign-participant-cancel-reload-leave-box.md)).

<a id="fn-a19"></a>
**f-a19** — The panel (ui-library `ParticipantManager`, `participantManagerStore.js`) lists `GET submissions/{id}/participants/{stageId}`, which pkp-lib `PKPSubmissionController::getParticipants()` builds with `Repo::user()->getCollector()->filterByContextIds()->assignedTo()`: the collector's default `$status = STATUS_ACTIVE` leaves out `users.disabled` accounts, and its default `$userUserGroupStatus = STATUS_ACTIVE` (applied with the context filter) leaves out a user whose `user_user_groups.date_end` has passed, which Users & Roles' role untick writes on 3.5 and `main` (`UserForm::execute()` › `endAssignments()`). The 3.4 grid (`StageParticipantGridHandler::loadCategoryData()`) read the stage assignments unfiltered. Live-probed 2026-12-03 on `main`, `stable-3_5_0` and `stable-3_4_0`, all three apps, PKP's default test dataset (pkp/datasets `994f19cf`), as `dbarnes`; kept check `shared/playwright/checks/sync/ui-library-418/walk.js`: OJS submission 2 (Review Round 1) with `sberardo`, OMP submission 6 (Internal Review) and OPS preprint 1 (Production) with `dbuskins`. After "Disable User" the panel and its request left the person out, the `stage_assignments` row stayed, "Assign" › the role › "Search" did not list them, the discussion "Editor Recommendation" (OJS, OMP) still listed them under "Participants", and "Enable User" brought the row back; on 3.4 the participants grid kept listing them while the discussion's "Participants" dropped them. `ended-role.js` (OJS `main`): with the role's `date_end` set in the database the panel's request left `minoue` out, and listed her again once cleared. Issue report: [pkp-e2e#1152](https://github.com/pkp/e2e/issues/1152) ([docs/issues/2026-12-03-ui-library-418.md](../../../../docs/issues/2026-12-03-ui-library-418.md)). Its `fix.diff` (`filterByStatus(STATUS_ALL)` and `filterByUserUserGroupStatus(STATUS_ALL)` in `getParticipants()`) tried on `main`: the row stayed, its menu offered "Edit", "Notify", "Login As" and "Remove", and "Remove" deleted the assignment. Live-probed 2026-12-30 on this version : note v16.

<a id="fn-a20"></a>
**f-a20** — `lib/pkp/js/controllers/grid/users/stageParticipant/form/StageParticipantNotifyHandler.js`: the list's change handler posts `fetchTemplateBody`, and its callback `updateTemplate()` calls `setContent()` on the window's TinyMCE editor whatever its `initialized`. The editor is registered and drawn when the form's handler attaches (`Handler::initializeTinyMCE()`), but starts only after its content stylesheets (TinyMCE's `content.min.css`, the tinymce plugin's `styles/content.css`, `lib/pkp/styles/mailables/style.css`) have arrived: `contentBodyLoaded()` → `loadContentCss()` → `initEditorWithInitialContent()`, whose `editor.load({initial: true})` writes the textarea's value ("" in a window opened on the blank entry) over whatever the editor holds, and only then sets `initialized`. The list is usable before the stylesheets are even requested. "Assign Participant" uses the same handler (`addParticipantForm.tpl`). Live-probed 2026-12-09 (Rule 5e; preprint server, seeded `publicknowledge`, `manager.maya`, submission 9 at Production, "Ana Section Editor" › "Notify", Chromium with the cache off and the link throttled after the workflow had loaded, "Discussion (Production)" chosen 0, 400, 800 and 1200 ms after the list showed, "Message" read for 10 s, the window closed unsent): on "Slow 4G" the list showed at about 1.4 s and the stylesheets were requested at about 1.6 s; choices at 0 and 400 ms showed "Please enter your message." and then an empty box, choices at 800 and 1200 ms kept it; on "3G" the list showed at about 4.4 s and the stylesheets were requested at about 5.1 s, and every choice showed the text and then an empty box, the text in view for up to 2.5 s; `content.min.css` arrived after the template each time; no page error, every answer a success. Test runs 2026-12-09 (journal and press, the editor's stylesheets held until the template's answer had arrived): "Assign Participant" with "Request Copyedit" (journal, press) or "Ready for Production" (press) emptied before "OK", the person assigned with no message, the Copyediting notice staying "Assign a copyeditor using the Assign link in the Participants list." and no "Ready for Production" discussion; the journal's "Notify" emptied the same way, filled when the list's choice was made again; the same runs with the choice made after the editor had started kept the text every time. First seen as intermittent failures of the preprint server's scenario 6 in CI (2026-11-13, 2026-12-08). Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K3/k3.js`, part `slow`), seconds after the list showed: "Notify" on "Slow 4G" lost at 0 and 0.4, kept at 0.8, 1.2 and 3, on "3G" lost at 0 and 1.2, kept at 3; "Assign Participant" on "Slow 4G" lost at 0, 0.4 and 0.8, kept at 1.2 and 3, on "3G" lost at 0, 1.2 and 3, at 0 with no text ever shown; "Assign Participant" shows its list earlier (0.7 and 2.2 seconds after the press, against 1.3 and 4.4). "OK" after the loss assigned the person and sent nothing. On an ordinary link every choice at 1.2 seconds was kept, and 6 of 12 made within a tenth of a second of the list were lost, the box loading 0.06 to 0.6 seconds after it: quicker than a person, not than a test. On the preprint server, in one run of two, the page's script failed twice ("Cannot read properties of undefined (reading 'parse')") about when a message was chosen at once in "Assign Participant" on "Slow 4G" and its text never showed; whether the two belong together is not settled.

<a id="fn-a21"></a>
**f-a21** — Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K3/k3.js`, parts `ends`, `tags`): (1) "Assign Editor" ("Editor Assigned") chosen, the blank entry chosen again, "OK" and "Notify"; (2) an added message with "{$recipientName}" from "Insert Content", chosen in both windows: the emails with the person's name, the discussion's first entry and the Tasks row with "{$recipientName}". Control: a letter sent with its entry chosen, the name in all three (note v2). Cause: `PKPStageParticipantNotifyForm::sendMessage()` compiles the note's text with only the mailable data named by `getEmailVariableNames($template->key)`; that is empty for the stage's "Discussion (…)" template, which a blank entry falls back to, and for an added one, so the variable stays, while the email's body is compiled with all of the mailable's data. `StageParticipantGridHandler::fetchTemplateBody()` hands the same list to the box, hence no tag.

<a id="fn-a22"></a>
**f-a22** — Live-probed 2026-12-30 on this version (OJS, OMP, OPS): note v12.

<a id="fn-a23"></a>
**f-a23** — Live-probed 2026-12-30 on this version (OJS, OMP; `K5/k5.js`, part `stage`): "Section editor" ("Series editor") unticked for Submission in the Roles list: the section's window without those people; the next submission through the wizard with them on Review, Copyediting and Production and not on Submission, none of them emailed; after the window was opened and "Save" pressed, the submission after that without them. Cause: the window offers the groups that hold the first stage, while `SubEditorsDAO::assignEditors()` reads the stored rows and checks only that the person still holds the group; its email goes to assignments whose group works on the Submission stage.

<a id="fn-ojs1"></a>
**f-ojs1** — OJS `locale/en/emails.po` `emails.editorAssign.body`: "…please forward the submission to the review stage by selecting \"Send to Review\" and then assign reviewers by clicking \"Add Reviewer\"."; the decision's label is lib/pkp `editor.submission.decision.sendExternalReview` "Send for Review" (no OJS override). OMP's app body names "Send to Internal Review", OMP's `editor.submission.decision.sendInternalReview` label. Live-probed 2026-09-22 (journal and press): the received email and Settings › Workflow › Emails › "Editor Assigned (Auto)" say "Send to Review"; the Submission stage's button reads "Send for Review" for the Editor and the Section Editor; the press's email and button both read "Send to Internal Review". Live-probed 2026-12-30 on this version (OJS, `K5/k5.js`, parts `auto`, `mailable`, `pointers`, `french`): letter and button as above; the stage's three buttons "Send for Review", "Accept and Skip Review" and "Decline Submission", "Send for Review" alone for an editor limited to recommending; the French letter naming the French button.
Issue report: [pkp-e2e#346](https://github.com/pkp/e2e/issues/346) ([docs/issues/U35-OJS1-assigned-email-names-send-to-review.md](../../../../docs/issues/U35-OJS1-assigned-email-names-send-to-review.md)).

<a id="fn-ops1"></a>
**f-ops1** — OPS `registry/userGroups.xml` gives the manager group `stages="5"`, OJS and OMP none. Live-probed 2026-09-19 (all three apps, the Production stage's "Assign"): the preprint server's role list "Preprint Server manager, Moderator, Author", the journal's and press's without their manager role; seen before on 2026-09-04 (OPS, the notifications probes). Live-probed 2026-09-19 (the Roles screen): the manager row's stage boxes ticked on OPS only (note m). Live-probed 2026-09-22 (all three apps, every stage's "Assign" and the Roles screen): as on 2026-09-19. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K1/k1.js`, parts `offered`, `newctx`): the same.

<a id="fn-ops3"></a>
**f-ops3** — Live-probed 2026-09-22 (two preprint servers): editors seeded on a draft (two Preprint Server managers, three Moderators, one holding both roles, one who ticked the opt-out) and the draft submitted by its author: nobody got "You have been assigned as a moderator…", only "A new submission needs an editor to be assigned: …"; a manager who submitted as "Preprint Server manager" got the same; a submission seeded on the install's first server, with its Moderators assigned automatically, logged no such email. "Moderator Assigned (Auto)" is listed and opens in "Edit Template". Cause: note l; the template itself asks the moderator to post the preprint. Live-probed 2026-12-30 on this version (OJS, OMP, OPS; `K5/k5.js`, parts `auto`, `mailable`, `fresh`): with Moderators ticked nobody emailed; with nobody ticked the managers' email sent, also with Moderators already on the draft (the same on a journal and a press).
Issue report: [pkp-e2e#314](https://github.com/pkp/e2e/issues/314) ([docs/issues/U35-OPS3-moderator-assigned-email-never-sent.md](../../../../docs/issues/U35-OPS3-moderator-assigned-email-never-sent.md)).

<a id="fn-ops4"></a>
**f-ops4** — Live-probed 2026-10-01 (Rules 6a, 8d, 11a; scenario 6; preprint server on `main` and `stable-3_5_0`, PKP's default dataset, as `dbarnes`, kept walk `shared/playwright/checks/issues/participant-notice-lands-in-stage-box/walk.js`): on submission 1's Production stage, "Assign" (a Moderator) and "Edit" (the recommend-only box ticked, then unticked) each showed their notice at the top right; every "Notify" press (three in a row, and one more after a later "Edit") showed nothing at the top right and one box headed "Notification" reading "Notification sent to users." at the top of the main column, above the stage's discussions list, the boxes never piling up; the box went away at the next "Edit" "OK" and on a reload. Control: a journal (submission 5) and a press (submission 4) showed every notice at the top right, their Production box keeping its own text. The test runs of 2026-09-22 had seen the box once, after scenario 6's "Notify", and the top right in the next full run. Cause: the stage's `pages/workflow/components/primary/WorkflowNotificationDisplay.vue` refetches on every data change (`useDataChanged(() => fetch())`, added in d61faa2b2e, 2024-12-16) without the `if (requestBody)` guard its mount-time watch has; for OPS `getRequestOptionsPerStage()` returns null, so it posts `notification/fetchNotification` with no `requestOptions`, and `NotificationHandler::fetchNotification()` then returns the user's trivial notices and deletes them. The page's own fetch on `notifyUser` (note k) races it. "Assign" and "Edit" answer with a data-changed event, on which `AjaxModalWrapper.vue` triggers `notifyUser` before the window closes, so the page's fetch wins; "Notify" (`StageParticipantGridHandler::sendNotification()`) answers `stageStatusUpdated`, and `AjaxFormHandler` triggers `formSubmitted` (the window closes and the data-change callbacks run) before `notifyUser`, so the component's fetch wins. A journal's or press's component posts options filtered by the context, which a trivial notice (stored with no context) never matches. 3.4 read in the code only: its Production tab's in-place notification posts options, so no box. Proposed fix: guard the data-change callback with `if (requestBody.value)`; tried on `main` (three apps) and `stable-3_5_0` (OPS): every notice at the top right, the journal's and press's box unchanged. Live-probed 2026-12-30 on this version : note v8.
Issue report: [pkp-e2e#347](https://github.com/pkp/e2e/issues/347) ([docs/issues/U35-OPS4-participant-notice-lands-in-stage-box.md](../../../../docs/issues/U35-OPS4-participant-notice-lands-in-stage-box.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Participants panel | workflow → any stage → right-hand column, "Participants" | VUE-043, GRID-054 |
| "Assign" | the panel's heading | AFFW-466 |
| "Assign Participant" / "Edit Assignment" window, "Cancel" / "OK" | "Assign"; row menu "Edit" | AFFW-671 |
| "Locate a User": role list, name box, "Search", list of people | "Assign Participant" window | AFFW-672, AFFW-679, AFFW-680, GRID-055 |
| "Assignment privileges" box | "Assign Participant"; "Edit Assignment" | AFFW-673 |
| "Permissions" box | "Assign Participant"; "Edit Assignment" | AFFW-674 |
| "No changes can be made to this participant" | "Edit Assignment" | AFFW-675 |
| Predefined message and "Message" | "Assign Participant" | AFFW-676 |
| "Edit" | row menu | AFFW-468 |
| "Notify" and its window ("Notify" button, predefined message, "Message") | row menu | AFFW-469, AFFW-677, AFFW-678 |
| "Remove" and the "Remove Participant" dialog | row menu | AFFW-471, AFFW-472 |
| "Login As" / "Logout as {name}" | row menu; top of the panel — owned by *Login & sessions* | AFFW-470, AFFW-467 |
| "Editor Assigned (Auto)" email | sent on submission to automatically assigned editors | MAIL-024 |
| The "needs an editor" task, cleared by an editor assignment | header Tasks panel | NOTIF-039 |
| The assignee's "You have been assigned as an editor…" task | never raised (A6) | NOTIF-046 |
| Per-stage "An editor must be assigned…" notices | written, shown on no screen (note o) | NOTIF-014, NOTIF-016, NOTIF-017, NOTIF-018 |
| Dashboard "Assign Editor" | editorial dashboard, activity cell — owned by *Submissions dashboard* | — |

## Reference — code anchors

- UI library: `lib/ui-library/src/managers/ParticipantManager/` (`ParticipantManager.vue`, `participantManagerStore.js`, `useParticipantManagerConfig.js`, `useParticipantManagerActions.js`, `ParticipantManagerItemInfo*.vue`, `ParticipantManagerActionButton.vue`) · `src/composables/useCurrentUser.js` (`hasCurrentUserAtLeastOneAssignedRoleInStage`, `canCurrentUserEditParticipant`) · `src/composables/useLegacyGridUrl.js` · `src/components/Modal/AjaxModalWrapper.vue` · `src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorial{OJS,OMP,OPS}.js` · `src/pages/dashboard/dashboardPageStore.js` (`participantAssign`)
- Legacy handlers and forms: `lib/pkp/controllers/grid/users/stageParticipant/StageParticipantGridHandler.php` · `form/AddParticipantForm.php` · `form/PKPStageParticipantNotifyForm.php` · `lib/pkp/controllers/grid/users/userSelect/UserSelectGridHandler.php` · `UserSelectGridCellProvider.php`
- Templates and scripts: `lib/pkp/templates/controllers/grid/users/stageParticipant/addParticipantForm.tpl` · `…/form/notify.tpl` · `lib/pkp/templates/controllers/grid/users/userSelect/searchUserFilter.tpl` · `userSelectRadioButton.tpl` · `lib/pkp/js/controllers/grid/users/stageParticipant/form/StageParticipantNotifyHandler.js` · `AddParticipantFormHandler.js` · `lib/pkp/js/controllers/form/FormHandler.js`
- Model and services: `lib/pkp/classes/stageAssignment/StageAssignment.php` · `Repository.php` (`build`) · `lib/pkp/classes/security/Validation.php` (`canEditParticipant`) · `lib/pkp/classes/user/Collector.php` (`filterExcludeSubmissionStage`, `assignedTo`) · `lib/pkp/classes/user/Repository.php` (`stageAssignmentsForUsers`) · `lib/pkp/api/v1/submissions/PKPSubmissionController.php` (`getParticipants`) · `lib/pkp/classes/submission/maps/Schema.php` (`getPropertyStages`)
- Messages: `lib/pkp/controllers/grid/queries/traits/StageMailable.php` · `lib/pkp/classes/mail/mailables/Discussion{Submission,Review,Copyediting,Production}.php` · `lib/pkp/classes/emailTemplate/Collector.php` (`alternateTo`) · `lib/pkp/classes/query/Query.php` · `QueryParticipant.php` · `lib/pkp/classes/notification/managerDelegate/QueryNotificationManager.php` · `lib/pkp/classes/mail/Mailer.php` (`sendSymfonyMessage`) · each app's `registry/emailTemplates.xml`
- Automatic assignment and its email: `lib/pkp/classes/context/SubEditorsDAO.php` (`assignEditors`) · `lib/pkp/classes/mail/mailables/EditorAssigned.php` · each app's `registry/emailTemplates.xml` (`EDITOR_ASSIGN`) and `locale/en/emails.po`
- Notices: `lib/pkp/classes/notification/managerDelegate/EditorAssignmentNotificationManager.php` · `lib/pkp/classes/notification/PKPNotificationManager.php` (`getDecisionStageNotifications`) · `ojs/pages/workflow/WorkflowHandler.php` (`getEditorAssignmentNotificationTypeByStageId`, uncalled)
- Roles: `lib/pkp/controllers/grid/settings/roles/form/UserGroupForm.php` · each app's `registry/userGroups.xml`
- App divergence points checked: no app subclasses or overrides any class, template or component above (note b); the apps differ in `registry/userGroups.xml`, `registry/emailTemplates.xml` and their locale files alone.
