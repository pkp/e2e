# Journal on a subdomain of the site's address: signing in returns to the login page after a visit to the site

- **Severity** high
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code)
  - 3.3: OJS, OMP, OPS (code; another cause)
- **Introduced** `pkp/pkp-lib#9596` for `pkp/pkp-lib#9566` · [5b34729cfd](https://github.com/pkp/pkp-lib/commit/5b34729cfd6d19c78f6d6dd834c152a3a77d6110) · 2024-04-16 · Touhidur Rahman (touhidurabir)
- **Upstream** pkp/pkp-lib#4595 (open), this report's origin; pull requests pkp/pkp-lib#6305, pkp/pkp-lib#6315 and pkp/ojs#2891 (open, written for 3.3's session code, which `main` no longer has); pkp/pkp-lib#8544 (closed, fixed in 3.4; the fix left with the 3.5 session rewrite)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#4595`
- **Checked** 2026-12-11, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An install serves its site at one address and a journal at a subdomain
of it (`site.example` and `journal.site.example`). A user who has opened
any page at the site's own address, then signs in on the journal, lands
on the journal's login page again, still signed out. Every later
sign-in on the journal ends the same way.

The user cannot reach the dashboard on that journal from that browser.
Nothing on screen says why, and no step on screen gets them in. Only
clearing the browser's cookies for the site helps, and only until the
next visit to the site's address.

It needs the setup `config.inc.php` documents as "URLs that map to a
subdomain" (`base_url[journal] = http://journal.example.com` beside the
site's own `base_url[index]`). A journal on a domain of its own, or
under a path of the site's address, is not affected.

## Impact

- **Lost**: the sign-in itself: editors, authors and reviewers cannot
  reach the dashboard on the journal, and nothing tells them why.
- **Who**: every user of a journal served at a subdomain of the site's
  address, in any browser that has opened a page at the site's address
  first. On a one-journal install the site's address forwards to the
  journal, so opening the site's address is enough.
- **Way round**: none on screen. Clearing the browser's cookies for the
  site lets the next sign-in work, until the user opens the site's
  address again.

High: sign-in fails with no way round on screen, in a documented
setup that is not the default (journals on subdomains).

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same: their press and
  server have the path `publicknowledge` too).
- In `config.inc.php`, `[general]`, the site on one host and the journal
  on a subdomain of it:

  ```ini
  base_url = "http://site.test"
  base_url[index] = "http://site.test"
  base_url[publicknowledge] = "http://publicknowledge.site.test"
  allowed_hosts = '["site.test", "publicknowledge.site.test"]'
  ```

  Both names resolve to the server, and the web server rewrites each
  host's addresses to `index.php`, as `base_url` overrides need (for
  `publicknowledge.site.test`, `/<path>` to
  `/index.php/publicknowledge/<path>`; for `site.test`, to
  `/index.php/index/<path>`).
- A browser with no cookies for `site.test` (a new private window).

Steps:

1. Open http://site.test/. The dataset's one-journal site sends the
   browser on to the journal's home page,
   http://publicknowledge.site.test/index.php/publicknowledge/en/ (on a
   site with several journals, press the journal's name).
2. Press "Login" in the journal's header.
3. Sign in as `dbarnes` (password `dbarnesdbarnes`), "Keep me logged in"
   unticked, and press "Login".
4. Open http://publicknowledge.site.test/en/dashboard.

**Expected**: step 3 lands on the dashboard ("Submissions"), signed in
as `dbarnes`; step 4 shows it again.

**Observed**: step 3 lands on the journal's login page, signed out:

```
http://publicknowledge.site.test/en/login?source=%2Findex.php%2Fpublicknowledge%2Fen%2Fdashboard%2Feditorial
```

The header shows "Register" and "Login". Step 4 does the same. The
browser (Chromium 151.0.7922.34) now holds two session cookies of the
same name, one for `.site.test` and one for `.publicknowledge.site.test`.
Signing in again gives the same result.

Control: in a new private window that opens
http://publicknowledge.site.test/ first, without step 1, the same
sign-in lands on "Submissions", and the browser holds one session
cookie.

## Cause

`PKPContainer::loadConfiguration()` (lib/pkp
`classes/core/PKPContainer.php`) sets the session cookie's domain to the
request's own host:
`'domain' => $_request->getServerHost(false, false) ?: 'localhost'`.
Laravel's `StartSession` then sends the cookie with that `Domain` on
every response. A page at `site.test` sets the cookie for `.site.test`,
which the browser also sends to `publicknowledge.site.test`. The
journal's first response sets a second cookie of the same name for
`.publicknowledge.site.test`, with the same session id.

Sign-in rotates the session id (`PKPSessionGuard::updateSession()`,
`migrate(true)`), destroys the old session and writes the new id only
into the journal's cookie. On the next request the browser sends both
cookies. Chromium puts the older one first (same path, earlier creation
time), and PHP keeps the first of two cookies with the same name, so
the request carries the destroyed id. Laravel starts an empty session
under that id and writes it back into the journal's cookie. The signed-in
session stays in the `sessions` table, and no cookie names it any more.

The rule broken: a site and its subdomain journals must hold one
session cookie between them, or several cookies must be resolved to the
signed-in session. 3.4 did the second: `SessionManager::start()` (from
`pkp/pkp-lib#8544`, lib/pkp 12ff3eb40c) read every session id the
browser sent, kept the signed-in one, moved its cookie to the parent
domain and cleared the others. The Laravel session rewrite
(`pkp/pkp-lib#9566`, 5b34729cfd) removed `SessionManager` and set the
domain to the request's host, noting the earlier workaround as "fixed by
setting domain". That holds for one host, not for a site and its
subdomains.

Reach:

- OJS, OMP and OPS on `main` and 3.5: the same lib/pkp code, walked on
  each.
- The "Keep me logged in" cookie takes the same domain from the session
  configuration (Laravel's cookie jar); not walked.
- A journal on a domain of its own (`journal.test` beside `site.test`):
  not affected, since neither cookie reaches the other host; walked on
  the three apps.
- 3.3: `SessionManager::__construct()` tries to move the cookie to the
  parent domain with `ini_set('session.cookie_domain', …)` after
  `session_start()`, which PHP 7.2 and later refuse while a session is
  active, so the journal's cookie keeps the journal's host and the same
  two-cookie failure follows (code).

## Proposed fix

The open pull requests change 3.3's `SessionManager`, which `main` no
longer has. pkp/pkp-lib#6315's rule, "a host under the site's host uses
the site's host as the cookie domain", carries over to the place that
now sets the domain. Ported as below and tried, it shows the Expected,
and it passes the neighbour check. The proposal, for the team to decide:
in lib/pkp, choose the cookie domain from the site's `base_url`, and
expire the cookie that earlier versions set for the journal's own host.
Diff:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subdomain-journal-sign-in-lost/fix.diff).

```diff
--- a/lib/pkp/classes/core/PKPContainer.php
+++ b/lib/pkp/classes/core/PKPContainer.php
+    public static function getSessionCookieDomain(PKPRequest $request): string
+    {
+        $host = strtolower($request->getServerHost(false, false) ?: 'localhost'); // FIXME: Do not store default early in bootstrap
+        $siteBaseUrl = Config::getVar('general', 'base_url[' . Application::SITE_CONTEXT_PATH . ']') ?: Config::getVar('general', 'base_url');
+        $siteHost = strtolower((string) parse_url((string) $siteBaseUrl, PHP_URL_HOST));
+        return $siteHost && str_ends_with($host, '.' . $siteHost) ? $siteHost : $host;
+    }
@@ loadConfiguration()
-            'domain' => $_request->getServerHost(false, false) ?: 'localhost', // FIXME: Do not store default early in bootstrap
+            'domain' => static::getSessionCookieDomain($_request),
--- a/lib/pkp/classes/middleware/PKPStartSession.php
+++ b/lib/pkp/classes/middleware/PKPStartSession.php
+    protected function addCookieToResponse(Response $response, Session $session)
+    {
+        parent::addCookieToResponse($response, $session);
+        $config = $this->manager->getSessionConfig();
+        $host = strtolower(Application::get()->getRequest()->getServerHost(false, false) ?: '');
+        if ($host && $config['domain'] && $host !== $config['domain']) {
+            $response->headers->clearCookie($session->getName(), $config['path'], $host, …);
+        }
+    }
```

With the fix in, the Steps end on "Submissions" on the three apps, and
the browser holds one cookie, for `.site.test`. A journal on a domain
of its own keeps its own cookie and signs in, with the fix in and out.
The domain is chosen in the one place every session cookie takes it
from, so the "Keep me logged in" cookie follows. The site's own pages
already set their cookie for the site's host and its subdomains, so the
fix sends no cookie to a host that does not already receive one.

**Alternatives**:

- Resolve several cookies to the signed-in session, as 3.4's
  `SessionManager::start()` did: it means parsing the raw `Cookie`
  header around Laravel's session start, more code against a framework
  that expects one cookie.
- A `config.inc.php` setting for the cookie domain (pkp/pkp-lib#6305):
  it leaves the default broken for the documented subdomain setup.

**What goes with it**:

- The expiry of a journal-host cookie set by an earlier version matters
  for browsers that already hold one from before the upgrade, where it
  is the older cookie and would still be sent first. The trial did not
  walk that case.
- Backport to 3.5: the same two files, applied as written.
- A unit test of `getSessionCookieDomain()`: site host, subdomain, own
  domain, a site `base_url` with a path.

Medium: two classes in lib/pkp, with a unit test, and a change to the
cookie domain that every session depends on.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/subdomain-journal-sign-in-lost/walk.js`
  with `lib.js` beside it, after a reset of a dataset install:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/subdomain-journal-sign-in-lost/walk.js`
  (`WALK_MODE=nb` runs the neighbour, a journal on `pkjournal.test`).
  The script writes the `base_url`, `base_url[index]`,
  `base_url[publicknowledge]` and `allowed_hosts` lines into the
  install's config, maps `site.test`, `*.site.test` and `pkjournal.test`
  to the machine in Chromium (`--host-resolver-rules`), and puts a small
  rewriting proxy in front of PHP's built-in server (`rewriteProxy()` in
  `lib.js`), standing in for the web server's rewrite rules.
- Walked on `main` (OJS b1ec034783, OMP 49428969e, OPS 54f4eb68d5;
  lib/pkp 8b5643375d) and `stable-3_5_0` (OJS de74352074, OMP
  f9910f58e, OPS d32fe2c0b1; lib/pkp ce61febf00), PHP 8.3, PostgreSQL,
  the default dataset of each, Chromium 151.0.7922.34 (Playwright).
  Database-independent: the fault is in cookies.
- Browser order: RFC 6265 asks browsers to send the cookie with the
  longer path first, then the one created earlier; Chromium does. A
  browser that sent the journal's cookie first would show the Expected;
  only Chromium was walked.
- Fix tried on `main` (`bin/try-fix.js` with `fix.diff`, the three
  apps): the Steps showed the Expected; the neighbour showed sign-in on
  the own-domain journal with the fix in and out. The expiry of an older
  journal-host cookie was not exercised (a fresh browser never gets
  one).
- Code reads: 3.4, lib/pkp `origin/stable-3_4_0` (c0bff44f51)
  `classes/session/SessionManager.php` `start()`,
  `clearDiscardedSessions()`; 3.3, lib/pkp `origin/stable-3_3_0`
  (1b0700cb7f) `classes/session/SessionManager.inc.php`
  `__construct()`, `regenerateSessionId()`. App tips: OJS 792fe5d38b,
  OMP a8de4e90f, OPS 145015da42 (3.4); OJS 8c435cf489, OMP d63a38982,
  OPS 38428a2f62 (3.3). On `main`: `PKPContainer::loadConfiguration()`,
  `PKPSessionGuard::updateSession()`,
  `updateSessionCookieToResponse()`, `Dispatcher::initSession()`,
  Laravel's `StartSession::addCookieToResponse()`.
- Introduced: `git blame` on the domain line names a0775aa940 (Alec
  Smecher, 2024-07-04), which only added the `'localhost'` default; the
  line came with 5b34729cfd (pkp/pkp-lib PR 9596), whose commit list
  says "removed older implementation cookie issue override method as
  fixed by setting domain".
- Unverified: the "Keep me logged in" cookie, not walked. The walk also
  tried signing in on the site's own login page
  (http://site.test/index.php/index/en/login) as a way round; it was
  refused with "Invalid username/email or password." on both versions
  and was not traced, so the report claims no way round through it.
- 3.4 and 3.3 were not walked (not asked for).
