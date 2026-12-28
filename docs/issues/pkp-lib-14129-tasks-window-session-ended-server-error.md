# The "Tasks" bell answers with a server error, not a request to log in, once the session has ended

- **Severity** low
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** [433e2ef723](https://github.com/pkp/pkp-lib/commit/433e2ef7234559aa57c94f6da4b4c03aa35b8931) · 2014-06-04 · Alec Smecher (asmecher), a commit with no PR ("*8759* Permit anyone to view tasks list")
- **Upstream** pkp/pkp-lib#14129 (open), this report's origin; the fix proposed here, with a unit test, is in PR pkp/pkp-lib#14135 (`main`) and PR pkp/pkp-lib#14134 (3.5), both open; no PR for 3.4 or 3.3 (2026-12-28)
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), the row of `pkp/pkp-lib#14129`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A user leaves a back-office page open, and their session ends
meanwhile, for example because they logged out in another tab. When they
then press the bell ("Tasks"), the request fails on the server. An empty
"Tasks" window opens, and an "Error" window on top of it reads "An
unexpected error has occurred. Please reload the page and try again.".
They should be told that they need to log in.

Nothing is lost. Reloading the page, as the message suggests, brings up
the Login page, and the tasks are listed again after logging in. Each
press leaves two fatal errors in the server's log.

## Impact

- **Lost:** no work or data. The fatal errors add noise to the server
  log: the pkp-lib issue counts 40 of these errors in 7 days on one
  production site.
- **Who:** any user who presses the bell after their session ended. The
  bell is in the header of every back-office page. A session ends by a
  logout in another tab, by the Site Administrator's "Expire User
  Sessions", or after 7 days without activity (the default) if the user
  unticked "Keep me logged in" at login.
- **Way round:** reload the page and log in.

Low: the task list comes back after a reload and a login, and no data is
shown, changed or lost.

## Steps to reproduce

Preconditions: PKP's default test dataset for `main` (OJS, OMP or OPS).
Nothing needs to be created.

1. Log in as `dbarnes` (password `dbarnesdbarnes`). The dashboard opens
   (`/index.php/publicknowledge/en/dashboard/editorial`).
2. Open the dashboard in a second tab of the same browser. Open the user
   menu at the top right and choose "Logout". The second tab shows the
   Login page.
3. In the first tab, without reloading, press the bell ("Tasks") at the
   top right.
4. Reload the first tab.
5. Log in as `dbarnes` again and press the bell.

**Expected.** Step 3 tells the user that they need to log in, and the
server logs no error.

**Observed.** Step 3 opens an empty "Tasks" window. A second window,
headed "Error", opens on top of it:

```
An unexpected error has occurred. Please reload the page and try again.
```

One press makes two failed requests, because `ofetch`, the library the
page's script uses, by default sends a request once more after a 500:

```
GET /index.php/publicknowledge/$$$call$$$/grid/notifications/task-notifications-grid/fetch-grid
  500  (empty body)
```

The server log has, for each (PHP 8.3):

```
PHP Fatal error:  Uncaught Error: Call to a member function getId() on null in …/lib/pkp/controllers/grid/notifications/TaskNotificationsGridHandler.php:46
```

Step 4 shows the Login page. Step 5 lists the tasks ("No Items" on OPS,
where `dbarnes` has none).

## Cause

`TaskNotificationsGridHandler::loadData()`
(`lib/pkp/controllers/grid/notifications/TaskNotificationsGridHandler.php`)
takes the user from the request and uses it unchecked:

```php
$user = $request->getUser();

// Get all level task notifications.
$notifications = Notification::withUserId($user->getId())
```

After the session has ended, `getUser()` returns `null`, and `getId()`
on it is the fatal error.

The handler's `authorize()` is the place to refuse a request without a
logged-in user before `loadData()` runs. Neither
`TaskNotificationsGridHandler` nor its parent `NotificationsGridHandler`
has an `authorize()` of its own.

The parent had one until 433e2ef723. It allowed a fixed list of roles,
which kept some users from their own tasks. The commit removed the whole
method to open the list to everyone, and the login check went with it.

Reach:

- **Every way a session ends with the page open** (on screen, OJS): the
  logout, "Expire User Sessions" and the idle limit give the same failed
  request. After the idle limit the "Error" window read "You are not
  authorized to access the requested resource." instead.
- **A "Tasks" window already open when the session ends** (on screen,
  OMP): going to another page of the list requests the list again and
  meets the same server error. The window shows no message and the list
  does not change.
- **Not this fault:** "Mark Read" and opening a task in such a window (on
  screen, OMP), "Mark New" and "Delete" (code). They check the form token
  first, which no longer matches, and the server refuses them without a
  message. Nothing happens on screen.

## Proposed fix

Ask for a logged-in user in `NotificationsGridHandler::authorize()`, so
that the list and its actions are all refused with "Login required.":

```php
public function authorize($request, &$args, $roleAssignments)
{
    $this->addPolicy(new UserRequiredPolicy($request));

    return parent::authorize($request, $args, $roleAssignments);
}
```

This is the change in the two open pull requests, `pkp/pkp-lib#14135` for
`main` and `pkp/pkp-lib#14134` for 3.5. Each also has a unit test that
requests the list without a user and expects the refusal
(`PKPComponentRouterTest`). What is left is to review and merge them, and
to backport the change if 3.4 and 3.3 are to have it.

`ProfileTabHandler` does the same for the Profile tabs. The check names
no role, so the list stays open to every logged-in user, as 433e2ef723
intended. The diff:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/tasks-window-session-ended-server-error/fix.diff).

Tried on `main` on OJS, OMP and OPS. With the fix, step 3 shows "Login
required." in the "Tasks" window, the request answers 200, and nothing
is logged. An editor, an author and a newly registered reader open their
own lists the same with and without the fix. "Mark Read", "Mark New",
"Delete" and opening a task also work the same (OJS and OMP).

In a "Tasks" window left open from before, "Mark Read", opening a task
and going to another page of the list now bring up a browser alert
reading "Login required." (tried on OMP). Without the fix they show
nothing. "Mark New" and "Delete" answer through the same script (code).

**Alternatives**

- Return an empty list from `loadData()` when there is no user. The
  window would read "No Items", which is wrong for a user with tasks.
- Restore the method 433e2ef723 removed. Its role list would again shut
  out users such as readers.

**What goes with it**

- The user still has to reload to reach the Login page.
  [pkp-e2e#1015](https://github.com/pkp/e2e/issues/1015) proposes sending
  every such refusal there. With both fixes in (tried on OJS), the "Tasks"
  window stays empty without a message: the request is redirected, and the
  window cannot show the Login page it receives. Whoever takes up #1015
  needs to handle windows opened this way
  (`lib/ui-library/src/components/Modal/AjaxModalWrapper.vue`).
- 3.5: the diff applies as it stands (the fix was not tried there).
- 3.4 and 3.3: `UserRequiredPolicy` there defaults to a message without
  an English text (`user.authorization.userRequired`). A backport passes
  `'user.authorization.loginRequired'` ("Login required.") as its second
  argument. On 3.3 it also needs
  `import('lib.pkp.classes.security.authorization.UserRequiredPolicy');`.

Small: one short method in one pkp-lib class, following a pattern the
code already uses, and a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/tasks-window-session-ended-server-error/walk.js)
  (helpers in `lib.js` beside it). It takes the Steps on a freshly loaded
  default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> shared/playwright/checks/issues/tasks-window-session-ended-server-error/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. `WALK=expire` and
  `WALK=idle` end the session the other two ways; `WALK=open` presses the
  controls of a window left open; `WALK=nb` is the fix's neighbour check.
- Walked: the Steps on OJS, OMP and OPS, on `main` and `stable-3_5_0`;
  `idle` on OJS on both; `expire` on OJS `main`; `open` on OMP `main`,
  whose `dbarnes` has 13 tasks, at 10 items per page.
- With "Keep me logged in" ticked, a user who presses the bell after the
  idle limit is logged in again by that request, and the list opens
  (`idle`).
- The idle limit was reached by moving every session's last activity back
  8 days in the database. Whether the different message there comes from
  the task list's request or from another request of the dashboard was
  not traced; [pkp-e2e#1016](https://github.com/pkp/e2e/issues/1016) has
  the same wording.
- The fix trial, per app:
  `node bin/try-fix.js apply <fix.diff> <app>`, the Steps with
  `PROBE_RUN=fix` and `WALK=nb` with `PROBE_RUN=nb-in` in front, `revert`,
  then `WALK=nb` again; on OMP also `WALK=open` before and with the fix.
  On OPS none of the three users has a task, so the
  actions were not walked there. The trial with both fixes put the
  `fix.diff` of pkp-e2e#1015 behind this one.
- The walks ran on PostgreSQL and PHP 8.3; MySQL not checked. Tips of
  `main`: ojs `72ce089930` (pkp-lib `63c92db834`, ui-library `2d8999b9`),
  omp `fdaa061ad` and ops `02762db6f4` (pkp-lib `d08e06d6ca`, ui-library
  `f8f56a67`). `stable-3_5_0`: ojs `f773b2bdae`, omp `2b54ca034`, ops
  `a01504111a`, pkp-lib `f8d3de8bd3`. pkp/datasets `b4d5108f`
  (2026-12-27).
- 3.4 and 3.3 were read in pkp-lib, `02ad930c96` and `d37257454f`: the
  same unchecked `getId()` in `TaskNotificationsGridHandler` (line 49 and
  line 40), and no `authorize()` in either class. The bell there first
  loads `PageHandler::tasks()`, whose template then requests the same
  grid. That first request is answered without a user too, as the
  stylesheet that `PageHandler` also serves is, so the grid is still
  requested. What the user sees when that request fails was not walked.
- Introduced: the list moved from `NotificationsGridHandler` to
  `TaskNotificationsGridHandler` in 2016 (`pkp/pkp-lib#993`), without a
  check. Whether the request already ended in this server error in 2014
  was not checked.
- Upstream, searched 2026-12-28 in pkp/pkp-lib, the three app repos
  and pkp/ui-library, by symptom and by class: only `pkp/pkp-lib#14129` and
  its two pull requests. `pkp/pkp-lib#13757` is another fault in the same
  window (a task whose submission or review assignment is gone).
