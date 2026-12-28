# After a password change in another browser, an open page reports a decision or a save as done and never stores it

- **Severity** high
- **Effort** small
- **Kind** defect
- **Crash** script
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP (code; another cause; only a review's saves)
  - 3.3: none (code; a password change leaves the other browsers signed in)
- **Introduced** `pkp/pkp-lib#9596` for `pkp/pkp-lib#9566` · [5b34729cfd](https://github.com/pkp/pkp-lib/commit/5b34729cfd6d19c78f6d6dd834c152a3a77d6110) · 2024-04-17 · Touhidur Rahman (touhidurabir)
- **Upstream** none found (2026-12-28)
- **Tracked in** U03 [A25](https://github.com/pkp/e2e/blob/main/docs/specs/U03-user-profile.md#a25)
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-28: severity raised from medium to high, because "Record
Decision" was found to report a decision that is not recorded.

## Summary

A password change signs the account out of its other browsers, but a
back-office page still open in one of them does not say so, and the first
thing the user does there is lost. Some pages report it as done: "Record
Decision" says that the submission is declined and the author notified,
and a settings form shows "Saved", though nothing is stored or sent.

Others give no answer: "Save for Later" and "Submit Review" on a review
keep a spinner turning, and a tab on the Profile page stays empty. A
second try, where the page allows one, is refused with a message such as
"Login required."; an ordinary expired session is not this fault.

## Impact

- **Lost**: the one action. A decision, a settings change, a Profile
  change or a reviewer's typed review is not stored. An author in the
  submission wizard loses a change only by stopping there: when they type
  on, the next save fails with an error, and the wizard offers the text
  as "Unsaved Changes" after they sign in. Nothing saved earlier is lost.
- **Who**: any user who changes their own password while a back-office
  page is open in another browser or on another device: on the Profile
  page, through "Reset Password", at sign-in when asked to, or, for an
  administrator, by editing their own account in the "Settings wizard".
  When an administrator sets someone else's password, that user's next
  action shows "Login required.", so they are not affected.
- **Way round**: reload the page, sign in with the new password and do
  the work again; but nothing tells the user to.

This is rarely met: it takes a password change made elsewhere, and only
the first action after it is lost. It is still high, because a core task
fails while the page says that it succeeded.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS). Each group of
  steps below changes a user's password, so each starts from a freshly
  loaded dataset.
- Two browsers that do not share cookies (or a normal and a private
  window), called A and B below.

"Change the password in A" below means: in A, sign in as the user named,
choose "Edit Profile" in the user menu and press the "Password" tab; type
the present password (the username twice) in "Current password" and
`h15eNewPass1` in "New password" and "Repeat new password"; press "Save".
"Your changes have been saved." shows.

Recording a decision:

1. In B, sign in as `dbarnes` and open a submission: OJS 4, "Computer
   Skill Requirements for New and Existing Teachers"; OMP 3, "The
   Political Economy of Workplace Injury in Canada"; OPS 1, "The
   influence of lactation on the quantity and quality of cashmere
   production"
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=4`).
2. Press "Decline Submission". The page "Decline Submission" opens with
   its email to the author. Leave B there.
3. Change the password in A as `dbarnes`.
4. In B, without reloading, press "Record Decision".
5. In the window that opens, press "View Submission Summary", sign in
   with `h15eNewPass1`, and open the submission again.

**Expected**: step 4 says that the decision was not recorded because the
session has ended, or takes B to the Login page.

**Observed**: at step 4 a window says that the decision is made (OJS):

```
Submission Declined
The submission, Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice, has been declined and sent to the archives. All notifications have been sent, except any you chose to skip.
View Submission Summary
```

The request was answered with the Login page:

```
POST /index.php/publicknowledge/api/v1/submissions/4/decisions
  302  Location: /index.php/publicknowledge/en/login?source=…decisions
GET /index.php/publicknowledge/en/login?source=…
  200  text/html (the Login page)
```

At step 5 the submission is still in its stage, "Decline Submission" is
offered again, and the author got no email. Without step 3, step 4 shows
the same window, and the submission is declined.

Writing a submission:

1. In B, sign in as `ccorino` (OMP: `aclark`) and open
   `/index.php/publicknowledge/en/submission`. Choose "English", type
   `first title` in "Title", choose the section "Articles" (OJS), tick
   the two boxes and press "Begin Submission". Press "Continue" until the
   "Details" step shows [3.5: it is the first step].
2. Change the password in A as the same user.
3. In B, wait until the wizard's footer reads "Last saved 1 minute ago".
   Then select the whole "Title" and paste `second title` over it in one
   go. The wizard saves by itself within a second.
4. In B, reload, sign in with `h15eNewPass1` and go to "Details" again.

**Expected**: step 3 says that the change could not be saved.

**Observed**: at step 3 the wizard's footer reads "Last saved 5 seconds
ago" and no message shows. The save, `PUT …/api/v1/submissions/<id>/publications/<id>`,
was answered `302` to the Login page. At step 4 "Title" reads
`first title`.

Writing a review (OJS and OMP):

1. In B, sign in as the reviewer `agallego` (OMP: `alzacharia`) and open
   the review of submission 7 (OMP: 2),
   `/index.php/publicknowledge/en/reviewer/submission/7`. Accept it and
   go on to step 3, "Download & Review". Type a comment, and on OJS
   choose a recommendation.
2. Change the password in A as the same user.
3. In B, press "Save for Later". (With another reviewer, `amccrae`, OMP
   `gfavio`: "Submit Review", then "OK".)
4. In B, reload and sign in with `h15eNewPass1`.

**Expected**: step 3 says that the review could not be saved, and leaves
the comment on screen.

**Observed**: at step 3 a spinner turns, "Save for Later" and "Submit
Review" stay greyed, and no message shows. `POST …/reviewer/saveStep/7?step=3`
was answered `302` to the Login page. At step 4 the comment box is empty
and the review is not submitted.

Opening a Profile tab:

1. In B, sign in as `dbarnes` (password `dbarnesdbarnes`) and choose
   "Edit Profile" in the user menu
   (`/index.php/publicknowledge/en/user/profile`). "Identity" shows.
2. In B, press the "Contact" tab, then the "Identity" tab again. Leave B
   on this page.
3. Change the password in A as `dbarnes`.
4. In B, without reloading, press the "Roles" tab.
5. In B, press the "Contact" tab.
6. In B, reload the page.

**Expected**: step 4 says that the session has ended, or takes B to the
Login page, as the reload in step 6 does.

**Observed**: at step 4 "Roles" is marked as the open tab and its area
stays empty; nothing else changes and no message shows. The browser logs
an uncaught error, and the page's script stays busy from then on:

```
Uncaught SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

The tab's request was answered with a redirect to the Login page, whose
HTML the tab's script tried to read as JSON:

```
GET /index.php/publicknowledge/$$$call$$$/tab/user/profile-tab/roles?_=…
  302  Location: /index.php/publicknowledge/en/login?source=%2Findex.php%2Fpublicknowledge%2F%24%24%24call%24%24%24%2Ftab%2Fuser%2Fprofile-tab%2Froles%3F_%3D…
GET /index.php/publicknowledge/en/login?source=…
  200  text/html (the Login page)
```

A first press on a tab opened there before ("Contact" at step 4 instead
of "Roles") fails the same way, but marks "Contact" open with the form
loaded in step 2 still showing.

At step 5 a browser alert reads "Login required."; after "OK", "Contact"
is the open tab and still shows the form loaded in step 2. Step 6 shows
the Login page. Control: in A, the browser that changed the password,
"Contact" and "Roles" open as usual.

Step 3 can be any other way the account's own password changes, with the
same result at step 4:

- "Reset Password": the link on the Login page, then the one in the
  email.
- At sign-in: `admin` ticks "Change Password" on the user's "Edit User"
  window, and the user signs in in A and sets a new password there.
- On one's own row: with `admin` in both browsers, in A Administration ›
  "Hosted Journals" (OMP: "Hosted Presses", OPS: "Hosted Servers") › the
  arrow beside the journal › "Settings wizard" › "Users" › the arrow
  beside `admin` › "Edit User", and a new password typed twice.

Control: when `admin` sets the password of `sberardo` in that window, the
first tab press in `sberardo`'s browser raises the alert "Login
required.", with no script error.

Saving a Profile tab: after step 2, in B press "Contact" again and type
`555 0115` in "Phone"; do step 3; then in B press "Save". The save's
`POST …/profile-tab/save-contact` is answered `302` to the Login page,
"Save" stays greyed with its spinner turning, and no message shows.
After signing in again "Phone" is empty.

Searching a list:

1. From a freshly loaded dataset, in B sign in as `dbarnes` and open
   "Settings" › "Website", tab "Plugins". The "Installed Plugins" list
   shows.
2. Change the password in A as `dbarnes`.
3. In B, without reloading, press "Search" in the list's header, type
   `hkk7` in the box and press the "Search" button under it.
4. In B, press the "Search" button again.

**Expected**: step 3 says that the session has ended, or takes B to the
Login page.

**Observed**: at step 3 the search box stays open with `hkk7` in it, a
spinner turns beside "Search", the list is unchanged, and no message
shows; no script error is logged. The search,
`POST …/grid/settings/plugins/settings-plugin-grid/fetch-grid`, was
answered `302` to the Login page.

At step 4 a browser alert reads "The current role does not have access
to this operation."
([pkp-e2e#1015](https://github.com/pkp/e2e/issues/1015)); the list stays
unchanged. A reload shows the Login page.

Saving a settings form (OJS and OMP):

1. From a freshly loaded dataset, in B sign in as `dbarnes` and open
   "Settings" › "Journal" (OMP: "Press"); the "Masthead" tab shows.
   Replace "Journal initials" (OMP: "Press initials") with `hkk7`.
2. Change the password in A as `dbarnes`.
3. In B, press "Save" under the form.
4. In B, reload, sign in with `h15eNewPass1` and open "Settings" ›
   "Journal" again.

**Expected**: step 3 takes B to the Login page, or at least says the
save failed.

**Observed**: at step 3 "Saving" and then "Saved" show beside "Save",
`hkk7` stays in the box, and no message shows. The save,
`POST …/api/v1/contexts/1`, was answered `302` to the Login page.

At step 4 the initials read as before the change (OJS `JPKJPK`, OMP
`JPK`): nothing was stored.

## Cause

A password change ends the account's other sessions through the password
hash each session keeps. `ChangePasswordForm::execute()` calls
`Auth::logoutOtherDevices()`, which saves the new hash on the user and
copies it into the current session
(`PKPSessionGuard::rehashUserPasswordForDeviceLogout()`); the other
sessions keep the old one.

`Dispatcher::initSession()` runs the session middleware
`PKPAuthenticateSession` on every request, whatever router serves it:
page, legacy component (`$$$call$$$`) or REST API. Its parent, Laravel's
`AuthenticateSession::handle()`, finds that the session's hash no longer
matches and calls `logout()`. `PKPAuthenticateSession::logout()` signs
the session out and ends with `redirectTo()`
(`lib/pkp/classes/middleware/PKPAuthenticateSession.php`, added by
5b34729cfd):

```php
protected function redirectTo(Request $request)
{
    Validation::redirectLogin();
}
```

`Validation::redirectLogin()` answers `302` to the Login page, with the
requested address as `source`, and exits, whatever the request. That is
right for an address the browser itself opens: a page, or a component
address behind a link, such as a submission file
(`$$$call$$$/api/file/file-api/download-file`). It is wrong for a request
that a page's script sends, because the script then receives the Login
page's HTML with a `200`.

What happens next depends on the page. The **older** pages are jQuery
handlers that call component or page addresses and expect JSON:

- a tab's `TabHandler.dataFilter()` passes the answer to `$.parseJSON()`,
  which throws on HTML;
- so does the upload box (`UploaderHandler.uploadComplete()`), which is
  left at "100%";
- the lists' and forms' `$.get()` and `$.post()` with `'json'` drop the
  answer without calling back, so the spinner keeps turning.

The **newer** pages are Vue pages on the REST API, and there the HTML is
taken as success. `Form.vue`'s `submit()` posts with `$.ajax()` and no
`dataType`, so jQuery calls `success()`, which shows "Saved". The
decision page's post to `…/decisions` (`DecisionPage.vue`, whose
`success()` opens the window saying the decision was recorded) and the
submission wizard's autosave are written the same way. The autosave (the
`autosave` mixin's `_sendAutosave()`) has already taken the change out of
the browser's local storage by then.

The first request ends the session, so the next one arrives signed out
and is refused in JSON, which the page shows: "Login required." on the
Profile page, "The current role does not have access to this operation."
on the Plugins list
([pkp-e2e#1015](https://github.com/pkp/e2e/issues/1015)), and "The form
could not be submitted. You may have been logged out. Please reload the
page and try again." on a settings form.

Reach of the same `redirectTo()`:

- **Older pages**: every tab, list, side window, upload box and form.
  Walked on the Profile tabs, the Contact tab's "Save", the Public tab's
  picture upload, the Plugins list's "Search", and a reviewer's review:
  its saves, its step tabs and its "Upload File" (which opens an empty
  window). The rest is read in the code.
- **Newer pages**: every REST API call. Walked on a settings form's
  "Save", "Record Decision", the wizard's own save and the dashboard: a
  search there sends `api/v1/_submissions` and
  `api/v1/_submissions/viewsCount`; whichever leaves first gets the
  `302`, and the other, signed out by then, gets `401` and the "Error"
  window "You are not authorized to access the requested resource.".
- **Ways the hash goes stale**: the Profile page, "Reset Password"
  (`ResetPasswordForm`), the change asked for at sign-in
  (`LoginChangePasswordForm`) and the administrator's own row
  (`UserDetailsForm`) all call `Auth::logoutOtherDevices()`; all walked.
  Read in the code: an address change under `[security] session_check_ip
  = On` calls the same `logout()`, and so does a "Keep me logged in"
  cookie holding an old hash, except on the REST API, where
  `PKPSessionGuard::userFromRecaller()` does not use the cookie and the
  request arrives signed out.
- **Not this fault**: when the session itself is deleted, no request
  reaches `logout()`; each arrives signed out and gets the refusals above.
  That is the case for an expired session, for "Expire User Sessions"
  under Administration, for a new email address saved on Contact, and
  for a password that an administrator sets for another user (walked).
  Signing out in another browser ends only that browser's session.

## Proposed fix

In `PKPAuthenticateSession::redirectTo()`, keep the redirect for the
addresses the browser itself opens, and give a page's script a refusal it
can read, leaving the page and what was typed on it as they are:

- **REST API**: let the request go on, signed out. The API then answers
  as it does any request without a signed-in user, which its pages
  already handle: `403` "The form could not be submitted. You may have
  been logged out. Please reload the page and try again." to a save,
  `401` to a read.
- **Older pages**: the JSON refusal their handlers already show in an
  alert, with that same message for a POST and "Login required." for a
  GET, the message the next press gets today.

`logout()` must also drop the user that `PKPRequest::getUser()` keeps in
the `Registry`, or the request that goes on would still run as the
signed-out user
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/stale-session-tab-press-script-error/fix.diff),
applied at the app root, with its `use` lines):

```php
// in logout(), after Auth::logoutCurrentDevice()
Registry::delete('user');

protected function redirectTo(Request $request)
{
    if (!in_array('text/html', $request->getAcceptableContentTypes())) {
        $pkpRequest = Application::get()->getRequest();

        if ($pkpRequest->getRouter() instanceof APIRouter) {
            // Go on signed out
            return null;
        }

        $json = new JSONMessage(false, __($request->isMethod('POST')
            ? 'form.csrfInvalid'
            : 'user.authorization.loginRequired'));
        $pkpRequest->getSessionGuard()->sendCookies();
        header('Content-Type: application/json');
        echo $json->getString();
        exit;
    }

    Validation::redirectLogin();
}
```

The test is the absence of `text/html` from `Accept`, which a browser
always sends when it opens an address, so file links and the user export
(`api/v1/users/report`) still reach the Login page. Laravel's
`$request->expectsJson()` would miss two kinds of script request that
send neither `X-Requested-With` nor an `Accept` for JSON: the newer
pages' reads (`useFetch()`) and the older upload boxes (plupload).

Tried on `main`, with the fix in:

- "Record Decision" opens an "Error" window with the "You may have been
  logged out" message; nothing is recorded.
- A settings form shows the same message in place of "Saved", with
  `hkk7` still in the box.
- The wizard shows "An unexpected error has occurred. Please reload the
  page and try again." and "Reconnecting". After the reload and the
  sign-in it offers the "Unsaved Changes", and "Yes" stores them.
- "Save for Later", "Submit Review", the Contact tab's "Save" and the
  Public tab's picture upload raise the alert, and what was typed stays
  on screen.
- A tab press raises the alert "Login required." with no script error,
  however the password was changed. A reviewer who presses "2.
  Guidelines" with an unsaved review keeps the text on step 3.
- The Plugins list's "Search" raises the alert; the spinner beside it
  keeps turning until a reload.

Unchanged by the fix: a submission file's link and the address of a user
export open the Login page with that address as `source`; a full page
load in B reaches the Login page, and signing in there returns to the
Profile page; a dashboard search shows the "Error" window; A's tabs keep
opening.

**Alternatives**:

- A `401` to every API request and a JSON redirect to the Login page for
  every older request. Tried: it ended the false reports of success but
  lost what was typed. The wizard deletes its kept copy of a change on a
  `401` (`autosaveErrored()` keeps it on a `403`), and a review form went
  to the Login page with the unsaved review gone and no question asked.
- The JSON redirect for a GET only. Tried: a reviewer with a typed,
  unsaved review who pressed "2. Guidelines" landed on the Login page and
  lost the review, again with no question; today the text stays on the
  page. An alert is less direct than the Login page but loses nothing.
- Teach the older handlers and the newer forms to treat an HTML answer as
  an ended session: one change per handler, and the server keeps
  answering them with HTML.
- End the other sessions by deleting them, as the email change does. The
  other two ways the hash goes stale (the old "Keep me logged in" cookie
  and the address change) would stay broken.

**What goes with it**:

- Another method, `PKPPageRouter::handleAuthorizationFailure()`, needs
  its own fix. It sends a script's request without a signed-in user to
  the Login page's HTML, so the same symptoms return on a review from the
  second press on: with the fix in, "Save for Later" pressed again after
  the alert leaves the spinner turning. 3.4 has that method too, and
  there it is what a review's first save meets after a password change
  (read in the code).
- The "Export" window of Statistics › Users: its script posts the form,
  gets an address back and sends the browser to it. Pressed first after
  the change, "Export" closes the window and exports nothing today. With
  the fix it takes the refusal for the address: the user lands on the
  Login page, and signing in there leads to a page that does not exist.
- [pkp-e2e#1015](https://github.com/pkp/e2e/issues/1015) proposes the
  Login page for older pages whose session has ended, "Save" included;
  this fix keeps the page and shows an alert. The team may want one
  choice for both: the alert keeps the typed text, the Login page is
  clearer.
- [pkp-e2e#1031](https://github.com/pkp/e2e/issues/1031) (the audit log
  records a password change as an address change) changes `logout()` in
  the same class; the two fixes touch different lines.
- 3.5 has the same `redirectTo()`; its file lacks `main`'s audit-log
  imports, so a backport adapts the `use` lines.

Small: the change stays in one class and reuses refusals the pages
already show, upload boxes included; the test is an e2e walk of two
browsers, a password change in one and "Record Decision" in the other.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/stale-session-tab-press-script-error/walk.js)
  (`modes.js` and `lib.js` beside it), on an install freshly loaded from
  the default dataset for each mode; its header lists the modes, one per
  group of the Steps and one per neighbour:
  `H15E_MODE=<mode> PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> shared/playwright/checks/issues/stale-session-tab-press-script-error/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5.
- The fix's trial: `node bin/try-fix.js apply|revert shared/playwright/checks/issues/stale-session-tab-press-script-error/fix.diff <app>`
  around the same command. Run with this patch in, `main`: OJS `upload`,
  `leave`; OMP `leave`, `review`, `vue`, `nb`, `nbdl`; OPS `walk`,
  `decision`, `list`, `wizard`, `ways`, `save`, `nbexport`. An earlier
  form of it, which differed only in sending an older page's GET to the
  Login page and in leaving the upload boxes out, ran on the other apps
  each mode names, `upload` and `leave` apart. The neighbours were also
  run without the fix.
- Walked 2026-12-28 on PostgreSQL, pkp/datasets b4d5108f (2026-12-27).
  `main`: OJS 72ce089930 (lib/pkp 63c92db834, ui-library 2d8999b9), OMP
  fdaa061ad and OPS 02762db6f4 (lib/pkp d08e06d6ca, ui-library f8f56a67).
  `stable-3_5_0`: OJS f773b2bdae, OMP 2b54ca034, OPS a01504111a, lib/pkp
  f8d3de8bd3, ui-library 0f33b2fc (OPS 71c96fb7).
- On `main` every group reproduced on each app it names. On 3.5 all did
  too, except the Contact "Save", the picture upload and the reviewer's
  step tabs and "Upload File", which were not walked there. With the
  password left alone, the decision, the wizard's change and the review
  were stored (`main`).
- Each request's answer was read in the browser, and the decision, the
  title and the review in the database after it. No mail to the author
  was sent after the failed decision (OMP, OPS), and one was with the
  password left alone (all three).
- Read in the code only: the other older lists, side windows and forms;
  the other upload boxes (the plugin upload, the publisher library, the
  submission files); the "Keep me logged in" cookie and
  `session_check_ip`; an expired session.
- 3.4 (`upstream/stable-3_4_0`: OJS e6d9c737b2, OMP 3a0c0b191, OPS
  7fd94024c1, lib/pkp 02ad930c96), read: no `PKPAuthenticateSession`. A
  password change deletes the other sessions
  (`SessionManager::invalidateSessions()`), so the first request arrives
  signed out. The REST API refuses it in JSON
  (`APIRouter::handleAuthorizationFailure()`), so no page reports a false
  success, and a tab press gets an alert. A review's save on OJS and OMP
  is the exception named under "What goes with it".
- 3.3 (`upstream/stable-3_3_0`: OJS 57a4f64f2a, OMP 09af213a7, OPS
  85536745d3, lib/pkp d37257454f), read:
  `ProfileTabHandler::savePassword()` ends no other session.
- Upstream, read and not this fault: `pkp/pkp-lib#1576` (2016, a tab
  press after a session timeout), `pkp/pkp-lib#14129` (the Tasks list
  answers 500 without a signed-in user), `pkp/pkp-lib#13348` (session
  helpers reading a second store), `pkp/pkp-lib#10065` (an error changing
  one's own password under Users & Roles), `pkp/pkp-lib#12336` (the audit
  log), `pkp/pkp-lib#11933` (signing in on one browser signing out the
  other).
- MySQL not checked (the fault does not depend on the database).
