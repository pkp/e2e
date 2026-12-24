---
name: publish-schedule-and-versions
status: verified
---

# Publish, schedule & versions {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every step before this one prepared the submission. This feature is the
last mile: an editor takes a publication version live. On a journal that is
the **Schedule For Publication** flow, where the editor puts the article in
an issue: it goes live at once in an issue already published, or waits as
*scheduled* until its issue is published. On a press the **Publish** button
makes the catalog entry public. On a preprint server the **Post** button
posts the preprint. The same feature owns the way back (**Unpublish** /
**Unschedule**), the versions of a published work ("Create New Version",
numbered 1, 2, 3), and the status readout ("Status: Published") that every
role sees.

A preprint server says **Post**/**Unpost**/**Posted** where a journal says
Publish/Unpublish/Published: on its buttons, in its confirmation window
(titled "Post the preprint") and in the status of the version readers would
get. Some of its other texts keep "published" ⚠ [OPS5](#ops5). The press's
catalog flags and its catalog listing belong to
[Catalog management](U70-catalog-management.md); this spec owns only the
act of publishing. A journal's issues themselves, meaning creating,
ordering and publishing them, belong to [Issues](U50-issues.md); this spec
owns the choice of an issue for an article. The page the controls sit on,
with its status line and its list of versions, is
[→ the publication page frame](U24-workflow-screen-and-stage-access.md#publication-chrome).

## Actors & permissions

Who reaches the workflow screen at all is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
**May publish** below is one gate shared by every control in
this feature: the user is a Journal Manager, Editor, Production editor or
Site Administrator, assigned to the submission or not, and not an Editor
whose assignment limits them to recommendations.

The assignment decides, not the account's other roles. A manager or editor
assigned to the submission only as Section Editor (Series Editor,
Moderator) or Layout Editor gets none of these controls; an Editor
assignment beside the Layout Editor one brings them back. A manager who is
the submission's Author, and nothing else on it, finds no publication pages
in the editorial view at all (see
[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#author-manager),
its Rule 20c and [OPS6](U24-workflow-screen-and-stage-access.md#ops6)).

An assigned Section Editor or Guest Editor gets none of these controls,
even as a deciding editor ⚠ [A2](#a2). Neither does a preprint server's
Moderator, although the page a submitter ends on says "Once the moderator
has reviewed your submission, they will post your preprint or contact
you." An assistant role gets none of them either, however it is assigned
⚠ [A19](#a19). <sup>a</sup>

| Action | Who may — and when |
|--------|--------------------|
| **Publish** (journal: "Schedule For Publication", or "Publish" beside a published version, Rule 2; press: "Publish"; preprint server: "Post") | • may-publish roles: while the shown version is not published or scheduled ⚠ [A2](#a2)<br>• an Editor assigned to their own submission {OJS OMP}: may publish it like any other<br>• a manager who is also the preprint's Author {OPS}, and assigned to it as a manager too: has the "Post" button, but the confirmation window lists "You can not post your own preprint. It must be approved and posted by a moderator." as an unmet requirement (Rule 7)<br>• the submitting Author on a preprint server: never by default; they have no "Post" button. A screening plugin can allow them to post, but even then the author's workflow view offers no such button ⚠ [OPS3](#ops3) <sup>b</sup> |
| **Unschedule** | • may-publish roles: while the shown version's status is "Scheduled" <sup>c</sup> |
| **Unpublish** ("Unpost") | • may-publish roles: while the shown version's status is "Published" <sup>c</sup> |
| **Preview** | • may-publish roles: on a not-yet-published version once the submission is in Copyediting or Production (always, on a preprint server), and always on a scheduled version. This row is about the Preview among the publishing controls; the workflow window's own header has a separate one ([Workflow screen & stage access](U24-workflow-screen-and-stage-access.md), its Rule 6) <sup>d</sup> |
| **Create New Version** | • may-publish roles: a button beside "Unpublish" ("Unpost"), on the newest version only and only while that version is published <sup>e</sup> |
| **Choose or change the issue** {OJS} (the "Issue" page's "Assign to Issue" / "Change Issue"; the window "Select an issue to schedule for publication") | • the window that opens from the publish button: may-publish roles<br>• the "Issue" page's button and the window behind it: every role that is offered the page, until the version is published. The Author and a Copyeditor are not offered it<br>• "Save" in that window works for the Journal Manager, Site Administrator, Editor (one limited to recommendations included), Production editor, and a Section Editor, Guest Editor or Layout Editor whose assignment allows changes to the publication (see [Publication metadata](U40-publication-metadata.md)). It works for a manager assigned only as Layout Editor too, though the page's own "Save" is greyed out for them (next row)<br>• for a Section Editor, Guest Editor or Layout Editor whose assignment does not allow such changes, "Save" fails with "An unexpected error has occurred. Please reload the page and try again.": the window stays open, the issue is unchanged, and nothing names the missing permission. A Guest Editor's assignment does not allow them unless somebody ticks it <sup>f</sup> |
| **Fill the entry page** ("Issue" {OJS} / "Catalog Entry" {OMP} / "Preprint entry" {OPS}) | • the page opens for every editorial role with access to the Production stage, and is never offered to the Author<br>• its "Save" works for the Journal Manager, Site Administrator, Editor, Production editor and anyone whose assignment allows changes to the publication (see [Publication metadata](U40-publication-metadata.md))<br>• its "Save" is greyed out, though the boxes take text, for a Section Editor, Guest Editor {OJS} or Layout Editor {OJS OMP} whose assignment does not allow them, and for a manager assigned only as Layout Editor {OJS OMP} <sup>f</sup> |
| **Switch versions / read the status** | • every role that opens a Publication page, the Author included: "Status: {state}", "Version: {number}" and "All Versions" head each of them <sup>g</sup> |

## Fields & validation

Two surfaces carry fields. Everything else in this feature is buttons and
confirmation windows.

**"Select an issue to schedule for publication" {OJS}**: the side window a
journal opens on the way to publishing when the version has no issue yet
(Rule 3), and the one behind the "Issue" page's button (Rule 14). It holds
one field and a "Save" button. <sup>h</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Issue | It carries no required mark; what "Save" does without an issue is Rule 3c | Select. A blank line, then "--- Future Issues ---" over the journal's unpublished issues and "--- Back Issues ---" over its published ones, in no set order, each named as the issue is ("Vol. 1 No. 2 (2025)"); a heading with no issue under it is not listed. An "&" in an issue's title reads `&amp;` here; the confirmation window and the "Issue" page show it right. Opened with no issue chosen the select shows nothing chosen; opened from "Change Issue" it stands on the version's issue. <sup>h</sup> |

**The entry page: "Issue" {OJS} / "Catalog Entry" {OMP} / "Preprint entry"
{OPS}**: the page of the "Publication" menu ("Preprint" on a preprint
server) that holds where and when the version appears. It saves onto the
shown version. As on every Publication page, leaving it by the side menu
with an unsaved change asks nothing, and the change is gone on return and
after a reload (see [Publication metadata](U40-publication-metadata.md),
its Rule 10). <sup>j</sup>

Publishing with an unsaved change on a Publication page asks nothing
either: the confirmation window does not mention it, the saved text goes
public, and the typed text is gone. A future "Date Published" {OMP} or
"Date Posted" {OPS} typed and not saved is dropped the same way, so the
item goes public at once, dated today. "Create New Version" drops unsaved
text too, and neither version has it afterwards. Closing the confirmation
window keeps the typed text. <sup>j</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Issue {OJS} | No | A sentence and a button, not a select: the sentence says where the article stands and "Assign to Issue" or "Change Issue" opens the window above (Rule 14). The page opens and saves with no issue chosen. <sup>u</sup> |
| Section {OJS OPS} | Always has a value | Defaults to the submission's section. The select offers no empty choice, so it cannot be blanked, and carries no required mark. <sup>j</sup> |
| Series · Series Position {OMP} | No | What they do in the catalog is *Catalog management*'s. <sup>j</sup> |
| Categories | No | Shown only when the journal has categories. A subcategory reads "{parent} > {name}" on a journal and a press; on a preprint server it reads its own name alone, so two subcategories of one name cannot be told apart. <sup>j</sup> |
| Date Published {OJS OMP} / Date Posted {OPS} | No | Must be a date in the form YYYY-MM-DD; another form, or a day the calendar does not have ("2030-02-30"), is refused with "The date must be in the format YYYY-MM-DD, such as 2019-01-01.". On a journal the description reads "The publication date will be set automatically when the issue is published. Do not enter a publication date unless the article was previously published elsewhere and you need to backdate it."; on a preprint server "The posted date will be set automatically when the preprint is posted. Do not enter a posted date unless you need to backdate it."; a press's field has none. On a press or preprint server a FUTURE date entered here is what schedules the item (Rule 6); on a journal the issue alone decides (Rule 5). On a preprint server in French the label is a raw code ⚠ [A10](#a10). <sup>j</sup> |
| Cover Image | No | One picture per language of the submission. A picture whose file name's ending does not match the kind of picture it holds (a PNG named "cover.jpg") is refused when saved, and that language's earlier cover stays ⚠ [A13](#a13). Several covers in one "Save", and what happens to the earlier file, are under the table. <sup>j</sup> |
| Pages {OJS} | No | Free text, shown beside the article in its issue's table of contents; the article's own page does not show it. <sup>j</sup> |
| URL Path | No | "An optional path to use in the URL instead of the ID." A path another item of the journal uses is refused with "The URL path has already been used and can not be used again."; one used by another version of the same item, or in another journal, is accepted. A number is refused with "The URL path can not be a number.". A space, a slash, an accented letter or a leading dash is refused with "This may only contain letters, numbers, dashes, underscores and periods.", which does not say that a path cannot begin with a dash. <sup>j</sup> |

**A refused "Save".** A refused date or path gets its message at the box.
The page adds the notice "The form was not saved because 1 error(s) were
encountered. Please correct these errors and try again." and, at the foot,
"Please correct one error." with "Jump to next error". "Save" is greyed out
until a box is changed. <sup>j</sup>

**Covers in two languages.** When one "Save" carries a good new picture in
one language and a refused one in another, the page reads as if nothing was
saved. Yet the good picture has already replaced its language's earlier
cover, on a published article's or preprint's page too (a press's book page
goes on showing the earlier one). "Save" pressed again with the refused
picture put right is refused as well, with "The file you uploaded could not
be found. Please try to upload it again." at the good picture's box, until
that picture is chosen a second time. <sup>j</sup>

**The earlier cover's file.** "Remove" and "Save" deletes it, and a new
picture of the same type overwrites it. Replaced by a picture of another
type, it stays in the journal's public files. <sup>j</sup>

## Rules & state

1. **A version's states.** Every version is in exactly one of three states.
   Not yet published: the readout is **"Status: Unscheduled"** on the
   version readers would get (with nothing published, that is the newest
   version), worded **"Unposted"** on a preprint server, and
   **"Unpublished"** on any other version, in every app.
   **"Scheduled"**: accepted for publication and waiting (Rules 5, 6).
   **"Published"** ("Posted" on a preprint server, while the workflow
   window's header there still says "Published" ⚠ [OPS5](#ops5)). The
   readout heads every Publication page as "Status: {state}" with a colored
   dot, beside "Version: {number}" and the "All Versions" list
   ([→ the publication page frame](U24-workflow-screen-and-stage-access.md#publication-chrome)).
   An issue chosen and not yet scheduled changes nothing here: the readout
   stays "Unscheduled". <sup>g</sup>
2. **One flow, with an extra step on a journal.** The publish button sits
   at the top right of the Publication area for may-publish roles. It is
   labeled **"Schedule For Publication"** on a journal (it reads
   **"Publish"** only while another version of the article is published),
   **"Publish"** on a press, and **"Post"** on a preprint server. A press
   or preprint server goes straight to the confirmation window (Rule 4). A
   journal first asks for the issue when the version has none (Rule 3).
   Nothing stage-gates the button itself: a submission still in Submission
   or Review, or a declined one, already offers it, and the window refuses
   (Rule 7). Only Preview waits for Review to pass (Actors).
   The Production stage view shows an action button of its own,
   "Schedule For Publication" ("Post the preprint" on a preprint server),
   while Production is the active stage, to every editorial role who can
   open the stage, publish-excluded roles included. It publishes nothing:
   it leads to "Title & Abstract", where those roles find nothing to press
   ⚠ [A2](#a2). For a manager who is only the submission's Author it does
   nothing (Actors). That button stays once the submission is published or
   scheduled, although the page it leads to then has nothing left to
   schedule; on a preprint server it stands on a declined preprint too.
   <sup>k</sup>
3. **The issue is asked for once {OJS}.** Pressing the journal's publish
   button on a version with no issue opens "Select an issue to schedule
   for publication" (Fields). "Save" stores the issue on the version, the
   window closes by itself, and the confirmation window follows (Rule 4).
   On a version that already has an issue the button skips this window and
   opens the confirmation directly, whichever way the issue came: from
   here, from the "Issue" page (Rule 14), kept from an earlier publish
   (Rule 10) or copied with a new version (Rule 11). <sup>h</sup>
3a. **A chosen issue stays {OJS}.** The issue is stored by that "Save",
   not by the confirmation. Closing the confirmation window without
   confirming, or meeting its refusal (a submission still in Review, for
   one, Rule 7), leaves the article assigned to the issue: the "Issue" page
   reads "This has been assigned to {issue} but it has not been scheduled
   for publication.", and the next press goes straight to the confirmation.
   The issue comes off again with "Change Issue" (Rule 14): picking the
   blank line, or one of the two headings, and pressing "Save" leaves the
   article with no issue, and the publish button asks for one again.
   <sup>h</sup>
3b. **A new version's first publish {OJS}.** A version made with "Create
   New Version" carries the issue of the version it copies, so its publish
   button, reading "Publish" (Rule 2), opens the confirmation window
   directly, naming that issue. The window is still titled "Schedule For
   Publication". To put the version in another issue, change it on the
   "Issue" page first (Rule 14). <sup>h</sup>
3c. **A "Save" with no issue {OJS}.** Two cases differ: <sup>h</sup>
   - *"Issue" left untouched.* The window stays open with "The issue for
     this publication could not be found." under the field, the notice "The
     form was not saved because 1 error(s) were encountered. Please correct
     these errors and try again." and, at the foot, "Please correct one
     error.". "Save" is greyed out until "Issue" is changed.
   - *The blank line or a heading picked.* "Save" is accepted: the window
     closes, nothing says that no issue was chosen, no confirmation window
     follows, and nothing is published.
3d. **The window closed without choosing {OJS}.** Closed by its close
   button, the window goes and nothing else happens: no confirmation
   window, no message, the version as it was, and the publish button opens
   the window again. <sup>h</sup>
4. **The confirmation window.** The final window is titled "Schedule For
   Publication" on a journal and press, and "Post the preprint" on a
   preprint server. It shows, in order: an optional warning list ("The
   following issues were found, but will not prevent publishing", worded
   the same on a preprint server; its lines are named at the end of this
   rule), then either the confirmation text with a Publish/Post/Schedule
   For Publication button, or, when requirements are unmet, "The following
   requirements must be met before this can be published." ("…posted." on a
   preprint server) with the list and **no confirm button at all**. The
   warning list can stand over such a refusal too. The confirmation text
   opens "All publication requirements have been met." ("All requirements
   have been met." on a preprint server) and goes on with what the act will
   do: on a journal by the issue and the date (Rule 5), on a press "Are you
   sure you want to make this catalog entry public?", on a preprint server
   "Are you sure you want to post this?". It does not name the version.
   With the interface in French, the window on a press and a preprint
   server reads raw codes, and so does the heading of the warning list in
   every app ⚠ [A10](#a10). Confirming closes the window, and the head of
   the Publication area shows the new state with no page reload: the status
   and, in place of the publish button, "Unpublish" ("Unpost") with
   "Create New Version", or "Unschedule" (Rules 6, 8, 9). <sup>l</sup>

   On a preprint server a "Related Publication" line follows the
   confirmation text or the list of requirements. It reads "This preprint
   has not been published elsewhere." until "Relations", beside "All
   Versions", says that it was; then "This preprint has been published, but
   no DOI is available yet.", or, with a DOI given there, "This preprint
   has been published.", the word "published" linking to it. <sup>l</sup>

   In a stock install the warning list holds two lines, both about the
   contributors' ORCID iDs and both only while ORCID is enabled for the
   journal (see [ORCID integration](U04-orcid-integration.md)):
   "Unauthenticated ORCiDs for contributors detected." when a
   contributor's iD is unauthenticated, and "Duplicate ORCiDs for
   contributors detected." when a contributor holds the same iD as a
   verified contributor listed before them. Where that second contributor's
   own iD is unauthenticated, the duplicate line still stands alone. Listed
   the other way round, the unauthenticated one first, the same two get the
   unauthenticated line alone, and so do two contributors sharing one
   unauthenticated iD. Neither line stops anything: with the requirements
   met, the window still shows its all-met text and its button under the
   list, and confirming publishes the version. The warning
   is this window's alone; no notice repeats it once the window has
   closed. With ORCID off, or with every iD verified and no two alike,
   there is no list. <sup>l</sup>
5. **What the issue decides {OJS}.** An article is always published in an
   issue; there is no way to publish one without. The issue's own state
   gives the outcome: <sup>m</sup>

   | The version's issue | The window reads | Outcome on confirm |
   |---|---|---|
   | Not yet published | "This will be published when {issue} is published. Are you sure you want to schedule this for publication?", button "Schedule For Publication" | **Scheduled** <sup>m</sup> |
   | Published | "This will be published immediately in {issue}. Are you sure you want to publish this?", button "Publish" | Published at once into that issue <sup>m</sup> |
   | Either, with a "Date Published" of today or earlier already on the version | "This will be published immediately because the date of publication has been set to {date}. Are you sure you want to publish this?", button "Publish" | As the two rows above: the issue decides, so in an issue not yet published the version is only **Scheduled**, whatever the window says, and readers get "404 Not Found" <sup>m</sup> |

   A future "Date Published" schedules nothing on a journal: with a
   published issue the article is published at once, carrying that date.
   <sup>m</sup>
5a. **A scheduled article goes live with its issue {OJS}.** "Publish
   Issue" on the Issues page publishes every version scheduled in the
   issue, giving each the issue's publication date where it has none of its
   own. No clock is involved. Unpublishing the issue sets its articles back
   to "Scheduled"; deleting it empties the versions' issue and sets them
   back to not published (see [Issues](U50-issues.md)). The date the issue
   gave stays on the article in both cases, so the next confirmation window
   reads as the third row of Rule 5's table. An article assigned to the
   issue and never scheduled is not published with it, and loses the issue
   when it is deleted. <sup>ab</sup>
6. **Scheduling on a press or preprint server is by date.** There is no
   issue step. Publish/Post with the entry page's date field empty ("Date
   Published" on the press's Catalog Entry page, "Date Posted" on Preprint
   entry) publishes now and stamps today. With a FUTURE date saved there,
   it sets status "Scheduled" instead; a date typed and not saved counts
   for nothing (Fields). Neither window says so: the press's still promises
   to "make this catalog entry public" ⚠ [OMP1](#omp1), and the preprint
   server's still asks "…post this?" ⚠ [OPS1](#ops1). A scheduled press
   item is published by a once-daily background check when its date
   arrives. The check looks only at books with nothing published at that
   moment: a new version scheduled beside a published one is not picked up;
   once the published one is unpublished, it is. A preprint server has no
   such check, so a scheduled preprint waits forever unless someone
   unschedules and re-posts it ⚠ [OPS1](#ops1). <sup>n</sup>
6a. **The date of a scheduled item can still be changed {OMP OPS}.** The
   entry page saves it. Moving it to today or a past day publishes nothing
   by itself: a book stays "Scheduled" until the next daily check, which
   publishes it with the new date, and a preprint stays "Scheduled" for
   good. <sup>n</sup>
7. **What blocks publishing.** The requirements list (Rule 4) refuses:
   <sup>o</sup>
   - *A declined submission*, in every app: "A declined submission can not
     be published." / "…posted.".
   - *A submission that has not passed review* {OJS OMP}: "The submission
     must be in the Copyediting or Production stages before it can be
     published." One declined before Copyediting gets both sentences.
   - *An unpaid publication fee* {OJS}: "Publication Fee not paid. To
     schedule item for publication notify author to pay fee or waive fee."
     It counts once publication fees are fully in force: enabling payments
     and setting the fee is not enough, the chosen payment method must
     itself be completely set up, which is *Payments & APCs*'s territory.
   - *An issue deleted while the article's workflow stood open* {OJS}: "The
     publication must be assigned to an issue before it can be published."
     Once that window is closed, the next press asks for an issue. An issue
     deleted while the window "Select an issue to schedule for publication"
     is open is refused at its "Save", with the message of Rule 3c.
   - *A manager who is also the preprint's Author* {OPS}: the refusal
     quoted under Actors.

   On a journal the refusal comes one step late for a version without an
   issue: the publish button first asks for the issue, and keeps it
   (Rule 3a), before the no-button window appears. A contributor's
   unauthenticated or duplicated ORCID iD is not a requirement: the window
   warns about it and the publish goes through (Rule 4). <sup>o</sup>
8. **What publishing writes.** Going live stamps the publication date
   (today if the field was empty; a filled date is kept) and fills the
   empty copyright holder, copyright year and license from the journal's
   defaults. The reader page goes live at once. The submission itself moves
   to the dashboards' published lists (see
   [My Submissions](U22-my-submissions.md) and
   [Submissions dashboard](U23-submissions-dashboard.md)) with its first
   published version, whichever that is. A new version scheduled beside a
   published one moves nothing: the submission stays under "Published" for
   the manager and the Author, and the workflow window's header still says
   "Published". Only that version's own status and "All Versions" say
   "Scheduled". Scheduling performs none of the fills; they run when the
   item actually goes live. <sup>p</sup>
8a. **The Author loses the right to edit.** Publishing, and scheduling too,
   unticks "Allow this person to make changes to the publication…" on the
   Author's assignment. On a journal or press the box is unticked to begin
   with, so this takes something away only where somebody had ticked it; on
   a preprint server it is ticked. While any version is published or
   scheduled, "Save" is greyed out on the Author's publication pages, those
   of a later unpublished version included. The boxes still take text,
   which is gone after a reload. On a published version the page says "This
   version has been published and can not be edited." ("This version has
   been posted and can not be edited." on a preprint server). On a
   scheduled version, a later unpublished one or one taken back nothing
   says why. "Save" stays greyed out after "Unpublish" or "Unschedule",
   until the Journal Manager or an Editor ticks the permission again. A
   Section Editor who ticks it and presses "OK" finds the window still
   open, the box unticked again and no message (see
   [Stage participants](U35-stage-participants.md)). What the permission
   opens is in
   [Publication metadata](U40-publication-metadata.md#edit-gate).
   <sup>p2</sup>
9. **Unpublish and Unschedule are one act with two names.** "Unschedule"
   appears on a scheduled version, "Unpublish" ("Unpost") on a published
   one. Each opens a red confirmation dialog whose confirm button repeats
   the action name, beside "Cancel". On a journal or press the dialog asks
   "Are you sure you don't want this scheduled for publication?" / "Are you
   sure you don't want this to be published?"; on a preprint server "Are
   you sure you don't want this to be scheduled to be posted?" / "…don't
   want this to be posted?". Confirming sets the version back to Rule 1's
   unpublished readout: "Unscheduled" ("Unposted") on the version readers
   would get, "Unpublished" on any other. Everything else is KEPT: the
   publication date, the issue {OJS}, the version number, the
   filled copyright fields. <sup>q</sup>
9a. **Unpublishing one of several versions.** The reader page goes down
   only when no published version remains. Unpublishing a later version
   while an earlier one is published leaves the page live serving that
   earlier version. The other way round, "Unpublish" ("Unpost") on an
   earlier version, chosen from "All Versions", while a later one is
   published sets only that version back: it reads "Status: Unpublished"
   with "Preview" and "Publish" ("Post"), the later version stays
   "Published" ("Posted"), and the reader page stays live as the later
   version (see
   [Article landing page](U13-article-landing-page-and-reading.md), its
   Rule 7b). Its date line still opens with the earlier version's date
   ("2025-03-15 — Updated on 2026-12-24"), and it has no "Versions" list,
   one published version being left. <sup>q</sup>
10. **Publishing again re-decides from what was kept.** Because the date
    and issue survive (Rule 9), a re-publish behaves like a first publish
    with those values. On a journal the button opens the confirmation
    window directly (Rule 3). An item published once carries a date
    already past, so the window reads the past-date text of Rule 5's
    table, and the issue decides: in a published issue the article goes
    straight live again. A press's or preprint server's item goes straight
    live too. In every app it carries the ORIGINAL date. <sup>q</sup>
11. **Creating a new version.** "Create New Version" (Actors) opens a
    dialog of that title asking "Are you sure you want to create a new
    version?", with "Yes" and "No". "Yes" creates a new version copying the
    newest one: its metadata, contributors, references and
    files-for-readers (galleys on a journal or preprint server, publication
    formats with their chapters on a press), and on a journal its issue,
    with no publication date and not yet published. The panel then shows
    the new version's "Title & Abstract". For a submission published from
    Copyediting it shows the "Copyediting" stage page instead, where
    nothing says that a version was made; the status and the version number
    come back on opening a Publication page. "No" closes the dialog and
    changes nothing. Readers keep getting the published version until the
    new one is published. Yet the reader page's date line changes at once:
    under "Published" ("Posted" on a preprint server) it reads "{the day
    the page is read} — Updated on {the real date}", the same date twice
    for an item published that day ⚠ [A6](#a6). Signed out, the address the
    draft's "Preview" opens (the reader page's address with "/version/" and
    the version's internal number, not the "2" of "Version: 2") answers the
    plain "404 Not Found" page in every app. On a journal, a galley with a
    URL Path, typed after a version's address by its internal number (read
    from its link before the URL Path was set), is forwarded to the current
    version's address with that URL Path (see
    [Article landing page](U13-article-landing-page-and-reading.md#ojs14),
    its Rule 13). So while no published version has a galley with that URL
    Path, the draft's galley typed so answers "404 Not Found" even to the
    roles that may preview the draft (Actors row 4); the draft's preview
    links it by the URL Path, which opens. A version address naming a
    number the article has no version under (a mistyped one, another
    article's version) or letters alone answers "404 Not Found" too. On a
    journal or preprint server letters after a right number are ignored:
    the address opens that version, for whoever may read it. <sup>r</sup>
11a. **How a version is named.** By its number alone: "Version: 2" at the
    head of a Publication page, and "Version 2: {Unscheduled | Scheduled |
    the date it was published | Unpublished}" in "All Versions" ("Unposted"
    for "Unscheduled" on a preprint server), oldest first. The side menu
    names no version. A reader sees "{date} ({number})" in the reader
    page's "Versions" list, which is there once two versions are published.
    <sup>i</sup>
11b. **Creating a version by program.** Programs outside the apps can
    also create a version through the install's programming interface,
    the one the workflow's own screens use. The request must carry a
    version number, a whole number from 1, and the version keeps the number
    sent, one already used or one that skips ahead included. Sent twice,
    "All Versions" lists two lines "Version 2: Unpublished" with nothing to
    tell them apart. The Activity Log gets no line for a version made this
    way. The request may carry a cover image; no screen
    sends one ("Create New Version" sends another request, without a
    cover). A cover the app refuses should refuse the whole request,
    with no version created. Instead the program is told the request
    failed, yet the version is created, with a broken cover ⚠ [A12](#a12). A
    cover the app accepts should be stored with the new version; instead
    the program is told the request succeeded and the version is created
    without it ⚠ [A16](#a16). <sup>r2</sup>
11c. **Nothing to choose about a new version.** The dialog asks for no
    version to copy from (it is always the newest), no kind of version, no
    major or minor, and no reason for the change. <sup>i</sup>
11d. **One cover picture under two languages.** A cover image is saved
    per language of the submission. A program that names one uploaded
    picture under two languages, whether saving a version's cover or
    creating a version (Rule 11b), gets a server error, not a refusal. No screen
    sends one picture twice. On an English and French journal the failed
    request still replaces the English cover of a version that has covers,
    and leaves the French one. On a version without a cover none is saved,
    and the English copy lies unused in the journal's public files folder
    <sup>[f-a15](#fn-a15)</sup>. A new version is created all the same,
    with a broken cover ⚠ [A15](#a15).
11e. **No file goes into a version from the Production stage {OJS OMP}.**
    In the "Production Ready Files" list of the Production stage, a file's
    "More Actions" menu offers "Edit", "More Information" and "Delete" at
    most, whatever the type of file, and nothing that sends the file into a
    version. <sup>ad</sup>
12. **Numbering.** An item's versions count 1, 2, 3, one more than the
    version copied. A version is never renumbered, and no control deletes
    one: an unwanted new version stays, unpublished. While it does, no
    version offers "Create New Version" (Actors). A page left open from
    before still does: pressed on a page showing version 1 after someone
    else, or another tab, has made version 2, "Create New Version" makes a
    second "Version 2", and "All Versions" lists both. A double press on
    "Yes" makes only one. <sup>s</sup>
13. **What readers are told of a new version.** The reader page lists its
    date and number under "Versions" and reads "Updated on {date}" beside
    the first date. An older version's page opens with "This is an outdated
    version published on {its date}. Read the most recent version." and
    shows its own date alone. A preprint's page is headed with the
    version's number, "Preprint / Version 2" (see
    [Article landing page](U13-article-landing-page-and-reading.md)). No
    field of the workflow records what a version changed, and no reader
    page says it. <sup>t</sup>
14. **The "Issue" page's issue {OJS}.** The page opens with a sentence
    about the version's issue and, until the version is published, a
    button: <sup>u</sup>

    | The version | The sentence | The button |
    |---|---|---|
    | No issue, not published | "This has not been scheduled for publication in an issue." | "Assign to Issue" <sup>u</sup> |
    | An issue, not published | "This has been assigned to {issue} but it has not been scheduled for publication." | "Change Issue" <sup>u</sup> |
    | Scheduled | "Scheduled for publication in {issue}." | "Change Issue" <sup>u</sup> |
    | Published | "Published in {issue}." | none <sup>u</sup> |

    {issue} is a link to the issue's page on the journal's site, opened in
    the same tab; for an issue not yet published the manager gets its
    preview. <sup>u</sup>

    The button opens the window of Rule 3; "Save" there stores the issue
    at once, closes the window and changes the sentence, and no
    confirmation follows. The page's own "Save" is not needed for it.
    Choosing an issue here publishes and schedules nothing. <sup>u</sup>
14a. **An "Issue" page left open can show an old sentence {OJS}.** Three
    acts done while the page is open leave its sentence and button as they
    were until the page is opened again: <sup>u</sup>
    - *Taking the issue off here* (Rule 3a): the page still names the issue.
    - *Scheduling*: the head reads "Status: Scheduled", but the page still
      says "This has not been scheduled for publication in an issue." when
      the issue was picked on the way (Rule 3), or "This has been assigned
      to {issue} but it has not been scheduled for publication." when the
      article already had it.
    - *"Unschedule"*: the page still says "Scheduled for publication in
      {issue}.".

    Publishing into a published issue changes the sentence and fills "Date
    Published" at once, and "Unpublish" changes the sentence at once.
    <sup>u</sup>
14b. **A scheduled article's issue changed {OJS}.** The article stays
    "Scheduled", whatever is picked: <sup>u</sup>
    - *Another issue not yet published*: it waits for that one.
    - *An issue already published*: it does not go live. Readers get "404
      Not Found", and nothing releases it.
    - *No issue*: it does not go live either. The page reads "Scheduled for
      publication in ." with "Assign to Issue".

    No message warns of the last two; "Unschedule" and then the publish
    button put them right. <sup>u</sup>
14c. **"Save" on a page with an old sentence {OJS}.** The "Issue" page's own
    "Save" stores the issue its sentence shows, not the choice made since
    (Rule 14a), whatever else was changed on the page, and no message says
    so: <sup>u</sup>
    - *After the issue was taken off*: the article is back in that issue.
    - *After a scheduling whose issue was picked on the way*: the article is
      taken out of its issue. The head still reads "Status: Scheduled", but
      no issue will publish the article any more, and the page, opened
      again, reads as Rule 14b says for "No issue".
15. **A journal with no issues {OJS}.** With not a single issue created,
    "Select an issue to schedule for publication" offers the blank line
    alone, and "Save" stores nothing, untouched or with that line picked
    (Rule 3c). Nothing can be published or scheduled until an issue exists.
    <sup>h</sup>
16. **The stage stays.** Publishing, scheduling and unpublishing move the
    submission to no other stage: it stays in the stage it was published
    from, Copyediting or Production. What the workflow shows then is
    *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#done)*'s.
    <sup>v</sup>
17. **The awaiting-approval notice.** The Production page of a book that
    is in Production and has never been published shows the banner "Awaiting
    approval." with "The monograph will not be listed in the catalog until
    it has been published…". Publishing replaces it with two stacked
    notices: "Status / Submission published." and the catalog notice (which
    belongs to *Catalog management*). A journal's and a preprint server's
    workflow screens never show "Awaiting approval."; their Production page
    does show "Status / Submission published." after a publish.
    <sup>w</sup>
17a. **When the press's notices change {OMP}.** They are set anew at each
    publish, schedule and unpublish, by whether the book has a publication
    date then. So a future-dated schedule (Rule 6) brings the catalog
    notice before anything is public, and unpublishing does not bring
    "Awaiting approval." back. A date saved or emptied on "Catalog Entry"
    changes nothing by itself. A book still in Copyediting, published or
    not, shows "Status / The Production stage has not yet been initiated."
    on its Production page and neither notice. <sup>w</sup>

## Side effects

- **Nothing tells the Author on a journal or press.** Publishing or
  scheduling sends the Author no email and files nothing in their Tasks;
  they learn it from My Submissions, or, on a journal, from the
  announcement email of the issue if they receive it ([Issues](U50-issues.md)).
  Unpublishing and unscheduling are as silent, in every app. <sup>x</sup>
- **Email "A new version was created for "{title}""**: creating a version
  emails exactly the users with a stage assignment on the submission, the
  submitting author included ("…a new version of your submission,
  "{title}", was created."). The acting editor is among them only when they
  hold such an assignment themselves; a manager acting without one gets
  neither email nor notice. The template nevertheless presents itself as a
  notice to assigned editors ⚠ [A1](#a1). An assigned reviewer gets
  nothing. It comes from the journal's principal contact. Each recipient
  also gets a matching task notice ("A new version of a submission was
  created"). The email's one link opens the editorial dashboard: a Section
  Editor lands on the new version, the Author is refused with "The current
  role does not have access to this operation." The task notice takes both
  to the right page. <sup>y</sup>
- **Posted acknowledgements {OPS}**: posting emails the preprint's
  contributors (every listed contributor with an email address, account or
  not): "Preprint Posted Acknowledgement" for version 1, "New Version
  Posted Acknowledgement" for a later one. Every confirmed "Post" sends
  one, a repeated one too: a preprint scheduled, unscheduled, scheduled
  again and then posted brings each contributor "Preprint Posted
  Acknowledgement" three times, and version 1 posted again beside a posted
  version 2 sends the version 1 text. The first one's "Preprint URL" leads
  the contributor to the preprint's workflow on the editorial dashboard,
  not to its public page ⚠ [OPS6](#ops6). On a server set up before the two
  texts were corrected, both end with a raw code where the server's
  signature belongs ⚠ [OPS4](#ops4). The acknowledgement is governed by one
  Workflow › Emails setting (Settings below) and is sent even when the post
  only scheduled the preprint ⚠ [OPS2](#ops2). <sup>z</sup>
- **Activity log**: one line per act. "The submission was published." /
  "The submission was scheduled for publication." for a submission with one
  version; "A new version was published." / "A new version was scheduled
  for publication." where it has more; "The submission was
  unpublished." / "A version was removed from publication."; "A new version
  was created.", and with it, per copied file, a line for an upload nobody
  made ⚠ [A18](#a18). An unschedule logs the unpublish line
  (no unschedule wording exists). A preprint server words
  them with posted/unposted: "The submission was posted.", "The submission
  was scheduled to be posted.", "The submission was unposted.", "A new
  version was posted.", "A new version was scheduled to be posted.", "This
  version was unposted and is no longer publicly available.". On a
  journal, "Save" in "Select an issue to schedule for publication" adds
  "Submission metadata updated" before the publish line, and in every app a
  publish or schedule that makes the work's DOI adds one beside its own
  line (see [DOIs](U45-dois.md#doi-creation)). <sup>aa</sup>
- **Passed along to other features**: publishing marks DOIs for deposit or
  update (*DOIs*), deposits the work to verified contributors' ORCID
  records on a journal or preprint server whose "ORCID API" is a member one
  (scheduled counts as published for this; with a public one, or on a
  press, nothing is deposited, see
  [ORCID integration](U04-orcid-integration.md#omp1)), refreshes the search
  index, and on a press swaps the catalog availability records (*Catalog
  management*). <sup>ac</sup>

## Settings that modify behavior

- **Preprint Posted {OPS}**: Settings › Workflow › Emails, "Preprint
  Posted": "Send an email to all authors." / "Do not send an email."
  Sending is the default. When off, neither posted acknowledgement is
  sent, and posting then emails nobody. <sup>z</sup>
- **The journal's issues {OJS}**: which issues exist decides what "Issue"
  offers (Fields) and whether anything can be published at all (Rule 15);
  whether the chosen issue is published decides the outcome (Rule 5).
  Publication fees add their requirement (Rule 7) only once
  fully in force: payments on, a fee amount, and the chosen payment method
  itself completely set up. <sup>m</sup>
- **Enable ORCID functionality**: the journal's "ORCID" tab on Settings ›
  Users & Roles, or site-wide from Site Settings; off by default (see
  [ORCID integration](U04-orcid-integration.md)). On, the confirmation
  window warns about contributors' unauthenticated or duplicated iDs
  (Rule 4); off, it never does. The "ORCID API" chosen with it, a public or
  a member one, decides whether a publish is deposited (Side effects).
  <sup>l</sup> <sup>ac</sup>
- **No switch for the rest.** No setting makes a journal or press write to
  the Author about a publication. Nothing enables author self-posting on a
  preprint server (a plugin hook only; Actors). No setting turns
  scheduling itself on or off in any app. The new-version email has no
  switch either. The page behind its "Unsubscribe" link lists no row for
  it, and with every box ticked there the next new version emails the
  recipient again; the profile's notification settings hold no row for it.
  <sup>b</sup> <sup>y</sup>

## Cross-feature interactions

- [Publication metadata](U40-publication-metadata.md): owns the metadata
  pages, the edit locks that published/scheduled states impose, and the
  copyright fill's field-level story (its Rule 12). This spec owns the
  publishing acts that trigger them.
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)*:
  who opens the workflow screen and sees the Publication area at all, the
  frame the controls stand in, and what a published submission's stages
  show.
- [Issues](U50-issues.md): issues themselves. Publishing an issue is what
  releases articles scheduled into it (Rule 5a), and unpublishing an issue
  sets its articles back to "Scheduled".
- [Catalog management](U70-catalog-management.md): the press's Series and
  catalog flags, and the catalog listing. Its catalog notice replaces the
  awaiting-approval banner (Rule 17).
- [Article landing page](U13-article-landing-page-and-reading.md): the
  reader page's date line and "Versions" list (Rules 9a, 11, 13).
- [My Submissions](U22-my-submissions.md) /
  [Submissions dashboard](U23-submissions-dashboard.md): the list views a
  publish, schedule or unpublish moves a submission between.
- [ORCID integration](U04-orcid-integration.md): the verified and
  unauthenticated iDs the publish window warns about (Rule 4), and the
  on-publish deposit of a journal or preprint server.
- [Stage participants](U35-stage-participants.md): the Author's permission
  to change the publication, which a publish or schedule takes away
  (Rule 8a).
- [Payments & APCs](U52-payments-and-apcs.md): the publication fee whose
  unpaid state blocks a journal's publishing (Rule 7).
- [Submission wizard](U21-submission-wizard.md): the preprint server's
  post-submission texts that tell a submitter whether they can post.

## Canonical scenarios

Scenarios 2, 6, 7, 9, 10, 17, 18 and 21 run on the seeded journal with
ready accounts and scratch submissions, and so does scenario 8 on a press,
except for its Editor who is an Author. The others run on a scratch journal
with throwaway accounts, and on a preprint server every scenario does. The
mail catcher, the press's daily check and each scenario's seeding are in its
footnote.

1. **Publish a submission and see it live**

   Given: Journal Manager, on a scratch journal (on a journal, with one
   published issue), with an unpublished scratch submission in Production,
   given no issue yet on a journal, and its submitting Author; on a press
   also a second scratch book, in Copyediting.

   - **The Publication area**: open the submission's workflow, then its
     Publication area: the head reads "Status: Unscheduled" ("Unposted"
     on a preprint server) (Rule 1).
   - **The Production stage's banner** {OMP}: the Production stage view
     shows "Awaiting approval." with "The monograph will not be listed in
     the catalog until it has been published…" (Rule 17).
   - **A book in Copyediting** {OMP}: the second book's Production page
     shows "Status / The Production stage has not yet been initiated." and
     neither "Awaiting approval." nor the catalog notice (Rule 17a).
   - **"Select an issue to schedule for publication"** {OJS}: press
     "Schedule For Publication": the window opens with one field, "Issue",
     with nothing chosen, and a "Save" button (Rule 3; Fields).
   - **The window closed without choosing** {OJS}: close it with its close
     button: no confirmation window and no message follow, and the head
     still reads "Status: Unscheduled"; press "Schedule For Publication"
     again: the window opens again (Rule 3d).
   - **An untouched "Save"** {OJS}: press "Save" before choosing anything:
     the window stays open with "The issue for this publication could not be
     found." under the field, the notice "The form was not saved because 1
     error(s) were encountered. Please correct these errors and try again."
     and, at the foot, "Please correct one error."; "Save" is greyed out
     (Rule 3c).
   - **The issue chosen** {OJS}: pick the published issue in "Issue":
     "Save" can be pressed again; press it: the window closes by itself and
     the confirmation window follows (Rules 3, 3c).
   - **The confirmation window**: on a press or preprint server the
     publish button opens it directly (Rule 2). It is titled "Schedule For
     Publication" ("Post the preprint" on a preprint server) and states "All
     publication requirements have been met." ("All requirements have been
     met." on a preprint server), then, on a journal, "This will be
     published immediately in {issue}. Are you sure you want to publish
     this?", on a press "Are you sure you want to make this catalog entry
     public?", on a preprint server "Are you sure you want to post this?"
     (Rules 4, 5). Press its "Publish" ("Post") button.
   - **Published**: the window closes and, with no page reload, the head
     reads "Status: Published" ("Posted") with "Unpublish" ("Unpost") and
     "Create New Version" in place of the publish button; signed out, the
     reader page, {journal address}/article/view/{number}
     ("catalog/book/", "preprint/view/"; {number} is the submission's
     number), opens showing its title (Rules 4, 8).
   - **The entry page**: open "Issue" ("Catalog Entry"; "Preprint entry"):
     "Date Published" ("Date Posted") now reads today's date (Rule 8). On a
     journal the page opens with "Published in {issue}." and no button; press
     the issue's name: the issue's page on the journal's site opens in the
     same tab (Rule 14).
   - **The notices** {OMP}: the Production stage view no longer shows
     "Awaiting approval."; in its place stand two stacked notices,
     "Status / Submission published." and, below it, the catalog notice,
     whose wording belongs to *Catalog management* (Rule 17).
   - **The Activity Log**: the workflow's Activity Log shows "The
     submission was published." ("…posted." on a preprint server), and on a
     journal also "Submission metadata updated", from the "Save" in the issue
     window (Side effects).
   - **The Author's side** {OJS OMP}: no email about the publication
     reaches the Author in the mail catcher, and their Tasks hold nothing
     about it (Side effects). What a preprint server sends is scenario 15's.
   - **Control**: before the confirmation, signed out, that address answered
     "404 Not Found" (Rule 8); and the same Author does get an email and a
     task notice when a new version is created, as scenario 4 reads (Side
     effects). <sup>s1</sup>

2. **A declined submission cannot be published**

   Given: Journal Manager, with a scratch submission declined before it
   reached Copyediting (on a preprint server, a declined preprint), given
   no issue on a journal.

   - **The issue asked first** {OJS}: press "Schedule For Publication":
     "Select an issue to schedule for publication" opens; pick the published
     issue and press "Save": the window closes and the confirmation window
     follows (Rules 3, 7).
   - **The window**: a press or preprint server opens it directly
     (Rule 7). Either way it lists "A declined submission can not be
     published." under "The following requirements must be met before
     this can be published." (both "…posted." on a preprint server), on a
     journal and a press with "The submission must be in the Copyediting or
     Production stages before it can be published." as well, and no confirm
     button is offered (Rules 4, 7).
   - **Close**: the version is neither published nor scheduled: the head
     still reads "Status: Unscheduled" ("Unposted") (Rule 1).
   - **Control**: scenario 1's undeclined submission reaches "All
     publication requirements have been met." and its confirm button
     (Rule 4). <sup>s2</sup>

3. **Unpublish**

   Given: Journal Manager, on a published scratch submission, as scenario
   1 leaves it, with its submitting Author, and on a second scratch
   submission with two published versions, version 1 dated 2025-03-15 and
   version 2 published later.

   - **"Unpublish"**: the Publication area offers "Unpublish"
     ("Unpost" on a preprint server); press it: the red dialog asks "Are
     you sure you don't want this to be published?" ("…to be posted?"),
     with a confirm button of the same name as the action beside "Cancel";
     confirm: the head reads "Status: Unscheduled" ("Unposted"), and, signed
     out, the reader page answers "404 Not Found" (Rules 9, 9a).
   - **The Activity Log**: adds "The submission was unpublished." ("The
     submission was unposted." on a preprint server) (Side effects).
   - **The Author's side**: no email about it reaches the Author, and
     their Tasks gain nothing (Side effects).
   - **The earlier of two published versions**: on the second
     submission, choose version 1 in "All Versions", press "Unpublish"
     ("Unpost") and confirm: that version alone reads "Status:
     Unpublished", offering "Preview" and "Publish" ("Post"); version 2
     still reads "Status: Published" ("Posted"); and, signed out, the reader
     page stays live as version 2 and has no "Versions" list (Rule 9a).
   - **Control**: before the unpublish the first submission's reader page
     was live, and the second's listed both versions under "Versions"
     (Rules 8, 11a). <sup>s3</sup>

4. **Create a new version**

   Given: Journal Manager, on a scratch journal, with a scratch submission
   published before today (on a journal, in the published issue) that has,
   besides its submitting Author, an assigned Section Editor and an
   assigned reviewer {OJS OMP}, the manager holding no stage assignment
   on it; a second published scratch submission; and a Reader.

   - **"Create New Version"**: press it beside "Unpublish" ("Unpost"): a
     dialog of that title asks "Are you sure you want to create a new
     version?" with "Yes" and "No", and asks for nothing else: no version to
     copy from, no kind of version, no major or minor, no reason (Rules 11,
     11c).
   - **"No"**: press it: the dialog closes, and "All Versions" still lists
     one version (Rule 11).
   - **"Yes"**: press "Create New Version" again, then "Yes": the new
     version's "Title & Abstract" shows, headed "Status: Unpublished" and
     "Version: 2", with the copied title; "All Versions" lists "Version 1:
     {its date}" and "Version 2: Unpublished"; the entry page's "Date
     Published" ("Date Posted") is empty, and on a journal it names the same
     issue (Rules 11, 11a).
   - **The reader page**: Journal Manager: on the new version's "Title &
     Abstract" type " (revised)" at the end of "Title" and save. Reader: the
     page still serves the OLD version, its title without " (revised)", and
     it has no "Versions" list (Rules 11, 11a); its date line is left
     unjudged ⚠ [A6](#a6).
   - **The draft by address**: Journal Manager: on the new version, press
     the "Preview" among its publishing controls (Actors row 4): it opens
     the reader page's address with "/version/" and the draft's
     internal number, not the "2" of "Version: 2" (Rule 11). Signed out:
     that address answers the plain "404 Not Found" page (Rule 11).
   - **Letters after the number** {OJS OPS}: Journal Manager: open the same
     address with "abc" typed right after the draft's number: it opens the
     draft, its title ending in " (revised)" (Rule 11).
   - **A version address naming no version**: Reader: the same
     address with "999999" in place of the draft's number, the same
     address with "abc" in place of it, and the second submission's
     reader page address with "/version/" and this draft's number each
     answer the plain "404 Not Found" page (Rule 11).
   - **The new version's publish button** {OJS}: on version 2 it reads
     "Publish" (Rule 2); press it: no issue is asked for, and the
     confirmation window opens, still titled "Schedule For Publication",
     with "This will be published immediately in {issue}. Are you sure you
     want to publish this?"; close it without confirming: version 2 still
     reads "Status: Unpublished" (Rules 3b, 5).
   - **The emails and notices**: the submitting Author and the assigned
     Section Editor get the email "A new version was created for
     "{title}"", sent from the journal's principal contact, and the task
     notice "A new version of a submission was created" ⚠ [A1](#a1); the
     assigned reviewer {OJS OMP} and the manager, acting without a stage
     assignment, get neither: no such email reaches them in the mail
     catcher, and their Tasks hold no such notice (Side effects).
   - **Where they lead**: the Section Editor follows the email's link and
     lands on the new version; the Author presses the notice under Tasks:
     the submission opens on the new version (Side effects).
   - **The Activity Log**: adds "A new version was created." (Side
     effects); the upload lines beside it are left unjudged ⚠ [A18](#a18).
   - **Control**: before the new version, "All Versions" listed the one
     published version (Actors row 8; Rule 11a). <sup>s4</sup>

5. **Publish the new version**

   Given: Journal Manager and the submitting Author, on a scratch
   submission published on 2025-03-15 (on a journal, in the published
   issue) to which "Create New Version" has added an unpublished version 2,
   whose title was then given " (revised)" at its end.

   - **Nowhere to say what changed**: version 2's entry page ("Issue",
     "Catalog Entry" or "Preprint entry") has no field for what the version
     changes (Rule 13).
   - **Publish**: press the publish button ("Publish"; "Post" on a preprint
     server): the confirmation window opens directly; confirm: the head reads
     "Status: Published" ("Posted"), and "Create New Version" is offered on
     version 2 and not on version 1 (Rules 4, 8; Actors row 5).
   - **The reader page**: signed out, it now shows the title ending in
     " (revised)"; its date line reads "{version 1's date} — Updated on
     {today}", and its "Versions" list reads "{today} (2)" and "{version 1's
     date} (1)"; a preprint's page is headed "Preprint / Version 2"
     (Rules 11, 11a, 13).
   - **The older version's page**: open version 1 from that list
     ([Article landing page](U13-article-landing-page-and-reading.md)): it
     opens with "This is an outdated version published on {version 1's date}.
     Read the most recent version." and shows that date alone (Rule 13).
   - **The Activity Log**: adds "A new version was published." ("…posted."
     on a preprint server) (Side effects).
   - **The Author's side**: on a journal or press no email about it
     arrives and their Tasks gain nothing; on a preprint server they receive
     "New Version Posted Acknowledgement" (Side effects).
   - **Unpublish the new version**: press "Unpublish" ("Unpost") on it
     and confirm: it reads "Status: Unpublished"; the reader page stays live,
     its title without " (revised)" again and with no "Versions" list
     (Rules 9, 9a, 11a); the Activity Log adds "A version was removed from
     publication." ("This version was unposted and is no longer publicly
     available." on a preprint server) (Side effects).
   - **Control**: before the publish, the reader page showed the title
     without " (revised)" and no "Versions" list (Rules 11, 11a).
     <sup>s5</sup>

6. **Versions count 1, 2, 3**

   Given: Journal Manager, with a scratch submission whose one version is
   published (on a journal, in the published issue).

   - **Version 2**: press "Create New Version" and "Yes": the head reads
     "Version: 2" and "All Versions" adds "Version 2: Unpublished"; press the
     publish button and confirm: the entry becomes "Version 2: {today}"
     (Rules 11, 11a, 12).
   - **Version 3**: press "Create New Version" on version 2, then "Yes":
     the head reads "Version: 3", and "All Versions" lists, oldest first,
     "Version 1: {its date}", "Version 2: {today}" and "Version 3:
     Unpublished" (Rules 11a, 12).
   - **No further version while one waits**: choose version 2, then version
     1, in "All Versions": each is still published, and neither they nor
     version 3 offer "Create New Version" (Rule 12; Actors row 5).
   - **An earlier number kept**: choose version 2, press "Unpublish"
     ("Unpost") and confirm: "All Versions" still counts 1, 2, 3, the second
     now "Version 2: Unpublished" (Rules 9, 12).
   - **Control**: before the first "Create New Version", "All Versions"
     listed the one published version, which offered the button (Actors
     rows 5, 8). <sup>s6</sup>

7. **The version list and the author's view**

   Given: Author, with the Author's own scratch submission carrying two
   versions, version 1 published and version 2 not; and the Journal Manager.

   - **The tracking view**: open the submission from My Submissions: each
     Publication page is headed "Status: {state}", "Version: {number}" and
     "All Versions", which lists both versions (Actors row 8; Rules 1, 11a).
   - **The controls**: no publish, unpublish or "Create New Version"
     control appears anywhere (Actors).
   - **The published version**: choose version 1 in "All Versions": the
     page says "This version has been published and can not be edited."
     ("…posted and can not be edited." on a preprint server), and "Save" is
     greyed out (Rule 8a).
   - **The later version**: choose version 2: "Save" is greyed out there too
     (Rule 8a).
   - **After "Unpublish"**: the Journal Manager unpublishes version 1. The
     Author opens "Title & Abstract" of version 2 again: "Save" is still
     greyed out (Rule 8a).
   - **The permission given back**: the Journal Manager ticks "Allow this
     person to make changes to the publication…" on the Author's assignment
     and presses "OK" (a
     [Stage participants](U35-stage-participants.md) act). The Author opens
     "Title & Abstract" of version 2, types " (mine)" at the end of "Title"
     and presses "Save": the title is still there after a reload (Rule 8a).
   - **Control**: before the unpublish, the Journal Manager, opening the same
     submission, was offered the publish button on version 2 and "Unpublish"
     ("Unpost") on version 1 (Actors rows 1, 3). <sup>s7</sup>

8. **Roles without the controls** {OJS OMP}

   Given: a Section Editor (Series Editor on a press) and an Editor, each
   assigned with the limit to recommendations, the Section Editor's
   assignment allowing changes to the publication, and an assigned
   Assistant, with an unpublished scratch submission in Production and a
   published one, all three assigned to both; on a journal also a Copyeditor
   assigned to the unpublished one; and an Editor assigned to a submission
   in Production of which they are also the Author.

   - **The Publication area**: each of the three opens the Publication area
     of both submissions: the publication pages are there; the publish button
     on the unpublished one, and "Unpublish" and "Create New Version" on the
     published one, are not (Actors; for the Assistant ⚠ [A19](#a19)).
   - **The Production stage's button**: the unpublished submission's
     Production stage view still shows each of them a "Schedule For
     Publication" button; pressing it only leads to "Title & Abstract", where
     nothing more is offered (Rule 2).
   - **The Section Editor chooses the issue** {OJS}: on the unpublished
     submission's "Issue" page press "Assign to Issue", pick the published
     issue and press "Save": the page now reads "This has been assigned to
     {issue} but it has not been scheduled for publication." (Actors row 6;
     Rule 14).
   - **The Copyeditor** {OJS}: opens the unpublished submission: the side
     menu offers no "Issue" page (Actors row 6).
   - **An Editor's own submission**: the Editor who is its Author presses
     the publish button (on a journal, picks the published issue and presses
     "Save"): the confirmation window lists no unmet requirement; confirm:
     the head reads "Status: Published" (Actors row 1).
   - **Control**: the Journal Manager is offered the publish button on the
     unpublished submission, and "Unpublish" and "Create New Version" on the
     published one (Actors rows 1, 3, 5). <sup>s8</sup>

   A preprint server has no Assistant, and its Moderator, assigned as a
   deciding editor, lacks the controls by a defect ⚠ [A2](#a2), so it
   runs no such scenario.

9. **Unschedule**

   Given: Journal Manager, on a version scheduled as in scenario 11 on a
   journal, as in scenario 14 on a press and as in scenario 15 on a preprint
   server.

   - **"Unschedule"**: the buttons offered are "Preview" and "Unschedule";
     press "Unschedule": the red dialog asks "Are you sure you don't want
     this scheduled for publication?" ("Are you sure you don't want this to
     be scheduled to be posted?" on a preprint server); confirm: the head is
     back to "Status: Unscheduled" ("Unposted") (Rule 9; Actors rows 2, 4).
   - **The Activity Log**: adds the unpublish line, "The submission was
     unpublished." ("The submission was unposted." on a preprint server)
     (Side effects).
   - **Control**: on a published version the same place offers
     "Unpublish" ("Unpost") instead (Rule 9; scenario 3). <sup>s9</sup>

10. **Republish with what was kept**

    Given: Journal Manager, on an item published on 2025-03-15 (on a
    journal, in the published issue); on a journal also a second article in
    Production with no issue.

    - **Unpublish**: press "Unpublish" ("Unpost" on a preprint server)
      and confirm (Rule 9).
    - **The entry page**: "Date Published" ("Date Posted") still reads
      "2025-03-15", and on a journal the page reads "This has been assigned
      to {issue} but it has not been scheduled for publication." (Rules 9,
      14).
    - **A date in another form**: type "2030/01/01" into "Date Published"
      ("Date Posted") and save: it is refused with "The date must be in the
      format YYYY-MM-DD, such as 2019-01-01."; open "Title & Abstract" and
      then the entry page again: the kept date stands (Fields).
    - **The publish button again**: press it: the confirmation window opens
      directly, in every app. On a journal it reads "This will be published
      immediately because the date of publication has been set to {date}. Are
      you sure you want to publish this?" with a "Publish" button (Rules 3,
      5, 10). Confirm: the head reads "Status: Published" ("Posted") at once,
      the reader page is live again, and the entry page still reads
      "2025-03-15" (Rule 10).
    - **Control**: scenario 1's first publish stamped today (Rule 8);
      on a journal, the second article's "Schedule For Publication" asks for
      the issue first (Rule 3). <sup>s10</sup>

11. **Schedule into a future issue** {OJS}

    Given: Journal Manager, on a scratch journal with a future issue AND
    at least one published issue, with a scratch submission in
    Production that has no issue, and its submitting Author.

    - **The "Issue" page**: it opens with "This has not been scheduled for
      publication in an issue." and "Assign to Issue"; type "11-22" in
      "Pages" and save; press "Assign to Issue": "Select an issue to
      schedule for publication" opens; pick the future issue and press
      "Save": the window closes, no confirmation window follows, the
      sentence becomes "This has been assigned to {issue} but it has not been
      scheduled for publication." with "Change Issue", and the head still
      reads "Status: Unscheduled" (Rules 1, 14; Fields).
    - **"Schedule For Publication"**: press it: the confirmation window
      opens directly and reads "This will be published when {issue} is
      published. Are you sure you want to schedule this for publication?"
      with a "Schedule For Publication" button; press that: the head reads
      "Status: Scheduled" with "Unschedule", signed out the reader page
      answers "404 Not Found", and the Journal Manager's Dashboard view
      "Scheduled for publication" lists it (Rules 3, 4, 5).
    - **The "Issue" page once scheduled**: open "Title & Abstract" and then
      "Issue" again: the page reads "Scheduled for publication in {issue}."
      with "Change Issue" (Rules 14, 14a), and "Date Published" is still
      empty (Rule 8).
    - **Nothing sent**: no email arrives for the Author, and their Tasks
      hold no notice about it (Side effects).
    - **The Activity Log**: adds "The submission was scheduled for
      publication." (Side effects).
    - **Control**: scenario 1's publish into a published issue went live at
      once and stamped the date (Rules 5, 8). <sup>s11</sup>

12. **An article is published in an issue, and goes live with it** {OJS}

    Given: Journal Manager, on scenario 11's scratch journal with its
    article scheduled in the first of two future issues, and four further
    scratch submissions: two in Production with no issue, one scheduled in
    the first future issue too, and one published in the published issue,
    with its submitting Author, to which "Create New Version" has added an
    unpublished version 2.

    - **No way round the issue**: on the first submission without an issue,
      press "Schedule For Publication": the window holds the "Issue" field
      and "Save" alone, and the list offers a blank line, "--- Future Issues
      ---" over the two future issues and "--- Back Issues ---" over the
      published one: no choice publishes without an issue (Rule 5; Fields).
      Pick the first future issue, press "Save", and close the confirmation
      window without confirming: the head still reads "Status: Unscheduled",
      and the "Issue" page "This has been assigned to {issue} but it has not
      been scheduled for publication." (Rule 3a).
    - **A new version scheduled beside a published one**: on version 2, press
      "Change Issue" on the "Issue" page, pick the first future issue and
      press "Save"; press "Publish" and confirm: version 2 reads "Status:
      Scheduled" and "All Versions" lists "Version 2: Scheduled", while the
      workflow window's header still says "Published", the submission stays
      under "Published" for the Journal Manager and the Author, and the reader
      page still serves version 1 (Rules 3b, 8, 11a).
    - **Moved to another future issue**: on the other article scheduled in
      the first future issue, press "Change Issue", pick the second future
      issue and press "Save": the page reads "Scheduled for publication in
      {second issue}." and the head still "Status: Scheduled" (Rules 14,
      14b).
    - **"Publish Issue"**: on Issues › Future Issues, publish the first issue
      (an [Issues](U50-issues.md) act): scenario 11's article and version 2
      read "Status: Published" and their reader pages are live, the article's
      "Date Published" now holding the issue's publication date; the article
      moved to the second issue still reads "Status: Scheduled", and the one
      assigned and never scheduled "Status: Unscheduled" (Rules 5a, 14b).
    - **"Pages"**: signed out, the first issue's table of contents shows
      "11-22" beside scenario 11's article; the article's own page does not
      show it (Fields).
    - **The second issue published**: publish it the same way: the article
      moved to it reads "Status: Published" (Rules 5a, 14b).
    - **No future issue left**: on the second submission without an issue,
      press "Schedule For Publication": the list has "--- Back Issues ---"
      and no "--- Future Issues ---" (Fields); close the window.
    - **"Unpublish Issue"**: unpublish the first issue: scenario 11's article
      is back to "Status: Scheduled", its reader page answers "404 Not
      Found", and "Date Published" keeps its date (Rule 5a).
    - **The issue deleted**: delete that issue: the article reads "Status:
      Unscheduled", its "Issue" page "This has not been scheduled for
      publication in an issue.", and "Date Published" keeps its date; the
      article assigned and never scheduled has lost the issue too (Rules 5a,
      14).
    - **Control**: before "Publish Issue", scenario 11's article answered
      "404 Not Found" to a signed-out visitor (Rule 5). <sup>s12</sup>

13. **No issue, nothing published** {OJS}

    Given: Journal Manager, on a scratch journal whose one issue, not yet
    published, is assigned to a scratch submission in Production.

    - **The issue deleted under an open workflow**: open the submission's
      workflow; in a second browser tab delete the issue on Issues › Future
      Issues (an [Issues](U50-issues.md) act); back in the first tab press
      "Schedule For Publication": the confirmation window lists "The
      publication must be assigned to an issue before it can be published."
      under "The following requirements must be met before this can be
      published.", with no confirm button (Rules 4, 7); close it.
    - **The workflow opened again**: close the workflow, open it again and
      press "Schedule For Publication": "Select an issue to schedule for
      publication" opens, and "Issue" offers the blank line alone, with
      neither "--- Future Issues ---" nor "--- Back Issues ---" (Rules 7, 15;
      Fields).
    - **An untouched "Save"**: press it: the window stays open with "The
      issue for this publication could not be found." under the field
      (Rules 3c, 15); close the window: the head reads "Status:
      Unscheduled", and signed out the reader page answers "404 Not Found"
      (Rules 3d, 8).
    - **Control**: on scenario 12's journal, which has issues, the same
      window lists them (Fields). <sup>s13</sup>

14. **A future date schedules the book** {OMP}

    Given: Press Manager, on a scratch press, with a scratch submission
    in Production and its submitting Author, and a second, published book to
    which "Create New Version" has added an unpublished version 2.

    - **Catalog Entry**: set "Date Published" to "2030-01-01" and save
      (Rule 6): the Production page still shows "Awaiting approval."
      (Rule 17a).
    - **"Publish"**: press it: the confirmation still reads "…make this
      catalog entry public?" ⚠ [OMP1](#omp1); confirm: the head reads
      "Status: Scheduled", signed out the catalog page answers "404 Not
      Found", and the offered controls become "Preview" and "Unschedule"
      (Rule 6).
    - **Nothing stamped or sent**: "Date Published" still reads
      "2030-01-01" (Rule 8); no email arrives for the Author, and their
      Tasks hold no notice about it (Side effects).
    - **A new version scheduled beside a published one**: on the second
      book's version 2, save "2030-01-01" as "Date Published", press
      "Publish" and confirm: version 2 reads "Status: Scheduled" and "All
      Versions" lists "Version 2: Scheduled", while the workflow window's
      header still says "Published" and the book stays under "Published" for
      the Press Manager and its Author (Rule 8). Save today's date as version
      2's "Date Published": it still reads "Status: Scheduled" (Rule 6a).
    - **The daily check, first run**: it leaves the first book, dated
      2030-01-01, at "Status: Scheduled", and passes over the second book's
      version 2, which stands beside a published version (Rule 6).
    - **The date moved**: on the first book's "Catalog Entry" save today's
      date: the head still reads "Status: Scheduled" (Rule 6a). On the second
      book unpublish version 1.
    - **The daily check, second run**: the first book reads "Status:
      Published", its catalog page is live and "Date Published" reads the
      date saved; the second book's version 2 reads "Status: Published"
      (Rules 6, 6a).
    - **Control**: scenario 1's publish with the date empty stamped today
      and went live at once (Rule 6). <sup>s14</sup>

15. **Post the preprint** {OPS}

    Given: Preprint Server Manager, on a scratch server at the default
    "Send an email to all authors.", with a submitted preprint whose
    contributor list holds, besides the submitting Author, a contributor
    without an account, and a second submitted preprint, with its Author and
    with "2030-01-01" saved as "Date Posted" on Preprint entry; and a second
    scratch server set to "Do not send an email.", with a submitted preprint.

    - **The "Related Publication" line**: press "Post": the "Post the
      preprint" window ends with "Related Publication" and "This preprint has
      not been published elsewhere."; close it. In "Relations", beside "All
      Versions", choose that the preprint has been published elsewhere, leave
      the DOI empty and save; press "Post": the line reads "This preprint has
      been published, but no DOI is available yet."; close it. Type
      "https://doi.org/10.1234/example" as the DOI in "Relations" and save;
      press "Post": the line reads "This preprint has been published.", the
      word "published" linking to that address (Rule 4).
    - **"Post"**: the same window reads "All requirements have been met."
      and "Are you sure you want to post this?"; confirm: the head reads
      "Status: Posted" and the preprint page is live (Rules 4, 8).
    - **The acknowledgement**: the Author and the contributor without an
      account each receive "Preprint Posted Acknowledgement" (Side effects);
      its "Preprint URL" is not followed ⚠ [OPS6](#ops6).
    - **The future-date leg**: on the second preprint, press "Post": the
      window still asks "…post this?"; confirm: the head reads "Status:
      Scheduled" with "Unschedule", and signed out the preprint page answers
      "404 Not Found" (Rule 6); how long it waits is left unjudged ⚠
      [OPS1](#ops1). The Author is sent "Preprint Posted Acknowledgement"
      all the same ⚠ [OPS2](#ops2).
    - **The date moved, and "Post" again**: on Preprint entry save today's
      date: the head still reads "Status: Scheduled" (Rule 6a). Press
      "Unschedule" and confirm, then "Post" and confirm: the head reads
      "Status: Posted", the preprint page is live, and the Author receives a
      second "Preprint Posted Acknowledgement" (Rules 6, 9; Side effects).
    - **A new version scheduled beside a posted one**: on the first preprint
      press "Create New Version" and "Yes", save "2030-01-01" as version 2's
      "Date Posted", press "Post" and confirm: version 2 reads "Status:
      Scheduled" and "All Versions" lists "Version 2: Scheduled", while the
      preprint stays among the posted ones, in the list named "Published" ⚠
      [OPS5](#ops5), for the manager and the Author, and its page still serves
      version 1 (Rule 8).
    - **"Do not send an email."**: on the second server, post its
      preprint: the head reads "Status: Posted", and no email reaches any
      contributor (Settings).
    - **Control**: the first server's "Post" above delivered the
      acknowledgement (Side effects; Settings). <sup>s15</sup>

16. **The author cannot post** {OPS}

    Given: Author, on a scratch server at its defaults, submitting a
    preprint of their own through the wizard; the server's Preprint Server
    Manager; and a second Preprint Server Manager, who is also the Author of
    a submitted preprint and is assigned to it as a manager too.

    - **The page after the submission**: read as the wizard ends, it says
      "Once the moderator has reviewed your submission, they will post your
      preprint or contact you." (the wizard's steps and texts belong to
      [Submission wizard](U21-submission-wizard.md)) (Actors).
    - **The workflow view**: afterwards, open the submitted preprint
      from My Submissions: it offers no "Post" control ⚠ [OPS3](#ops3)
      (Actors).
    - **A manager's own preprint**: the second manager, on the preprint they
      are the Author of, presses "Post": the window lists "You can not post
      your own preprint. It must be approved and posted by a moderator." under
      "The following requirements must be met before this can be posted.",
      with no confirm button (Actors row 1; Rules 4, 7).
    - **Control**: the first manager's Publication area on the Author's
      preprint offers "Post", and its window says "All requirements
      have been met." (Actors row 1; Rule 4). <sup>s16</sup>

17. **A submission still in Review already offers the publish button** {OJS OMP}

    Given: Journal Manager, on the seeded journal, with a scratch
    submission in an external review round, given no issue on a journal, and
    a second scratch submission in Production.

    - **The Publication area in Review**: open the review-stage
      submission's workflow, then its Publication area: the top right
      already offers "Schedule For Publication" ("Publish" on a press),
      and no "Preview" sits among the publishing controls, nor, on a
      journal and a press alike, in the workflow window's header (Rule 2;
      Actors row 4).
    - **The refusal**: press the publish button (on a journal, pick the
      published issue in "Issue" and press "Save"): the confirmation window
      lists "The submission must be in the Copyediting or Production stages
      before it can be published." under "The following requirements must be
      met before this can be published.", with no confirm button; close it:
      the head still reads "Status: Unscheduled" (Rules 2, 4, 7).
    - **The issue stays** {OJS}: the "Issue" page reads "This has been
      assigned to {issue} but it has not been scheduled for publication.";
      press "Schedule For Publication" again: the refusing window opens
      directly, with no issue asked for; close it (Rule 3a).
    - **The issue taken off** {OJS}: on the "Issue" page press "Change
      Issue", pick the blank line, press "Save" and reload the page: it reads
      "This has not been scheduled for publication in an issue." with "Assign
      to Issue"; press "Schedule For Publication": "Select an issue to
      schedule for publication" opens again (Rules 3a, 14, 14a).
    - **Control**: the Production-stage submission's Publication area
      offers the same publish button and "Preview" beside it, and the
      workflow window's header its own, separate Preview (Actors row 4).
      A preprint server installs no review stage. <sup>s17</sup>

18. **No file is sent from the Production stage into a version** {OJS OMP}

    Given: Journal Manager, on the seeded journal, with a scratch
    submission in Production whose "Production Ready Files" list holds a
    Word file, "article.docx", and a Markdown file, "notes.md".

    - **The Word row**: on the workflow's Production stage, open the Word
      row's "More Actions": no entry sends the file to a version; there is no
      "Send to Text Editor" (Rule 11e).
    - **The Markdown row**: its "More Actions" has no such entry either
      (Rule 11e).
    - **Control**: both menus open and offer "Edit", "More Information" and
      "Delete" (Rule 11e); on screen a version is made with "Create New
      Version" alone (Rule 11). A preprint server's workflow shows no
      "Production Ready Files" list. <sup>s18</sup>

19. **An unauthenticated ORCID iD warns, and the publish goes through**

    Given: Journal Manager, on a scratch journal with ORCID enabled (and,
    on a journal, one published issue), with two scratch submissions in
    Production, the first's contributor holding an unauthenticated ORCID
    iD and the second's contributor none, and a third, declined submission
    whose contributor holds an unauthenticated iD.

    - **The issue** {OJS}: on the first submission press "Schedule For
      Publication", pick the published issue and press "Save" (Rule 3).
    - **The warning**: the confirmation window ("Post the preprint" on a
      preprint server; a press or preprint server opens it directly from
      "Publish" / "Post") lists "Unauthenticated ORCiDs for contributors
      detected." under "The following issues were found, but will not
      prevent publishing", and under the list still shows "All
      publication requirements have been met." ("All requirements have
      been met.") with its "Publish" ("Post") button (Rule 4).
    - **Published**: confirm: the window closes, the head reads "Status:
      Published" ("Posted") with "Unpublish" ("Unpost"), no notice
      repeats the warning, and the reader page is live (Rule 4).
    - **Over a refusal**: on the declined submission press the publish button
      (on a journal, pick the published issue and press "Save"): the same
      warning list stands above "The following requirements must be met
      before this can be published." ("…posted.") with "A declined submission
      can not be published." ("…posted."), and there is no confirm button
      (Rules 4, 7).
    - **Control**: the second submission, taken the same way to its
      confirmation window, shows no warning list (Rule 4). <sup>s19</sup>

20. **A verified ORCID iD on a member-API journal, published in an issue** {OJS}

    Given: Journal Manager, on a scratch journal with ORCID enabled under
    the "Member Sandbox" API and one published back issue, with a scratch
    submission in Production whose contributor, the submitting Author,
    holds a verified ORCID iD.

    - **The window**: press "Schedule For Publication", pick the published
      issue and press "Save": the confirmation window reads "This will be
      published immediately in {issue}. Are you sure you want to publish
      this?" and shows no warning list (Rules 4, 5).
    - **Published**: press "Publish": the window closes, the head reads
      "Status: Published" with "Unpublish", and the reader page is live
      (Rules 4, 8).
    - **The Author's side**: no email about the publication reaches the
      Author (Side effects).
    - **Control**: the same window on scenario 19's journal lists its
      unauthenticated iD (Rule 4). <sup>s20</sup>

21. **What the entry page refuses**

    Given: Journal Manager, with a published scratch submission whose
    version 1 has the "URL Path" "first-path" and to which "Create New
    Version" has added an unpublished version 2; a second scratch submission
    whose "URL Path" is "taken-path"; and a Section Editor (Series Editor on a
    press, Moderator on a preprint server) assigned to the first with an
    assignment that does not allow changes to the publication.

    - **A day the calendar does not have**: on version 2's entry page
      ("Issue", "Catalog Entry" or "Preprint entry") type "2030-02-30" in
      "Date Published" ("Date Posted") and press "Save": the box reads "The
      date must be in the format YYYY-MM-DD, such as 2019-01-01."; the page
      adds the notice "The form was not saved because 1 error(s) were
      encountered. Please correct these errors and try again." and, at the
      foot, "Please correct one error." with "Jump to next error"; "Save" is
      greyed out (Fields).
    - **The box emptied**: empty it: "Save" can be pressed again; press it:
      nothing is refused, and the box is still empty after a reload (Fields).
    - **A path in use**: type "taken-path" in "URL Path" and press "Save":
      refused with "The URL path has already been used and can not be used
      again." (Fields).
    - **A number**: type "12" and press "Save": refused with "The URL path
      can not be a number." (Fields).
    - **Characters a path cannot have**: type "a b" and press "Save", then
      "-lead" and press "Save": each is refused with "This may only contain
      letters, numbers, dashes, underscores and periods." (Fields).
    - **The path of the item's other version**: type "second-path" and press
      "Save", then "first-path" and press "Save": both are accepted, and
      "first-path" stands in the box after a reload (Fields).
    - **Without the right to change the publication**: the Section Editor
      opens version 2's entry page: the boxes take text, and "Save" is
      greyed out (Actors row 7).
    - **Control**: the Journal Manager's own two saves above went through on
      the same page (Fields; Actors row 7). <sup>s21</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a future "Date Published" on a journal, which schedules nothing (Rule
    5): the page's own help says to enter a date only to backdate
  - two contributors holding one iD (Rule 4): the verified one listed first,
    warned about with "Duplicate ORCiDs for contributors detected."; the
    unauthenticated one first, or both unauthenticated, getting the
    unauthenticated line alone: each takes one person's iD on two
    contributor records
  - a version created by a program, under the number the program sends, one
    that skips ahead included, with no line in the Activity Log (Rule 11b):
    no screen makes one
- **Nothing new to test**:
  - the Editor, the Production editor and the Site Administrator with the
    publishing controls (Actors): the Journal Manager's, in every scenario
  - a Guest Editor assigned as a recommending editor, without the
    controls (Actors): the absence scenario 8's recommending Section
    Editor reads
  - an issue deleted while "Select an issue to schedule for publication" is
    open (Rule 7) {OJS}: the refusal scenario 13's untouched "Save" gets
  - one of the two headings picked under "Change Issue" to take the issue
    off (Rule 3a) {OJS}: the blank line of scenario 17
  - the name of an issue not yet published leading the manager to its
    preview (Rule 14) {OJS}: a variant of scenario 1's link
  - the open "Issue" page's sentence following a publish or an "Unpublish"
    at once (Rule 14a) {OJS}: the sentences scenarios 1 and 10 read on the
    page opened afterwards
  - the "Section" select always holding a value, with no empty choice and
    no required mark {OJS OPS} (Fields): the entry page scenario 10 saves
  - versions never renumbered or deleted here (Rule 12): scenario 6 counts
    them on after an unpublish, and the pages it reads offer no such act
  - a filled past date kept on publish (Fields; Rule 8): the kept-date
    republish of scenario 10, which Rule 10 says behaves as a first
    publish with that date
  - the journal's issues deciding what "Issue" offers (Settings): the
    journals scenarios 11 to 13 run on
  - no setting turning author self-posting or scheduling on or off
    (Settings): what scenarios 1, 14, 15 and 16 do at the defaults
- **Register carries it**:
  - A2 (an assigned Section Editor or Guest Editor, and a preprint
    server's Moderator, as deciding editors without the publish button,
    "Unpublish" and "Create New Version", a manager or editor assigned only
    in one of those roles too, and the Production stage view's button leading
    them to that Publication area; Actors, Rule 2; scenario 8 marks it)
  - A6 (the reader page's date line while a new version waits, with the date
    saved in that version's own box, and a third version in draft hiding the
    first date; Rule 11; scenario 4 marks it)
  - A10 (in French the publishing windows, the entry page, the Activity Log
    and the heading of the ORCID warnings reading raw codes; Fields, Rule 4)
  - A12 (a version created through the programming interface with a
    cover image the app refuses; Rule 11b)
  - A13 (a cover picture whose file name's ending does not match its
    kind; Fields)
  - A15 (a cover image sent through the programming interface with one
    picture under two languages; Rule 11d)
  - A16 (a version created through the programming interface with a
    cover image the app accepts; Rule 11b)
  - A18 (the upload lines "Create New Version" adds to the Activity Log
    for each copied file; Side effects; scenario 4 reads the version
    line)
  - OPS1 (the scheduled preprint waiting forever; Rule 6; scenario 15
    marks it)
  - OPS3 (a screening plugin lifting the author block with no Post
    control appearing; Actors; scenario 16 marks it)
  - OPS4 (both acknowledgements ending with a raw code on a server set up
    before the texts were corrected; Side effects)
  - OPS6 (the first-post acknowledgement's "Preprint URL" leading to the
    editorial workflow, not the public preprint; Side effects; scenario 15
    marks it)
  - the Actors table's sixth row, which records its fault itself, with no
    entry here (the issue window's "Save" failing without the permission)
    {OJS}
  - the Fields tables, which record theirs, with no entry here ("&" and the
    order in the "Issue" list {OJS}, the bare subcategory {OPS}, covers in
    two languages, the earlier cover's file, unsaved text dropped by a
    publish or a new version)
  - Rule 2, the same (the Production page's button that stays once nothing
    is left to schedule)
  - Rules 3c and 15, the same (a blank line or heading picked in the publish
    flow's issue window and saved without a word) {OJS}
  - Rule 5, the same (the past-date window promising an immediate
    publication over an issue not yet published) {OJS}
  - Rule 11b, the same (a version number sent twice)
  - Rule 12, the same (a second "Version 2" from a page left open)
  - Rule 14a, the same (the open "Issue" page's sentence left as it was
    after the issue is taken off, a scheduling or an "Unschedule") {OJS}
  - Rule 14b, the same (a scheduled article moved to a published issue, or
    to none) {OJS}
  - Rule 14c, the same (the open page's "Save" putting back an issue taken
    off, or taking a scheduled article out of its issue) {OJS}
  - the Side effects and Settings, the same (the Author refused at the
    new-version email's link; its "Unsubscribe" that stops nothing)
- **Owned by another feature**:
  - a manager assigned to the submission only as Layout Editor, without the
    publishing controls (Actors) {OJS OMP} (*Workflow screen & stage
    access*, scenario 12)
  - the Author not offered the entry page (Actors rows 6, 7; *Workflow
    screen & stage access*, scenario 7)
  - "Create New Version" on a submission published from Copyediting landing
    on the "Copyediting" stage page (Rule 11) {OJS OMP}, the stage kept after
    a publish (Rule 16), and "Status / Submission published." on a journal's
    and a preprint server's Production page (Rule 17) (*Workflow screen &
    stage access*, scenario 8)
  - the date line that still opens with an earlier version's date once that
    version is unpublished (Rule 9a; *Article landing page*, its A12)
  - the press's catalog notice once a book is scheduled, unscheduled or
    unpublished (Rule 17a; *Catalog management*)
  - the entry page saving for whoever may edit the publication (Actors
    row 7; *Publication metadata*)
  - an unsaved change on the entry page dropped without a prompt when
    the editor leaves it (Fields; *Publication metadata*, its scenario 3)
  - an unpaid publication fee refused once fees are fully in force
    (Rule 7; Settings; *Payments & APCs*)
  - publishing filling the empty copyright and license fields from the
    journal's defaults (Rule 8; *Publication metadata*)
  - a Section Editor's "OK" on the Author's permission saving nothing
    (Rule 8a; *Stage participants*)
  - DOIs marked for deposit, the ORCID deposit under a member API, the
    search index and the press's catalog availability (Side effects; *DOIs*,
    *ORCID integration*, *Catalog management*)
  - the "Submission metadata updated" line of a publish or schedule that
    makes the work's DOI (Side effects; *DOIs*)
  - the metadata pages and the edit locks published and scheduled states
    impose (Cross-feature interactions; *Publication metadata*)
  - who opens the workflow screen and sees the Publication area
    (Cross-feature interactions; *Workflow screen & stage access*)
  - the press's Catalog Entry page, add-to-catalog and catalog flags
    (Cross-feature interactions; *Catalog management*)
  - the list views a publish, schedule or unpublish moves a submission
    between (Cross-feature interactions; *My Submissions*, *Submissions
    dashboard*)
  - the preprint server's post-submission texts (Cross-feature
    interactions; *Submission wizard*)
  - a version's galley typed by internal number after the version's
    address, the draft's answering "404 Not Found" to the roles that may
    preview it (Rule 11; *Article landing page*, its OJS14)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-29), unreviewed
unless an entry notes otherwise; the team settles them on spec review.
The summary is sorted 🐞 → ❓ → ✅ and the entries below are the source;
badges, Impact and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A2](#a2) | Section and guest editors, series editors and moderators assigned to a submission get no "Publish", "Unpublish" or "Create New Version" | 🐞 | medium | issues (claude), 2026-12-09 — re-verified |
| [A6](#a6) | Creating a new version, still unpublished, makes the reader page say "Published {today} — Updated on {real date}" | 🐞 | medium | issues (claude), 2026-12-15 — re-verified |
| [A10](#a10) | In French a preprint server's "Date Posted", posting windows and posting log lines, a press's publish window, and the heading of the ORCID warnings in every app show raw codes | 🐞 | low | — |
| [A12](#a12) | A version created through the programming interface with a cover image the app refuses is reported as failed, yet created, with a broken cover | 🐞 | minor | — |
| [A15](#a15) | A cover image sent by program with one uploaded picture under two languages fails with a server error, yet replaces the version's English cover or leaves a stray copy of the picture | 🐞 | latent · crash: server | — |
| [A16](#a16) | A version created by program with a cover image the app accepts is created without the cover, and the picture is left unused | 🐞 | minor | — |
| [A18](#a18) | "Create New Version" logs a file upload nobody made, under the editor's name | 🐞 | minor | — |
| [OPS1](#ops1) | A preprint posted with a future "Date Posted" stays "Scheduled" for good and never goes public | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [OPS4](#ops4) | On a server set up before the texts were corrected, both posted acknowledgements end with a raw "{$signature}" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OPS6](#ops6) | The "Preprint URL" in a preprint's first-post email sends its authors to the editorial dashboard, not the preprint | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A1](#a1) | The new-version email announces itself to editors but goes to every stage-assigned user, the submitting author included | ❓ | user-visible | — |
| [A13](#a13) | A real picture whose file name has the wrong ending (a PNG named "cover.jpg") is now refused as a cover image | ❓ | user-visible | — |
| [A19](#a19) | Assistants assigned on Production get no publish button, no "Unpublish" and no "Create New Version", which 3.4 gave them | ❓ | user-visible | — |
| [OMP1](#omp1) | The press's publish confirmation promises to make the entry public while a future date schedules it instead | ❓ | minor | — |
| [OPS2](#ops2) | The posted acknowledgement is sent even when the post only scheduled the preprint | ❓ | minor | — |
| [OPS3](#ops3) | An author granted posting by a plugin still finds no Post control on the workflow | ❓ | latent | — |
| [OPS5](#ops5) | The preprint server's "Post" vocabulary stops short: the workflow header, the submissions list and a posted version's warning still say "published" | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Who the new-version email reaches** · ❓ · user-visible.
Creating a version emails "A new version was created for "{title}"" to
every user with a stage assignment on the submission. That includes the
submitting author. The acting editor gets it only through an assignment
of their own; an unassigned acting manager gets nothing. Yet the email's
own description presents it as a notice to assigned editors. An assigned
reviewer gets neither the email nor the task notice. Question: is the
audience meant to be editors only? Lean: yes. The description and the
notice's editorial wording say so; the send filters by assignment, not
role. Since: 2026-08-29 · Basis: probe, 2026-12-23. <sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — Section and guest editors, series editors and moderators assigned to a submission get no "Publish", "Unpublish" or "Create New Version"** · 🐞 · medium.
A section editor or guest editor assigned to a submission (on a press a
series editor, on a preprint server a moderator) opens its
"Publication" pages and finds no button to publish, none to unpublish
and no "Create New Version". Nothing on screen says why. A user with a
manager's role (journal manager or editor, press manager or editor,
preprint server manager) sees the controls, unless their own assignment
on the submission is a lesser one (Actors), and has to act in the
editor's place.

On 3.4 these editors had all three, unless their assignment limited
them to recommending, and the server still lets them publish, unpublish
and start a version: only the page stopped showing the controls. The
Production stage's "Schedule For Publication" button (on a preprint
server "Post the preprint") still leads them to that page.

It needs no setting: every assigned section editor, guest editor, series
editor and moderator meets it on every submission. An editor assigned
"recommend only" is rightly without all the controls. A guest editor
(journals only) is rightly without one of them for a while: their
assignment does not allow changes to the publication by default, and a
version's first publish on a journal saves its issue, which is such a
change. So with the fix a guest editor gets "Unpublish" and "Create New
Version", and "Schedule For Publication" once someone allowed to edit the
publication has chosen the issue. Since: 2024-10-03 (pkp/ui-library#418) ·
Basis: probe, 2026-12-23 (the server's half and 3.4 are a code reading).
<sup>[f-a2](#fn-a2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 narrowed one sentence and widened another: a manager or editor whose only assignment on the submission is Section Editor (Series Editor, Moderator) or Layout Editor does not see the controls either, where the report's Summary says "A user with a manager's role … sees the controls" and its Way round gives the editor a manager's role "instead of publishing for them", which does not help while the lesser assignment stands; and on 3.5 a press's "Production" has the "Schedule For Publication" button too, where the report says "a press has none"; its Cause (`useWorkflowPermissions()`) is not touched (2026-12-24)

<a id="a6"></a>
**A6 — Creating a new version, still unpublished, makes the reader page say "Published {today} — Updated on {real date}"** · 🐞 · medium.
An editor who presses "Create New Version" on a published article, book
or preprint changes its public page at once, before the new version is
published. The date under "Published" ("Posted" on a preprint server)
changes from the real date to "{the day the page is read} — Updated on
{the real date}". The page still shows the old version, and its
"Versions" list gains no entry.

The first date is not the day the draft was created: it is the date of
each visit, so it moves forward every day until the new version is
published.

A date saved in the new version's own publication date box changes the
line while the version stays unpublished. A date earlier than the real
one makes the line read "{the saved date} — Updated on {the real
date}"; the same date or a later one gives back the real date alone;
emptying the box brings the day of the visit back.

With two versions published, a third in draft makes the line read "{the
day the page is read} — Updated on {version 2's date}": the item's first
date is left only in the "Versions" list.

Since: 2026-08-29 · Basis: probe, 2026-12-23. <sup>[f-a6](#fn-a6)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 added a case: with two versions published, a third in draft turns "{first date} — Updated on {version 2's date}" into "{the day of the visit} — Updated on {version 2's date}", so the item's first date is left only in the "Versions" list; the report has items of one published version alone; its Cause (`$firstPublication` in the three reader-page handlers) is not touched (2026-12-24)

<a id="a10"></a>
**A10 — In French the windows that publish and unpublish show raw codes on a preprint server, the publish window does on a press, and the heading of the ORCID warnings does in every app** · 🐞 · low.
With the interface in French (Canada), managers read raw codes where French
words belong.

In every app the heading over the publish window's ORCID warnings (Rule 4)
reads "##publication.publish.warning##", above lines that are in French. A
journal's windows read French only while there is nothing to warn about.

On a preprint server:
- the "Preprint entry" page: "Date Posted" reads
  "##publication.datePublished##";
- the "Post the preprint" window: the all-met text and its question read
  "##publication.publish.confirmation##", the button
  "##publication.publish##", the refusal's heading
  "##publication.publish.requirements##" and its sentences
  "##publication.required.declined##" and
  "##author.submit.authorsCanNotPublish##", and "Related Publication" and its
  line "##publication.publish.relationStatus##" and
  "##publication.publish.relationStatus.none##";
- the "Unpost" and "Unschedule" dialogs: the questions read
  "##publication.unpublish.confirm##" and
  "##publication.unschedule.confirm##", and the "Unpost" dialog's title and
  its button "##publication.unpublish##";
- the workflow window's header of a scheduled preprint reads
  "##submission.status.scheduled##";
- the Activity Log: each posting line reads its code, from
  "##publication.event.published##" to
  "##publication.event.versionUnpublished##"; "A new version was created."
  has its French text.

On a press:
- the publish window has its French title,
  "##publication.publish.confirmation##" as its whole text, and a button
  that reads "Publier". It still publishes, but its text does not say what
  it is about to do;
- the help under "Series Position" on "Catalog Entry" reads
  "##submission.submit.seriesPosition.description##".

The "Post" and "Unpost" buttons and the status line are
[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#a11)'s
finding, and why a missing French text shows as a code at all is
[Languages & locales](U57-languages-and-locales.md), its Rule 21a.
Basis: probe, 2026-12-23. <sup>[f-a10](#fn-a10)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 widened the reach: the heading of the ORCID warnings in the publish window is a code on a journal and a press too ("##publication.publish.warning##"), a press's publish window and its "Series Position" help show codes, and on a preprint server so do the posting window's texts, the "Unpost" and "Unschedule" dialogs, the Activity Log's posting lines and a scheduled preprint's header, all now seen on screen; the report's Affects names OPS alone and its Cause has these texts of `PublishForm`, `useWorkflowActions` and `publication\Repository` as a code reading (2026-12-24)

<a id="a12"></a>
**A12 — A version created by program with a refused cover image is reported as failed, yet created** · 🐞 · minor.
A program that creates a new version through the install's programming
interface (Rule 11b) and sends with it a cover image the app refuses (a
file that is not a picture, or a picture whose file name's ending does
not match its kind) is told "There was an error uploading this image."
and expects no new version. Yet the version is created: "All Versions" on a
Publication page lists it, "Version 2: Unpublished" beside a published
original. A program that tries again after the error adds one more version
each time.

The version has a cover that does not exist. Its "Cover Image" box shows no
picture but offers "Remove". Every "Save" of that page is refused, whatever
was changed, until "Remove" is pressed. It can be published with nothing
said, and its public page then carries an empty cover image. No screen
sends a cover with this request. Until 2026-10-14 a cover that was not a
picture was dropped and the version created as asked, with no error. Since:
2026-10-14 (pkp/pkp-lib#13512) · Basis: probe, 2026-12-24.
<sup>[f-a12](#fn-a12)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 widened the harm: the version `Repository::add()` leaves behind is not "without the cover" and it is not so that "nothing is lost": it keeps the request's `{"temporaryFileId":…}` as its cover, so every "Save" of its entry page is refused until "Remove" is pressed, and once published its public page carries an empty cover image; the report's Summary and Impact say otherwise, and its fix has to take in versions already created this way (2026-12-24)

<a id="a13"></a>
**A13 — A real picture whose file name has the wrong ending is refused as a cover image** · ❓ · user-visible.
A manager who saves a "Cover Image" whose file name's ending does not
match the kind of picture it holds (a PNG named "cover.jpg") has it
refused, with that language's earlier cover kept, in every app. Until
2026-10-14 the picture was stored, under the ending its contents give
(".png"). The same PNG named "cover.png" is stored. The change behind it
meant to refuse files of the wrong type; a PNG named ".jpg" is a picture of
an accepted type. ".jpe" and ".jfif" are refused at "Save" too; a file with
no ending is refused by the box itself, "You can't upload files of this
type." The same check guards the journal's logo and a highlight's picture
([Highlights](U11-highlights.md#a11) meets it), not a category's: a PNG
named "cat.jpg" is stored there.

The page does not say what is wrong. It reads only "The form was not saved
because 1 error(s) were encountered. Please correct these errors and try
again." and, at the foot, "Please correct one error."; "There was an error
uploading this image." is there for screen readers alone, and the box goes
on showing the refused picture. Question: is refusing a correctly-made
picture for its file name intended? Lean: yes, as a cheap guard against
disguised files; the page should then say what to do ("The file's name does
not match its type. Rename it to .png and upload it again."). Since:
2026-10-14 (pkp/pkp-lib#13512) · Basis: probe, 2026-12-24.
<sup>[f-a13](#fn-a13)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 corrects what `docs/issues/2026-10-19-pkp-lib-13512.md` says of a publication's cover: it "checks the type before it writes" (`PKP\publication\Repository::edit()`) for one language only; with a good picture in one language and a refused one in another, the good one is stored before the refusal, and on screen the refusal has no message at the box; the report's own subject, the highlight's picture, is not touched (2026-12-24)

<a id="a15"></a>
**A15 — A cover image sent by program with one uploaded picture under two languages fails with a server error, yet changes the English cover or leaves a stray copy of the picture** · 🐞 · latent · crash: server.
A program that saves a version's "Cover Image" through the programming
interface and names the same uploaded picture under two languages
(Rule 11d) expects it to be saved under both, or refused. Instead the
request fails with a server error. On an English and French journal the
English cover is replaced by the new picture all the same, and the French
one stays. On a version without a cover none is saved, and the English copy
lies unused in the journal's public files folder.

Sent with a new version (Rule 11b), the error comes after the version is
created. That version cannot save its entry page until "Remove" is pressed
and, published, carries an empty cover image, as in [A12](#a12). No screen
sends one picture under two languages. Since: 2026-10-14
(pkp/pkp-lib#13512) · Basis: probe, 2026-12-24. <sup>[f-a15](#fn-a15)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 corrects the harm: on a version that has covers the failed `PUT` replaces the English one (`_saveFileParam()` has overwritten its file before the second language fails), where the report's Summary says "the version's cover stays as it was" and its Impact "nothing that was stored" is lost; the version the failed `POST` creates refuses every "Save" of its entry page until "Remove" is pressed and, published, carries an empty cover image (2026-12-24)

<a id="a16"></a>
**A16 — A version created by program with an accepted cover image is created without the cover** · 🐞 · minor.
A program that creates a new version through the install's programming
interface (Rule 11b) and sends with it a cover image the app accepts (a PNG
named ".png") expects the version to carry that cover. The request answers
as a success and the version is created, but without a cover; the picture
is left in the journal's public files folder with nothing pointing to it.
Saving the cover on the version afterwards works, and "Create New Version"
keeps copying the current version's cover. Until 2026-10-20 the version was
created with its cover. Since: 2026-10-20 (pkp/pkp-lib#13560) · Basis:
probe, 2026-12-24. <sup>[f-a16](#fn-a16)</sup>

<a id="a18"></a>
**A18 — "Create New Version" logs a file upload nobody made** · 🐞 · minor.
An editor who creates a new version of a published article or posted
preprint expects the Activity Log to add "A new version was created."
It also adds "Revision "{file name}" was uploaded for file {n}." under
the editor's own name, though nobody uploaded anything: the new version
received copies of the files. There is one line per galley or format file,
and one per file such a file depends on (a picture an HTML galley uses).
"Submission metadata updated" comes with them, and on a press whose chapter
has a file, "The metadata for file "{file name}" was edited by {user}."
Nothing is lost, but the history credits the editor with an upload. Until
2026-10-27 a journal and a preprint server logged only the version; a
press has always logged its formats' files this way.
Since: 2026-10-27 (pkp/pkp-lib#13637) · Basis: probe, 2026-12-23. <sup>[f-a18](#fn-a18)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 saw on screen what the report has as a code reading, one more upload line per dependent file (an HTML galley's picture; `version()` through `Repo::submissionFile()->add()`), and one line it does not name: on a press whose chapter has a file, "The metadata for file "{file name}" was edited by {user}." (2026-12-24)

<a id="a19"></a>
**A19 — Assistants assigned on Production get no publish button, no "Unpublish" and no "Create New Version", which 3.4 gave them** · ❓ · user-visible.
An Assistant assigned to a submission's Production stage on a journal or
press (a Layout Editor, for one) finds no publish button, on a published
version no "Unpublish", and no "Create New Version" in its Publication
area. Up to 3.4 an Assistant assigned there had all three, and the server
still accepts a publish, an unpublish or a new version from one. Like a
Section Editor ([A2](#a2)), the Assistant is still offered the Production
stage view's "Schedule For Publication" button, which lands on the
Publication area with nothing to press. Question: should an Assistant
assigned on Production publish? Lean: no, the narrowing looks deliberate,
since publishing is an editor's act; but then the server should refuse an
Assistant too, so that screen and server agree. Since: 2024-10-03
(pkp/ui-library#418) · Basis: probe, 2026-12-23 (the server and 3.4 are a
code reading). <sup>[f-a19](#fn-a19)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — "Make this catalog entry public?" — then it schedules** · ❓ · minor.
With a future Date Published saved, the press's publish confirmation still
asks "All publication requirements have been met. Are you sure you
want to make this catalog entry public?". Confirming yields "Status:
Scheduled", not a public entry: the catalog page stays down and the
controls become "Preview" and "Unschedule". Question: should the window
announce the scheduling, as a journal's does? Lean: yes. The journal flow
shows the pattern. Since: 2026-08-29 · Basis: probe, 2026-12-23.
<sup>[f-omp1](#fn-omp1)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint posted with a future "Date Posted" stays "Scheduled" for good and never goes public** · 🐞 · medium.
A manager who types a future date into "Date Posted" on a
preprint's "Preprint entry" page and then posts the preprint gets
"Status: Scheduled", not a posted preprint. It stays "Scheduled" after
the date, because the preprint server has no task that posts scheduled
preprints. Its public page never appears, while the authors receive the
usual email telling them it has been posted. The only way round is to
press "Unschedule" and post again by hand on or after the date. Clearing
the date and posting at once posts the preprint the same day, with that
day's date. This needs a future date in a field whose help says to fill
it only when backdating. Since: 2026-08-29 · Basis: probe, 2026-12-23.
<sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — Acknowledged as posted while merely scheduled** · ❓ · minor.
The posted acknowledgement to contributors is sent whenever Post is
confirmed, even when the future date meant the preprint was only
scheduled (OPS1). Authors then read that their preprint is posted while
the public page does not exist. Unscheduled and scheduled again, it is
acknowledged again, still with no public page. Question: should the
acknowledgement wait too? Lean: yes; today it announces intent, not
fact. Since: 2026-08-29 · Basis: probe, 2026-12-24. <sup>[f-ops2](#fn-ops2)</sup>

<a id="ops3"></a>
**OPS3 — Author self-posting has no surface** · ❓ · latent.
A screening plugin can grant authors the right to post their own preprint,
and the server's texts anticipate it: the page that ends a submission
invites a submitter who may post, "You can now post your preprint
publicly." But the author's workflow view has no "Post" button for any
author, granted or not, so the grant, where it exists, has nothing to
press. No plugin that ships grants it, so a granted author cannot be seen;
a manager who opens that page of somebody else's preprint does read the
invitation. Question: where is a granted author meant to post from? Lean:
the invitation text and the plumbing expect a control the current author
view lost. Basis: probe, 2026-12-23 (the granted author is a code reading).
<sup>[f-ops3](#fn-ops3)</sup>

<a id="ops4"></a>
**OPS4 — Authors' "preprint posted" emails end with a raw "{$signature}" on a server set up before the texts were corrected** · 🐞 · low.
The two emails a preprint server sends its contributors, "Preprint Posted
Acknowledgement" and "New Version Posted Acknowledgement", should end with
the server's signature. On a server whose stored email texts date from
before 2026-12-22 both end with the text "{$signature}" instead. A server
set up since then sends the signature. A manager can correct the two
templates by hand in Settings › Workflow › Emails, "Add and edit
templates", once per language. Basis: probe, 2026-12-24. <sup>[f-ops4](#fn-ops4)</sup>

<a id="ops5"></a>
**OPS5 — "Posted" and "published" split the same screen** · ❓ · minor.
A preprint server renames the act "Post", yet after a post the workflow
window's header reads "Published" beside a status line reading "Status:
Posted". Other texts keep the word too:
- the submissions list that holds the posted preprints is named
  "Published", and so is each one's stage there;
- a posted version's pages warn "Warning: This version has been published.
  Editing it may impact the published content.";
- the Production page's box says "Submission published.".

Question: should the Post vocabulary reach these texts too? Lean: yes. The
leftovers read as another application's word. Since: 2026-08-29 · Basis:
probe, 2026-12-23. <sup>[f-ops5](#fn-ops5)</sup>

<a id="ops6"></a>
**OPS6 — The "Preprint URL" in a preprint's first-post email sends its authors to the editorial dashboard, not the preprint** · 🐞 · low.
When a preprint is posted for the first time, each contributor receives
"Preprint Posted Acknowledgement": "Your preprint, "{title}" has been
posted online on {server}." Its "Preprint URL" does not lead to the
preprint. It leads to the preprint's workflow on the editorial
dashboard, so a contributor who follows it lands on the login page, and
an author who signs in there is told "The current role does not have
access to this operation."

Every first post on every server at the default setting sends it. The
preprint itself is online, and the author can reach it through the
server's "Archives" or its search; only the email's one link is wrong. "New
Version Posted Acknowledgement" links the public page.
Basis: probe, 2026-12-24. <sup>[f-ops6](#fn-ops6)</sup>

### Retired

<a id="a3"></a>
**A3 — A published version of an early kind leaves the submission listed as unpublished** · ✅ · retired. Not on this version.

<a id="a4"></a>
**A4 — Switching the Publication Stage re-selects "Minor Revision"** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — Readers never see a new version's Summary of Changes** · ✅ · retired. Not on this version.

<a id="a7"></a>
**A7 — A requirement-shaped stage sentence under "all requirements met"** · ✅ · retired. Not on this version.

<a id="a8"></a>
**A8 — The workflow still shows "unpublished" after publishing** · ✅ · retired. Not on this version.

<a id="a9"></a>
**A9 — Unassigned versions made the same day share one name** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — An author's revision summary could carry a script that ran in the editor's browser when "Insert Content" opened** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — A version created by program with an unknown stage gets a server error** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — A program must send a version number the app throws away** · ✅ · retired. Not on this version.

<a id="a20"></a>
**A20 — No reader page names a version's Update Type** · ✅ · retired. Not on this version.

<a id="a21"></a>
**A21 — The upgrade stops on an incomplete submission begun on 3.3** · ✅ · retired. Not on this version.

<a id="ojs1"></a>
**OJS1 — A required plain language summary blocked Confirm without naming itself** · ✅ · retired. Not on this version.

<a id="ojs2"></a>
**OJS2 — "Schedule Only" publishes at once when the journal has no published issue** · ✅ · retired. Not on this version.

<a id="ojs3"></a>
**OJS3 — A mistyped version address crashed instead of "not found"** · ✅ · retired. Fixed upstream (pkp/ojs#6003, for pkp/pkp-lib#13657).

<a id="ojs4"></a>
**OJS4 — Publishing an article without an issue failed when a contributor had a verified ORCID iD** · ✅ · retired. Not on this version.

<a id="ojs5"></a>
**OJS5 — A refused "Confirm" in "Review Publishing Details" opens a second panel** · ✅ · retired. Not on this version.

<a id="ojs6"></a>
**OJS6 — With a summary required, a journal publishes a version without one** · ✅ · retired. Not on this version.

<a id="ojs7"></a>
**OJS7 — A title typed with markup in Crossref's publish warning** · ✅ · retired. Not on this version.

<a id="ojs8"></a>
**OJS8 — No screen is known to lead to the refused "Confirm" behind OJS5** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-23: OJS
`f773b2bdae`, OMP `2b54ca034` and OPS `a01504111a` (each lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fc` on OJS and OMP, `71c96fb7` on
OPS). The body and the register were driven line by line on those commits
on 2026-12-23 and 2026-12-24, in every app that has the surface, twice, on
scratch journals, presses and servers; the two runs agree. Every
"Live-probed 2026-12-23" and "Live-probed 2026-12-24" below records that
drive, by the kept scripts `K1/k1.js` to `K6/k6.js` in
`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/`; a note names
its script by the folder (K2). The suites ran green on 2026-12-24; what they
added is cited as "Test run 2026-12-24", with the kept script
`TOJS/stale.js` beside the others. An older date is an earlier probe of this
version, kept as the history of the claim.

<a id="fn-a"></a>
**a** — Live-probed 2026-12-23 (K1; the three apps), on an unpublished, a
published and a scheduled submission: the controls for the manager, the
Editor and the Production editor, each assigned and not, the Site
Administrator, and an Editor holding a Layout Editor assignment beside the
Editor one; none for an Editor assigned "recommend only", a manager
assigned only as Section Editor (Series Editor, Moderator) or as Layout
Editor {OJS OMP}, a Section Editor or Guest Editor, deciding or "recommend
only", with or without the metadata permission, a Layout Editor, a
Copyeditor and a Funding coordinator. Nothing on the page says why. A
manager who is only the Author: no publication pages in the editorial view,
the Production button dead; on a journal and a press the view also opens
with "Error" "You are not allowed to access these files.". The quoted page
is the one after a preprint's submission. Code: `useWorkflowPermissions.js`
sets `canPublish` only when the user's Production-stage roles hold
`ROLE_ID_SITE_ADMIN` or `ROLE_ID_MANAGER` and `currentUserCanRecommendOnly`
is false; the three `workflowConfigEditorial*.js` return no right-hand
control without it, and the author configs define none. The server admits
more (f-a2, f-a19).

<a id="fn-b"></a>
**b** — Live-probed 2026-12-23 (K1, K3) and 2026-12-24 (K6). OPS: the
submitting Author has no "Post" on any page; a manager who is the Author
and assigned as manager opens the window from "Post", reads the requirement
and finds no button in it; no Settings page holds a switch that lets
authors post, and no installed plugin grants it. OJS, OMP: an Editor
assigned to the submission they authored published it. All three apps:
every tab of the five settings pages but "Plugin Gallery", which cannot load
on a test install, names no switch for writing to authors about a
publication, for authors posting, or for scheduling, beyond "Preprint
Posted" {OPS}. Code: OPS `Repository::canCurrentUserPublish()` is true for
non-authors and for an assigned author the answer of
`Hook::call('Publication::canAuthorPublish')`, false with no plugin;
`validatePublish()` adds `author.submit.authorsCanNotPublish`.

<a id="fn-c"></a>
**c** — Live-probed 2026-12-23 (K1, the three apps): "Preview" then
"Unschedule" on a scheduled version; "Unpublish" ("Unpost") then "Create
New Version" on a published one. Code: `workflowConfigEditorial*.js`
`getPrimaryControlsRight` offers `workflowUnschedulePublication` on
`STATUS_SCHEDULED` and `workflowUnpublishPublication` on
`STATUS_PUBLISHED`; both `PUT …/publications/{id}/unpublish`.

<a id="fn-d"></a>
**d** — Live-probed 2026-12-23 (K1, as manager): no "Preview" among the
controls in Submission, Review and on a declined submission (OJS, OMP);
there in Copyediting, Production and on a scheduled version, and always on
OPS, a declined preprint included; none on a published version. It opens in
the same tab. Code: the control needs `submission.stageId` above
`WORKFLOW_STAGE_ID_EXTERNAL_REVIEW` on a queued version and nothing on a
scheduled one; it opens the version's public address.

<a id="fn-e"></a>
**e** — Live-probed 2026-12-23 (K1, the three apps): "Create New Version"
beside "Unpublish" ("Unpost") on version 1 while it is published; on
neither version while version 2 is unpublished; on version 2 alone once
that is published; nowhere after version 2 is unpublished. The side menu
never lists it. Code: `workflowConfigEditorial*.js` pushes
`workflowCreateNewVersion` on `STATUS_PUBLISHED` when the shown version is
the latest one.

<a id="fn-f"></a>
**f** — Live-probed 2026-12-23 (K1, K2). OJS: "Assign to Issue" / "Change
Issue" and its window for every role that opens the page, the button gone
on a published version and there on a scheduled one. "Save" taken for the
manager, Site Administrator, Editor ("recommend only" too), Production
editor, and a Section Editor, Guest Editor or Layout Editor with the
permission. For the same three without it the save was answered 401 on `PUT`
`submissions/{id}/publications/{id}`, the notice showed for five seconds,
the page's script failed ("Cannot read properties of undefined (reading
'data')"), and the issue was the old one after a reload. For a manager
assigned only as Layout Editor the window's save was answered 200 with the
page's own "Save" greyed out. The assignment window's permission box
arrives unticked for a Guest Editor. "Catalog Entry" and "Preprint entry"
offered and withheld "Save" the same way. Code: the button is
`FieldSelectIssue.vue` `selectIssue()`, with no role check;
`AssignToIssueHandler` admits manager, sub-editor and assistant with
Production access; the save is the publication's `PUT`, guarded by
`canEditPublication()`.

<a id="fn-g"></a>
**g** — Live-probed 2026-12-23 (K1, K3; the three apps, manager and
Author): "Unscheduled" ("Unposted") with nothing published, "Unpublished"
on version 2 beside a published version 1 (OPS too), "Scheduled" on a
scheduled version 2 with version 1 still "Published" ("Posted"); with both
taken back the newest reads "Unscheduled", version 1 "Unpublished". Status,
number and "All Versions" head every page of the publication menu for every
role that opens one. The dot is red, yellow for "Scheduled", green for
"Published". An issue {OJS} or a future date {OMP OPS} saved and not
published left the readout as it was, after a reload too. Code:
`WorkflowPublicationVersionControl.vue`; queued on the current version →
`publication.status.unscheduled`, on any other `.unpublished`. The current
version is `getCurrentPublicationIdByPublications()`: the last published
one, else the newest. There is no state between queued and scheduled.

<a id="fn-h"></a>
**h** — Live-probed 2026-12-23 (K2; OJS, manager), on journals with a future
and a published issue, only one of the two, and none; OMP and OPS as
control: no "Issue" page, no issue field and no "Issues" menu entry. The
window is the same from both buttons. An untouched "Save" is refused; the
blank line, either heading, a heading picked after a refusal and the lone
blank line of a journal with no issue were each saved without a word, with
no issue stored. The issue stayed after the confirmation was closed and
after a refusal, for an article in Submission, in Review and declined in
either, on a reload too. The blank line picked under "Change Issue" emptied
it. The same two future issues stood in one order in one run and the other
way round in the second. `Vol. 2 No. 1 (2027): Arts &amp; Crafts` is
the list's text for a title typed with "&". Closing the window with its close
button left nothing on screen and every control working without a reload,
but the page's script failed each time, "Cannot destructure property
'formId' of 'undefined' as it is undefined." from the publish button and
note u's error from the "Issue" page. Code: `useWorkflowActions.js`
`workflowAssignToIssueAndScheduleForPublication()` opens
`AssignToIssueHandler` when `selectedPublication.issueId === null`, else
the confirmation; the form (`AssignToIssueForm`, one `FieldSelect`) `PUT`s
`issueId` on the publication. It starts on 0, which the server refuses;
the blank line and the headings carry an empty value, which it takes as "no
issue". The form escapes the issue's name and the select escapes it again,
and it asks for the issues without an order. Its `onClose` reads
`{formId, data}` from what the window hands back, and a window closed by
its close button hands back nothing.

<a id="fn-i"></a>
**i** — Live-probed 2026-12-23 (K4, the three apps): the dialog has no
field; "No" sends nothing; "All Versions" reads "Version 1: 2025-03-15",
"Version 2: Unpublished", and with nothing published the newest
"Unscheduled" ("Unposted"); the reader page has no "Versions" list before
version 2 is published, then "2026-12-23 (2)", "2025-03-15 (1)". Code:
`workflowCreateNewVersion()` opens a plain dialog
(`publication.createVersion`, `publication.version.confirm`, `common.yes`,
`common.no`) and `POST`s `…/publications/{id}/version` for
`getLatestPublication()`; the publication schema holds `version`, an
integer, and no kind of version.

<a id="fn-j"></a>
**j** — Live-probed 2026-12-24 (K5, the three apps, two runs), as manager.
With nothing chosen the page saves. Every box changed and left by the side
menu, by closing the workflow, by a reload or by choosing another version:
no question, the old values back. Dates refused: "2030/01/01", "2030-1-1",
"2030-02-30", "01-01-2030", "2030-01-01 10:00", "soon"; a past, a future
and an empty one taken. Paths refused: "12", another item's (published or
not), "a b", "a/b", "été", "-lead"; taken: "abc", "12a", "v1.2-x_3", one
used on another version or in another journal, and "TAKEN-PATH" beside
another item's "taken-path" (read on PostgreSQL). "Pages" stood in the
issue's table of contents alone. The category "Child" under "Top" read
"Top > Child" on OJS and OMP, "Child" on OPS. Covers: an English "new.png"
and a French PNG named "new.jpg" in one "Save" were refused, and after a
reload, and signed out, the English one was the new picture; a JPEG
replaced by a PNG, a GIF and a WebP left each earlier file in the public
files folder. Live-probed 2026-12-23 (K1, K3, K4): a title typed and not
saved, then "Publish" ("Post"), was public as before and gone from the box;
2030-01-01 typed and not saved on OMP and OPS published at once, dated that
day; an unsaved "URL Path" was in neither version after "Create New
Version". Code: OJS and OPS `IssueEntryForm`, OMP `CatalogEntryForm`, flat
forms with no groups; categories only when the context has some (OPS builds
the label with the parent and then uses the bare title);
`publication.datePublished.errorFormat`, `publication.urlPath.duplicate`,
`publication.urlPath.numberInvalid`; `_saveFileParam()` stores each
language's cover before the next language is checked.

<a id="fn-k"></a>
**k** — Live-probed 2026-12-23 (K1, the three apps): the publish button in
Submission, Review, Internal Review {OMP}, Copyediting, Production and on a
declined submission. On a journal it read "Publish" on version 2, and on an
unpublished version 1, while the other was published, and "Schedule For
Publication" again once none was. The Production page's button, "Schedule
For Publication" on OJS and OMP and "Post the preprint" on OPS, for every
role that opens the stage, landed on "Title & Abstract"; it stood on a
published, a scheduled and {OPS} a declined submission too. A Copyeditor
and a Funding coordinator cannot open the stage. Code:
`getPrimaryControlsRight`: OJS shows `publication.publish` while
`submission.status` is `STATUS_PUBLISHED`, else
`editor.submission.schedulePublication`; OMP and OPS `publication.publish`.
The stage button is `getActionItems`, pushed while the active stage is
Production, action `navigateToMenu`.

<a id="fn-l"></a>
**l** — Live-probed 2026-12-23 (K3, the three apps), the window read as
manager, Editor, Production editor (OJS, OMP) and Site Administrator, on
version 1 and version 2; after a confirm the page was never reloaded. The
"Related Publication" line read after each answer in "Relations", in the
confirming and in both refusing windows. ORCID on, contributors' iDs
written to the database: none, one verified or two different verified, no
list; one unauthenticated, alone or beside a contributor with none, or the
same one twice, the unauthenticated line alone; the same verified iD twice,
the duplicate line; verified first and unauthenticated second on one iD,
the duplicate line alone; the other way round, the unauthenticated line
alone; the same verified iD twice with a third unauthenticated one, both
lines. Confirming under one line, the other or both published. A declined
submission with an unauthenticated iD showed the warning list above the
requirements. ORCID off, no list; ticked site-wide in Site Settings, the
window of a journal whose own box is off warns. Code: `publish.tpl` prints
`$publishWarnings` over the app's `PublishForm`, whose page has no submit
button when there are `$requirementErrors`; `validatePublishWarnings()`
adds `orcid.verify.hasUnauthenticatedOrcid` and
`orcid.verify.duplicateOrcidAuthor` while `OrcidManager::isEnabled()`, the
duplicate only against a verified iD met earlier in the list, and calls a
hook no plugin the apps ship answers.

<a id="fn-m"></a>
**m** — Live-probed 2026-12-23 (K2; OJS): a future and a published issue,
each with no date, with 2025-01-10, with today's date and with 2030-01-01.
In the unpublished issue every one ended "Scheduled" with the reader page
on 404, the two past-date ones after a window promising an immediate
publication; in the published issue every one was published, "Published
2030-01-01" included. No window offers a way round the issue. Code:
`PublishForm` picks `…confirmation.backIssue` or `.futureIssue` by the
issue, then overrides both with `.datePublishedInPast` and "Publish" when
`datePublished` is today or earlier; `setStatusOnPublish()` returns
`STATUS_SCHEDULED` whenever the issue is not published, reading no date.

<a id="fn-n"></a>
**n** — Live-probed 2026-12-23 (K3; OMP, OPS): an empty date published at
once with that day stamped; 2030-01-01 and the day after next, "Scheduled",
"Preview" and "Unschedule", the public page on 404; today and 2025-01-10,
published at once, the date kept; the window's text the same each time. The
scheduled items' dates were then moved on the entry page to the day before
and to the same day, which changed no status, and the install's scheduled
tasks run: OMP's publishing task, listed daily at 00:00 and run by its
name, published both and left the 2030 one; it left a version 2 scheduled
beside a published version 1, and published one whose version 1 had been
unpublished first. OPS lists no such task, and every preprint stayed
"Scheduled" past its date. Code: OMP and OPS `setStatusOnPublish()`: a
future `datePublished` → `STATUS_SCHEDULED`, else `STATUS_PUBLISHED` with
today's date where empty. The check is `PKP\task\PublishSubmissions`,
registered by OMP's `Scheduler.php` alone; it collects submissions whose
own status is scheduled and publishes their current version.

<a id="fn-o"></a>
**o** — Live-probed 2026-12-23 (K2, K3): the stage sentence alone in
Submission, in Review and in a press's Internal and External Review; both
sentences, the declined one first, for a submission declined in any of
them; the declined one alone on OPS, and with the author sentence after it
on the manager's own declined preprint. A decline in Copyediting or
Production cannot be reached: neither stage offers one. The fee (OJS):
payments on, a fee of 100 and "Manual Fee Payment" with instructions
refused an unpaid article, and "Waived" or "Paid" let it through; with one
of the three missing nothing was asked. The deleted issue: a second tab
deleted it under "Issues" while the workflow, or the issue window, stood
open. Code: lib/pkp `validatePublish()` adds
`publication.required.declined` and, up to the external review stage,
`publication.required.reviewStage`; OJS adds `publication.required.issue`
and `editor.article.payment.publicationFeeNotPaid`; OPS the author check
(note b); OMP nothing.

<a id="fn-p"></a>
**p** — Live-probed 2026-12-24 (K6, the three apps, two runs): an empty date
became that day, a saved 2025-03-15 stayed; holder, year and license empty
before, filled after from Settings › Distribution › "License", typed values
kept; the reader page on 404 before and open after. The item moved from
"Active submissions" to "Published" for the manager and the Author. While
scheduled the three fields were empty and the page on 404; "Publish Issue"
{OJS}, the daily check {OMP} and a re-post {OPS} filled them. A version 2
scheduled beside a published version 1: the lists and the header still
"Published". Code: `Repository::publish()` fills holder, year and license
only when the result is `STATUS_PUBLISHED`; `getStatusByPublications()`
gives the submission `STATUS_PUBLISHED` for any published version, else
scheduled for any scheduled one.

<a id="fn-p2"></a>
**p2** — Live-probed 2026-12-23 (K1, the three apps): the Author's box
unticked to begin with on OJS and OMP, ticked on OPS; a ticked one unticked
by a publish and by a schedule, the Section Editor's own left ticked. The
Author's title box took text that a reload dropped. With version 1
published, ticking the box again left version 2 closed; unpublishing
version 1 then opened it. A manager's tick (the three apps) and an Editor's
(OJS, OMP) gave "The stage assignment has been changed." and the Author
could save; a Section Editor's (Series Editor's, Moderator's) "OK" did not.
The Site Administrator's was not tried. Code:
`PKPSubmissionController::publishPublication()` sets `canChangeMetadata` to
0 on every Author assignment after `publish()`, whatever status came out;
nothing sets it back; `canEditPublication()` also refuses an Author while
any version is published or scheduled.

<a id="fn-q"></a>
**q** — Live-probed 2026-12-24 (K6, the three apps, two runs): the dialogs'
titles, texts and buttons as quoted; red is the bar at the dialog's left,
the icon and the confirm button's text. "Cancel" sent nothing. Date, issue
{OJS}, number, holder, year and license the same after the act and after a
reload. Version 2 taken back beside a published version 1: the page served
version 1; both back: 404. Version 1 taken back beside version 2: "Status:
Unpublished" with "Preview" and "Publish" ("Post"), the page version 2, its
date line opening with version 1's date and no "Versions" list. Published
again, each kept its first date, one of that same day reading the past-date
text on OJS too. Code: `Repository::unpublish()` sets `status` to queued
and nothing else.

<a id="fn-r"></a>
**r** — Live-probed 2026-12-23 (K4, the three apps): version 2 with version
1's title, subtitle, abstract, both contributors, keywords, references,
galleys (OJS, OPS), formats with files and chapters with authors (OMP) and
issue (OJS), the date empty. The panel on "Title & Abstract" whichever page
the button was pressed on; published from Copyediting (OJS, OMP), on
"Workflow: Copyediting" with no readout. Readers, a signed-in one too, kept
version 1, its line "2026-12-23 — Updated on 2025-03-15". Signed out the
draft's address was a 404; "999999", another item's number and "abc" were a
404 for everyone. A right number followed by letters opened that version on
OJS and OPS and was a 404 on OMP; a draft's, so typed, stayed a 404 signed
out. With the URL Path "pdf" on the draft's galley alone (OJS),
`…/version/{draft}/{galley}` forwarded the manager to the address without
the version part, a 404, and `…/version/{draft}/pdf` opened; OPS forwards
nothing. Code: `Repository::version()` clones with `datePublished` null,
`status` queued and `version` one higher; OJS and OPS copy galleys, OMP
formats, chapters and chapter authors; the panel selects the new version
and reloads its landing page. The galley redirect is
`ArticleHandler::initialize()`.

<a id="fn-r2"></a>
**r2** — Live-probed 2026-12-24 (K5, the three apps, two runs), signed in as
the Journal Editor (a preprint server's manager), `POST`
`{context}/api/v1/submissions/{id}/publications` with the title, abstract
and section: without `version` 400 "This field is required."; 0 and -1
"This must be at least 1."; 1.5 and "abc" "This is not a valid integer.";
2 and 7 taken and kept as sent; 2 again taken too, "All Versions" listing
both; no Activity Log line. "Create New Version" sends `POST`
`…/publications/{id}/version` with nothing in it. Code: the publication
schema requires `version`, an integer of at least 1, and stores it.

<a id="fn-s"></a>
**s** — Live-probed 2026-12-23 (K4, the three apps): versions 1 to 4, each
one more than the one copied; taking back 3, 2 and 1 renumbered nothing; no
version offers a control that deletes or renumbers it, and none offers
"Create New Version" while the newest is unpublished. Two tabs on version
1: the second "Yes" was taken and gave "Version 2: Unpublished" twice, and
with one of them published "Version 2: Unpublished", "Version 2:
2026-12-23". Code: `Repository::version()` writes the copied version's
number plus one and checks for no newer one; the workflow has no action
that deletes a version, and its English texts hold none for it.

<a id="fn-t"></a>
**t** — Live-probed 2026-12-23 (K4, the three apps): with version 2
published, "2025-03-15 — Updated on 2026-12-23" and the two list entries;
version 1's page under the outdated-version notice with its own date alone;
no Publication page of version 2 with a field about what changed. Code:
neither the publication schema nor any form of the version has such a
field.

<a id="fn-u"></a>
**u** — Live-probed 2026-12-23 (K2; OJS): the four rows as quoted, the issue
stored at once and kept on a reload without the page's "Save"; text typed
in "Pages" survived the window. With the issue taken off, the sentence was
right after leaving by the side menu or a reload; the page's "Save" before
that stored the old issue again. A scheduled article moved to "Vol. 1 No. 1
(2025)", published: "Scheduled for publication in Vol. 1 No. 1 (2025).", the
reader page on 404, that issue's row offering "Unpublish Issue" and no
"Publish Issue"; the way out was taken for it and for one with no issue.
Closing the window without saving failed in the page's script, "Cannot read
properties of undefined (reading 'data')", with nothing on screen. Code:
`FieldSelectIssue.vue` `notice()` and `button()`; `selectIssue()` reads
`finishedData.data.issueId` from the closed window, which a window closed by
its close button does not hand back, and takes over the answer only when it
names an issue.
Test run 2026-12-24 (Rules 14a, 14c; OJS, manager), then `TOJS/stale.js`,
four runs alike. An article assigned on the "Issue" page and scheduled from
it: "This has been assigned to …" still there after 30 seconds. One
scheduled with the issue picked on the way: "This has not been scheduled …"
with "Assign to Issue"; left by the side menu and opened again, "Scheduled
for publication in Vol. 2 No. 1 (2030)."; that sentence stood after
"Unschedule" until the page was opened again. A publish into a published
issue and its "Unpublish" were followed at once. "Pages" typed and saved on
the page left open over a scheduling (three runs): the stored issue empty,
the stored status still scheduled, no request refused, no script error; the
page opened again read "Scheduled for publication in ." with "Assign to
Issue". Code: `WorkflowPublicationForm.vue` fetches its form once per
version, so an act elsewhere leaves the form's issue as it was, and "Save"
sends it. A published version gets `WorkflowPublicationEditWarning` above
the form, which shifts the form's place in the list the page draws from, so
it is drawn and fetched anew.

<a id="fn-v"></a>
**v** — Live-probed 2026-12-24 (K6; OJS and OMP from Copyediting and
Production, OPS from Production; two runs): the side menu's active stage and
the stored one the same after a publish, a schedule, an unpublish and an
unschedule. Code: `publish()` and `unpublish()` write no stage; no stage
exists after Production.

<a id="fn-w"></a>
**w** — Live-probed 2026-12-24 (K6, two runs). OMP, read alike by the Press
Manager, Series Editor, Layout Editor and Author: "Awaiting approval." /
"The monograph will not be listed in the catalog until it has been
published. To add this book to the catalog, click on the Publication tab.";
after "Publish" the two notices; a book scheduled for 2030-01-01 the
catalog notice alone, which stayed after "Unschedule" and "Unpublish"; a
date saved on "Catalog Entry" left the banner, one emptied after an
unpublish left the catalog notice; the Copyediting book as quoted. OJS and
OPS: no such banner on any stage or publication page. Code:
`PKPApproveSubmissionNotificationManager::updateNotification()`, run by
`Repository::publish()` and `unpublish()` and not by a save of the entry
page, decides by whether the current version's `datePublished` is set, not
by its status: unset → "Awaiting approval."
(`notification.type.approveSubmissionTitle`), set → "Catalog Management"
(`notification.type.visitCatalogTitle`); unpublishing keeps the date.

<a id="fn-x"></a>
**x** — Live-probed 2026-12-24 (K6, two runs): on OJS and OMP a publish, a
schedule, an unpublish and an unschedule sent no email to the Author, the
second contributor, the editors or a reader, and left the Author's Tasks
empty; on OPS an unpost and an unschedule were as silent. "Publish Issue"
with its email box ticked wrote to every registered user, unticked to
nobody. Code: the listeners on the publish event send no mail on OJS and
OMP; OPS's is `SendPostedAcknowledgement` (note z); no mailable of the apps
announces a publication to its author.

<a id="fn-y"></a>
**y** — Live-probed 2026-12-23 (K4, the three apps): created by a manager
with no assignment, the email and the notice reached the Author, the
Section Editor (Series Editor, Moderator) and the Layout Editor (OJS, OMP),
and not the acting manager, another manager, a reviewer who accepted, one
who completed a review, a Reader or the principal contact; created by an
assigned Editor (OPS: manager), the creator too. The link is
`…/dashboard/editorial?workflowSubmissionId={id}`: a Section Editor landed
on version 2's "Title & Abstract". The "Unsubscribe" page answered "You
have been unsubscribed", and the Author got the next email; Profile ›
Notifications has no row for it. The same fault as
[docs/issues/U27-A12-review-change-email-unsubscribe-ignored.md](../../../../docs/issues/U27-A12-review-change-email-unsubscribe-ignored.md),
which names this email. Code:
`PKPSubmissionController::versionPublication()` loops over
`assignedTo(submission)`, creates `SUBMISSION_NEW_VERSION` and sends
`PublicationVersionNotify` (key `VERSION_CREATED`) from the context's
contact, unless the user blocked that notification's emails; the profile
form's categories do not list the type;
`SubmissionEmailVariable::getSubmissionUrl()` always builds the editorial
address.

<a id="fn-z"></a>
**z** — Live-probed 2026-12-24 (K6; OPS, two runs): the setting's "Send an
email to all authors." ticked on a new server; one message each to the
Author and to a contributor without an account, from the principal contact,
version 1 and version 2 with their own subject; "Preprint Posted
Acknowledgement" again on each re-schedule and re-post, and on version 1
posted again beside version 2, while the log then said "A new version was
posted."; with "Do not send an email." nothing for either version. Code:
`SendPostedAcknowledgement::handle()` returns when `postedAcknowledgement`
is off; `PostedAcknowledgement` for `version` 1,
`PostedNewVersionAcknowledgement` otherwise, to the version's contributors
with an email, with no check of the status.

<a id="fn-aa"></a>
**aa** — Live-probed 2026-12-24 (K6, the three apps, two runs): every
wording as quoted, one line per act, under the name of whoever pressed (the
press's daily check writes under "admin"); on OJS "Submission
metadata updated" stood there after "Save" in the issue window, before the
confirmation was pressed; a publish and a schedule that made the DOI each
logged one beside their own line, the two in the same second and in either
order. Code: `publication.event.published`, `.scheduled`, `.unpublished`,
`.versionPublished`, `.versionScheduled`, `.versionUnpublished`,
`.versionCreated`; the version wordings are used when the submission has
more than one version. Every `edit()` of a publication logs
`submission.event.general.metadataUpdated`; choosing an issue, making the
DOI (`VersionDois`) and, in `version()`, setting the copied primary contact
are such edits.

<a id="fn-ab"></a>
**ab** — Live-probed 2026-12-23 (K2; OJS): "Publish Issue" published the
scheduled articles, a version 2 beside a version 1 published in another
issue included; an empty date became the issue's (that day for an issue
without one), 2025-01-10 and 2030-01-01 stayed. "Unpublish Issue":
"Scheduled", readers on 404 or back on version 1. "Delete" of a future, an
unpublished and a published issue: no issue, "Unscheduled" ("Unpublished"
for version 2), the date kept. That no clock is involved is a code reading:
no app task but OMP's publishes by date (note n). Code:
`IssueGridHandler::publishIssue()` publishes every scheduled version of the
issue, submissions already published included, giving the issue's date
where empty; `unpublishIssue()` sets them back to scheduled;
`deleteIssue()` empties the issue and sets the status to queued.

<a id="fn-ac"></a>
**ac** — Live-probed 2026-12-24 (K6, two runs), the three apps: a DOI marked
registered read "Needs Sync" on the DOIs page once version 2 was published,
or the item taken back and published again; the reader site's search found
the title after a publish (on OMP and OPS once the install's jobs had run)
and not after an unpublish, nor a scheduled one; the press's OAI feed marked
the earlier version's format deleted and listed the later one's, and the
other way round after an unpublish. The ORCID deposit has no screen: it was
read in the install's queued jobs, one after a publish and after a schedule
with a verified iD under a member API (OJS, OPS), none under a public one,
none on OMP. Code: `publish()` marks the submission's DOIs stale;
`SendSubmissionToOrcid` acts on published and scheduled and returns unless
the member API is on; OMP's `canDepositSubmission()` is false;
`UpdateSubmissionInSearchIndex` runs on both acts; OMP's `publish()` and
`unpublish()` swap the publication formats' tombstones.

<a id="fn-ad"></a>
**ad** — Test run 2026-12-24 (OJS, OMP; manager, scenario 18): the menus of a
Word file and a Markdown file held "Edit", "More Information" and "Delete"
and nothing else. Code: `getItemActions()` in
`lib/ui-library/src/managers/FileManager/useFileManagerConfig.js` knows these
three alone (`FILE_EDIT`, `FILE_SEE_NOTES`, `FILE_DELETE`), by the role's
permitted actions and never by the file's type; no text of the version reads
"Send to Text Editor".

<a id="fn-a1"></a>
**f-a1** — Live-probed 2026-12-23 (K4, the three apps): note y's readers;
the Author's copy reads "…a new version of your submission, "{title}", was
created."; the description read on Settings › Workflow › Emails, "New
Version Created". Code: the loop of
`PKPSubmissionController::versionPublication()` has no role filter, though
the mailable's `toRoleIds` holds the sub-editor role alone and
`mailable.publicationVersionNotify.description` reads "This email
automatically notifies assigned editors when a new version of the
submission is created." (OPS "…the assigned moderators…").

<a id="fn-a2"></a>
**f-a2** — Live-probed 2026-12-23 (K1, the three apps): an assigned Section
Editor (Series Editor; Moderator) and Guest Editor {OJS}, none "recommend
only", on an unpublished, a published and a scheduled submission: the top
right empty; "Schedule For Publication" (OJS, OMP) and "Post the preprint"
(OPS) on the Production page landed on "Title & Abstract". A manager
assigned only as Section Editor (Moderator) or Layout Editor saw the same
(note a). Code: note a against the server:
`PKPSubmissionController::authorize()` admits manager, sub-editor and
assistant with Production access to publish, unpublish and create a
version, and `PublishHandler` the same; only `canPublish` narrows to
managers. Introduced by pkp/ui-library#418 (2024-10-03), first in
ui-library's tag `3_5_0-0`. 3.4 (read in the code): `PKPWorkflowHandler`
set `$canPublish` for any editorial assignment on Production not "recommend
only". The team's statement of intent, pkp/pkp-lib#6875: "Subeditors
(section editors, series editors, moderators) should be allowed to publish
as long as their user group is assigned to the production stage (yes by
default)." pkp/pkp-lib#13808, filed by the team's QA, is this fault; its
one comment, by a team member, defers it to a 3.5 patch release. Walked
2026-12-08 on this version's dataset installs, the three apps: `dbuskins`
(Section Editor; Series Editor; Moderator) on OJS submissions 5 and 17, OMP
book 1 and OPS preprints 1 and 2 found the top right empty and no "Create
New Version"; `dbarnes` (Editor; Press editor; the server's manager) saw
every control on the same pages, "Create New Version" a button beside
"Unpublish".
Issue report: [pkp-e2e#1209](https://github.com/pkp/e2e/issues/1209) ([docs/issues/pkp-lib-13808-section-editor-not-offered-publish.md](../../../../docs/issues/pkp-lib-13808-section-editor-not-offered-publish.md)).

<a id="fn-a6"></a>
**f-a6** — Live-probed 2026-12-23 (K4, the three apps): published on
2025-03-15 and read signed out, "2025-03-15" became "2026-12-23 — Updated
on 2025-03-15" (OMP "December 23, 2026 — Updated on March 15, 2025"), and
the next day's visit moved the first date to 2026-12-24. Saved on version
2: 2025-01-10, "2025-01-10 — Updated on 2025-03-15"; 2025-03-15, 2025-06-10
or 2030-01-01, "2025-03-15" alone; emptied, the visit's day again. With
version 2 published and version 3 in draft, "2025-03-15 — Updated on
2026-12-23" became "2026-12-23 — Updated on 2026-12-23". Code:
the reader-page handlers of the three apps take as first version the one
with the earliest `datePublished` among all versions, and a draft's empty
date wins; `date_format` of an empty date prints the current day.
Issue report: [pkp-e2e#550](https://github.com/pkp/e2e/issues/550) ([docs/issues/U49-A6-new-version-draft-rewrites-published-date.md](../../../../docs/issues/U49-A6-new-version-draft-rewrites-published-date.md)).

<a id="fn-a10"></a>
**f-a10** — Live-probed 2026-12-23 (K3, the three apps), as manager with
the interface in French (Canada): every code at the place the entry names;
the warnings' heading on the three apps with ORCID on and an
unauthenticated iD. The window's title over the codes is French
("Programmer la publication"), and so are the "Unschedule" dialog's title
and button. Code: OPS's `locale/fr_CA/submission.po` holds empty texts for
`publication.datePublished`, `publication.publish`,
`publication.publish.confirmation`, `publication.publish.requirements`,
`publication.publish.relationStatus` and its lines,
`publication.required.declined`, `author.submit.authorsCanNotPublish`,
`publication.unpublish`, `publication.unpublish.confirm`,
`publication.unschedule.confirm`, `submission.status.scheduled` and the six
posting lines of `publication.event`; OMP's for
`publication.publish.confirmation` and
`submission.submit.seriesPosition.description`; lib/pkp has none of them in
French, nor `publication.publish.warning`, the warnings' heading.
Issue report: [pkp-e2e#548](https://github.com/pkp/e2e/issues/548) ([docs/issues/U49-A10-ops-french-date-posted-raw-key.md](../../../../docs/issues/U49-A10-ops-french-date-posted-raw-key.md)), "Date Posted".

<a id="fn-a12"></a>
**f-a12** — Live-probed 2026-12-24 (K5, the three apps, two runs), note
r2's request with a text file, a text file named ".png" and a PNG named
"cover.jpg" as the cover: 400
`{"coverImage":["There was an error uploading this image."]}` each time and
one version more. On that version's entry page a changed "URL Path" was
refused, for the account that sent the request with A13's messages, for
another with "The file you uploaded could not be found. Please try to
upload it again." at the box; "Remove", then "Save", put it right.
Published as it was, the public page carried an empty cover image. Code:
`PKP\publication\Repository::add()` inserts the version before
`_saveFileParam()` stores its cover, whose `StoreTemporaryFileException`
`addPublication()` answers as a refusal without removing the row. Since
`092ec34b0f` (pkp/pkp-lib#13512, 2026-10-14). "Create New Version" sends
another request. Live-probed 2026-10-19 on this version (lib/pkp
`092ec34b0f`), the three apps, with the same answer and one version more.
Issue report: [pkp-e2e#1169](https://github.com/pkp/e2e/issues/1169) ([docs/issues/2026-10-19-pkp-lib-13512-refused-cover-version-created.md](../../../../docs/issues/2026-10-19-pkp-lib-13512-refused-cover-version-created.md)).

<a id="fn-a13"></a>
**f-a13** — Live-probed 2026-12-24 (K5, the three apps, two runs), on the
entry page: "cover.png", JPEG as ".jpg" and ".jpeg", "COVER.PNG", ".gif",
".webp" and "my.cover.png" stored; the PNG named "cover.jpg", a JPEG named
".png", ".jpe", ".jfif", an SVG and a text file named ".png" refused at
"Save" with 400, the earlier cover there after a reload; a name with no
ending or ".txt" stopped by the box. The message for screen readers is in
the foot's hidden link "Go to Cover Image: …". The journal's logo and a
highlight's picture named wrongly were refused, a category's stored. The
silent refusal is the fault of
[docs/issues/U10-A16-logo-save-refusal-no-message-under-box.md](../../../../docs/issues/U10-A16-logo-save-refusal-no-message-under-box.md),
the file left behind by a cover of another type that of
[docs/issues/U10-A22-replaced-picture-other-type-stays-public.md](../../../../docs/issues/U10-A22-replaced-picture-other-type-stays-public.md).
Code: `092ec34b0f` (pkp/pkp-lib#13512, 2026-10-14) makes the cover pass
`FileManager::isValidImage()`, which wants the name's ending to match the
contents. Live-probed 2026-10-19 on this version through the request the
page's "Save" sends, the three apps: "cover.png" stored, "cover.jpg"
refused with 400
`{"coverImage":["There was an error uploading this image."]}` and the
earlier cover kept. The question is put to the team in
[docs/issues/2026-10-19-pkp-lib-13512.md](../../../../docs/issues/2026-10-19-pkp-lib-13512.md)
(its Proposed fix).

<a id="fn-a15"></a>
**f-a15** — Live-probed 2026-12-24 (K5, the three apps, two runs), signed
in as the Journal Editor on an English and French journal: 500 for the
`PUT` of a version and for note r2's request. A version with both covers
showed the new picture in English and the earlier one in French, under the
earlier upload date; one without a cover kept none, with
`submission_<s>_<p>_coverImage_en.png` left in the public files folder. The
version the request created refused "Save" with nothing changed, "The file
you uploaded could not be found. Please try to upload it again.", and,
published, carried an empty cover image. English alone, and one picture per
language, answered 200. Code: `_saveFileParam()` runs once per language;
the first moves the file, the second finds none and passes null to
`StoreTemporaryFileException`, whose constructor takes a `TemporaryFile`,
an error the controller does not catch. Since `092ec34b0f`
(pkp/pkp-lib#13512, 2026-10-14). Live-probed 2026-10-21 on this version
(lib/pkp `68512b5fda`), the three apps, two runs, on a version without a
cover: 500 for both requests, a version more after the second, the same
file left in the public files folder.
Issue report: [pkp-e2e#1168](https://github.com/pkp/e2e/issues/1168) ([docs/issues/2026-10-19-pkp-lib-13512-one-cover-two-languages.md](../../../../docs/issues/2026-10-19-pkp-lib-13512-one-cover-two-languages.md)).

<a id="fn-a16"></a>
**f-a16** — Live-probed 2026-12-24 (K5, the three apps, two runs): 200, a
version 2 with no cover on its entry page, the moved picture in the public
files folder; a cover then saved on screen was stored, showed on the
published page and came along to version 3. Code: `add()` inserts the
version with the request's temporary file, moves the file, then calls
`edit()`, whose second `_saveFileParam()` finds no stored cover and writes
none. Since `aeacc41746` and `68512b5fda` (pkp/pkp-lib#13560, 2026-10-20).
Live-probed 2026-10-21 on OJS on this version (lib/pkp `68512b5fda`): 200,
no stored cover, the moved picture left in the public files folder.
Issue report: [pkp-e2e#1146](https://github.com/pkp/e2e/issues/1146) ([docs/issues/2026-10-21-pkp-lib-13561.md](../../../../docs/issues/2026-10-21-pkp-lib-13561.md)).

<a id="fn-a18"></a>
**f-a18** — Live-probed 2026-12-23 (K4, the three apps): under the
manager's name, beside "A new version was created.", three "Revision" lines
for a PDF galley, an HTML galley and its "figure.png", and "Submission
metadata updated"; on OMP also "The metadata for file "article.html" was
edited by {user}." for a chapter's file. Code: `version()` of the three
apps copies each file through `Repo::submissionFile()->add()`, which logs
`submission.event.fileRevised` under the signed-in user; OJS since
`dce1f05be5`, OPS `ef55e33bcd` (pkp/pkp-lib#13637, 2026-10-27). Live-probed
2026-10-28 on this version (OJS `851416bc2d`, OPS `bd0ef09fd6`): one line
"Revision "article.pdf" was uploaded for file 46." beside "A new version
was created.".
Issue report: [pkp-e2e#1148](https://github.com/pkp/e2e/issues/1148) ([docs/issues/2026-10-28-pkp-lib-13637.md](../../../../docs/issues/2026-10-28-pkp-lib-13637.md)).

<a id="fn-a19"></a>
**f-a19** — Live-probed 2026-12-23 (K1; OJS, OMP): a Layout Editor assigned
on Production, with and without the metadata permission: the top right
empty on an unpublished, a published and a scheduled submission; the
Production page's "Schedule For Publication" landing on "Title & Abstract".
Code: note a; `PKPSubmissionController::authorize()` admits
`ROLE_ID_ASSISTANT` to publish, unpublish and create a version. 3.4 (read
in the code): `PKPWorkflowHandler` set `$canPublish` for any editorial
assignment on Production, assistants included. A preprint server has no
assistant role by default.

<a id="fn-omp1"></a>
**f-omp1** — Live-probed 2026-12-23 (K3; OMP): the window's whole text the
same for an empty, a past, a future and that day's date; the book scheduled
for 2030-01-01 "Scheduled" with its page on 404. One scheduled the same way
went public at the daily check once its date had been moved to that day or
the day before (note n). Code: OMP `PublishForm` has one confirmation text for
every date; `setStatusOnPublish()` decides after the confirm.

<a id="fn-ops1"></a>
**f-ops1** — Live-probed 2026-12-23 (K3; OPS): "Scheduled" after the post
and after its date, moved to the past on "Preprint entry", with the
server's scheduled tasks run; the public page on 404; one "Preprint Posted
Acknowledgement" to the Author. "Unschedule" and "Post" after the date
posted it with the past date; with the date ahead it was "Scheduled" again;
with the date cleared it was posted, dated that day. Code: OPS
`setStatusOnPublish()` schedules on a future date and OPS's `Scheduler.php`
registers no publish task (note n).
Issue report: [pkp-e2e#545](https://github.com/pkp/e2e/issues/545) ([docs/issues/U49-OPS1-scheduled-preprint-never-posted.md](../../../../docs/issues/U49-OPS1-scheduled-preprint-never-posted.md)).

<a id="fn-ops2"></a>
**f-ops2** — Live-probed 2026-12-24 (K6; OPS, two runs): dated 2030-01-01,
"Preprint Posted Acknowledgement" with the page on 404, and again after
"Unschedule" and a second "Post"; a version 2 scheduled brought "New
Version Posted Acknowledgement" while the page showed version 1. Code:
`SendPostedAcknowledgement` runs on the publish event and reads no status.

<a id="fn-ops3"></a>
**f-ops3** — Live-probed 2026-12-23 (K1; OPS): the ungranted Author with no
"Post" on any page and "Once the moderator has reviewed your submission,
they will post your preprint or contact you." on the submitted page; a
manager opening that page of the Author's preprint read the invitation. A
granted author cannot be driven: no plugin that grants posting ships. Code:
`workflowConfigAuthorOPS.js` builds the left controls only; `canPublish`
(note a) excludes authors whatever the hook answers.

<a id="fn-ops4"></a>
**f-ops4** — Live-probed 2026-12-24 (K6; OPS, two runs): on a server made on
this version both emails end with the server's signature. With the older
code put by hand into the templates "Posted Acknowledgement" and "New
Version Posted" both ended with "{$signature}", and with
"{$contextSignature}" put back both ended with the signature. That a server
set up earlier holds the older text was read in the databases of PKP's
datasets; no such server was driven. Code: `emails.postedAck.body` and
`emails.postedNewVersionAck.body` end with `{$contextSignature}` since
pkp/pkp-lib#14083 (ops#1627, 2026-12-22); no migration touches the texts a
server has stored.
Issue report: [pkp-e2e#552](https://github.com/pkp/e2e/issues/552) ([docs/issues/U49-OPS4-posted-acknowledgement-raw-signature.md](../../../../docs/issues/U49-OPS4-posted-acknowledgement-raw-signature.md)).

<a id="fn-ops5"></a>
**f-ops5** — Live-probed 2026-12-23 (K1, K3; OPS): the header "Published"
beside "Status: Posted", for the manager and the Author; the list's name
and each row's stage; the warning on a posted version; the Production
page's box. Code: the header's bubble reads the submission's own status
label, which OPS does not reword.

<a id="fn-ops6"></a>
**f-ops6** — Live-probed 2026-12-24 (K6; OPS, two runs): "Preprint URL"
opened "Login" signed out; the Author signing in there read "The current
role does not have access to this operation.", the Moderator landed on the
preprint's workflow; the later email's link opened the public page signed
out. Code: `emails.postedAck.body` links it to `{$submissionUrl}`, the
editorial workflow address (`SubmissionEmailVariable::getSubmissionUrl()`),
while `emails.postedNewVersionAck.body` links `{$submissionPublishedUrl}`.
Walked 2026-10-02 on this version (PKP's default dataset, `dbarnes` posting
preprint 1): "Preprint URL" `…/dashboard/editorial?workflowSubmissionId=1`.
Issue report: [pkp-e2e#989](https://github.com/pkp/e2e/issues/989) ([docs/issues/U49-OPS6-posted-ack-preprint-url-opens-workflow.md](../../../../docs/issues/U49-OPS6-posted-ack-preprint-url-opens-workflow.md)).

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** One scratch context per app with a throwaway
manager and Author, because the Author's mailbox and Tasks are read for
silence; the same holds for scenarios 3, 4 and 5. On OPS every scenario has a
scratch server, its section created with `wordCount: 0`: the seeded server's
section stores no abstract word limit, and "Title & Abstract" does not open
there. A scratch submission moved to Production (any app). OJS: the submission
is seeded without an issue, and the journal's `issues[]` holds the published
issue picked. The issue window is closed, then saved untouched, on the same
submission before the issue is picked (note h, its script failure on closing
included). OPS: the button is "Post", the window "Post the preprint", the
status "Posted". OMP: the banner is read before the publish and the two
notices after (note w); the second book is moved to Copyediting only. The log
lines are under the workflow's "Activity Log" (note aa; no seeded context has
a DOI prefix, so no DOI line joins them). The Author's silence is read in
Mailpit scoped to a throwaway address, bounded by a positive control of the
test's own (a later new version's email, note y). The reader page is
`/index.php/{context}/article/view/{submissionId}` (OMP `…/catalog/book/…`,
OPS `…/preprint/view/…`), fetched signed out: 404 before the confirmation, 200
with the title after.

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** Decline a scratch submission (journal and
press: at the Submission stage, so that both sentences show, note o;
preprint server: on the Production stage), then press the publish button as
manager. OJS picks the seeded journal's published issue; the submission
keeps it (note h).

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A scratch context (note s1), on OJS with one
published issue. The first submission is a `published: true` seed. The second
is seeded with `published: true` and `datePublished` 2025-03-15; its version 2
is made on screen with "Create New Version" (no key makes a second version)
and published. Version 1 is then unpublished from its own page, chosen in "All
Versions", and the reader page fetched signed out (note q). The date line is
not asserted there: it is *Article landing page*'s A12.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** A scratch context (note s1) with a throwaway
account per role. A `published: true` seed with a `datePublished` before
today. The Section Editor (a Moderator on OPS) and the reviewer (OJS, OMP)
come from the submission scenario's `participants[]` and
`reviewRounds[].reviewers[]`; the acting manager has no assignment on it. On
OJS the seed's `issue` key names the scratch journal's published issue. The
second published submission is a plain `published: true` seed. The draft's
title is edited before the reader page is read, so that the old version and
the draft can be told apart. The draft's address is the one its "Preview"
opens (`/article/view/{id}/version/{draft}`,
`/catalog/book/{id}/version/{draft}`, `/preprint/view/{id}/version/{draft}`);
the addresses naming no version answer 404 to everyone, and a right number
followed by letters opens that version on OJS and OPS only (note r). The
email's link and the notice's landing are note y's; the email's link leads the
Author to a refusal, which is not asserted. Emails are read in Mailpit by
recipient.

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** On a scratch context (note s1), a
`published: true` seed with `datePublished` 2025-03-15 (OJS: in the journal's
published issue); version 2 is made on screen and its title edited, as in
scenario 4. The date line and the two "Versions" entries are notes i and t's;
a press prints its dates in words ("March 15, 2025"). The preprint server's
email is note z's; the journal's and the press's silence is bounded by a
positive control of the test's own.

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** A `published: true` seed (OJS: in the seeded
journal's published issue); versions 2 and 3 are made on screen (notes e, i,
s). The reader page is not read while version 3 waits (A6).

<a id="fn-s7"></a>
**s7 — scenario 7 seeding.** A roster Author's own `published: true`
submission (OPS: a throwaway Author's, posted on screen), its version 2 made
on screen by the manager. The Author's assignment stands at the app's default:
unticked on OJS and OMP, ticked on OPS until the publish unticks it (note p2).
The permission is ticked by the Journal Manager, a Section Editor's "OK"
saving nothing.

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** `participants[]` on an unpublished submission
in Production and on a `published: true` one: a Section Editor and an Editor
with `recommendOnly: true`, a Layout Editor as the Assistant, and on OJS a
Copyeditor. The Section Editor's permission to change the publication is the
role's default. On OJS all of it is on one scratch journal with a published
issue and throwaway accounts, because the seeded journal assigns its own
Editor to each new submission, with full rights beside the limited
assignment; on OMP it is on the seeded press, in no series. The Editor's own
submission is on a scratch context in both, by a throwaway account that holds
the Author and Editor roles, submits it and is named in `participants[]` as
`editor` (note b). No test asserts a deciding Section Editor's missing
controls (A2).

<a id="fn-s9"></a>
**s9 — scenario 9 seeding.** Journal: an article scheduled into an issue not
yet published. Press and preprint server: an item with 2030-01-01 saved on
the entry page, then published ("posted") on screen.

<a id="fn-s10"></a>
**s10 — scenario 10 seeding.** A `published: true` seed with `datePublished`
2025-03-15; on OJS its `issue` is the seeded journal's published one, and the
control's second article is seeded in Production with no issue. The
malformed date is note j's.

<a id="fn-s11"></a>
**s11 — scenario 11 seeding.** A scratch journal whose `issues[]` holds a
published issue and one that is not. The issue of an unpublished article has
no seed key: it is chosen on screen. The Author's silence is read in Mailpit
scoped to a throwaway address, bounded by a positive control of the test's
own; the scheduling line is note aa's, the empty date note p's.

<a id="fn-s12"></a>
**s12 — scenario 12 seeding.** One scratch journal with a published issue
and two that are not. Every article whose "Date Published" or release is
read is scheduled on screen: a seed with `published: true` into an issue not
yet published stamps its own date (scenarios.md). The article of version 2 is
a `published: true` seed in the published issue. "Publish Issue", "Unpublish
Issue" and "Delete" are the row actions of the Issues page (note ab); the
publish dialog's email box is unticked.

<a id="fn-s13"></a>
**s13 — scenario 13 seeding.** A scratch journal with one unpublished issue,
assigned to the submission on its "Issue" page before the workflow is left
open. The issue is deleted in a second tab of the same account (note o).

<a id="fn-s14"></a>
**s14 — scenario 14 seeding.** A scratch press; the second book is a
`published: true` seed whose version 2 is made on screen. The daily check is
the app's scheduled task, run by its name from the press's checkout, as
`php lib/pkp/tools/scheduler.php test --name='PKP\task\PublishSubmissions'`
(note n). The tool ends without an error for a task name it does not know, so
its "DONE" line is what shows that the check ran. It goes over every press of
the install, so the test is in the serial suite and runs alone (`@solo`; test
run 2026-12-24). The dates are the server's (UTC). The Author's silence is
read in Mailpit scoped to a throwaway address, bounded by a positive control
of the test's own.

<a id="fn-s15"></a>
**s15 — scenario 15 seeding.** A scratch server at its defaults. The
contributor without an account is added on the workflow's Contributors page
with a throwaway address to scope Mailpit by. "Relations" and its three
lines are note l's; the option reads "This preprint has been published
elsewhere.". The second server is seeded with the context key
`postedAcknowledgement: false` (note z), and its silence is bounded by the
first server's acknowledgement. No test runs the server's scheduled tasks to
show the preprint waiting (OPS1).

<a id="fn-s16"></a>
**s16 — scenario 16 seeding.** One scratch server. A throwaway Author's draft
is finished in the wizard: the page that ends it, then the author's workflow
view. The manager who is the Author is a throwaway account of the same server,
holding the manager and Author roles, submitting the preprint and named in
`participants[]` as `manager` too (note b): without that second assignment the
editorial view has no publication pages (note a).

<a id="fn-s17"></a>
**s17 — scenario 17 seeding.** The review-stage submission is seeded with
`decisions: ['sendExternalReview']` (OJS and OMP; a preprint server has no
review decision), the Production one as scenario 1's. The refusal is note
o's, the kept issue note h's, the Preview absence note d's. The page is
reloaded after the issue is taken off because the sentence follows only then
(note u).

<a id="fn-s18"></a>
**s18 — scenario 18 seeding.** Both files are uploaded through the
"Production Ready Files" list's own upload control; the suite supplies a
small Word file (`article.docx`) and a Markdown file (`notes.md`) as
fixtures. What the menus hold is note ad's.

<a id="fn-s19"></a>
**s19 — scenario 19 seeding.** One scratch context per app created with
`orcid: {enabled: true}` (scenarios.md: the "Public Sandbox" API and dummy
credentials), on OJS with one published issue in `issues[]`; two submissions
moved to Production (a preprint server: submitted) and a declined one, the
first and the declined with the submission scenario's `author` key,
`{orcid: '0000-0002-1825-0097', orcidIsVerified: false}` (ORCID's own
example iD; the iD alone, the typed-in unauthenticated state), the second
with none. The window's list and its lines are note l's; the reader page is
fetched signed out after the confirm.

<a id="fn-s20"></a>
**s20 — scenario 20 seeding.** One scratch journal created with
`orcid: {apiType: 'memberSandbox'}` (scenarios.md: dummy credentials) and
`issues: [{volume: 1, number: 1, year: 2020, published: true}]`, one
submission moved to Production with the submission scenario's `author`
key `{orcid: '0000-0002-1825-0097', orcidIsVerified: true}`, which on a
member-API journal stores a live token with the member scope, the state
in which publishing queues the contributor's ORCID deposit (note ac).
The deposit job itself is not read: no test install reaches ORCID. The
Author's silence is bounded by a positive control of the test's own.

<a id="fn-s21"></a>
**s21 — scenario 21 seeding.** On the seeded journal and press, and on a
scratch server: a `published: true` seed with `urlPath` "first-path", its
version 2 made on screen, and a second submission with `urlPath` "taken-path";
a path is unique in the journal, so the suite adds its own tag to the three
words. The Section Editor (Series Editor, Moderator) is named in
`participants[]` with `canChangeMetadata: false`; on OJS it is
`sectioneditor.ravi`, because the article's own section assigns
`sectioneditor.ana` when it is submitted and a second assignment is dropped.
The refusals are note j's, the greyed "Save" note f's.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Status, version number and "All Versions" | Workflow › Publication (all roles) | AFFW-383, AFFW-384 |
| Preview / Schedule For Publication / Publish / Post | Workflow › Publication, top right | AFFW-387..391 |
| Unschedule / Unpublish, and their dialogs | same, per status | AFFW-392, AFFW-393, AFFW-452, AFFW-453 |
| Right controls hidden without the publish gate | same | AFFW-394 |
| "Create New Version" button and dialog | same, beside Unpublish | AFFW-256, AFFW-450 |
| "Select an issue to schedule for publication" {OJS} | publish flow, and the "Issue" page's button | AFFW-447 |
| "Issue" page {OJS} / "Preprint entry" {OPS} | Publication menu | AFFW-422, AFFW-428, API-057 |
| Confirmation window | publish flow's last step | AFFW-449, AFFW-709, AFFW-710, GRID-062, GRID-107 |
| Publish / unpublish / new-version requests of these screens | API | API-057, API-065 |
| Emails | Mailpit | MAIL-031, MAIL-072, MAIL-073 |
| Notices | Tasks / workflow banner | NOTIF-035, NOTIF-037, NOTIF-050 |
| Daily scheduled-publications task (OMP-registered) | scheduler | JOB-050 |

Scope notes: this version has no counterpart of the feature's other atoms
(AFFW-423, AFFW-424, AFFW-435..446, AFFW-448, AFFW-451, VUE-084, VUE-091,
MAIL-002, NOTIF-054). API-065's `relate` operation is left to *Preprint
relations* {OPS}; only its author-inclusive re-registrations of the
publish and version routes are claimed here. API-057's `submissionPayment`
component is cited by *Payments & APCs* (rider). The Catalog Entry page's
catalog half and NOTIF-037's OMP format-approval surface belong to *Catalog
management* (riders); the publish and versions endpoint cluster of the
omnibus submissions controller is homed at
*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*
(rider both ways).

## Reference — code anchors

- `lib/pkp/classes/publication/Repository.php` — `add()`, `edit()`,
  `publish()`, `unpublish()`, `version()`, `validatePublish()`,
  `validatePublishWarnings()`, the abstract `setStatusOnPublish()`
- `{app}/classes/publication/Repository.php` — per-app
  `setStatusOnPublish()`, `validatePublish()` additions, `version()`
  cloning; OPS `canCurrentUserPublish()`
- `lib/pkp/classes/submission/Repository.php` — `updateStatus()`,
  `getStatusByPublications()`, `getCurrentPublicationIdByPublications()`,
  `canEditPublication()`
- `lib/pkp/schemas/publication.json` — the publication's fields and
  their `required` list
- `lib/pkp/api/v1/submissions/PKPSubmissionController.php` —
  `publishPublication()`, `unpublishPublication()`,
  `versionPublication()`, `addPublication()`;
  `ops/api/v1/submissions/SubmissionController.php` (author-inclusive
  re-registrations)
- `lib/pkp/controllers/modals/publish/PublishHandler.php` +
  `ops/controllers/modals/publish/OPSPublishHandler.php` +
  `lib/pkp/templates/controllers/modals/publish/publish.tpl`;
  `ojs/controllers/modals/publish/AssignToIssueHandler.php`
- `{app}/classes/components/forms/publication/PublishForm.php`;
  `IssueEntryForm.php` (OJS, OPS), `AssignToIssueForm.php` (OJS),
  `CatalogEntryForm.php` (OMP)
- `lib/ui-library/src/pages/workflow/composables/useWorkflowActions.js`,
  `useWorkflowPermissions.js`,
  `useWorkflowConfig/workflowConfigEditorial{OJS,OMP,OPS}.js`;
  `src/pages/workflow/components/publication/WorkflowPublicationVersionControl.vue`;
  `src/components/Form/fields/FieldSelectIssue.vue`
- `ops/classes/observers/listeners/SendPostedAcknowledgement.php`;
  `lib/pkp/classes/observers/listeners/VersionDois.php`,
  `SendSubmissionToOrcid.php`, `UpdateSubmissionInSearchIndex.php`
- `ojs/classes/controllers/grid/issues/IssueGridHandler.php` —
  `publishIssue()`, `unpublishIssue()`, `deleteIssue()`
- `lib/pkp/classes/notification/managerDelegate/PKPApproveSubmissionNotificationManager.php`
  — the press's catalog notices
- `lib/pkp/classes/task/PublishSubmissions.php` +
  `{app}/classes/scheduler/Scheduler.php`
