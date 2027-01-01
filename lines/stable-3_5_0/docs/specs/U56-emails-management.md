---
name: emails-management
status: verified
---

# Emails management

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal sends dozens of kinds of email: the confirmation an author gets
on submitting, a review request, a decision letter, a password reset. Each
kind is an *email* in the sense of this spec, and each email is sent with a
*template*: its name, subject and body, with placeholders such as
"{$recipientName}" that are filled in when it goes out. The journal's
managers use two screens to control this. The "Emails" tab of Settings ›
Workflow holds the journal's email choices: the signature added to
automatic emails, who gets the submission confirmation, who is told about
editorial decisions, whether editors get the monthly statistics email.
Choosing not to send an email also takes it off the second screen, "Manage
Emails", reached from that tab, which lists the emails the journal can
send whose templates a manager may edit (Rule 21 names the exceptions).
There a manager finds a line on what each email is for, edits its default
template, adds further templates that the people sending it can choose
from, and resets or removes what they changed. This spec owns both screens
and how templates are stored and restored. When each email is sent, to
whom, and how its sending window uses the templates belong to the feature
that sends it.

## Actors & permissions

Both screens are Settings pages, so who opens them is the Settings gate
that [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
describes: the journal's manager-level roles while their role has "Permit
changes to Settings" ticked (the Journal Manager, the Editor and the
Production Editor on a journal and a press, the Preprint Server Manager on
a preprint server), and the Site Administrator, who on a press or a
preprint server needs a manager-level role there too
⚠ [Journal identity & about pages](U07-journal-identity-and-about-pages.md#a1).
Below, "a manager" is anyone who opens them.
Every manager has the same offer on both screens; no control on them
depends on the role. <sup>a</sup> <sup>td1</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the "Emails" tab and the "Manage Emails" page** | • every manager (Rule 1, Rule 6)<br>• a manager-level role without "Permit changes to Settings", the Section Editor and every other role: the access-denied page at either address, as for every Settings page<br>• signed out: the Login page <sup>a</sup> |
| **Change the journal's email choices** (the "Emails" tab's "Save") | • every manager (Rules 1–5) <sup>b</sup> |
| **Browse, search and filter the emails** | • every manager (Rules 6–8) <sup>f</sup> |
| **Edit a template** (the default one or any other) | • every manager, on every email of the list (Rules 9–11) <sup>l</sup> <sup>td8</sup> |
| **Add a template to an email** | • every manager, on the emails that take several templates (Rules 9, 12) <sup>m</sup> |
| **Reset an edited default template, remove any other one** | • every manager, on the emails that take several templates (Rules 16–18) <sup>q</sup> <sup>td10</sup> |
| **Reset all templates** ("Reset All") | • every manager (Rule 19) <sup>t</sup> |
| **Send an email with an edited or added template** | • whoever the sending feature allows; this spec only stores the templates (Side effects) |

## Fields & validation

**The "Emails" tab** (Settings › Workflow › "Emails"; the page is headed
"Workflow Settings"), top to bottom. Each group is a heading with a
sentence under it, except "Advanced", which has its heading alone; one
"Save" under the last group saves the tab.

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Group "Manage Emails": "Edit the messages sent in emails from this journal." | — | — <sup>b</sup> |
| "Email Templates" | — | No box: the sentence "Add and edit templates for all of the emails sent by the system.", whose words "Add and edit templates" are a link to the "Manage Emails" page (Rule 6) <sup>b</sup> |
| "Signature", described "Emails sent automatically on behalf of the journal will have the following signature added." (on a press "Emails sent automatically on behalf of the press will have the following signature added.", on a preprint server "Emails sent automatically on behalf of the preprint server will have the following signature added.") | no | Rich text with "Insert Content"; may be saved empty, and the field is then no longer shown ⚠ [A14](#a14) (Rules 2, 2a) <sup>c</sup> <sup>td2</sup> |
| Group "New Submission": "Configure the email notifications to send when a new submission is made." | — | — <sup>b</sup> |
| "Submission Confirmation" (on a preprint server "Submission Acknowledgement (Pending Moderation)"), described "Who should receive an email when a new submission is completed." | no | Three choices: "Send an email to all authors." (the default), "Send an email to the submitting author only.", "Do not send an email." (Rule 3). After "Do not send an email." is saved, the tab reopens with it selected; on a journal upgraded from 3.3 with the acknowledgement email off, none of the three is, and the two copy fields below are hidden ([Submission wizard A12](U21-submission-wizard.md#a12)) <sup>b</sup> |
| "Notify Primary Contact", described "Send a copy of the submission acknowledgement email to this journal's primary contact." | no | Shown only while "Submission Confirmation" is not at "Do not send an email." (Rule 4). Two choices: "Yes, send a copy to {email}", {email} being the journal's principal contact, and "No" (the default). On a press neither choice is selected when the tab opens ⚠ [OMP2](#omp2) <sup>b</sup> |
| "Notify Anyone", described "A copy of the submission acknowledgement email will be sent to any of the email addresses entered here. Separate multiple email addresses with a comma. Example: one@example.com,two@example.com" | no | A one-line box, empty by default; shown with "Notify Primary Contact" (Rule 4). An address that is not valid is refused with "One or more of these email addresses is not valid." under the box; on a press "This is not a valid email address." shows above it. A press refuses a comma-separated list with "This is not a valid email address." alone ([Submission wizard OMP2](U21-submission-wizard.md#omp2)) <sup>b</sup> |
| {OPS} Group "Preprint Posted": "Configure the email notifications to send when a new preprint is posted." | — | Only on a preprint server, after "New Submission" <sup>b</sup> |
| {OPS} "Preprint Posted", described "Whether or not to send an email to the authors of the preprint when it is posted." | no | Two choices: "Send an email to all authors." (the default) and "Do not send an email." (Rule 3) <sup>b</sup> |
| Group "Editorial Decisions": "Configure the email notifications to send to authors when an editorial decision is recorded." | — | — <sup>b</sup> |
| "Notify All Authors", described "Who should receive a notification email when an editorial decision is recorded?" | no | Two choices: "Send an email notification to all authors of the submission." (the default) and "Only send an email to authors assigned to the submission workflow. Usually, this is the submitting author." (Rule 3) <sup>b</sup> |
| Group "For Editors": "Configure the email notifications to send to editors." | — | — <sup>b</sup> |
| "Editorial statistics", described "Whether or not to send a monthly email to editors with the editorial statistics of the journal, such as accept and decline rates. Editors can unsubscribe from this email from their user profile." | no | Two choices: "Send a monthly email to editors." (the default) and "Do not send the email to editors." (Rule 3). The description says "the journal" on a press and a preprint server too ⚠ [A1](#a1) <sup>b</sup> |
| Group "Advanced" | — | — <sup>b</sup> |
| "Bounce Address" | no | A box only where the install's configuration file allows it (Rule 5). On the test installs, the sentence "In order to send undeliverable emails to a bounce address, the site administrator must enable the allow_envelope_sender option in the site configuration file. Server configuration may be required, as indicated in the OJS documentation." ("OMP documentation", "OPS documentation" on a press and a preprint server) <sup>e</sup> |

**The "Manage Emails" page** (reached only through the "Add and edit
templates" link of the tab above), top to bottom:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Page heading "Manage Emails"; the list's own heading "Emails" | — | — <sup>f</sup> |
| A search box, "Search by name or description" | no | Applied by itself a moment after the last key; an "×" button clears it (Rule 7) <sup>h</sup> <sup>td5</sup> |
| "Reset All" (a button in red lettering beside the search box) | — | Opens the confirmation of Rule 19 <sup>t</sup> |
| The list: one row per email, its name in bold and its description under it, cut to one line ⚠ [A15](#a15), with an "Edit" button | — | Which emails, in which order: Rule 6. "Edit": Rule 9; its label in French: Rule 6a <sup>g</sup> |
| A "Filters" panel beside the list | — | Three blocks of filter buttons: an unheaded block of groups, "Sent From" and "Sent To" (Rule 8) <sup>i</sup> |

**An email's window** (the "Edit" of an email that takes several
templates, Rule 9): a window over the right of the page, titled with the
email's name.

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| The email's description, then "Add and edit templates that you would like to make available to the user when they are sending this email. The default will be loaded automatically, and the user will be able to quickly load any other templates you add here." | — | — <sup>k</sup> |
| A list headed "Templates", with an "Add Template" button at the top right | — | One row per template, the default first, each showing the template's name (Rule 10). "Add Template": Rule 12 <sup>k</sup> |
| On each row: a "Default" badge (the default row only), "Edit", then "Reset" or "Remove" | — | Which row shows which button: Rule 10 <sup>k</sup> |

**The "Edit Template" window** (a row's "Edit", "Add Template", or the
"Edit" of an email that takes one template), top to bottom, with "Save"
under the last field:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name", described "Enter a brief name to help you find this template." | yes | A one-line box. Empty: "This field is required.". Longer than 255 characters: "This may not be greater than 255 characters." (Rule 13) <sup>n</sup> |
| "Subject" | yes | A one-line box. Empty: "This field is required." (Rule 13) <sup>n</sup> |
| "Body" | yes | Rich text with the buttons Bold, Italic, Superscript, Subscript, Insert/edit link, Blockquote, Bullet list, Numbered list and "Insert Content" (Rule 14). Empty: "This field is required." (Rule 13) <sup>n</sup> |

The three fields hold one text per form language of the journal (Rule
20).

## Rules & state

**The "Emails" tab**

1. **Saving the tab.** The tab is one form. "Save" stores every choice on
   it at once and shows "Saved" beside the button; a refused value keeps
   the whole tab unsaved, with its message under the field and "Please
   correct one error." beside "Save", as on every settings form. A change
   not yet saved stays on the tab while the manager visits the page's
   other tabs; leaving the page drops it, and nothing asks first.
   <sup>b</sup>
2. **The journal's signature.** "Signature" is text the journal adds to
   its automatic emails: an email carries it where its template holds the
   placeholder "{$contextSignature}", and nowhere else. The installed
   templates that hold it are:
   - on a journal: "Submission Confirmation", "Submission Confirmation
     (Other Authors)", "Editor Assigned (Auto)", "Open Access Notify",
     "Review Reminder (Automated)", "Review Response Overdue (Automated)",
     "Statistics Report Notification", "Validate Email (Journal
     Registration)", and the three ORCID emails, listed as
     "orcidCollectAuthorId", "orcidRequestAuthorAuthorization" and
     "orcidRequestUpdateScope" [A2](#a2);
   - on a press: the same without "Open Access Notify", with "Validate
     Email (Press Registration)";
   - on a preprint server: "Moderator Assigned (Auto)", "New Version
     Posted", "Posted Acknowledgement", "Statistics Report Notification",
     "Submission Acknowledgement (Pending Moderation)", "Submission
     Acknowledgement (No Moderation Required)", "Submission Confirmation
     (Other Authors)" and "Validate Email (Server Registration)". On a
     server whose email texts date from before 2026-12-22, "New Version
     Posted" and "Posted Acknowledgement" end with "{$signature}"
     instead ⚠ [Publish, schedule & versions OPS4](U49-publish-schedule-and-versions.md#ops4).
     <sup>td3</sup>

   One further template installed for a discussion email (Rule 10) holds it
   too: "Assign Editor" of "Discussion (Submission)" on a journal and a
   press, "Editor Assigned" of "Discussion (Production)" on a preprint
   server. <sup>td3</sup>

   A template edited to drop the placeholder sends without the signature. A
   new journal's signature reads a dash, then "This is an automated message
   from {journal name}.", the journal's name a link to its home page at the
   address the site had when the journal was created. Name and link stay as
   they were when the journal is renamed or the site moves to another
   address ⚠ [A13](#a13). The box's "Insert Content" lists the journal's own
   placeholders ("{$contextName}", "{$contextUrl}", "{$contextAcronym}",
   "{$contactName}", "{$contactEmail}", "{$mailingAddress}",
   "{$passwordLostUrl}", "{$submissionsUrl}", "{$userProfileUrl}"), not the
   signature itself; on a preprint server the "{$contextAcronym}" row is
   described "##emailTemplate.variable.context.contextAcronym##" ⚠
   [OPS1](#ops1). This is the journal's signature, distinct from the
   "Signature" a user keeps on their own profile. <sup>c</sup>

   - 2a. **An emptied signature.** "Signature" may be saved empty. The
     journal then has no signature, and the emails of Rule 2 end without
     one (Settings bullet 1). On the tab, the whole "Signature" field
     (its label, description, box and "Insert Content") disappears as
     soon as "Saved" shows, and nothing brings it back, a reload of the
     page included, so there is nowhere left to write a new signature
     ⚠ [A14](#a14). <sup>c</sup> <sup>td2</sup>
3. **Choosing not to send an email takes it off the list.** Each choice
   below stops an email from going out, and while it stands the email has
   no row on the "Manage Emails" page, so its templates cannot be edited;
   switching the choice back brings the row back with the templates as
   they were. <sup>d</sup>

   | Choice | Rows the "Manage Emails" page loses |
   |--------|-------------------------------------|
   | "Submission Confirmation" at "Send an email to the submitting author only." | "Submission Confirmation (Other Authors)" |
   | "Submission Confirmation" at "Do not send an email." | "Submission Confirmation" ("Submission Acknowledgement (Pending Moderation)" on a preprint server) and "Submission Confirmation (Other Authors)" |
   | "Notify All Authors" at "Only send an email to authors assigned…" | "Notify Other Authors" |
   | "Editorial statistics" at "Do not send the email to editors." | "Statistics Report Notification" |
   | {OPS} "Preprint Posted" at "Do not send an email." | "Posted Acknowledgement" |

   On a preprint server "Submission Acknowledgement (No Moderation
   Required)" keeps its row whatever "Submission Confirmation" says.
4. **The copy fields follow the confirmation.** "Notify Primary Contact"
   and "Notify Anyone" show while "Submission Confirmation" is at either
   sending choice and disappear the moment "Do not send an email." is
   picked, before any "Save". <sup>b</sup>
5. **The bounce address needs the server's permission.** "Bounce Address"
   is a box only when the install's configuration file allows an envelope
   sender (its email section's "allow_envelope_sender", off by default and
   on the test installs). Off, it is the sentence of the Fields table and
   holds nothing to save. On, it is a one-line box, empty at first, whose
   tip (the bulb beside the label) reads "Any undeliverable emails will
   result in an error message to this address.". It takes one address;
   anything else, two addresses with a comma included, is refused with
   "This is not a valid email address.". The journal's emails then carry
   the address as their return path, where mail servers send such errors;
   with the box emptied, the return path is the principal contact's
   address. <sup>e</sup>

**The "Manage Emails" page**

6. **What the list holds.** One row for every email the journal can send
   whose templates a manager may edit, minus the emails switched off on
   the "Emails" tab (Rule 3), sorted by name. With the tab at its
   defaults a journal lists 67 emails, a press 57 and a preprint server
   18: <sup>td4</sup>
   - a journal and a press share 56 rows, among them one discussion email
     per stage: "Discussion (Submission)", "Discussion (Review)",
     "Discussion (Copyediting)" and "Discussion (Production)"; a journal
     adds "Issue Published Notify", "Open Access Notify", "Payment Request", "Purchase
     Individual Subscription", "Purchase Institutional Subscription",
     "Renew Individual Subscription", "Renew Institutional Subscription",
     "Subscription Expired", "Subscription Expired Last", "Subscription
     Expires Soon" and "Subscription Notify"; a press adds "Sent to
     Internal Review", and names its registration email "Validate Email
     (Press Registration)" where a journal has "Validate Email (Journal
     Registration)";
   - a preprint server lists "Discussion (Production)", "Moderator
     Assigned (Auto)", "New Announcement", "New Version Created", "New
     Version Posted", "Notify Other Authors", "Password Reset Confirm", "Posted Acknowledgement",
     "Reinstate Submission Declined Without Review", "Statistics Report
     Notification", "Submission Accepted", "Submission Acknowledgement (No
     Moderation Required)", "Submission Acknowledgement (Pending
     Moderation)", "Submission Confirmation (Other Authors)", "Submission
     Declined", "User Created", "Validate Email (Server Registration)" and
     "Validate Email (Site)". It lists "Submission Accepted" although no
     preprint server action sends it ⚠ [OPS2](#ops2).

   On a journal and a press the three ORCID emails close the list under
   the names "orcidCollectAuthorId", "orcidRequestAuthorAuthorization" and
   "orcidRequestUpdateScope" ⚠ [A2](#a2). A preprint server lists no
   ORCID email, no role-invitation email and no email-change email; the
   features that send them record those gaps. <sup>g</sup>

   - 6a. **In French.** On a journal with French ticked under "UI", a
     manager who picks French with "Change Language" ([Languages &
     locales](U57-languages-and-locales.md#change-language)) reads the page
     as "Gérer les courriels", the same emails under their French names and
     descriptions (a name, a description or a filter button the French
     translation lacks shows as a code). On a journal and a press the names
     that begin with "É" come after every other email ⚠ [A16](#a16). Each
     row's button still reads "Edit", in English, while a screen reader
     names it in French ("Modifier {email name}") ⚠ [A12](#a12).
     <sup>g</sup> <sup>td4</sup>
7. **Search.** The list narrows by itself a moment after the last key
   typed in the search box; Enter is not needed. It keeps the rows whose
   name or description holds the typed text, letters in any case, the words
   together as typed ("Review Request" keeps "Review Request" and "Review
   Request Subsequent"). A phrase nothing holds leaves "No items found." in
   the list. The "×" button in the box, Escape, or emptying the box ends
   the search; a marked filter stays (Rule 8). Search and filters apply
   together. Text pasted with the mouse is searched only at the next key
   pressed in the box. <sup>h</sup> <sup>td5</sup>
8. **Filters.** Pressing a filter button marks it and narrows the list; an
   "×" beside a marked button, or pressing the button again, unmarks it.
   The buttons are, in this order:
   - the groups: "Submission", "Review", "Copyediting", "Production",
     "Other" on a journal and a press; "Submission", "Production", "Other"
     on a preprint server;
   - "Sent From": "Editor", "Reviewer", "Assistant", "Reader", then
     "Subscription Manager" on a journal only, and "System" last; on a
     preprint server "Moderator", "Reader", "System";
   - "Sent To": "Editor", "Reviewer", "Assistant", "Author", "Reader",
     then "Subscription Manager" on a journal only; on a preprint server
     "Moderator", "Author", "Reader".

   A marked button keeps the emails of that group, sent by that role or
   sent to that role ("System" meaning the journal itself, with no person
   as sender). "Sent From" › "Reader" keeps a journal's four
   subscription purchase and renewal emails; on a press and a preprint
   server it always leaves "No items found." ⚠ [A8](#a8). Every marked
   button must match: marking "Submission" and "Review" keeps only the emails that belong to both groups, rather than
   those of either ⚠ [A3](#a3). The filters and the search are forgotten
   when the page is left or reloaded. <sup>i</sup>
9. **Two kinds of email.** An email's "Edit" opens one of two windows,
   after a short full-screen spinner:
   - **emails that take several templates** open the email's window
     (Fields; Rule 10). They are the emails for which a manager can keep
     several templates: on a journal and a press "Discussion
     (Copyediting)", "Discussion (Production)", "Discussion (Review)",
     "Discussion (Submission)", "New Review Round Initiated", "Notify
     Reviewers of Decision", "Recommendation Made", "Reinstate Declined
     Submission", "Reinstate Submission Declined Without Review", "Resend
     Review Request to Reviewer", "Resubmit for Review", "Review Confirm",
     "Review Reminder", "Review Request", "Review Request Subsequent",
     "Review Round Cancelled", "Reviewer Reinstate", "Reviewer Unassign",
     "Revisions Requested", "Sent to Production", "Sent to Review",
     "Submission Accepted", "Submission Accepted (Without Review)",
     "Submission Declined", "Submission Declined (Pre-Review)",
     "Submission Saved for Later", "Submission Sent Back from Copyediting"
     and "Submission Sent Back to Copyediting", with "Sent to Internal
     Review" on a press; on a preprint server "Discussion (Production)",
     "Reinstate Submission Declined Without Review", "Submission Accepted"
     and "Submission Declined". On a journal and a press six of them never
     offer the added templates ⚠ [A17](#a17). <sup>td6</sup>
   - **every other email takes one template** and opens straight into the
     "Edit Template" window holding its default template. <sup>j</sup>
     <sup>td8</sup>
10. **The email's window.** The list under "Templates" starts with the
    default template, badged "Default", followed by the email's other
    templates: those installed with the journal and those a manager added
    (Rule 12). Every row has "Edit". The default row adds "Reset" once its
    template has been saved here, changed or not (Rule 16); every other row
    always has "Remove" (Rule 17). An email nobody has touched shows its
    default row with "Default" and "Edit" alone, except the discussion
    emails, the only ones installed with further templates: <sup>k</sup>
    <sup>td7</sup>

    | Email | Journal | Press | Preprint server |
    |-------|---------|-------|-----------------|
    | "Discussion (Submission)" | "Assign Editor" | the same | — |
    | "Discussion (Review)" | "Assign Editor" | the same | — |
    | "Discussion (Copyediting)" | "Request Copyedit" | the same | — |
    | "Discussion (Production)" | "Assign Editor", "Galleys Complete", "Ready for Production" | "Assign Editor", "Index Completed", "Index Requested", "Galleys Complete", "Ready for Production" | "Editor Assigned" |

    These are the predefined messages of the "Add discussion" window
    ([Tasks & discussions](U37-tasks-and-discussions.md#templates-in-window))
    and of a stage's "Assign" and "Notify"
    ([Stage participants](U35-stage-participants.md#predefined-messages)).
11. **Editing a template.** "Edit" opens "Edit Template" filled with the
    template's name, subject and body. "Save" stores the change, shows
    "Saved" and closes the window about a second later; in the email's
    window the row shows the new name at once. The change belongs to this
    journal only: another journal of the install keeps its own text.
    From then on every email of that kind the journal sends starts from
    the edited text, and a sending window that shows the letter before it
    goes out opens with it (Side effects). <sup>l</sup>

    - 11a. **Emails asked for outside the journal.** Three emails of the
      list are sent from pages that belong to no journal, and those carry
      the installed text whatever the journal's template says. A reworded
      "Password Reset Confirm" is used only for a reset asked for from the
      journal's own Login page, and a reworded "Change Email Address
      Invitation" (a journal and a press) only for an address changed on
      the profile page of that journal. A reworded "Validate Email (Site)"
      is never used ⚠ [A18](#a18): registering on the site's own Register
      page sends the installed text, and registering on the journal's
      sends "Validate Email (Journal Registration)" ("Validate Email
      (Press Registration)", "Validate Email (Server Registration)").
      <sup>td9</sup>
12. **Adding a template.** "Add Template" opens an empty window of the same
    three fields, titled "Edit Template" like the editing window ⚠
    [A4](#a4). "Save" adds the template as a new row under the email's
    default, and the window closes about a second later. In a discussion
    email's window it stands last at first. Opened again, the window lists
    it among the others, not in the order of the names, and so do the
    windows that offer these messages (Rule 10). The added template becomes
    a choice wherever that email's sending window lists templates, which for
    six emails is nowhere (Rule 9); it is never sent unless someone picks
    it. Only the emails that take several templates offer "Add Template".
    <sup>m</sup> <sup>td11</sup>
13. **Refused saves.** "Name", "Subject" and "Body" must each hold text (in
    the journal's primary language when there are several, Rule 20), and
    "Name" at most 255 characters. Spaces alone count as empty in "Name" and
    "Subject"; in "Body" they are saved. A save that breaks this stores
    nothing and keeps the window open, with each field's message under it
    and, beside "Save", "Please correct one error." ("Please correct {n}
    errors." for more) with the button "Jump to next error". A notice at the
    page's top right reads "The form was not saved because 1 error(s) were
    encountered. Please correct these errors and try again." (with the
    number of errors); a refused save of the "Emails" tab shows it too.
    "Save" then stays greyed out until every field with a message holds text
    again; each message clears as its field is filled. <sup>n</sup>
14. **Placeholders.** The body's "Insert Content" button opens the window of
    that name, which works as in the decision wizard ([→ "Insert
    Content"](U34-editorial-decision-recording.md#insert-content)): one row
    per placeholder of this email, each shown as it is written
    ("{$recipientName}") with its description and an "Insert" button that
    drops the placeholder at the cursor and closes the window. Its "Search"
    finds a placeholder by its name or description, but not typed the way
    the row shows it ⚠ [A19](#a19), and an opening bracket typed there
    empties the window ⚠ [Editorial decision recording
    A19](U34-editorial-decision-recording.md#a19). The placeholders differ
    by email:
    - most emails have the journal's own (Rule 2); an email about a
      submission adds the submission's, one about a review the review's;
    - "Password Reset Confirm" and "Validate Email (Site)" have the
      site's instead ("{$siteTitle}", "{$siteSignature}",
      "{$siteContactName}", "{$siteContactEmail}");
    - "Change Email Address Invitation" (a journal and a press) has only
      the recipient's and the sender's.

    In "Edit Template" a placeholder stays as written, shown as a small
    grey tag in capitals. It is filled in when a sending window opens the
    letter (a decision letter shows the author's name where the template
    has "{$recipientName}") or when the email goes out. On a preprint
    server the "{$contextAcronym}" row shows the raw description of
    [OPS1](#ops1). <sup>o</sup>
15. **Closing without saving.** The back arrow at the window's top left
    (read "Close" by a screen reader), a press on the page beside the
    window, or Escape closes "Edit Template" without asking; with the cursor
    in "Body", Escape does nothing. Only "Edit Template" closes, and the
    email's window stays. Nothing typed since the last "Save" is stored, and
    the email's list is unchanged. Pressing the same row's "Edit" next,
    while the email's window is still open, shows what was typed, although
    none of it was saved; "Save" then stores it. Opening another row or "Add
    Template" first, or closing the email's window, brings back the saved
    text, and a one-template email always reopens on it. Leaving the page
    with unsaved changes asks nothing either and stores nothing.
    <sup>p</sup>
16. **Resetting the default template.** "Reset" on the default row opens a
    confirmation titled "Reset Template": "Are you sure you want to reset
    the subject and body to their defaults for the template {email name}?",
    with "Reset Template" in red lettering and "Cancel". Confirming restores
    the installed name, subject and body, closes the confirmation, and
    leaves the row without "Reset". "Cancel", Escape and a press beside the
    confirmation change nothing. When the server refuses the reset (the
    manager has signed out in another tab, for example), no message says so,
    and none does for "Edit", "Remove" or "Reset All" ⚠ [A20](#a20).
    <sup>q</sup>
17. **Removing a template.** "Remove" on a row other than the default's
    opens a confirmation titled "Remove Template": "Are you sure you want to
    delete the template {subject}?", naming the template by its subject
    rather than the name its row shows ⚠ [A5](#a5), with "Remove
    Template" in red lettering and "Cancel" (left without confirming, it
    changes nothing, as in Rule 16). Confirming deletes the
    template and its row; it is no longer offered by the email's sending
    window. The default template cannot be removed. <sup>r</sup> The
    further templates of the discussion emails (Rule 10) are removed the
    same way, and only "Reset All" brings one back. <sup>td10</sup>
18. **One-template emails cannot be reset one by one.** The "Edit
    Template" window of an email that takes one template has "Save" and
    nothing else: once its default template is edited, only "Reset All"
    brings the installed text back, and that also throws away every other
    edited or added template of the journal ⚠ [A6](#a6). <sup>k</sup> The
    same holds for an edited further template of a discussion email: its
    row has "Remove" and no "Reset". <sup>td10</sup>
19. **Reset All.** "Reset All" opens a confirmation titled "Reset All": "If
    you reset all templates, all modifications to the email templates will
    be lost. Do you want to confirm this operation?", with "Reset All" in
    red lettering and "Cancel". Confirming reloads the page, and on the
    reloaded list every edited default template of every email is back to its
    installed text and every added template is gone. The further templates
    of the discussion emails (Rule 10) are all there again with their
    installed text, the edited and the removed ones alike. The "Emails"
    tab's choices, the signature included, are untouched. Left without
    confirming, it changes nothing, as in Rule 16. <sup>t</sup> <sup>td12</sup>
20. **Several languages.** When the journal has more than one form
    language (Settings bullet 9), each field of "Edit Template" holds one
    text per language:
    - At the window's top right a button for each further language
      ("French") stands beside the primary one's name ("English"). Pressing
      "French" shows beside each field its French twin, labelled "French"
      ("French Name in French" and so on for a screen reader); pressing it
      again hides them. They are hidden when the window opens, unless the
      manager's screens are in that language: then they show from the start.
      With "German" as a third language, pressing "German" puts the German
      boxes in the place of the French ones. Under each field the window
      counts the languages filled ("2/2 languages completed"). It also
      counts a language ticked under "UI" and not under "Forms", which
      has no box here ([Languages & locales](U57-languages-and-locales.md#a26), its A26).
    - A new template needs all three fields in the primary language:
      saved with only the other language filled, it is refused with "This
      field is required." under each empty primary-language field. The
      other languages may stay empty, except that an emptied
      other-language field of an installed template comes back
      ⚠ [A9](#a9). <sup>td13</sup>
    - Emptying a primary-language field of an existing template is
      refused with "You must complete this field in {language}." instead
      of "This field is required.".
    - On a preprint server "Submission Accepted" opens with its French
      subject and body empty ("1/2 languages completed").
    - On a press and a preprint server the French text of some emails, the
      submission confirmation among them ("Submission Confirmation"; on a
      preprint server "Submission Acknowledgement (Pending Moderation)"),
      is a journal's, speaking of "la revue" ⚠ [A10](#a10).
    - On a press that got its French before the text was corrected, the
      French body of "Editorial Reminder" reads "{$journalName}" where the
      English one reads "{$contextName}" ⚠ [OMP3](#omp3). <sup>y</sup>
    - On a press set up since, both read "{$contextName}". With
      "{$journalName}" in the French body, the reminder, which a scheduled
      task sends, prints that code as it stands to an editor who gets the
      press's emails in French. <sup>td15</sup>
    - A language ticked under "UI" and not under "Forms" has no box in
      "Edit Template", yet its installed text stays in use: someone who
      works in that language is shown the installed text in a sending
      window, and is sent it in an automatic email such as the submission
      confirmation, also after a manager has rewritten the template in the
      languages the window does offer. <sup>td14</sup>

    The seeded journal has one form language, so its fields hold one text
    and the window has no language button. <sup>u</sup>
21. **Emails the list does not show.** Beyond the emails switched off on
    the tab (Rule 3):
    - the email the manual payment method sends when a reader reports a
      payment is not listed on a journal or a press, even with "Manual
      Fee Payment" set up, so its text cannot be changed ⚠ [A7](#a7);
    - the further templates of the discussion emails ("Request Copyedit",
      "Ready for Production"… on a journal and a press, "Editor Assigned"
      on a preprint server) have no row of their own, and a search for
      their names does not find them: they stand in the window of their
      stage's "Discussion (…)" email (Rule 10). <sup>v</sup>
      <sup>td16</sup>

## Side effects

- **A saved template is the journal's from then on.** Every later email of
  that kind the journal sends starts from it, in each language it has. A
  sending window that shows the letter first (a decision, a review request)
  opens with it and offers the added templates. Rule 11a names three emails
  that are sent without it from pages outside the journal. Emails already
  sent are not changed. <sup>w</sup>
- **Reset, Remove and Reset All lose the manager's text for good.** There
  is no undo; the installed text is back at once. Nothing is emailed and
  nothing is written to any log by these actions or by a template save.
  <sup>w</sup>
- **The "Emails" tab changes which automatic emails go out** (Settings
  bullets 2–7); each email's sending belongs to the feature that sends it
  (Cross-feature interactions).
- **This feature sends no email of its own.**

## Settings that modify behavior

1. **"Signature"** (Settings › Workflow › "Emails", group "Manage
   Emails"; a new journal holds the automated-message line of Rule 2).
   Changed, every email whose template holds "{$contextSignature}" ends
   with the new text. Emptied, those emails end with their template's own
   last line: "Submission Confirmation (Other Authors)" ends with "Kind
   regards," and no name after it (Rules 2, 2a), and the tab no longer
   offers the box ⚠ [A14](#a14). <sup>c</sup> <sup>td2</sup>
2. **"Submission Confirmation"** (same tab, group "New Submission";
   default "Send an email to all authors."). "Send an email to the
   submitting author only." removes "Submission Confirmation (Other
   Authors)" from the list; "Do not send an email." removes both rows and
   hides the two copy fields (Rules 3, 4). Who then receives the
   confirmation is the *[Submission wizard](U21-submission-wizard.md)*'s.
   <sup>d</sup>
3. **"Notify Primary Contact"** (same group; default "No", none selected
   on a press [OMP2](#omp2)). "Yes, send a
   copy to {email}" copies the confirmation to the principal contact
   (the *[Submission wizard](U21-submission-wizard.md)*'s side effect).
   <sup>b</sup>
4. **"Notify Anyone"** (same group; empty by default). Addresses typed
   there receive a copy of the confirmation (the *[Submission
   wizard](U21-submission-wizard.md)*'s side effect). <sup>b</sup>
5. **{OPS} "Preprint Posted"** (same tab, group "Preprint Posted";
   default "Send an email to all authors."). "Do not send an email."
   removes "Posted Acknowledgement" from the list (Rule 3); the sending is
   *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*'s.
   <sup>d</sup>
6. **"Notify All Authors"** (same tab, group "Editorial Decisions";
   default "Send an email notification to all authors of the
   submission."). The other choice removes "Notify Other Authors" from the
   list (Rule 3); who then gets decision emails is *[Editorial decision
   recording](U34-editorial-decision-recording.md)*'s. <sup>d</sup>
7. **"Editorial statistics"** (same tab, group "For Editors"; default "Send
   a monthly email to editors."). "Do not send the email to editors."
   removes "Statistics Report Notification" from the list (Rule 3); the
   email itself is *[Editorial
   statistics](U65-editorial-statistics.md#monthly-email)*'s, and the
   profile row it adds is *[Notifications center & email
   preferences](U05-notifications-center-and-email-preferences.md)*'s.
   <sup>d</sup>
8. **"allow_envelope_sender"** (the install's configuration file, email
   section; off by default and on the test installs). Off, "Bounce
   Address" is a sentence. On, it is a box for the address that receives
   the error reports for undeliverable emails (Rule 5). <sup>e</sup>
9. **The journal's form languages** (Settings › Website › Setup ›
   Languages, the "Forms" column;
   *[Languages & locales](U57-languages-and-locales.md#form-languages)*;
   the seeded journal has English alone). With more than one, templates
   hold one text per language (Rule 20). <sup>u</sup>
10. **The rest of the configuration file's email section** (how mail leaves
    the server, the envelope sender, the rewriting of the "From" header for
    DMARC) changes how emails are delivered, never what either screen
    offers. Only Administration › "System Information" shows these keys,
    read-only. Its two account-validation keys belong to *[Registration &
    account validation](U02-registration-and-account-validation.md)*.
    <sup>x</sup>

## Cross-feature interactions

- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  the Settings gate both screens sit behind, and the principal contact
  "Notify Primary Contact" names.
- **Every feature that sends an email** owns when it is sent, to whom, its
  installed text and the window that sends it. Among them:
  *[Editorial decision recording](U34-editorial-decision-recording.md)*
  (the decision letters, the "Email Templates" list and "Find Template"
  of its sending pages, which show the templates edited and added here),
  *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*
  (the reviewer emails), *[Submission wizard](U21-submission-wizard.md)*
  (the submission confirmation and its copies),
  *[Copyediting stage](U32-copyediting-stage.md)*,
  *[Production stage](U33-production-stage.md)*,
  *[Announcements](U12-announcements.md)*,
  *[Registration & account validation](U02-registration-and-account-validation.md)*.
- **[User profile](U03-user-profile.md)**, **[ORCID integration](U04-orcid-integration.md)**
  and **[User invitations](U06-user-invitations.md)**: the emails a
  preprint server sends but does not list (Rule 6) are recorded there, as
  is a user's own "Signature" (Rule 2).
- **[Editorial statistics](U65-editorial-statistics.md#monthly-email)**:
  the monthly statistics email.
- **[Notifications center & email
  preferences](U05-notifications-center-and-email-preferences.md)**: that
  email's row on the profile, and the notification emails' footer, which is
  added after the template and is not edited here.
- **[Tasks & discussions](U37-tasks-and-discussions.md#templates-in-window)**
  and **[Stage participants](U35-stage-participants.md#predefined-messages)**:
  the windows that offer the templates of the "Discussion (…)" emails as
  predefined messages (Rule 10), and what is sent when one is chosen.
- **[Subscriptions](U51-subscriptions.md)**: the subscription emails a
  journal lists (Rule 6).
- **[Payments & APCs](U52-payments-and-apcs.md)**: "Payment Request"
  (Rule 6), and the manual payment method whose email is missing (Rule
  21).
- **[Languages & locales](U57-languages-and-locales.md)**: the form
  languages of Rule 20, the interface language of Rule 6a, and why a
  text the French translation lacks shows as a code (its Rule 21a).

## Canonical scenarios

Scenario 1 only reads the seeded journal, with ready accounts; the others
change templates and email choices, so they run on a scratch journal with
throwaway accounts and read the seeded journal only for comparison. The
accounts, passwords and tooling recipe are in the footnote. <sup>s</sup>

1. **The seeded journal's email list: search, filters, and who may open it**

   Given: Journal Manager and Section Editor, each with a ready account on
   the seeded journal, the Section Editor in a second browser.

   - **The way in**: Journal Manager: open Settings › Workflow › "Emails":
     the "Manage Emails" group holds "Email Templates", which reads "Add
     and edit templates for all of the emails sent by the system.". Press
     "Add and edit templates": the page "Manage Emails" opens, with the
     list headed "Emails", the search box "Search by name or description"
     with "Reset All" in red lettering beside it, and a "Filters" panel
     beside the list (Fields, both screens).
   - **The list**: 67 rows on a journal, 57 on a press, 18 on a preprint
     server, sorted by name, each a name in bold with its description
     under it (a long one cut short with "…" ⚠ [A15](#a15), not judged)
     and an "Edit" button. The registration email is "Validate
     Email (Journal Registration)" ("Validate Email (Press Registration)"
     on a press, "Validate Email (Server Registration)" on a preprint
     server). A journal lists "Issue Published Notify" and "Subscription
     Notify", a press "Sent to Internal Review". On a journal and a press
     the list ends with "orcidCollectAuthorId",
     "orcidRequestAuthorAuthorization" and "orcidRequestUpdateScope"
     ⚠ [A2](#a2). A preprint server lists "Moderator Assigned (Auto)",
     "Posted Acknowledgement" and "Submission Accepted" ⚠ [OPS2](#ops2),
     and no row whose name says ORCID (Rule 6).
   - **Search**: type submission declined in the search box, without
     pressing Enter: a moment after the last key the list keeps only the
     rows whose name or description holds those words, "Submission
     Declined" among them (on a journal and a press "Submission Declined
     (Pre-Review)" too). Replace the text with Zebra crossing: the list
     reads "No items found.". Press the "×" in the box: the whole list is
     back (Rule 7).
   - **The filter buttons**: the "Filters" panel holds, in this order, the
     unheaded block "Submission", "Review", "Copyediting", "Production",
     "Other" (on a preprint server "Submission", "Production", "Other");
     "Sent From": "Editor", "Reviewer", "Assistant", "Reader", on a journal
     "Subscription Manager", then "System" (on a preprint server
     "Moderator", "Reader", "System"); "Sent To": "Editor", "Reviewer",
     "Assistant", "Author", "Reader", on a journal "Subscription Manager"
     (on a preprint server "Moderator", "Author", "Reader") (Rule 8).
   - **"Sent From" › "Reader"**: press "Reader" under "Sent From": the
     button is marked, with an "×" beside it. On a journal the list keeps
     "Purchase Individual Subscription", "Purchase Institutional
     Subscription", "Renew Individual Subscription" and "Renew
     Institutional Subscription"; on a press and a preprint server it
     reads "No items found." ⚠ [A8](#a8). Press "Reader" again: it is no
     longer marked and the whole list is back (Rule 8).
   - **"Submission", then a search**: press "Submission": it is marked and
     the list holds fewer rows; note how many. Type Zebra crossing in the
     search box: the list reads "No items found.". Press the "×" in the
     box: "Submission" is still marked and the list holds the rows noted,
     not the whole list. Press the "×" beside "Submission": it is no
     longer marked and the whole list is back (Rules 7, 8).
   - **Forgotten on reload**: press "Submission" and type submission
     declined in the search box; once the list has narrowed, reload the
     page: no button is marked, the box is empty and the whole list shows
     (Rule 8).
   - **The Section Editor**: sign in and open the addresses of the
     "Emails" tab and of "Manage Emails", as the Journal Manager's browser
     shows them: each shows the access-denied page ("The current role does
     not have access to this operation.") (Actors row 1).
   - **Control**: the Journal Manager's browser, at the same two
     addresses, shows the "Emails" tab and the "Manage Emails" page with
     its whole list (Actors row 1). <sup>s</sup>

2. **Save the "Emails" tab, and the rows its choices take off the list**

   Given: Journal Manager, on a scratch journal whose "Emails" tab is at
   the install defaults.

   - **The tab at its defaults**: open Settings › Workflow › "Emails" (the
     page is headed "Workflow Settings"): the groups "Manage Emails", "New
     Submission", on a preprint server "Preprint Posted", then "Editorial
     Decisions", "For Editors" and "Advanced", each with a sentence under
     its heading except "Advanced", and one "Save" under the last group.
     Selected: "Send an email to all authors." under "Submission
     Confirmation" (on a preprint server "Submission Acknowledgement
     (Pending Moderation)"); "No" under "Notify Primary Contact" (on a
     press neither choice ⚠ [OMP2](#omp2)); "Notify Anyone" is empty; on a
     preprint server "Send an email to all authors." under "Preprint
     Posted"; "Send an email notification to all authors of the
     submission." under "Notify All Authors"; "Send a monthly email to
     editors." under "Editorial statistics", whose description speaks of
     "the journal" on a press and a preprint server too ⚠ [A1](#a1).
     "Bounce Address" is no box but the sentence "In order to send
     undeliverable emails to a bounce address, the site administrator
     must enable the allow_envelope_sender option in the site
     configuration file. Server configuration may be required, as
     indicated in the OJS documentation." ("OMP documentation", "OPS
     documentation") (Fields, the "Emails" tab; Rule 5).
   - **A one-template email edited**: press "Add and edit templates",
     type Statistics Report Notification in the search box and press
     "Edit" on "Statistics Report Notification": after a short full-screen
     spinner "Edit Template" opens straight away.
     Replace "Subject" with Monthly figures and press "Save": "Saved"
     (Rules 9, 11).
   - **A bad address refused**: open Settings › Workflow › "Emails"
     again, choose "Do not send the email to editors.", type not-an-email
     in "Notify Anyone" and press "Save": under the box "One or more of
     these email addresses is not valid." (on a press "This is not a valid
     email address." shows above it), beside "Save" "Please correct one
     error.", and at the page's top right the notice "The form was not
     saved because 1 error(s) were encountered. Please correct these
     errors and try again.". Reload the page: "Editorial statistics" is at
     "Send a monthly email to editors." and "Notify Anyone" is empty
     (Rules 1, 13; Fields, the "Emails" tab).
   - **A change left unsaved**: choose "Do not send the email to
     editors.", open the page's "Submission" tab, then "Emails" again: the
     choice is still made. Open Settings › Journal: the page changes
     and nothing asks first. Open Settings › Workflow › "Emails" again:
     "Send a monthly email to editors." is selected (Rule 1).
   - **Choices saved**: choose "Send an email to the submitting author
     only.", "Only send an email to authors assigned to the submission
     workflow. Usually, this is the submitting author.", "Do not send the
     email to editors." and, on a preprint server, "Do not send an email."
     under "Preprint Posted", and press "Save": "Saved" beside the button.
     Reload the page: every choice is as saved (Rule 1).
   - **The rows they take off**: on "Manage Emails", type each of these
     names in the search box: no row "Submission Confirmation (Other
     Authors)", "Notify Other Authors" or "Statistics Report
     Notification", and on a preprint server no row "Posted
     Acknowledgement"; "Submission Confirmation" (on a preprint server
     "Submission Acknowledgement (Pending Moderation)") keeps its row
     (Rule 3).
   - **No confirmation at all**: on the tab, choose "Do not send an
     email." under "Submission Confirmation": "Notify Primary Contact" and
     "Notify Anyone" disappear at once. Press "Save": "Saved". Reload the
     page: "Do not send an email." is selected, and "Notify Primary
     Contact" and "Notify Anyone" stay hidden (Rule 4). On "Manage
     Emails", "Submission Confirmation" (on a preprint server "Submission
     Acknowledgement (Pending Moderation)") has no row either, while a
     preprint server keeps "Submission Acknowledgement (No Moderation
     Required)" (Rules 3, 4).
   - **The choices set back**: on the tab, choose "Send an email to all
     authors." under "Submission Confirmation", "Send an email
     notification to all authors of the submission.", "Send a monthly
     email to editors." and, on a preprint server, "Send an email to all
     authors." under "Preprint Posted", and press "Save". "Manage Emails"
     lists again every row the choices had taken off, and "Edit" on
     "Statistics Report Notification" opens with "Monthly figures" in
     "Subject" (Rule 3).
   - **Control**: the list holds 67 rows on a journal, 57 on a press and
     18 on a preprint server, as with the tab at its defaults (Rule 6).
     <sup>s</sup>

3. **Edit, add, reset and remove the templates of an email**

   Given: Journal Manager, on a scratch journal whose templates are as
   installed, and the seeded journal's Journal Manager in a second
   browser.

   - **The email's window**: open Settings › Workflow › "Emails", press
     "Add and edit templates", type Submission Declined in the search box
     and press "Edit" on "Submission Declined": after a short
     full-screen spinner a window opens over the right of the page,
     titled "Submission Declined". It holds the email's description, then
     "Add and edit templates that you would like to make available to the
     user when they are sending this email. The default will be loaded
     automatically, and the user will be able to quickly load any other
     templates you add here.", and a list headed "Templates" with "Add
     Template" at its top right, holding one row badged "Default" with
     "Edit" alone (Rules 9, 10; Fields, the email's window).
   - **The default edited**: press "Edit" on that row: "Edit Template"
     opens filled with the template's name, subject and body; note the
     name and the subject. Replace "Name" with Decline, edited, "Subject"
     with About your submission and "Body" with We cannot take your
     submission further. and press "Save": "Saved" shows and the window
     closes about a second later. The default row reads "Decline, edited"
     and has "Reset" after "Edit" (Rules 10, 11).
   - **The seeded journal's Journal Manager**: opens "Submission
     Declined" there the same way: one row, badged "Default", with "Edit"
     alone, and its "Edit" shows the subject noted above, not "About your
     submission". Press the back arrow at the window's top left (Rule 11).
   - **A save refused**: on the scratch journal, press "Add Template": an
     empty window with the same three fields, titled "Edit Template"
     ⚠ [A4](#a4). Press "Save": the window stays open, with "This field is
     required." under "Name", "Subject" and "Body", "Please correct 3
     errors." beside "Save" with the button "Jump to next error", "Save"
     greyed out, and at the page's top right the notice "The form was not
     saved because 3 error(s) were encountered. Please correct these
     errors and try again.". Type Short decline in "Name": its message clears
     and "Save" stays greyed out. Type A short decline in "Subject": the
     same. Type Dear in "Body": "Save" can be pressed (Rule 13).
   - **"Insert Content"**: in "Body", after "Dear", press "Insert
     Content": a window of that name lists one row per placeholder of this
     email, each shown as it is written ("{$recipientName}"), with its
     description and an "Insert" button. Press "Insert" on
     "{$recipientName}": the window closes, and the body shows the
     placeholder after "Dear" as a small grey tag in capitals (Rule 14).
   - **The template added**: press "Save": "Saved", the window closes
     about a second later, and a row "Short decline" with "Edit" and
     "Remove" follows the default row (Rules 10, 12).
   - **Spaces alone**: press "Edit" on "Short decline", replace "Name" with
     three spaces and "Subject" with three spaces, and press "Save": the
     window stays open, with "This field is required." under "Name" and
     "Subject" and "Please correct 2 errors." beside "Save". Type Short
     decline in "Name" and A short decline in "Subject", replace "Body"
     with three spaces, and press "Save": "Saved", and the window closes
     about a second later. Press "Edit" on "Short decline" again: "Body"
     holds no words, only the spaces. Press the back arrow (Rule 13).
   - **Closed without saving**: press "Edit" on "Short decline", replace
     "Subject" with Unsaved subject and, with the cursor still in
     "Subject", press Escape: "Edit Template" closes without asking, the
     email's window stays, and its rows are unchanged. Press "Edit" on
     "Short decline" again: "Subject" reads "Unsaved subject", although it
     was never saved. Press the back arrow, then "Edit" on the default row,
     the back arrow again, and "Edit" on "Short decline": "Subject" reads
     "A short decline" (Rule 15).
   - **Escape in "Body", and a press beside the window**: in the same
     window, click into "Body" and press Escape: the window stays open.
     Press the page beside the window: "Edit Template" closes without
     asking, and the email's window stays (Rule 15).
   - **Unsaved text saved after all**: press "Edit" on "Short decline",
     replace "Subject" with A kept subject and press the back arrow. Press
     "Edit" on "Short decline" again: "Subject" reads "A kept subject".
     Press "Save": "Saved", and the window closes about a second later.
     Press "Edit" on the default row, the back arrow, and "Edit" on "Short
     decline": "Subject" still reads "A kept subject". Press the back arrow
     (Rule 15).
   - **"Reset"**: press "Reset" on the default row: a confirmation titled
     "Reset Template" reads "Are you sure you want to reset the subject
     and body to their defaults for the template Submission Declined?",
     with "Reset Template" in red lettering and "Cancel". Press "Cancel":
     the row still reads "Decline, edited". Press "Reset" and then Escape,
     and "Reset" and then the page beside the confirmation: both times the
     row still reads "Decline, edited". Press "Reset", then "Reset
     Template": the confirmation closes, and the row shows the name noted
     above, badged "Default", with "Edit" and no "Reset"; its "Edit" shows
     the subject noted above. Press the back arrow (Rule 16).
   - **"Remove"**: press "Remove" on "Short decline": a confirmation
     titled "Remove Template" reads "Are you sure you want to delete the
     template A kept subject?", naming the template by its subject
     ⚠ [A5](#a5), with "Remove Template" in red lettering and "Cancel".
     Press "Cancel"; press "Remove" and then Escape; press "Remove" and
     then the page beside the confirmation: each time the row "Short
     decline" is still there. Press "Remove", then "Remove Template": the
     row is gone (Rules 16, 17).
   - **Control**: reload the page and press "Edit" on "Submission
     Declined": one row, badged "Default", with "Edit" alone and no
     "Remove" (Rules 10, 17). <sup>s</sup>

4. **The journal's signature, a one-template email, and "Reset All"**

   Given: Journal Manager, on a scratch journal whose "Emails" tab and
   templates are at the install defaults, with French ticked under "UI" and
   not under "Forms"; an Author who holds three submission drafts ready to
   submit, the third with a second contributor who has an email address;
   and a second Author, whose screens are in French, who holds one.

   - **The signature as installed**: open Settings › Workflow › "Emails":
     "Signature" reads a dash, then "This is an automated message from
     {journal name}.", the journal's name a link to its home page (Rule 2).
   - **The signature changed**: replace the "Signature" text with The
     Scratch Journal team and press "Save": "Saved" beside the button
     (Rule 1; Settings bullet 1).
   - **The Author's first submission**: the Author submits the first draft
     through the [submission wizard](U21-submission-wizard.md). Their
     mailbox holds the email "Submission Confirmation" (on a preprint
     server "Submission Acknowledgement (Pending Moderation)"), ending with
     "The Scratch Journal team" (Rule 2; Settings bullet 1).
   - **A one-template email**: press "Add and edit templates", type
     Submission Confirmation (on a preprint server Submission
     Acknowledgement (Pending Moderation)) in the search box, and press
     "Edit" on the row of that name: after a short full-screen spinner
     "Edit Template" opens straight away with the template's name, subject
     and body, and has "Save" and no other button ⚠ [A6](#a6). Note the
     body. Replace "Body" with Thank you for your submission. and press
     "Save": "Saved", and the window closes about a second later (Rules 9,
     11, 18).
   - **The Author's second submission**: the Author submits the second
     draft; their mailbox holds a second confirmation reading "Thank you
     for your submission." without "The Scratch Journal team" (Rule 2; Side
     effects).
   - **The second Author's submission, in French**: the second Author
     submits their draft through the wizard in French. Their mailbox holds
     a confirmation written in French, the installed text and not the edited
     "Thank you for your submission.", ending with "The Scratch Journal
     team" (Rules 2, 20). On a press and a preprint server that text speaks
     of "la revue" ⚠ [A10](#a10), not judged.
   - **The site's placeholders**: on "Manage Emails", type Password Reset
     Confirm in the search box and press "Edit" on that row: "Edit
     Template" opens straight away. In "Body" press "Insert Content": the
     window offers "{$siteTitle}", "{$siteSignature}", "{$siteContactName}"
     and "{$siteContactEmail}" and none of the journal's own (Rule 2).
     Press "Insert" on "{$siteTitle}": the window closes. Press the back
     arrow: "Edit Template" closes without asking, and nothing is stored
     (Rules 14, 15).
   - **A default saved unchanged**: type Submission Declined in the search
     box and press "Edit" on "Submission Declined": the default row has
     "Edit" alone. Press that "Edit" and, with nothing changed, "Save":
     "Saved", the window closes about a second later, and the row has
     "Reset" after "Edit" (Rule 10).
   - **An added template**: in the same window press "Add Template"; type
     Short decline in "Name", A short decline in "Subject" and We cannot
     take it further. in "Body", and press "Save": a row "Short decline"
     with "Edit" and "Remove" follows the default row (Rule 12).
   - **"Reset All" left without confirming**: reload the page and press
     "Reset All": a confirmation titled "Reset All" reads "If you reset all
     templates, all modifications to the email templates will be lost. Do
     you want to confirm this operation?", with "Reset All" in red
     lettering and "Cancel". Press "Cancel"; press "Reset All" and then
     Escape; press "Reset All" and then the page beside the confirmation.
     "Edit" on "Submission Declined" still lists "Short decline" (Rules 16,
     19).
   - **"Reset All" confirmed**: reload the page, press "Reset All", then
     "Reset All" in the confirmation: the page reloads. "Edit" on
     "Submission Confirmation" (on a preprint server "Submission
     Acknowledgement (Pending Moderation)") shows the body noted above, and
     "Edit" on "Submission Declined" lists the default row alone (Rule
     19).
   - **The signature after "Reset All"**: open Settings › Workflow ›
     "Emails": "Signature" still reads "The Scratch Journal team" (Rule
     19).
   - **The signature emptied**: delete all of the "Signature" text and
     press "Save": "Saved" beside the button. The whole "Signature" field
     then leaves the tab for good ⚠ [A14](#a14), not judged; no later step
     needs it (Rule 2a).
   - **The Author's third submission, with no signature**: the Author
     submits the third draft. Their mailbox holds a third confirmation with
     no signature at its end: neither "The Scratch Journal team" nor the
     dash and "This is an automated message from {journal name}.". The
     second contributor's mailbox holds "Submission Confirmation (Other
     Authors)", ending with "Kind regards," and no name after it (Rule 2a;
     Settings bullet 1).
   - **Control**: open Settings › Workflow › "Emails" again: "Send an email
     to all authors." is still selected under "Submission Confirmation" (on
     a preprint server "Submission Acknowledgement (Pending Moderation)"):
     neither "Reset All" nor the emptied signature touched the tab's other
     choices (Rules 2a, 19). <sup>s</sup>

5. **Templates in two languages**

   Given: Journal Manager, on a scratch journal with English and French
   ticked under "UI" and "Forms", its templates as installed; an Author,
   whose screens are in French, who holds one submission draft ready to
   submit; and the seeded journal's Journal Manager in a second browser.

   - **The language button**: open Settings › Workflow › "Emails", press
     "Add and edit templates", type Review Request in the search box, press
     "Edit" on "Review Request" (on a preprint server, search and open
     Submission Accepted), then "Edit" on the default row: "Edit Template"
     has at its top right a "French" button beside the text "English", and
     under each field "2/2 languages completed"; on a preprint server
     "1/2 languages completed" under "Subject" and "Body" (Rule 20).
   - **The French twins**: press "French": beside each field its French
     twin appears, labelled "French"; on a preprint server the French
     "Subject" and "Body" are empty. Press "French" again: the twins are
     hidden (Rule 20).
   - **The English subject emptied**: empty the English "Subject" and
     press "Save": the window stays open, with "You must complete this
     field in English." under "Subject" and "Please correct one error."
     beside "Save". Press the back arrow: the window closes without asking
     (Rules 13, 15, 20).
   - **A template added in French only**: press "Add Template", then
     "French", and type Refus court in the French "Name", Un refus court
     in the French "Subject" and Nous ne pouvons pas poursuivre. in the
     French "Body". Press "Save": the window stays open, with "This field
     is required." under the English "Name", "Subject" and "Body" and
     "Please correct 3 errors." beside "Save" (Rules 13, 20).
   - **English added, a French field emptied**: type Short decline in the
     English "Name", A short decline in the English "Subject" and We
     cannot take it further. in the English "Body", empty the French
     "Subject", and press "Save": "Saved", and a row "Short decline" with
     "Edit" and "Remove" follows the default row. Press its "Edit":
     "1/2 languages completed" under "Subject"; press "French": the
     French "Subject" is empty (Rule 20).
   - **The French confirmation reworded**: press the back arrow on "Edit
     Template" and again on "Review Request" (on a preprint server
     "Submission Accepted"), so that both windows close. Type Submission
     Confirmation (on a preprint server Submission Acknowledgement (Pending
     Moderation)) in the search box and press "Edit" on the row of that
     name: "Edit Template" opens with the French boxes hidden. Press
     "French", replace the French "Body" with Merci pour votre envoi. and
     press "Save": "Saved", and the window closes about a second later
     (Rules 11, 20).
   - **The Author's submission, in French**: the Author submits the draft
     through the [submission wizard](U21-submission-wizard.md) in French.
     Their mailbox holds a confirmation reading "Merci pour votre envoi."
     (Side effects).
   - **"Gérer les courriels"**: Journal Manager: pick French with "Change
     Language"
     ([Languages & locales](U57-languages-and-locales.md#change-language)):
     the page reads "Gérer les courriels" and lists 67 rows (57 on a
     press, 18 on a preprint server), "Confirmation de soumission" among
     them. A row whose name is a code (an ORCID row ⚠ [A2](#a2), or
     "##…##", a missing translation) does not fail the step. A
     screen reader names each row's button "Modifier" and the row's name;
     the button's visible word is ⚠ [A12](#a12), not judged (Rule 6a).
   - **The French boxes, on French screens**: press the button of
     "Confirmation de soumission": the window opens with the French boxes
     already showing beside the English ones, with no press on a language
     button, and the French body reads "Merci pour votre envoi." (Rule 20).
   - **Control**: the seeded journal's Journal Manager opens "Review
     Request" (on a preprint server "Submission Accepted") there and
     presses "Edit" on its default row: "Edit Template" has no language
     button (Rule 20). <sup>s</sup>

6. **The further templates of the discussion emails**

   Given: Journal Manager, on a scratch journal whose templates are as
   installed, the "Discussion (…)" emails with the further templates they
   come with beside their default one.

   - **No row of their own**: open Settings › Workflow › "Emails", press
     "Add and edit templates" and type Request Copyedit (on a preprint
     server Editor Assigned) in the search box: the list reads "No items
     found.". Press the "×" in the box: the whole list is back (Rules 7,
     21).
   - **The installed ones**: press "Edit" on each "Discussion (…)" email in
     turn, "Discussion (Production)" last, closing each window with the back
     arrow before the next and leaving the last one open. Each lists the
     default row first, badged "Default", with "Edit" alone, and after it,
     each with "Edit" and "Remove" (Rule 10):
     - "Discussion (Submission)" and "Discussion (Review)" {OJS OMP}:
       "Assign Editor";
     - "Discussion (Copyediting)" {OJS OMP}: "Request Copyedit";
     - "Discussion (Production)": on a journal "Assign Editor", "Galleys
       Complete" and "Ready for Production"; on a press these three with
       "Index Completed" and "Index Requested"; on a preprint server
       "Editor Assigned".
   - **One added**: in the window of "Discussion (Production)" press "Add
     Template", type Author query in "Name", A question for the author in
     "Subject" and Please answer the question below. in "Body", and press
     "Save": a row "Author query" with "Edit" and "Remove" stands last.
     Press the back arrow and "Edit" on "Discussion (Production)" again:
     "Author query" is listed among the others; its place among them is not
     judged (Rule 12).
   - **One edited**: press "Edit" on "Assign Editor" (on a preprint server
     "Editor Assigned") and note the subject. Replace "Subject" with Please
     take this submission and press "Save": "Saved", the window closes
     about a second later, and the row has "Edit" and "Remove" and no
     "Reset" (Rule 18).
   - **One removed**: press "Remove" on "Galleys Complete" (on a preprint
     server on "Editor Assigned", the row just edited): the confirmation
     "Remove Template" opens, naming the template by its subject
     ⚠ [A5](#a5). Press "Remove Template": the row is gone. Reload the page
     and open "Discussion (Production)" again: the row is still gone (Rule
     17).
   - **"Reset All"**: reload the page, press "Reset All", then "Reset All"
     in the confirmation: the page reloads. "Edit" on "Discussion
     (Production)" lists the default row and every template it was
     installed with, "Galleys Complete" ("Editor Assigned" on a preprint
     server) among them, and no "Author query"; "Edit" on "Assign Editor"
     ("Editor Assigned") shows the subject noted above (Rule 19).
   - **Control**: press the back arrow until both windows are closed, and
     press "Edit" on "Submission Declined": the default row stands alone,
     since only the discussion emails are installed with further templates
     (Rule 10). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - text pasted with the mouse in the search box, searched at the next
    key (Rule 7)
  - a third form language, whose button puts its boxes in the place of
    the second one's (Rule 20)
  - a reworded "Password Reset Confirm" or "Change Email Address
    Invitation" when the email is asked for outside the journal, where
    the installed text goes out (Rule 11a)
  - a journal upgraded from 3.3 with the acknowledgement email off, its
    two copy fields hidden (Fields, the "Emails" tab)
- **Nothing new to test**:
  - the signature at the end of the other emails Rule 2 lists: the same
    placeholder as in the "Submission Confirmation" scenario 4 reads
  - Escape, or emptying the box, ending the search (Rule 7): the same end
    as the "×" of scenario 1
  - the Editor whose role has "Permit changes to Settings" ticked, and the
    Site Administrator: the same offer on both screens as the Journal
    Manager of every scenario (Actors & permissions, the opening
    paragraph and row 1)
  - "Name" longer than 255 characters refused (Rule 13): the same refused
    save as the empty fields of scenario 3
- **Register carries it**:
  - A1 (the "Editorial statistics" description speaking of "the journal"
    on a press and a preprint server; Fields, the "Emails" tab; scenario 2
    passes it)
  - A2 (the ORCID emails listed under code names; Rule 6; scenarios 1
    and 5 pass it)
  - A3 (two filters of one block narrowing each other; Rule 8)
  - A4 (the "Add Template" window titled "Edit Template"; Rule 12;
    scenario 3 passes it)
  - A5 ("Remove Template" naming the template by its subject; Rule 17;
    scenarios 3 and 6 pass it)
  - A6 (a one-template email with no "Reset"; Rule 18; scenario 4 passes
    it)
  - A7 (the manual payment email missing from the list; Rule 21)
  - A8 ("Sent From" › "Reader" empty on a press and a preprint server;
    Rule 8; scenario 1 passes it)
  - A9 (an emptied French field of an installed template coming back;
    Rule 20)
  - A10 (a press's and a preprint server's French emails, the submission
    confirmation among them, speaking of "la revue"; Rule 20; scenario 4
    passes it)
  - A12 (the rows' "Edit" left in English in the French "Manage
    Emails"; Rule 6a; scenario 5 passes it)
  - A13 (the installed signature keeping the name and the address the
    journal was created with; Rule 2; scenario 4 passes it)
  - A14 (the "Signature" field gone from the tab for good after an
    emptied save; Rule 2a; scenario 4 passes it)
  - A15 (the descriptions cut to one line; Fields, the "Manage Emails"
    page; scenario 1 passes it)
  - A16 (the French names in "É" after every other email; Rule 6a)
  - A17 (six emails whose added templates are never offered; Rule 9)
  - A18 (a reworded "Validate Email (Site)" never sent; Rule 11a)
  - A19 ("Search" of "Insert Content" and a placeholder typed as shown;
    Rule 14)
  - A20 (no message when the server refuses an action; Rule 16)
  - OMP2 (a press's "Notify Primary Contact" with neither choice
    selected; Fields, the "Emails" tab; scenario 2 passes it)
  - OMP3 (a press's French "Editorial Reminder" printing
    "{$journalName}"; Rule 20)
  - OPS1 (the preprint server's initials placeholder described by a raw
    key; Rules 2, 14)
  - OPS2 ("Submission Accepted" listed on a preprint server; Rule 6;
    scenario 1 passes it)
- **No seed**:
  - "allow_envelope_sender" on, with "Bounce Address" as a box (Rule 5;
    Settings bullet 8): it needs a server with its own configuration file
  - the configuration file's other email keys (Settings bullet 10): the
    same
- **Owned by another feature**:
  - a manager-level role without "Permit changes to Settings", and every
    other role but the Section Editor of scenario 1, refused the Settings
    pages (Actors row 1; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenarios 2 and 11)
  - a sending window that opens with an edited template and offers an
    added one (Actors row 8; Side effects bullet 1; *[Editorial decision
    recording](U34-editorial-decision-recording.md)*, scenario 7)
  - who receives the submission confirmation at each "Submission
    Confirmation" choice, and the copies "Notify Primary Contact" and
    "Notify Anyone" send (Settings bullets 2–4; *[Submission
    wizard](U21-submission-wizard.md)*, scenario 10)
  - the posted acknowledgement not sent at "Do not send an email."
    (Settings bullet 5; *[Publish, schedule &
    versions](U49-publish-schedule-and-versions.md)*, scenario 15)
  - who gets the decision emails at "Only send an email to authors
    assigned to the submission workflow. Usually, this is the submitting
    author." (Settings bullet 6; *[Editorial decision
    recording](U34-editorial-decision-recording.md)*, scenario 8)
  - the statistics email (Settings bullet 7; *[Editorial
    statistics](U65-editorial-statistics.md#monthly-email)*, scenario 3)
  - the profile row it adds (Settings bullet 7; *[Notifications center &
    email preferences](U05-notifications-center-and-email-preferences.md)*,
    scenario 7)
  - the account-validation keys of the configuration file (Settings
    bullet 10; *[Registration & account
    validation](U02-registration-and-account-validation.md)*, scenario 7)
  - the messages of the discussion emails as "Add discussion" and
    "Notify" offer them (Rules 10, 12; *[Tasks &
    discussions](U37-tasks-and-discussions.md)*, scenario 8; *[Stage
    participants](U35-stage-participants.md)*, scenario 6)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-26; for this version
2026-12-31), unreviewed unless an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | On a press or a preprint server, the "Emails" settings call editorial statistics the journal's | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A2](#a2) | "Manage Emails" lists the three ORCID emails under code names, after every other email | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A4](#a4) | Manage Emails: "Add Template" opens an empty window titled "Edit Template" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A5](#a5) | On "Manage Emails", "Remove" on a template a manager created names it by its subject, not its row's name | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A10](#a10) | A press's or preprint server's French submission confirmation thanks the author for choosing "notre revue" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A12](#a12) | In any language but English, every email's button on "Manage Emails" reads "Edit" | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A14](#a14) | Saving an empty "Signature" removes the field from the "Emails" tab for good | 🐞 | user-visible · crash: script | — |
| [A17](#a17) | Six emails take extra templates that nobody is ever offered | 🐞 | minor | — |
| [A20](#a20) | "Manage Emails" shows no message when the server refuses an action | 🐞 | minor | — |
| [OMP2](#omp2) | On a press, "Notify Primary Contact" opens with neither "Yes" nor "No" selected | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [OMP3](#omp3) | On a press whose French was installed before the text was corrected, "Editorial Reminder" prints "{$journalName}" | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [OPS1](#ops1) | Preprint server emails: "Insert Content" describes the server's initials with a raw code | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A3](#a3) | Two filters of one block narrow the list instead of widening it | ❓ | minor | — |
| [A6](#a6) | An edited one-template email can only be restored by "Reset All" | ❓ | user-visible | — |
| [A7](#a7) | The manual payment email is not on the list | ❓ | latent | — |
| [A8](#a8) | "Sent From" › "Reader" never lists anything on a press or a preprint server | ❓ | minor | — |
| [A9](#a9) | An emptied second-language field of an installed template comes back on save | ❓ | minor | — |
| [A13](#a13) | A journal's installed signature keeps the name and the address the journal was created with | ❓ | minor | — |
| [A15](#a15) | "Manage Emails" cuts long descriptions, and some can be read in full nowhere | ❓ | minor | — |
| [A16](#a16) | In French, "Manage Emails" lists the names in "É" after every other email | ❓ | minor | — |
| [A18](#a18) | "Manage Emails" offers "Validate Email (Site)", whose reworded text is never sent | ❓ | latent | — |
| [A19](#a19) | "Search" in "Insert Content" finds no placeholder typed as the window shows it | ❓ | minor | — |
| [OPS2](#ops2) | A preprint server lists "Submission Accepted", which it never sends | ❓ | latent | — |

### All apps

<a id="a1"></a>
**A1 — On a press or a preprint server, the "Emails" settings call editorial statistics the journal's** · 🐞 · low.
On a press and a preprint server, Settings › Workflow › "Emails"
describes the "Editorial statistics" choice as "Whether or not to send a
monthly email to editors with the editorial statistics of the journal,
…". It should say "of the press" or "of the preprint server".
English shows it on both apps. So do the languages that translate the
shared text (French reads "…de la revue…"), until translators add each
app's own wording.
Basis: probe, 2026-10-04. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — "Manage Emails" lists the three ORCID emails under code names, after every other email** · 🐞 · low.
On a journal or a press, the "Manage Emails" list ends with three rows named
"orcidCollectAuthorId", "orcidRequestAuthorAuthorization" and
"orcidRequestUpdateScope", after "Validate Email (Site)" instead of among
the other names. Each email's "Edit Template" window shows its code in the
"Name" box, so only the subject ("Submission ORCID", "Requesting ORCID
record access", "Requesting updated ORCID record access") says which email
it is. A manager can still find, open and edit the three emails.
Most other interface languages show the codes too (read from the code).
New English strings, as the open PR `pkp/pkp-lib#13207` proposes, fix the
list on every site at once. They do not fix the "Name" box on existing sites, which stored
the code names when the emails were installed and keep them until an upgrade
step rewrites them.
Basis: probe, 2026-10-04. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — Filters of one block narrow each other** · ❓ · minor.
Marking two buttons of the same filter block (the groups "Submission" and
"Review", or "Sent To" "Author" and "Reviewer") keeps only the emails that
match both, so the list usually shrinks to a handful or to "No items
found." where a manager expects the emails of either.
Question: should two buttons of one block combine as "either"?
Lean: yes; within one block the buttons are alternatives.
Basis: probe, 2026-09-26. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — Manage Emails: "Add Template" opens an empty window titled "Edit Template"** · 🐞 · low.
"Manage Emails" is the list of emails a manager reaches from Settings ›
Workflow › "Emails" › "Add and edit templates". Pressing "Edit" on an
email there opens that email's window with its templates; pressing "Add
Template" in that window opens an empty form titled "Edit Template",
the title of the form that edits an existing template. Nothing in the
form says it adds one: the only sign is that its "Name", "Subject" and
"Body" boxes are empty.
"Save" still adds the template as a new row and leaves the default
untouched. Every email whose window offers "Add Template" shows it:
the discussion, decision and reviewer emails of a journal (28) or a
press (29), and four emails of a preprint server.
Basis: probe, 2026-10-04. <sup>f-a4</sup> <sup>td6</sup>

<a id="a5"></a>
**A5 — On "Manage Emails", "Remove" on a template a manager created names it by its subject, not its row's name** · 🐞 · low.
On "Manage Emails", a manager opens an email ("Submission Declined
(Pre-Review)") and presses "Remove" on a template they created for it
with "Add Template". The confirmation reads "Are you sure you want to
delete the template Your submission to {$contextName}?". It quotes the
template's subject line, with the variable `{$contextName}` unfilled,
while the row the manager pressed shows the template's name, "Short
decline u56d".
"Add Template" asks for the name and the subject in two separate boxes,
so the two differ as a rule. The installed templates differ the same
way: the default "Submission Declined (Pre-Review)" template's subject
is "Your submission has been declined". The confirmation therefore usually does
not say which template goes. Confirming still removes the row the
manager pressed.
The further templates installed for the discussion emails are named the
same way: "Remove" on "Request Copyedit" asks about "Submission
{$submissionId} is ready to be copyedited for {$contextAcronym}".
Basis: probe, 2026-10-04. <sup>f-a5</sup> <sup>td10</sup>

<a id="a6"></a>
**A6 — No "Reset" for one-template emails** · ❓ · user-visible.
An email that takes one template ("Submission Confirmation", on a
preprint server "Submission Acknowledgement (Pending Moderation)";
"Password Reset Confirm"; and every automatic email, those under "Sent
From" › "System") opens straight into "Edit Template" with "Save"
alone. After an edit, the only way back to the installed text is "Reset
All", which also throws away every other edited and added template of
the journal.
Question: should these emails offer a "Reset" of their own?
Lean: yes; the emails with several templates have one, and the same
restore serves both.
Basis: probe, 2026-09-26. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Manual payment email not listed** · ❓ · latent.
A journal or a press whose payment method is "Manual Fee Payment" emails
its principal contact "Manual Payment Notification" when a reader reports
a payment, from a stored template. Its "Manage Emails" list has no row
for that email, so the text cannot be reviewed or changed.
Question: intended, or an omission from the list?
Lean: omission; it is a template-backed email like the others.
Basis: probe, 2026-12-31. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — "Sent From" › "Reader" lists nothing on a press or a server** · ❓ · minor.
On a press and a preprint server the "Sent From" filter offers
"Reader", but marking it always empties the list to "No items found.":
no email there is sent by a reader. On a journal it keeps the four
subscription purchase and renewal emails.
Question: should a press and a preprint server offer the button?
Lean: no; a filter that can only empty the list suggests emails that do
not exist.
Basis: probe, 2026-09-26. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — An emptied second-language field of an installed template comes back** · ❓ · minor.
On a journal, press or preprint server with French as a second form
language, emptying the French subject of an email's default template
("Review Request", "Submission Declined") and pressing "Save" closes the
window as a save does, but the field reopens with the installed French
text, at once and after a reload. An emptied name and body come back the
same way. So do the texts of the further templates installed for the
discussion emails ("Assign Editor") and of the emails that take one
template ("Submission Confirmation"). A text with no installed French
stays empty (on a preprint server the subject and body of "Submission
Accepted" and "Editor Assigned"), and so does an added template's.
Question: should an emptied language of an installed template stay empty?
Lean: yes, as it does on an added template; the manager is shown a
successful save of a change that was not kept.
Basis: probe, 2026-12-31. <sup>f-a9</sup> <sup>td13</sup>

<a id="a10"></a>
**A10 — A press's or preprint server's French submission confirmation thanks the author for choosing "notre revue"** · 🐞 · low.
An author whose interface is in French (Canada) submits to a press or a
preprint server. The confirmation email they receive is written for a
journal. It thanks them for submitting "à la revue Press de la connaissance
du public", points them to "le site Web de la revue" and thanks them for
choosing "notre revue". On a preprint server it also leaves out what the
English email says: a moderator must approve the preprint before it is
posted. The email still arrives, and its link and username are right. In the
French list of emails, the descriptions of this email and of "Création de
l'utilisateur-trice" also speak of "la revue". That second email itself
names the press or the server. Other French texts name the press or the
server "la revue {name}", so authors read it in decision letters too. On a
press they are the subject of the four "Discussion (…)" emails and the body
of "Request Copyedit", "Recommendation Made", "Resubmit for Review",
"Revisions Requested", "Submission Declined", "Review Confirm" and
"Submission Confirmation (Other Authors)"; the descriptions of "Demande
d'évaluation" and "Demande d'évaluation (nouveau cycle)" in its French list
say "la revue" as well. On a preprint server it is the subject of
"Discussion (Production)". A corrected translation fixes the list's
descriptions at once, since they are read from the language files on each
visit. An email's French name, subject and body are copied into the database
when an install is set up or French is added to it. So presses and servers
that already have French keep the journal text until a manager edits it,
unless an upgrade step rewrites the stored copy.
Basis: probe, 2026-12-31. <sup>f-a10</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 widened the reach: on a press eleven more French templates name the press "la revue {$contextName}" (`emails.discussion.subject` in the four "Discussion (…)" emails, and the bodies `emails.copyeditRequest`, `emails.editorRecommendation`, `emails.editorDecisionResubmit`, `emails.editorDecisionRevisions`, `emails.editorDecisionDecline`, `emails.reviewConfirm` and `emails.submissionAckNotAuthor`), on a preprint server one more (`emails.discussion.subject`), so authors meet it in decision letters; the report's title, Summary and "Who" have the submission confirmation alone, and its Reach leaves the other texts to the translators, read in the files (2026-12-31)

<a id="a12"></a>
**A12 — In any language but English, every email's button on "Manage Emails" reads "Edit"** · 🐞 · low.
A manager who works in French (Canada) opens "Gérer les courriels" and
finds every email's button labelled "Edit", in English, beside the
French names and descriptions; it should read "Modifier". It is the only
English word on the page. The word is written into the page's template
rather than looked up in the language files, so every interface language
other than English shows "Edit" there too; French (Canada) is the
language walked.
Basis: probe, 2026-10-21. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — A journal's installed signature keeps the name and the address the journal was created with** · ❓ · minor.
A new journal's "Signature" (Settings › Workflow › "Emails") links the
journal's name to its home page, with the name the journal had and the
address the site had at that moment written into the text. After "Journal
title" ("Press Name", "Server title") is changed on Settings › Journal ›
"Masthead", the box still reads "This is an automated message from {old
name}.", and the next confirmation says "Thank you for your submission to
{new name}" above it. After the site moves (a new domain, http to https, a
copy restored on another server), every email carrying the signature ends
with a link to the old address, stale or dead, while the same email's other
links and its unsubscribe footer use the current one. The box shows only the
name, so the manager can see the old name there but not the old address. On
a journal served away from the address it was created at, the monthly
statistics email ended with a signature link that did not open.
Question: should the installed signature follow the journal's current
name and address, as the rest of the email does?
Lean: yes, a defect; the box's own "Insert Content" offers both as
placeholders filled in when the email goes out.
Basis: probe, 2026-12-31. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — Saving an empty "Signature" removes the field from the "Emails" tab for good** · 🐞 · user-visible · crash: script.
On Settings › Workflow › "Emails", a manager empties "Signature" and presses
"Save". "Saved" shows beside the button, but the page then fails to show the
emptied field: the whole "Signature" field (its label, description, box and
"Insert Content") disappears, and the tab's other choices stay and still
save. A reload, another manager's browser, a second "Save" and "Reset All"
do not bring it back: the page fails on the missing signature each time it
draws the tab, and no other settings page offers the field. The emptying
itself is saved: the next emails that carry the signature end without it. A
manager who empties the signature to write a new one, or changes their mind
later, has no box on any screen to type it in.
Basis: probe, 2026-12-31. <sup>f-a14</sup> <sup>td2</sup>

<a id="a15"></a>
**A15 — "Manage Emails" cuts long descriptions, and some can be read in full nowhere** · ❓ · minor.
A row shows its email's description on one line and ends a longer one
with "…". In a window 1280 pixels wide that cuts 37 of a journal's 67
descriptions, 29 of a press's 57 and 11 of a preprint server's 18; from
1440 to 2560 wide it still cuts 28, 22 and 9. Resting the mouse on the
text shows nothing more. An email that takes several templates shows the
whole description in its own window. One that takes a single template
("Submission Confirmation", "Password Reset Confirm") opens straight into
"Edit Template", which has no description: 19, 13 and 8 of the cut ones
can be read in full nowhere.
Question: should the row wrap, or "Edit Template" show the description?
Lean: yes, one of the two; the description is what tells a manager when
the email goes out.
Basis: probe, 2026-12-31. <sup>f-a15</sup>

<a id="a16"></a>
**A16 — In French, "Manage Emails" lists the names in "É" after every other email** · ❓ · minor.
On "Gérer les courriels" of a journal or a press, "Évaluateur.trice non
assigné.e", "Évaluateur.trice réintégré.e", "Évaluation complétée",
"Évaluation confirmée" and "Évaluation refusée" close the list instead of
standing among the names in E. On a preprint server no French name begins
with an accented letter.
Question: should the list follow the language's alphabet?
Lean: yes; a manager looking under E does not find the review emails.
Basis: probe, 2026-12-31. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — Six emails take extra templates that nobody is ever offered** · 🐞 · minor.
On a journal and a press, the windows of "Resend Review Request to
Reviewer", "Review Reminder", "Reviewer Reinstate", "Reviewer Unassign",
"Review Confirm" and "Submission Saved for Later" have "Add Template" and
say that "the user will be able to quickly load any other templates you add
here". A template added there is stored and never offered. The first four
are sent from "Resend Review Request", "Send Reminder", "Reinstate Reviewer"
and "Unassign Reviewer" or "Cancel Reviewer" ([Reviewer assignment &
management](U27-reviewer-assignment-and-management.md)), whose windows open
with the default letter and no list of templates. The last two go out by
themselves, when a reviewer accepts and when an author presses "Save for
Later". A preprint server lists none of the six.
Basis: probe, 2026-12-31. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — "Manage Emails" offers "Validate Email (Site)", whose reworded text is never sent** · ❓ · latent.
A manager can reword "Validate Email (Site)" for their journal, and the
save is kept, but no email ever carries the new text. The email goes to
people who register on the site's own Register page, which sends the
installed text; people who register on the journal's get "Validate Email
(Journal Registration)" ("Validate Email (Press Registration)", "Validate
Email (Server Registration)").
Question: should a journal's list offer an email the journal never sends?
Lean: no; the edit is accepted and does nothing.
Basis: probe, 2026-12-31. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — "Search" in "Insert Content" finds no placeholder typed as the window shows it** · ❓ · minor.
In "Edit Template" › "Insert Content" a manager who types "{$recipientName}"
in "Search", as the row shows it, gets an empty list with no message;
"recipientName" finds the row.
Question: should the search find a placeholder as it is written?
Lean: yes; the written form is what the manager reads in the window and in
the template.
Basis: probe, 2026-12-31. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — "Manage Emails" shows no message when the server refuses an action** · 🐞 · minor.
A manager has signed out in another tab, or has reset or removed the same
template there, and then presses a button on this page, which should say
that the action failed. "Edit" leaves the full-screen spinner on until the
page is reloaded; neither Escape nor a press ends it. "Reset" and "Reset
All" leave their confirmation open, both its buttons greyed and a wheel
turning; Escape closes it, and the row still offers "Reset". "Remove"
closes its confirmation and the row stays.
Basis: probe, 2026-12-31. <sup>f-a20</sup>

### OMP

<a id="omp2"></a>
**OMP2 — On a press, "Notify Primary Contact" opens with neither "Yes" nor "No" selected** · 🐞 · low.
"Notify Primary Contact" on the workflow settings' "Emails" screen
decides whether the press's primary contact gets a copy of the
submission acknowledgement email. On a press, it opens with neither
"Yes, send a copy to rvaca@mailinator.com" (the primary contact's
address) nor "No" selected, both on an existing press and on a new
one. A journal and a preprint server open at "No".
No copy is sent until a manager saves "Yes", so the press behaves as if
"No" were chosen, but the screen shows no choice. Saving the screen
leaves both options blank until the manager picks one; from then on the
saved choice shows.
The fix is medium rather than small because existing presses, and
journals and servers upgraded from 3.3, have no stored value: a new
default fixes only presses created afterwards, and an upgrade step has
to fill in the rest.
Basis: probe, 2026-10-04. <sup>f-omp2</sup>

<a id="omp3"></a>
**OMP3 — On a press whose French was installed before the text was corrected, "Editorial Reminder" prints "{$journalName}"** · 🐞 · low.
On a press where French (Canada) was installed before 2026-12-22, "Edit"
on "Editorial Reminder" in "Manage Emails" opens "Edit Template" with a
French body that reads "… soumissions dans {$journalName}. Des actions
sont …"; the English body reads "{$contextName}" there. The reminder a
press editor receives in French then reads, for example, "Vous êtes
présentement assigné-e à 4 soumissions dans {$journalName}": the
placeholder text is printed as it stands, as the link to the press's home
page. A journal's French reminder names the journal in the same sentence.
French (France) is not affected.
The language file is corrected, so a press installed since, or one that
adds French since, has the right text. The wrong text stays in the
default templates an install has stored, and no upgrade step rewrites
it: the rest of the fix is such a step. Until then a manager can correct
the French body by hand.
Basis: probe, 2026-10-21; code, 2026-12-31. <sup>f-omp3</sup> <sup>td15</sup>
Report: refresh owed — pkp/pkp-lib#14111 (`c3dd9ecd8c`, merged 2026-12-22) put `{$contextName}` in `emails.editorialReminder.body` of `locale/fr_CA/emails.po` on this version, the locale half of the report's fix, and corrected the Norwegian texts of `locale/nb_NO/emails.po` the report's diff also covers; no migration (`I10962_UpdateEmailTemplateVariables` unchanged), so an existing press keeps the stored `{$journalName}` (code). The Summary, Impact, Affects, Cause and Proposed fix (the migration, and what is left of the diff) are to say so (2026-12-22)

### OPS

<a id="ops1"></a>
**OPS1 — Preprint server emails: "Insert Content" describes the server's initials with a raw code** · 🐞 · low.
On a preprint server, the "Insert Content" window of every email but
"Password Reset Confirm" and "Validate Email (Site)" lists the server's
initials with the description
"##emailTemplate.variable.context.contextAcronym##" instead of a sentence. A
journal reads "The journal's initials", a press "The press's initials". The
row's "Insert" button still works, and in English every other row reads as a
sentence. The raw code shows in a decision's email (such as "Decline
Submission"), in the server's "Signature" under Settings › Workflow ›
"Emails", and in the body of "Edit Template" on the Emails page. French
shows it as English does.
So does every other interface language (read from the code): none has
the sentence. Released servers have shown it since OPS
3.5.0-2. The decision wizard's window is the same fault ([Editorial decision
recording OPS2](U34-editorial-decision-recording.md#ops2)).
Basis: probe, 2026-12-31. <sup>f-ops1</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 corrects one sentence of the Summary: not "every "Insert Content" window in an email" has the initials row; the windows of "Password Reset Confirm" and "Validate Email (Site)", which list the site's placeholders and none of `ContextEmailVariable::descriptions()`, have none, so 16 of the 18 emails on "Manage Emails" show the raw code (2026-12-31)

<a id="ops2"></a>
**OPS2 — "Submission Accepted" listed on a preprint server** · ❓ · latent.
A preprint server lists "Submission Accepted" as an email with several
templates, although no action on a preprint server records an acceptance
or sends it; it belongs to the "Review" group, which the server's filters
do not offer, so no group filter shows it.
Question: should the preprint server list it?
Lean: no; an email that is never sent only invites edits that do nothing.
Basis: probe, 2026-09-26. <sup>f-ops2</sup>

### Retired

<a id="a11"></a>
**A11 — In French (Canada), "Manage Emails" shows codes instead of some emails' names and descriptions** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="omp1"></a>
**OMP1 — The masthead email's "Edit" leaves the page stuck** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-31: OJS
`1838d13871`, OMP `079b6c4f8`, OPS `807f78b9f5`, each lib/pkp `8b5600c3fc`,
and ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS), whose sources are
the same. A probe or test run dated before 2026-12-31 was made on the apps'
development line, unless its note names `stable-3_5_0`; it is kept where the
code it passed through reads the same here. Both screens are lib/pkp's and
the ui-library's: `ManagementHandler::manageEmails()` and `workflow()`,
`templates/management/manageEmails.tpl` and `workflow.tpl` (tab `emails`),
`PKPEmailSetupForm`, `EmailTemplateForm`, `ManageEmailsPage.vue`,
`pages/manageEmails/EditMailableModal.vue` and `EditTemplateModal.vue`, and
the `emailTemplates` and `mailables` API controllers are identical in the
three checkouts, and no app overrides a template. The subclass chain
(RUNBOOK rule 8): each app's `pages/management/SettingsHandler` extends
`ManagementHandler`; OMP's overrides none of the email methods; OJS's
`getEmailFromFilters()` and `getEmailToFilters()` add "Subscription
Manager"; OPS's overrides `getEmailGroupFilters()`, `getEmailFromFilters()`,
`getEmailToFilters()` and `getEmailSetupForm()` (its `EmailSetupForm` adds
"Preprint Posted"). The list of emails is each app's `APP\mail\Repository`:
OJS and OMP extend lib/pkp's `map()`, OPS replaces it and adds a case to
`isMailableEnabled()`. The probes of 2026-09-26 ran on all three apps, every
change on scratch contexts with throwaway managers and the seeded journals
only read; each note below says what was seen. On 2026-12-31 every row, rule
and register entry was driven on this version at the commits above, on OJS,
OMP and OPS, each part in two runs on scratch contexts; what was not driven
says so in its note. A note with no reading of that day held as written. The
kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U56-stable-3_5_0/K1/k1.js` (the
tab, the signature, the Settings), `K2/k2.js` (the "Manage Emails" page),
`K3/k3.js` (the two windows) and `K4/k4.js` (resetting, removing,
languages), with `K3/carried.js` and `K4/carried.js`.

<a id="fn-a"></a>
**a** — Live-probed 2026-09-26 (Actors), all three apps: `manager.maya`,
`editor.diana` (OJS, OMP) and `admin` opened both screens with the same
offer (the same rows and filters, "Reset All", the same windows and tab
fields); `sectioneditor.ana`, `reviewer.julia`, `copyeditor.carla`,
`assistant.rita`, `author.alex` and `reader.rosa` (on OPS ana, rita,
alex, rosa) got "The current role does not have access to this
operation." at both addresses, and so did a scratch Journal or Press
editor with "Permit changes to Settings" unticked (OJS, OMP); signed out,
both addresses led to the Login page. On scratch contexts the manager,
the editor (OJS, OMP) and the Site Administrator each saved the tab,
edited, added, reset and removed templates and confirmed "Reset All".
Gate: both screens are ops of `management/settings`
(`settings/workflow`, `settings/manageEmails`), so `ManagementHandler::authorize()`
adds `CanAccessSettingsPolicy` (site admin, or a manager role with
`permitSettings`); role assignments in each app's `SettingsHandler`
(OJS: site admin `access`, `settings`; manager `settings`; OMP and OPS:
site admin `access` only, manager `settings`), which is the press and
server administrator case of the Settings-gate spec's finding. Live-probed
2026-12-23, `admin` on scratch contexts: with the manager role both screens opened and saved on all three apps; with only
Reader, or no role, OMP and OPS refused both addresses and OJS opened
them (`shared/playwright/checks/U60/I3-1223/check.js`). The API
behind the page: `PKPEmailTemplateController` (reads for site admin,
manager, sub-editor, assistant; writes for site admin and manager; every
route behind `CanAccessSettingsPolicy`, which is why a Section Editor's
"Find Template" is refused in the decision wizard), and
`PKPMailableController` (site admin and manager, no settings policy; it
only reads). The gate itself is
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)'s
note b.

<a id="fn-b"></a>
**b** — The tab: `workflow.tpl` `<tab id="emails">`
(`manager.publication.emails` "Emails") around
`<pkp-form v-bind="components.emailSetup">`; `PKPEmailSetupForm` groups and
fields in order: `emailTemplates` group (`manager.manageEmails` "Manage
Emails", `manager.manageEmails.description` "Edit the messages sent in
emails from this journal." / press / preprint server),
`FieldHTML emailTemplates` (`manager.emails.emailTemplates` "Email
Templates", `manager.manageEmailTemplates.description` with the link to
`management/settings/manageEmails`), `FieldPreparedContent emailSignature`;
`newSubmission` group (`manager.newSubmission`, `.description`),
`FieldOptions submissionAcknowledgement` radio
(`mailable.submissionAck.name`, which OPS's locale names "Submission
Acknowledgement (Pending Moderation)"; `manager.submissionAck.*`; values
`allAuthors`, `submittingAuthor`, `null`), `copySubmissionAckPrimaryContact`
(`FieldRadioInput`, "Yes, send a copy to {$email}" / "No", `showWhen`
`submissionAcknowledgement`), `copySubmissionAckAddress` (`FieldText`, same
`showWhen`); `decisions` group, `notifyAllAuthors`; `editors` group
(`manager.forEditors`), `editorialStatsEmail`
(`manager.editorialStatistics*`); `advanced` group
(`manager.setup.advanced`), `envelopeSender`. OPS
`APP\components\forms\context\EmailSetupForm` adds group `posted` after
`newSubmission` with `postedAcknowledgement` (`manager.preprintPosted*`,
options `manager.submissionAck.allAuthors` / `.off`). Defaults
(`schemas/context.json`): `submissionAcknowledgement` `allAuthors`,
`copySubmissionAckPrimaryContact` false (OMP's own schema drops that
default, note f-omp2), `copySubmissionAckAddress` empty, `notifyAllAuthors`
true, `editorialStatsEmail` true; OPS `postedAcknowledgement` true. "Notify
Primary Contact" falls back to a sentence when the context has no contact
email, a case the Settings pages never produce (UNASSIGNED item 37). The
form saves by `PUT {journal}/api/v1/contexts/{id}` (FormComponent).
Live-probed 2026-09-26 (Fields, the "Emails" tab; Rules 1, 4; Settings
bullets 3, 4), all three apps, on the seeded journal and scratch ones: every
group, label, description and choice as the table quotes, the defaults
selected on arrival (on OMP neither "Notify Primary Contact" choice),
"Advanced" followed directly by "Bounce Address". "Save" answered 200 and
showed "Saved", and the choices read the same after a reload. "not-an-email"
in "Notify Anyone" saved together with a changed "Editorial statistics" was
refused (400) with the box's message and "Please correct one error.", and
after a reload "Editorial statistics" still held its old value. A change
left unsaved stayed on the tab after a visit to another Workflow tab and was
gone after leaving the page, with no dialog of any kind. "Do not send an
email." hid the two copy fields at once, before "Save". Two comma-separated
addresses saved on OJS and OPS and were refused on OMP. With "Yes, send a
copy to …" and an address in "Notify Anyone", the next confirmation reached
both as blind copies (Bcc). Live-probed 2026-12-31 on `stable-3_5_0` (K1),
all three apps: the same, and with the value an upgrade from 3.3 leaves for
the acknowledgement switched off, written by hand in the database of a copy
(no upgrade was run), none of the three "Submission Confirmation" choices
was selected and the two copy fields were hidden.

<a id="fn-c"></a>
**c** — Live-probed 2026-09-26 (Rule 2; Settings bullet 1), all three apps:
on the seeded journal and a scratch one "Signature" arrived as a dash line
and "This is an automated message from {name}.", the name a link to the
context's home page on the server the context was created on. Its "Insert
Content" listed nine rows ("{$contactEmail}", "{$contactName}",
"{$contextAcronym}", "{$contextName}", "{$contextUrl}", "{$mailingAddress}",
"{$passwordLostUrl}", "{$submissionsUrl}", "{$userProfileUrl}"), no
signature row. The templates of every row of a new context were read (this
version's holders: [td3](#fn-td3)). A typed and saved signature ended the
next submission confirmation; emptied and saved, the confirmation ended with
the template's last line; a confirmation template saved without the
placeholder went out without the signature. Live-probed 2026-12-15 (Fields
row "Signature"; Rules 2, 2a; Settings bullet 1), all three apps on `main`,
two runs each on scratch contexts as their manager: the field's description
read "…on behalf of the journal…" on OJS, "…on behalf of the press…" on OMP
and "…on behalf of the preprint server…" on OPS. With the signature set to a
marker, both confirmations of the next submission ended with it; a
"Submission Confirmation" (OPS "Submission Acknowledgement (Pending
Moderation)") saved without the placeholder ended "… Abel Author." while the
same submission's "(Other Authors)" email ended with the marker. Emptied and
saved (note f-a14), the confirmation ended "Thank you for considering {name}
as a venue for your work." and "Submission Confirmation (Other Authors)"
ended "Kind regards," with nothing after it, where the installed signature
puts the dash line and a set one the marker. The profile's own "Signature",
saved and reloaded, left the tab's "Signature" unchanged. Code:
`emailSignature` has `defaultLocaleKey`
`default.contextSettings.emailSignature` ("<br><br>—<br><p>This is an
automated message from <a href="{$contextUrl}">{$contextName}</a>.</p>"),
set at context creation by `PKPSchemaService::setDefaults()`.
`ContextEmailVariable` `CONTEXT_SIGNATURE` "contextSignature" renders the
setting through `PKPString::stripUnsafeHtml()`; the templates carrying it
were read from each app's `locale/en/emails.po` (lib/pkp's where the app has
none): `emails.submissionAck.body`, `submissionAckNotAuthor`,
`editorAssign`, `openAccessNotify` (OJS), `reviewRemindAuto`,
`reviewResponseOverdueAuto`, `statisticsReportNotification`,
`userValidateContext`, and on OJS and OMP lib/pkp's
`emails.orcidCollectAuthorId.body`, `orcidRequestAuthorAuthorization.body`
and `orcidRequestUpdateScope.body`, which carry `{$contextSignature}` since
pkp/pkp-lib#13155; OPS `editorAssign`, `postedAck`, `postedNewVersionAck`
(these two since pkp/pkp-lib#14083, ops `8cb07dd65d`, 2026-12-22; no
migration rewrites a stored copy), `statisticsReportNotification`,
`submissionAck`, `submissionAckCanPost`, `submissionAckNotAuthor`,
`userValidateContext`. `EDITOR_ASSIGN_SUBMISSION` (OJS, OMP) and
`EDITOR_ASSIGN_PRODUCTION` (OPS) use the text `emails.editorAssign.body`, so
they hold it too; the other further templates end with `{$signature}`, the
sender's, or (OMP `layoutComplete`, `indexComplete`) with `{$senderName}`.
The field's `preparedContent` is `ContextEmailVariable::descriptions()`
without `contextSignature`. The user's own signature is
`SenderEmailVariable`'s `signature` (*User profile*). Live-probed 2026-10-13
(Rule 2, the link's address), all three apps on `main` and 3.5: a journal
served at another address than the one it was created at kept the old
address in its signature (note f-a13). Live-probed 2026-12-31 on
`stable-3_5_0` (K1), all three apps: the field, its nine rows, the installed
text, and the emails with the signature set, emptied and its placeholder
dropped, the same; the nine placeholders saved in a signature were all
filled in in the email.

<a id="fn-d"></a>
**d** — Live-probed 2026-09-26 (Rule 3; Settings bullets 2, 5–7), all three
apps, on scratch contexts: each choice of the table saved took exactly its
rows off the list (searched by name with Enter: no row) and no other; set
back, each row returned, with a subject edit made before still in place.
With all the table's choices together "Submission Acknowledgement (No
Moderation Required)" stayed on a preprint server. Live-probed 2026-12-31 on
`stable-3_5_0` (K1), all three apps: the same, the subject edit back on OJS
too, and with every choice off the list went from 67 to 63 rows on a
journal, 57 to 53 on a press and 18 to 13 on a preprint server. With "Do not
send an email." saved, a submission produced no confirmation to its author,
while the managers' "A new submission needs an editor to be assigned"
arrived. Code: `ManagementHandler::manageEmails()` lists
`Repo::mailable()->getMany($context, null, false, true)` (disabled excluded,
configurable only); `PKP\mail\Repository::isMailableEnabled()`:
`StatisticsReportNotify` ⇔ `editorialStatsEmail`;
`SubmissionAcknowledgement` hidden at `null` (off);
`SubmissionAcknowledgementNotAuthor` shown only at `allAuthors`;
`DecisionNotifyOtherAuthors` ⇔ `notifyAllAuthors`; OPS adds
`PostedAcknowledgement` ⇔ `postedAcknowledgement`.
`SubmissionAcknowledgementCanPost` has no case. Templates are stored apart
from the setting, so a hidden row's edits survive.

<a id="fn-e"></a>
**e** — `PKPEmailSetupForm::addEnveloperSenderField()`: with
`Config::getVar('email', 'allow_envelope_sender')` a
`FieldText envelopeSender` (`manager.setup.emailBounceAddress` "Bounce
Address", tooltip `.description`), validated `email_or_localhost` by the
context schema; otherwise a `FieldHTML` with
`manager.setup.emailBounceAddress.disabled` (each app's own wording naming
its documentation). Every `config.test*.inc.php` of the three checkouts
leaves `allow_envelope_sender` unset (off). Live-probed 2026-09-26 (Fields;
Rule 5; Settings bullet 8), all three apps: the sentence, no box, ending
"OJS documentation.", "OMP documentation." and "OPS documentation.".
Live-probed 2026-12-31 on `stable-3_5_0` (K1; Rule 5, Settings bullet 8),
all three apps, on a copy of the server with `allow_envelope_sender` on: the
box empty, its tip opening on hover; "not-an-email" and
"a@mail.test,b@mail.test" refused with "This is not a valid email address.",
`bounce@localhost` accepted. With one address saved the next email's return
path was that address; emptied, the principal contact's. The return of an
email that could not be delivered was not driven.

<a id="fn-f"></a>
**f** — `manageEmails.tpl`: `<h1>` `manager.manageEmails` "Manage
Emails"; `<list-panel>` with header `manager.publication.emails` "Emails",
`<search search-label="manager.mailables.search">` ("Search by name or
description"), `<pkp-button @click="confirmResetAll" :is-warnable="true">`
`manager.emails.resetAll` "Reset All"; rows show `item.name` and
`item.description` with an "Edit" button (`common.editItem` "Edit {$name}"
for screen readers); sidebar headed `common.filter` "Filters". The page
component is `ManageEmailsPage.vue`. The only link to the page is the
"Email Templates" field of the tab (no side-menu entry). Live-probed
2026-09-26 (Fields, the page), all three apps: the headings, the search
box, the "Filters" panel and the rows (bold name, description, "Edit")
as the table says; the tab's link is the only one to the page, and the
address opens it too. "Reset All" is white with red lettering
(rgb(208, 10, 108)) and a grey border, as are "Reset Template" and
"Remove Template" in their confirmations. Live-probed 2026-12-31 on
`stable-3_5_0` (K2), all three apps: the same, but for the description, cut
to one line (note f-a15).

<a id="fn-g"></a>
**g** — Live-probed 2026-09-26 (Rule 6), all three apps: the rows stood
in code-point order with the three ORCID names last on a journal and a
press. "Submission Confirmation (Other
Authors)" is on every app's list and leaves it with "Submission
Confirmation" at "Do not send an email.". On a preprint server "ORCID",
"Invitation" and "Change Email" (Enter) each left "No items found.".
Code: `Repo::mailable()->getMany()` keeps classes using the
`Configurable` trait (directly or through a parent),
`summarizeMailable()` per class, `sortBy('name')` (byte order, so
lower-case names sort after every capitalized one). Counts from this
version's maps with every Rule 3 choice at its default: lib/pkp's map
holds 57 mailables, 56 of them configurable, the four `Discussion*` ones
included; OJS adds 11 = 67 (the manual payment plugin's
`Mailer::Mailables` hook does not run on this page, note v); OMP adds
`DecisionSendInternalReviewNotifyAuthor` = 57; OPS's own map holds 18,
`DiscussionProduction` among them. Names are each
mailable's `$name` key through the app's locale: OJS/OMP/OPS
`mailable.validateEmailContext.name` "Validate Email (Journal / Press /
Server Registration)"; OPS `mailable.editorAssign.name` "Moderator
Assigned (Auto)", `mailable.decision.initialDecline.notifyAuthor.name`
"Submission Declined". The ORCID mailables' keys
`orcid.orcidCollectAuthorId.name`, `orcid.orcidRequestAuthorAuthorization.name`,
`orcid.orcidRequestUpdateScope.name` translate to the bare identifiers in
lib/pkp `locale/en/emails.po` (two entries marked fuzzy). The preprint
server's missing ORCID, invitation and email-change emails are
[ORCID integration OPS2](U04-orcid-integration.md#ops2),
[User invitations OPS1](U06-user-invitations.md#ops1) and
[User profile OPS2](U03-user-profile.md#ops2).
Live-probed 2026-09-28 (Rule 6a), all three apps, two runs, on scratch
contexts with French under "UI" and "Forms": `/{context}/fr_CA/management/settings/manageEmails`
headed "Gérer les courriels", the same rows as in English under French
names and descriptions, the ones of note f-a11 excepted; the English
list of the same contexts showed no code.

<a id="fn-h"></a>
**h** — Live-probed 2026-09-26 (Rule 7, what a search keeps), all three
apps: "Change Email" kept "Change Email Address Invitation" (OJS, OMP) or
left "No items found." (OPS). "review request" and "REVIEW REQUEST" kept the
same six rows on a journal and a press, "Review Request" and "Review Request
Subsequent" among them; "request review" and "Review  Request" (two spaces) left "No items found.". The "×" (named "Clear search phrase") brought the
full list back. With "Submission" marked, a search narrowed the filtered
list further. Code: `Search.vue`
emits `search-phrase-changed` on `keyup`, debounced by 250 ms, and on the
clear button (`common.clearSearch` "Clear search phrase"), so text put in
without a key press is searched at the next key released in the box.
Live-probed 2026-12-31 on `stable-3_5_0` (K2), all three apps: so it went
for text inserted with no key event, which is what a paste from the mouse's
menu does (the menu itself was not used); with "Submission" marked, the "×"
brought back that group's 11, 12 and 8 rows; Escape emptied the box. In the
French list "évaluation" and "ÉVALUATION" kept the same rows, 23 on a
journal and a press and 2 on a preprint server, and "evaluation" none: the
search tells accented letters from plain ones.
`ManageEmailsPage::currentMailables()` keeps mailables whose `name` or
`description`, lower-cased, `includes()` the lower-cased phrase; `ListPanel`
shows `common.noItemsFound` "No items found." for an empty list.

<a id="fn-i"></a>
**i** — Live-probed 2026-09-26 (Rule 8; A3), all three apps: the buttons in
the order listed; a pressed button is marked and gains an "×" ("Clear
filter: {name}"), and the "×" or a second press unmarks it. With
"Submission" and "Review" both marked only "Notify Other Authors" stayed
(OJS, OMP; OPS "Submission" and "Production" the same). Live-probed
2026-12-31 on `stable-3_5_0` (K2), rows kept on a journal, a press and a
preprint server: "Submission" 11, 12 and 8, "Review" 26 and 26,
"Copyediting" 4 and 4, "Production" 4, 4 and 4, "Other" 25, 14 and 6; "Sent
From" "Editor" 33 and 33 ("Moderator" 7), "Reviewer" 3 and 3, "Assistant" 5
and 5, "Reader" 4, 0 and 0, "Subscription Manager" 1, "System" 20, 15 and 8;
"Sent To" "Editor" 21 and 21 ("Moderator" 8), "Reviewer" 20 and 20,
"Assistant" 12 and 12, "Author" 35, 35 and 14, "Reader" 15, 9 and 5,
"Subscription Manager" 12; "Author" with "Reviewer" 8 (OJS, OMP), "Author"
with "Moderator" 5 (OPS). "Sent From" › "Reader" kept 4 rows on a journal
and none on a press or a preprint server. After a reload, after leaving
through the tab and coming back through its link, and after the browser's
Back, no button was marked, the box was empty and the full list showed.
Code: `ManagementHandler::getEmailGroupFilters()` (`submission.submission`,
`submission.review`, `submission.copyediting`, `submission.production`,
`common.other`), `getEmailFromFilters()` (`user.role.editor`,
`user.role.reviewer`, `user.role.assistant`, `user.role.reader`,
`mailable.system` "System" for `Mailable::FROM_SYSTEM` −1),
`getEmailToFilters()` (editor, reviewer, assistant, `user.role.author`,
reader); OJS adds `user.role.subscriptionManager`; OPS sets groups
submission/production/other, from sub-editor
(`default.groups.name.sectionEditor` "Moderator") / reader / system, to
sub-editor / author / reader. The role filters are objects keyed by role id,
so the page lists the numeric keys ascending and "System" (−1) last.
`ManageEmailsPage::currentMailables()` applies every active value in turn
(`mailable[filter].includes(value)`), which is an "and" within a block too.
`Filter.vue`: the label toggles, the "×" (`common.filterRemove`) removes.

<a id="fn-j"></a>
**j** — `ManageEmailsPage::openMailable()`: with `supportsTemplates` it
fetches `GET mailables/{key}` behind the full-screen spinner and opens
`EditMailableModal`; without, it fetches `GET emailTemplates/{key}` and
calls `openTemplate()` directly. `$supportsTemplates = true` in lib/pkp's
decision mailables, the four `Discussion*` mailables,
`RecommendationNotifyEditors`, `ReviewRemind`, `ReviewConfirm`,
`ReviewerReinstate`, `ReviewerUnassign`, `ReviewerResendRequest`,
`ReviewRequest`, `ReviewRequestSubsequent`, `SubmissionSavedForLater`; OMP's
`DecisionSendInternalReviewNotifyAuthor` inherits it; OPS's list holds four
of them. Live-probed 2026-12-31 on `stable-3_5_0` (K3), every row: 28 emails
of a journal, 29 of a press and 4 of a preprint server take several
templates, and 39, 28 and 14 take one. Live-probed 2026-09-26 (Rule 9), all
three apps, every row of a new context: the spinner showed on each "Edit";
the emails with several templates opened the email's window and the others
"Edit Template" directly, none of them with "Add Template".

<a id="fn-k"></a>
**k** — Live-probed 2026-09-26 (Fields, the windows; Rules 10, 18; A6), all
three apps: every several-template email's window is titled with its name
and holds the description, the sentence, "Templates" with "Add Template",
and one row "Default" "Edit" while untouched; a saved default adds "Reset",
an added row reads "Edit" "Remove", the same after a reload and for the Site
Administrator and the Journal or Press editor. "Submission Confirmation"
(OPS "Submission Acknowledgement (Pending Moderation)") and "Password Reset
Confirm", untouched and after a saved edit, open "Edit Template" with Name,
Subject, Body and "Save", no reset of any kind; only "Reset All" brought the
edited one back. Code: `EditMailableModal.vue` shows `mailable.description`,
`manager.mailables.addTemplates`, a `ListPanel` headed
`manager.mailables.templates` "Templates" with `manager.emails.addEmail`
"Add Template"; per item `localize(item.name)`, `Badge` `common.default`
when `item.key === mailable.emailTemplateKey`, `common.edit`, then
`common.reset` when that key and `item.id` (a context copy exists), else
`common.remove` when `item.id`. `describeMailable()` lists the default
(`getByKey`) then `alternateTo([key])`, which the `Collector` orders by
`email_key`. The further templates of the discussion emails are the entries
of each app's `registry/emailTemplates.xml` with an `alternateTo`, stored as
rows of the journal when it is created
(`DAO::installAlternateEmailTemplates()`), so they have an `id` from the
start and show "Remove". `EditTemplateModal.vue` holds the form alone.
Live-probed 2026-12-31 on `stable-3_5_0` (K3, K4), all three apps: the same;
"Save" on a default template nobody had changed gave its row a "Reset" too,
at once and with the window reopened.

<a id="fn-l"></a>
**l** — Live-probed 2026-09-26 (Actors row 4; Rule 11), all three apps:
"Edit" opened the stored name, subject and body; "Save" answered 200
within about 0.1 s, "Saved" showed at about 0.3 s and the window closed
at about 1.2–1.5 s, the email's window listing the new name while "Edit
Template" was still open, and the same after a reload. The seeded
journal and another scratch journal kept the installed text ("Invitation
to review", OMP "Manuscript Review Request", OPS "Your submission has
been declined"). With "Submission Declined (Pre-Review)" (OPS
"Submission Declined") edited, "Decline Submission" opened the letter
with the edited subject and body, and the author's email carried them.
Code: the edit form is `EmailTemplateForm`
(`PUT` to the template's `_href`); `PKPEmailTemplateController::edit()`
sets `contextId` to the request's journal and `Repository::edit()`
inserts a context row when the template had none (a default) or updates
it; `ManageEmailsPage::templateSaved()` closes the window after
`setTimeout(…, 1000)` and replaces the row. Templates are read with
`Repo::emailTemplate()->getByKey($contextId, $key)`, the journal's copy
ahead of the installed default.

<a id="fn-m"></a>
**m** — Live-probed 2026-09-26 (Rule 12; A4), all three apps: "Add
Template" opened an empty window titled "Edit Template"; "Save"
(`POST emailTemplates`, 200) added a row "Edit" "Remove" under the
default and closed the window about 1.2–1.6 s after the click; the row
stayed after a reload. The decision's "Email Templates" listed it beside
the default; the letter opened on the default, an email sent without
picking it carried the default, and one sent after picking it carried
the added text. Code: `openTemplate(null)` sets `template = template || {}`, so the
`this.currentTemplate ? t('manager.mailables.editTemplate') :
t('manager.emails.addEmail')` title is always "Edit Template";
`setCurrentTemplateForm()` sets the hidden `alternateTo` to the email's
key for a new template, posted to `POST emailTemplates`
(`PKPEmailTemplateController::add()`); `DAO::getUniqueKey()` builds the
key from the name. The composer's template list is
`Repo::emailTemplate()->getByKey()` plus `alternateTo([$key])`
(*Editorial decision recording*, note d).

<a id="fn-n"></a>
**n** — Live-probed 2026-09-26 (Fields, "Edit Template"; Rule 13), all three
apps: each field emptied alone, on a new template, an edited default and a
one-template email, was refused (400) with "This field is required." and the
window open, the stored template unchanged after a reload; 256 characters in
"Name" gave "This may not be greater than 255 characters." and 255 saved.
Beside "Save": "Please correct one error.", "Please correct 2 errors.",
"Please correct 3 errors.", with a "Jump to next error" button (the "Go to
{field}: {message}" lines under it are for screen readers only). Filling the
fields one by one, "Save" stayed greyed out until the last was filled. Code:
`schemas/emailTemplate.json` requires `contextId`, `body`, `name`,
`subject`; `name` `max:255` (`validator.max.string` "This may not be greater
than {$max} characters."); `ValidatorFactory::required()` gives
`validator.required` "This field is required." on a new template, and on an
existing one `form.requirePrimaryLocale` "You must complete this field in
{$language}." when the journal has more than one form language. The error
line is the form's (`form.errorOne`, `form.errorMany`, `form.errorGoTo`).
Fields: `common.name` with `manager.emailTemplate.name.description`,
`email.subject`, `email.body` (`FieldPreparedContent`, toolbar
`bold italic superscript subscript | link | blockquote bullist numlist`,
`lists` and `link` plugins). Live-probed 2026-12-31 on `stable-3_5_0` (K3),
all three apps: the same; spaces alone refused (400) in "Name" and "Subject"
and saved (200) in "Body", which reopened with them; each refusal showed the
notice at the top right, as each did on the "Emails" tab (K1).

<a id="fn-o"></a>
**o** — `setCurrentTemplateForm()` gives the body field one
`preparedContent` item per key of the mailable's `dataDescriptions` (`key`,
`value: '{$' + key + '}'`, the description), so "Insert" drops the
placeholder itself and `renderPreparedContent()` leaves it unchanged in the
editor. The window is `FieldPreparedContentInsertModal` with `InsertContent`
(a search over key, value and description, applied as typed through the same
`Search.vue`, note h), the same component as the decision wizard's. The data
descriptions come from `Mailable::getDataDescriptions()`, built from the
mailable's constructor parameters (context, submission, review assignment…).
Live-probed 2026-09-26 (Rule 14), all three apps: "Insert" dropped the
placeholder at the caret and the window closed after each press. "Review
Request" offers 32 rows (with "{$reviewDueDate}"), "Submission Confirmation"
21; every row's window of a new context was read, and "Password Reset
Confirm", "Validate Email (Site)" and (OJS, OMP) "Change Email Address
Invitation" offer no journal placeholder. The editor shows a placeholder as
a grey tag in capitals ("{$RECIPIENTNAME}"); a body saved as "… for
{$recipientName}" opened in the decision letter as "… for Ada Author", and
was sent so. Live-probed 2026-12-31 on `stable-3_5_0` (K3), all three apps:
the same; an opening bracket typed in the window's "Search" emptied it, with
`SyntaxError: Invalid regular expression: /(/i: Unterminated group` in the
browser console, the fault of *Editorial decision recording* A19.

<a id="fn-p"></a>
**p** — Live-probed 2026-09-26 (Rule 15), all three apps: the back arrow
(named "Close") and Escape closed "Edit Template" with no question,
Escape leaving the email's window open; the stored template and the
email's rows were unchanged. The same row's "Edit" pressed next showed
the typed subject and body (also after Escape, and for French text);
after "Add Template" or another row's "Edit" in between, or after the
email's window was closed and reopened, it showed the saved text, and a
one-template email always did. Leaving the page with unsaved changes
raised no dialog and stored nothing. Code: the side window closes through
`useModal`, which calls none of the page's close handlers;
`currentTemplate` keeps the same object, so its watcher does not rebuild
`currentTemplateForm`, which `updateCurrentTemplateForm()` has been
changing with every keystroke; reopening the email refetches it and
rebuilds the form. Live-probed 2026-09-28 with French fields, all three
apps, two runs: on the one-template submission confirmation a changed
French subject was gone after the back arrow and a changed French body
after opening another page, the installed French text back at once and
after a reload, with no question either time. Live-probed 2026-12-31 on
`stable-3_5_0` (K3), all three apps, on an email with several templates and
on a one-template one: the arrow and a press beside the window closed "Edit
Template" wherever the cursor stood; Escape did with the cursor in a
one-line box or in none, and with it in "Body" left the window open. Text
typed, left and shown again by the same row's "Edit" was stored by "Save".

<a id="fn-q"></a>
**q** — Live-probed 2026-09-26 (Rule 16), all three apps: after the
default's name, subject and body were changed and saved, "Reset" asked
"…for the template Review Request?" (OPS "…Submission Accepted?"), the
email's name although the template had been renamed; "Cancel" changed
nothing, also after a reload; confirming sent the delete and then read
the template back, closed the confirmation, and left the row with the
installed name and "Edit" alone, the template reopening with the
installed name, subject and body at once and after a reload. Code:
`confirmResetTemplate()` (`manager.mailables.resetTemplate` "Reset
Template", `manager.mailables.resetTemplate.confirm` with `{$template}`
= `currentMailable.name`, a warnable button of that name and
`common.cancel`) calls `DELETE emailTemplates/{key}`, which deletes the
journal's row (`PKPEmailTemplateController::delete()` answers "not
found" for a template with no row), then `GET emailTemplates/{key}`
returns the installed default, name included, with no `id`. Live-probed
2026-12-31 on `stable-3_5_0` (K4), all three apps: the same; Escape and a
press beside the confirmation did what "Cancel" does, for "Remove Template"
too, read at once and after a reload, the email's window staying open.

<a id="fn-r"></a>
**r** — Live-probed 2026-09-26 (Rule 17; A5), all three apps: "Cancel"
changed nothing, also after a reload; confirming removed the row at once
and for good. Before the removal "Decline Submission" listed the added
template under "Email Templates" and "Find Template" found it; after,
neither did, while a second added template was still offered. The
default row never showed "Remove", edited or not. Code: `confirmRemoveTemplate()`
(`manager.mailables.removeTemplate` "Remove Template",
`manager.mailables.removeTemplate.confirm` "Are you sure you want to
delete the template <strong>{$template}</strong>?" with `{$template}` =
`localize(template.subject)`), `DELETE emailTemplates/{key}`, the row
filtered out on success. The default template has no row to delete
until edited, and its row shows "Reset" instead. A removed further
template of a discussion email is a deleted row like an added one's.

<a id="fn-s"></a>
**s** — Scenario seeding. Every scenario runs on OJS, OMP and OPS. The
seeded journal (press, preprint server) is `publicknowledge`, only read:
its Journal Manager (Press Manager, Preprint Server Manager) is
`manager.maya` (scenario 1, and the second browser of scenarios 3 and 5),
its Section Editor (Moderator on OPS) `sectioneditor.ana` (scenario 1);
passwords are the username twice. Scenarios 2 to 6 each run on their own
scratch context from `POST scenarios/context` with throwaway `users[]`
whose first entry, `roles: ['manager']`, is the Journal Manager signed in;
but for the languages below nothing else is configured, so the "Emails" tab
and the templates are the install's, the further templates of the discussion
emails among them (scenario 6). Scenarios 4 and 5 add to `context` the key
`supportedLocales: ['en', 'fr_CA']`, French (Canada) under "UI"; scenario 5
adds `supportedFormLocales: ['en', 'fr_CA']` too, French under "Forms", which
scenario 4 leaves out. Scenario 4 has two `author` throwaways, with three
drafts and one, and scenario 5 one, with one draft, each from
`POST scenarios/submission` (`submitter` the Author, `submitted: false`, with the
file the wizard needs: `files[]` on OJS, a `galleys[]` entry on OPS, the
manuscript uploaded in the wizard on OMP). This version refuses the
submission key `contributors[]` (400), so the second contributor of scenario
4's third draft is added on the wizard's "Contributors" step ("Add
Contributor", with a "Country") before the submit. An Author whose screens
are in French opens the wizard at the context's `/fr_CA/` address; its step
names and buttons are French there. Each draft is finished through the
wizard's "Submit" (a seeded submission sends no email; the wizard's submit
does); the confirmations are read in Mailpit through `pkpMail.find()` scoped
to each Author's address, and the "(Other Authors)" one to the second
contributor's. See `docs/process/scenarios.md` and `users.md`.

<a id="fn-t"></a>
**t** — Live-probed 2026-09-26 (Rule 19; A6), all three apps, on scratch
contexts: with a several-template default edited, a template added to it, a
one-template email edited and "Signature" changed, "Cancel" left all of them
in place after a reload; confirming reloaded the page, the row count
unchanged, with both defaults back to their installed text, the added
template gone, and the signature and the tab's choices as saved. Nothing was
emailed. Code: `confirmResetAll()` (`manager.emails.resetAll` "Reset All",
`manager.emails.resetAll.message`) posts
`DELETE emailTemplates/restoreDefaults` and reloads on success;
`Repository::restoreDefaults()` deletes every row of the journal
(`isModified(true)` is the journal's own table: edited defaults, added and
further templates alike) and `DAO::installAlternateEmailTemplates()` stores
the registry's further templates anew: six on a journal, eight on a press,
one on a preprint server. The context settings are not touched. Live-probed
2026-12-31 on `stable-3_5_0` (K2), all three apps: the same; Escape and a
press beside the confirmation left everything in place, read after a reload;
an email switched off on the tab had its earlier edit reset too, and another
context's edited templates stayed.

<a id="fn-u"></a>
**u** — Live-probed 2026-09-26 (Rule 20; Settings bullet 9), all three apps,
on scratch contexts with English and French: "Edit Template" ("Review
Request", OPS "Submission Accepted", and a one-template email) shows a
"French" button beside the text "English"; pressed, a second box labelled
"French" appears beside each field, pressed again they hide; each field
reads "2/2 languages completed" (OPS "Submission Accepted" "1/2", its French
subject and body empty). A template added with the English fields only
saved; with the French fields only it was refused with "This field is
required." under the three English fields and "Please correct 3 errors.".
The English subject of an existing template emptied gave "You must complete
this field in English.". On a one-language context and on the seeded
journals the window has no language button and an emptied subject gives
"This field is required.". Code: the form's `locales` are the journal's
`getSupportedFormLocaleNames()`, the three fields `isMultilingual`; required
checks are in the primary locale only (note n). The seeded journals' form
languages are English alone (seed-facts). Live-probed 2026-09-28 (Rules 18,
20; A10), all three apps, two runs, on the one-template submission
confirmation of scratch contexts with French under "UI" and "Forms": the
controls "Close", "French", "Insert Content" and "Save" and no other, the
French twins labelled "French" ("French Name in French", "French Subject in
French", "French Body in French" for a screen reader), and "2/2 languages
completed" under each field. Live-probed 2026-12-31 on `stable-3_5_0` (K4),
all three apps: the same. With English the primary language and the
manager's screens in French, and with French the primary one and the screens
in English, the other language's boxes showed when the window opened, and
pressing its button hid them. With German added on a copy of the server the
window had a "German" and a "French" button and read "3/3 languages
completed"; pressing "German" while the French boxes showed put the German
ones in their place.

<a id="fn-v"></a>
**v** — Live-probed 2026-09-26 (Rule 21; A7), OJS: on a scratch journal with
"Manual Fee Payment" set up and a subscription type, "Manual" left "No items
found." and "payment" kept "Payment Request" alone; a reader's "Send
notification of payment" delivered "Manual Payment Notification" to the
principal contact, and the list still had no such row. OMP: "Manual Fee
Payment" saved under Settings › Distribution › "Payments", and neither
search found a row. Live-probed 2026-12-31 on `stable-3_5_0` (K2), OJS and
OMP: the same, and on both a reader's report sent the email (note f-a7).
Code: `ManualPaymentPlugin::register()` adds its `ManualPaymentNotify`
(`Configurable`, key `MANUAL_PAYMENT_NOTIFICATION`, name
`plugins.paymethod.manual.manualPaymentNotify.name`) through the
`Mailer::Mailables` hook, but `paymethod` plugins are loaded only by
`PluginRegistry::loadCategory('paymethod')` on payment screens, never on
this page. The further templates of the discussion emails are
`email_templates` rows with an `alternate_to`; the list is built from the
mailables alone, and its search reads only their names and descriptions.

<a id="fn-w"></a>
**w** — Storage: `email_templates` (the journal's rows: `email_key`,
`context_id`, `alternate_to`) and `email_templates_settings` (name, subject,
body per locale), apart from the installed `email_templates_default_data`;
no `event_log` row and no mail is written by `PKPEmailTemplateController`.
Mailables load their template with `Repo::emailTemplate()->getByKey()` when
built, so only emails built after the save use it. Live-probed 2026-09-26
(Side effects), all three apps: the next confirmation and the decision
letter used the saved template, and an email sent before the edit read
unchanged in the mail catcher; after template saves, "Reset", "Remove" and
"Reset All" the mail catcher held no message for the context until the next
submission, and the submission's Activity Log held only its own lines.
Live-probed 2026-12-31 on `stable-3_5_0` (K1, K4), all three apps: the same,
and with French under "UI" and "Forms" a saved French text was what a
decision page in French opened with and the author received (K1), what the
next confirmation of an author working in French carried (K4), and on OJS
and OMP what the reminder to an editor working in French carried (K4).

<a id="fn-x"></a>
**x** — `config.TEMPLATE.inc.php` `[email]`: `default`, `sendmail_path`,
`smtp`, `smtp_server`, `smtp_port`, `smtp_auth`, `smtp_username`,
`smtp_password`, `smtp_suppress_cert_check`, `allow_envelope_sender`,
`default_envelope_sender`, `force_default_envelope_sender`,
`force_dmarc_compliant_from`, `dmarc_compliant_from_displayname`,
`require_validation`, `validation_timeout`. The test installs
(`config.test.inc.php`, identical in the three apps) set `default = smtp`,
`sendmail_path`, `smtp = On`, `smtp_server = 127.0.0.1`, `smtp_port` that of
Mailpit, `require_validation = Off`, `validation_timeout = 14`, and leave
the rest unset. Read by `PKP\mail\Mailer` and the mail transport set-up.
Live-probed 2026-12-31 on `stable-3_5_0` (K1), all three apps, on a copy of
the server with the default envelope sender forced and the DMARC rewriting
on: both screens as at the defaults; the confirmation came "From" the site's
address, with the principal contact in "Reply-To". Administration › "System
Information" lists the keys that are set, group "email" under "OJS
Configuration" ("OMP Configuration", "OPS Configuration"), with no box or
button; a manager is refused there.

<a id="fn-y"></a>
**y** — No screen makes a press with the older French text;
"{$journalName}" typed into the French body by hand gave the same reminder
([td15](#fn-td15)).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Actors, the opening paragraph and rows 1–7): the Journal Manager, the
Editor, the Production Editor and a Site Administrator holding a manager
role (on OMP the same roles of a press; on OPS the Preprint Server Manager
and the Site Administrator) got the same fields, rows, filters, buttons and
windows on both pages, and each saved the tab, edited, added, reset and
removed a template and confirmed "Reset All". A Site Administrator with no
role there, or with Reader alone, opened both pages on OJS and neither on
OMP and OPS. A manager-level role without "Permit changes to Settings", the
Section Editor, the assistants, Reviewer, Author, Reader and a manager of
another context got "The current role does not have access to this
operation."; signed out, both addresses led to the Login page.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(K1; Rule 2a, A14): "Signature" emptied and "Save" pressed showed "Saved",
and the label, the description, the box and "Insert Content" went. They
stayed away after another tab and back, after a reload, in a second
manager's browser, after a second "Save" and after "Reset All"; no other
settings page had the field. The tab's other fields showed and saved. The
author's confirmation ended "…as a venue for your work." and "Submission
Confirmation (Other Authors)" ended "Kind regards,".

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(K1; Rule 2): every template of every email read, 67, 57 and 18.
"{$contextSignature}" stood in eleven default templates on a journal, ten on
a press and eight on a preprint server ("Posted Acknowledgement" and "New
Version Posted" among them), the ones Rule 2 lists, and in one further
template: "Assign Editor" of "Discussion (Submission)", on a preprint server
"Editor Assigned". The older texts of a preprint server were put back by
hand in the database of a copy: both templates and the email an author got
on posting then ended "{$signature}".

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(K2; Rules 6, 6a): 67, 57 and 18 rows, the same on a context made with
"Create Journal", "Create Press" and "Create Server", every name as Rule 6
has it; 63, 53 and 13 with every sending choice of Rule 3 off. No row
"Publication Published", "Request Author Review Response", "Review Cancel"
or "Submission Moved to Copyediting". The filters' counts: note i. In French
the same number of rows; codes in place of 2 names and 1 more description on
a journal, 5 and 4 on a press, and 5 names on a preprint server, whose
Moderator button read a code in "Envoyé par" and "Envoyé à" (note f-a11).

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(K2, K3; Rule 7): "submission declined" typed with no other key narrowed the
list about 0.26 s after the last key; Enter changed nothing more; the box
emptied with the keyboard, or "×", brought every row back. In "Insert
Content" the same: 21 rows to 3 about 0.3 s after the last key.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(K3; Rule 9, A4): "Edit" pressed on every row. 28, 29 and 4 emails opened
the email's window with "Add Template", exactly the ones Rule 9 names; 39,
28 and 14 opened "Edit Template" alone.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(K3; Rule 10), on seeded contexts and on one per app made on screen: the
rows of the table in that order after the default, each with "Edit" and
"Remove"; the default with "Default" and "Edit" alone. "Add discussion",
"Assign" and "Notify" offered the same names at every stage; a press's two
review stages both offered "Discussion (Review)" and "Assign Editor".

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-31 on `stable-3_5_0`, OJS and OMP, two runs
(K3; Rules 9, 11): "Edit" on "User Role Masthead Visibility Update
Notification" opened "Edit Template" with the installed name, subject and
body; a changed subject was stored and read back after a reload. OPS does
not list the email. Both apps' `registry/emailTemplates.xml` hold
`USER_ROLE_MASTHEAD_UPDATE`.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-31 on `stable-3_5_0`, two runs (K3; Rule 11a):
the reworded "Password Reset Confirm" came for a reset asked for on the
journal's Login page, on all three apps; the site's Login page and another
journal's sent the installed text. The reworded "Change Email Address
Invitation" (OJS, OMP) came for an address changed on the journal's profile
page, the installed text for one changed on the site-level page. "Validate
Email (Site)": note f-a18. Code: `LoginHandler` and
`ChangeProfileEmailInvite` read the template of the journal in the address,
or the site's when there is none.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (K4; Rules 17, 18, A5): "Request Copyedit" (OPS "Editor Assigned")
edited and saved kept "Edit" and "Remove" and got no "Reset", at once and
after a reload. "Remove" asked about its subject, the placeholders unfilled
(OPS "You have been assigned as a moderator on a submission to
{$contextName}"); confirmed, the row and the message in "Add discussion",
"Assign" and "Notify" were gone and stayed gone, until "Reset All" brought
both back.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (K3; Rule 12): on a journal's "Discussion (Production)", "Beta test",
"Zulu" and "Aardvark", added in that order, each stood last when saved.
Opened again, and after a reload: "Aardvark", "Beta test", "Assign Editor",
"Galleys Complete", "Ready for Production", "Zulu", the default first. "Add
discussion", "Assign" and "Notify" offered them in that same order, and
"Beta test", chosen, filled in its subject and text. The order is that of
the stored keys (`EDITOR_ASSIGN_PRODUCTION` for "Assign Editor"), which an
added template takes from its name.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (K2; Rule 19): each further template of the discussion emails was
edited in one round and removed in the other, with an added one beside it.
After "Reset All" every template of every email read as installed, in
English and French, the further ones in their installed order, the added
ones gone.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (K4; Rule 20, A9): the French name, subject and body emptied in turn on
a default template, a discussion email's default, a further template
("Assign Editor", OPS "Editor Assigned"), a one-template email and an added
template. Each save was accepted; on the installed ones the French text was
back at once and after a reload, on the added one the field stayed empty,
and so did the subject and body of OPS's "Editor Assigned", which have no
French installed.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (K4; Rule 20): with French under "UI" alone, "Edit Template" had no
"French" button. After the English texts were rewritten, "Add discussion"
and a decision page opened in French with the installed French text, for a
manager and for a Section Editor, and an author working in French was sent
the installed French confirmation; in English each gave the rewritten text.
With "Forms" ticked later, "Edit Template" had the "French" button and its
French boxes held the installed text.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-31 on `stable-3_5_0`, OMP, with OJS as the
control, two runs (K4; Rule 20, OMP3): on a press made on screen, French
ticked under "Forms", "Editorial Reminder" read "{$contextName}" in both
languages. The reminder, run for one context, named the press to an editor
working in French; with "{$journalName}" typed into the French body by hand
it printed that code as the link to the press's home page, and with the body
corrected by hand the name again. An editor working in English got the
English text. OPS lists no "Editorial Reminder".

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (K2; Rule 21): a search for each name of Rule 10's table that the app
has left "No items found."; on OJS and OMP "Editor Assigned", no further
template there, found "Editor Assigned (Auto)". Settings › Workflow has no
tab of discussion templates.

<a id="fn-f-a1"></a>
**f-a1** — `manager.editorialStatistics.description` exists only in lib/pkp
`locale/en/manager.po` ("…editorial statistics of the journal…"); neither
OMP's nor OPS's `locale/en/manager.po` overrides it, while the tab's other
context-naming strings (`manager.manageEmails.description`,
`manager.setup.emailSignature.description`,
`…copySubmissionAckPrimaryContact.description`) have press and server
versions. Live-probed 2026-09-26, all three apps: the press and the preprint
server read "…editorial statistics of the journal…" while the tab's other
lines name the press or the preprint server; the journal reads "journal".
Live-probed 2026-12-31 on `stable-3_5_0` (K1): the same, in French too on
OMP and OPS ("…de la revue…").
Issue report: [pkp-e2e#864](https://github.com/pkp/e2e/issues/864) ([docs/issues/U56-A1-emails-tab-editorial-statistics-says-journal.md](../../../../docs/issues/U56-A1-emails-tab-editorial-statistics-says-journal.md)).

<a id="fn-f-a2"></a>
**f-a2** — lib/pkp `locale/en/emails.po`: `orcid.orcidCollectAuthorId.name`
→ "orcidCollectAuthorId" (fuzzy), `orcid.orcidRequestAuthorAuthorization.name`
→ "orcidRequestAuthorAuthorization" (fuzzy), `orcid.orcidRequestUpdateScope.name`
→ "orcidRequestUpdateScope". `sortBy('name')` puts lower-case names
last. Live-probed 2026-09-26, OJS and OMP: the three rows end the list,
each opens "Edit Template" at once with the code name in "Name" and the
subjects "Submission ORCID", "Requesting ORCID record access" and
"Requesting updated ORCID record access". Live-probed 2026-12-31 on
`stable-3_5_0` (K2), OJS and OMP: the same in English. In French two of the
three rows keep their code names and the third reads
"##orcid.orcidRequestUpdateScope.name##". French is the one other language driven; in the
language files 3 to 5 of 71 languages have a real name for each email.
Issue report: [pkp-e2e#865](https://github.com/pkp/e2e/issues/865) ([docs/issues/U56-A2-orcid-emails-listed-under-code-names.md](../../../../docs/issues/U56-A2-orcid-emails-listed-under-code-names.md)).

<a id="fn-f-a3"></a>
**f-a3** — `ManageEmailsPage::currentMailables()` filters once per active
value. Live-probed 2026-09-26, all three apps: note i. Live-probed 2026-12-31 on
`stable-3_5_0` (K2), all three apps: the same, across two blocks too.

<a id="fn-f-a4"></a>
**f-a4** — `ManageEmailsPage::openTemplate()`; see note m. Live-probed
2026-09-26, all three apps. Live-probed 2026-12-31 on `stable-3_5_0` (K3),
all three apps, every window with "Add Template" (28, 29 and 4): the same.
Issue report: [pkp-e2e#868](https://github.com/pkp/e2e/issues/868) ([docs/issues/U56-A4-add-template-window-titled-edit-template.md](../../../../docs/issues/U56-A4-add-template-window-titled-edit-template.md)).

<a id="fn-f-a5"></a>
**f-a5** — `ManageEmailsPage::confirmRemoveTemplate()` replaces
`{$template}` with `this.localize(template.subject)`; the row shows
`localize(item.name)` (`EditMailableModal.vue`). See note r.
Live-probed 2026-09-26, all three apps: a template named "Alpha …" with
the subject "Beta …" is confirmed as "Are you sure you want to delete
the template Beta …?"; a subject "Delta {$contextName} <u>k4</u>" reads
"Delta {$contextName} k4", the placeholder unfilled and "k4"
underlined. Live-probed 2026-12-31 on `stable-3_5_0` (K4), all three apps:
the same (further templates: [td10](#fn-td10)).
Issue report: [pkp-e2e#867](https://github.com/pkp/e2e/issues/867) ([docs/issues/U56-A5-remove-template-confirmation-names-subject.md](../../../../docs/issues/U56-A5-remove-template-confirmation-names-subject.md)).

<a id="fn-f-a6"></a>
**f-a6** — `EditTemplateModal.vue` renders the form alone; the "Reset"
button exists only in `EditMailableModal.vue`, which one-template emails
never open (`openMailable()`, note j). `DELETE emailTemplates/{key}` would
restore such a template, but no control calls it. Live-probed 2026-09-26,
all three apps: every email under "Sent From" › "System" opened "Edit
Template" alone. Live-probed 2026-12-31 on `stable-3_5_0` (K4), all three
apps: the same, 20 emails on OJS, 15 on OMP and 8 on OPS.
`DELETE emailTemplates/{key}` sent as the manager restored an edited
"Submission Confirmation" (200; reopened with the installed text, at once
and after a reload), the request the several-template "Reset" sends, and
answered 404 "The email template you requested was not found." for one never
edited.

<a id="fn-f-a7"></a>
**f-a7** — Live-probed 2026-09-26 on a journal and, for the list, a
press: note v. OJS and OMP ship the plugin; OPS has no payments.
Live-probed 2026-12-31 on `stable-3_5_0` (K2), OJS and OMP, two runs: on the
press a reader pressed a priced file on a book's page, then "Send
notification of payment", and "Manual Payment Notification" reached the
principal contact; the list had no row for it before or after.

<a id="fn-f-a8"></a>
**f-a8** — Live-probed 2026-09-26: "Reader" under "Sent From" kept 0
rows on a press and a preprint server, 4 on a journal ("Purchase
Individual Subscription", "Purchase Institutional Subscription", "Renew
Individual Subscription", "Renew Institutional Subscription"). The
button comes from `ManagementHandler::getEmailFromFilters()` (OPS's own
override keeps it); see note i. Live-probed 2026-12-31 on `stable-3_5_0`
(K2), all three apps: the same.

<a id="fn-f-a9"></a>
**f-a9** — Live-probed 2026-09-26, OJS and OMP, two runs each: the save sent
`subject[fr_CA]` empty (200), and the answer and every reopen held the
installed French subject ("Demande d'évaluation d'un article", OMP "Requête
d'évaluation d'un manuscrit"); an added template's emptied French subject
stayed empty on all three apps. OPS's "Submission Accepted" has no French
text installed (note u). Code: `DAO::fromRow()` fills an empty name, subject
or body from the installed default of the same key, in each language ticked
under "UI"; an added template's key has no installed default, a discussion
email's further template has one. Live-probed 2026-12-31 on `stable-3_5_0`
(K4), all three apps: name, subject and body, on every kind of installed
template ([td13](#fn-td13)). A French subject of spaces alone was accepted
too and came back as the installed text.

<a id="fn-f-a10"></a>
**f-a10** — OPS `locale/fr_CA/emails.po` leaves `emails.submissionAck.body`
empty and has no subject, and OMP has no French text of its own for it,
so both take lib/pkp `locale/fr_CA/emails.po`'s journal text; OPS
`locale/en/emails.po` has its own preprint server English body. OPS
`locale/fr_CA/manager.po` leaves `mailable.submissionAck.name` and
`.description` empty, so the French list shows lib/pkp's name
("Confirmation de soumission") and journal description. Live-probed
2026-09-28, all three apps, two runs, on scratch contexts with French
under "UI" and "Forms": the French body read the three "revue"
sentences word for word on OJS, OMP and OPS, the French subject
"Accusé de réception de la soumission à {$contextName}" on all three;
the English body read "a member of our editorial team will see it soon"
(OMP) and "We have received your preprint, {$submissionTitle}, and a
moderator will see it soon. Once the moderator has reviewed your
submission, they will post your preprint or contact you." (OPS); the
French list described the email "Ce courriel, lorsqu'activé, est envoyé
automatiquement à un-e auteur-e quand le processus de soumission d'un
manuscrit à la revue a été complété. …" on all three, where OPS's
English list reads "This email is automatically sent to an author when
they make a submission and a moderator must approve it.", and
"Création de l'utilisateur-trice" "… pour lui souhaiter la bienvenue à
la revue …". Live-probed 2026-12-31 on `stable-3_5_0` (K4), all three apps,
two runs, every email's templates read in French: the same, and "la revue
{$contextName}" in the texts the entry lists, the discussions' subject being
"Un message à propos de la revue {$contextName}"; an author working in French
got the confirmation so, and on OPS "Add discussion" filled in that
subject.
Issue report: [pkp-e2e#882](https://github.com/pkp/e2e/issues/882) ([docs/issues/U56-A10-french-submission-confirmation-names-journal.md](../../../../docs/issues/U56-A10-french-submission-confirmation-names-journal.md)).

<a id="fn-f-a11"></a>
**f-a11** — A text the language's translation lacks prints as `##key##`
(*Languages & locales*, note p). The French files lack the keys some rows
show: OPS `locale/fr_CA/manager.po` leaves `mailable.postedAck.name`,
`mailable.submissionAckCanPost.name` and others empty, and OPS
`locale/fr_CA/default.po` leaves `default.groups.name.sectionEditor` empty
(OJS and OMP translate it). The row's button is `common.editItem` for screen
readers beside a visible "Edit". Live-probed 2026-09-28, all three apps, two
runs, on scratch contexts with French under "UI" and "Forms",
`/{context}/fr_CA/management/settings/manageEmails`: some rows of each app
under a code, the same ones each time, and on OPS the "Envoyé par" and
"Envoyé à" button "##default.groups.name.sectionEditor##". The English list
of the same contexts showed no code. The rows counted on this version:
[td4](#fn-td4).

<a id="fn-f-a12"></a>
**f-a12** — lib/pkp `templates/management/manageEmails.tpl` (lib/pkp
`987776cd04`) writes the row button's visible word as the literal
`<span aria-hidden="true">Edit</span>`, beside a screen-reader span
`common.editItem` ("Modifier {$name}" in French (Canada)); the word is
not looked up in any language file, so other interface languages are
expected to show "Edit" too (read from the code, not driven).
Live-probed 2026-10-04 on `main`, all three apps, on `publicknowledge`
in French (Canada), each row's shown text and screen-reader name read:
every row's button showed "Edit" while its screen-reader name read
"Modifier …". Live-probed 2026-12-31 on `stable-3_5_0` (K4), all three apps:
the same on all 67, 57 and 18 rows.
Issue report: [pkp-e2e#1046](https://github.com/pkp/e2e/issues/1046) ([docs/issues/U56-A12-french-manage-emails-edit-button-english.md](../../../../docs/issues/U56-A12-french-manage-emails-edit-button-english.md)).

<a id="fn-f-a13"></a>
**f-a13** — Live-probed 2026-10-13 on `main` and `stable-3_5_0`, all three
apps, two runs each, on PKP's default dataset served at the slot's own
address: `publicknowledge`'s stored `emailSignature` read
`<a href="http://localhost/index.php/publicknowledge">{name}</a>`, the
address the dataset was built at. The monthly statistics email, sent both by
`php lib/pkp/tools/scheduler.php test --name=PKP\task\StatisticsReport` and
by a request, ended with that link, which failed to open
(`net::ERR_CONNECTION_REFUSED`); every other link and the `List-Unsubscribe`
header carried the slot's address. Code (lib/pkp):
`PKPContextService::add()` passes `contextUrl` built from the creating
request to `PKPSchemaService::setDefaults()`, which fills
`default.contextSettings.emailSignature`
(`<a href="{$contextUrl}">{$contextName}</a>`) once and stores the result;
`restoreLocaleDefaults()` does the same for a language added later. At send
time `ContextEmailVariable::getContextSignature()` runs the stored text
through `Mail::compileParams()` with the context's variables, so a signature
holding "{$contextUrl}" would be filled with the current address.
Live-probed 2026-12-31 on `stable-3_5_0` (K1), all three apps, two runs: on
a copy served at another address the tab's link, the confirmation and the
monthly statistics email carried the old address, every other link the
current one. On a context renamed on "Masthead" the box and the next
confirmation's signature kept the old name, the confirmation's subject and
text giving the new one.

<a id="fn-f-a14"></a>
**f-a14** — Live-probed 2026-12-15 on the apps' development line, all three
apps, two runs each on scratch contexts as their manager, with a signature
set and saved first; only what follows the save is kept here. "Signature"
emptied and "Save" pressed sent `emailSignature` empty (form-encoded
`PUT {journal}/api/v1/contexts/{id}`), answered 200 with
`emailSignature: null`, and showed "Saved". At once and two seconds later
the tab had no "Signature" label, description, editor or "Insert Content":
the "Manage Emails" group went from "Email Templates" to "New Submission",
every other field in place. The browser console logged
`TypeError: Cannot read properties of null (reading 'replace')`, caught by
Vue; no response of 500 or more. A second "Save" sent the same and answered
the same, the field still absent; another Workflow tab and back left it
absent. The context kept no stored `emailSignature` value, and the next
submission's two confirmations ended without a signature (note c). Code: the
form puts the answer's `null` back into the field, and
`FieldPreparedContent::renderedValue()` passes it to the `preparedContent`
mixin's `renderPreparedContent()`, which calls `replace()` on it (ui-library
`src/mixins/preparedContent.js`). A fresh load meets the same `null` on this
version: `Field::getConfig()` (lib/pkp `classes/components/forms/Field.php`)
sends `$this->value ?? $this->default ?? null`, and
`FormComponent::getFieldConfig()` puts in the empty value only when the
field has no `value` key at all, so the field stays away. Live-probed
2026-12-31 on `stable-3_5_0` (K1), all three apps: [td2](#fn-td2); the same
`TypeError` was logged on the save and on every later load of the page. A
signature of one blank was stored as empty and ended the same way.

<a id="fn-f-a15"></a>
**f-a15** — `ListPanel.vue` gives `.listPanel__itemSubtitle` one line and
`text-overflow: ellipsis`; the row has no `title`. `EditMailableModal.vue`
shows `mailable.description`, `EditTemplateModal.vue` does not. Live-probed
2026-12-31 on `stable-3_5_0` (K2), all three apps, two runs, at 1280, 1440,
1920 and 2560 wide: the counts as the entry has them, no name cut, and
nothing shown while the mouse rested on a cut text. Driven on this version
alone.

<a id="fn-f-a16"></a>
**f-a16** — The byte-order sort of note g, which also puts A2's rows last.
Live-probed 2026-12-31 on `stable-3_5_0` (K2), all three apps, two runs, in
French (Canada): the five names closed the list on OJS and OMP, below
"Validez l'adresse courriel …" and the ORCID rows with code names. Driven on
this version alone.

<a id="fn-f-a17"></a>
**f-a17** — `$supportsTemplates` is true on `ReviewerResendRequest`,
`ReviewRemind`, `ReviewerReinstate`, `ReviewerUnassign`, `ReviewConfirm` and
`SubmissionSavedForLater` (note j). Live-probed 2026-12-31 on `stable-3_5_0`
(K3), OJS and OMP, two runs, a template added to each: "Unassign Reviewer",
"Cancel Reviewer", "Resend Review Request", "Review Reminder" (from "Send
Reminder") and "Reinstate Reviewer" had no list of templates; "Review Confirm"
went to the assigned editor when the reviewer accepted, and "Submission Saved
for Later" to the author on "Save for Later". Control: "Add Reviewer" listed
the templates added to "Review Request" and "Review Request Subsequent", one
picked there was sent, and every decision page that writes a letter listed
the ones added to its email. Driven on this version alone.

<a id="fn-f-a18"></a>
**f-a18** — Live-probed 2026-12-31 on `stable-3_5_0` (K3), all three apps, two
runs, on the server with `require_validation` on, "Validate Email (Site)"
reworded on a context: a registration on the site's Register page was sent
the installed "Validate Your Account", and one on the context's Register page
its own registration email. Driven on this version alone.

<a id="fn-f-a19"></a>
**f-a19** — `InsertContent.vue` builds a regular expression from the typed
phrase, in which "$" is the end of the text (note o). Live-probed 2026-12-31
on `stable-3_5_0` (K3), all three apps, two runs, in "Edit Template":
"{$recipientName}" left no row and no message, "recipientName" one row. The
decision wizard has the same window (*Editorial decision recording*, Rule 5),
where this phrase was not driven. Driven on this version alone.

<a id="fn-f-a20"></a>
**f-a20** — Live-probed 2026-12-31 on `stable-3_5_0` (K2, K4), all three apps,
two runs. Signed out in another tab: "Edit" on an email of either kind (401),
"Reset", "Remove" and "Reset All" (403), looked at for 12 seconds. The
same template already reset or removed in another tab: "Reset" and "Remove"
(404). After "Edit" a reload led to the Login page. No notice and no dialog
in any case, though the server's answers carry a text ("The email template
you requested was not found."). Code: `ManageEmailsPage.vue` hands every
refusal to `this.ajaxErrorCallback`, which it does not have. Driven on this
version alone.

<a id="fn-f-omp2"></a>
**f-omp2** — Live-probed 2026-09-26 on the seeded press and on a new
scratch press: both "Notify Primary Contact" choices unchecked on
arrival; the journal and the preprint server arrive at "No". OMP's
`schemas/context.json` redefines `copySubmissionAckPrimaryContact`
without lib/pkp's `default: false`. Live-probed 2026-12-31 on `stable-3_5_0`
(K1), all three apps: the same, on a press made with "Create Press" too.
Issue report: [pkp-e2e#877](https://github.com/pkp/e2e/issues/877) ([docs/issues/U56-OMP2-press-notify-primary-contact-unselected.md](../../../../docs/issues/U56-OMP2-press-notify-primary-contact-unselected.md)).

<a id="fn-f-omp3"></a>
**f-omp3** — lib/pkp `locale/fr_CA/emails.po`
`emails.editorialReminder.body` names `{$contextName}` since
pkp/pkp-lib#14111 (lib/pkp `c3dd9ecd8c`, 2026-12-22) and named
`{$journalName}` before; OMP's own `locale/fr_CA/emails.po` has no text for
it. `emailTemplate\DAO::installEmailTemplateLocaleData()` stores each
language's text through `renameApplicationVariables()`, whose map is the
app's `variablesToRename()`: OJS `journalName → contextName`, OMP
`pressName → contextName`, OPS `serverName → contextName`. The
`EditorialReminder` mailable fills `contextName` alone, so the code stays.
OMP's 3.5 upgrade `I10962_UpdateEmailTemplateVariables` renames `pressName`
and its siblings only. OPS registers no `EDITORIAL_REMINDER`. Live-probed
2026-10-13, OJS (control) and OMP `main`, two runs each, on a scratch
context with French (Canada) primary and English second under "UI" and
"Forms", a manager assigned to one submission at the Submission stage, the
manager's own language unset: "Edit Template" showed both languages' bodies,
OMP's French body with `{$journalName}`, OJS's with `{$contextName}`. The
routine task's job for that context alone (`EditorialReminder`) mailed the
manager: OMP "Vous êtes présentement assigné-e à 1 soumissions dans
{$journalName} ( …/index.php/{press}/fr_CA )", subject "Tâches éditoriales
en attente pour {press name}"; OJS "… dans {journal name} ( … )". The job
sends in the context's primary language unless the editor's own languages
pick another the context offers (`EditorialReminder::getLocale()`); a French
editor on an English-primary press was not driven. OPS's "Manage Emails" has
no "Editorial Reminder". The same commit corrected lib/pkp
`locale/nb_NO/emails.po`, which named `{$journalName}` in seven texts: a
press or preprint server that stored them earlier is expected to print the
code the same way (not driven). This version, 2026-12-31: [td15](#fn-td15).
Issue report: [pkp-e2e#1047](https://github.com/pkp/e2e/issues/1047) ([docs/issues/U56-OMP3-press-french-editorial-reminder-journal-placeholder.md](../../../../docs/issues/U56-OMP3-press-french-editorial-reminder-journal-placeholder.md)).

<a id="fn-f-ops1"></a>
**f-ops1** — `ContextEmailVariable::descriptions()` uses
`emailTemplate.variable.context.contextAcronym`, defined in OJS's and OMP's
`locale/en/manager.po` and in no OPS or lib/pkp locale file; every other
placeholder description resolves in all three apps (checked across
`classes/mail`). Live-probed 2026-09-26: the raw key in the signature's and
in "Edit Template"'s "Insert Content" on a preprint server; the journal
reads "The journal's initials", the press "The press's initials".
Live-probed 2026-12-31 on `stable-3_5_0` (K3), OPS, every email's "Insert
Content": the raw key in 16 of the 18, all but "Password Reset Confirm" and
"Validate Email (Site)", which have no such row; in French the same key,
beside other rows the translation lacks. The other languages are read in the
locale files.
Issue report: [pkp-e2e#861](https://github.com/pkp/e2e/issues/861) ([docs/issues/U34-OPS2-preprint-server-initials-placeholder-raw-key.md](../../../../docs/issues/U34-OPS2-preprint-server-initials-placeholder-raw-key.md)).

<a id="fn-f-ops2"></a>
**f-ops2** — OPS `APP\mail\Repository::map()` lists
`DecisionAcceptNotifyAuthor` (`$groupIds` `[GROUP_REVIEW]`,
`supportsTemplates`), while OPS's `Repository::getDecisionTypes()` holds
Decline and RevertDecline only, and
`SettingsHandler::getEmailGroupFilters()` offers no "Review". Live-probed
2026-09-26: "Submission Accepted" opens a window with "Templates" and "Add
Template", is in none of the "Submission", "Production" and "Other" groups,
and is listed under "Sent From" › "Moderator"; a new submission's workflow
offers "Post the preprint" and "Decline Submission", no acceptance.
Live-probed 2026-12-31 on `stable-3_5_0` (K2), OPS: the same, on a declined,
a posted and an unsubmitted preprint too.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The "Emails" tab: the email setup form and its "Save" | Settings › Workflow › "Emails" (`{journal}/management/settings/workflow#emails`) | AFFM-085 |
| "Manage Emails": the page | the tab's "Add and edit templates" link (`{journal}/management/settings/manageEmails`) | VUE-021 |
| The search box | "Manage Emails" | AFFM-121 |
| The filters | "Manage Emails", "Filters" | AFFM-122 |
| "Reset All" | "Manage Emails" | AFFM-123 |
| An email's "Edit" and its window | "Manage Emails" › a row's "Edit" | AFFM-124, VUE-072 |
| "Add Template" | an email's window | AFFM-125 |
| "Edit Template" | an email's window › a row's "Edit", or a one-template email's "Edit" | AFFM-126, VUE-073 |
| "Reset" | an email's window, the edited default row | AFFM-127 |
| "Remove" | an email's window, an added row | AFFM-128 |
| Email templates API | `{journal}/api/v1/emailTemplates` (list, one, add, edit, delete, `restoreDefaults`) | API-019 |
| Emails (mailables) API | `{journal}/api/v1/mailables` (list, one) | API-027 |
| The email template's stored shape | `lib/pkp/schemas/emailTemplate.json` | SET-012 |
| The configuration file's email section | `config.inc.php` `[email]` | SET-053 |

## Reference — code anchors

- **Pages**: `lib/pkp/pages/management/ManagementHandler.php`
  (`workflow()`, `manageEmails()`, `getEmailGroupFilters()`,
  `getEmailFromFilters()`, `getEmailToFilters()`, `getEmailSetupForm()`,
  `getEmailTemplateForm()`); each app's
  `pages/management/SettingsHandler.php`;
  `lib/pkp/templates/management/workflow.tpl`, `manageEmails.tpl`.
- **Forms**: `lib/pkp/classes/components/forms/context/PKPEmailSetupForm.php`;
  OPS `classes/components/forms/context/EmailSetupForm.php`;
  `lib/pkp/classes/components/forms/emailTemplate/EmailTemplateForm.php`.
- **Vue**: `lib/ui-library/src/components/Container/ManageEmailsPage.vue`;
  `lib/ui-library/src/pages/manageEmails/EditMailableModal.vue`,
  `EditTemplateModal.vue`; `components/Search/Search.vue`,
  `components/Filter/Filter.vue`, `components/ListPanel/ListPanel.vue`,
  `components/Form/fields/FieldPreparedContent.vue`,
  `FieldPreparedContentInsertModal.vue`.
- **API**: `lib/pkp/api/v1/emailTemplates/PKPEmailTemplateController.php`;
  `lib/pkp/api/v1/mailables/PKPMailableController.php`.
- **Templates**: `lib/pkp/classes/emailTemplate/Repository.php`
  (`validate()`, `edit()`, `restoreDefaults()`), `DAO.php`
  (`getUniqueKey()`, `installAlternateEmailTemplates()`),
  `Collector.php`; `lib/pkp/schemas/emailTemplate.json`; each app's
  `registry/emailTemplates.xml`.
- **Emails (mailables)**: `lib/pkp/classes/mail/Repository.php`
  (`getMany()`, `isMailableEnabled()`, `summarizeMailable()`,
  `describeMailable()`, `map()`); each app's `classes/mail/Repository.php`;
  `lib/pkp/classes/mail/Mailable.php`, `traits/Configurable.php`,
  `variables/ContextEmailVariable.php`; `lib/pkp/classes/mail/mailables/`,
  OMP and OPS `classes/mail/mailables/`;
  `plugins/paymethod/manual/mailables/ManualPaymentNotify.php` (OJS, OMP).
- **Strings**: lib/pkp `locale/en/manager.po` (`manager.manageEmails*`,
  `manager.emails.*`, `manager.mailables.*`, `manager.setup.emailSignature*`,
  `manager.submissionAck.*`, `manager.setup.notifications.*`,
  `manager.setup.notifyAllAuthors*`, `manager.editorialStatistics*`,
  `manager.setup.emailBounceAddress*`), `emails.po` (template texts,
  mailable names); each app's `locale/en/manager.po` and `emails.po`; OPS
  `manager.preprintPosted*`.
