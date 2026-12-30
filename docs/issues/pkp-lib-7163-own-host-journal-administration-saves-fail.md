# Journal on its own domain: an administrator cannot save its settings from the site's Administration

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#3931` for `pkp/pkp-lib#3594` · [a095fdd81e](https://github.com/pkp/pkp-lib/commit/a095fdd81ee6ff75f7700ed2e5ad859f92cac99c) (the saves), [5f3be929e6](https://github.com/pkp/pkp-lib/commit/5f3be929e69f428774dfd0237f666c356859e2b3) (the lists) · committed 2018-11-27 and 2018-10-23, merged 2019-01-09 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#7163 (open), this report's origin, which names the "Edit" window only; pkp/pkp-lib#7941 (closed without a fix), the same fault met when enabling a journal
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#7163`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

"(code)" marks a version read in the code rather than tried in a browser.

## Summary

On a site where a journal (press, preprint server) has a domain or
subdomain of its own, the Site Administrator cannot change that journal
from the site's Administration. "Save" in the "Edit" window of "Hosted
Journals" and on every tab of the "Settings wizard" ends in "An unexpected
error has occurred. Please reload the page and try again.", and nothing is
stored. The wizard's lists of languages, plugins and users stay at
"Loading".

Most of these settings can be changed in the journal's own Settings, on
its own domain. Its path, whether it appears publicly on the site and its
bulk email restrictions cannot. For those the administrator opens
Administration on the journal's domain, where the server allows it, or
takes the journal's address out of the site's configuration file until the
change is saved. Journals under a path of the main address are not
affected.

## Impact

- **Lost**: the changes typed. The error message shows, but reloading, as
  it asks, does not help.
- **Who**: Site Administrators of an install that gives a journal a host
  of its own with `base_url[<path>]`, a setup `config.TEMPLATE.inc.php`
  documents. No save for that journal works, so an existing journal cannot
  be made public there either ("Enable").
- **Way round, for most settings**: sign in on the journal's own domain and
  use the journal's Settings: title, contact, appearance, languages,
  plugins, users.
- **Way round, for "Path", "Enable" and "Restrict Bulk Emails"**, which
  only Administration has:
  - Open Administration on the journal's own domain
    (`/index.php/index/en/admin`) and save there. It works when that domain
    also shows the site's pages and `config.inc.php` has no
    `base_url[index]` line. With that line, "Hosted Journals" stays at
    "Loading" there. Where the web server gives the whole domain to the
    journal the page can be missing: `pkp/pkp-lib#7163`'s reporter got a
    404.
  - Otherwise take the journal's `base_url[<path>]` line out of
    `config.inc.php`, save in Administration, and put the line back. This
    needs access to the server's files. Until the line is back, the app
    writes the journal's links with its path instead of its own domain. The
    line is keyed by the path, so after a changed "Path" it goes back as
    `base_url[<new path>]`.

Medium: an administrator's task fails, but every setting can still be
changed, on the journal's domain or through the configuration file. The
setup is taken to be uncommon; that is an estimate, no figures were
found. It would be high if such installs were ordinary and most of them
could not open Administration on the journal's domain.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same, with "Hosted
  Presses" or "Hosted Servers").
- An install at port 8000 that answers on both `localhost` and
  `127.0.0.1` (open both once to check: a server started on one name may
  not listen on the other). `localhost` stands for the site's domain and
  `127.0.0.1` for the journal's, so no DNS entry or rewrite rule is needed.
  In `config.inc.php`, `[general]`:

  ```ini
  base_url = "http://localhost:8000"
  base_url[publicknowledge] = "http://127.0.0.1:8000/index.php/publicknowledge"
  allowed_hosts = '["localhost", "127.0.0.1"]'
  ```

Steps:

1. Open http://localhost:8000/index.php/index/en/login and sign in as
   `admin` (password `admin`). You land on the journal's home page on
   `127.0.0.1`, which shows you signed out. That is expected: the sign-in
   holds on `localhost`. Go on with step 2.
2. Open Administration › "Hosted Journals",
   http://localhost:8000/index.php/index/en/admin/contexts. Press the arrow
   at the start of the "Journal of Public Knowledge" row, then "Edit".
3. Add a word to "Journal Title" and press "Save".
4. Open the address of step 2 again, press the arrow and choose "Settings
   wizard".
5. Add a word to "Journal Title" and press "Save".
6. Open the side tab "Search Indexing", change "Description" and press
   "Save". Open the side tab "Appearance" and press "Save".
7. Open the side tab "Languages", then the top tabs "Plugins" and "Users".

**Expected**: steps 3, 5 and 6 show "Saved", and the changes are kept.
Step 7 shows the journal's languages, plugins and users.

**Observed**: at steps 3, 5 and 6 the button shows "Saving", "Saved" never
follows, and this notice shows. Nothing is stored:

```
An unexpected error has occurred. Please reload the page and try again.
```

At step 7 each list reads "Loading" and stays so. The browser's console
(Chromium 151.0.7922.34) says why, here for step 3:

```
Access to XMLHttpRequest at 'http://127.0.0.1:8000/index.php/publicknowledge/api/v1/contexts/1' from origin 'http://localhost:8000' has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

Control: with the journal's address on the site's host
(`base_url[publicknowledge] = "http://localhost:8000/index.php/publicknowledge"`),
step 3 shows "Saved" and the title is kept.

## Cause

Administration is served on the site's host, but its pages send their
requests for a journal to the journal's host.

`ContextGridHandler::editContext()` (lib/pkp
`controllers/grid/admin/context/ContextGridHandler.php`, line 232) and
`AdminHandler::wizard()` (`pages/admin/AdminHandler.php`, lines 330 and
331) build the forms' API addresses from `$context->getPath()`.
`templates/admin/contextSettings.tpl` builds the addresses of the five
lists in the same way. `PKPRouter::_urlGetBaseAndContext()` then answers
with `base_url[<path>]` whenever that line exists. That is right for a
link a person follows. It is wrong for a request a page sends by itself:

- The browser refuses it, because the answer carries no header that allows
  the other host. pkp-lib has a middleware meant to send one:
  `AllowCrossOrigin`, the first of `PKPRoutingProvider::$globalMiddleware`,
  sets `Access-Control-Allow-Origin: *` and two more. It sets them on the
  request instead of the response, so none goes out. It covers only the
  API, not the lists. Its list of allowed headers also lacks the two the
  forms send (`X-Csrf-Token`, `X-Http-Method-Override`).
- With such headers on the answers the save still fails. With those of
  `pkp/pkp-lib#7163`'s Apache configuration it reaches the journal's host
  and is refused with 403 and "The form could not be submitted. You may
  have been logged out. Please reload the page and try again." The token
  belongs to the session on the site's host. That check
  (`ValidateCsrfToken`) works as it should. So repairing `AllowCrossOrigin`
  alone does not mend the saves: at most it leads to this 403.

It broke with 3.2.0, in two commits of one pull request
(`pkp/pkp-lib#3931`):

- 5f3be929e6 moved "Settings wizard" from a page on the journal's own host
  to one on the site's host. Its lists follow `base_url[<path>]`, so they
  broke there. The new forms did not: `PKPRouter::getApiUrl()` built their
  addresses from the request's own host and never read `base_url[<path>]`.
- a095fdd81e replaced `getApiUrl()` with `APIRouter::url()`, which calls
  `_urlGetBaseAndContext()`. That sent the saves of the wizard and of
  "Edit" to the journal's host.

Reach:

- "Edit", and the wizard's "Journal", "Search Indexing" and "Appearance"
  saves and its "Languages", "Plugins" and "Users" lists: walked on the
  three apps, `main` and 3.5.
- "Restrict Bulk Emails" and "Plugin Gallery": the same addresses (code).
- A journal on a subdomain: the same rule (code).
- The configuration of the two pkp issues (a bare domain for each,
  `base_url[index]`, `restful_urls = On`, a web server that rewrites):
  "Edit" fails and the "Users" list stays at "Loading" (OJS `main`).
- "Create Journal" and "Remove" use the site's own address and are not
  affected (code).

## Proposed fix

When a request comes in on the site's host, the API and list addresses
built while answering it should use that host too, even for a journal with
a `base_url[<path>]` line. For the API this brings back what
`getApiUrl()` did before a095fdd81e. The proposal, for the team to decide,
puts the rule in lib/pkp's routers
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-host-journal-administration-saves-fail/fix.diff)):

- `PKPComponentRouter::url()` and `APIRouter::url()` call a new
  `PKPRouter::_urlGetInPageBaseAndContext()`. Page addresses keep
  `base_url[<path>]`.
- The new method starts from the result of `_urlGetBaseAndContext()` and
  returns it unchanged in three cases: the request is for a public page (a
  `PKPPageRouter` whose handler's `_isBackendPage` is false); it did not
  come in on the site's host; or the result is on the site's host already.
- Otherwise it returns the site's host with `/index.php` and the journal's
  path, where the app already answers for every journal.

```php
[$baseUrl, $context] = $this->_urlGetBaseAndContext($request, $newContext);

$router = $request->getRouter();
if ($router instanceof PKPPageRouter && !$router->getHandler()?->_isBackendPage) {
    return [$baseUrl, $context];
}

// $getHost: the host of an address, with its port if it names one, in lower case
$siteHost = $getHost(Config::getVar('general', 'base_url[index]') ?: Config::getVar('general', 'base_url'));
if (strtolower((string) $request->getServerHost(false)) !== $siteHost || $getHost($baseUrl) === $siteHost) {
    return [$baseUrl, $context];
}

$contextPath = $newContext ?? $this->getContext($request)?->getPath() ?? Application::SITE_CONTEXT_PATH;
return [$request->getBaseUrl() . '/index.php', rawurlencode($contextPath)];
```

The rule belongs in the routers because each list builds further addresses
(a plugin's "Enabled" box, "Add User") while it is being loaded. Changing
only the addresses in `AdminHandler` and the template would draw the lists
and leave their buttons broken.

Public pages are left out because the JATS XML in the site's OAI-PMH list
can hold API addresses, and those must stay the journal's own.

Tried on `main`, all three apps: steps 3, 5 and 6 show "Saved" and are
stored, step 7 draws the lists, a plugin's "Enabled" box changes and "Add
User" opens its window. The pkp issues' configuration works too (OJS).
Unchanged with the fix in and out: a save in the journal's own Settings
goes to the journal's host; a journal address on the site's host saves as
before; the site's OAI-PMH list names the journal's own address.

**What it does not cover**:

- An install whose `base_url` (or `base_url[index]`, when set) does not name
  the host the administrator uses: an old address left in the file, or a
  second name such as `www.`. The rule then does not apply and the fault
  stays, until the line names that host. Comparing with the journal's host
  alone would cover this too, but would then build these addresses on any
  host a request names rather than only on a configured one.
- Notices drawn inside the lists' own windows ("Add User"). They are
  fetched from a page address (`notificationOptions.tpl`,
  `notification/fetchNotification`), so the browser still refuses that one
  request. The window itself opens.

**Alternatives**:

- Mend `AllowCrossOrigin`, or set its headers on the web server: at best
  the saves end in the 403 above, and the lists are not API requests.
- Save through the site-wide API address: `PKPContextController::edit()`
  refuses it on purpose, since the journal's plugins would not be loaded.
- Open the wizard on the journal's host, as before 5f3be929e6: the
  administrator has to sign in there again, and `AdminHandler` refuses a
  journal's address today.

**What goes with it**:

- No data repair. The `_href` values in API answers served on the site's
  host name that host for such a journal.
- A web server whose rewrite rules block `/index.php/<path>/…` on the
  site's host has to allow it.
- Backport: the diff applies to 3.5 (not tried there). 3.4's and 3.3's
  routers return the context as an array, so it has to be adapted.
- The fix of [pkp-e2e issue 499](https://github.com/pkp/e2e/issues/499),
  which compares a form's address with `_href`, touches other files. The
  two were not tried together.
- Guard: the diff holds a unit test in `PKPComponentRouterTest`, which
  passes with the fix and fails without it.

Medium: few lines, but in the address rule every API and component request
goes through, so it needs a check on installs with other web server setups.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-host-journal-administration-saves-fail/walk.js)
  with
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-host-journal-administration-saves-fail/lib.js),
  after a reset of a dataset install:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/own-host-journal-administration-saves-fail/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `neighbour` after the
  path runs what the fix must leave alone and the way round on the
  journal's host; `real` runs the pkp issues' configuration, without and
  then with the CORS headers.
- `real` puts a small proxy in front of PHP's built-in server for the
  rewrite and maps `site.test` and `pkjournal.test` to the machine in
  Chromium. It signs in before `base_url[index]` is written and opens the
  wizard by its address, because a site of two languages with that line
  refuses the sign-in and loops on the row's link (`pkp/pkp-lib#13713`,
  another fault). Run on OJS `main` only.
- Chromium, PHP 8.3, PostgreSQL; the fault does not depend on the
  database. Datasets: pkp/datasets c2e54fb (2026-12-29).
- Branch tips. `main`: OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433;
  pkp-lib df3295ba5e. 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS 807f78b9f5;
  pkp-lib 8b5600c3fc. 3.4: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3;
  pkp-lib 9291a7c93e. 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691;
  pkp-lib 5dcf8d6e51.
- Code reads, 3.4 and 3.3 (pkp-lib): `ContextGridHandler::editContext()`,
  `AdminHandler::wizard()`, `templates/admin/contextSettings.tpl` and
  `PKPRouter::_urlGetBaseAndContext()` build the same addresses; the 403 on
  3.3 is `ApiCsrfMiddleware`.
- Introduced: `git blame` on the address lines stops at e3f570bc37 (2021)
  and 1d84573cc5 (2022), which moved or reworded them; the change that
  matters is in the router. pkp-lib: `PKPRouter::getApiUrl()` at 5f3be929e6,
  its removal and `APIRouter::url()` in a095fdd81e, and `AdminHandler::wizard()`,
  `contextSettings.tpl` and `ContextGridRow` at both. OJS, `pkp/ojs#2067`:
  `JournalGridHandler::editContext()` calls `getApiUrl()` in 43b3907299 and
  `ROUTE_API` in 4eb733b2d1. Before 43b3907299 OJS's "Edit" form posted to
  the list's own address on the site's host. Read in the code; no older
  version was run.
- Fix tried with `bin/try-fix.js` and `fix.diff`: `walk.js` and
  `walk.js neighbour` on the three apps, `walk.js real` on OJS.
- The way round on the journal's domain: "Edit" saves and the wizard's
  "Users" list is drawn without a `base_url[index]` line; with one, "Hosted
  Journals" stays at "Loading" (OJS `main`). The one through
  `config.inc.php`, and "Restrict Bulk Emails", are code reads.
- A proxy that does not pass the public host on to the app: sign-in already
  fails behind it today, since the browser refuses the session cookie
  (`neighbour`), so the fix cannot make such an install worse.
- Unverified: any browser but Chromium; a real Apache or nginx; the JATS
  addresses in the OAI-PMH list, which are a code read
  (`plugins/generic/jatsTemplate/classes/ArticleFront.php`).
- Searched 2026-12-30: pkp/pkp-lib, pkp/ojs and pkp/ui-library, by the
  symptom's words, "CORS", "form.csrfInvalid" and `_urlGetBaseAndContext`.
