# What every feature meets on 3.5

Differences from `main` that more than one feature runs into, so that a
build-out does not find them again. Leads for a session's work, never
evidence: a spec's claim rests on its own drive. A build adds a line
when a second feature would meet the same thing (`VERSIONS.md` step 3).

## Handled in the library

- **Publishing.** 3.5 publishes a submission only from Copyediting or
  Production, and an article only in an issue. A seed with
  `published: true` and no `decisions` or `reviewRounds` therefore skips
  review first, and an article with no `issue` goes into the journal's
  current issue; a journal without one gets a published
  "Vol. 1 No. 1 ({this year})". A test that lists a journal's issues or
  a submission's decisions sees them.
- **Reviewer recommendations** (OJS) are a fixed list, stored as
  `recommendation`; `main`'s are records a journal edits.
- **The workflow side menu** lists the publication pages once, straight
  under "Publication", with no node per version, and a page's address
  carries `publication_{page}` without a publication id. A version is
  chosen on the page, with "All Versions"
  (`WorkflowPage.chooseVersion()`); `WorkflowPage.js` is 3.5's own since
  U24's build, without `main`'s version-node methods.
- **A discussion** is seeded with `tasks[]` (title, creator, participants,
  stage, message). 3.5 has no tasks, so `type: 'task'`, `owner`,
  `dateDue` and `started` answer 400; `scenarios.md` has the 3.5 half.
- **The public menus' toggles** are links, not buttons, and no entry is
  marked as the current page.
- **The menu window** (Settings › Website › "Setup" › "Navigation") is the
  older form, `#navigationMenuForm` with two jQuery UI sortable lists;
  `NavigationChromePages.js` drives its drags, which a straight mouse
  move does not (the kept `drag()` is in
  `shared/playwright/checks/U08-stable-3_5_0/K1/lib.js`).
- **A plugin's templates** are named after the journal, press or server
  of the request, so seeding code that opens a plugin's window registers
  them first (OMP's `SubmissionScenarioBuilder.php`).
- **A publication page left keeps its form on screen**, editable, under
  the new page's heading until the new page's form has loaded, and what
  is typed in it is lost. `WorkflowPage.selectPage()` waits the left form
  out: change pages through it, never by pressing the menu entry.

## Met in each feature's own tests

- **The submission wizard's steps** are Details, Upload Files,
  Contributors, For the Editors, Review; `main` starts with Upload
  Files. A test that submits through the wizard asserts `main`'s order.
  A reload opens Details again, whatever step was open.
- **Editors a section or a category names** are assigned at the wizard's
  submit in every journal, press and server, a scratch one included
  (`seed-facts.md` and `scenarios.md` say the opposite, for `main`), so
  the managers' "needs an editor" alert stays away there.
- **A context seeded with `submissionAcknowledgement: 'off'`** opens
  Settings › Workflow › "Emails" with "Do not send an email." selected.
- **`edit_tasks` is no table on 3.5** (discussions are in `queries`), so a
  kept script of `main` that reads it stops there.
- **A preprint server's section with no abstract word limit stored** (the
  seeded server's, and a new server's own one) makes the workflow's "Title
  & Abstract" answer 500. A context seeded with `sections[]` is past it:
  an entry without `wordCount` stores 0. Its "Error" window opens a moment
  after the panel's header is drawn and hides the panel from every role
  read, so an Author's panel there is opened with `openPanelSettled()` of
  the OPS `MySubmissionsPage.js`, never by the bare "View".
- **A new press** stores its author roles as Author, Volume editor,
  Chapter Author, Translator.
- **Tasks & discussions** is another screen on 3.5 (U37).
- **An editor reads a review** in the "Read Review" window ("Review:
  {submission title}", confirmed with "Confirm"); `main`'s "Review
  Details" window with "Mark as Complete" is not on 3.5. Use
  `openReadReview` and `confirmReview`; `openReviewDetails`,
  `closeReviewDetails` and `markReviewComplete` are left out of the 3.5
  page object.
- **A publication page's address written out in a test** carries
  `main`'s publication id and opens another page on 3.5. Go through
  `WorkflowPage`, or write `publication_{page}`.
- **The article page's issue step** in the workflow is headed "Issue"
  where `main` has "Publication Settings".
- **Seed keys with nothing behind them on 3.5** answer 400 or 500:
  `enablePublicComments`, `contributors` (a journal's contributor types,
  and a submission's `contributors[]`: add those on the wizard's step),
  `articleNumber` and `enableArticleNumber`, `metadata.dataCitations`,
  a JATS file's visibility, media variants, `tasks[]` with `type: 'task'`,
  `plugins.eidostheme` (3.5 ships the default theme alone) and
  `plugins.doajplugin` (3.5's DOAJ is an import/export plugin). Check
  whether the scenario is for something 3.5 does not have before
  touching the seeding code.
- **The header menus of a new journal** have no "Home" item and the item
  window no "Query Parameters".
- **The editorial side menu** has no search box and no "Content" group,
  and starts a submission from "Start A New Submission" (or "New
  Submission" for a Reader): U08's spec, Rule 30, has the whole table.
- **On a preprint server, opening "Make a Submission"** makes a Reader, or
  a user with no role there, an Author at once. A test or a script opens
  it last, and never as a seeded reader.
- **A box of an older form** carries `aria-invalid="false"` when nothing is
  wrong; only `aria-invalid="true"` or the class "error" marks one.
- **There is no Done stage** and no "Return to Workflow" or "Return to
  Done": a published submission keeps the stage it was published from
  (U24's spec, Rule 18).
- **Pressing a review stage's own entry** in the workflow's side menu folds
  the rounds listed under it, so the next press on "Review Round 1" waits
  on a hidden link; unfold it first. The group headings fold too.
- **A manager or Editor who is only the submission's Author** gets an
  "Error" window on some stage entries: press its "OK" before the next
  menu entry (`WorkflowPage.dismissErrorDialogsAsTheyCome()`).
- **"Add discussion"** is a link, not a button.
- **An option of a settings form** is found by `fieldset.pkpFormField`; a
  plain `fieldset` filter matches the outer group and presses its first
  option. The unnamed outer `fieldset` also counts as one `group` by role,
  and a field's own group has no accessible name: find it as
  `fieldset.pkpFormGroup` by its `.pkpFormGroup__legend` text.
- **`main`'s kept scripts can end with exit 0 and no facts** past the seed
  (U24's `I29`, two phases of `SW19`): read the facts file, not the exit
  code. Those that name a dataset need a dataset fleet.
- **Seed keys**: `metadata.funders` answers 400 too.
- **Publishing on the screens.** A journal's publish button reads "Schedule
  For Publication", but "Publish" on a version beside a published one. With
  no issue on the version it opens "Select an issue to schedule for
  publication" first (that window still lies over the confirmation window
  for a moment, and `pressPublishAndPickIssue()` of
  `PublishSchedulePages.js` waits it out); with one it opens the confirmation window at once, as
  a press and a preprint server do. There is no "Review Publishing Details".
  An issue just picked counts only once the confirmation window has closed
  and the workflow has read the version again: a test that presses the button
  a second time closes the window with `closePublishWindowAfterPick()`.
- **"Create New Version"** asks "Yes" or "No" and nothing else; a version has
  a number and no kind, and is chosen in "All Versions". For an
  item published from Copyediting the panel then lands on that stage, not on
  the new version: choose the version's page before reading it.
- **The Author's edit permission** on an assignment is saved by a manager
  or an Editor only; a Section Editor's "OK" saves nothing.
- **A seeded `published: true`** leaves the Author's permission to change the
  publication ticked, where a publish on the screens unticks it: a test
  about the Author's "Save" after a publish publishes on screen.
- **The site's password policy** is one box, "Minimum password length
  (characters)", on Administration › Site Settings › Site Setup ›
  "Settings"; there is no "Security" side tab. "Save" on that form sends
  nothing while "Site Name" is empty, as it is on every fleet: fill a name,
  save, and empty it again with `setSite({title: ''})`.
- **Site Settings on a site with one journal** has four side tabs,
  "Languages", "Bulk Emails", "Statistics" and "ORCID", and opens on the
  first; `ownServer()` reaches it. A seeded site always has more.
- **A new password that is too short** gets the length line alone, whatever
  the repeat holds; "The passwords do not match." shows once it is long
  enough. A test that types a short pair gets the other line.
- **The Language block's links** on the public pages leave out the test
  server's port, so pressing one leaves the server: open its address with
  the port put back (`withPort()` in
  `shared/playwright/checks/U01-stable-3_5_0/K1/k1.js`).
- **There is no "Confirm Access" page, no limit on failed sign-ins and no
  audit log**: the second server with `password_timeout` set behaves as the
  first, and `admin/confirmAccess` answers "404 Not Found".
- **"Reviewing interests" suggests a stored interest only once its whole word
  is typed**, letter case counting on PostgreSQL; a part of the word opens no
  list. A preprint server's Roles tab has the box too.
- **A new submission's first contributor carries the profile's ORCID iD**,
  so its "Edit" shows the iD with "Delete" and no "Request verification".
- **The row menu of Users & Roles and the wizard's step order** stop
  `main`'s kept scripts inside a step while the process still exits 0
  (U03's SW1, phases `contrib` and `imperson`).
- **The contributor form** has no "Contributor Type" and no CRediT roles:
  "Contributor's role" is one group of radios, and the email box reads
  "Email address". "Country" is required and empty for a seeded contributor,
  so "Save" sends nothing until one is chosen. `ContributorPages.js` is
  3.5's own in each app since U04's build.
- **The Contributors list** offers "Preview" alone to anyone whose
  assignment lacks the "Permissions" box, a Section Editor included.
- **ORCID's side** (sign-in, records, deposits) is answered on the probe
  fleet by the stand-ins in `shared/playwright/checks/U04-stable-3_5_0/`
  (`K2/orcid-stub.js`, `K3/orcid-stub.js`, `K4/orcid-stub.js`); the probe
  servers have to trust its certificate, as `K2/k2.js` says.
- **Publishing or scheduling raises no task and no email for the submission's
  Author** (OPS sends its acknowledgement emails); "Create New Version" gives
  everyone assigned the task "A new version of a submission was created".
- **Who opens a discussion or writes a reply** gets neither its task nor its
  email, and a reply's row replaces the earlier reply's.
- **The Tasks window** keeps a hidden "No Items" cell while it lists rows
  (`TasksPanel.expectSettled()`), and shows two lines of a task's sentence
  while `innerText` returns all of it.
- **The preprint wizard's `completeAndSubmitDraft()`** uploads no file unless
  told `{galley: true}`; without one or a seeded galley Review refuses.
- **A declined preprint** lands on a heading "Preprint: …", which
  `DecisionPage.record()` does not wait for; its "Delete" is on the
  "Production" entry.
- **Text typed into a wizard step right after "Continue"** can land in the
  step's first box: opening a step moves the focus there. Wait, type, and read
  the box back.
- **The reviewer form's "Recommendation" list** is `select#recommendation`.
- **The row menus of Users & Roles**: the button is "Options" in Current Users
  and "Invitation management options" in Invitations; pick an item by role and
  name, since its text is padded.
- **A member's Edit page** (`management/settings/user/{number}`): "Cancel" asks
  with the browser's own question, also with nothing changed; in the send wizard
  it is a dialog of the page.
- **A masthead change or a removed role** saves and emails the member on a press
  and a preprint server too (`main` answers with an error there).
- **The accept wizard empties what is typed** on "Create {app} account" before the
  invitation has loaded; a quick second visit gets there first. Wait for the page
  to settle, then type.
- **"Find Template" on a compose step** searches as keys are typed: `fill()`
  leaves the list as it was, `pressSequentially()` works. Picking another template
  replaces the whole text, an invitation's links included.
- **On a member's name boxes** the site's primary language, English, is open
  beside the journal's language, whatever language the screens are in.
- **The manager role's own row** on Users & Roles › "Roles" has "Edit" and
  "Remove" on 3.5. "OK" in its window, with nothing changed, takes the
  Settings pages from every manager of that journal, press or server: press
  it in a scratch one only (U07's K1).
- **`main`'s kept scripts that load page objects** through the kit's
  `app.suiteDir` get `main`'s, and stop at 3.5's wizard, publish step or
  "Cancel Reviewer": name the file under `lines/stable-3_5_0/` instead.
- **After a placed custom block is deleted**, "Save" on Settings › Website ›
  "Appearance" › "Setup" is refused until the "Sidebar" list is changed (U09's
  spec, A2): a test changes the list first. A refused "Save" there leaves the
  button grey until a field changes.
- **With two form languages** a window of the older kind opens with the primary
  language's boxes in view; the other language's show once a box has the focus
  (`RichTextBox.expectNotShown()`, `expectInView()`).
- **An older form asks before it closes** only once the changed box has lost the
  focus: press the window's heading first. After a "Save" the server refused, it
  counts as unchanged and asks nothing. Escape with the caret in a
  formatted-text box does nothing.
- **A refused older form** keeps its message for the next notice, which can come
  beside a good save, under the same account.
- **The reviewer row's menu** reads "Resend Review Request" and "Reinstate
  Reviewer"; "Confirm" in "Read Review" opens no window by itself, "Thank
  Reviewer" is then in the row.
- **Pictures in a formatted-text box** need `public_files_dir = public` in the
  checkout's `config.test.inc.php`; a file generated before that rule holds an
  absolute path and every upload answers "The public files directory was not
  found…". Correct the line by hand.
- **"Theme" has no field for the home page's parts.** A journal's home page
  shows its current issue, but no list of recent articles and no links to its
  categories (U10's spec, Rules 10, 13, 15).
- **The "Sidebar" list** on "Appearance" › "Setup" is read once per page load: a
  block plugin switched on or off changes it only after a reload.
- **A category's page, a press's catalog and a preprint list** order items
  published on one day differently from page to page: give seeded items a
  `datePublished` each before walking the pages.
- **The "Downloads" chart** on an item's page counts from the item's publication
  day: a seed with `usage[]` needs a `datePublished` before the days it counts.
- **A completed review after a decision** (OJS) has no "Read Review" in its row;
  "Review Details" in the row's menu opens the same window.
- **A press's "Cover image" box** is on the workflow's "Catalog Entry" page, and
  Settings › Press › "Categories" opens a category by a press on its name.
- **Any "Theme" save** deletes the compiled style sheets of every install that
  shares the checkout, a script's `ownServer()` included, so two timed reads of a
  colour spoil each other.
- **A refused form's foot** shows the error count and "Jump to next error" beside
  "Save"; the "Go to {field}: …" buttons are for a screen reader only, so
  `toBeVisible()` passes on them while nobody sees them.
- **A picture box that shows a picture** has no drop box and no "Upload File":
  press "Remove" first. The refused file's name stays in the page for a screen
  reader only.
- **A role without "Permit changes to Settings"** is seeded with a
  `customRoles[]` entry of `level: 'manager'`, whose box arrives unticked;
  `roles.*.permitSettings` does not do it on a preprint server.
- **A list panel's "Search"** (Announcements, the site's too) filters as keys are
  typed, with no Enter: `fill()` leaves the list as it was, `pressSequentially()`
  works. From page 2 of a list longer than thirty rows the page controls are
  gone until a reload (U12's spec, A27).
- **In a formatted-text box that holds text**, "Bold", "Italic" or "Superscript"
  pressed before typing sends the words to the start of the text (U12's spec,
  A25): type first, select, then press the button.
- **A second form language in a side panel**: its boxes are labelled with the
  language's name alone ("French"); "{Field} in French" is for a screen reader.
- **An announcement type** added or removed reaches the announcement panel only
  after a reload.
- **Two scripts that call `ownServer()` for one app in the same second** can take
  the same port, and the second then drives the first one's copy: look for
  "Failed to listen" in the own-server log.
- **A context whose primary language is French** stores a seeded user's name in
  French alone, so the name is empty on its English pages and in the From line.
- **"Languages" on a preprint server's site** marks French (Canada) "*" as
  incomplete; a journal's does not.
- **The "Publication Facts" box** (OJS) shows on a test install only with
  stand-in figures for PKP's site (`pfl-stub.js` in U13's K5), a reviewer
  assigned to a published article of the journal and, on PostgreSQL, no "Start Date".
- **"View submission"** on the preview of an article scheduled or published from
  Production opens "Title & Abstract", not the stage.
- **Keywords** follow the order typed, and an article with none in the page's
  language shows those of its own language.
- **A category's page** lists published items without the queued jobs, where
  `main` reads the search index.
- **Search** finds whole words only ("publi" does not find "publications", "publi*"
  does), and drops common words, words under three letters and numbers. The words of
  a text, HTML or XML galley are searched once the jobs have run (`seed-facts.md`
  says none is, for `main`), and an empty search box lists nothing (U15's spec,
  Rules 3 to 5).
- **Seed keys**: `metadata.plainLanguageSummary` answers 400 too.
- **Settings › "Categories"** is the older list and window (`#categoriesContainer`,
  `form#categoryForm`), with two levels and no "Select Categories" window: the workflow
  and the wizard offer tick boxes, or a typing box in a long list (U16's spec, "The
  category picker"). Letters left in the typing box choose the first suggestion on the
  way out: press Escape first (its A30).
- **`categories[]`** stores the list's order and "Title (A-Z)", as the window does, and
  answers 400 to a third level: `main`'s kept scripts that seed three stop there. Adding
  a category on screen can change the places of the others (U16's spec, Rule 2b), so read
  an order of seeded categories only, or after "Order" and "Done".
- **An older window with formatted-text boxes** never comes to `networkidle`, so the kit's
  `idle()` costs five seconds a call there; its requests answer 200 for a refused save
  too, so read the window (`label.error`), not the status.
- **"Browse Block" in `sidebar`** needs `plugins: {browseblockplugin: {enabled: true}}`
  beside it on a journal or a preprint server: without it the seed passes, the block never
  shows, and "Save" under "Appearance" › "Setup" is refused for "Sidebar".
- **`navigationMenuItems[].menu`** answers 500 (`getByArea()` returns a result set here).
- **A category filter** goes by the version readers see once an item is published, and
  changes nothing on the reviewer's list.
- **An older window's control named "Close"** is a back arrow at its top, not an "×";
  only the notices have an "×".
- **An older table in its "Order" mode** keeps the rows' arrows in the page but hidden
  (test `isVisible()`), and drags with small mouse steps from the row's left end. "OK"
  on a row's "Inactive" question puts the dragged rows back (U17's spec, A13).
- **An article with several versions** holds its section by each of them: move every
  version under "All Versions" before the section's "Delete" (U17's spec, Rule 7).
- **Funding Coordinators ticked** in a section or a category are assigned and not
  emailed, and one ticked alone keeps the managers from being told (U16's A31).
- **With one section open** the start form has no "Section" choice and shows no policy;
  the first entry of `sections[]` keeps the default policy when it names none.
- **A context's RSS 2.0 feed** answers 500 until something is published there (U18's
  spec, A1). The headless browser shows that, and any other error answer with no content,
  as a blank page; a full Chromium or Firefox shows its own error page.
- **A submission's last change**, which the web feeds sort by, is the moment it was
  submitted: publishing does not move it, on a journal either, while "Unassign Reviewer",
  "Reinstate Reviewer" and a changed submission language do (U18's spec, Rules 4a, 4c).
- **An older window's text box** counts as changed only once it has been left: leaving the
  page, Escape or a press beside the window asks nothing while the caret is still in it.
- **The status after "Unpublish"**: "Unscheduled" ("Unposted" on a preprint server) on the
  version readers would get, so on an item with one version; "Unpublished" on any other
  (U49's spec, Rule 1).
- **OAI-PMH** has a format `main` does not, `rfc1807`, on a journal; an item has one record
  whatever its versions (a press, one per publication format, and a new version's formats have
  new numbers); an article has no "Article Number" (U19's spec, Rules 10, 20, 20a).
- **"DOI Versioning"** is on a preprint server's "DOIs" tab alone, at "Yes, …"; a journal and
  a press have no such field.
- **The hosted journal's "Edit" window** refuses "Save" for a context seeded without a
  country: pick one first. "Remove" on a journal that has an article with a galley file never
  finishes and leaves it without its user groups (U59's row): use one without a file.
- **An uploaded JATS file** is read from an article's galley of a main-text component, not
  from the workflow's "JATS XML" page (U19's spec, Rule 22).
- **The "404 Not Found" page** carries none of the head's tags and no analytics script, so a
  read of a page's source there finds nothing (U20's spec, Rule 7).
- **A setting filled in the second language alone** shows on the primary language's pages too
  ("Description", "Custom Tags": U20's spec, Rules 9, 10).
- **On a preprint server only a PDF galley has a view page**: an HTML galley's link, and its
  view address, download the file (U20's spec, Rule 13).
- **A press's chapter gets a DOI at publishing** only while its own-page box is ticked, and a
  chapter with a DOI has its page whatever the box says (U20's spec, Settings bullet 15). The
  submission key `mediaFiles` answers 500 on a press.
- **"Delete Incomplete Submissions" on a submissions list** puts a disabled checkbox, seen by a
  screen reader only, on every submitted row too: `getByRole('checkbox')` counts it, so assert
  `toBeDisabled()`, not `toHaveCount(0)` (U22's spec, Rule 9).
- **A submissions list**: the heading's count follows the search and the filters, the sidebar badge
  stays; after a deletion or an upload the badge can stand five seconds behind (U22's spec, Rules 5, 10).
- **Search on a submissions list** finds an item when any one of the typed words matches, so give
  seeded titles that share a tag a word of their own to search by (U22's spec, Rule 5).
- **A file attached in "Submit revisions" or "Upload revisions"** counts as delivered at once, whether
  or not the window is finished (U22's spec, Rule 7a).
- **The "Cancel Reviewer" window's form** is `form#unassignReviewerForm`; `main`'s
  `form#cancelReviewForm` never appears.
- **Seed keys**: a submission takes `keywords`, `subjects`, `categories` and `datePublished` at the
  top level, and a `metadata` key on it answers 400. A scheduled book or preprint is
  `published: true` with a future `datePublished`.
- **"Assign Participant"** opens on the people of the first role in its list; choosing another role
  changes nothing until "Search" is pressed.
- **A preprint draft** needs a galley before the wizard lets it be submitted.
- **The filters and the sort of a submissions list** stay when another view is chosen; a search
  narrows as keys are typed, with no Enter and no chip, and there is no "Search submissions" box in
  the sidebar (U23's spec, Rules 5 to 8).
- **A stage's panel headings** are `h3`, but its discussions list ("Pre-Review Discussions", on a preprint
  server "Discussions") is an older table headed by an `h4` that loads last: `WorkflowPage.expectPanelHeadings()`
  misses it, `expectStagePanels()` reads it.
- **The decision buttons of a stage** stand at the top of the right-hand column, above "Participants", and an
  editor limited to recommendations keeps the send-to-review one on a declined submission (U25's spec, Rules 1c,
  4, A4).
- **An assigned Funding Coordinator** gets an "Error" dialog on "Submission" and on the review stage while
  "Reviewer Suggestion at Submission" is on, again after each window closed there (U31's spec, A1):
  `WorkflowPage.dismissErrorDialogsAsTheyCome()`, called before the first workflow address, presses its "OK".
- **The editor's review window** is one older form with two names: "Review: {submission title}" from the
  "Read Review" button, "Review Details: {submission title}" from the row's menu (U28's suites, S5 to S7).
- **"Add Reviewer" on a later round** offers a reviewer of the round before as "Select Reviewer" until that
  round's review is confirmed or the reviewer thanked, and as "Reassign" only after it.
- **The labels of the reviewer's past-round window** end in a colon ("Type:", "Abstract:"), so a check that an
  exact "Type" is absent passes whatever the window shows.
- **An "Edit" link in an older file list** stays disabled for some 300 ms after its window has closed, and a press
  before that is lost: `EditFileWindow` in `SubmissionFilesPages.js` waits it out.
- **"Review Discussions" on the reviewer's step 3** is an older table with the "Add discussion" link. On a press
  the seed's `tasks[].stage` is `review` for External Review and `internalReview` for Internal Review;
  `externalReview` is refused.
- **"Confirm" in the "Read Review" window** acts on a request with no review too, without a question: a draft
  kept with "Save for Later" becomes the review, and a declined request counts as completed. Open the window of
  an unfinished request to read it, and leave by "Cancel" (U27's spec, Rule 14d).
- **The "Read Review" window** (files, rating, "Confirm", its ways out, the four downloads) is
  `ReadReviewWindow` in `shared/playwright/pages/ReadReviewPages.js`, for both apps.
- **The reviewer list's "Search"** ("Locate a Reviewer") sends its request on key presses alone: after a
  `fill()` press a key that types nothing ("End").
- **A round's files and a seeded reviewer**: files uploaded after the request are not given to it; seed them
  with `reviewRounds[].files[]`, and "Edit" shows them ticked.
- **"Log Response" and "Download Review Form"** are refused to a Section Editor, Guest Editor or Funding
  Coordinator who holds no Reviewer role: act as a manager or Editor (U27's spec, Rules 15, 20).
- **Settings › Workflow › "Review"** has "Setup", "Reviewer Guidance" and "Review Forms" alone: no box about
  showing reviewers' comments publicly there, in "Add Reviewer" or in "Edit", and no "Reviewer Recommendations"
  tab. `ReviewSettingsPages.js` is 3.5's own since U29's build, without `main`'s methods for the two.
- **The daily review reminders** run for one context with the scenario task `reviewReminder` (`runTask()`), which
  answers once the emails are sent; a request is reminded once, so a second call the same day sends nothing.
- **A reminder slider** is set with the arrow keys: a second or third mouse drag may not move its handle (U29's
  spec, A24).
- **Below a journal's minimum of confirmed reviews**, "Request Revisions", "Accept Submission" and "Create New
  Review Round" first open "Proceed Without Minimum Confirmed Reviews?" (U29's spec, Rule 8d).
- **"Reviewer Guidance" with two form languages** keeps the second language's boxes in the page, hidden, and opens
  them beside the first at the "French" button; count boxes with a visible filter.
- **A "Response Options" row** has its French box only while the row is open: press its text first. A removed row
  fades for half a second, and "Save" before that keeps it (U29's spec, A23).
- **A review form with a required question** cannot be seeded on a reviewer with `status: 'completed'`.
- **After the script error of U29's A21** a page never comes to rest for the kit's `idle()` and `screen()`: read it
  with plain polls and take the snapshot last.
- **"Add Reviewer" asks before it closes** once a box other than the message was changed, through the browser's own
  question; `ReviewerRequestWindow` in `ReviewerSuggestionPages.js` has `closeAsking()` for it, and its `close()`
  and `cancel()` fail when a question comes. Its address box reads "Email address" (U31's spec, Rule 9b).
- **An unassigned Production Editor** acts on the submission and review stages as a Journal Manager does; one
  assigned as Production Editor has no access to either (U31's spec, Actors).
- **A second form language** is seeded with `context: {supportedLocales, supportedFormLocales}` in the create call;
  no French has to be ticked on screen (U31's suites, S7).
- **"Cancel Copyediting"** is the Copyediting stage's way back, on the button and on its decision page, whatever stage
  the submission goes to; `main`'s "Move to Review" is not on 3.5.
- **A file uploaded in an "Upload/Select Files" window** is in the list once its upload is complete, also when the window
  is left by "Cancel" or "Close"; only "OK" brings the stage's notice box up to date (U32's spec, Rules 3c, 5b).
- **Deleting a file deletes every copy made from it**, on later stages too: give each step of a script an upload of its
  own (U32's spec, A8).
- **After an older window has closed** over the workflow panel, the panel's tables are out of role queries: read "Draft
  Files" and "Copyedited Files" by CSS, or reopen the page first.
- **With no Author among the participants** a decision has no "Notify Authors" page, and "Cancel Copyediting" no step at
  all: a walk that waits for "Skip this email" hangs there.
- **"Request Copyedit" and the other extra messages** are templates inside their stage's "Discussion (…)" email on Manage
  Emails; a search of its list does not find them.
- **A role's "Edit" window** keeps the "Stage Assignment" boxes in the page, hidden, for the manager-level roles and the
  Reader: test `isVisible()`.
- **"Delete" on a discussion** is offered to manager-level people only: a Section Editor's own row has "Edit" alone.
- **A cancelled internal round on a press** is seeded with the decision `cancelInternalReviewRound`; `cancelReviewRound`
  after `sendInternalReview` answers 500.
- **A journal's Production notice box** changes when the entry is opened from another entry of the workflow's menu, or after
  a reload; a press on "Production" while it is open changes nothing (`ProductionStagePage.reopenProduction()`; U33's
  spec, Rule 3c).
- **"Schedule For Publication" on "Production"** stands at the top of the right-hand column, and is not there before the
  stage begins; the way back is "Back To Copyediting" (U33's spec, Rules 6 to 7b).
- **A Journal or Press Manager seeded as a participant in that role** has no row under "Participants" and reads no notice
  box: check such a seed in the database, not on the panel. A preprint server lists its manager.
- **A limited (recommend-only) editor** is seeded with `participants[].recommendOnly`; no "Edit Assignment" window is needed.
- **A seeded galley's file on a preprint server** is `preprint.pdf`; `article.pdf` answers 400 there.
- **On the decision page, "Find Template" and the "Search" of "Insert Content"** search as keys are typed, with no Enter:
  type with `pressSequentially()`, since `fill()` finds nothing (`ComposerPage.searchTemplates()`, `searchInsert()`;
  U34's spec, Rules 5, 7). "Find Template" is refused to a Section Editor, a Guest Editor and a Moderator.
- **A decision with one page** ("Decline Submission" on Submission or with no submitted review, every decision of a
  preprint server) draws no list of steps, and its heading may be the decision's name alone; the list stays in the page,
  one or two pixels high, so `toBeVisible()` passes on it (`DecisionWizardPage.expectNoRail()`).
- **After "Record Decision"** the closing window has one link, "View Submission Summary", which opens the stage the
  submission now stands in; a decision page opened by a typed address ends on "View Submission" and "View All
  Submissions" instead (U34's spec, Rule 11).
- **A decision on a published submission** opens its page; "Record Decision" is what refuses it, in an "Error" window (U34's
  spec, Rule 10). A submission's "Accept Submission" copies each ticked file, with a "Revision … was uploaded" line in the
  Activity Log for each, beside the one an upload on screen leaves.
- **The "Request Revisions" window** opens again with the option chosen before, until the page is reloaded: tick the option
  each time (U34's spec, Rule 14).
- **A full-page picture taken with the caret in a decision's letter** swallows the next press of "Continue": press the page's
  heading first.
- **The dashboard shows 30 rows a page**: a scratch context with more submissions needs its search box to find one.
- **A predefined message** chosen in "Assign Participant" or "Notify" before "Message" has loaded is lost without a word, at a
  script's speed on an ordinary link too: `NotifyWindow.expectOpen()` waits for the editor (U35's spec, A20).
- **The email and the discussion a predefined message opens** carry its subject, not the name the list shows ("Index Requested"
  goes out as "Request Index"; U35's spec, Rule 5), and the list keeps the letter in "Message" when set back to its blank entry.
- **A stage's discussions list** shows a message sent from "Participants" once the stage's entry is opened again
  (`ParticipantsPanel.reopenStage()`), with no page load.
- **A predefined message a manager added** is seeded with the context key `emailTemplates[]`, 3.5's alone; `taskTemplates[]`
  answers 500.
- **"Search" in "Assign Participant"** drops the person chosen, so choose the person last; the choice button alone chooses.
- **Saving a role's "Permit submission metadata edit."** rewrites the assignments already made in that context: keep a control in
  another one.
- **"OK" on the form of a manager-level role** (OJS, OMP), with nothing changed, gives it every stage: "Assign" then offers it
  everywhere (U35's spec, Settings).
- **A manager's own submission** has no "View" on the editorial dashboard; the editorial view opens by its address,
  `dashboard/editorial?workflowSubmissionId={id}`.
- **A file line on the Activity Log** for a revision, a rename or a details save gives the name the file had before the change, and a
  revision line's "Download" fetches the version that was replaced (U38's spec, Rules 6, 6a).
- **"Login As" leaves no trace under "User"** on the Activity Log: an event line names the person signed in alone, with no
  "(acting as …)"; an email line names the person acted as (U38's spec, Rule 4b).
- **The submission's "Notes"** keep no fixed order: find a note by its text. A typed note counts as changed only once the cursor has left
  the box, so type with the keyboard and press the heading before testing a question (U38's spec, Rules 10, 10d).
- **`WorkflowPage` on a preprint server** needs `publicationGroup: 'Preprint'`; without it every publication step waits for "Publication: …".
- **A file row's menu** on a workflow list reads "Edit", "More Information", "Delete"; `main`'s "Update File Details" and
  "Send to Text Editor" are not on 3.5, and neither is a "More Information" in a galley's menu (U36's spec, Rule 2).
- **A pressed "Download"** in an older list, a file's "History" or the Activity Log is dead for about two seconds and the list
  is then drawn again: wait three seconds before the next one, or the page's script fails. A link found by
  `a[href*="download-file"]` is lost meanwhile: find it by role and name.
- **"Cancel" on a new galley's first file** (a journal) answers 500 and the window stays: leave it by "Close" (U36's OJS1).
- **With two submission languages** a file whose upload wizard's step 2 was saved counts as renamed for everybody but its
  uploader; a seeded file does not.
- **Seed keys**: a press refuses `resubmitInternal` as a seeded decision (400).
- **With one form language** the multilingual boxes of an older form ("Description" to "Contributor or sponsoring agency" of a
  file) have no accessible name: find them by the words drawn with them (`field()` in `SubmissionFilesPages.js`).
- **"Add a file" and "Edit" opened from "View Document Library"** (the submission's "Library") sit inside an element marked
  `aria-hidden="true"`, so role locators find nothing in them: `LibraryFileWindow` in `LibraryPages.js` finds them by CSS.
- **A library list** is drawn again two seconds after a download from it: wait that out before the next press there (U39's spec,
  A9, A12). Neither its heading "Files" nor a file's icon shows on screen, though the page holds both.
- **A context closed to visitors** (`restrictSiteAccess: true`, or `context: {enabled: false}`) sends a signed-out person to Login
  from a library file's public address too (U39's spec, Rule 10d).
- **A contributor's institutions have no fixed order** after a second save, in "Edit" and on the published page: compare them as a set (U41's
  spec, A40). The email box reads "Email" or "Email address", by the order in which the server's disk lists two files (A19).
- **"Add Contributor" can open with a role other than "Author" chosen** once a role's window was saved: choose the role by name (U41's spec,
  A43). A preprint server with its one install role has no "Contributor's role" field.
- **The institution box on the contributor form** picks the typed text as the cursor leaves it, and the form grows: leave the box before
  pressing "Save" (U41's spec, A39). A registry pick's "Add" raises an "Error" dialog unless its record was seeded with the site key `rors`.
- **Contributors past the submitter's own** are added on the form; a long list is quickest made by repeating `<author>` in a Native XML export
  and importing it (U41's kept `K4/k4.js`, part `many`).
- **An Assistant (a Copyeditor) has no "Publication" group** while the submission stands at a stage that is not theirs: seed it at Copyediting.
- **An editor who holds an "Anonymous Reviewer/Anonymous Author" review of the submission** sees empty Contributors and galley lists (U41's spec, A48).
- **"CRediT Plugin"** (a journal, a preprint server) is off at the start; switched on, it adds "CRediT Roles" at the end of the contributor form.
- **Removing an Author-level role** on Users & Roles deletes the contributors who hold it (U41's spec, Rule 13).
- **"Notify" sends its email** with the subject "A message regarding {journal name}", whatever predefined message was chosen.
- **The workflow's "References" page** is one box and "Save" (U42's spec): `ReferencesPage` in `CitationsPages.js`, 3.5's own, whose
  `chooseVersion()` waits for the old box to leave, the one sign between two versions with the same list.
- **The wizard's save leaves up to half a second after** "Continue", the step rail or "Save for Later", so a read of "Review" right after the
  press still shows the old text; the References box and the title, keywords and abstract leave as two saves.
- **The wizard's forms never show their foot**: "Please correct one error." and "Jump to next error" are in the page and hidden, on "Details" too.
- **A press's "Details" step** has a second section, "Chapters", with a table of its own: a read that a step holds "no list" counts it.
- **The dashboard's view names** in an address: `initial-review` is "All in submission stage", which lists a manager's drafts; an unknown name opens
  "Assigned to me" without a word.
- **"DOIs" › "Bulk Actions" › "Export DOIs"** answers 400 on a test install (it fetches a schema): `checks/U42-stable-3_5_0/K2/doi-xml.php`
  prints the registration XML.
- **The workflow's "Metadata" page** closes the second language's column at
  "Save", but keeps it when reached from "Title & Abstract" in the side
  menu: open the page by its address. Never press "Save" twice on one opened
  page after a term was added twice, a Thema category was picked (OMP) or a
  list was filled in the second language alone: the list is empty by then and
  the second save deletes it (U40's spec, Rules 3, 7a and 7c). Open the page
  again first.
- **A formatted one-line box** (Title, Subtitle): after a pick in its
  "Formatting" menu the next click in the same box only closes the menu.
  Click another box first.
- **"Permissions & Disclosure"** is opened by its side-menu entry; an address
  with `publication_{id}_license` lands on the stage's page.
- **"Other license URL"** (Settings › Distribution › "License") is chosen by
  putting the focus in its address box, the Tab key included: choose the
  license last, with no Tab after it.
- **The role in a copyright holder's "(Author)"** is written in the interface
  language of whoever publishes or resets.
- **Seed keys**: `metadata.fundingStatement` answers 400 too.
- **Seed keys**: a submission's `issue` counts only with `published: true` and is ignored without a word otherwise. Put an
  unpublished article in an issue on its "Issue" page › "Assign to Issue".
- **The older windows of a galley, chapter, publication format and format file** (jQuery UI tabs): wait until the first tab
  shows its form before pressing another tab, or the header "Close" asks about changes nobody made
  (`openWindow()`, `openTab()` in `shared/playwright/checks/U44-stable-3_5_0/K1/lib.js`).
- **A press's masthead "Save"** sends nothing while its "Country" is empty, as it is on a seeded press: choose one first.
- **A chapter's own page** is at `/catalog/book/{id}/chapter/{n}`; another ending shows the book page with no error.
- **The label "Email address"** reads "Email" on some installs: `lib/pkp` defines `user.email` twice and the order of the locale
  files on the disk picks one (`main`'s U41 A19). Match `/^Email/`, never the whole label; CI's machines show either.
- **The DOIs page** lists works at Copyediting, Production or published only, on a journal and a press; a preprint server's lists every
  preprint, declined ones and drafts too. The expanded view has "Type" and "DOIs" alone, no status, so a chapter's, format's or galley's
  status is read by ticking its kind alone and reading the item's badge (U45's spec, Rules 15, 17).
- **"DOIs" in the side menu** comes and goes with the next page load after "Setup" is saved: reload before asserting it.
- **An exported or deposited DOI file** needs the agency's published format: a copy from `ownServer()` with `[proxy]` naming the stand-in
  `crossref-stub.js` gives it, as `checks/U45-stable-3_5_0/K5/k5.js` does; never run the job tool through `cli()` beside it, spawn it.
- **"Registration Agency"** reads "None" once an agency plugin is ticked (`seed-facts.md` says an empty box, for `main`); a second agency
  picked before a reload adds its block under the first, so reload between two picks (U45's spec, Rule 35).
- **A chapter's, format's and file's rows** on a press's DOIs page and "Publication Formats" page change places when a format is saved: read
  them by name.
- **Seed keys**: `doiCreationTime: 'immediate'` and `peerReview` in `enabledDoiTypes` answer 400; `doiVersioning` is accepted on a journal and a press
  too, where no screen has the field.
- **`main`'s kept check scripts that open a workflow page by its address** use `publication_{id}_{page}` and record nothing past the
  seed here, still ending with exit 0 (U44's and U46's builds lost an hour each to such reruns): run a scratch copy with the key
  written `publication_{page}`, or drive the lines fresh from the start.
- **The galley list** (`[data-cy="galley-manager"]`, `workflowMenuKey=publication_galleys`): a remote galley and one without a file
  have no icon before the label, and no galley's menu has "More Information" (U46's spec, Fields).
- **"Dependent Files" of a published version's galley** has no "Upload File": seed the galley unpublished, add the file, then publish
  (U46's spec, Rule 10).
- **Each version has its own copy of a galley's file**, its dependent files too, and "Create New Version" logs an upload for each (U46's
  spec, Rule 11).
- **A Moderator whose "Permissions" box is unticked** is refused on every version that is not posted, a later one included, and
  "Unpost" does not give the Author the box back (U46's spec, Actors, OPS2).
- **An unscheduled article keeps its future issue**, and the publish button then asks for none and schedules it again: use a second
  article for "published", or change the issue on its "Issue" page first.
- **An issue's "Date Published"** (a jQuery date picker) set with `fill()` is dropped by a save that answers 200: type it, and read the
  hidden field back.
- **An upload on "JATS XML"** shows no notice, and a refused one leaves the loading sign: wait for the page's own line. The version's page
  is opened by its side-menu entry (U48's spec, Rules 3 to 4a).
- **An accepted "Save" on "Issue Data" or "Access" closes the whole "Issue Management" window**, so a test opens it again for the next step
  (U50's spec, Rule 6); a refused one empties the cover's part of the form (its A36).
- **After "Delete" on the current issue no issue is current** until "Current Issue" is pressed on one or the next is published (U50's spec,
  Rule 19): publish or press before reading "Current" or the home page.
- **`IssuesPages.js`' `typeDescription()`** fails on a journal with two form languages: type into the language's own editor.
- **A scratch context enrols `admin` as a manager.** With no role there a Site Administrator has no side menu on that journal's pages, and
  the pages open by their addresses alone (U50's spec, Actors).
- **A version's number** is the column `publications.version` here; `version_major` and the rest are `main`'s, and a kept script that reads
  them stops there.
- **`getByRole('group')` in a settings form** counts the unnamed outer `fieldset` round the fields, a plain `div` on `main`: count the groups inside that group. A titled group ("Setup", "Manual Fee Payment") has no accessible name either: find it by its `.pkpFormGroup__legend` text, as `PaymentSettingsTab.group()` does.
- **An issue made before its journal required subscriptions** stays "Open access", its articles with it: choose the mode first, or seed `accessStatus` on a
  journal that already requires them (U51's spec, Rule 3; an open journal's seed refuses the key).
- **A Site Administrator with no role in the journal** is refused restricted galleys like a Reader (U51's spec, Rule 11a).
- **A date typed into an older window's date box** that does not exist or is in another format is not refused on "Edit": the old date stays under "Your changes
  have been saved." Read the saved date back (U51's spec, Rule 19).
- **A date some months on from a month's last days** runs into the month after ("Delayed Open Access", "Renew"): a test computes it as `mktime()` does (U51's
  spec, A38, A43).
- **The users list's search** (Users & Roles) answers to key releases alone, with no Enter: `fill()` leaves the list whole, `pressSequentially()`
  works (U53's spec, Rule 6a). An account with a preferred public name stands there under that name: find a row by its email.
- **"Email" on a disabled user's row** answers 500 under an "Error" window, and enabling the account comes first (U53's spec, A26).
- **The "Confirm" dialog of "Merge user"** has no paragraph inside: read the dialog's own text.
- **The Users XML import** wants, in every `<user_group>`, `<show_title>` and `<masthead>` too; without one it answers 500 with no message.
- **Seed keys**: `userComments` answers 500 too, and a discussion's participant who is not assigned to the submission's stage is refused: make
  them the submitter or list them in `participants`.
- **A tab of Users & Roles reads its roles and members when the page loads**: a role created or removed on "Roles" reaches "Notify" only
  after a reload (U55's spec, Rule 10a).
- **After the browser's Back, Chromium draws a settings form as it was left** while the page holds the stored values, so a tick that shows is
  not saved by "Save": reach a form by the menu or a reload before reading it (U55's spec, A9).
- **The "Roles" list** (Users & Roles) shows a pressed stage box, a saved role and a removed one at once, and every row has "Edit" and
  "Remove", the first included: no reload, no `replayWhenFirstRow()` (U54's spec, Rules 5, 8, 21). A role still has no fixed place: find it by name.
- **"Stage Assignment" in a role's window** folds away over 0.7 seconds after a level change or on opening: read it once nothing is animated
  (`RoleWindow.chooseLevel()` and `expectReady()` wait).
- **A role window closed by Escape with the caret in a changed box** leaves the page marked as changed: the next `goto` raises "Leave site?"
  (U54's spec, A20).
- **With "Present a masthead based on user enrollments" unticked** the role window has no "Consider role in masthead list" at all.
- **"Manage Emails"** lists 67, 57 and 18 emails (journal, press, preprint server) and narrows as keys are typed, with no Enter: `fill()`
  leaves the list as it was, `ManageEmailsPage.search()` types (U56's spec, Rules 6, 7).
- **The messages of a stage's discussions and of "Assign Participant"** ("Request Copyedit", "Galleys Complete", "Assign Editor") are further
  templates inside the four "Discussion (…)" emails of "Manage Emails"; Settings › Workflow has no tab for them, and a removed one is back only
  after "Reset All" (U56's spec, Rules 10, 17, 19).
- **An emptied "Signature"** (Settings › Workflow › "Emails") takes its field off the tab for good, with a page script error on every load: a
  test empties it last and opens the tab with `{signature: false}` after it (U56's spec, A14).
- **An email asked for outside a journal** (the site's Login, Register and profile pages) carries the installed text, whatever the journal's
  template says (U56's spec, Rule 11a).
- **A change on the site's "Languages" list** saves every journal's lists again and unticks the submission languages the site has not
  enabled (U57's spec, Rule 3c, A1): a script that installs or disables a language runs on `ownServer()`, or alone on the fleet.
- **"Change Language" with a submission open** from the Dashboard closes it, and in the wizard goes back to "Details" (U57's spec, Rule 20c):
  open the submission again after the switch.
- **"1/2 languages completed"** is the hint of the globe icon at a box of a Settings form and shows while the pointer rests on it
  (`SettingsForm.expectLanguagesCompleted()`).
- **The asterisk of an incomplete translation** on the site's list: none on a journal's French (Canada), one on a press's and a preprint
  server's, none on German in any app (U57's spec, Rule 6).
- **A preprint server created with French** stores French "For Readers", "For Authors" and "For Librarians" texts, but has no tab and no public
  page that shows them.
- **The "Components" list** (Settings › Workflow › "Submission") shows only as many rows as "Items per page", 25 on a new journal, and says nothing of
  the rest (U58's spec, A16). Added components share first place with the main one: name the `genre` of a galley or a file in a seed, or it can take one.
- **A press's "Metadata" tab right after "Save"** shows items as ticked that are saved unticked, while "Enable subject metadata" is unticked: reload, press
  "Metadata" again, then read (U58's spec, Rule 11b).
- **A language ticked on "Create Journal"** is ticked under "UI" alone: the forms have no boxes for it until "Forms" is ticked on "Languages".
- **There is no address for a context's components** (`/api/v1/genres` answers 404 to everyone): read them on the "Components" tab (U58's spec, Rule 28).
- **The journal form's labels** read "Journal title" and "Journal initials" ("Server title", "Server initials" on a preprint server; a press has
  "Press Name", "Press Initials"), in Hosted Journals, the Settings wizard and "Masthead" alike (U59's spec, Fields).
- **The "Confirm" window of Hosted Journals' "Remove"** holds its question as bare text, with no paragraph; after a removal that failed its
  buttons stay greyed and Escape closes it (U59's spec, Rule 14).
- **The Settings wizard's "Installed Plugins"** answers a Site Administrator with no manager role in that journal with a browser alert at each
  box, and nothing changes; a scratch context enrols `admin` as a manager, so the box works there.
- **A journal's path** holds 32 characters at most; a longer one fails on the server with no message under "Path" (U59's spec, A16): keep a
  tag that becomes a path short.
- **PKP's version answer.** A newer, same, older, broken or slow answer from PKP's site is served to an `ownServer()` copy whose `[proxy]` points at
  the stand-in `crossref-stub.js` of `checks/sync/pkp-lib-13508`: part `release` of `checks/U61-stable-3_5_0/K1/k1.js`.
- **The routine tasks' midnight** with the built-in task runner is that of PHP's `date.timezone`, never `[general] time_zone`; no configuration key
  moves it (U61's spec, Rule 21a). Parts `zone` and `utc` of `checks/U61-stable-3_5_0/K4/k4.js` wait for a full UTC hour.
- **Installing plugins** cannot be limited: the configuration file has no
  `allow_plugin_install` line, and adding one changes nothing, so the Site
  Administrator can always install, upgrade and delete plugins.
- **A `published: true` seed** sits at the stage its last decision left it in (Production after "Send To Production", Copyediting after
  "Skip Review"), and that stage's filter of a submissions list finds it.
- **A users XML file** needs `<show_title>` and `<masthead>` in each `<user_group>`: without one the import answers 500 and its "Results" tab is empty.
- **The search box of an import/export tool's list** narrows as keys are typed; Enter starts an export or empties the box: type and wait (U63's spec,
  Rule 14, A35).
- **DOAJ** is the import/export plugin `DOAJExportPlugin` alone: no "DOAJ Plugin" to switch on, no "Publications" tab, no "Needs Sync", "Submitted"
  or "Error" status. Pressing its buttons with no row ticked, or opening its list while a published article has no issue, ends on a server error.
  `doaj-stub.js` of `checks/U63-stable-3_5_0/K5/` stands in for DOAJ on an `ownServer()`.
- **An element at the end of a tab strip**: with two or more results tabs the next tab lies over an earlier one's "Close" (U63's spec, A31), and
  choosing a results tab runs its import or export again.
