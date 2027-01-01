---
name: editorial-decision-recording
status: verified
---

# Editorial decision recording {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every decision button on a submission's workflow ("Send for Review",
"Accept Submission", "Decline Submission", "Send To Production" and the
rest) leads to the same guided **decision wizard**: a full page, not a
window, that walks the editor through one page per thing the decision
does. An email page ("Notify Authors", "Notify Reviewers") holds a prefilled
letter the editor may edit, attach files to or skip; a "Select Files" page
lists the files to carry into the next stage, already ticked; on a journal
that charges a publication fee an accept decision opens with a "Request
Payment" page. "Record Decision" on the last page records the decision,
sends the emails that were not skipped, copies the ticked files and closes
on a window that says what happened. An editor whose participation is
limited to recommendations goes through the same wizard with one page,
"Notify Editors", and records a recommendation instead. <sup>a</sup>

This spec covers the wizard itself: its pages and their order for each
decision, the email composer (templates, recipients, "Attach Files", "Insert
Content", the language switch), the "Select Files" page, the footer's
"Cancel", "Previous", "Continue" and "Record Decision", the closing window,
and what every recording leaves behind (the emails and who gets them, the
Activity Log line, the author's task, the promoted files). Which buttons a
stage offers to whom, and what the recorded decision does to that stage
(the round, the files lists, the status), belong to the stage specs:
*[Submission stage](U25-submission-stage.md#send-to-review)*,
*[Review stage & rounds](U26-review-stage-and-rounds.md#decisions)*,
*[Copyediting stage](U32-copyediting-stage.md#send-to-production)* and
*[Production stage](U33-production-stage.md#move-to-copyediting)*. The
windows in which a discussion or a reply is written are
*[Discussions](U37-tasks-and-discussions.md)*' own and share nothing with
this composer (Cross-feature interactions). <sup>a</sup> <sup>w</sup>
<sup>v1</sup>

A preprint server installs the wizard for its two Production-stage decisions
alone, "Decline Submission" and "Revert Decline", each a one-page wizard
("Notify Authors"): it has no review stage, no Reviewer role and no
recommendation controls, so no "Notify Reviewers", "Notify Editors" or
"Select Files" page appears there, and its "Attach Files" window offers
"Upload File" and "Library Files" only (Rule 6) [OPS1](#ops1). <sup>v</sup>

## Actors & permissions

"Deciding editor" and "recommending editor" are the
[glossary's](GLOSSARY.md#roles-and-access). Who is offered which button is
each stage spec's business; the rows below record what the wizard itself
admits, refuses and offers once a button is pressed or its address typed
(Rule 12). <sup>b</sup> <sup>w</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the wizard and record a decision** | • Journal Manager; Editor; Site Administrator: every submission, assigned or not, but for the next two cases<br>• A Journal Manager or Editor on a submission they are assigned to only as its Author: the decision buttons are offered and the decision is refused ⚠ [→ Workflow screen & stage access A13](U24-workflow-screen-and-stage-access.md#a13)<br>• An Editor assigned to a submission with the limit to recommendations {OJS OMP}: a recommending editor there, with "Send for Review" (on a press "Send to Internal Review") on Submission, the recommend buttons on Review and no decision on Copyediting and Production<br>• Production editor {OJS OMP}: every submission they are not assigned to, like a Journal Manager; one assigned to the submission as Production editor, on Copyediting and Production only<br>• Section Editor; Guest Editor {OJS}: when assigned to the submission's active stage and not limited to recommendations<br>• On a preprint server: Preprint Server Manager, and a Moderator assigned to the preprint and not limited to recommendations; a Moderator so limited is offered no decision, a typed decision address answers the access-denied page reading "You do not have permission to record this decision on this submission." [OPS1](#ops1)<br>• Everyone: only while the decision's stage is the submission's active one (Rule 12), and never on a published submission: the wizard opens and "Record Decision" is refused (Rule 10) <sup>b</sup> <sup>v2</sup> <sup>v3</sup> <sup>v17</sup> |
| **Record a recommendation** ("Recommend Accept", "Recommend Decline", "Recommend Revisions"; Rule 13) | • Recommending editors: on a review stage (a press's Internal Review too), only while a deciding editor is also assigned to that stage; without one the buttons are not offered and the typed address answers a bare "404 Not Found" page<br>• Deciding editors {OJS OMP}: no button offers it, but the typed address of a recommendation opens the page and records one ⚠ [A24](#a24)<br>• On a preprint server: nobody; the server records no recommendations at all, and a typed recommendation address reads "This decision could not be found. Please provide a recognized decision type." [OPS1](#ops1) <sup>b</sup> <sup>p</sup> |
| **Record "Send for Review" as a recommending editor** (Submission stage; on a press "Send to Internal Review") | • Recommending editors: the button is offered and the wizard accepts it as a real decision, the one exception to the row above; on a press the accepted decision is "Send to Internal Review", and "Send to External Review" typed by address is refused "You do not have permission to record this decision on this submission." That the button is offered at all is *[Submission stage](U25-submission-stage.md#a2)*'s open question <sup>b</sup> |
| **Reach the wizard by its address without the right** | • Copyeditor, Layout Editor, Proofreader and the other assistant roles; Reviewer; Author; Reader: the access-denied page reading "The current role does not have access to this operation."<br>• A Section Editor or Guest Editor not assigned to the submission: the access-denied page reading "You must be assigned to this submission in order to record an editorial decision."<br>• A recommending editor, for a decision; a Journal Manager or Editor assigned to the submission only as its Author: the access-denied page reading "You do not have permission to record this decision on this submission."<br>• Anyone, for a decision of another stage than the submission's active one: the access-denied page reading "The submission is not at the appropriate stage of the workflow to take this decision." (Rule 12)<br>• Anyone, for a decision number the journal does not have: the access-denied page reading "This decision could not be found. Please provide a recognized decision type." <sup>b</sup> <sup>v4</sup> |
| **Change the "To" list of an email page** (Rule 4) | • Whoever opened the wizard, on "Notify Reviewers" only; "Notify Authors" and "Notify Editors" list their recipients as fixed chips <sup>e</sup> |
| **Skip an email page** ("Skip this email"; Rule 3) | • Whoever opened the wizard, on "Notify Authors" and "Notify Reviewers"; "Notify Editors" cannot be skipped <sup>c</sup> <sup>p</sup> |
| **Attach files, insert content, load a template, switch the language** (Rules 5–8) | • Whoever opened the wizard, on every email page; the "Find Template" search of a Section Editor, Guest Editor {OJS}, Series Editor {OMP} or Moderator {OPS} is refused, whether or not they are limited to recommendations (Rule 7) <sup>d</sup> <sup>v6</sup> |
| **Choose the files to carry over** ("Select Files"; Rule 9) | • Whoever opened the wizard, on the decisions that have the page (Rule 2) <sup>i</sup> |
| **"Cancel", "Previous", "Continue", "Record Decision"** (Rules 10–11) | • Whoever opened the wizard <sup>j</sup> <sup>k</sup> |
| **Read the outcome** | • Author: the email arrives in their mailbox. On a journal or press it is listed again on the "Notifications" list of their review stage ([→ the author's letters](U26-review-stage-and-rounds.md#author-emails)), and a revision decision also puts a task in their header Tasks panel (Side effects); on a preprint server the mailbox is the only place<br>• Deciding editors: a recommendation arrives as an email and as a discussion on the stage, with a row in their header Tasks panel (Side effects), and is listed in the "Recommendation" box ([→ recommendations](U26-review-stage-and-rounds.md#recommendations))<br>• Everyone with the Activity Log: the decision's line (Side effects) <sup>m</sup> <sup>o</sup> |

## Fields & validation

The email pages share one composer; the other pages are a list of tick
boxes ("Select Files"), one choice ("Require New Review Round", opened
before the wizard) or one choice ("Payment", a journal's first page).
<sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Email Templates" (email page, above the message) | no | A heading over a list of template buttons, each a name and the first 70 characters of its text: the decision's own template first (its name is the table in Side effects), then any template a manager set up as an alternative to it. Pressing one replaces "Subject" and "Message" after a short pause (Rule 7) <sup>d</sup> |
| "Find Template" (under the heading) | no | A search box over every email template of the journal, by words in the subject or text, not in the name shown ⚠ [A20](#a20); it searches by itself shortly after the typing stops; ten results show with "{n} more" to unfold the rest; while it looks the list reads "Searching"; the search of a Section Editor, Guest Editor {OJS}, Series Editor {OMP} or Moderator {OPS} is refused (Rule 7) <sup>d</sup> <sup>v6</sup> |
| "Switch to {language}" (under the templates) | no | Shown only when the journal has more than one form language: the line "Switch to:" with a link named after the other language ("French"); pressing it asks for confirmation and reloads the default template in that language (Rule 8) <sup>h</sup> |
| "To" | fixed, or at least one | The recipients as chips; on "Notify Authors" and "Notify Editors" they cannot be changed. On "Notify Reviewers" each chip has a remove control. Typing a letter of a removed reviewer's name in the box offers them again; pressing the empty box lists nobody. With every reviewer removed, "Record Decision" is refused with the banner "There was a problem with the Notify Reviewers step.", and "View Error" opens the page, where the box reads "None" and carries no message ⚠ [A7](#a7) (Rule 4) <sup>e</sup> |
| "Add CC/BCC" → "CC", "BCC" | no | Pressing "Add CC/BCC" replaces the link with two empty boxes labelled "CC:" and "BCC:"; addresses typed there, comma-separated, go on the email. A word that is not an email address is refused on "Record Decision" with "This is not a valid email address." under the box. "Skip this email" and back hides both boxes and keeps their addresses ⚠ [A17](#a17) (Rule 3) <sup>j</sup> |
| "Subject:" | yes | Prefilled from the template with its placeholders filled in (the journal's name, the title); emptied, "Record Decision" is refused with "This is not a valid string. This field is required." under the box and the page's banner (Rule 10) <sup>d</sup> <sup>j</sup> |
| "Message" | yes | Rich text (bold, italic, superscript, subscript, link) prefilled from the template, shown with its placeholders filled in (Rule 5); its toolbar adds "Insert Content" (Rule 5) and "Attach Files" (Rule 6). Emptied, "Record Decision" is refused like the subject <sup>d</sup> <sup>g</sup> <sup>j</sup> |
| Attached files (under the message) | no | One chip per attached file with its name (a library file's: Rule 6) and a remove cross ("Remove {file}"); a file the wizard cannot find at recording time is refused with "The file {file} could not be attached." <sup>f</sup> |
| "Select Files" tick boxes | no | One box per listed file; the page opens with the decision's default ticks (Rule 2) and records with none ticked (Rule 9) <sup>i</sup> |
| "Require New Review Round" (the window before "Request Revisions"; not on a press's Internal Review, Rule 14) | yes, preselected | Two options, "Revisions will not be subject to a new round of peer reviews." (preselected when the window first opens, Rule 14) and "Revisions will be subject to a new round of peer reviews."; "Next" opens the wizard for the chosen decision (Rule 14). For a recommending editor the options read "Revisions should not be subject to a new round of peer reviews." and "Revisions should be subject to a new round of peer reviews." <sup>q</sup> |
| "Payment" ("Request Payment" page) {OJS} | yes, preselected | Two options, "Request publication fee ({amount} {currency})" (preselected) and "Waive" (Rule 16) <sup>s</sup> |

## Rules & state

<a id="page"></a>
1. **The wizard is a page of its own.** Pressing a decision button leaves
   the workflow for a full page whose heading is the decision's name
   followed by the current page's name, "Accept Submission: Notify
   Authors", or the decision's name alone when the wizard has one page;
   under it one sentence says what the decision does (Rule 11's table).
   A step rail lists the pages in order, numbered ("1 Notify Authors",
   "2 Select Files"). A page passed with "Continue", or skipped, shows a
   check in place of its number and is a button back to it. The current
   page keeps its number. So does the last page reached, which is a button
   too once the editor has gone back. A page not yet reached is plain text
   that ignores a click. In a narrow window the rail collapses to the
   current page with a "{n}/{total} steps" count and a button that unfolds
   it. A wizard with one page shows no rail: its panel stands directly
   under the sentence. The breadcrumb reads Dashboard › the submission (its
   authors and title, cut to 50 characters) › the decision. Each page is a
   panel headed by the page's name and a sentence of guidance, and the
   footer's buttons sit under it (Rule 10). <sup>a</sup>
<a id="pages"></a>
2. **Which pages each decision has.** The wizard builds its pages from what
   the decision does; the table gives the buttons, the pages in order and
   the default ticks. The stage in brackets is where the button lives, and
   the press's Submission-stage "Send to External Review" is the journal's
   "Send for Review" under another name. <sup>c</sup>

   | Button (stage) | Pages, in order | Apps |
   |---|---|---|
   | "Send for Review" (Submission); on a press "Send to External Review" and "Send to Internal Review" | "Notify Authors" · "Select Files": "Submission Files", all ticked | OJS OMP |
   | "Accept and Skip Review" (Submission) | "Request Payment" on a journal charging a publication fee (Rule 16) · "Notify Authors" · "Select Files": "Submission Files", all ticked | OJS OMP |
   | "Decline Submission" (Submission; on a preprint server Production) | "Notify Authors" | all |
   | "Revert Decline" (Submission; on a preprint server Production) | "Notify Authors" | all |
   | "Accept Submission" (Review; a press's Internal Review too) | "Request Payment" on a fee-charging journal · "Notify Authors" · "Notify Reviewers", only when a review is submitted · "Select Files": the round's "Revisions", all ticked; on a press's Internal Review the list reads "No items found." even when the author has uploaded a revision there ⚠ [→ Internal review stage OMP2](U71-internal-review-stage.md#omp2) | OJS OMP |
   | "Request Revisions" (Review), after the choice window (Rule 14; not on a press's Internal Review) under the heading "Request Revisions" or "Resubmit for Review" | "Notify Authors" · "Notify Reviewers", only when a review is submitted | OJS OMP |
   | "Create New Review Round" (Review; a press's Internal Review too), under the heading "New Review Round" ⚠ [A1](#a1) | "Notify Authors" · "Select Files": the round's "Revisions", all ticked; on a press's Internal Review the list reads "No items found." as on "Accept Submission" ⚠ [→ Internal review stage OMP2](U71-internal-review-stage.md#omp2) | OJS OMP |
   | "Cancel Review Round" (Review; a press's Internal Review too) | "Notify Authors" · "Notify Reviewers", only when a reviewer of the round has neither declined nor been cancelled | OJS OMP |
   | "Decline Submission" (Review; a press's Internal Review too) | "Notify Authors" · "Notify Reviewers", only when a review is submitted | OJS OMP |
   | "Revert Decline" (Review; a press's Internal Review too) | "Notify Authors" | OJS OMP |
   | "Send to External Review" (a press's Internal Review) | "Notify Authors" · "Select Files": the internal round's "Revisions", all ticked | OMP |
   | "Send To Production" (Copyediting) | "Notify Authors" · "Select Files": "Copyedited", all ticked, and "Draft Files", none ticked | OJS OMP |
   | "Cancel Copyediting" (Copyediting) <sup>v7</sup> | "Notify Authors" | OJS OMP |
   | "Back To Copyediting" (Production) <sup>v8</sup> | "Notify Authors" | OJS OMP |
   | "Recommend Accept", "Recommend Decline", "Recommend Revisions" (Review), the last after the choice window under the heading "Recommend Revisions" or "Recommend Resubmit for Review"; a press's Internal Review adds "Recommend Send to External Review" | "Notify Editors", which cannot be skipped | OJS OMP <sup>c</sup> |

   "Notify Authors" exists only when an Author whose account is enabled
   is assigned to the stage as the page opens. Every submitted submission
   has one, unless the assignment was removed or the only assigned
   Author's account is disabled. A decision whose only page is missing
   opens with the heading, the sentence and the footer alone, and "Record
   Decision" records it at once ⚠ [A2](#a2). "Notify Reviewers" lists the
   reviewers the table names, a submitted review's row reading "Review
   Submitted", "Review Viewed", "Complete" or "Reviewer Thanked". A round
   with invitations only, or with every review still open, has no such
   page, except on "Cancel Review Round", which lists the invited
   reviewers. That button is there only while no reviewer of the round has
   accepted, declined or submitted; with nobody invited its wizard has
   "Notify Authors" alone. <sup>c</sup>
<a id="email-page"></a>
3. **An email page** opens with the letter ready: "To" filled with the
   page's recipients, "Subject:" and "Message" filled from the decision's
   template (Side effects' table) in the composer's language, and the "Email
   Templates" list above it. At the bottom left of the footer a small link
   reads "Skip this email". Pressing it replaces the letter with the notice
   "This step has been skipped and no email will be sent." and a link "Don't
   skip this email", and, when a page follows, moves to it at once; a
   skipped page keeps its place in the rail, marked like a finished one
   (Rule 1). "Don't skip this email" puts back the default subject and text
   only. Attached files stay and show, and a reviewers list that was emptied
   stays empty. Addresses typed in "CC:" and "BCC:" are kept too, while the
   page shows just the "Add CC/BCC" link ⚠ [A17](#a17). A skipped page sends
   nothing and is never checked for errors (Rule 10). <sup>c</sup>
   <sup>d</sup> <sup>t1</sup>
4. **Recipients.** "Notify Authors" goes to the Authors assigned to the
   stage, "Notify Editors" to the deciding editors assigned to it, both as
   fixed chips. "Notify Reviewers" lists the round's reviewers named in Rule
   2's table, each removable; its letter keeps "{$recipientName}" on screen
   as a marked token, and each reviewer's email carries that reviewer's own
   name, whether or not the text was edited. The lists are made when the
   page opens: a user whose account is disabled by then (Settings › Users &
   Roles › "Disable User") is on none of them. An Author disabled after that
   stays in "To", but the letter goes only to the Authors whose accounts are
   still enabled; the greeting of the letter they receive still names the
   disabled Author. With none left, "Record Decision" shows an error,
   although it records the decision ⚠ [A16](#a16). The same happens when the
   account of a reviewer listed on "Notify Reviewers" is disabled after the
   page opened, and the reviewers listed after that one get no email
   ⚠ [A18](#a18). <sup>e</sup>
<a id="insert-content"></a>
5. **Placeholders and "Insert Content".** The letter shows its placeholders
   as their values: "Dear Alex Author," rather than "Dear
   {$recipientName},", the journal's name, the title, and the editor's
   signature, which is the "Signature" on their own profile or, when that is
   empty, their full name (Settings). The toolbar's "Insert Content" button
   opens a window of that name listing every value the letter may carry,
   each with a description and an "Insert" button that drops it at the
   cursor. A "Search" box keeps only the rows whose value, description or
   placeholder name carries the typed phrase ("recipientName" leaves the
   recipient's name), by itself, shortly after the typing stops; an opening
   bracket typed there empties the whole window ⚠ [A19](#a19).
   <sup>v5</sup> What the window lists:
   - on every page: the journal's name, addresses, initials, contact and
     signature for automated emails; the submission's title, abstract, ID
     and the addresses of its pages; the authors' names; the editor's name,
     email address and signature; the decision's name and description, the
     workflow stage and the review round; the addresses of the dashboard,
     the profile and the page for a lost password;
   - on "Notify Authors" and "Notify Editors": the recipient's name and
     username;
   - on the "Notify Authors" of "Accept Submission", "Request Revisions",
     "Resubmit for Review" and the review stage's "Decline Submission", and
     on "Notify Editors": the reviewers' comments to the author;
   - on "Notify Editors": the recommendation;
   - on "Notify Reviewers": the decision's description in words written for
     reviewers ("We have invited the authors to submit revisions."), in
     place of the one the other pages list.

   The reviewers' comments, the editor's signature and the journal's
   signature for automated emails are listed as raw markup ("\<p\>",
   "\<strong\>", "\<br\>" shown as text), and the mailing address is an
   empty row while the journal has none saved ⚠ [A8](#a8). On a preprint
   server the server's initials are described
   "##emailTemplate.variable.context.contextAcronym##" ⚠ [OPS2](#ops2).
   <sup>g</sup>
<a id="attach-files"></a>
6. **"Attach Files".** The toolbar's "Attach Files" button opens a side
   window titled "Attach Files" with one panel per source, each a heading,
   a sentence and a button <sup>f</sup>:
   - "Upload File" — "Upload a file from your computer." — "Upload File":
     a second window with a dashed drop zone reading "Drag and drop files
     here. Or upload a file", the buttons "Add Files" and "Attach Files"
     (greyed until a file is there) and a "Back" button. "Add Files" takes
     several files at once. While a file uploads its row shows a progress
     bar and "Cancel Upload"; then it shows the file's name with a "Remove"
     button. Files uploaded but not attached are dropped without a question
     when the window is left with "Back" or its close button.
   - "Review Files" — "Attach files that were uploaded by reviewers" —
     "Attach Review Files", on every review-stage decision but "Cancel
     Review Round" and a press's "Send to External Review" on Internal
     Review ⚠ [A25](#a25): rows reading "{reviewer} — {file}" for every
     file a reviewer of the round uploaded, whether or not their review is
     submitted, a "Download" link and a tick box each, or "No items found."
     when no reviewer attached a file; "Attach Selected" (greyed until a
     tick) and "Back".
   - "Submission Files" — "Attach Submission Files": the submission's own
     files by group, the first group's rows shown, and an "Other Files"
     dropdown to switch groups when there is more than one. The groups
     follow the decision: "Submission Files" on the Submission stage
     (sentence "Attach files uploaded by the author in the submission
     stage."); "Revisions" and "Review Files" of the round on a review
     stage ("Attach files uploaded during the submission workflow, such as
     revisions or files to be reviewed."), where "Cancel Review Round"
     lists the files of all the submission's rounds together
     ([A25](#a25)); "Copyedited" and "Draft Files" for "Send To
     Production"; "Draft Files" for "Cancel Copyediting"; "Production Ready
     Files" for "Back To Copyediting". These last three carry the
     Submission stage's sentence ⚠ [A26](#a26). A "Download" link and a
     tick box per row; "Attach Selected" and "Back".
   - "Library Files" — "Attach files from the Submission and Publisher
     Libraries." — "Attach Library Files": the journal's Publisher Library
     files and this submission's Library files (*Submission & Publisher
     Libraries*), one row per file with its type ("Marketing" and the
     rest) beside its name, a "Download" link and a tick box, or "No items
     found." when the libraries are empty; "Attach Selected" and "Back".
     The attached file goes by its stored file name, not by the name in
     this list ⚠ [A27](#a27).

   Attaching closes both windows and adds a chip per file under the message;
   the cross on a chip removes it. On a preprint server the window offers
   "Upload File" and "Library Files" alone [OPS1](#ops1).

   A reviewer's file attached to the authors' letter on a review-stage
   decision is listed for the author afterwards under "Reviewer Files" in
   their "Read Review" window, which exists for a submitted open review
   only ([→ reading reviews as the author](U26-review-stage-and-rounds.md#author-read-review));
   with an anonymous review the author sees nothing of it, and the letter
   on their "Notifications" list names no attachment. <sup>f</sup>
   <sup>v9</sup>
<a id="templates"></a>
7. **Loading a template.** The list under "Email Templates" holds the
   decision's own template and its alternatives. "Find Template" searches
   the subject and text of every email template of the journal, not the name
   shown in the list ⚠ [A20](#a20), by itself shortly after the typing stops
   (ten results, then a "{n} more" button). The predefined messages of
   discussions are email templates too, so the search finds them
   ([→ predefined messages](U37-tasks-and-discussions.md#templates-in-window)):
   on a journal or press "Request Copyedit" and "Assign Editor" by their
   names, "Ready for Production" by "Request" and "Discussion (Copyediting)"
   by "Discussion"; on a preprint server "Discussion (Production)" by
   "Discussion". The search of a Section Editor, Guest Editor {OJS}, Series
   Editor {OMP} or Moderator {OPS} is refused as soon as the typing stops,
   without Enter: an "Error" window reading "You are not authorized to
   access the requested resource." with "OK", after which the phrase stays
   in the box over an empty list until "Clear search phrase" is pressed or
   the phrase is deleted from the box ⚠ [A9](#a9). A Journal Manager's or
   Editor's search works. The wizard sends whatever is loaded: the mail and
   the Activity Log's "An email has been sent: {subject}" row carry the
   loaded template's subject. Pressing a template replaces "Subject:" and
   "Message" after a short pause during which the letter is greyed; anything
   typed before is lost without a prompt. <sup>d</sup> <sup>v6</sup>
8. **Switching the language.** When the journal has a second form language,
   a line "Switch to:" with a link named after the other language ("French")
   appears under the templates. Pressing the link asks "Switch to
   {language}" / "Are you sure you want to change to {language} to compose
   this email? Any changes you have made to the subject and body of the
   email will be lost." with a highlighted "Switch to {language}" and
   "Cancel"; confirming reloads the decision's default template in that
   language, the recipients' names with it, and the email goes out in it;
   addresses typed in "CC:" stay, their box in view; the "Email Templates"
   entry above keeps its snippet in the first language ⚠ [A10](#a10). The
   seeded journal has one form language, so no link shows there.
   <sup>h</sup>
<a id="select-files"></a>
9. **"Select Files".** The page is headed "{Decision}: Select Files" with
   the decision's own sentence beneath; its panel "Select Files" opens
   with "Select files that should be sent to the review stage." ("…to the
   copyediting stage.", "…to the production stage."; on a press "…to the
   internal review stage." too; "New Review Round": "Select files that
   should be sent for review.") and one list per group named in
   Rule 2, each row a file with its type, a "Download" link, a tick box
   and the line "Uploaded by {username} on {date}", which names the
   uploader by their account's username where a name would be expected
   ⚠ [A12](#a12). Recording copies every ticked file into the
   destination list of the next stage (the review round's files, "Draft
   Files", "Production Ready Files") and leaves the originals in place;
   the copies appear once the closing window shows. With nothing
   ticked the decision records and nothing is copied: "Send To
   Production" on a submission with no copyedited file lists the draft
   file unticked and records with an empty "Production Ready Files".
   <sup>i</sup> <sup>t1</sup>
<a id="footer"></a>
10. **The footer.** From left to right: "Skip this email" (email pages only,
    Rule 3), a warning-styled "Cancel", "Previous" (from the second page
    on), and "Continue", which becomes the highlighted "Record Decision" on
    the last page. "Continue" and the rail move freely; nothing is checked
    until "Record Decision". Then every page with a problem gets a warning
    banner at the top of the wizard, "There was a problem with the {page}
    step." with a "View Error" link that opens that page, and the failing
    box carries its message ("This is not a valid string. This field is
    required." under an emptied subject or message, "This is not a valid
    email address." under "CC:" or "BCC:", "The file {file} could not be
    attached." under the chips; an emptied reviewers list alone gets the
    banner and no message, Fields' "To" row); the decision is not recorded
    until every banner is cleared. Each banner leaves when the last failing
    box of its page is corrected, without another "Record Decision". While
    the recording runs a spinner shows beside the buttons and all of them
    are greyed; a second press does nothing. A wizard whose submission has
    moved to another stage since it was opened (another editor recorded
    first) is refused on "Record Decision" with an error window reading "The
    submission is not at the appropriate stage of the workflow to take this
    decision.", and stays open on its page after "OK". One whose submission
    is still in the stage is recorded, although another decision came first
    ⚠ [A21](#a21). Every decision on a published submission is refused, with
    "You can not record a decision or recommend a decision for this
    submission because it has already been published.": nothing is recorded
    or sent. Which stages of a published submission still offer their
    buttons is
    [→ a published submission](U24-workflow-screen-and-stage-access.md#done);
    a posted preprint offers none, so there only a typed address meets the
    refusal. <sup>j</sup> <sup>v3</sup>
11. **Cancelling and finishing.** "Cancel" asks "Cancel Decision" / "Are you
    sure you want to cancel this decision?" with a warning-styled "Cancel
    Decision" and "Keep Working"; confirming returns to the workflow page
    with nothing recorded and nothing sent. Leaving through the breadcrumb,
    the side menu, the browser's Back or a reload asks nothing and drops
    what was typed. "Record Decision" ends on a window titled with the
    decision's closing words and one control, the link "View Submission
    Summary". It opens the submission's workflow on its current stage or
    round: Copyediting after "Accept Submission", the new round after "New
    Review Round", the review round or Submission after "Cancel
    Copyediting". On a preprint server it opens Production, or "Title &
    Abstract" after a decline
    (*[Production stage](U33-production-stage.md#decline)*). A decision
    whose address was typed (Rule 12) offers "View Submission" and "View All
    Submissions" instead. The sentence under the heading and the closing
    window's words per decision: <sup>k</sup> <sup>l</sup>

    | Decision | Sentence under the heading | Closing window: title · message |
    |---|---|---|
    | "Send for Review" | "This submission is ready to be sent for peer review." | "Sent for Review" · "The submission, {title}, has been sent to the review stage. The author has been notified, unless you chose to skip that email."; on a press, where the button and the heading read "Send to External Review", "Sent for External Review" · "The submission, {title}, has been sent to the external review stage." |
    | "Send to Internal Review" {OMP} | "This submission is ready to be sent for internal review." | "Sent for Internal Review" · "The submission, {title}, has been sent to the internal review stage. The author has been notified, unless you chose to skip that email." |
    | "Accept and Skip Review" | "Accept this submission for publication and skip the review stage. This decision will send the submission to the copyediting stage." | "Skipped Review" · "The submission, {title}, skipped the review stage and has been sent to the copyediting stage. The author has been notified, unless you chose to skip that email." |
    | "Decline Submission" (Submission stage; a preprint server) | "This submission will be declined for publication. No further review will be conducted and the submission will be archived." | "Submission Declined" · "The submission, {title}, has been declined and sent to the archives. All notifications have been sent, except any you chose to skip." |
    | "Revert Decline" (Submission stage; a preprint server) | "Revert a previous decision to decline this submission and return it to the active editorial process. The author has been notified, unless you chose to skip that email." | "Submission Reactivated" · "The submission, {title}, is now active in the submission stage. The author has been notified, unless you chose to skip that email." (on a preprint server the stage named is one the server has not got: *[Production stage](U33-production-stage.md#ops2)*) |
    | "Accept Submission" | "This submission will be accepted for publication and sent for copyediting." | "Submission Accepted" · "The submission, {title}, has been accepted for publication and sent to the copyediting stage. All notifications have been sent, except any you chose to skip." |
    | "Request Revisions" | "The author must provide revisions before this submission will be accepted for publication." | "Revisions Requested" · "Revisions for the submission, {title}, have been requested. All notifications have been sent, except any you chose to skip." |
    | "Resubmit for Review" | "The author must provide revisions that will be sent for another round of review before this submission will be accepted for publication." | "Revisions Requested" · "Revisions for the submission, {title}, have been requested. A decision to send the revisions for another round of reviews was recorded. All notifications have been sent, except any you chose to skip." |
    | "New Review Round" | "Open another round of review for this submission." | "Review Round Created" · "A new round of review has been created for the submission, {title}. The author has been notified, unless you chose to skip that email." |
    | "Cancel Review Round" | "Cancel the current round of review and send the submission back to the last round of review. If this is the first review round, it will be sent back to the submission stage." <sup>v10</sup> | "Cancelled the latest round of review." · "The review round for the submission, {title}, has been cancelled. All notifications have been sent, except any you chose to skip." |
    | "Decline Submission" (Review) | "This submission will be declined for publication. The peer review stage will be closed and the submission will be archived." | "Submission Declined" · as above |
    | "Revert Decline" (Review) | as above | "Submission Reactivated" · "The submission, {title}, is now an active submission in the review stage." |
    | "Send to External Review" (a press's Internal Review) | "This submission is ready to be sent for peer review." | "Sent for External Review" · "The submission, {title}, has been sent to the external review stage." |
    | "Send To Production" | "Send this submission to the production stage to be prepared for publication." | "Sent to Production" · "The submission, {title}, was sent to the production stage. The author has been notified, unless you chose to skip that email." |
    | "Cancel Copyediting" <sup>v7</sup> | "Send this submission back from the copyediting stage." | "Sent Back from Copyediting" · "The submission, {title}, was sent back from the copyediting stage. The author has been notified, unless you chose to skip that email." |
    | "Back To Copyediting" <sup>v8</sup> | "Send this submission back to the copyediting stage." | "Sent Back to Copyediting" · "The submission, {title}, was sent back to the copyediting stage. The author has been notified, unless you chose to skip that email." |
    | "Recommend Accept" / "Recommend Decline" / "Recommend Revisions" / "Recommend Resubmit for Review" / "Recommend Send to External Review" {OMP} | "Recommend that this submission be accepted for publication and sent for copyediting." / "Recommend that the submission be declined for publication." / "Recommend that revisions be requested from the author before this submission is accepted for publication." / "Recommend that the author is asked to submit revisions for another round of review." / "Recommend that this submission be sent to the external review stage." | "Recommendation Submitted" · "Your recommendation has been recorded and the deciding editor(s) have been notified." <sup>l</sup> |

12. **Only from the active stage.** The wizard's address is
    `{journal path}/decision/record/{submission id}?decision={decision number}`,
    a review-stage decision adding `&reviewRoundId={round id}`. The round's
    id is a number of the install's own, not the 1 of "Round 1". A pressed
    button shows both numbers in the address bar. On a past round no one has
    a decision button, a Journal Manager included. For a round without a
    button, open the round's own entry in the workflow's side menu: the
    address ends `workflowMenuKey=workflow_3_{round id}` (Review; on a press
    External Review). The scenarios' footnote gives the decision numbers.
    Opened for a submission whose active stage is not the decision's (a
    decision of another stage, a bookmarked page after the submission moved
    on), it answers the access-denied page "The submission is not at the
    appropriate stage of the workflow to take this decision." A review-stage
    decision typed without its round's number, or with one that is missing
    or another submission's, answers a bare "404 Not Found" page. So do
    "Cancel Review Round" typed for a round where a reviewer has accepted,
    declined or submitted, and a recommendation typed with no deciding
    editor assigned (Actors). Typed with a past round of the current stage,
    the decision opens the wizard with that round's reviewers, and "Record
    Decision" records it with that round's reviewers and files
    ⚠ [A11](#a11). The page checks the stage, not the submission's status,
    when it opens, and "Record Decision" refuses a published submission
    alone (Rule 10). So "Revert Decline" records on a submission that is not
    declined, closing on "Submission Reactivated" and emailing the author
    each time ⚠ [A6](#a6): after a real reversal, when the browser's Back, a
    reload of the page or a second tab where it was already open brings the
    page back; on a submission never declined, when its address is typed.
    <sup>b</sup> <sup>s1</sup> <sup>v3</sup>
<a id="recommendation"></a>
13. **Recording a recommendation.** The "Notify Editors" page is headed with
    the sentence "Send a message to the deciding editors to let them know
    the recommendation. Explain why this recommendation was made in response
    to the recommendations and comments submitted by reviewers."; its letter
    is the "Recommendation Made" template, whose text names the
    recommendation ("My recommendation is: Accept Submission."), and its
    "To" chips are the deciding editors of the stage. It has no "Skip this
    email". "Record Decision" sends the letter, opens a discussion in the
    stage's "Review Discussions" list, named with the letter's subject, the
    letter and its attached files as its first message, and lists the
    deciding editors under "Participants" but not the recommending editor
    who wrote it ⚠ [A4](#a4); the closing window reads "Recommendation
    Submitted". Back on the round, the recommending editor's
    "Recommendation" box shows the name of their own recommendation, "Accept
    Submission", with a "Change decision" button that brings the
    recommendation buttons back (a press's Internal Review adds "Recommend
    Send to External Review"); a second recording replaces the first on both
    editors' boxes and opens a further discussion, so the deciding editor's
    list holds one "Editor Recommendation" per recording
    ([→ recommendations](U26-review-stage-and-rounds.md#recommendations)).
    The submission stays in its stage and round, and its own status is
    unchanged. The box "Round 1 Status" now reads "New editorial
    recommendations have been submitted." or, once every recommending editor
    has answered, "All recommendations are in and a decision is needed."
    ([→ the round status box](U26-review-stage-and-rounds.md#round-status)).
    <sup>p</sup> <sup>v11</sup>
14. **The choice before "Request Revisions".** "Request Revisions" and
    "Recommend Revisions" open a side window titled "Request Revisions"
    with the choice "Require New Review Round" (Fields) and a "Next"
    button; "Next" opens the wizard under the heading of the chosen
    decision, "Request Revisions" or "Resubmit for Review" ("Recommend
    Revisions" or "Recommend Resubmit for Review"). The window's close
    control abandons the choice with nothing opened. Opened again on the
    same page, the window has the option chosen before it was closed; after
    a reload the first option is preselected. On a press's Internal
    Review both buttons open their wizard at once: the internal round has
    no "Resubmit for Review" and no window. <sup>q</sup>
15. **The minimum-reviews warning** {OJS OMP}. On a journal whose review
    setup names a "Minimum Confirmed Reviews Required" above zero, "Accept
    Submission", "Request Revisions" and "Create New Review Round" pressed
    on a round with fewer confirmed reviews (rows "Complete" or "Reviewer
    Thanked") than that number first ask "Proceed Without Minimum Confirmed
    Reviews?" / "The minimum number of confirmed reviews has not been met.
    Do you still want to proceed with this editorial decision?" with a
    warning-styled "Yes, Continue" and "Cancel"; "Yes, Continue" goes on to
    the wizard (or the choice window of Rule 14), "Cancel" stays on the
    round. "Decline Submission", "Cancel Review Round", a press's "Send to
    External Review" and the recommendation buttons never ask. <sup>r</sup>
    <sup>v12</sup>
16. **"Request Payment"** {OJS}. On a journal with payments enabled and an
    "Article Processing Charge" set, "Accept Submission" and "Accept and
    Skip Review" open on a first page "Request Payment" with the choice
    "Payment" (Fields). Recording with "Request publication fee" chosen
    queues the fee against the submission, puts "The publication fee is
    due for payment." in each assigned Author's header Tasks panel and
    sends them the "Payment Request Notification" email from the journal's
    principal contact. "Waive" is meant to record the decision with none
    of that, but does the same: the fee is queued, the task and
    the email arrive ⚠ [OJS1](#ojs1). When the account of any assigned
    Author is disabled, "Record Decision" shows an error, although it
    records the decision ⚠ [OJS2](#ojs2). <sup>s</sup>

## Side effects

- **The decision is recorded.** The submission's stage, status and round
  change as the stage specs describe, and one line lands in the Activity
  Log naming the editor: the table gives it per decision. A
  recommendation is logged the same way ("{editor} recommended that this
  submission be accepted and sent for copyediting."). Beside the decision's
  line stand "Revision "{file}" was uploaded for file {number}." for every
  file ticked on "Select Files" and "An email has been sent: {subject}" for
  the letter. Recorded under "Login As", the decision line's text names the
  editor acted as, while the user of that line and of the file lines is the
  administrator; the email line's user, and the email's sender, is the
  editor acted as. <sup>m</sup> <sup>v13</sup>
- **The count of idle days.** A decision that moves the submission or
  changes its status does not restart it ⚠ [A23](#a23): on a submission idle
  for 40 days, "Days" on the dashboard still reads 40 after "Decline
  Submission", "Send for Review" and "Send To Production". It reads 0 after
  "Request Revisions" and "New Review Round". <sup>m</sup> <sup>v14</sup>
- **The author's email.** An unskipped "Notify Authors" sends one email to
  the assigned Authors together (those whose accounts are enabled, Rule 4),
  from the editor's own name and address, with the subject and text as left
  on the page and the attached files. It is listed in the submission's email
  log (*Submission activity log & notes*) and on the "Notifications" list of
  each assigned Author's review stage
  ([→ the author's letters](U26-review-stage-and-rounds.md#author-emails)).
  The letter of a Submission-stage "Decline Submission", whose submission
  has no review stage, is listed on no author screen, and neither is any
  letter on a preprint server, which has no review stage. With "Notify All
  Authors" at its default (Settings), a copy goes to every email address on
  the Contributors list that the letter did not go to. It arrives under the
  same subject, from the editor's name and address, and quotes the letter
  without its attached files. So these get the copy:
  - a contributor who is not an assigned Author;
  - an assigned Author whose account is disabled, who gets no letter;
  - an assigned Author listed under a second email address, who gets the
    letter at the account's address and the copy at the listed one.

  An assigned Author whose account is disabled and who is not on the
  Contributors list gets neither. The copy goes out only with a letter:
  nobody gets one when "Notify Authors" is skipped (Rule 3) or missing
  (Rule 2), or when no assigned Author's account is still enabled at
  "Record Decision" (Rule 4). The copy's text opens "The following
  email was sent to {authors} from {journal} regarding "{title}"." where
  {authors} is the names of the assigned Authors the letter went to,
  comma-separated ("Ada Alpha, Ben Beta, Cleo Gamma"). The next sentence
  reads "You are receiving a copy of this notification because you are
  identified as an author of the submission.", and the one after it
  calls all of them the submitting author: "Any instructions in the
  message below are intended for the submitting author, Ada Alpha, Ben
  Beta, Cleo Gamma, and no action is required of you at this time."
  ⚠ [A14](#a14) The template name in the "Email Templates" list and the
  default subject per decision:
  <sup>m</sup> <sup>t</sup>

  | Decision | Template name · default subject | Activity Log line |
  |---|---|---|
  | "Send for Review" | "Sent to Review" · "Your submission has been sent for review" | "{editor} sent this submission to the review stage." (on a press "…to the external review stage.") |
  | "Send to Internal Review" {OMP} | "Sent to Internal Review" · "Your submission has been sent for internal review" | "{editor} sent this submission to the internal review stage." |
  | "Accept and Skip Review" | "Submission Accepted (Without Review)" · "Your submission has been sent for copyediting" | "{editor} skipped the review stage and sent this submission to the copyediting stage." |
  | "Decline Submission" (Submission stage; a preprint server) | "Submission Declined (Pre-Review)" (on a preprint server "Submission Declined") · "Your submission has been declined" | "{editor} declined this submission." |
  | "Revert Decline" (Submission stage; a preprint server) | "Reinstate Submission Declined Without Review" · "We have reversed the decision to decline your submission" | "{editor} reversed the decision to decline this submission." |
  | "Accept Submission" | "Submission Accepted" · "Your submission has been accepted to {journal}" | "{editor} accepted this submission and sent it to the copyediting stage." |
  | "Request Revisions" | "Revisions Requested" · "Your submission has been reviewed and we encourage you to submit revisions" | "{editor} requested revisions for this submission." |
  | "Resubmit for Review" | "Resubmit for Review" · "Your submission has been reviewed - please revise and resubmit" | "{editor} requested revisions for this submission that should be sent for another round of review." |
  | "New Review Round" | "New Review Round Initiated" · "Your submission has been sent for another round of review" | "{editor} created a new round of review for this submission." |
  | "Cancel Review Round" | "Review Round Cancelled" · "A review round for your submission has been cancelled" | "{editor} cancelled the review round." |
  | "Decline Submission" (Review) | "Submission Declined" · "Your submission has been declined" | "{editor} declined this submission." |
  | "Revert Decline" (Review) | "Reinstate Declined Submission" · "We have reversed the decision to decline your submission" | "{editor} reversed the decision to decline this submission." |
  | "Send to External Review" (a press's Internal Review) {OMP} | "Sent to Review" · "Your submission has been sent for review" | "{editor} sent this submission to the external review stage." |
  | "Send To Production" | "Sent to Production" · "Next steps for publishing your submission" | "{editor} sent this submission to the production stage." |
  | "Cancel Copyediting" <sup>v7</sup> | "Submission Sent Back from Copyediting" · "Your submission has been sent back to review", also when it is back in Submission ⚠ [A28](#a28) | "{editor} has sent this submission back from the copyediting stage." |
  | "Back To Copyediting" <sup>v8</sup> | "Submission Sent Back to Copyediting" · "Your submission has been sent back to copyediting" | "{editor} sent this submission back to the copyediting stage." <sup>m</sup> |

- **The reviewers' emails.** An unskipped "Notify Reviewers" sends one email
  per listed reviewer, from the editor's name and address, with the "Notify
  Reviewers of Decision" template ("Thank you for your review"; its text
  names the decision in one sentence, "We have chosen to accept this
  submission without revisions." or its like); on "Cancel Review Round" the
  template is "Reviewer Unassign" ("Request for Review Cancelled"), whose
  text names the submission and the journal or press. <sup>v10</sup> An
  address in the page's "CC:" gets a copy of each reviewer's email. The
  Activity Log has "An email about the decision was sent to {n} reviewer(s)
  with the subject {subject}." once and "An email has been sent: {subject}"
  for each emailed reviewer. Each emailed reviewer's row in the Reviewers
  panel reads "Reviewer Thanked" (with "Revert Decision") where it read
  "Review Submitted". <sup>n</sup>
- **The author's task.** "Request Revisions" puts "Revision required." in
  each assigned Author's header Tasks panel; on a press's External Review a
  sole Author's reads "Revisions to consider in External Review." instead,
  and of two Authors one gets each wording
  ([→ Review stage & rounds OMP3](U26-review-stage-and-rounds.md#omp3)).
  On a press's Internal Review no Author gets a task
  ⚠ [→ Internal review stage OMP1](U71-internal-review-stage.md#omp1): the
  email and the round's status "Revisions have been requested." are all
  there is. "Resubmit for Review" puts "Resubmit for review." there on a
  journal and a press alike. Each links to the submission. "Accept
  Submission" and "New Review Round" clear both tasks. "Cancel Review
  Round" clears the "Request Revisions" one and leaves "Resubmit for
  review." ⚠ [A22](#a22). What an uploaded revision does to them is
  *[Review stage & rounds](U26-review-stage-and-rounds.md#a13)*'.
  Most other decisions leave a notice for the author that no current screen
  shows ("Submission accepted.", "Submission declined.", "Production
  process started." and the rest) ⚠ [A5](#a5). <sup>o</sup>
  <sup>v15</sup>
- **A recommendation.** "Notify Editors" sends its letter to the deciding
  editors, from the recommending editor's name and address, and opens the
  discussion of Rule 13; the "Recommendation" box on the deciding
  editors' round lists it. The discussion also puts "{recommending
  editor} started a discussion: Editor Recommendation: {the letter's
  opening}" in each deciding editor's header Tasks panel, and nothing in
  the recommending editor's. A deciding editor who has unticked "Enable
  these types of notifications." under "Discussion added." on their
  profile's Notifications tab gets no Tasks row. The letter arrives
  whatever they chose there ⚠ [A15](#a15). <sup>p</sup>
- **The stage notices.** After "Accept Submission" the assigned editors'
  Copyediting page has the box "Assign a copyeditor…". After "Send To
  Production" a journal's Production page has "Assign a user to create
  galleys…" for them {OJS}. A press's Production page tells nobody to
  assign a user: it reads "Awaiting approval." with "The monograph will not
  be listed in the catalog until it has been published. …" for every
  editor, assigned or not {OMP}.
  *[Copyediting stage](U32-copyediting-stage.md#notices)* and
  *[Production stage](U33-production-stage.md#notices)* describe the boxes.
  <sup>o</sup>
- **Promoted files.** The files ticked on "Select Files" are copied into
  the next stage's list (Rule 9); a reviewer's file attached to the
  authors' letter on a review-stage decision is listed for the author in
  their "Read Review" window of a submitted open review (Rule 6).
  <sup>f</sup> <sup>i</sup>
- **The publication fee** {OJS}: the queued payment, the author's task and
  the "Payment Request Notification" email of Rule 16, with "Waive" chosen
  too. <sup>s</sup>

## Settings that modify behavior

- **"Notify All Authors"** (Settings › Workflow › Emails, the choice "Who
  should receive a notification email when an editorial decision is
  recorded?"; *Emails management*). Install default: "Send an email
  notification to all authors of the submission.", on the seeded and
  every scratch journal alike. At that end the copy of the letter goes to
  every email address on the Contributors list that the letter itself did
  not go to, and to nobody when no letter goes out (Side effects); at "Only send an email to authors assigned to
  the submission workflow. Usually, this is the submitting author." the
  assigned Authors alone are emailed. <sup>t</sup>
- **The email templates** (Settings › Workflow › Emails; *Emails
  management*). Install default: the texts of Side effects' table. An
  edited template changes the letter the page opens with; a template added
  as an alternative to a decision's template joins that decision's "Email
  Templates" list (Rule 7). <sup>t</sup>
- **"Forms" languages** (Settings › Website › Setup › Languages;
  *Languages & locales*). Install default: the primary language alone. A
  second form language adds the "Switch to:" line with its link and a
  second set of template texts (Rule 8). <sup>h</sup>
- **"Minimum Confirmed Reviews Required"** (Settings › Workflow ›
  "Review" › "Setup";
  *[Review setup & review forms](U29-review-setup-and-review-forms.md)*).
  Install default 0: no warning. Above 0: the warning dialog of Rule 15
  before the three decisions it names. <sup>r</sup>
- **Payments** {OJS} (Settings › Distribution › Payments, and the
  "Payments" page's "Payment Types" tab for the "Article Processing
  Charge"; *Payments & APCs*). Install default: payments off, so no
  "Request Payment" page. With payments enabled and the charge set, the
  two accept decisions gain the page of Rule 16. A press shows the
  Distribution › Payments tab but has no fee page and no payment step; a
  preprint server has neither. <sup>s</sup>
- **"Assignment privileges"** on a participant's "Edit Assignment" window
  (the Participants panel; *Stage participants*): the box "This
  participant is only allowed to recommend an editorial decision and will
  require an authorised editor to record editorial decisions.", after
  which the participant's row reads "Only allowed to recommend an
  editorial decision". Install default: unticked, so an assigned Section
  Editor or Guest Editor decides. Ticked: the editor records
  recommendations through the "Notify Editors" wizard instead (Rule 13),
  and on the Submission stage keeps "Send for Review" ("Send to Internal
  Review" on a press) as a real decision while losing "Accept and Skip
  Review" and "Decline Submission" (Actors). <sup>b</sup>
- **"Signature"** on the Contact tab of the editor's own profile
  (*[User profile](U03-user-profile.md)*). Default: empty, so the letter
  ends with the editor's full name; saved, it ends with the saved text
  instead (Rule 5). Either goes under the template's own closing
  ("Kind regards," on "Decline Submission"), so a signature that itself
  opens with "Kind regards," shows that closing twice. <sup>g</sup>

## Cross-feature interactions

- *[Submission stage](U25-submission-stage.md#send-to-review)*,
  *[Review stage & rounds](U26-review-stage-and-rounds.md#decisions)*,
  *[Copyediting stage](U32-copyediting-stage.md#send-to-production)* and
  *[Production stage](U33-production-stage.md#decline)*: which decision
  buttons each stage shows to whom, and what the recorded decision does to
  that stage's round, lists and status. This spec starts where the button
  is pressed and ends at the closing window. <sup>w</sup>
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#done)*:
  which decision buttons a published or scheduled submission still offers,
  and what the decisions on a scheduled one do; the refusal on a published
  one is Rule 10's. <sup>w</sup>
- *[Internal review stage](U71-internal-review-stage.md#omp2)* {OMP}: the
  empty "Revisions" list of "Accept Submission" and "Create New Review
  Round" on a press's Internal Review is recorded there (Rule 2).
  <sup>w</sup>
- *[Discussions](U37-tasks-and-discussions.md#other-sources)*: the
  discussion a recommendation opens lives in its list (Rule 13), and its
  predefined messages are email templates that "Find Template" turns up
  (Rule 7). Its windows are not this composer: a "Message" box with a
  toolbar of its own, without "Insert Content" and "Attach Files", and an
  "Attached Files" list with "Upload File" and "Select Files".
  <sup>w</sup> <sup>v1</sup>
- *Stage participants*: the "Edit Assignment" window's "Assignment
  privileges" box that turns decisions into recommendations (Settings).
  <sup>w</sup>
- *[User profile](U03-user-profile.md)*: the "Signature" that ends the
  letter (Settings). <sup>w</sup>
- *Emails management*: the templates and the "Notify All Authors" choice
  (Settings). <sup>w</sup>
- *Submission & Publisher Libraries*: the files "Library Files" offers.
  <sup>w</sup>
- *Submission files*: the lists the "Select Files" copies land in, and the
  file rows' own windows. <sup>w</sup>
- *Submission activity log & notes*: the Activity Log lines and the email
  log entries (Side effects). <sup>w</sup>
- *Notifications center & email preferences*: the header Tasks panel the
  author's task lands in (Side effects); the task's later life is that
  spec's and *[Review stage & rounds](U26-review-stage-and-rounds.md#author-emails)*'.
  The "Discussion added." boxes a recommendation's letter ignores are on
  its Notifications tab
  ([→ the tab's boxes](U05-notifications-center-and-email-preferences.md)).
  <sup>w</sup>
- *[Review setup & review forms](U29-review-setup-and-review-forms.md)*:
  the minimum-reviews setting behind Rule 15. <sup>w</sup>
- *User profile*: once the account's password is changed in another
  browser, "Record Decision" on a decision page already open shows its
  success window ("Submission Declined"), and nothing is recorded or
  emailed ([→ User profile A25](U03-user-profile.md#a25)). <sup>v16</sup>
- *Payments & APCs* {OJS}: the fee behind Rule 16, the payment methods and
  the author's payment page. <sup>w</sup>

## Canonical scenarios

Scenarios 3, 5, 6, 7, 8, 9, 10 and 12 run on a scratch journal with
throwaway accounts, since each reads a mailbox or needs a setting at its
non-default end; every other scenario runs on the seeded journal with ready
accounts and scratch submissions seeded at the stage the decision belongs
to. A preprint server runs scenarios 9 and 12 alone, scenario 9 doubling as
its absence scenario for the review pages; the accounts, their passwords,
the mail catcher's address, the wizard addresses typed and the tooling
recipe are in the footnote. <sup>s1</sup>

1. **Accept a submission through the wizard** {OJS OMP}

   Given: Editor, assigned to a submission on its first review round with
   two reviews submitted (rows "Review Submitted"), no reviewer file and one
   revision uploaded on the round; and a second submission of the same
   journal on a round with one invited reviewer and no review.

   - **The page and the rail**: on the round press "Accept Submission": a
     full page opens headed "Accept Submission: Notify Authors" with "This
     submission will be accepted for publication and sent for copyediting."
     under it; the rail lists "1 Notify Authors", "2 Notify Reviewers" and
     "3 Select Files", the first numbered and the other two plain text ("3
     Select Files" ignores a click); the breadcrumb reads Dashboard › the
     submission › "Accept Submission" (Rule 1).
   - **"Notify Authors"**: "To" holds the Author's name as a chip with no
     remove control; "Subject:" reads "Your submission has been accepted to
     {journal}"; the letter opens "Dear {the Author's name}," with its
     placeholders shown as their values; above it "Email Templates" lists
     "Submission Accepted" with the first 70 characters of its text (Rules
     3, 4, 5; Fields; Side effects).
   - **"Skip this email" and back**: press "Attach Files", then "Upload
     File", add a PDF file and press "Attach Files": the file's chip sits
     under the message; press "Skip this email" at the bottom left of the
     footer: the wizard moves to "Notify Reviewers" at once, and in the rail
     "Notify Authors" shows a check in place of its "1" and is a button;
     press it: the page reads "This step has been skipped and no email will
     be sent." with the link "Don't skip this email"; press the link: the
     default letter is back, the file's chip still under it; press the
     chip's cross: it is gone (Rules 1, 3, 6).
   - **"Notify Reviewers"**: press "Continue": "To" lists both reviewers as
     chips, each with a remove control; the letter keeps "{$recipientName}"
     on screen as a marked token; "Email Templates" lists "Notify Reviewers
     of Decision" (Rule 4; Side effects).
   - **"Previous" and the rail's buttons**: press "Previous": "Notify
     Authors" shows again with its letter, and in the rail "Notify
     Reviewers", the last page reached, keeps its "2" and is a button; press
     it: that page again, nothing checked on the way (Rules 1, 10).
   - **"Attach Files" on a review decision**: press the toolbar's "Attach
     Files": the window "Attach Files" with the panels "Upload File",
     "Review Files", "Submission Files" and "Library Files"; press "Attach
     Review Files": "No items found." and "Back", no reviewer having
     uploaded a file; press "Back", then "Upload File", add a PDF file and
     press "Attach Files": both windows close and the file's chip sits
     under the message; press the chip's cross: it is gone (Rule 6).
   - **"Select Files"**: press "Continue": the heading "Accept Submission:
     Select Files" with the decision's sentence beneath; the panel "Select
     Files" opens with "Select files that should be sent to the copyediting
     stage." and the list "Revisions" holding the revision, ticked, with its
     type, "Download" and the line "Uploaded by {username} on {date}", a
     username where a name would be expected ⚠ [A12](#a12) (Rules 2, 9).
   - **"Record Decision"**: press it: the window "Submission Accepted" ·
     "The submission, {title}, has been accepted for publication and sent to
     the copyediting stage. All notifications have been sent, except any you
     chose to skip."; its one control, "View Submission Summary", opens the
     submission's workflow on "Copyediting" (Rule 11).
   - **After the decision**: the Activity Log reads "{editor} accepted this
     submission and sent it to the copyediting stage.", a second "Revision
     "{file}" was uploaded for file {number}." for the revision ticked on
     "Select Files", beside the one its upload wrote and with another
     number, "An email has been sent: Your submission has been accepted to
     {journal}" and "An email about the decision was sent to 2 reviewer(s)
     with the subject Thank you for your review."; on the round's Reviewers
     panel each reviewer's row reads "Reviewer Thanked" with "Revert
     Decision" where it read "Review Submitted" (Side effects).
   - **Control**: on the second submission "Accept Submission" opens with
     the rail "1 Notify Authors", "2 Select Files" and no "Notify Reviewers"
     page, its round holding no submitted review (Rule 2).

2. **The composer: "Insert Content", "Attach Files", the templates and the refusals** {OJS OMP}

   Given: Editor, assigned to a submission at the Submission stage.

   - **The one-page wizard**: press "Decline Submission": the page is headed
     "Decline Submission" alone, with "This submission will be declined for
     publication. No further review will be conducted and the submission
     will be archived." under it, no rail, and the panel "Notify Authors"
     directly under that sentence; "Email Templates" lists "Submission
     Declined (Pre-Review)" (Rules 1, 11; Side effects).
   - **"Insert Content"**: put the cursor at the end of the letter's first
     line and press the toolbar's "Insert Content": a window of that name
     lists every value the letter may carry, the journal's name, the
     submission's title and the recipient's name and username among them,
     each with a description and an "Insert" button, the editor's signature
     shown as raw markup ⚠ [A8](#a8); type "recipientName" in "Search":
     shortly after the typing stops the recipient's name is left; type
     "title" in its place: the list keeps only the rows matching the word,
     the submission's title among them; press its "Insert": the title stands
     at the cursor (Rule 5).
   - **"Attach Files" › "Upload File"**: press "Attach Files": the window
     "Attach Files" with the panels "Upload File", "Submission Files" and
     "Library Files" and no "Review Files"; press "Upload File": a second
     window with the drop zone "Drag and drop files here. Or upload a file",
     the buttons "Add Files" and "Attach Files", the latter greyed, and
     "Back"; add two PDF files at once: each shows a progress bar, then its
     name with "Remove"; press "Back", then "Upload File" again: nothing was
     asked and neither file is listed; add one PDF file and press "Attach
     Files": both windows close and a chip with the file's name and its
     cross "Remove {file}" sits under the message; press the cross: the chip
     is gone (Rule 6; Fields).
   - **"Add CC/BCC"**: press "Add CC/BCC": the link is replaced by two
     empty boxes "CC:" and "BCC:"; type "not.an.address" in "CC:" (Fields).
   - **"Subject:" emptied**: clear "Subject:" and press "Record Decision":
     the banner "There was a problem with the Notify Authors step." at the
     top of the wizard with "View Error", which opens the page; under
     "Subject:" "This is not a valid string. This field is required." and
     under "CC:" "This is not a valid email address."; nothing is recorded
     (Rule 10; Fields).
   - **The banner once the boxes are corrected**: clear "CC:": the banner is
     still there; type "Corrected subject" in "Subject:": the banner leaves,
     without another "Record Decision" (Rule 10).
   - **"Find Template"**: type "Discussion" in "Find Template": shortly
     after the typing stops "Discussion (Copyediting)" is among the results;
     type "Request" in its place: ten results show, "Ready for Production"
     among them, with a "{n} more" button that unfolds the rest; type "Sent
     to Review" in its place: the list reads "Searching", then the results,
     "Sent to Review" among them; press it: the letter is greyed for a
     moment, then "Subject:" reads "Your submission has been sent for
     review" and "Message" holds that template's text, the title inserted
     earlier gone (Rule 7; Fields).
   - **"Record Decision"**: press it: the window "Submission Declined" ·
     "The submission, {title}, has been declined and sent to the archives.
     All notifications have been sent, except any you chose to skip."; "View
     Submission Summary" opens the workflow on "Submission" (Rule 11).
   - **The Activity Log**: "{editor} declined this submission." and "An
     email has been sent: Your submission has been sent for review", the
     loaded template's subject (Rule 7; Side effects).
   - **Control**: the Activity Log holds one decision line and one "An
     email has been sent:" line under the loaded subject, and none under
     "Your submission has been declined": the refused press recorded and
     sent nothing (Rule 10).

3. **Request revisions with a reviewer's file attached** {OJS OMP}

   Given: Editor, on a scratch journal whose default review type is Open,
   assigned to a submission on a review round with two reviewers, one whose
   open review is complete (its row reading "Complete") and who uploaded a
   file with it, the other having accepted the request and not yet reviewed,
   the submission's Library holding one file; and to a second submission of
   the same Author on a round with one review submitted.

   - **The choice window**: Editor: on the first submission press "Request
     Revisions": a side window "Request Revisions" with "Require New Review
     Round": "Revisions will not be subject to a new round of peer
     reviews.", preselected, and "Revisions will be subject to a new round
     of peer reviews.", and a "Next" button; press "Next": the wizard opens
     headed "Request Revisions: Notify Authors" with "The author must
     provide revisions before this submission will be accepted for
     publication." under it and the rail "1 Notify Authors", "2 Notify
     Reviewers" (Rules 1, 2, 14; Fields).
   - **"Insert Content" on "Notify Authors"**: press "Insert Content": the
     window lists the text of the completed review's comments to the author,
     shown as raw markup ⚠ [A8](#a8); close the window (Rule 5).
   - **"Review Files"**: press "Attach Files", then "Attach Review Files":
     one row "{reviewer} — {file}" with a "Download" link and a tick box,
     and "Attach Selected" greyed; tick the box and press "Attach Selected":
     both windows close and the file's chip sits under the message (Rule 6).
   - **"Submission Files" and "Other Files"**: press "Attach Files", then
     "Attach Submission Files": the sentence "Attach files uploaded during
     the submission workflow, such as revisions or files to be reviewed.",
     the group "Revisions" first and an "Other Files" dropdown to switch to
     "Review Files"; press "Back": the four panels again (Rule 6).
   - **"Library Files"**: press "Attach Library Files": one row with the
     Library file's name, its type beside it, a "Download" link and a tick
     box; tick it and press "Attach Selected": a second chip under the
     message, carrying the file's stored file name ⚠ [A27](#a27) (Rule 6).
   - **"Notify Reviewers" and the recording**: press "Continue": "To" lists
     the reviewer whose review is complete alone; press "Insert Content":
     the window lists "We have invited the authors to submit revisions.";
     close it and press "Record Decision": the window "Revisions Requested"
     · "Revisions for the submission, {title}, have been requested. All
     notifications have been sent, except any you chose to skip." (Rules 4,
     5, 11).
   - **The Author's mailbox**: holds "Your submission has been reviewed and
     we encourage you to submit revisions" from the Editor's name and
     address, with both files attached (Side effects).
   - **The Author's workflow**: Author: open the submission from My
     Submissions: the review stage's "Notifications" list lists the email;
     the header's Tasks panel reads "Revision required." (on a press
     "Revisions to consider in External Review."), linking to the
     submission; the "Read Review" window of the completed review lists the
     reviewer's file under "Reviewer Files" (Rule 6; Side effects).
   - **The Activity Log**: Editor: "{editor} requested revisions for this
     submission." and "An email about the decision was sent to 1
     reviewer(s) with the subject Thank you for your review." (Side
     effects).
   - **"Resubmit for Review" on the second submission**: press "Request
     Revisions", choose "Revisions will be subject to a new round of peer
     reviews.", close the window with its close control and reload the page;
     press "Request Revisions" again: "Revisions will not be subject to a
     new round of peer reviews." is preselected; choose the second option
     again and press "Next": the wizard is headed "Resubmit for Review:
     Notify Authors" with "The author must provide revisions that will be
     sent for another round of review before this submission will be
     accepted for publication." under it; record the decision: the window
     "Revisions Requested" · "Revisions for the submission, {title}, have
     been requested. A decision to send the revisions for another round of
     reviews was recorded. All notifications have been sent, except any you
     chose to skip."; the Author's mailbox holds "Your submission has been
     reviewed - please revise and resubmit" and their Tasks panel now also
     reads "Resubmit for review." (Rules 11, 14; Side effects).
   - **The Author's tasks after the next decisions**: Editor: on the first
     submission press "Accept Submission" and record the decision: the
     window "Submission Accepted"; on the second press "Create New Review
     Round", whose wizard is headed "New Review Round: Notify Authors"
     ⚠ [A1](#a1), and record it: the window "Review Round Created". Author:
     the header's Tasks panel lists neither "Revision required." (on a press
     "Revisions to consider in External Review.") for the first submission
     nor "Resubmit for review." for the second (Rule 11; Side effects).
   - **Control**: the reviewer who has not yet reviewed the first
     submission is not listed on its "Notify Reviewers" page and receives
     no email about it, while the other reviewer's "Thank you for your
     review" arrives; on the second submission, where that reviewer's
     review is the submitted one, the "Notify Reviewers" page lists them
     alone (Rules 2, 4; Side effects).

4. **The wizard refuses the wrong hands, the wrong stage and a stale page** {OJS OMP}

   Given: Editor, assigned to a submission at the Submission stage, and to a
   second submission on its second review round, whose first round holds a
   submitted review and whose second round one reviewer who has accepted the
   request; on the same journal a Copyeditor, the first submission's Author,
   a Section Editor not assigned to it, and a Journal Manager.

   - **The Copyeditor by address**: Copyeditor: open the first submission's
     "Decline Submission" address the Editor's button opens: the
     access-denied page "The current role does not have access to this
     operation." (Actors row 4).
   - **The Author by address**: Author: the same address: the same page and
     sentence (Actors row 4).
   - **The unassigned Section Editor by address**: Section Editor: the same
     address: the access-denied page "You must be assigned to this
     submission in order to record an editorial decision." (Actors row 4).
   - **A decision of another stage**: Editor: open the first submission's
     "Send To Production" address, a Copyediting-stage decision: the
     access-denied page "The submission is not at the appropriate stage of
     the workflow to take this decision." (Rule 12).
   - **A decision number the journal does not have**: Editor: open the first
     submission's "Decline Submission" address with its decision number
     changed to 33: the access-denied page "This decision could not be
     found. Please provide a recognized decision type." (Actors row 4).
   - **A wizard left open**: Editor: on the first submission press "Decline
     Submission": the wizard "Decline Submission" opens; stay on it (Rule
     1).
   - **The Journal Manager, not assigned**: Journal Manager: in a session of
     their own open the same submission, press "Send for Review" (on a
     press "Send to External Review") and record the decision, no
     assignment being needed (Actors row 1).
   - **"Record Decision" on the stale wizard**: Editor: press "Record
     Decision": an error window "The submission is not at the appropriate
     stage of the workflow to take this decision."; press "OK": the wizard
     is still open on its page; reload the page: the access-denied page with
     the same sentence (Rules 10, 12).
   - **The second submission's past round**: Journal Manager: open the
     second submission and select "Review Round 1" in the workflow's side
     menu: no decision button; the address ends
     `workflowMenuKey=workflow_3_{round id}`, the round's own number and not
     the 1 of "Round 1" (Rule 12).
   - **"Cancel Review Round" by address**: Editor: type Rule 12's address
     for "Cancel Review Round" <sup>s1</sup> with the second submission's
     number and the id of its second round, where the reviewer has accepted:
     a bare "404 Not Found" page; the "Decline Submission" (Review) address
     typed without a round's id answers the same (Rule 12).
   - **A decision recorded from a typed address**: Editor: type the "Decline
     Submission" (Review) address <sup>s1</sup> with the second submission's
     number and its second round's id: the wizard "Decline Submission"
     opens; press "Record Decision": the window "Submission Declined" offers
     "View Submission" and "View All Submissions", and no "View Submission
     Summary" (Rules 11, 12).
   - **Control**: the Editor's own press of "Decline Submission" opened the
     wizard at the address that refused the Copyeditor, the Author and the
     unassigned Section Editor (Actors row 1).

5. **Record a recommendation, then change it** {OJS OMP}

   Given: Section Editor whose participation is limited to recommendations,
   on a scratch journal, assigned together with an Editor to a submission on
   a review round with one review submitted; and assigned alone to a second
   submission on a review round; and, on the same journal, an Editor limited
   to recommendations, assigned to four more submissions: one at the
   Submission stage, one on a review round with a deciding Editor assigned
   too, one in Copyediting and one in Production.

   - **The recommendation wizard**: on the first submission's round press
     "Recommend Accept": a page headed "Recommend Accept" with "Recommend
     that this submission be accepted for publication and sent for
     copyediting." under it; the panel "Notify Editors" opens with "Send a
     message to the deciding editors to let them know the recommendation.
     Explain why this recommendation was made in response to the
     recommendations and comments submitted by reviewers."; "To" holds the
     Editor as a chip with no remove control; "Email Templates" lists
     "Recommendation Made", whose letter reads "My recommendation is:
     Accept Submission."; the footer has no "Skip this email" (Rules 1, 11,
     13; Actors rows 5, 6).
   - **"Insert Content" on "Notify Editors"**: press "Insert Content": the
     window lists the recommendation, "Accept Submission", and the text of
     the submitted review's comments to the author, shown as raw markup
     ⚠ [A8](#a8); close the window (Rule 5).
   - **"Record Decision"**: press it: the window "Recommendation Submitted"
     · "Your recommendation has been recorded and the deciding editor(s)
     have been notified."; back on the round the "Recommendation" box shows
     "Accept Submission" with a "Change decision" button, and the
     submission is still on the same round in review (Rules 11, 13).
   - **The Editor's side**: Editor: the round's "Recommendation" box lists
     the recommendation; the stage's "Review Discussions" list holds a
     discussion "Editor Recommendation" with the letter as its first
     message, the Editor under "Participants" and the Section Editor named
     only under "From" ⚠ [A4](#a4); the Editor's mailbox holds "Editor
     Recommendation" from the Section Editor's name and address (Rule 13;
     Side effects; Actors row 10).
   - **The Activity Log**: "{editor} recommended that this submission be
     accepted and sent for copyediting." (Side effects).
   - **The Editor's Tasks panel**: Editor: open the header's Tasks panel:
     it lists "{Section Editor} started a discussion: Editor
     Recommendation: {the letter's opening}" (Side effects).
   - **The Section Editor's Tasks panel**: Section Editor: open the
     header's Tasks panel: it lists no "Editor Recommendation" row (Side
     effects).
   - **"Change decision"**: Section Editor: press "Change decision":
     "Recommend Revisions", "Recommend Accept" and "Recommend Decline" are
     back; press "Recommend Decline": the page headed "Recommend Decline"
     with "Recommend that the submission be declined for publication." under
     it; record: the "Recommendation" box on the Section Editor's round and
     on the Editor's reads "Decline Submission", and the Editor's "Review
     Discussions" list holds a second "Editor Recommendation" (Rule 13).
   - **No deciding editor**: Section Editor: open the second submission's
     round: no recommendation button; open its "Recommend Accept" address:
     a bare "404 Not Found" page (Actors row 2; Rule 12).
   - **An Editor limited to recommendations**: that Editor: on the
     submission at the Submission stage the one decision button is "Send for
     Review" ("Send to Internal Review" on a press)
     ⚠ [→ Submission stage A2](U25-submission-stage.md#a2); on the review
     round "Recommend Revisions", "Recommend Accept" and "Recommend Decline"
     stand in place of the decision buttons; in Copyediting there is no
     "Send To Production" and no "Cancel Copyediting", and in Production no
     "Back To Copyediting" (Actors row 1).
   - **Control**: on the first submission the Section Editor's round offers
     no "Accept Submission", "Request Revisions" or "Decline Submission",
     and the "Accept Submission" address answers the access-denied page
     "You do not have permission to record this decision on this
     submission." (Actors row 4; Settings bullet 6).

6. **Accept with the reviewers notified, below and at the minimum** {OJS OMP}

   Given: Editor, on a scratch journal whose "Minimum Confirmed Reviews
   Required" is 2 and which has a Journal Manager, assigned to four
   submissions: one on a review round with two reviews submitted (rows
   "Review Submitted") and no file; one whose two reviews the Editor has
   confirmed (rows "Complete"); one on its second review round, that round
   holding one invited reviewer; and one on a review round with nobody
   invited.

   - **The warning**: on the first submission press "Accept Submission":
     the dialog "Proceed Without Minimum Confirmed Reviews?" / "The minimum
     number of confirmed reviews has not been met. Do you still want to
     proceed with this editorial decision?" with "Yes, Continue" and
     "Cancel"; press "Cancel": the round is unchanged and no wizard opens;
     press "Accept Submission" again and "Yes, Continue": the wizard
     "Accept Submission: Notify Authors" (Rule 15).
   - **"Notify Reviewers" emptied**: press "Continue"; remove both chips
     from "To"; press "Continue" (the "Select Files" page lists no file) and
     "Record Decision": the banner "There was a problem with the Notify
     Reviewers step." with "View Error", which opens the page, where "To:"
     reads "None" with no message under it ⚠ [A7](#a7); press the empty box:
     nobody is listed; type the first letter of a removed reviewer's name:
     that reviewer is offered again; choose them, and put the other back the
     same way (Fields; Rule 10).
   - **"Notify Reviewers" edited**: type "This letter was edited for the
     test." at the end of "Message"; press "Add CC/BCC", type the Journal
     Manager's email address in "CC:" and press "Continue" (Rule 4; Fields).
   - **"Record Decision" with nothing ticked**: on "Select Files" press
     "Record Decision": the window "Submission Accepted"; nothing is
     copied: the "Copyediting" entry's "Draft Files" list is empty (Rules
     9, 11).
   - **The reviewers' side**: each reviewer's mailbox holds "Thank you for
     your review" from the Editor's name and address, carrying that
     reviewer's own name, not the other reviewer's, though the letter was
     edited, and the sentence "We have chosen to accept this submission
     without revisions."; the Journal Manager's address gets a copy of each
     of the two; on the round each reviewer's row reads "Reviewer Thanked"
     with "Revert Decision" where it read "Review Submitted"; the Activity
     Log reads "An email about the decision was sent to 2 reviewer(s) with
     the subject Thank you for your review." once and "An email has been
     sent: Thank you for your review" twice, once for each reviewer (Rule 4;
     Side effects).
   - **The minimum met**: on the second submission press "Accept
     Submission": the wizard opens at once, no dialog (Rule 15).
   - **"Cancel"**: press the footer's "Cancel": the dialog "Cancel Decision"
     / "Are you sure you want to cancel this decision?" with "Cancel
     Decision" and "Keep Working"; press "Keep Working": the wizard stays as
     it was; type "Unsaved subject" in "Subject:" and reload the page:
     nothing is asked and the default subject is back; press "Cancel" again
     and "Cancel Decision": the workflow page, the submission still on its
     round and the Activity Log without a decision line (Rule 11).
   - **"Cancel Review Round"**: on the third submission press "Cancel Review
     Round": no dialog asks; the wizard "Cancel Review Round: Notify
     Authors" with "Cancel the current round of review and send the
     submission back to the last round of review. If this is the first
     review round, it will be sent back to the submission stage." under it
     and the rail "1 Notify Authors", "2 Notify Reviewers", the second page
     listing the invited reviewer; record the decision: the window
     "Cancelled the latest round of review." · "The review round for the
     submission, {title}, has been cancelled. All notifications have been
     sent, except any you chose to skip."; the invited reviewer's mailbox
     holds "Request for Review Cancelled", whose text names the submission
     and the journal, on a press the press; the Activity Log reads "{editor}
     cancelled the review round." (Rules 2, 11, 15; Side effects).
   - **"Cancel Review Round" with nobody invited**: on the fourth submission
     press "Cancel Review Round": the page is headed "Cancel Review Round"
     alone, with no rail and the panel "Notify Authors"; press "Cancel" and
     "Cancel Decision" (Rules 1, 2, 11).
   - **Control**: "Decline Submission" pressed on the first submission
     before its accept opened "Decline Submission: Notify Authors" at once,
     though the round was below the minimum, and "Cancel" › "Cancel
     Decision" closed it with nothing recorded (Rules 11, 15).

7. **Decline: the author's email, the contributor's copy, then a skipped revert** {OJS OMP}

   Given: Editor, on a scratch journal whose "Submission Declined
   (Pre-Review)" template has been edited to open with "This letter was
   edited for the test." and which has an alternative to it named "Decline,
   short form" with the subject "A short decline", assigned to a submission
   at the Submission stage holding one submission file, whose Author holds
   an account on the journal and whose Contributors list carries a second
   contributor with an email address and no account; and a second submission
   of the same Author, published from Copyediting.

   - **A published submission**: on the second submission's "Copyediting"
     entry press "Send To Production", which is still offered there ([→ a
     published submission](U24-workflow-screen-and-stage-access.md#done)),
     and, on the wizard's last page, "Record Decision": the "Error" window
     "You can not record a decision or recommend a decision for this
     submission because it has already been published."; back on the
     workflow the submission is still in Copyediting and its Activity Log
     has no "{editor} sent this submission to the production stage." (Rule
     10; Side effects).
   - **The edited template and its alternative**: on the first submission
     press "Decline Submission": the letter opens with "This letter was
     edited for the test."; "Email Templates" lists "Submission Declined
     (Pre-Review)" first, then "Decline, short form"; press "Decline, short
     form": after the pause "Subject:" reads "A short decline"; press
     "Submission Declined (Pre-Review)": the edited letter is back (Rule 7;
     Settings bullet 2).
   - **"Submission Files"**: press "Attach Files", then "Attach Submission
     Files": the sentence "Attach files uploaded by the author in the
     submission stage." and the file's row with a "Download" link and a tick
     box; tick it and press "Attach Selected": the file's chip under the
     message (Rule 6).
   - **"Add CC/BCC"**: press "Add CC/BCC" and type the Journal Manager's
     email address in "CC:" (Fields).
   - **"Record Decision"**: press it: the window "Submission Declined"
     (Rule 11).
   - **The Author's mailbox**: holds "Your submission has been declined"
     from the Editor's name and address, its text opening "This letter was
     edited for the test.", the file attached and the Journal Manager's
     address on its CC line; it holds no "Next steps for publishing your
     submission", the letter of the refused "Send To Production" (Rule 10;
     Side effects; Fields).
   - **The contributor's mailbox**: holds an email under the same subject,
     opening "The following email was sent to {author} from {journal}
     regarding "{title}"." and quoting the letter (Side effects; Settings
     bullet 1).
   - **The contributor's email, its sender and files**: it comes from the
     Editor's name and address and carries no attached file, while the
     Author's email carries the file (Side effects).
   - **The Author's workflow**: Author: open the first submission from My
     Submissions: no "Notifications" list holds the letter, the letter of a
     Submission-stage decline being listed on no screen of the Author's
     (Side effects).
   - **"Revert Decline" with the email skipped**: Editor: on the first
     submission press "Revert Decline": the one-page wizard; press "Skip
     this email": the notice "This step has been skipped and no email will
     be sent." with "Don't skip this email", the page staying since none
     follows; press "Record Decision": the window "Submission Reactivated" ·
     "The submission, {title}, is now active in the submission stage. The
     author has been notified, unless you chose to skip that email." (Rules
     3, 11).
   - **The mailboxes after the revert**: the Author's holds no "We have
     reversed the decision to decline your submission" and the
     contributor's nothing new; the Activity Log reads "{editor} reversed
     the decision to decline this submission." (Rule 3; Side effects).
   - **Control**: the decline's email reached both mailboxes, so the empty
     result after the skipped revert is the skip's doing and not a delay
     (Rule 3).

8. **Decline in French, to the assigned authors alone** {OJS OMP}

   Given: Editor, on a scratch journal with French as a second form language
   and "Notify All Authors" set to "Only send an email to authors assigned
   to the submission workflow. Usually, this is the submitting author.",
   assigned to a submission at the Submission stage whose Author holds an
   account on the journal and whose Contributors list carries a second
   contributor with an email address and no account; and a Journal Manager
   of the same journal.

   - **"Add CC/BCC"**: press "Decline Submission", then "Add CC/BCC", and
     type the Journal Manager's email address in "CC:" (Fields).
   - **"Switch to: French"**: under the templates stands the line "Switch
     to:" with the link "French"; press it: the dialog "Switch to French" /
     "Are you sure you want to change to French to compose this email? Any
     changes you have made to the subject and body of the email will be
     lost." with "Switch to French" and "Cancel"; press "Switch to French":
     "Subject:" and "Message" hold the decision's template in French and the
     "CC:" box is in view with the address in it, while the "Email
     Templates" entry above keeps its English snippet ⚠ [A10](#a10) (Rule 8;
     Fields).
   - **"Record Decision"**: press it: the window "Submission Declined"; the
     Author's mailbox holds the email under the French subject the page
     showed, with the Journal Manager's address on its CC line (Rule 8;
     Fields; Side effects).
   - **The contributor's mailbox**: holds nothing, the Author's email
     having arrived (Settings bullet 1).
   - **Control**: on the seeded journal, whose forms have one language, a
     wizard shows no "Switch to:" line under the templates (Rule 8;
     Settings bullet 3).

App-specific:

9. **{OPS} Decline and revert a preprint**

   Given: Preprint Server Manager, on a scratch preprint server, with a
   submitted preprint and a posted one, both of the same Author, who holds
   an account on the server, and with a Moderator assigned to both whose
   participation is limited to recommendations.

   - **The one-page wizard**: open the submitted preprint's "Production"
     entry and press "Decline Submission": the page headed "Decline
     Submission" alone with "This submission will be declined for
     publication. No further review will be conducted and the submission
     will be archived." under it, no rail, and the panel "Notify Authors"
     directly under that sentence; "Email Templates" lists "Submission
     Declined"; the footer holds "Skip this email", "Cancel" and "Record
     Decision" (Rules 1, 2, 10; Side effects).
   - **"Find Template"**: type "Discussion" in "Find Template": shortly
     after the typing stops "Discussion (Production)" is among the results;
     press "Clear search phrase" (Rule 7).
   - **"Attach Files"**: press it: the window offers "Upload File" and
     "Library Files" alone [OPS1](#ops1); press "Upload File", add a PDF
     file and press "Attach Files": the file's chip under the message (Rule
     6).
   - **"Insert Content"**: press it: the window lists the letter's values,
     the row for the server's initials described
     "##emailTemplate.variable.context.contextAcronym##" ⚠ [OPS2](#ops2);
     press "Insert" on the server's name: it stands at the cursor (Rule 5).
   - **"Record Decision"**: press it: the window "Submission Declined" ·
     "The submission, {title}, has been declined and sent to the archives.
     All notifications have been sent, except any you chose to skip."; its
     one control, "View Submission Summary", closes it (Rule 11).
   - **The Author's mailbox and the Activity Log**: the mailbox holds "Your
     submission has been declined" from the Manager's name and address with
     the file attached; the Activity Log reads "{editor} declined this
     submission." (Side effects).
   - **"Revert Decline" with the email skipped**: on the "Production" entry
     press "Revert Decline": the one-page wizard; press "Skip this email"
     and "Record Decision": the window "Submission Reactivated" · "The
     submission, {title}, is now active in the submission stage. The author
     has been notified, unless you chose to skip that email.", the stage
     named being one the server has not got (*[Production
     stage](U33-production-stage.md#ops2)*); "View Submission Summary" opens
     the workflow on "Production"; the Author's mailbox holds no "We have
     reversed the decision to decline your submission"; the Activity Log
     reads "{editor} reversed the decision to decline this submission."
     (Rules 3, 11; Side effects).
   - **The Moderator limited to recommendations**: Moderator: open the
     submitted preprint at "Production": "Post the preprint" alone and no
     "Recommendation" box; open Rule 12's "Recommend Accept" address
     <sup>s1</sup>: "This decision could not be found. Please provide a
     recognized decision type." [OPS1](#ops1) (Actors row 2).
   - **The limited Moderator's "Decline Submission" address**: Moderator:
     open the "Decline Submission" address the Manager's button opened:
     the access-denied page "You do not have permission to record this
     decision on this submission." [OPS1](#ops1) (Actors row 1).
   - **The posted preprint**: Moderator: open it: the workflow opens with no
     "Error" window and no "Decline Submission". Preprint Server Manager:
     open the posted preprint's "Decline Submission" address: the wizard
     opens; press "Record Decision": the "Error" window "You can not record
     a decision or recommend a decision for this submission because it has
     already been published." (Actors row 1; Rule 10) [OPS1](#ops1).
   - **The Author's workflow**: Author: open the submitted preprint from My
     Submissions: no "Notifications" list holds the decline letter, a
     preprint server listing no letter on any screen of the Author's (Side
     effects).
   - **The Author by address**: Author: open the submitted preprint's
     "Decline Submission" address, the one the Moderator opened: the
     access-denied page "The current role does not have access to this
     operation." (Actors row 4).
   - **Control**: the review pages never appear: no "Notify Reviewers",
     "Notify Editors" or "Select Files" page and no "Submission Files" or
     "Review Files" panel in "Attach Files", while "Notify Authors", "Upload
     File" and "Library Files" are there [OPS1](#ops1) (Purpose).

10. **{OJS} "Request Payment" on a fee-charging journal**

    Given: Editor, on a scratch journal with payments enabled and an
    "Article Processing Charge" set, assigned to a submission at the
    Submission stage whose Author holds an account on the journal; and, on
    the seeded journal, where payments are off, a second such submission.

    - **"Request Payment"**: press "Accept and Skip Review": the wizard opens
      headed "Accept and Skip Review: Request Payment" with the rail "1
      Request Payment", "2 Notify Authors", "3 Select Files"; the choice
      "Payment" offers "Request publication fee ({amount} {currency})",
      preselected, and "Waive" ⚠ [OJS1](#ojs1) (Rules 2, 16; Fields).
    - **"Record Decision"**: press "Continue" twice and "Record Decision":
      the window "Skipped Review" · "The submission, {title}, skipped the
      review stage and has been sent to the copyediting stage. The author
      has been notified, unless you chose to skip that email." (Rule 11).
    - **The Author's side**: Author: the header's Tasks panel reads "The
      publication fee is due for payment."; the mailbox holds "Payment
      Request Notification" from the journal's principal contact and "Your
      submission has been sent for copyediting" from the Editor (Rule 16;
      Side effects).
    - **Control**: on the seeded journal "Accept and Skip Review" opens
      headed "Accept and Skip Review: Notify Authors" with no "Request
      Payment" page (Settings bullet 5).

11. **{OMP} The press's internal review decisions**

    Given: Press Editor, on the seeded press, assigned to five monographs:
    one at the Submission stage holding one submission file, one on an
    internal review round with one review submitted, one on an external
    review round with one review submitted, a fourth on an internal review
    round with one review submitted, and a fifth on an internal review round
    with one invited reviewer.

    - **"Send to Internal Review"**: on the first monograph press it: the
      wizard headed "Send to Internal Review: Notify Authors" with "This
      submission is ready to be sent for internal review." under it and the
      rail "1 Notify Authors", "2 Select Files"; "Email Templates" lists
      "Sent to Internal Review" and "Subject:" reads "Your submission has
      been sent for internal review"; press "Continue": the panel "Select
      Files" opens with "Select files that should be sent to the internal
      review stage." and the list "Submission Files" holding the file,
      ticked; record the decision: the window "Sent for Internal Review" ·
      "The submission, {title}, has been sent to the internal review stage.
      The author has been notified, unless you chose to skip that email.";
      the Activity Log reads "{editor} sent this submission to the internal
      review stage." (Rules 2, 9, 11; Side effects).
    - **"Request Revisions" on the internal round**: on the second monograph
      press "Request Revisions": no choice window; the wizard opens at once
      headed "Request Revisions: Notify Authors"; press "Cancel" and "Cancel
      Decision" (Rules 11, 14).
    - **"Send to External Review" from the internal round**: on the same
      monograph press "Send to External Review": the wizard headed "Send to
      External Review: Notify Authors" with "This submission is ready to be
      sent for peer review." under it and the rail "1 Notify Authors", "2
      Select Files"; "Email Templates" lists "Sent to Review"; record the
      decision: the window "Sent for External Review" · "The submission,
      {title}, has been sent to the external review stage."; the Activity
      Log reads "{editor} sent this submission to the external review
      stage." (Rules 2, 11; Side effects).
    - **"Decline Submission" on the internal round**: on the fourth
      monograph press "Decline Submission": the wizard headed "Decline
      Submission: Notify Authors" with the rail "1 Notify Authors", "2
      Notify Reviewers"; record the decision: the window "Submission
      Declined" (Rules 2, 11).
    - **"Revert Decline" on the internal round**: on the same monograph
      press "Revert Decline": the page is headed "Revert Decline" alone,
      with no rail and the panel "Notify Authors"; press "Cancel" and
      "Cancel Decision" (Rules 1, 2, 11).
    - **"Cancel Review Round" on the internal round**: on the fifth
      monograph press "Cancel Review Round": the wizard headed "Cancel
      Review Round: Notify Authors" with the rail "1 Notify Authors", "2
      Notify Reviewers", the second page listing the invited reviewer;
      record the decision: the window "Cancelled the latest round of
      review." (Rules 2, 11).
    - **Control**: on the third monograph "Request Revisions" opens the side
      window "Request Revisions" with "Require New Review Round" first, and
      its close control abandons the choice with nothing opened (Rule 14).

Common to every application:

12. **Who gets the decline letter and who the copy, with a co-author's account disabled** {OJS OMP OPS}

    Given: Journal Manager, on a scratch journal with "Notify All Authors"
    at its default, with two submissions at the Submission stage (on a
    preprint server, in Production), both submitted by Ada Alpha, who is on
    the Contributors list of each under their account's email address. The
    first has three more assigned Authors: Ben Beta, on its Contributors
    list, account disabled; Fay Phi, not on the list, account disabled; and
    Cleo Gamma, account enabled, on the list under a second email address.
    The second has one more: Eve Epsilon, account enabled, on its
    Contributors list under their account's address.

    - **"To" with two accounts disabled**: on the first submission press
      "Decline Submission": "To" holds the chips Ada Alpha and Cleo Gamma,
      in either order, and neither Ben Beta nor Fay Phi (Rule 4).
    - **"Record Decision"**: type "First decline" in "Subject:" in place of
      the prefilled subject and press "Record Decision": the window
      "Submission Declined" (Rule 11).
    - **The letter**: Ada Alpha's mailbox and the mailbox of Cleo Gamma's
      account address each hold "First decline", the letter itself (Side
      effects).
    - **The copy**: Ben Beta's mailbox and the mailbox of Cleo Gamma's
      second address each hold "First decline" as a copy, opening "The
      following email was sent to {authors} from {journal} regarding
      "{title}".", where {authors} names Ada Alpha and Cleo Gamma and
      neither Ben Beta nor Fay Phi; then comes "You are receiving a copy of
      this notification because you are identified as an author of the
      submission."; the sentence after that calls both of them the
      submitting author ⚠ [A14](#a14), which is not judged here (Side
      effects; Settings bullet 1).
    - **An account disabled while the page is open**: on the second
      submission press "Decline Submission": "To" holds Ada Alpha and Eve
      Epsilon; type "Second decline" in "Subject:" in place of the prefilled
      subject and leave the page open; in a second browser tab open Settings ›
      Users & Roles, press the "…" of Eve Epsilon's row, then "Disable User",
      and "OK" in the window that opens
      (*[Users management](U53-users-management.md)*); back in the first tab
      "To" still holds both; press "Record Decision": the window "Submission
      Declined" (Rules 4, 11).
    - **The mailboxes after the second decline**: Ada Alpha's holds "Second
      decline", the letter itself; Eve Epsilon's holds "Second decline" once,
      as the copy, opening "The following email was sent to Ada Alpha from
      {journal} regarding "{title}"." (Rule 4; Side effects).
    - **Control**: once these emails have arrived, Fay Phi's mailbox holds
      nothing, and Ada Alpha's holds each letter once and no copy (Side
      effects).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the rail in a narrow window: the current page alone, the "{n}/{total} steps" count and the button that unfolds it (Rule 1)
  - a decision recorded by an administrator under "Login As": which of the two accounts the Activity Log's lines and the email name (Side effects)
- **Nothing new to test**:
  - a "Signature" saved on the editor's profile, ending the letter in place of the editor's full name (Settings bullet 7; Rule 5)
  - a Section Editor or Guest Editor assigned and deciding, a Production editor, or a Site Administrator recording a decision (Actors row 1): the wizard scenario 1 walks as the Editor
  - "Message" emptied (Fields; Rule 10): the banner and "This is not a valid string. This field is required." scenario 2 reads under "Subject:"
  - leaving the wizard through the breadcrumb, the side menu or the browser's Back (Rule 11): the unprompted loss of what was typed that scenario 6 reads after a reload, and the unrecorded outcome it reads after "Cancel Decision"
  - an attached file the wizard cannot find at recording time (Fields; Rule 10): the banner and a message under the box, as scenario 2 reads them for "Subject:" and "CC:"
- **Register carries it**:
  - A6 ("Revert Decline" recorded on a submission that is not declined; Rule 12)
  - A9 (the "Find Template" search refused to a Section Editor, Guest Editor, Series Editor or Moderator; Rule 7)
  - OJS1 ("Waive" on the "Request Payment" page requesting the fee all the same; Rule 16; scenario 10 marks it)
  - A7 (the emptied "To" of "Notify Reviewers" refused without a message; Fields; scenario 6 marks it)
  - A10 (the "Email Templates" entry in the first language after the switch; Rule 8; scenario 8 marks it)
  - A11 (a review-stage decision typed with a past round's number, recorded for that round; Rule 12)
  - A8 and OPS2 (the "Insert Content" rows shown as markup, the empty address row and the row described with a raw code; Rule 5; scenarios 2, 3, 5 and 9 mark them)
  - A2 (the wizard with no page, for want of an assigned Author or of an enabled account, and its closing sentence; Rule 2)
  - A1 (the "New Review Round" heading under "Create New Review Round"; Rule 2; scenario 3 marks it)
  - A5 (the author notices no screen shows; Side effects)
  - A4 (the recommendation's discussion without its writer; Rule 13; scenario 5 marks it)
  - A12 (the "Select Files" row's uploader shown by username; Rule 9; scenario 1 marks it)
  - A14 (the contributor's copy naming several assigned Authors as "the submitting author"; Side effects; scenario 12 marks it)
  - A15 (a recommendation's letter emailed whatever the deciding editor chose under "Discussion added."; Side effects)
  - OJS2 {OJS} (the same mail error on an accept decision with a publication fee, once any assigned Author's account is disabled; Rule 16)
  - A16 (a mail error on a decision that is recorded, once the only assigned Author's account is disabled with the page open; Rule 4)
  - A17 (addresses in "CC:" and "BCC:" out of sight after "Skip this email" and back, and still emailed; Rule 3)
  - A18 (the same mail error once a listed reviewer's account is disabled with the page open; Rule 4)
  - A19 (an opening bracket in the "Search" of "Insert Content"; Rule 5)
  - A20 ("Find Template" and the names it lists; Rule 7)
  - A21 (a wizard left open and recorded after another decision in the same stage; Rule 10)
  - A22 ("Resubmit for review." left in the author's Tasks panel by "Cancel Review Round"; Side effects)
  - A23 ("Days" counting from before a decision that moves the submission or changes its status; Side effects)
  - A24 (a recommendation recorded by a deciding editor from its typed address; Actors row 2)
  - A25 (no "Review Files" panel, and every round's files, on "Cancel Review Round"; Rule 6)
  - A26 (the "Submission Files" sentence on the later stages; Rule 6)
  - A27 (a library file attached under its stored file name; Rule 6; scenario 3 marks it)
  - A28 (the letter of "Cancel Copyediting" on a submission that was never in review; Side effects)
- **No seed**:
  - "Days" on the dashboard back at 0 after "Request Revisions" and "New Review Round" on an idle submission (Side effects): no seed makes a submission idle, so the row reads 0 before the decision too
- **Owned by another feature**:
  - a deciding editor's "Enable these types of notifications." unticked under "Discussion added.", so no Tasks row after a recommendation (Side effects; *Notifications center & email preferences*, scenario 3, which unticks the same box on another event's row)
  - a recommending editor's "Send for Review" ("Send to Internal Review" on a press) recorded as a real decision (Actors row 3; Settings bullet 6; *Submission stage*)
  - the ticked files' copies landing in the next stage's list (Rule 9; Side effects; *Copyediting stage*, scenario 2, and *Production stage*, scenario 2)
  - the closing window of "Send for Review", "Accept and Skip Review", "New Review Round", the review round's "Decline Submission" and "Revert Decline", "Send To Production", "Cancel Copyediting" and "Back To Copyediting" (Rule 11; *Submission stage*, *Review stage & rounds*, *Copyediting stage* and *Production stage*)
  - a Journal Manager who is the submission's Author, offered decision buttons and then refused (Actors rows 1 and 4; *Workflow screen & stage access*, its register's A13)
  - {OMP} no task for the author after "Request Revisions" on Internal Review (Side effects; *Internal review stage*, its register's OMP1)
  - the notice boxes after "Accept Submission" and "Send To Production", a press's "Awaiting approval." among them (Side effects; *Copyediting stage* and *Production stage*)
  - "Request Revisions" opened again on the same page with the option chosen before it was closed (Rule 14; *Review stage & rounds*, scenario 5)
  - the workflow on the new round after "New Review Round" (Rule 11; *Review stage & rounds*, scenario 6)
  - the round's status box after a recommendation, "All recommendations are in and a decision is needed." (Rule 13; *Review stage & rounds*, scenario 11)
  - no reviewers list for the author of a submission whose review is anonymous (Rule 6; *Review stage & rounds*, scenario 12)
  - the workflow back on the review round, or on Submission, after "Cancel Copyediting" (Rule 11; *Copyediting stage*)
  - "Record Decision" on a page left open while the account's password was changed in another browser (Cross-feature interactions; *User profile*, its register's A25)
  - the toolbar of the "Message" box in the discussion windows (Cross-feature interactions; *Discussions*)
  - a declined preprint's workflow landing on "Title & Abstract" after "View Submission Summary" (Rule 11; *Production stage*, scenario 9)
  - the empty "Revisions" list of "Accept Submission" and "Create New Review Round" on a press's Internal Review after the author's revision (Rule 2; *Internal review stage*, its register's OMP2)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-20 and 2026-12-29),
unreviewed unless an entry notes otherwise; the team settles them on spec
review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A6](#a6) | "Revert Decline" recorded on a submission that is not declined emails the author again and can drop a revisions request | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A9](#a9) | A Section Editor's "Find Template" in a decision's email answers "You are not authorized to access the requested resource." | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A11](#a11) | A review-stage decision typed with a past round's number is recorded with that round's reviewer and files | 🐞 | minor | — |
| [A14](#a14) | A decision letter's copy to the other contributors calls every Author the letter went to "the submitting author" | 🐞 | minor | — |
| [A15](#a15) | A recommendation is emailed to a deciding editor who turned off notifications or emails for new discussions | 🐞 | user-visible | — |
| [A16](#a16) | "Record Decision" shows a mail error, although the decision is recorded, when the only assigned Author's account was disabled after the page opened | 🐞 | user-visible · crash: server | issues (claude), 2027-01-01 |
| [A17](#a17) | Addresses typed in "CC:" and "BCC:" go out of sight after "Skip this email" and "Don't skip this email", and still get the email | 🐞 | user-visible | — |
| [A18](#a18) | "Record Decision" shows a mail error once a listed reviewer's account is disabled, and the reviewers listed after that one get no email | 🐞 | user-visible · crash: server | issues (claude), 2027-01-01 |
| [A19](#a19) | An opening bracket typed in the "Search" of "Insert Content" empties the window | 🐞 | minor · crash: script | — |
| [A20](#a20) | "Find Template" does not find some templates by the name it lists them under | 🐞 | minor | — |
| [A21](#a21) | A wizard left open is recorded although another decision was recorded first | 🐞 | minor | — |
| [A22](#a22) | The author's task "Resubmit for review." stays after the editor cancels the review round | 🐞 | minor | — |
| [A23](#a23) | After a decision that moves a submission or changes its status, the dashboard still counts its idle days from before the decision | 🐞 | minor | — |
| [OJS1](#ojs1) | An editor's "Waive" on an accept decision still asks the Author to pay the publication fee | 🐞 | high | issues (claude), 2026-10-04 — re-verified |
| [OJS2](#ojs2) | With a publication fee requested, an accept decision shows a mail error, although it is recorded, when any assigned Author's account is disabled | 🐞 | user-visible · crash: server | — |
| [OPS2](#ops2) | Preprint server emails: "Insert Content" describes the server's initials with a raw code | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A1](#a1) | "Create New Review Round" opens a wizard headed "New Review Round" | ❓ | minor | — |
| [A2](#a2) | A decision with no Author to email opens a wizard with no page, and its closing window still reports an email | ❓ | minor | — |
| [A4](#a4) | The discussion a recommendation opens lists the deciding editors, not the editor who wrote it, and a Section Editor who wrote it does not see it | ❓ | minor | — |
| [A5](#a5) | Most decisions leave the author a notice that no screen shows | ❓ | invisible | — |
| [A7](#a7) | An emptied "To:" on "Notify Reviewers" is refused with the banner alone; the box reads "None" | ❓ | minor | — |
| [A8](#a8) | "Insert Content" lists the reviewers' comments and two signatures as raw markup, and an unset mailing address as an empty row | ❓ | minor | — |
| [A10](#a10) | After the language switch the "Email Templates" entry keeps its first-language snippet | ❓ | minor | — |
| [A12](#a12) | A "Select Files" row names its uploader by username: "Uploaded by {username} on {date}" | ❓ | minor | — |
| [A24](#a24) | A deciding editor who types the address of a recommendation records one, though no button offers it | ❓ | minor | — |
| [A25](#a25) | On "Cancel Review Round" the editor cannot attach a reviewer's file, and is offered the files of every round | ❓ | minor | — |
| [A26](#a26) | On the later stages "Submission Files" is described as the author's files from the submission stage | ❓ | minor | — |
| [A27](#a27) | A library file attached to a letter shows and arrives under its stored file name, not its library name | ❓ | minor | — |
| [A28](#a28) | "Cancel Copyediting" tells the author the submission is back in review when it is back in Submission | ❓ | minor | — |
| [OPS1](#ops1) | A preprint server's wizard has "Decline Submission" and "Revert Decline" alone, with no review page and a two-source "Attach Files" | ✅ | user-visible | — |

### All apps

<a id="a1"></a>
**A1 — Wizard heading differs from the button** · ❓ · minor.
The review stage's button reads "Create New Review Round"; the wizard it
opens is headed "New Review Round", its breadcrumb using the shorter name
too. A tester matching the heading to the button does not find it.
Question: should the wizard carry the button's name? Lean: intended
shortening, ✅; the closing window, "Review Round Created", carries
neither name.
Basis: probe. <sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — A wizard with nothing on it** · ❓ · minor.
When no Author is assigned to the stage (the submitter's assignment was
removed on the Participants panel), or the only assigned Author's account is
disabled, a decision whose only page would be "Notify Authors" ("Decline
Submission", "Revert Decline", "Cancel Copyediting", "Back To Copyediting")
opens as a heading, a sentence and a footer with "Cancel" and "Record
Decision", and records at once; its closing window still reads "All
notifications have been sent, except any you chose to skip." ("Submission
Declined") or "The author has been notified, unless you chose to skip that
email." ("Submission Reactivated", "Sent Back from Copyediting", "Sent
Back to Copyediting"), though nobody was emailed and the Activity Log
shows no email line.
Question: should the wizard say that nobody will be notified? Lean: 🐞
minor for the closing sentence, which reports an email that was not
sent; recording at once is right for a rare state.
Basis: probe. <sup>[f-a2](#fn-a2)</sup>

<a id="a4"></a>
**A4 — The recommender is not on their own discussion** · ❓ · minor.
The discussion "Notify Editors" opens lists the deciding editor alone
under "Participants" and names the recommending editor only under "From",
on the row and beside the message in the window. A Section Editor, Guest
Editor or Series Editor limited to recommendations therefore does not see
it in their own list and cannot follow the replies. An Editor (on a press,
a Press Editor) limited in the same way has the row, can open it and is
offered "Edit" and "Add Message", though not listed under "Participants".
Question: should the recommending editor be a participant? Lean: 🐞, the
reply is addressed to them.
Basis: probe. <sup>[f-a4](#fn-a4)</sup> <sup>v11</sup>

<a id="a5"></a>
**A5 — Author notices nobody sees** · ❓ · invisible.
Most decisions other than the two revision ones write the author a notice
("Submission accepted.", "Submission declined.", "External review process
started.", on a press also "Internal review process started.", "A new
round of reviews was initiated.", "Declined submission reactivated.",
"Production process started."), replacing the previous one. No current
screen lists them, neither the workflow page nor the header Tasks panel,
which shows tasks only. These write none, and the previous notice stays:
"Accept and Skip Review"; "Revert Decline" on the Submission stage or a
preprint server; "Cancel Review Round"; "Cancel Copyediting"; "Back To
Copyediting"; the recommendations; a press's "Send to External Review" from
the Submission stage; and every decision on a press's Internal Review but
"Send to External Review".
Question: is the record still wanted? Lean: ✅ a leftover of the earlier
author dashboard; nothing is lost on screen.
Basis: probe. <sup>[f-a5](#fn-a5)</sup>

<a id="a6"></a>
**A6 — "Revert Decline" recorded on a submission that is not declined emails the author again and can drop a revisions request** · 🐞 · low.
After an editor reverts a decline, the browser's Back button or a
reload brings back the "Revert Decline" page, and "Record Decision"
works a second time. A second tab where the page was already open does
the same. Each time the page closes on "Submission Reactivated", the
author receives "We have reversed the decision to decline your
submission" again, and the Activity Log records another reversal. The
editor expects a refusal, because nothing is left to revert.
The same page also opens by its address on an active submission that
was never declined. On a review round waiting for the author's
revisions, the reversal then drops the revisions request. The author loses
"Upload revisions" and the task "Revision required." (on a press "Revisions
to consider in External Review.") and is not told. The editor can restore
the round with "Request Revisions", which emails the author once more.
A published submission is the exception: there "Record Decision" is refused
(Rule 10). The workflow offers "Revert Decline" only on a declined
submission. So Back, a reload or a second tab only repeat a reversal the
editor meant to make. Losing a revisions request takes an address edited by
hand.
Basis: probe, 2026-10-04. <sup>[f-a6](#fn-a6)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (two runs) found that the task the author of a press's External Review loses reads "Revisions to consider in External Review."; the report's Summary names the journal's "Revision required" alone; an observation, no class or method the report names is changed (2026-12-29)

<a id="a7"></a>
**A7 — An emptied reviewers list is refused without a message** · ❓ · minor.
With every chip removed from "Notify Reviewers", "Record Decision" shows
the banner "There was a problem with the Notify Reviewers step." and "View
Error" opens the page, where the "To:" box reads "None" and carries no
message, while every other refused box names its problem under itself.
Question: should the box carry "This field is required." like the others?
Lean: 🐞; the banner alone leaves the editor to guess.
Basis: probe. <sup>[f-a7](#fn-a7)</sup>

<a id="a8"></a>
**A8 — "Insert Content" shows markup and an empty row** · ❓ · minor.
The "Insert Content" window lists three values as raw markup, "\<p\>",
"\<strong\>", "\<br\>" and links shown as text: the reviewers' comments
(on the pages that have them), the editor's signature and the journal's
signature for automated emails (both on every page). While the journal has
no mailing address saved, its row is there with no value.
Question: should the window render the values as the letter will? Lean:
🐞; the window is there for the editor to read and pick from.
Basis: probe. <sup>[f-a8](#fn-a8)</sup>

<a id="a9"></a>
**A9 — A Section Editor's "Find Template" in a decision's email answers "You are not authorized to access the requested resource."** · 🐞 · medium.
A Section Editor recording a decision types a phrase into "Find Template"
above the email to the authors. Shortly after the typing stops, instead of
the matching templates, a window "Error" opens reading "You are not
authorized to access the requested resource.". After "OK" the phrase
stays in the box and no templates are listed under it.
The decision's own template comes back after "Clear search phrase", or once
the phrase is deleted from the box, and every other template of the journal,
press or server stays out of reach. The decision can still be recorded with
that template or with a letter typed by hand.
A Guest Editor on a journal, a Series Editor on a press and a Moderator on a
preprint server meet the same error. So does a Journal Manager or Editor
whose role has "Permit changes to Settings" turned off.
Basis: probe, 2026-10-04. <sup>[f-a9](#fn-a9)</sup> <sup>v6</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (two runs) found that deleting the phrase from the box brings the decision's own template back as "Clear search phrase" does, where the report's Summary says "only after", and that a journal's Guest Editor meets the error too, whom the Summary and Who do not name; an observation, no class or method the report names is changed (2026-12-29)

<a id="a10"></a>
**A10 — The template list stays in the first language after a switch** · ❓ · minor.
After "Switch to: French" the letter and the recipients' names are French,
but the "Email Templates" entry above still shows its snippet in the first
language.
Question: should the list follow the composer's language? Lean: ✅; the
list is the interface's, the letter is the mail's.
Basis: probe. <sup>[f-a10](#fn-a10)</sup>

<a id="a11"></a>
**A11 — A review-stage decision typed with a past round's number is recorded with that round's reviewer and files** · 🐞 · minor.
An editor types the address of a review-stage decision with a past round's
number, or keeps it from the earlier round. The page should refuse it, as
it refuses a stage the submission has left. Instead the wizard opens for
the past round and "Record Decision" records it. On a submission at round
2, with round 1's number:
- "Accept Submission" sends it to Copyediting with round 1's revision, not
  round 2's, under "Draft Files"; round 1's reviewer is thanked and round
  2's is not told.
- "Decline Submission" declines it and thanks round 1's reviewer.
- "New Review Round" opens round 3 with round 1's revision under "Files for
  Review".
- "Request Revisions" emails the author and gives them the task, but round
  2 still reads "New reviews have been submitted." and "Upload revisions"
  is on the author's "Review Round 1" entry.

A wizard left open while another tab opens a new round does the same with
no address typed ([A21](#a21)).
Basis: probe, 2026-12-29. <sup>[f-a11](#fn-a11)</sup>

<a id="a12"></a>
**A12 — The "Select Files" row names its uploader by username** · ❓ · minor.
An editor reading a "Select Files" row expects the uploader named the way
the "To" chips and the "Attach Review Files" rows name people. The row's
line reads "Uploaded by {username} on {date}" with the account's username
instead, on a journal and a press alike.
Question: should the line carry the uploader's name? Lean: 🐞 minor; the
line is written for a person to read, and a username is not a name.
Basis: test run. <sup>[f-a12](#fn-a12)</sup>

<a id="a14"></a>
**A14 — A decision letter's copy to the other contributors calls every Author the letter went to "the submitting author"** · 🐞 · minor.
A contributor who is not assigned to the submission receives the copy
of a decision letter and expects it to say whom the letter was for and
that its instructions are for the one author who submitted. When the
letter went to several assigned Authors, the copy names all of them in both
places: "The following email was sent to Ada Alpha, Ben Beta, Cleo
Gamma from {journal} …" and "Any instructions in the message below are
intended for the submitting author, Ada Alpha, Ben Beta, Cleo Gamma, and
no action is required of you at this time." The contributor cannot tell
who submitted or whom the instructions address. With one assigned
Author, the usual case, the copy reads right. The sentence was written
for one author and has been filled with all their names
since the 2022 rewrite of decisions: decay, not choice.
Since: 2022-01-18 · Basis: probe, 2026-12-18. <sup>[f-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — A recommendation is emailed to a deciding editor who turned off notifications or emails for new discussions** · 🐞 · user-visible.
On the profile's Notifications tab, the row "Discussion added." has the
boxes "Enable these types of notifications." and "Do not send me an email
for these types of notifications.". A deciding editor who unticks the
first or ticks the second expects no email when a discussion is opened
with them as a participant, and gets none for one started from the
stage's discussions panel. When a recommending editor records a
recommendation, which opens such a discussion, the "Editor
Recommendation" email still arrives. Neither box stops it, and the email
has no "unsubscribe" link. Only the row in the header Tasks panel follows
"Enable these types of notifications.". The message window of the
Participants panel ignores the second box in the same way
(*[Stage participants](U35-stage-participants.md#a16)*).
Basis: probe, 2026-12-23. <sup>[f-a15](#fn-a15)</sup>

<a id="a16"></a>
**A16 — "Record Decision" shows a mail error, although the decision is recorded, when the only assigned Author's account was disabled after the page opened** · 🐞 · user-visible · crash: server.
An editor has a decision page open when a manager disables the account of
the submission's only assigned Author. "Record Decision" should then record
the decision without an email, or refuse it. Instead the app fails on the
server: an "Error" window reads "An email must have a "To", "Cc", or "Bcc"
header.", and "OK" leaves the editor on the decision page as if nothing had
been recorded. The decision is recorded all the same: after "Decline
Submission" the submission's workflow reads "Declined". Pressing "Record
Decision" again shows the same error, and the Activity Log then lists the
decline twice.
The same error comes on "Send for Review" (on a press "Send to External
Review"). The submission is then in review, but the file left ticked on
"Select Files" is not under "Files for Review", and a second "Record
Decision" is refused with "The submission is not at the appropriate stage
of the workflow to take this decision."
Nobody is emailed, not even the contributors who would get the copy of the
letter. A page opened after the account was disabled has no "Notify
Authors" and records without an error ([A2](#a2)). A reviewer's disabled
account brings the same error ([A18](#a18)).
Basis: probe, 2026-12-29. <sup>[f-a16](#fn-a16)</sup>

<a id="a17"></a>
**A17 — Addresses typed in "CC:" and "BCC:" go out of sight after "Skip this email" and "Don't skip this email", and still get the email** · 🐞 · user-visible.
An editor types addresses in "CC:" and "BCC:", presses "Skip this email"
and then "Don't skip this email". The page comes back with the default
letter and just the "Add CC/BCC" link, as if no address had been entered.
"Record Decision" sends those addresses the email all the same, its
attached files included. The editor expects the boxes back in view, or
the addresses gone with the text.
Basis: probe, 2026-12-29. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — "Record Decision" shows a mail error once a listed reviewer's account is disabled, and the reviewers listed after that one get no email** · 🐞 · user-visible · crash: server.
An editor has "Decline Submission" of a review round open when a manager
disables the account of a reviewer listed on "Notify Reviewers". "Record
Decision" should leave that reviewer out and email the others. Instead the
app fails on the server: an "Error" window reads "An email must have a
"To", "Cc", or "Bcc" header." The submission is declined and the author is
emailed all the same. A reviewer listed after the disabled one gets
nothing, and their row stays "Review Submitted" where it should read
"Reviewer Thanked". The Activity Log has no "An email about the decision
was sent to…" line. The same error for an Author's account is
[A16](#a16).
Basis: probe, 2026-12-29. <sup>[f-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — An opening bracket typed in the "Search" of "Insert Content" empties the window** · 🐞 · minor · crash: script.
An editor types "(" in the "Search" box of "Insert Content", alone or in a
phrase, and expects the rows that carry it, or an empty list. The page's
script fails instead: the rows and the "Search" box are gone, and only the
heading and "Close" are left. Closing the window and opening it again
brings everything back, and the letter is untouched. The same window in
"Edit Template" on "Manage Emails" does the same ([Emails
management](U56-emails-management.md), Rule 14).
Basis: probe, 2026-12-29. <sup>[f-a19](#fn-a19)</sup>

<a id="a20"></a>
**A20 — "Find Template" does not find some templates by the name it lists them under** · 🐞 · minor.
The list shows each template by its name, so an editor types that name in
"Find Template". The search does not look at it. On a journal or press
"Ready for Production" lists only "Submission Sent Back to Copyediting",
and "Discussion (Copyediting)" lists nothing; on a preprint server
"Discussion (Production)" lists nothing. The list is then empty and says
nothing. The templates are there: "Request" finds "Ready for Production",
and "Discussion" the discussion ones. Other names do work, "Request
Copyedit" and "Assign Editor" among them, and so does the name of a
template a manager added.
Basis: probe, 2026-12-29. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — A wizard left open is recorded although another decision was recorded first** · 🐞 · minor.
An editor has a decision page open while another editor, or the same one in
a second tab, records a decision. "Record Decision" on the open page should
be refused, as it is once the submission has moved to another stage. While
the submission is still in the stage, it is recorded instead:
- "Decline Submission" open in two tabs records twice, with two emails to
  the author and two lines in the Activity Log (a preprint server too).
- "Accept Submission" left open while another tab declines the submission
  records too. The submission stands in Copyediting with its header still
  reading "Declined", and the author has both letters.
- "Accept Submission" left open while another tab opens a new review round
  accepts the old round ([A11](#a11)).

Basis: probe, 2026-12-29. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — The author's task "Resubmit for review." stays after the editor cancels the review round** · 🐞 · minor.
An editor records "Resubmit for Review" on a round without a reviewer and
then "Cancel Review Round", which sends the submission back to Submission.
The author's Tasks panel should drop the task, as it drops the one of
"Request Revisions". It still reads "Resubmit for review.", and its link
opens a page that asks for nothing. The same task also outlives the
author's upload
(*[Review stage & rounds](U26-review-stage-and-rounds.md#a13)*).
Basis: probe, 2026-12-29. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — After a decision that moves a submission or changes its status, the dashboard still counts its idle days from before the decision** · 🐞 · minor.
An editor records "Decline Submission", "Send for Review" or "Send To
Production" on a submission idle for 40 days. The dashboard's "Days" should
start again, as it does after "Request Revisions" and "New Review Round".
It still reads 40, and the filter "Days since last activity" set to 30
still lists the submission, although it was acted on today. On a preprint
server "Decline Submission" does the same.
Basis: probe, 2026-12-29. <sup>[f-a23](#fn-a23)</sup>

<a id="a24"></a>
**A24 — A deciding editor who types the address of a recommendation records one, though no button offers it** · ❓ · minor.
An assigned Section Editor who decides, or a Journal Manager who is not
assigned, types the address of "Recommend Accept". The "Notify Editors"
page opens and "Record Decision" ends on "Recommendation Submitted". The
letter goes to the assigned deciding editors, the sender included when
they are one. The "Recommendation" box reads "Accept Submission", the
discussion "Editor Recommendation" and the Activity Log line appear, and
the decision buttons stay. It takes an address edited by hand.
Question: should the page refuse a deciding editor? Lean: yes, as it
refuses a recommending editor's typed decision.
Basis: probe, 2026-12-29. <sup>[f-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — On "Cancel Review Round" the editor cannot attach a reviewer's file, and is offered the files of every round** · ❓ · minor.
On the other review-stage decisions "Attach Files" has "Review Files", and
its "Submission Files" lists the round's own files. On "Cancel Review
Round" there is no "Review Files" panel, and the groups "Revisions" and
"Review Files" under "Submission Files" list the files of all the
submission's rounds together. A press's "Send to External Review" on
Internal Review has no "Review Files" panel either.
Question: should "Cancel Review Round" offer what the other review
decisions offer? Lean: yes; nothing on the page explains the difference.
Basis: probe, 2026-12-29. <sup>[f-a25](#fn-a25)</sup>

<a id="a26"></a>
**A26 — On the later stages "Submission Files" is described as the author's files from the submission stage** · ❓ · minor.
On "Send To Production", "Cancel Copyediting" and "Back To Copyediting" the
"Submission Files" panel of "Attach Files" reads "Attach files uploaded by
the author in the submission stage." It then lists "Copyedited", "Draft
Files" or "Production Ready Files", which are other files.
Question: should the sentence name these files? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a26](#fn-a26)</sup>

<a id="a27"></a>
**A27 — A library file attached to a letter shows and arrives under its stored file name, not its library name** · ❓ · minor.
The "Library Files" list names a file as the library does, "Signed
agreement". Once attached, the chip under the message and the attachment in
the author's email carry the stored file's name (on a journal
"article-OTH.pdf"), which the window does not show.
Question: should the chip and the attachment carry the library's name?
Lean: yes; the editor cannot tell from the chip which file was attached.
Basis: probe, 2026-12-29. <sup>[f-a27](#fn-a27)</sup>

<a id="a28"></a>
**A28 — "Cancel Copyediting" tells the author the submission is back in review when it is back in Submission** · ❓ · minor.
A submission accepted with "Accept and Skip Review" was never in review,
and "Cancel Copyediting" returns it to the Submission stage. The default
letter still goes out as "Your submission has been sent back to review" and
says the submission "has been sent back to the review stage".
Question: should the letter name the stage the submission returns to? Lean:
yes; the author is told of a review that is not taking place.
Basis: probe, 2026-12-29. <sup>[f-a28](#fn-a28)</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — An editor's "Waive" on an accept decision still asks the Author to pay the publication fee** · 🐞 · high.
An Editor accepts a submission with "Accept Submission" or "Accept and
Skip Review" and, on the "Request Payment" page, chooses "Waive". The
choice is ignored: the fee is requested just as if "Request publication
fee" had been chosen.
Every Author with an account on the submission gets a "Payment Request
Notification" email and the task "The publication fee is due for
payment.", which opens a page asking for the fee. The fee is not
recorded as waived either, so the article cannot be published until an
editor records the waiver in the submission's "Payments" menu; the task
stays in the Author's Tasks panel even then. Nothing
tells the Editor, and the email cannot be taken back.
It happens on every journal that charges a publication fee.
Basis: probe, 2026-10-04. <sup>[f-ojs1](#fn-ojs1)</sup>

<a id="ojs2"></a>
**OJS2 — With a publication fee requested, an accept decision shows a mail error, although it is recorded, when any assigned Author's account is disabled** · 🐞 · user-visible · crash: server.
A journal charges a publication fee, and the account of one of the
submission's assigned Authors is disabled, whether before the editor opened
the page or since. On "Accept and Skip Review", "Record Decision" should
record the decision and leave that Author out. Instead the app fails on the
server: an "Error" window reads "An email must have a "To", "Cc", or "Bcc"
header." and the editor stays on the decision page. The decision is
recorded all the same, and the files ticked on "Select Files" do not reach
the next stage. The other Author gets the letter and the payment request.
Without a fee the same submission is accepted with no error, as long as one
Author's account is enabled ([A16](#a16)).
Basis: probe, 2027-01-01. <sup>[f-ojs2](#fn-ojs2)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A two-decision wizard on a preprint server** · ✅ · user-visible.
A preprint server's only decisions are the Production stage's "Decline
Submission" and "Revert Decline", each a one-page wizard; its "Attach Files"
window offers "Upload File" and "Library Files" and no submission file
source; it records no recommendations, so a Moderator limited to
recommendations is offered no decision at all on a preprint in Production
("Post the preprint" alone, no "Recommendation" box), and a typed
recommendation address reads "This decision could not be found. Please
provide a recognized decision type."; it asks no minimum-reviews question. A
journal or press runs the full roster of Rule 2.
Basis: probe. <sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — Preprint server emails: "Insert Content" describes the server's initials with a raw code** · 🐞 · low.
On a preprint server, the "Insert Content" window of every email but
"Password Reset Confirm" and "Validate Email (Site)" lists the server's
initials with the description
"##emailTemplate.variable.context.contextAcronym##" instead of a
sentence. A journal reads "The journal's initials", a press "The
press's initials".
The row's "Insert" button still works, and in English every other row
reads as a sentence. The raw code shows in a decision's email (such as "Decline
Submission"), in the server's "Signature" under Settings › Workflow ›
"Emails", and in the body of "Edit Template" on the Emails page.
It shows in every interface language, because no language of OPS has
the sentence. Released servers have shown it since OPS 3.5.0-2.
Basis: probe, 2026-10-04. <sup>[f-ops2](#fn-ops2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 (two runs) found further rows of the window described with raw codes in the French interface, on a preprint server and on a press, whose French texts are missing (translators' work, no fault of its own); the report's Summary says every other row reads as a sentence, true in English only; an observation, no class or method the report names is changed (2026-12-29)

### Retired

<a id="a3"></a>
**A3 — Reviewer names shown where one will be sent** · ✅ · retired. Overturned: not a bug.

<a id="omp1"></a>
**OMP1 — The press's "Review Cancel" email leaves "{$journalName}" unfilled** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — A blank page for a decision the decision page cannot show, its number typed** · ✅ · retired. Not on this version.

<a id="ops3"></a>
**OPS3 — Preprint server: a Moderator limited to recommendations cannot open a posted preprint** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-29: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`. Paths without an app are the same file in the three. A note
that says "this version" with 2026-12-29 or 2026-12-29/30 is a drive of these
commits on the version's own installs, two runs each on scratch contexts, by
the kept scripts `lines/stable-3_5_0/shared/playwright/checks/U34-stable-3_5_0/`
(`K1/k1.js`, `K2/k2.js`, `K3/k3.js`, `K4/k4.js`, named K1 to K4 below); the
notes v1 to v17 are such drives. The other probes were driven on the apps'
development line, where the code a note cites reads the same as here unless
the note says otherwise; they stay as the history of the claim.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-29 on this version, all three apps (K1, part
`disc`): neither "Add discussion" nor "Add Message" has "Insert Content" or
"Attach Files"; the "Message" box has a toolbar of its own, "Insert Tag" among
its buttons, and under it stands an "Attached Files" list with "Upload File"
and "Select Files". No screen of the editor's or the author's has a page or
button for a written response to the reviews. Code: no `Composer` outside
`record.tpl` in lib/ui-library's `src` or the templates; the discussion windows
are `lib/pkp/controllers/grid/queries/` forms
(*[Discussions](U37-tasks-and-discussions.md)*, Rules 6 and 13).

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-29 on this version, OJS and OMP (K1, parts `gates`
and `roles`): a Production editor not assigned to the submission is offered the
decision buttons on Submission, Review, Copyediting and Production and recorded
"Decline Submission" on a Submission one; one assigned as Production editor is
offered them on Copyediting and Production alone, with the no-access box on the
other stages, and recorded "Send To Production". The role's group is manager
level with Copyediting and Production as its stages.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-29 on this version, all three apps (K1, part
`pub`): on a published submission "Record Decision" opens "Error" · "You can not
record a decision or recommend a decision for this submission because it has
already been published." · "OK"; after "OK" the same page stays; stage and
status unchanged after a reload, no email to the Author, no Activity Log line.
Pressed: "Send To Production" and "Cancel Copyediting" on one published from
Copyediting (OJS, OMP), "Back To Copyediting" on a press's published from
Production; a journal offers no "Back To Copyediting" once published, and typed
it meets the same refusal. A posted preprint offers no decision ("Post the
preprint" alone); `decision=8` and `decision=16` typed are refused the same way.
Control: "Send To Production" on a scheduled submission records. Code:
`PKPSubmissionController::addDecision()` answers 403
`api.decisions.403.alreadyPublished` for `STATUS_PUBLISHED` before anything is
stored; `DecisionHandler::record()` does not read the status.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-29 on this version, all three apps (K1, part
`pub:numbers`): `decision=33`, `34` and `35` typed by a manager and by the site
administrator, on a submission in Production and on a published one, answer the
access-denied page "This decision could not be found. Please provide a
recognized decision type.", with no server error. Code: the rosters of
`getDecisionTypes()` hold no type of those numbers, so
`DecisionTypeRequiredPolicy` denies.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-29 on this version (K2, parts `letter`, `rr`, `ne`,
`can`; the review pages on OJS and OMP): 28 rows on a Submission-stage "Notify
Authors" (the same on OPS), 29 on "Request Revisions" to the authors, 26 to the
reviewers, 31 to the editors; none about an address for the author to respond to
the reviews, and the "Revisions Requested" letter links to the submission's page
only. "title" in "Search", without Enter, leaves one row, "recipientName" the
recipient's name; a phrase no row carries leaves an empty list with no words;
clearing the box brings all back. "(" empties the window (A19). Code:
lib/ui-library `Search.vue` emits the phrase 250 ms after the last key;
`InsertContent.vue` filters on `key`, `value` and `description`.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-29 on this version, all three apps (K2, part
`find`; the Guest Editor K1, part `letter`). Manager-level: results about 0.3 s
after the last key, no Enter. "Request" (ten rows and "6 more" on the journal)
lists "Request Copyedit" and "Ready for Production"; "Copyedit" lists "Request
Copyedit" and "Discussion (Copyediting)"; "Discussion" the four discussion
templates, on a preprint server "Discussion (Production)"; "Assign" "Assign
Editor" three times on a journal and press; "Index" "Index Completed" and "Index
Requested" on a press alone. Full names: A20. "Discussion (Production)" on a
preprint server loaded "Please enter your message.". A template added under
Manage Emails is found by its name. Section Editor, Guest Editor, Series Editor
and Moderator, limited to recommendations or not: one "Error" window at a time,
also when a phrase is typed slowly; the phrase kept over an empty list after
"OK"; the list back after "Clear search phrase" and after deleting the phrase.
Code: note d; the discussion emails are rows of each app's
`registry/emailTemplates.xml` (`DISCUSSION_NOTIFICATION_*` and their
`alternateTo` templates: `COPYEDIT_REQUEST`, `EDITOR_ASSIGN_*`,
`LAYOUT_REQUEST`, `LAYOUT_COMPLETE`, OMP `INDEX_REQUEST`, `INDEX_COMPLETE`; OPS
`DISCUSSION_NOTIFICATION_PRODUCTION` and `EDITOR_ASSIGN_PRODUCTION`, "Editor
Assigned").

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-29/30 on this version, OJS and OMP (K3, parts
`chain` and `back`): "Cancel Copyediting" as the tables give it (heading,
sentence, template, subject, log line, closing window), "Attach Files" ›
"Submission Files" listing "Draft Files" or "No items found."; the submission
back on the review round it came from, internal or external, or in Submission
when review was skipped (A28). Code: `BackFromCopyediting`,
`editor.submission.decision.backFromCopyediting*`,
`mailable.decision.backFromCopyediting.notifyAuthor.name`,
`emails.editorDecisionBackFromCopyediting.subject`.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-29/30 on this version, OJS and OMP (K3, part
`chain`): "Back To Copyediting" as the tables give it, the attach group
"Production Ready Files", the submission in Copyediting. Code:
`BackFromProduction`, `editor.submission.decision.backToCopyediting*`,
`mailable.decision.backFromProduction.notifyAuthor.name`.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-29 on this version, OJS and OMP (K2, parts `v9` and
`v9l`): "Request Revisions" on a round with one open and one anonymous review,
both reviewers' files attached to the authors' letter. Afterwards the Author's
"Read Review" on the open review listed its file under "Reviewer Files"; the
anonymous review had no row; the letter opened from "Notifications" named no
attachment, while the email carried both files.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-29/30 on this version, OJS and OMP (K3, part
`cancelr`; the emails K2, part `can`): "Cancel Review Round" on a round with an
invited reviewer: the sentence as quoted, the pages "Notify Authors" and "Notify
Reviewers", the template "Reviewer Unassign", the subject "Request for Review
Cancelled"; the reviewer's email with the reviewer's name, the title and the
journal's or press's name filled in and no "{$…}" left. Round 1 goes to
Submission, round 2 to round 1. Code: `CancelReviewRound` mounts
`ReviewerUnassign` (key `REVIEW_CANCEL`, name `mailable.reviewerUnassign.name`,
subject `emails.reviewCancel.subject`, the body with `{$contextName}` in OJS and
OMP).

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-29/30 on this version, a journal's review round and
a press's Internal and External Review (K4, part `rec`): the row "Editor
Recommendation" in "Review Discussions" with the recommending editor under
"From"; "Participants" the deciding editors alone; the first message the letter
with its attached file; no row in a recommending Section or Series Editor's list;
two rows in the deciding editor's after "Change decision" › "Recommend Decline".
Code: `IsRecommendation::addRecommendationQuery()` →
`Repo::query()->addQuery()`, whose `QueryParticipant` rows are the deciding
editors alone (note p).

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-29/30 on this version, OJS and both review stages
of a press (K4, parts `min-ext`, `min-int`), the minimum at 2, one review
"Complete" and one "Review Submitted": "Request Revisions", "Accept Submission"
and "Create New Review Round" ask; "Decline Submission", "Cancel Review Round",
a press's "Send to External Review" and the recommendation buttons do not. Two
"Complete", or one "Reviewer Thanked" and one "Complete", ask nothing; at 3 the
same round asks again; at 0 nothing asks.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-29/30 on this version, OJS and OMP (K3, part
`login`): "Login As" on an assigned Section Editor, "Send for Review" recorded:
the line's text names the Section Editor, its "User" column the administrator,
with no second name; the "Revision … was uploaded" lines name the administrator,
the "An email has been sent" line the Section Editor, whose name and address the
email carries. Code: `Repository::add()` stores `userId` =
`Validation::loggedInAs()` or the signed-in user, and nothing of the editor acted
as but `editorName` in the message.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-29/30 on this version (K3, part `days`; the last
activity set back 40 days by the tooling): "Days" 40 after "Decline Submission"
(all three apps), "Send for Review" and "Send To Production" (OJS and OMP), and
"Days since last activity" at 30 lists them; 0 after "Request Revisions" and "New
Review Round" (OJS and OMP). On OMP the dashboard rows of "Request Revisions" and
"Send to External Review" were read in two further runs, the stored date in all.
Code: `DecisionType::runAdditionalActions()` saves the copy of the submission
read before the event log entry set the new date (A23).

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-29/30 on this version (K3, parts `tasks` and
`taskkept`): on a journal and on a press's External Review, one Author and two,
the wordings and links as stated; "Accept Submission" and "New Review Round"
clear both tasks; "Cancel Review Round" clears the one of "Request Revisions" and
leaves "Resubmit for review." (A22). On a press's Internal Review neither a sole
Author nor either of two got a task. Code: note o; the uploads' half is *Review
stage & rounds*' (its A9, A13, A14, OMP3).

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-29 on this version, all three apps (K1, part
`stale`): the password changed in a second browser, "Record Decision" on the open
"Decline Submission" shows "Submission Declined" with the sentence that
notifications were sent; the submission unchanged for another editor, no email,
no Activity Log line; "View Submission Summary" lands on the Login page. Seen on
this version 2026-12-24 too, by the drive of *User profile*
(`U03-stable-3_5_0/K4/k4.js`, part `stale`).

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-29 on this version, OPS (K1, part `limited`): a
Moderator limited to recommendations opens a preprint in Production, a declined
one and a posted one (by its address and from "Published") without an "Error"
window, is offered "Post the preprint" alone on each and sees no "Recommendation"
box; `decision=8` typed reads "You do not have permission to record this decision
on this submission.", `decision=9` "This decision could not be found. Please
provide a recognized decision type.". Code: OPS
`classes/submission/maps/Schema.php::getAvailableEditorialDecisions()`.

<a id="fn-a"></a>
**a** — The page: `lib/pkp/pages/decision/DecisionHandler.php::record()` (route `decision/record/{submissionId}?decision=N[&reviewRoundId=M]`, dispatched by each app's `pages/decision/index.php` with no subclass), rendering `lib/pkp/templates/decision/record.tpl` around `lib/ui-library/src/components/Container/DecisionPage.vue`. Heading: `{translate key="semicolon" label=$decisionType->getLabel()} {{ currentStep.name }}` when `steps.length > 1` (`semicolon` is "{$label}: "), the label alone otherwise; `app__pageDescription` is `$decisionType->getDescription()`. Rail: `<steps>` with `label` `editor.decision.completeSteps` "Complete the following steps to take this decision" (the list's accessible name), `progress-label` `common.showingSteps` "{$current}/{$total} steps", `show-steps-label` `common.showAllSteps` "Show all steps"; `Steps.vue` renders a numbered `<ol>`, a visited step (`startedSteps`) as a `<button>` (the check only when it is in `completedSteps` and not the current one), an unvisited one as a `<span>`, gives the whole list the class `-screenReader` when there is one step, and switches to `collapsed` when the buttons' summed width exceeds the container. Breadcrumb: `DecisionHandler::getBreadcrumb()` (`navigation.dashboard` "Dashboard", then `getShortAuthorString()` + `getLocalizedFullTitle()` limited to 50 characters with "...", then the label); browser title `getLabel() | authors-or-title`. The buttons that open it: `lib/ui-library/src/pages/workflow/composables/useWorkflowDecisions.js::openDecisionPage()` redirects to the page with `decision`, `ret` (the dashboard address to return to), `reviewRoundId` and `stageId`. Live-driven 2026-09-19 and 2026-09-20 by the Copyediting and Production stages' suites on all three apps: the heading "{Decision}: {Step}" on multi-step wizards and "{Decision}" alone on one-step ones, the rail item "1 Notify Authors", "Continue", "Record Decision" (`apps/*/playwright/pages/{CopyeditingStagePages,ProductionStagePages,DecisionPage}.js`). Live-probed 2026-09-20 (Rules 1, 10, 11; all three apps): the heading "Accept Submission: Notify Authors" and the sentence under it; the rail "1 Notify Authors", "2 Notify Reviewers", "3 Select Files", a visited or skipped item a button with a check in place of its number, the current one numbered, an unreached one plain text that ignores a click; the breadcrumb Dashboard › the submission › the decision; in a narrow window the collapsed rail's "{n}/{total} steps" count and its unfold button. Live-probed 2026-12-29 on this version (Rule 1; all three apps; K1, part `page`): with one page no rail on screen, the list "1 Notify Authors" being in the page for screen readers only; after going back by the rail "1 Notify Authors" numbered, "Notify Reviewers" with its check, "3 Select Files" numbered and a button; at 800 pixels "1/3 steps".

<a id="fn-b"></a>
**b** — Permissions: `DecisionHandler::__construct()` role-assigns `record` to `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`, `ROLE_ID_SUB_EDITOR` (an assistant, author, reviewer or reader fails `RoleBasedHandlerOperationPolicy` and lands on `user/authorizationDenied`, the access-denied page); `authorize()` stacks `UserRequiredPolicy`, `ContextAccessPolicy`, `SubmissionRequiredPolicy`, `DecisionWritePolicy` = `DecisionTypeRequiredPolicy` (an unknown `decision` number denies with `editor.submission.workflowDecision.typeInvalid`) + `DecisionStageValidPolicy` (`$submission->stageId === $decisionType->getStageId()`, else `editor.submission.workflowDecision.invalidStage`) + `DecisionAllowedPolicy` (`lib/pkp/classes/security/authorization/internal/DecisionAllowedPolicy.php`): with no stage assignment at the active stage, a `ROLE_ID_SITE_ADMIN` or `ROLE_ID_MANAGER` user is permitted and anyone else denied with advice `editor.submission.workflowDecision.noUnassignedDecisions` "You must be assigned to this submission in order to record an editorial decision."; with assignments, a manager- or sub-editor-group assignment permits when `!recommendOnly`, or when `recommendOnly` and the decision `isRecommendation()`, or when the decision is in `getDecisionTypesMadeByRecommendingUsers($stageId)` (OJS `classes/decision/Repository.php`: `[new SendExternalReview()]` at `WORKFLOW_STAGE_ID_SUBMISSION`; OMP `[new SendInternalReview()]`; OPS none); the policy's own message is `editor.submission.workflowDecision.disallowedDecision` "You do not have permission to record this decision on this submission.". `PKPPageRouter::handleAuthorizationFailure()` redirects to `user/authorizationDenied?message=<key>`, so the denied page prints the failing policy's message. `record()` itself throws `NotFoundHttpException` (the bare "404 Not Found" page) when the stage does not match, when a review-stage decision lacks a `reviewRoundId` or the round is not the submission's, when a `DecisionRetractable` decision (`CancelReviewRound`) cannot retract, and when a recommendation is opened with no deciding editor (`StageAssignment … withRecommendOnly(false)` empty). The API twin: `PKPSubmissionController::addDecision()` (`POST submissions/{id}/decisions`) under the same `DecisionWritePolicy`, answering a 403 `api.decisions.403.alreadyPublished` for a published submission (v3) and the `Repo::decision()->validate()` errors as 400. The same-role ordering in the Actors table: the deciding roles of the stage specs. Live-probed 2026-09-20 (Actors rows 1–4, Rule 12; all three apps): an assistant, a reviewer, an author and a reader read "The current role does not have access to this operation."; an unassigned Section Editor "You must be assigned to this submission in order to record an editorial decision."; an unassigned Journal Manager opens the wizard; a decision of another stage, and a bookmarked page reloaded after the submission moved on, read "The submission is not at the appropriate stage of the workflow to take this decision." (the `DecisionStageValidPolicy` advice on the access-denied page, not the handler's 404); a review-stage decision typed without its round, with a missing round or another submission's round, and a recommendation with no deciding editor assigned answer the bare "404 Not Found"; an unknown decision number, and on the preprint server every number outside its roster (recommendations included), "This decision could not be found. Please provide a recognized decision type."; a recommending editor typing a decision "You do not have permission to record this decision on this submission." and, on a press, the same for "Send to External Review" while "Send to Internal Review" opens; a hand-typed "Revert Decline" on a never-declined submission opens and records (A6); a past round's number opens the wizard (A11).  Re-probed 2026-11-11 (Actors rows 1, 2 and 4; all three apps on `main`, PKP's default dataset, twice): a recommend-only Section Editor (OJS, "Accept Submission" with the round) and Series Editor (OMP, "Decline Submission" on Internal Review with the round) read "You do not have permission to record this decision on this submission."; on the preprint server "Decline Submission" and "Revert Decline" typed opened the wizard for the unassigned Preprint Server Manager and the assigned Moderator, and once the Moderator was limited to recommendations those two read "You do not have permission to record this decision on this submission." while the workflow offered "Post the preprint" alone; "Recommend Accept" typed on the preprint server read "This decision could not be found. Please provide a recognized decision type." for all three accounts; with every deciding editor removed through Participants › "Remove", the recommending editor's round held no button, the box read "You can not make a recommendation until an editor is assigned with permission to record a decision.", and the typed recommendation answered the bare "404 Not Found" (OJS and OMP). Live-probed 2026-12-29 on this version (Actors, Rule 12; K1): a Journal Manager assigned only as the Author offered the buttons and refused by `DecisionAllowedPolicy` (all three apps); an Editor whose assignment carries the limit, set by the tooling and not in the window, offered what a recommending editor is (OJS, OMP; control, the same role assigned without the limit); the round's own entry ending `workflowMenuKey=workflow_3_{round id}` with no decision button on a past round (external rounds); "Cancel Review Round" typed for a round with an accepted, declined or submitted review answering "404 Not Found" (`DecisionRetractable`); a past round's number recorded (A11); a recommendation typed by a deciding editor recorded (A24).

<a id="fn-c"></a>
**c** — The page roster is each type's `getSteps()` (`lib/pkp/classes/decision/types/*.php`), each `Steps::addStep()` dropping a step whose `isValidStep()` is false, which for `steps/Email.php` means "no recipients" (`$this->recipients` after filtering `getDisabled()` users); every type also guards the authors' step with `if (count($authors))` on `Steps::getStageParticipants(ROLE_ID_AUTHOR)` (authors assigned at `getStageId()`). `SendExternalReview` (trait `InSubmissionStage`): `Email` `notifyAuthors` + `PromoteFiles` `promoteFilesToReview` (`editor.submission.selectFiles` "Select Files", `editor.submission.decision.promoteFiles.externalReview`, target `SUBMISSION_FILE_REVIEW_FILE`) listing `submission.submit.submissionFiles` "Submission Files" (`SUBMISSION_FILE_SUBMISSION`, `selectedByDefault` true); `SkipExternalReview`: the same lists, target `SUBMISSION_FILE_FINAL`, description `…promoteFiles.copyediting`; `InitialDecline`, `RevertInitialDecline`, `RevertDecline`, `BackFromCopyediting`, `BackFromProduction`: the authors' step alone; `Accept` (trait `InExternalReviewRound`): authors, then `notifyReviewers` when `getReviewAssignments(…, REVIEW_ASSIGNMENT_COMPLETED)` (status in `ReviewAssignment::REVIEW_COMPLETE_STATUSES`: `RECEIVED`, `VIEWED`, `COMPLETE`, `THANKED`, the rows "Review Submitted", "Review Viewed", "Complete", "Reviewer Thanked") is non-empty, with `canChangeRecipients(true)` and `anonymizeRecipients(true)`, then `PromoteFiles` `promoteFilesToCopyediting` listing `editor.submission.revisions` "Revisions" (`SUBMISSION_FILE_REVIEW_REVISION` of the round); `RequestRevisions`, `Resubmit`, `Decline`: authors + reviewers (completed); `NewExternalReviewRound`: authors + `PromoteFiles` "Revisions" (target `SUBMISSION_FILE_REVIEW_FILE`); `CancelReviewRound`: authors + reviewers with `REVIEW_ASSIGNMENT_ACTIVE` (`!getDeclined() && !getCancelled()`) through `ReviewerUnassign`, `canChangeRecipients(true)`; `SendToProduction`: authors + `PromoteFiles` `promoteFilesToProduction` listing `submission.copyedited` "Copyedited" (ticked) and `submission.finalDraft` "Draft Files" (`false`); the four `Recommend*` types (trait `IsRecommendation`): one `Email` `discussion` "Notify Editors" with `canSkip(false)`. OJS `classes/decision/types/{Accept,SkipExternalReview}.php` prepend `RequestPayment::getPaymentForm()` when `getPaymentManager($context)->publicationEnabled()` (note s). OMP `classes/decision/types/`: `SendInternalReview` (authors + "Select Files" listing "Submission Files", description `…promoteFiles.internalReview`, target `SUBMISSION_FILE_INTERNAL_REVIEW_FILE`), `SkipInternalReview extends PKP SendExternalReview` (the Submission-stage "Send to External Review", label from the OMP override of `editor.submission.decision.sendExternalReview`), OMP `SendExternalReview` with trait `InInternalReviewRound` (the Internal Review stage's button; "Select Files" lists "Revisions" of `SUBMISSION_FILE_INTERNAL_REVIEW_REVISION`), and the `*Internal` twins (`AcceptFromInternal`, `RequestRevisionsInternal`, `ResubmitInternal`, `DeclineInternal`, `RevertDeclineInternal`, `NewInternalReviewRound`, `CancelInternalReviewRound`, `Recommend*Internal`, `RecommendSendExternalReview`), which change the decision number and stage, except that `AcceptFromInternal` and `NewInternalReviewRound` inherit lib/pkp's "Revisions" list unchanged, filtered on the external revision file stage (`SUBMISSION_FILE_REVIEW_REVISION`) where an internal round's revised files sit in `SUBMISSION_FILE_INTERNAL_REVIEW_REVISION`, so the list is empty there (the internal review stage spec's note f-omp2). OPS `classes/decision/types/Decline.php extends InitialDecline` and `RevertDecline.php extends RevertInitialDecline`, both with `getStageId()` `WORKFLOW_STAGE_ID_PRODUCTION`. `getLabel()` of `NewExternalReviewRound` is `editor.submission.decision.newReviewRound` "New Review Round" while the workflow button is `editor.submission.createNewRound` "Create New Review Round" (`workflowConfigEditorialOJS.js`, A1). With no author step and no other step, `record.tpl` renders `.decision__footer--noSteps` (A2). Skipping: `record.tpl` `.decision__skipStep` (`editor.decision.skipEmail` "Skip this email", `v-if="currentStep.type === 'email' && currentStep.canSkip && !skippedSteps.includes(currentStep.id)"`); `DecisionPage.vue::toggleSkippedStep()` pushes the id, clears the step's errors and calls `nextStep()` unless the step is the last; the skipped panel shows `editor.decision.emailSkipped` "This step has been skipped and no email will be sent." with `editor.decision.dontSkipEmail` "Don't skip this email". Live-probed 2026-09-20 (Rule 2; OJS and OMP, the preprint server for its two): every row's pages in their order and default ticks; "New Review Round: Notify Authors" under the "Create New Review Round" button (A1); the wizard with no page recording at once (A2); no "Notify Reviewers" on a round with an invited reviewer only, and "Cancel Review Round" listing that reviewer; on the press's Internal Review "Request Revisions" and "Recommend Revisions" opening their wizard with no choice window. Live-probed 2026-09-28 (Rule 2, the rows "Accept Submission" and "Create New Review Round"; OMP, two runs, a scratch press and its Press Editor): on Internal Review Round 1 after "Request Revisions" and the Author's "Upload revisions" of one file (listed under "Revisions Uploaded" on the Author's page, after a reload too), "Accept Submission" › "Select Files" ("Select files that should be sent to the copyediting stage.") and "Create New Review Round" › "Select Files" ("Select files that should be sent for review.") both showed "Revisions" reading "No items found."; on the same round "Send to External Review" › "Select Files" listed the revision, ticked; on External Review Round 1 of the same press in the same state both decisions listed it under "Revisions", ticked. The pages of both decisions and the heading "New Review Round" were as the table gives them on both rounds. Live-probed 2026-12-29 on this version (Rule 2; OJS and OMP; K1, parts `pages` and `reviewers`): every row, the press's Internal Review ones of "Cancel Review Round", "Decline Submission" and "Revert Decline" included; "Cancel Review Round" with an invited reviewer listing them on "Notify Reviewers", with nobody invited "Notify Authors" alone, and not offered once a reviewer has accepted, declined or submitted. Rule 3 (all three apps; K2, parts `skip` and `res`): after "Don't skip this email" the default subject and text, the attached files showing, an emptied reviewers list still empty (OJS, OMP), the addresses kept out of sight (A17).

<a id="fn-d"></a>
**d** — The composer: `lib/ui-library/src/components/Composer/Composer.vue`, mounted by `record.tpl` with the labels `common.emailTemplates` "Email Templates" (`loadTemplateLabel`), `common.findTemplate` "Find Template", `common.switchTo` "Switch to", `email.to` "To", `common.addCCBCC` "Add CC/BCC", `email.cc` "CC", `email.bcc` "BCC", `email.subject` "Subject" (each label passed through `semicolon`, so the boxes read "To:", "CC:", "BCC:", "Subject:"), `stageParticipants.notify.message` "Message", `common.attachFiles` "Attach Files", `common.attachedFiles` "Attached Files", `common.insert` "Insert", `common.insertContent` "Insert Content", `common.content` "Content", `common.insertContentSearch` "Find content to insert", `common.numberedMore` "{$number} more", `common.searching` "Searching", `search.searchResults` "Search Results", `common.removeItem` "Remove {$item}", `common.deselect` "Deselect". Template list: `steps/Email.php::getEmailTemplates()` = `Repo::emailTemplate()->getByKey($contextId, $mailable::getEmailTemplateKey())` plus the collector's `alternateTo([$key])`; each item shows `localize(name)` and `getBodySnippet()` (70 characters, "..."); `loadTemplate(key)` for a listed template runs `setTimeout(…, 1000)` behind `.composer__loadingTemplateMask` ("Fake a small delay so that the user notices the change"), for an unlisted one fetches `GET emailTemplates/{key}`; `created()` loads `initialTemplateKey` (the mailable's key) at once; `setSubject()` runs `renderPreparedContent()` over the subject so placeholders are resolved in the box, `setBody()` sets the raw body. Search: `search()` calls `GET emailTemplates?searchPhrase=` (`PKPEmailTemplateController::getMany()`, the collector's `searchPhrase`, each word matched in the subject, the body or the `email_key`, not in the name; no key filter; A20), `showSearchResultCount` 10 with the "{n} more" button. The default `canSkip` of `steps/Email.php` is true. `Composer` is mounted by `record.tpl` alone; the discussion windows are the grid forms of `lib/pkp/controllers/grid/queries/` (v1). The search box is `Search.vue`, whose keyup handler emits the phrase 250 ms after the last key, with no Enter (v6). Live-probed 2026-09-20 (Rule 7, Fields; all three apps): the "Email Templates" entries with their 70-character snippets, the subject prefilled with its placeholders resolved, the letter greyed for about a second on a template press and a word typed before it lost; "Find Template" answering ten results and a "{n} more" button from the journal's email templates (which of them the discussions' predefined messages are on this version: v6); a template of another decision ("Submission Declined (Pre-Review)") loaded from a result and sent as loaded, the mail and the Activity Log's "An email has been sent: {subject}" row carrying its subject; the sub-editor role's search (Section Editor, Series Editor, Moderator) answering 401 with the "Error" window (A9) while the manager-level editor's works; a template edited under Manage Emails prefilling the page and an alternative added with "Add Template" joining the list; after "Switch to: French" the list's English snippet (A10).

<a id="fn-e"></a>
**e** — Recipients: `steps/Email.php::getRecipientOptions()` (id + names per locale); `DecisionPage.vue::created()` seeds `recipients` with every option; `Composer.vue` renders `FieldAutosuggestPreset name="to"` with `:is-disabled="!canChangeRecipients"` and `deselectLabel`; `Email::canChangeRecipients` is false by default and set true on the reviewers' step of `Accept`, `Decline`, `RequestRevisions`, `Resubmit` and `CancelReviewRound` only; `DecisionPage::submit()` sends `recipients` only when `canChangeRecipients`, and `NotifyReviewers::validateNotifyReviewersAction()` adds `validator.required` "This field is required." on `.recipients` when empty, and `editor.submission.workflowDecision.invalidRecipients` "You can not send an email to the following recipients: {$names}." for an id outside the round's reviewers. Names in the letter: `Composer.vue::compiledVariables()` overrides `recipientName` with `recipientVariable` (the selected chips' labels joined by `common.commaListSeparator`) when `canChangeRecipients` and `!separateEmails`, and `record.tpl` never passes `separate-emails`, so the reviewers' page renders every name; `FieldPreparedContent.vue::renderedValue()` feeds the editor the rendered text and `fieldChanged()` emits the editor's content, so an edit stores the names (A3); untouched, the raw template body is sent and `NotifyReviewers::sendReviewersEmail()` loops `Mail::send($mailable->recipients([$recipient]))` per reviewer, each `RecipientEmailVariable` resolving to one name. `Email::__construct()` filters `$recipient->getDisabled()`. Live-probed 2026-09-20 (Rule 4, Fields "To"; OJS and OMP): "Notify Authors" and "Notify Editors" chips fixed; "Notify Reviewers" chips each with a remove control and the box offering the round's reviewers back; the letter on screen keeping "{$recipientName}" as a marked token (the `recipientVariable` override above does not reach the field on this build; why was not traced) and each reviewer's email opening with that reviewer's own name, untouched and edited alike (A3 retired); the emptied "To:" refused with the banner alone, the box reading "None" (A7). Live-probed 2026-12-29 (Rule 4; OJS, OMP and OPS `main`, lib/pkp `df3295ba5e`, three runs each on a scratch context, "Decline Submission"): two co-authors enabled when the page opened and disabled from a second browser stayed among the "To" chips and in the sent letter's "Dear {names},"; the letter's To line held the three enabled Authors alone, and the closing window read "Submission Declined". With the accounts disabled before the page opened, the chips held the enabled Authors alone. A deciding editor disabled with the page open was not driven. Live-probed 2026-12-29 on this version (Rule 4, Fields "To"; K2, parts `mid`, `rr` and `dis`): the same for an Author on all three apps; accounts of Authors, reviewers and deciding editors disabled before the page opened on none of the lists; the emptied box listing nobody when pressed and the round's reviewers once a letter is typed (OJS, OMP); a reviewer disabled with the page open (A18).

<a id="fn-f"></a>
**f** — Attachers per decision: `InSubmissionStage::getFileAttachers()` = `Upload` + `FileStage` ("Submission Files" with `withFileStage(SUBMISSION_FILE_SUBMISSION, "Submission Files")`) + `Library`; `InExternalReviewRound::getFileAttachers()` = `Upload` + `ReviewFiles` (`reviewer.submission.reviewFiles` "Review Files", files with `ASSOC_TYPE_REVIEW_ASSIGNMENT` of the round's assignments) + `FileStage` (`email.addAttachment.submissionFiles.reviewDescription`, groups "Revisions" = `SUBMISSION_FILE_REVIEW_REVISION` and "Review Files" = `SUBMISSION_FILE_REVIEW_FILE`, both `reviewRoundIds` of the round) + `Library`; OMP `InInternalReviewRound` the same with the internal file stages; `SendToProduction` = `Upload` + `FileStage` ("Copyedited", "Draft Files") + `Library`; `BackFromCopyediting` = `Upload` + `FileStage` ("Draft Files") + `Library`; `BackFromProduction` = `Upload` + `FileStage` (`editor.submission.production.productionReadyFiles` "Production Ready Files") + `Library`; OPS `Decline` and `RevertDecline` override to `Upload` + `Library` (OPS1). Labels: `lib/pkp/classes/components/fileAttachers/{Upload,FileStage,ReviewFiles,Library}.php` (`common.upload.addFile` "Upload File" and `.description` "Upload a file from your computer."; `email.addAttachment.reviewFiles.description` / `.attach` "Attach Review Files"; `email.addAttachment.submissionFiles.submissionDescription` / `.attach` "Attach Submission Files"; `email.addAttachment.libraryFiles` "Library Files" / `.description` "Attach files from the Submission and Publisher Libraries." / `.attach` "Attach Library Files"; `common.attachSelected` "Attach Selected", `common.back` "Back", `common.addFiles` "Add Files", `common.dragAndDropHere` "Drag and drop files here.", `common.orUploadFile` "Or upload a file", `common.noItemsFound` "No items found."). Vue: `Composer.vue::bodyInit()` registers the `pkpAttachFiles` toolbar button (`common.attachFiles`) opening `FileAttacherModal.vue` (title `attachFilesLabel`), which mounts `FileAttacher.vue` (one `ActionPanel` per attacher) and, on a button, `AttacherModal.vue` (title = the attacher's label) with `FileAttacherUpload.vue` (`FileUploader` to `temporaryFiles`, `FileUploadProgress` with the untranslated "Cancel Upload", the uploaded row's `common.remove` "Remove", "Attach Files" `:is-disabled="!files.length || isUploading"`), `FileAttacherFileStage.vue` (`ListPanel` headed by `currentFileStage.label`, `Dropdown label="Other Files"` when `fileStages.length > 1`, `GET submissions/{id}/files?fileStages[]=…`), `FileAttacherReviewFiles.vue` (`file.reviewerName + ' — ' + name`), `FileAttacherLibrary.vue` (`GET _library?includeSubmissionId=`). `addAttachments()` maps each source to `{name, temporaryFileId | submissionFileId | libraryFileId}` and closes the modal; `removeAttachment(i)` drops a chip. Server validation: `DecisionType::validateEmailAction()` checks each attachment against the temporary-file owner, the submission and `getAllowedAttachmentFileStages()` (submission stage `SUBMISSION_FILE_SUBMISSION`; review `REVIEW_ATTACHMENT`, `REVIEW_FILE`, `REVIEW_REVISION`; `SendToProduction` `FINAL`, `COPYEDIT`; `BackFromCopyediting` `FINAL`; `BackFromProduction` `PRODUCTION_READY`) or the library, adding `email.attachmentNotFound` "The file {$fileName} could not be attached." to `attachments`. Sending: `DecisionType::addEmailDataToMailable()` → `attachTemporaryFile` / `attachSubmissionFile` / `attachLibraryFile`. Author visibility: `NotifyAuthors::shareReviewAttachmentFiles()` sets `viewable` on every attached `SUBMISSION_FILE_REVIEW_ATTACHMENT` of the round after `Accept`, `Decline`, `RequestRevisions` and `Resubmit`. Live-probed 2026-09-20 (Rule 6; all three apps, the review source on OJS and OMP): the four panels' headings, sentences and buttons; "Upload File" with the drop-zone text, "Attach Files" greyed until a file is there, the progress bar, the row with "Remove", the chip and its cross; every second window closing with a "Back" button; "Submission Files" with the first group's rows and the "Other Files" dropdown; "Attach Review Files" listing "{reviewer} — {file}" for a file uploaded by a reviewer whose review was not yet submitted (OJS; the press's reviewer had submitted); "Attach Library Files" reading "No items found." on empty libraries and, after "Add a file" in the workflow header's Library, one row with the file's type ("Marketing"; "Contracts" on the press) and "Download"; the preprint server's "Upload File" and "Library Files" alone; afterwards the author finding the reviewer's file under "Reviewer Files" in the "Read Review" window of a completed open review only, an anonymous review's round listing neither reviewers nor attachments and the "Notifications" letter showing no attachment line. Live-probed 2026-12-29/30 on this version (Rule 6; K3, parts `attach`, `library`, `round` and `chain`; the review and later stages OJS and OMP): two files taken at once; "Cancel Upload" on the row while it uploads; an uploaded file gone when the window was left with "Back" or its close button and opened again; "Download" on the rows of all three lists; no "Review Files" panel on "Cancel Review Round" and on a press's "Send to External Review" (A25); the later stages' sentence (A26); the library file's chip (A27).

<a id="fn-g"></a>
**g** — Placeholders: `steps/Email.php::getVariables()` builds `{key, value, description}` per form locale from `$mailable->getData($locale)` and `getDataDescriptions()`; `Composer.vue` passes `compiledVariables` as `prepared-content` to `FieldPreparedContent.vue`, whose `renderedValue()` shows the text with `{$key}` replaced by the value, and whose toolbar `pkpInsert` button (`common.insertContent`) opens `FieldPreparedContentInsertModal.vue` (title `insertModalLabel` "Insert Content") around `InsertContent.vue`: a search (`insertSearchLabel` "Find content to insert"), an `<ol>` labelled `insertContentLabel` "Content" of `item.value` + `item.description` rows, each with an "Insert" button that `insertContent()`s the value at the cursor and closes the modal. Variable roster: `Mailable::getDataDescriptions()` (`emailTemplate.variable.*`: the context name, url, submission title, id, url, sender name and signature, recipient name and username), plus per mailable `reviewerComments` (`ReviewerComments` trait on `DecisionAcceptNotifyAuthor`, `DecisionDeclineNotifyAuthor`, `DecisionRequestRevisionsNotifyAuthor`, `DecisionResubmitNotifyAuthor`, `RecommendationNotifyEditors`),  `recommendation` (`RecommendationNotifyEditors`), `decisionDescription` (`DecisionNotifyReviewer`). Live-probed 2026-09-20 (Rule 5; all three apps): the letter's first line resolved ("Dear Alex Author,"); the "Insert Content" window with a "Search" box and 28 rows on a Submission-stage "Notify Authors" (the journal's name, addresses, initials and contact; the submission's title, abstract, ID and addresses; the authors' names; the recipient's name and username; the editor's name and signature), plus the reviewers' comments, the recommendation and the decision's description where the mailable carries them, each row ending in an "Insert" button that drops the value at the cursor; the comments and signature rows showing "<p>", "<strong>", "<br>" and "<a href>" as text and the mailing address row empty (A8); on the preprint server the initials row described "##emailTemplate.variable.context.contextAcronym##" (OPS2). The window's "Search" is the same `Search.vue` as "Find Template"'s: it emits the phrase 250 ms after the last key, and on "Clear search phrase" (v5). Signature: `lib/pkp/classes/mail/variables/SenderEmailVariable.php::getSignature()` gives the sender's `signature` in the locale, or `<p>` + the sender's full name when it is empty; the "Decline Submission" template (`emails.editorDecisionInitialDecline.body`) ends `<p>Kind regards,</p>{$signature}`. Live-probed 2026-09-28 (Rule 5, the signature; Settings bullet 7; all three apps, three runs each; a throwaway Section Editor on a scratch context's "Decline Submission" › "Notify Authors", on the Submission stage of the journal and the press and the Production stage of the preprint server): with the profile's "Signature" empty the letter closed "Kind regards," / the editor's full name, and the context manager's, whose signature was never set, closed with the manager's full name; saved as "Kind regards, {name}" (read back after "Save" and after a reload) it closed "Kind regards," / "Kind regards, {name}"; saved as a name and a job title it closed "Kind regards," / that text, and the author's email "Your submission has been declined" ended the same way. Live-probed 2026-12-29 on this version (Rule 5; K2): the rosters as listed (v5). "Notify Editors" ends with a second row of the editors' names that has no description. The review round's row has a value on "Request Revisions" and is empty on the Submission stage's "Decline Submission", on "Cancel Review Round" and on the recommendation. Raw markup in three rows, the journal's signature for automated emails the third; the mailing address shown on a context that has one saved (A8).

<a id="fn-h"></a>
**h** — Locales: `steps/Email.php` receives `$context->getSupportedFormLocales()` and emits `locales` (`{locale, name}`) and `variables` per locale; `Composer.vue::otherLocales` lists the rest, rendered under `switchToLabel` ("Switch to") as one `-linkButton` per locale name; `openSwitchLocale()` opens a dialog titled `switchToNamedLanguageLabel` (`common.switchToNamedItem` "Switch to {$name}") with message `email.confirmSwitchLocale` "Are you sure you want to change to {$localeName} to compose this email? Any changes you have made to the subject and body of the email will be lost.", a primary "Switch to {$name}" and `common.cancel`; `switchLocale()` emits the new `locale` then `loadTemplate(initialTemplateKey)`; `DecisionPage::submit()` sends `locale` per step and `sendAuthorEmail()` passes it to `recipients($recipients, $email->locale)` so names and the letter go out in it. `publicknowledge` has `fr_CA` under "UI" only (seed-facts, 2026-09-03), so no link; a scratch context seeded `context.supportedFormLocales: ['en','fr_CA']` has both (scenarios.md). Live-probed 2026-09-20 (Rule 8; all three apps, scratch contexts with French under "Forms"): the line "Switch to:" with the link "French"; the dialog's title, text and buttons as quoted; after confirming, the French subject and letter and the recipient chip's French name, the "Email Templates" entry keeping its English snippet (A10). Live-probed 2026-12-29 on this version (Rule 8; all three apps; K2, part `lang`): the same, both answers of the dialog and back to English; an address typed in "CC:" before the switch still there, its box in view.

<a id="fn-i"></a>
**i** — "Select Files": `steps/PromoteFiles.php` (`type` `promoteFiles`, `to` file stage, `lists[]` of `{name, files}` from `addFileList(name, collector, selectedByDefault)`, `selected` prefilled with every file of a default-selected list); `record.tpl` renders one `<list-panel :title="list.name">` per list with `SelectSubmissionFileListItem` rows (`download-label` `common.download` "Download", genre name, uploader, `createdAt`) and a checkbox `v-model="step.selected"`. On submit `DecisionPage::submit()` posts the decision first, then, on success, `copyFile()` per selected id: `PUT submissions/{id}/files/{fileId}/copy?stageId=` with `toFileStage` (`PKPSubmissionFileController::copy()`, which picks the latest round of the target review stage when none is given) and opens the completion dialog only after the last copy (`copyCompleted`); a review-stage target lands in the round's files. Descriptions: `editor.submission.decision.promoteFiles.externalReview` "Select files that should be sent to the review stage." (OJS and OMP override lib/pkp's "…sent for review."), `.copyediting` "…to the copyediting stage.", `.production` "…to the production stage.", OMP `.internalReview` "…to the internal review stage.". Live-probed 2026-09-19 (the Copyediting stage's claim check, OJS and OMP): "Send To Production" with no copyedited file lists the draft file unticked on "Select Files" and records with nothing promoted. Live-probed 2026-09-20 (Rule 9; OJS and OMP): the heading "{Decision}: Select Files" with the decision's sentence beneath and the panel "Select Files" opening with "Select files that should be sent to the review stage." (the internal-review sentence on the press; "New Review Round": "Select files that should be sent for review."); the rows' "Download", type and date, the uploader named by username (A12); one file unticked: the round's files list holding the ticked one only and "Submission Files" both. Live-probed 2026-12-29/30 on this version (Rule 9; OJS and OMP; K3, part `chain`): the same; the copies in the next stage's list, read in a second tab while the closing window was open; one Activity Log line "Revision "{file}" was uploaded for file {number}." per copied file.

<a id="fn-j"></a>
**j** — Footer and errors: `record.tpl` `.decision__footer`: `common.cancel` "Cancel" (`is-warnable`), `help.previous` "Previous" (`v-if="!isOnFirstStep && steps.length > 1"`), `common.continue` "Continue" / `editor.decision.recordDecision` "Record Decision" (`is-primary` when `isOnLastStep`), a `<spinner v-if="isSubmitting">`, every button `:disabled="isSubmitting"`. `DecisionPage::nextStep()` opens the next step with no check and `submit()` on the last. `submit()` posts `{decision, actions[], reviewRoundId}` to `POST submissions/{id}/decisions`; a 400 with `decision` opens `ajaxErrorCallback` (the generic error dialog) with `decision[0]`, a 400 with `actions` runs `setStepErrors()` mapping errors by step index into `step.errors` (or `step.form.errors` for a form step), which the `errors` computed turns into one `<notification type="warning">` per step reading `editor.decision.stepError` "There was a problem with the {$stepName} step." with `common.viewError` "View Error" (`openStep(stepId)`); field messages render through `FieldError` under "CC:", "BCC:", "Subject:" and the attachments, and the message editor's own error slot. Server rules: `DecisionType::validateEmailAction()` (`subject` and `body` `required` → `validator.required` "This field is required."; `cc`/`bcc` items `email_or_localhost`); `Repository::validate()` (`editor.submission.workflowDecision.invalidStage` "The submission is not at the appropriate stage of the workflow to take this decision." when `stageId !== $submission->stageId`, the case of a submission moved on since the page loaded; `requiredDecidingEditor`; `requiredReviewRound`; `invalidReviewRound`). Note `DecisionAllowedPolicy` on the API answers a stale page a 403 dialog when the user lost the right meanwhile. Live-driven 2026-09-19/20 by the shipped suites: a submit during the template load mask posts an empty body and fails server-side (`docs/process/patterns.md` pitfall 12). Live-probed 2026-09-20 (Rule 10; all three apps): the banner "There was a problem with the Notify Authors step." at the top of the wizard with "View Error" opening the page; "This is not a valid string. This field is required." under an emptied subject or message, "This is not a valid email address." under "CC:", "The file {file} could not be attached." under the chips for a file deleted after attaching; the spinner and greyed buttons while the recording runs, one record per double press; the stale wizard's "Error" window "The submission is not at the appropriate stage of the workflow to take this decision." after another tab recorded first. Live-probed 2026-12-29/30 on this version (Rule 10; all three apps; K3, parts `refuse` and `stale`): each banner gone once its page's last failing box was corrected, and back with the same words when "Record Decision" was pressed with a box still wrong; the refused wizard open on its page after "OK"; the refusal only when the stage had changed (A21).

<a id="fn-k"></a>
**k** — Cancel and completion: `DecisionPage::cancel()` opens a `modalStyle: 'negative'` dialog titled `abandonDecisionLabel` (`editor.decision.cancelDecision` "Cancel Decision") with `cancelConfirmationPrompt` (`editor.decision.cancelDecision.confirmation` "Are you sure you want to cancel this decision?"), actions "Cancel Decision" (`isWarnable`, `window.location = submissionUrl`) and `keepWorkingLabel` (`common.keepWorking` "Keep Working"); `submissionUrl` is `returnUrlToSubmissionSummary` (the `ret` query parameter, always set by `openDecisionPage()` to `dashboard/editorial?workflowSubmissionId=…`) or the handler's `submissionUrl` (the same address). `openCompletedDialog()` (`modalStyle: 'success'`) is titled `decisionCompleteLabel` (`getCompletedLabel()`) with `decisionCompleteDescription` (`getCompletedMessage()`) and, with `ret`, one action `viewSubmissionSummaryLabel` (`submission.list.viewSubmissionSummary` "View Submission Summary", `element: 'a'`); its `close` also navigates there; without `ret` (a hand-typed address) the actions are `submission.list.viewSubmission` "View Submission" and `submission.list.viewAllSubmissions` "View All Submissions". Live-probed 2026-09-19 (the Production stage's claim check, all three apps): "Cancel" asks "Are you sure you want to cancel this decision?", and "Skip this email" flips to "Don't skip this email"; live-driven 2026-09-19/20 by the Copyediting and Production stages' suites: the completion dialog by its title and its "View Submission Summary" link back to the workflow. Live-probed 2026-09-20 (Rule 11; all three apps): the "Cancel" dialog's title, text and buttons, "Keep Working" leaving the page unchanged, "Cancel Decision" landing on the workflow page; the closing window's title, message and its one control "View Submission Summary" (no close cross), landing on the stage entry the button was pressed on, on the preprint server a declined preprint's "Title & Abstract" page; from a hand-typed address the window offering "View Submission" and "View All Submissions"; the breadcrumb's "Dashboard" with an edited subject leaving without a prompt. Seen on `stable-3_5_0` 2026-12-28 by the drive of *Submission stage* (`lines/stable-3_5_0/shared/playwright/checks/U25-stable-3_5_0/K2/k2.js`, part `moves`): "Cancel" on "Decline Submission" after the email was changed asking "Are you sure you want to cancel this decision?" with "Cancel Decision" and "Keep Working". Live-probed 2026-12-29/30 on this version (Rule 11; all three apps; K3, parts `leave` and `round`; K1, parts `page`, `revert` and `round`): "View Submission Summary" landing on the submission's current stage or round, the Escape key on the closing window leading to the same place; the breadcrumb, the side menu, Back and a reload asking nothing; a typed address closing on "View Submission" and "View All Submissions".

<a id="fn-l"></a>
**l** — Descriptions and closing words are each type's `getDescription()`, `getCompletedLabel()` and `getCompletedMessage()` (`lib/pkp/locale/en/editor.po` `editor.submission.decision.*.description`, `*.completed`, `*.completed.description` / `*.completedDescription`; `editor.submission.recommend.*`), with the OMP `locale/en/editor.po` overrides for `sendExternalReview.completed` "Sent for External Review", `.completed.description` "The submission, {$title}, has been sent to the external review stage." (no author sentence) and the `sendInternalReview.*` set, and OJS/OMP overrides of `promoteFiles.externalReview`. OPS's "Revert Decline" message names the submission stage: *[Production stage](U33-production-stage.md#ops2)*. Live-probed 2026-09-20 (Rule 11's table; each row on the app that has it): every sentence under the heading and every closing window's title and message as quoted, the press's Submission-stage decision named "Send to External Review" on its button and heading. Live-probed 2026-12-29/30 on this version (K3): every row of the table, on every app that has the decision, a press's Internal Review included.

<a id="fn-m"></a>
**m** — Recording: `lib/pkp/classes/decision/Repository.php::add()` inserts the row, writes the event log entry (`SUBMISSION_LOG_EDITOR_DECISION`, or `SUBMISSION_LOG_EDITOR_RECOMMENDATION` for `isRecommendation()`, `userId` `Validation::loggedInAs() ?? request user`, nothing stored of the editor acted as (v13), `message` `$decisionType->getLog()` with `editorName`), runs `runAdditionalActions()` (status, stage, review round status, then the emails; it saves the submission it was given, v14), fires `DecisionAdded`, then `updateNotifications()` (note o). Log keys: `editor.submission.decision.*.log` and `editor.submission.recommend.*.log` (Side effects' table; OMP overrides `sendExternalReview.log` "…to the external review stage."). Author email: `NotifyAuthors::sendAuthorEmail()` → `addEmailDataToMailable()` (`sender($editor)`: `Sender::sender()` sets the From address to the editor's email and full name; subject, body, cc, bcc, attachments) → `Mail::send($mailable->recipients($assignedAuthors, $locale))` → `Repo::emailLogEntry()->logMailable(EDITOR_NOTIFY_AUTHOR, …)` (the row *Review stage & rounds* Rule 16's list reads); then, when `$context->getData('notifyAllAuthors')`, one `DecisionNotifyOtherAuthors` per `getCurrentPublication()->getData('authors')` whose email is set and not among the emails of the accounts the letter went to (`$recipients`: `Repo::user()->get()` gives null for a disabled account, and `array_filter()` drops it), `subject` the letter's subject (the template's own `emails.decision.notifyOtherAuthors.subject` "An update regarding your submission" is not used), `body` the `EDITOR_DECISION_NOTIFY_OTHER_AUTHORS` template (body "<p>The following email was sent to {$submittingAuthorName} from {$contextName} regarding "{$submissionTitle}".</p>…" with `{$messageToSubmittingAuthor}` = the letter). Template names: `mailable.decision.*.name` (`lib/pkp/locale/en/mailable.po`; OPS overrides `initialDecline.notifyAuthor.name` to "Submission Declined"); subjects `emails.editorDecision*.subject` in `lib/pkp/locale/en/emails.po`, with OJS and OMP overriding `editorDecisionAccept.subject` "Your submission has been accepted to {$contextName}" and `editorDecisionSkipReview.subject` "Your submission has been sent for copyediting" (identical texts) and OMP adding `editorDecisionSendToInternal.subject`. Live-probed 2026-09-20 (Side effects; all three apps): the author's email from the editor's name and address with the subject, text and attachment as left on the page, listed on the author's "Notifications" list; the Activity Log's decision line per the table; under "Login As" the line naming the editor acted as; the contributor's copy arriving under the letter's subject and opening "The following email was sent to {author} from {journal} regarding "{title}".". The copy is given the letter's subject and text alone: `DecisionNotifyOtherAuthors` receives no attachments, and its `{$submittingAuthorName}` holds every assigned Author whose account is enabled (A14). Live-probed 2026-12-18 (Side effects, the author's email and the copy; OJS, OMP and OPS `main`, two runs each, a scratch context with three Authors assigned, a contributor with an email and no account, and a contributor entry carrying an assigned Author's own address): a Submission-stage "Decline Submission" with its subject edited and a PDF attached reached the three assigned Authors in one message from the editor's name and address, the PDF attached; the contributor without an account received the copy under the edited subject from the editor's name and address, quoting the letter with no attachment; the assigned Author's own address received one email only. After "Send for Review" (OJS) and "Send to External Review" (OMP) each assigned Author's review stage listed the letter on its "Notifications" list; after the Submission-stage decline the Author's workflow opened on the Submission stage with no "Notifications" list, and on the preprint server no Author page had one. With several assigned Authors, the "To" chips of "Notify Authors", the mail's To line and the letter's "Dear {names}," follow the order in which the stage assignments are read, which varied (submitter first on the journal, once submitter last; submitter last on the press and the server), while the copy named them the same way on every run, the submitter first: a test reads the names as a set. Live-probed 2026-12-29 (Side effects, who gets the copy; OJS, OMP and OPS `main`, lib/pkp `df3295ba5e`, three runs each on a scratch context; kept check `shared/playwright/checks/U34/I1229/copies.js`), on "Decline Submission" (all three apps), "Send for Review" (OJS) and "Send to External Review" (OMP): the submitter and an enabled co-author listed at the account's address got the letter alone; a co-author on the list whose account was disabled got the copy alone; an enabled co-author listed under a second address got the letter at the account's address and the copy at the other; a disabled co-author not on the list got nothing; a contributor with no account got the copy. "The following email was sent to {authors}" named the three enabled Authors and neither disabled one. Live-probed 2026-12-29/30 on this version (Side effects; K3 for the log lines and the table, K4, part `copies`, for the letter and the copy; all three apps): the same, every row of the table; the copy's sentence "You are receiving a copy of this notification because you are identified as an author of the submission." between the two quoted; no copy when the page was skipped or missing or no enabled Author was left; on a preprint server the letter on no page of the Author's.

<a id="fn-n"></a>
**n** — Reviewer emails: `NotifyReviewers::sendReviewersEmail()` loops the posted `recipients`, `Mail::send($mailable->recipients([$recipient], $locale))` per reviewer, for `DecisionNotifyReviewer` (template `EDITOR_DECISION_NOTIFY_REVIEWERS`, name `mailable.decision.notifyReviewer.name` "Notify Reviewers of Decision", subject `emails.decision.notifyReviewers.subject` "Thank you for your review", variable `decisionDescription` from `mailable.decision.notifyReviewer.variable.decisionDescription.{accept,decline,pendingRevisions,resubmit}`) sets `dateAcknowledged` when empty, `considered` to `REVIEW_ASSIGNMENT_CONSIDERED` (from NEW/VIEWED) or `RECONSIDERED`, and `dateConsidered`; each send logs `REVIEW_NOTIFY_REVIEWER` (or `REVIEW_EDIT_NOTIFY_REVIEWER` for `ReviewerUnassign`) and one event `SUBMISSION_LOG_DECISION_EMAIL_SENT` `submission.event.decisionReviewerEmailSent` "An email about the decision was sent to {$recipientCount} reviewer(s) with the subject {$subject}." closes the loop. `CancelReviewRound` uses `ReviewerUnassign` (key `REVIEW_CANCEL`, name `mailable.reviewerUnassign.name` "Reviewer Unassign", subject `emails.reviewCancel.subject` "Request for Review Cancelled", body `emails.reviewCancel.body` with `{$recipientName}`, `{$submissionTitle}` and `{$contextName}`, in OJS and OMP `locale/en/emails.po`; v10). Live-probed 2026-09-20 (Side effects; OJS and OMP): one "Thank you for your review" email per reviewer naming the decision in one sentence; the Activity Log line "An email about the decision was sent to 2 reviewer(s) with the subject …"; each emailed reviewer's row reading "Reviewer Thanked" with "Revert Decision" where it read "Review Submitted". Live-probed 2026-12-29 on this version (Side effects; OJS and OMP; K2, parts `acc`, `dec`, `rr`, `res` and `can`): the same; one "An email has been sent: {subject}" line per emailed reviewer beside the line for all of them; an address in "CC:" copied on each reviewer's email; a reviewer taken off the list still "Review Submitted". The journal's default text of "Request for Review Cancelled" misspells a word, "to cancel the request for you to reivew the submission"; the press's has it right.

<a id="fn-o"></a>
**o** — Notifications: `Repository::updateNotifications()` calls `NotificationManager::updateNotification()` for the assigned authors with the decision's type from `PKPNotificationManager::getNotificationTypeByEditorDecision()` (`ACCEPT` → `NOTIFICATION_TYPE_EDITOR_DECISION_ACCEPT`, `EXTERNAL_REVIEW`, `PENDING_REVISIONS`, `RESUBMIT`, `NEW_EXTERNAL_ROUND` → `NEW_ROUND`, `DECLINE` and `INITIAL_DECLINE` → `DECLINE`, `REVERT_DECLINE`, `SEND_TO_PRODUCTION`; no type for the revert of an initial decline, the back-from decisions, the cancel or the recommendations) plus the app's `getReviewNotificationTypes()` (`PENDING_EXTERNAL_REVISIONS`, OMP also `PENDING_INTERNAL_REVISIONS`); `managerDelegate/EditorDecisionNotificationManager.php::updateNotification()` deletes the submission's earlier editor-decision rows for those users and creates one at `NOTIFICATION_LEVEL_TASK` for `PENDING_REVISIONS` and `RESUBMIT` (`notification.type.editorDecisionPendingRevisions` "Revision required.", `…Resubmit` "Resubmit for review.") and `NOTIFICATION_LEVEL_NORMAL` for the rest (`…Accept` "Submission accepted.", `…ExternalReview` "External review process started.", `…NewRound` "A new round of reviews was initiated.", `…Decline` "Submission declined.", `…RevertDecline` "Declined submission reactivated.", `…SendToProduction` "Production process started."; title `notification.type.editorDecisionTitle` "Latest editor decision."), with `getNotificationUrl()` the author's workflow address. The task level is what the header Tasks panel lists (*Notifications center*, Rule 2); the normal level is fetched by no current screen: `WorkflowNotificationDisplay.vue` asks `notification/fetchNotification` for the copyediting and production notice types alone, and the retired author dashboard was the list that showed them (A5). `PendingRevisionsNotificationManager` (the "Revisions to consider in {$stage}." row) is *Review stage & rounds*' note m. `getSubmissionNotificationTypes()` recomputes `ASSIGN_COPYEDITOR` / `AWAITING_COPYEDITS` on `ACCEPT` and those plus `ASSIGN_PRODUCTIONUSER` / `AWAITING_REPRESENTATIONS` on `SEND_TO_PRODUCTION` (the stage specs' notices). Live-probed 2026-09-20 (Side effects; OJS and OMP): after "Request Revisions" the author's header Tasks panel reads "Revision required." on the journal and "Revisions to consider in External Review." on the press (the `PendingRevisionsNotificationManager` row), "Resubmit for review." on both, each linking to the submission; after "Accept Submission" the row is gone and no screen shows "Submission accepted." (A5). Live-probed 2026-12-29/30 on this version (Side effects; K3, parts `tasks`, `taskkept` and `notices`): v15 for the tasks; "Assign a copyeditor…" for each assigned editor, a recommending one too, and not for an Editor or Journal Manager who is not assigned (OJS, OMP); "Assign a user to create galleys…" on the journal only, the press's Production reading "Awaiting approval." for assigned and unassigned editors alike.

<a id="fn-p"></a>
**p** — Recommendations: trait `lib/pkp/classes/decision/types/traits/IsRecommendation.php`: `getSteps()` adds one `Email` `discussion` (`editor.submissionReview.recordRecommendation.notifyEditors` "Notify Editors", `editor.submission.recommend.notifyEditors.description`) with `Steps::getDecidingEditors()` (manager / sub-editor assignments at the stage with `recommendOnly` false) as recipients, mailable `RecommendationNotifyEditors` (key `EDITOR_RECOMMENDATION`, name `mailable.decision.recommendation.notifyEditors.name` "Recommendation Made", subject `emails.editorRecommendation.subject` "Editor Recommendation", body "…My recommendation is: {$recommendation}…" with `recommendation` = `getRecommendationLabel()`: "Accept Submission", "Decline Submission", "Request Revisions", "Resubmit for Review", OMP "Send to External Review"), `canSkip(false)`; `runAdditionalActions()` → `addRecommendationQuery()`: `Repo::query()->addQuery($submissionId, $stageId, $subject, $body, $editor, $queryParticipantIds, $contextId, false)` with participants = the non-`recommendOnly` editor assignments only (the recommending editor is the head note's `userId`, not a participant: A4), the attachments copied into the head note as `SUBMISSION_FILE_QUERY` files, then `sendEditorsEmail()` `from($editor->getEmail(), $editor->getFullName())` `to` the participants. `DecisionHandler::record()` 404s a recommendation when no deciding editor is assigned; `Repository::validate()` adds `editor.submission.workflowDecision.requiredDecidingEditor` for the API. After recording: `lib/pkp/classes/submission/maps/Schema.php::getPropertyStages()` sets `currentUserRecommendation` (the user's latest recommendation, `{decision, label}`) and `recommendations` for the deciding editor; `WorkflowRecommendOnlyControls.vue` shows the `editor.submission.recommendation` "Recommendation" box with `currentRecommendation.label`, the `editor.submission.workflowDecision.changeDecision` "Change decision" link revealing `getRecommendationActions()` (`editor.submission.recommend.revisions` "Recommend Revisions", `.accept` "Recommend Accept", `.decline` "Recommend Decline"; Internal Review adds `.sendExternalReview` "Recommend Send to External Review"), or `editor.submission.recommendation.noDecidingEditors` "You can not make a recommendation until an editor is assigned with permission to record a decision." when `!submission.editorAssigned`. OPS `classes/decision/Repository.php::isRecommendation()` returns false and its roster holds no `Recommend*` type. Live-probed 2026-09-20 (Rule 13; OJS and OMP): the heading, the sentence, the "To" chips, no "Skip this email", the letter's "My recommendation is: Accept Submission."; the closing window; the "Recommendation" box with a "Change decision" button bringing the three buttons back (four on the press's Internal Review); the discussion listed for the Editor with "Participants" naming the deciding editor alone, the recommender as "Created by" on the row and "Message from" in the window (on this version "From" in both, v11), and absent from the recommender's own panel (A4); the email from the recommender's name; a second recording ("Recommend Decline") replacing the first on both boxes and adding a second "Editor Recommendation" discussion. Live-probed 2026-12-23 (Side effects; OJS and OMP): the deciding editors' Tasks row "{recommending editor} started a discussion: Editor Recommendation: Dear …", none for the recommending editor, and the letter against the choices under "Discussion added." (A15). Live-probed 2026-12-29/30 on this version (Rule 13, Side effects; OJS and both review stages of a press; K4, parts `rec` and `two`): the same (v11); the box "Round 1 Status" reading "New editorial recommendations have been submitted." with a second recommending editor still to answer and "All recommendations are in and a decision is needed." once both had; each recommending editor's own box showing their own recommendation; the letter and the Tasks row against the choices under "Discussion added." (A15).

<a id="fn-q"></a>
**q** — The choice window: `useWorkflowDecisions.js::decisionRequestRevision()` (after the minimum-reviews check) and `decisionRecommendRevision()` open `WorkflowSelectRevisionFormModal.vue` (title `editor.submission.decision.requestRevisions` "Request Revisions") around `SelectRevisionDecisionForm` / `SelectRevisionRecommendationForm` (`lib/pkp/classes/components/forms/decision/`): radio `decision` labelled `editor.review.newReviewRound` "Require New Review Round", options `editor.review.NotifyAuthorRevisions` "Revisions will not be subject to a new round of peer reviews." (`PENDING_REVISIONS`, preselected) and `editor.review.NotifyAuthorResubmit` "Revisions will be subject to a new round of peer reviews." (`RESUBMIT`), submit button `help.next` "Next"; the recommendation form's options `….recommendation` "Revisions should not be subject…" / "Revisions should be subject…" (`RECOMMEND_PENDING_REVISIONS`, `RECOMMEND_RESUBMIT`); on success `openDecisionPage(submission, decision, {reviewRoundId})`. The decision variant's options are also *Review stage & rounds* Rule 11's. Live-probed 2026-09-20 (Rule 14; OJS and OMP): the window "Request Revisions" with "Require New Review Round", both option texts (the decision's and the recommendation's) and "Next"; the second option opening "Recommend Resubmit for Review: Notify Editors"; the cross closing it with nothing opened; on the press's Internal Review "Request Revisions" and "Recommend Revisions" opening their wizard at once, the internal round having no "Resubmit for Review". Live-probed 2026-12-29/30 on this version (Rule 14; OJS and OMP; K4, part `choice`): the same; the window closed with the second option chosen and opened again still had it, and after a reload the first.

<a id="fn-r"></a>
**r** — The warning: `useWorkflowDecisions.js::showWarningDialogAboutMinimumReviewsIfEnabled()` wraps `decisionAccept`, `decisionNewExternalRound`, `decisionRequestRevision` (and OMP's `decisionAcceptInternal`, `decisionPendingRevisionsInternal`, `decisionNewInternalRound`), not `decisionDecline`, `decisionCancelReviewRound`, `decisionResubmitInternal` or any `decisionRecommend*`; `useSubmission.js::checkMinimumConsideredReviews()` returns `shouldMinimumReviewsBeConsidered` when `contextMinReviewsPerSubmission` (the context's `numReviewsPerSubmission`) is set and the stage is a review stage, and `hasMinimumReviewsCount` when the round's `getConfirmedReviewAssignments()` (active assignments whose `statusId` is in `ConfirmedReviewAssignmentStatuses` = `REVIEW_ASSIGNMENT_STATUS_COMPLETE`, `_THANKED`) number at least that; the dialog is `dashboard.proceedWithoutMinimumReviews` "Proceed Without Minimum Confirmed Reviews?" / `dashboard.minimumConfirmedReviewsNotMet` with `common.yesContinue` "Yes, Continue" (`isWarnable`) and `common.cancel`, `modalStyle: 'negative'`. The setting is *Review setup & review forms*' "Minimum Confirmed Reviews Required" (`review.numReviewsPerSubmission` in the context scenario, scenarios.md). A seeded `completed` review is "Review Submitted" and does not count until the editor's "Read Review" › "Confirm" or "Thank Reviewer". Live-probed 2026-09-20 (Rule 15; OJS and OMP, a scratch journal with the minimum at 2): the dialog's title, text and buttons; "Cancel" leaving the round unchanged; "Yes, Continue" opening the wizard; "Decline Submission", "Cancel Review Round", the recommendation buttons and the press's "Send to External Review" asking nothing; with two reviews confirmed "Accept Submission" opening the wizard at once; below the minimum the "Round 1 Status" box reading "Minimum number of confirmed reviews required: 2." in place of "New reviews have been submitted." (the box is *Review stage & rounds*'). Live-probed 2026-12-29/30 on this version: v12; the install default 0 on `publicknowledge`, on a scratch context and on one made with "Create Journal".

<a id="fn-s"></a>
**s** — OJS payment step: `classes/decision/types/traits/RequestPayment.php::getPaymentForm()` = `Form` `payment` (`editor.article.payment.requestPayment` "Request Payment", OJS `locale/en/editor.po`) around `classes/components/forms/decision/RequestPaymentDecisionForm.php`: radio `requestPayment` labelled `common.payment` "Payment", options `payment.requestPublicationFee` "Request publication fee ({$feeAmount})" with `publicationFee . ' ' . currency` (value true, preselected) and `payment.waive` "Waive"; prepended (`addStep(…, true)`) by OJS `Accept::getSteps()` and `SkipExternalReview::getSteps()` when `OJSPaymentManager::publicationEnabled()` (payments on and a publication fee above zero); `validatePaymentAction()` (`payment.requestPublicationFee.notEnabled` "No publication fee is enabled."; `validator.required`); `requestPayment()` → `createQueuedPayment(PAYMENT_TYPE_PUBLICATION)`, `NOTIFICATION_TYPE_PAYMENT_REQUIRED` at task level per assigned author, and `PaymentRequest` mail (key `PAYMENT_REQUEST_NOTIFICATION`, name "Payment Request", subject `emails.paymentRequestNotification.subject` "Payment Request Notification") `from($context->contactEmail, contactName)`. Neither OMP nor OPS subclasses the two types (OMP's `AcceptFromInternal extends Accept` is lib/pkp's). Payments settings have no scenario key (scenarios.md "Field shapes not built yet" lists none; the screen is Settings › Distribution › Payments). `Accept::runAdditionalActions()` calls `requestPayment()` for every payment action present without reading the action's `requestPayment` value, and `validatePaymentAction()` checks only that the key is set (OJS1). Live-probed 2026-09-20 (Rule 16, Settings; OJS on a scratch journal with payments enabled on Settings › Distribution › Payments, the manual plugin's own boxes filled, and the charge set on the "Payments" page's "Payment Types" tab): the first page "Request Payment", the choice "Payment" with "Request publication fee (…)" preselected and "Waive"; with the fee requested the author's Tasks row "The publication fee is due for payment." and the "Payment Request Notification" email from the journal's principal contact; with "Waive", twice on fresh submissions, the same row and email (OJS1). The press shows the Distribution › Payments tab, its "Payments" page answers "404 Not Found" and "Accept Submission" opens with no payment page; the preprint server has no tab. Live-probed 2026-12-29/30 on this version (Rule 16, Settings; K4, part `pay`): the same, on both accept decisions, with two assigned Authors each mailed and given the task, and "Waive" by an Editor and by a Journal Manager; payments off, or on with no charge, open on "Notify Authors"; a press with payments on has the tab and no fee page.

<a id="fn-t"></a>
**t** — Settings: `lib/pkp/schemas/context.json` `notifyAllAuthors` `default: true`; `PKPEmailSetupForm.php` field `notifyAllAuthors` labelled `manager.setup.notifyAllAuthors` "Notify All Authors", description `manager.setup.notifyAllAuthors.description` "Who should receive a notification email when an editorial decision is recorded?", options `.allAuthors` "Send an email notification to all authors of the submission." (true) and `.assignedAuthors` "Only send an email to authors assigned to the submission workflow. Usually, this is the submitting author." (false); live-probed 2026-09-06 on OJS at "Send an email notification to all authors of the submission." on a scratch journal (seed-facts), with no scenario passthrough (scenarios.md "Field shapes not built yet": `notifyAllAuthors`). Templates: `Repo::emailTemplate()->getByKey()` returns the context's edited copy when one exists; alternatives are templates with `alternate_to` = the key (*Emails management*). Live-probed 2026-09-20 (Settings; all three apps): the choice and its two options on Settings › Workflow › Emails, the first selected on the seeded journal and on every scratch context; at that end a contributor with an email and no account receiving the copy under the letter's subject; at the assigned-authors option the assigned Author alone; a template edited under Manage Emails prefilling the page, an "Add Template" alternative joining the decision's list. Live-probed 2026-12-18 (Settings bullet 1; all three apps, `main`, two runs each, three assigned Authors): "Send an email notification to all authors of the submission." selected on `publicknowledge` and on every scratch context; the assigned-authors option, saved, read selected on the same page and after a reload; at the default the contributor with an email and no account received the copy, and at the assigned-authors option the letter reached the three assigned Authors in one message while that contributor's mailbox held nothing five seconds after the letter had arrived. Live-probed 2026-12-29 (Settings bullet 1; all three apps, three runs each): at the assigned-authors option neither a disabled co-author on the list, nor a co-author's second listed address, nor the contributor with no account got a copy; at the default all three did (note m). Live-probed 2026-12-29/30 on this version (Settings; all three apps; K4, part `copies`; the templates K2, part `tmpl`): the same.

<a id="fn-t1"></a>
**t1** — Live-probed 2026-09-19 (the Copyediting and Production stages' claim checks; OJS and OMP for the file page, all three apps for the dialog and the link): the "Select Files" page of "Send To Production" listing the draft file unticked and recording with nothing promoted; the "Cancel" dialog "Are you sure you want to cancel this decision?"; "Skip this email" flipping to "Don't skip this email" when pressed. Live-probed 2026-09-20 again by this spec's own checks (notes c, i, k).

<a id="fn-v"></a>
**v** — Multi-app: `DecisionHandler`, `record.tpl`, `DecisionPage.vue`, `Composer.vue`, the `FileAttacher*` components and the `steps/` classes are lib/pkp and ui-library with no app copy (positive chain evidence). App rosters: OJS `classes/decision/Repository.php::getDecisionTypes()` (18 types), OMP (31, the internal twins added), OPS (2: `Decline`, `RevertDecline`); OPS `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` returns nothing outside Production, and there `Decline` for a queued preprint, `RevertDecline` for a declined one, nothing for a posted one, `isRecommendation()` false, `getReviewNotificationTypes()` empty; OPS `Decline` and `RevertDecline` override `getFileAttachers()` to `Upload` + `Library` (OPS1); OPS `registry/userGroups.xml` installs no reviewer group and `getApplicationStages()` returns Production alone (seed-facts). Locale overrides checked in each app's `locale/en/`: OMP `editor.submission.decision.sendExternalReview` "Send to External Review", `sendInternalReview.*`, `sendExternalReview.completed*` and `.log`, `recommend.sendExternalReview*`, `promoteFiles.internalReview`; OJS and OMP `promoteFiles.externalReview`, `editorDecisionAccept.subject`, `editorDecisionSkipReview.subject`, `reviewCancel.*`; OPS `editorDecisionAccept.subject` (unused: no accept), `editorDecisionRevertInitialDecline.body` ("A moderator will look further…"), `mailable.decision.initialDecline.notifyAuthor.name` "Submission Declined". Live-driven 2026-09-19/20 on all three apps by the Production stage's suites: the one-page "Decline Submission" and "Revert Decline" wizards on the preprint server. Live-probed 2026-09-20 (the preprint server): the rail "1 Notify Authors" alone on "Decline Submission" and "Revert Decline", the "Email Templates" entry "Submission Declined", the "Attach Files" panels "Upload File" and "Library Files"; a Moderator limited to recommendations offered "Post the preprint" alone with no "Recommendation" box, and every decision number outside the server's roster answering "This decision could not be found. Please provide a recognized decision type." (OPS1). On this version the one-page wizard's list "1 Notify Authors" is in the page for screen readers only (note a).

<a id="fn-w"></a>
**w** — Pointers and scope prose. The passages carrying this mark name what this spec covers and the features that describe their own screens; they claim no screen of their own. The drives of 2026-09-20 opened the screens they name only on the way to the wizard's (the stage entries, the header's Tasks panel, Manage Emails, the "Edit Assignment" window, the Library's "Add a file", Settings › Distribution › Payments) and found them as pointed.

<a id="fn-s1"></a>
**s1** — Seeding for the scenarios: the seeded journal `publicknowledge` and roster accounts (passwords = username doubled), scratch submissions through `POST scenarios/submission` with submitter `author.alex` in section ART (series `monographs` on the press), so `editor.diana` is auto-assigned as the Editor on both apps and `sectioneditor.ravi`, whose section and series are others, is the unassigned Section Editor; `manager.maya` is the Journal Manager and `copyeditor.carla` the Copyeditor. A round with submitted reviews: `decisions: ['sendExternalReview']` and `reviewRounds: [{reviewers: [{username: 'reviewer.julia', status: 'completed'}, {username: 'reviewer.paul', status: 'completed'}]}]`; a round with an invited reviewer: `[{username: 'reviewer.julia'}]` (`invited` is the default); a second round holding an invited reviewer: two `reviewRounds` entries, the first with completed reviewers and the second with an invited one (scenarios.md "Decision behaviour worth knowing"); the press's internal round: `decisions: ['sendInternalReview']` and `reviewRounds: [{stage: 'internal', reviewers: [{username: 'reviewer.amara', status: 'completed'}]}]`. Seeded submissions carry no files unless `files[]` or `reviewRounds[].files[]` names them. Three states have a seed key and may be built on screen instead, as the first suites did, before the scenario's first step: a submission file (`files[]`) through the Submission stage's "Upload", a Library file (`libraryFiles[]`) through the workflow header's "Library" › "Add a file", the recommend-only flag (`participants[].recommendOnly`; for an Editor the key alone) through the Participants row's "Edit" › "Edit Assignment" › "Assignment privileges" box. The rest is built on screen: a revision through the round's revisions list, a reviewer's file through the reviewer wizard's "Upload" step of a reviewer seeded `accepted`, who then submits the review (on OJS step 3's recommendation list must be chosen first; no `reviewRounds[].reviewers[].files[]` key, scenarios.md "Field shapes not built yet"), a confirmed review ("Complete") through the editor's "Read Review" › "Confirm" (a `completed` seed is "Review Submitted", note r; `confirmed: true` seeds it where the review carries no file), a contributor without an account or under a second address through the "Contributors" page's "Add Contributor" (`contributors[]` answers 400 on this version; "Country" is required), an edited template and an alternative through Settings › Workflow › Emails ("Edit" and "Add Template"), the "Notify All Authors" choice on the same screen, and a fee-charging journal (`payments` seeds one too) through Settings › Distribution › Payments (enable, currency, the manual plugin and its instructions) and the "Payments" page's "Payment Types" tab (note s). The wizard's address is `{contextPath}/decision/record/{submissionId}?decision=N[&reviewRoundId=M]` (note a) with the app's `Decision` constants for `N` (Submission-stage decline 8, "Decline Submission" (Review) 6, "Cancel Review Round" 31, "Send To Production" 7, "Recommend Accept" 9, "Accept Submission" 2; on a press the same numbers for External Review) and the round's id for `M`, read from the address bar after a Journal Manager presses a review-round button on that submission, or from the seed's response. Mailbox scenarios run on a scratch journal from `POST scenarios/context` with throwaway `users[]` (`manager`, `editor`, `sectionEditor`, `externalReviewer`, `author`), each with `givenName` and `familyName`, since the chips and the letters show them, and addresses naming the app and the test; nobody is auto-assigned on a scratch journal, so the Editor and the Section Editor go in `participants[]` (`role: 'editor'`, `'sectionEditor'`); the mail catcher is Mailpit at `MAILPIT_URL` (default `http://127.0.0.1:8025`), every read scoped by recipient, every absence bounded by an email that did arrive. A two-form-language journal: `context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}`, the submission languages too: with French under "Forms" alone, "Add Contributor" › "Save" on scenario 8's given stays open under "Saving" with no message, the save being refused for the language the submission does not accept (seen 2026-09-20 on OJS and OMP; a finding of *Contributors & affiliations*); a minimum-reviews journal: `review: {numReviewsPerSubmission: 2}`; an open-review journal: `review: {defaultReviewMode: 'open'}`. An address the scenarios type leaves out `ret`, which a pressed button adds and which brings "View Submission Summary" (note k). Per scenario: 1 two seeds on the seeded journal, the first with the two completed reviewers and a revision (its upload already writes "Revision "{file}" was uploaded for file {number}." in the Activity Log, and the decision adds a second line with the same words under the copy's number; seen 2026-12-30 on OMP), the second with `reviewer.julia` invited, read as `editor.diana`; 2 a Submission-stage seed, `editor.diana`; 3 the open-review journal with two `externalReviewer` users, the first submission `reviewRounds: [{reviewers: [{username: rv1, status: 'accepted'}, {username: rv2, status: 'accepted'}]}]` with rv1's review submitted through the wizard with a file and confirmed by the Editor, the second submission with rv2 `completed`, both submitted by the throwaway author; 4 a Submission-stage seed read as `copyeditor.carla`, `author.alex`, `sectioneditor.ravi` and `editor.diana`, with `manager.maya` recording "Send for Review" in a second browser session, and a second seed with two `reviewRounds` entries, `[{reviewers: [{username: 'reviewer.julia', status: 'completed'}]}, {reviewers: [{username: 'reviewer.paul', status: 'accepted'}]}]`, whose round ids the seed's response gives, `manager.maya` reading its past round and `editor.diana` typing its addresses; 5 a scratch journal with throwaway `editor` and `sectionEditor`, the first submission with both in `participants[]` and one `externalReviewer` `completed`, the second with the Section Editor alone, the flag set on both, and a second throwaway `editor` with `recommendOnly: true` on four more seeds (no decision; `['sendExternalReview']` with an empty round and the first `editor` beside them; `['skipExternalReview']`; `['skipExternalReview', 'sendToProduction']`), the two Tasks panels read once the Editor's email has arrived and before "Change decision"; 6 the minimum-reviews journal with a throwaway `manager` (the CC address, read from the CC line of the reviewers' emails, since the mail catcher's search matches the To line alone) and three `externalReviewer` users: submission one with two `completed`, submission two with two `completed` then confirmed on screen, submission three with two `reviewRounds` entries, `[{reviewers: [{username: rv1, status: 'completed'}]}, {reviewers: [{username: rv3}]}]`, submission four with one entry and no reviewer; 7 a scratch journal with a throwaway `manager` (the CC address), the template edited and the alternative added by that manager, the first submission with a submission file and the contributor added on screen, the second seeded `published: true` with no `decisions` (published from Copyediting on this version) and pressed before the decline, whose email bounds its silence, the copy's attachments read from the mail catcher's message, and the Author's workflow read as the throwaway `author` after the decline's email has arrived; 8 the two-form-language journal, its "Notify All Authors" flipped by the throwaway manager, whose address is the one in "CC:", the contributor added on screen, the control a Submission-stage seed on the seeded journal; 9 a scratch preprint server with throwaway `manager`, `sectionEditor` (a Moderator, `role: 'sectionEditor'`) and `author`, two preprints of that author, the second `published: true`, the Moderator in `participants[]` of both with the limit, the recommendation address `decision=9` and the decline address `decision=8`, typed by the Moderator and the Author and, on the posted preprint, by the manager, the Author's workflow read after the decline's email has arrived; 10 a scratch journal with throwaway `manager`, `editor` and `author`, payments enabled and the charge set by the manager on screen, the control a Submission-stage seed on the seeded journal read as `editor.diana`; 11 five seeds on the seeded press, the first at the Submission stage with a file uploaded on screen, the second with the internal round above, the third with `decisions: ['sendExternalReview']` and `reviewer.julia` `completed`, the fourth as the second, the fifth with an internal round holding `reviewer.adam` invited, read as `editor.diana`; 12 on each app a scratch context with a throwaway `manager` and five throwaway `author` users, Ben and Fay with `users[].disabled: true`; both submissions from Ada's account (`submitter`, which puts them on the Contributors list), the first with Ben, Cleo and Fay in `participants[]` (`role: 'author'`) and, added on screen as contributors, Ben at the account's address and Cleo at a second one, the second with Eve in both, at the account's address; "Notify All Authors" left as the context is created; Eve's account disabled on screen by the same manager in a second page; the "To" names and the names in the copy read as a set (note m), every mailbox read by its own address and Fay's empty one after the letter and both copies of the first decline have arrived. The recipe is the tooling's: no screen shows it.

<a id="fn-a1"></a>
**f-a1** — Note c: `NewExternalReviewRound::getLabel()` is `editor.submission.decision.newReviewRound` ("New Review Round", also the breadcrumb and `pageTitle`), `getCompletedLabel()` `…newReviewRound.completed` "Review Round Created"; the button is `workflowConfigEditorialOJS.js` `t('editor.submission.createNewRound')` "Create New Review Round". OMP's `NewInternalReviewRound` inherits the label. Live-probed 2026-09-20 on OJS and OMP: the button "Create New Review Round", the wizard "New Review Round: Notify Authors", the breadcrumb "New Review Round", the closing window "Review Round Created". Live-probed 2026-12-29 on this version (K1): the same, a press's Internal Review included; the closing window carries neither the button's name nor the heading's.

<a id="fn-a2"></a>
**f-a2** — Note c: every one-page type guards its `Email` with `if (count($authors))`; `Steps::getState()` then returns `[]`, `record.tpl` renders no `<steps>` (`v-if="steps.length"`) and the footer with class `decision__footer--noSteps`; `DecisionPage::created()` skips `openStep`, `isOnLastStep` is true (index −1 === length −1), so the one button reads "Record Decision" and `submit()` posts `actions: []`. The author's assignment is removed through the Participants panel's row menu (*Stage participants*). Live-probed 2026-09-20 on all three apps: the wizard with no page recording at once; the closing sentences as quoted; no new mail for the author and no "An email has been sent" line in the Activity Log. Live-probed 2026-12-29 (all three apps, three runs each): "Decline Submission" opened with the only assigned Author's account disabled (`Email::__construct()` and `Steps::getStageParticipants()` leave a disabled user out) showed no page, recorded at once and closed on "Submission Declined" with "All notifications have been sent, except any you chose to skip."; neither the Author nor a contributor with no account was emailed. Live-probed 2026-12-29 on this version (K1, part `noauthor`; the later stages OJS and OMP): the assignment removed and the account disabled, all four decisions: recorded at once, no email in any mailbox and no email line in the Activity Log on either path; "Cancel Copyediting" and "Back To Copyediting" close on "Sent Back from Copyediting" and "Sent Back to Copyediting" with "The author has been notified, unless you chose to skip that email."

<a id="fn-a4"></a>
**f-a4** — Note p: `IsRecommendation::addRecommendationQuery()` builds `$queryParticipantIds` from the stage's manager / sub-editor assignments with `!recommendOnly`, and `Repo::query()->addQuery()` stores the recommending editor as the head note's writer and that list as the `QueryParticipant` rows; the discussions list shows a discussion to its participants and to manager-level people (*Discussions*). Here the row and the window name the writer under "From" (v11). Live-probed 2026-09-20 on OJS and OMP: the window's "Participants" list the deciding editor alone, the recommender shown as "Created by" on the row and "Message from" in the window; the recommender's own panel lists no discussion. Live-probed 2026-12-29/30 on this version (OJS and OMP; K4, parts `rec` and `two`): no row for a Section Editor or Series Editor limited to recommendations, and nothing for them of a reply written in the discussion; an Editor (Press Editor) limited in the same way with the row, the window, "Edit" and "Add Message", and with the discussion of another recommending editor too. The Guest Editor is by the code, not driven.

<a id="fn-a5"></a>
**f-a5** — Note o: `EditorDecisionNotificationManager::_getNotificationTaskLevel()` gives `NOTIFICATION_LEVEL_NORMAL` to every type but `PENDING_REVISIONS` and `RESUBMIT`; a grep of `lib/ui-library/src`, `lib/pkp/templates` and the three apps' `templates/` for `NOTIFICATION_TYPE_EDITOR_DECISION_*` or `editorDecisionTitle` finds no reader of the normal-level rows outside `PKPNotificationManager` itself; the retired author dashboard (`lib/pkp/pages/authorDashboard/`, forwarding since the 3.5 workflow) was their surface. Live-probed 2026-09-20 on OJS and OMP: after "Accept Submission" the author's Tasks panel row is gone and no screen shows "Submission accepted."; the notice itself is read from the code alone. Live-probed 2026-12-29/30 on this version (K3, parts `notices` and `tasks`; the rows read in the database, the Author's workflow pages, My Submissions and Tasks panel searched for them): the notices quoted, on a press "Internal review process started." too. Driven as writing none: "Request Revisions" and "Accept Submission" on Internal Review, a press's "Send to External Review" from the Submission stage, a preprint's "Revert Decline" ("Submission declined." stays). The other decisions of the list are partly by the code: `NotificationManager::getNotificationTypeByEditorDecision()` (lib/pkp and OMP) has no type for them.

<a id="fn-ops1"></a>
**f-ops1** — Note v: OPS `classes/decision/Repository.php::getDecisionTypes()`, `classes/decision/types/{Decline,RevertDecline}.php::getFileAttachers()`, `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` (Production: `Decline` while queued, `RevertDecline` while `STATUS_DECLINED`, nothing once posted; a recommend-only assignment gets no decision: v17), `isRecommendation()` false; `useWorkflowDecisions.js` has no OPS branch, so the minimum-reviews wrapper never runs there (no review stage). Live-probed 2026-09-20 on the preprint server (note v). Re-probed 2026-11-11 on OPS `main` (PKP's default dataset, the limit set on screen): the limited Moderator offered "Post the preprint" alone on preprints in Production, queued or declined, with no "Recommendation" box. Live-probed 2026-12-29 on this version (K1): the same (v17).

<a id="fn-ops2"></a>
**f-ops2** — Note g: the OPS locale has no text for `emailTemplate.variable.context.contextAcronym`, so `Mailable::getDataDescriptions()` hands the window the key between `##`. Live-probed 2026-09-20 on OPS (the "Insert Content" row's description); OJS reads "The journal's initials", OMP "The press's initials". Live-probed 2026-12-29 on this version (K2, part `ops2`): the same in English, in a decision's email, "Signature" and "Edit Template". In the French interface the rows for the context's name, address, initials, contact name and email, mailing address and signature for automated emails show raw codes on a press and a preprint server, whose French files hold these texts empty or not at all; that is the translators' work, no finding. Live-probed 2026-12-31 on this version, every email's window on "Manage Emails": the raw key in 16 of the 18, all but "Password Reset Confirm" and "Validate Email (Site)", which have no such row. The release named is history, read in the tags, and no screen shows it: lib/pkp has the placeholder at OPS tag `3_5_0-2` and not at `3_5_0-1`, and no OPS tag up to `3_5_0-7` has the sentence.
Issue report: [pkp-e2e#861](https://github.com/pkp/e2e/issues/861) ([docs/issues/U34-OPS2-preprint-server-initials-placeholder-raw-key.md](../../../../docs/issues/U34-OPS2-preprint-server-initials-placeholder-raw-key.md)).

<a id="fn-a6"></a>
**f-a6** — Note b: `DecisionStageValidPolicy` compares the submission's stage with the decision's and `DecisionAllowedPolicy` the user's assignment; nothing reads the submission's status, and `Repository::validate()` does not either. Live-probed 2026-09-20: `decision=16` typed on a queued Submission-stage submission (OJS, OMP) and on a queued preprint (OPS), and `decision=15` on an active review round: the one-page wizard, "Submission Reactivated" on record, the author's email "We have reversed the decision to decline your submission" and the log line "reversed the decision to decline this submission". Walked 2026-10-04 on `main` and `stable-3_5_0`, all three apps (Rule 12; A6), with the kept script `shared/playwright/checks/issues/revert-decline-typed-on-undeclined-submission/walk.js` ("After a reversal" and second-tab modes): after a real "Revert Decline" (OJS 18, OMP 10, OPS 4 of the default dataset), the browser's Back reopened the page with "Record Decision" offered, a second "Record Decision" closed on "Submission Reactivated", the reload reopened the page once more, and a second tab's page recorded again; the author held two "We have reversed the decision to decline your submission" emails and the Activity Log two reversal lines and two email lines. No failed request and no script error. 3.3 (a second open window of the legacy reversal form) is read in the code only, not walked. Live-probed 2026-12-29 on this version (all three apps; K1, part `revert`): the same by Back, a reload, a second tab and the address; on a press the task that goes reads "Revisions to consider in External Review.".
Issue report: [pkp-e2e#863](https://github.com/pkp/e2e/issues/863) ([docs/issues/U34-A6-revert-decline-typed-on-undeclined-submission.md](../../../../docs/issues/U34-A6-revert-decline-typed-on-undeclined-submission.md)).

<a id="fn-a7"></a>
**f-a7** — Note e: `NotifyReviewers::validateNotifyReviewersAction()` adds `validator.required` on `.recipients`, which `DecisionPage::setStepErrors()` maps into `step.errors`, but the composer renders no error slot under the "To" field. Live-probed 2026-09-20 on OJS and OMP: the banner, "View Error" opening the page, "To:" reading "None" with nothing under it. Live-probed 2026-12-29 on this version (OJS and OMP; K2, part `rr`): the same.

<a id="fn-a8"></a>
**f-a8** — Note g: `steps/Email.php::getVariables()` passes each `$mailable->getData($locale)` value as it is and `InsertContent.vue` prints `item.value` as text, so the HTML of `reviewerComments`, of `signature` (a rich-text setting) and the empty `mailingAddress` of the seeded and scratch contexts reach the list as typed. Live-probed 2026-09-20 on OJS and OMP (the signature row on OPS too). Live-probed 2026-12-29 on this version (all three apps; K2): the journal's signature for automated emails (`emailSignature`) is raw markup too, on every page; on a context with a mailing address saved the row shows it.

<a id="fn-a9"></a>
**f-a9** — Note d: `Composer.vue::search()` calls `GET emailTemplates?searchPhrase=`, which the run record shows answering 401 for the sub-editor role ("You are not authorized to access the requested resource."), while the listed templates load with the page. The refusal is `CanAccessSettingsPolicy` on `PKPEmailTemplateController`, which permits a site administrator or a manager-level role with "Permit changes to Settings". Live-probed 2026-09-20: a Section Editor on OJS, a Series Editor on OMP, a Moderator on OPS: the "Error" window with "OK", the empty list, the phrase kept until "Clear search phrase"; the manager-level editor's search working on all three. Live-probed 2026-12-29 on this version (K1, part `letter`; K2, part `find`): a Guest Editor on OJS as well, and a manager-level role without "Permit changes to Settings" (a seeded one, not the stock Editor with the box cleared); the list back after "Clear search phrase" and after deleting the phrase (v6).
Issue report: [pkp-e2e#859](https://github.com/pkp/e2e/issues/859) ([docs/issues/U34-A9-sub-editor-find-template-not-authorized.md](../../../../docs/issues/U34-A9-sub-editor-find-template-not-authorized.md)).

<a id="fn-a10"></a>
**f-a10** — Note h: `Composer.vue::switchLocale()` reloads the template body for the new locale (`loadTemplate(initialTemplateKey)`), while the "Email Templates" list keeps the `getBodySnippet()` computed for the page's locale. Live-probed 2026-09-20 on all three apps: after "Switch to: French" the entry "Submission Declined (Pre-Review)" still shows "Dear {$recipientName},I'm sorry to inform you…". Live-probed 2026-12-29 on this version (all three apps; K2, part `lang`): the same.

<a id="fn-a11"></a>
**f-a11** — Note b: `DecisionStageValidPolicy` checks the stage and `record()` only that the round belongs to the submission. Live-probed 2026-09-20 on OJS and OMP: `decision=2&reviewRoundId={round 1}` on a submission at round 2 answered "Accept Submission: Notify Authors" with the rail "1 Notify Authors", "2 Notify Reviewers", "3 Select Files" and round 1's reviewers offered. Live-probed 2026-12-29 on this version (OJS and OMP; K1, parts `round` and `extra`; a Journal Manager on a submission at round 2, each decision on a submission of its own): the four decisions recorded with round 1's number, with the outcomes the entry gives, each closing on its usual window.

<a id="fn-a12"></a>
**f-a12** — Note i: `record.tpl` passes `item.uploaderUserName` as each row's `uploaded-by`, `lib/pkp/classes/submissionFile/maps/Schema.php` fills `uploaderUserName` with the uploader's username, and `SelectSubmissionFileListItem.vue` prints it through `common.uploadedByAndWhen` "Uploaded by {$name} on {$date}". Live-probed 2026-09-20 by the test run (scenario 1, OJS and OMP): the "Revisions" row read "Uploaded by editor.diana on 2026-09-20" where the suite first expected the Editor's name; the suites assert the username form. Live-probed 2026-12-29/30 on this version (OJS and OMP; K3, part `chain`): the same on every "Select Files" list.

<a id="fn-a14"></a>
**f-a14** — Note m: `DecisionNotifyOtherAuthors::getSubmittingAuthorName()` joins the full names of `$assignedAuthors` (every Author assigned to the submission, not the submitter alone) with `common.commaListSeparator` ", ", and `emails.decision.notifyOtherAuthors.body` (`lib/pkp/locale/en/emails.po`) uses `{$submittingAuthorName}` in both sentences ("…was sent to {$submittingAuthorName} from…" and "…intended for the submitting author, {$submittingAuthorName}, and no action…"). Both date from the decisions rewrite (pkp/pkp-lib#7265, f75706ba57, 2022-01-18), so every 3.4 and 3.5 release; that date is history, and no screen shows it. Live-probed 2026-12-18 on OJS, OMP and OPS `main`, two runs each, scratch contexts at "Notify All Authors"' install default: with three Authors assigned ("Ada Alpha" the submitter, "Ben Beta", "Cleo Gamma") and a contributor with an email and no account, the contributor's copy of a Submission-stage "Decline Submission" (all three apps) and of "Send for Review" / "Send to External Review" (OJS, OMP) read both sentences with "Ada Alpha, Ben Beta, Cleo Gamma"; with the submitter alone assigned, "…intended for the submitting author, Ada Alpha, and no action…". Live-probed 2026-12-29/30 on this version (all three apps; K4, part `copies`): the same, with three enabled Authors and with one; the sentence "You are receiving a copy of this notification because you are identified as an author of the submission." stands between the two.

<a id="fn-a15"></a>
**f-a15** — Note p: `IsRecommendation::addRecommendationQuery()` calls `Repo::query()->addQuery()` with `$sendEmail` false, so the check of the email box there (`NotificationSubscriptionSettingsDAO::BLOCKED_EMAIL_NOTIFICATION_KEY`) is passed over, and then mails every participant through `sendEditorsEmail()`, which reads neither choice; the Tasks row (`NOTIFICATION_TYPE_NEW_QUERY`) goes through `createNotification()`, which reads "Enable…". The mail is a bare `Mailable`, with no unsubscribe footer. Live-probed 2026-12-23 (Side effects; OJS `main` in Review, OMP `main` in Internal Review and in External Review, two runs each; ojs feb8569a37, omp c21790095, lib/pkp 9329705245; scratch contexts; kept check `shared/playwright/checks/U21/I1-1223/i1.js`, `PART=box`): three deciding Section Editors on the submission, one at the defaults, one with "Enable…" unticked, one with "Do not send me an email…" ticked, each box set on their own profile. "Recommend Accept" recorded: one "Editor Recommendation" email addressed to all three, from the recommending editor's name and address, ending "Kind regards, {recommending editor}" with no unsubscribe link; the Tasks row for the first and the third, none for the second, no row and no email for the recommending editor. Control, a discussion the manager started from the stage's panel with the same three: the email to the first alone, with its unsubscribe link, and the Tasks row for the first and the third. On OPS `main` (4fca3df436) a Moderator limited to recommendations was offered no recommendation button (OPS1). Live-probed 2026-12-29/30 on this version (OJS and both review stages of a press; K4, part `rec`): the same three editors with the same outcome, and the same control. The Participants panel's "Notify" window emailed the editor who had ticked the second box and not the one who had unticked the first.

<a id="fn-a16"></a>
**f-a16** — `NotifyAuthors::sendAuthorEmail()` filters the disabled accounts out of `$recipients` and calls `Mail::send()` even when none is left (the filter came with pkp/pkp-lib#12773, for pkp/pkp-lib#12217); Symfony throws `LogicException` "An email must have a "To", "Cc", or "Bcc" header." (`Mime/Message.php`), and `POST submissions/{id}/decisions` answers 500 with that text, which the wizard shows in its generic error dialog. `Repository::add()` has inserted the decision, written its event log entry and set the status before the emails go out (note m), and "Decline Submission" leaves the stage as it was, so the stage check (note j) passes a second press. Every decision with "Notify Authors" sends through the same method; one that moves the stage has moved it before the failure, and the wizard copies the files of "Select Files" only after the decision's answer (note i). Live-probed 2026-12-29 (OJS, OMP and OPS `main`; ojs `8d2302c8f6`, omp `b02d83db0`, ops `e3793c3433`, lib/pkp `df3295ba5e`; three runs each on a scratch context, one press in the first run, two in the others; a Section Editor or Moderator recording; kept check `shared/playwright/checks/U34/I1229/copies.js`): each press answered 500 with the "Error" window; the Author's mailbox and that of a contributor with no account stayed empty; after two presses the workflow, loaded afresh, read "Declined", and the database held two decision rows and two log entries. Live-probed 2026-12-29/30 on this version (K4, part `copies`; "Decline Submission" on all three apps, "Send for Review" on OJS, "Send to External Review" on OMP): the same 500 and window; the Activity Log listing the decline twice; the submission sent to review there with its ticked file missing from "Files for Review" (control, the same file with the Author enabled, listed), the second press refused with the stage sentence and one log line. Driven again 2027-01-01 for the issue report, on PKP's default dataset (OJS, OMP and OPS, `main` and `stable-3_5_0`; kept walk `shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/walk.js`): the Activity Log lists both declines; "Send for Review", "Send to External Review" and "Revert Decline" fail the same way; so does a reviewer's account disabled with "Notify Reviewers" on the page (`sendReviewersEmail()` sends one email per reviewer and stops at the first with no recipient); the Author removed from "Participants" on OJS `main`.
Issue report: [pkp-e2e#1375](https://github.com/pkp/e2e/issues/1375) ([docs/issues/U34-A16-decision-error-though-recorded-disabled-author.md](../../../../docs/issues/U34-A16-decision-error-though-recorded-disabled-author.md)).

<a id="fn-a17"></a>
**f-a17** — `DecisionPage.vue::toggleSkippedStep()` takes the step off the skipped list and the composer is mounted again: `Composer.vue` loads the default template and shows the "Add CC/BCC" link while its own `ccIsEnabled` is false, and the step keeps its `cc`, `bcc` and `attachments`, which `submit()` posts. Live-probed 2026-12-29 on this version, all three apps, two runs each (K2, part `skip`): an address in each box, a file attached, "Skip this email", "Don't skip this email", "Record Decision": the email reached the Author with the CC on it and the BCC address, with the file.

<a id="fn-a18"></a>
**f-a18** — `NotifyReviewers::sendReviewersEmail()` reads each posted reviewer with `Repo::user()->get()`, which gives null for a disabled account, and mails them one after the other; the null one makes Symfony throw "An email must have a "To", "Cc", or "Bcc" header." and `POST /api/v1/submissions/{id}/decisions` answers 500. The reviewers after it are not reached, nor is the log entry `submission.event.decisionReviewerEmailSent` that closes the loop. Live-probed 2026-12-29 on this version, OJS and OMP (K2, part `dis`): "Decline Submission" of a round with two reviewers, both "Review Submitted", the disabled one listed first in three runs. In the fourth (OMP) the disabled one was listed second: the one before them was emailed and read "Reviewer Thanked", as the loop has it.
Issue report: [pkp-e2e#1375](https://github.com/pkp/e2e/issues/1375) ([docs/issues/U34-A16-decision-error-though-recorded-disabled-author.md](../../../../docs/issues/U34-A16-decision-error-though-recorded-disabled-author.md)).

<a id="fn-a19"></a>
**f-a19** — `InsertContent.vue` builds `new RegExp(this.searchPhrase, 'i')` from the phrase as typed. Live-probed 2026-12-29 on this version, all three apps, two runs each (K2, part `letter`): "(" typed, the page's script failing with `SyntaxError: Invalid regular expression: /(/i: Unterminated group`; closed and opened again, every row back. Live-probed 2026-12-31 on this version, all three apps, two runs each: the same in "Edit Template" on "Manage Emails" (`lines/stable-3_5_0/shared/playwright/checks/U56-stable-3_5_0/K3/k3.js`, part `search`).

<a id="fn-a20"></a>
**f-a20** — `lib/pkp/classes/emailTemplate/Collector.php` matches each word of the phrase in the subject, the body or the `email_key`, not in the `name` the list shows; "Request Copyedit" and "Assign Editor" are found through their keys (`COPYEDIT_REQUEST`, `EDITOR_ASSIGN_*`), "(Copyediting)" with its brackets is in no field. Live-probed 2026-12-29 on this version, two runs each (K2, part `find`; all three apps): the names as the entry gives them; "Discussion (Production)" listing nothing on a journal and a press too.

<a id="fn-a21"></a>
**f-a21** — Notes b and j: `DecisionStageValidPolicy` and `Repository::validate()` compare the submission's stage with the decision's; nothing asks whether another decision came since the page opened. Live-probed 2026-12-29/30 on this version, two runs each (K3, part `stale`): "Decline Submission" in two tabs (all three apps); "Accept Submission" open while another tab recorded "Decline Submission" or "New Review Round" (OJS, OMP). Controls, refused with the stage sentence: "Accept and Skip Review" left open while the other tab recorded "Send for Review" (on a press "Send to External Review"), and "Decline Submission" left open on a review round while the other tab recorded "Accept Submission".

<a id="fn-a22"></a>
**f-a22** — Note o: `CancelReviewRound` has no notification type of its own, so `EditorDecisionNotificationManager::updateNotification()` does not replace the author's row. Live-probed 2026-12-29/30 on this version, OJS and OMP, two runs each (K3, part `taskkept`): "Resubmit for Review", then "Cancel Review Round": the submission in Submission, the task still listed, its link opening the submission's workflow with nothing asked. Controls: "Request Revisions" then "Cancel Review Round", and "Resubmit for Review" then "New Review Round", both leaving no task.

<a id="fn-a23"></a>
**f-a23** — v14: `lib/pkp/classes/log/event/Repository.php::add()` stamps `dateLastActivity` when the decision is logged, then `DecisionType::runAdditionalActions()` saves the copy of the submission read before that, with the old date. Live-probed 2026-12-29/30 on this version (K3, part `days`). The monthly reminder of outstanding tasks reads the same date and was not driven.

<a id="fn-a24"></a>
**f-a24** — Note b: `DecisionAllowedPolicy` permits an assignment without `recommendOnly`, and an unassigned manager, for every decision type, the recommendations included. Live-probed 2026-12-29 on this version, OJS and OMP, two runs each (K1, part `extra`): `decision=9` with the round's number, typed by an assigned deciding Section Editor and by an unassigned Journal Manager.

<a id="fn-a25"></a>
**f-a25** — `CancelReviewRound::getSteps()`, and OMP's `SendExternalReview` through lib/pkp's, call `getFileAttachers($submission, $context)` without the round, and `InExternalReviewRound::getFileAttachers()` adds `ReviewFiles` and limits the groups to a round only when it is given one. Live-probed 2026-12-29/30 on this version, OJS and OMP, two runs each (K3, parts `round` and `chain`): cancelling round 2 offered round 1's file and revision too; control, "Revert Decline" on the same round with the panel and the round's own files. Every round's files on a press's "Send to External Review" is by the code, not driven.

<a id="fn-a26"></a>
**f-a26** — `SendToProduction`, `BackFromCopyediting` and `BackFromProduction` give their `FileStage` attacher the text `email.addAttachment.submissionFiles.submissionDescription`. Live-probed 2026-12-29/30 on this version, OJS and OMP, two runs each (K3, part `chain`).

<a id="fn-a27"></a>
**f-a27** — `FileAttacherLibrary.vue` lists `localize(file.name)`, while `Composer.vue` names a library file's chip `file.filename`, which `PKPLibraryController::fileToResponse()` fills with `getServerFileName()`. Live-probed 2026-12-29/30 on this version, all three apps, two runs each (K3, part `library`): the row "Signed agreement", the chip and the email's attachment "article-OTH.pdf" on the journal.

<a id="fn-a28"></a>
**f-a28** — `emails.editorDecisionBackFromCopyediting.subject` and `.body` ("…has been sent back to the review stage. It will undergo further review…") are one text, whatever stage `BackFromCopyediting` returns the submission to. Live-probed 2026-12-29/30 on this version, OJS and OMP, two runs each (K3, part `chain`): after "Accept and Skip Review", the submission in Submission and the Author's email with that text.

<a id="fn-ojs1"></a>
**f-ojs1** — Note s: OJS `classes/decision/types/Accept.php::runAdditionalActions()` (and `SkipExternalReview`'s through the shared trait) calls `requestPayment()` for every `ACTION_PAYMENT` action present, never reading the action's `requestPayment` value; `RequestPayment::validatePaymentAction()` only checks the key is set. Live-probed 2026-09-20 on OJS, twice on fresh submissions: "Waive" chosen, the author's "The publication fee is due for payment." row and the "Payment Request Notification" email arriving as with the fee requested. Live-probed 2026-12-29/30 on this version (K4, parts `pay` and `publish`): the same on both accept decisions, by an Editor and by a Journal Manager; "Schedule For Publication" refused with "Publication Fee not paid. …" until "Waived" was saved in the submission's "Payments" menu, after which the article could be published and the Author's task was still listed.
Issue report: [pkp-e2e#860](https://github.com/pkp/e2e/issues/860) ([docs/issues/U34-OJS1-waive-still-requests-publication-fee.md](../../../../docs/issues/U34-OJS1-waive-still-requests-publication-fee.md)).

<a id="fn-ojs2"></a>
**f-ojs2** — `RequestPayment::requestPayment()` (OJS `classes/decision/types/traits/`) emails each assigned author with what `Repo::user()->get()` returns, which is null for a disabled account, and runs after the decision is stored. Live-probed 2027-01-01 on PKP's default dataset, OJS `main` and `stable-3_5_0`, fee of 50 USD, "Accept and Skip Review" (`MODE=fee` of `shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/walk.js`): error 500 and the decision recorded with the only author disabled while the page was open, with the only author disabled before, and with one of two disabled before. By the code, not driven: "Accept Submission"; an author listed after the disabled one gets no payment request. A null check in that loop, `fix-fee.diff` beside the walk, mends it (tried on OJS `main`).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The decision wizard page (heading, sentence, error banners, step rail, page panels, footer) | `{journal}/decision/record/{submissionId}?decision=N[&reviewRoundId=M][&ret=…]`, opened by every decision and recommendation button | ROUTE-009 · AFFW-161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172 · VUE-017 |
| The wizard's behaviour (step types, email seeding, cancel dialog, return address, submit, file copy, completion dialog, navigation) | the same page | AFFW-173, 174, 175, 176, 177, 178, 179, 180 |
| The email composer (templates, search, "{n} more", "Searching", language switch, "To", "Add CC/BCC", "CC", "BCC", "Subject", "Message", "Attach Files" button, chips, errors and load mask, side window) | an email page of the wizard | AFFW-181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196 · VUE-087 |
| The "Attach Files" window and its sources ("Upload File", "Submission Files" with "Other Files", "Review Files", "Library Files", the attached-files list) | "Attach Files" on an email page | AFFW-197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212 · VUE-088 |
| "Insert Content" window | the "Message" toolbar | VUE-089 |
| The recommend-only controls on a review round ("Recommendation" box, "Change decision", the no-deciding-editor sentence, "Recommend Revisions", "Recommend Accept", "Recommend Decline") | workflow › review stage; their display is *Review stage & rounds*', their recording flow this spec's | AFFW-331, 340, 341, 342, 343, 344 |
| The "Request Revisions" choice window, the minimum-reviews warning, the redirect to the wizard | any review-stage decision button | AFFW-460, 461, 462 · VUE-086 |
| Author and reviewer decision emails | the mail catcher; the author's "Notifications" list | MAIL-004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015, 016, 017, 018, 019 |
| The recommendation email | the mail catcher; the stage's discussions panel | MAIL-032 |
| The discussions' predefined messages ("Request Copyedit", "Assign Editor", "Index Completed" and "Index Requested" on a press only, "Galleys Complete", "Ready for Production") | "Find Template" on an email page reaches them (v6); their home is *Discussions* | MAIL-076, 077, 078, 079, 080, 081, 082, 083 (riders) |
| The author's decision notices ("Revision required.", "Resubmit for review." in the Tasks panel; the normal-level ones no screen shows, A5) | header Tasks panel | NOTIF-021, 022, 023, 024, 025, 026, 027, 028 |
| The decision record's shape (number, stage, round, editor, date, actions) | the API's decisions cluster, cited from *Workflow screen & stage access* (API-042) | SET-009 |


## Reference — code anchors

- `lib/pkp/pages/decision/DecisionHandler.php` (`record()`, `getBreadcrumb()`, `getFileGenres()`) · `pages/decision/index.php` (OJS, OMP, OPS: no subclass) · `lib/pkp/templates/decision/record.tpl`
- `lib/ui-library/src/components/Container/DecisionPage.vue` · `components/Composer/{Composer,FileAttacherModal}.vue` · `components/FileAttacher/{FileAttacher,AttacherModal,FileAttacherFileStage,FileAttacherLibrary,FileAttacherReviewFiles,FileAttacherUpload}.vue` · `components/Form/fields/{FieldPreparedContent,FieldPreparedContentInsertModal}.vue` · `components/InsertContent/InsertContent.vue` · `components/Steps/{Steps,Step}.vue` · `mixins/preparedContent.js`
- `lib/ui-library/src/pages/workflow/composables/useWorkflowDecisions.js` (`openDecisionPage`, `showWarningDialogAboutMinimumReviewsIfEnabled`) · `pages/workflow/modals/WorkflowSelectRevisionFormModal.vue` · `pages/workflow/components/action/WorkflowRecommendOnlyControls.vue` · `composables/useSubmission.js` (`checkMinimumConsideredReviews`, `ConfirmedReviewAssignmentStatuses`)
- `lib/pkp/classes/decision/{DecisionType,Decision,Repository,Step,Steps}.php` · `steps/{Email,Form,PromoteFiles}.php` · `types/*.php` · `types/traits/{InSubmissionStage,InExternalReviewRound,IsRecommendation,NotifyAuthors,NotifyReviewers,WithReviewAssignments}.php` · `types/interfaces/DecisionRetractable.php`
- `classes/decision/Repository.php` (OJS, OMP, OPS rosters) · OJS `classes/decision/types/{Accept,SkipExternalReview}.php`, `traits/RequestPayment.php`, `classes/components/forms/decision/RequestPaymentDecisionForm.php` · OMP `classes/decision/types/*.php`, `traits/InInternalReviewRound.php` · OPS `classes/decision/types/{Decline,RevertDecline}.php`
- `lib/pkp/classes/components/forms/decision/{SelectRevisionDecisionForm,SelectRevisionRecommendationForm}.php` · `lib/pkp/classes/components/fileAttachers/{BaseAttacher,Upload,FileStage,ReviewFiles,Library}.php`
- `lib/pkp/classes/security/authorization/DecisionWritePolicy.php`, `internal/{DecisionAllowedPolicy,DecisionStageValidPolicy,DecisionTypeRequiredPolicy}.php` · `lib/pkp/classes/core/PKPPageRouter.php::handleAuthorizationFailure()`
- `lib/pkp/api/v1/submissions/PKPSubmissionController.php::addDecision()` · `PKPSubmissionFileController.php::copy()` · `lib/pkp/api/v1/emailTemplates/PKPEmailTemplateController.php::getMany()` · `lib/pkp/classes/emailTemplate/{Repository,Collector}.php`
- `lib/pkp/classes/mail/mailables/Decision*.php`, `RecommendationNotifyEditors.php`, `ReviewerUnassign.php`, `DecisionNotifyOtherAuthors.php` · `lib/pkp/classes/mail/traits/{Sender,Recipient,ReviewerComments}.php` · `registry/emailTemplates.xml` (OJS, OMP, OPS) · `lib/pkp/schemas/decision.json`
- `lib/pkp/classes/notification/PKPNotificationManager.php::getNotificationTypeByEditorDecision()` · `managerDelegate/{EditorDecisionNotificationManager,PendingRevisionsNotificationManager,PKPEditingProductionStatusNotificationManager}.php` · `lib/pkp/classes/query/Repository.php::addQuery()` · `lib/pkp/classes/submission/maps/Schema.php` (`getPropertyStages()`, `checkDecisionPermissions()`) · `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` (OJS, OMP, OPS)
- `lib/pkp/classes/components/forms/context/PKPEmailSetupForm.php` (`notifyAllAuthors`) · `lib/pkp/schemas/context.json`
- Locale: `lib/pkp/locale/en/{editor,common,email,emails,mailable,notification,submission,manager,help,search}.po`; app overrides in `locale/en/{editor,emails,mailable,submission,manager}.po` (OJS: `editor.article.payment.requestPayment`, `payment.*`, `promoteFiles.externalReview`, `editorDecisionAccept.subject`, `editorDecisionSkipReview.subject`; OMP: the internal-review set; OPS: `mailable.decision.initialDecline.notifyAuthor.name`)
- App divergence points checked: no app subclass of the handler, the template, the page component, the composer, the attachers or the steps; the decision-type rosters and their app subclasses as listed; OPS's attacher override and empty recommendation set
