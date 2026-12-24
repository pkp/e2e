# Journal on a subdomain of the site's main address: sign-in returns to the login page after the main address was opened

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

"Regression" here: the fault was in 3.3, 3.4 fixed it
(`pkp/pkp-lib#8544`), and the 3.5 session rewrite named under
Introduced brought it back. "(code)" marks a version read in the code
rather than tried in a browser.

## Summary

An install serves its site's main address on one host and a journal
(press, preprint server) on a subdomain of it: `site.example` and
`journal.site.example`. A user whose browser opens the main address
before it has opened the journal's own address, then signs in on the
journal, lands on the journal's login page again, still signed out.
Every later sign-in in that browser ends the same way. This was seen in
Chromium; Evidence says what decides it in other browsers.

On a one-journal install the main address forwards every visitor to the
journal, so each user who arrives that way meets it at their first
sign-in. A private window or another browser that opens the journal's
own address first signs in normally, until it too opens the main
address. Nothing on screen tells the user why sign-in fails or how to
get round it.

It needs the setup `config.inc.php` documents as "URLs that map to a
subdomain" (`base_url[journal] = http://journal.example.com` beside
`base_url[index]`). A journal on a domain of its own, or under a path of
the main address, is not affected.

## Impact

- **Lost**: the sign-in itself, for everyone who signs in on the
  journal: editors, authors, reviewers, and readers signing in for
  subscription content.
- **Who**: on a subdomain journal, every user whose browser opened the
  main address first. A user already signed in on the journal is not
  signed out by a later visit to the main address (code).
- **Way round**: a private window, another browser, or clearing the
  browser's cookies for the site, each followed by opening the
  journal's own address and not the main one. None of these is offered
  on screen, and the fault comes back once the main address is opened.

High: sign-in fails with no way round on screen, in a documented setup
that is not the default. The way round above is one a user has to
guess, and on a one-journal install the main address is the one they
are likely to use. It would be medium if the journal's own address were
the one users normally open.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same: their press and
  server have the path `publicknowledge` too).
- In `config.inc.php`, `[general]`, the main address on one host and the
  journal on a subdomain of it:

  ```ini
  base_url = "http://site.test"
  base_url[index] = "http://site.test"
  base_url[publicknowledge] = "http://publicknowledge.site.test"
  allowed_hosts = '["site.test", "publicknowledge.site.test"]'
  ```

- Both names resolve to the server, and the web server rewrites
  addresses the way a `base_url` on another host needs, since the app
  then builds addresses without `index.php` or the context's path (for
  example http://publicknowledge.site.test/en/login). A request for a
  file that exists, or for a path that already starts with
  `/index.php`, is served as it is. Any other path on
  `publicknowledge.site.test` goes to `/index.php/publicknowledge<path>`,
  and any other path on `site.test` to `/index.php/index<path>`.
- A browser with no cookies for `site.test` (a new private window).

Steps:

1. Open http://site.test/. The one-journal site forwards the browser to
   the journal's home page, "Journal of Public Knowledge", on
   `publicknowledge.site.test`.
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

- OJS, OMP and OPS on `main` and 3.5: the same lib/pkp code, seen on
  screen on each.
- The "Keep me logged in" cookie takes the same domain from the session
  configuration (Laravel's cookie jar); not tried on screen.
- A journal on a domain of its own (`journal.test` beside `site.test`):
  not affected, since neither cookie reaches the other host; seen on
  screen on the three apps.
- A user already signed in on the journal, whose browser opens the main
  address afterwards: the journal's cookie is then the older one and is
  sent first, so the user stays signed in (code).
- A sign-in at the main address: its cookie is set for the main host and
  so reaches the journal; it signs the user in there too unless the
  browser already holds an older journal cookie, which is sent first
  (code; the one attempt on screen was refused, see Evidence).
- 3.3: `SessionManager::__construct()` tries to move the cookie to the
  parent domain with `ini_set('session.cookie_domain', …)` after
  `session_start()`, which PHP 7.2 and later refuse while a session is
  active, so the journal's cookie keeps the journal's host and the same
  two-cookie failure follows (code).

## Proposed fix

pkp/pkp-lib#6315's rule, "a host under the site's host uses the site's
host as the cookie domain", carries over to the place that now sets the
domain. The proposal, for the team to decide, is two changes in lib/pkp
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subdomain-journal-sign-in-lost/fix.diff)):

- `PKPContainer::loadConfiguration()` takes the cookie domain from a new
  `PKPContainer::getSessionCookieDomain()`. That method returns the main
  address's host (`base_url[index]`, else `base_url`) when the request's
  host is a subdomain of it, and the request's host otherwise.
- `PKPStartSession::addCookieToResponse()` calls the parent, then, when
  the chosen domain differs from the request's host, also expires the
  cookie of that name set for the request's host alone. Today's `main`
  and 3.5 code sets such cookies. After an upgrade a browser may hold
  one that is older than its main-host cookie, and it would still be
  sent first.

Tried on `main` on the three apps: with the fix in, the Steps end on
"Submissions" and the browser holds one cookie, for `.site.test`. A
journal on a domain of its own (`pkjournal.test` beside `site.test`)
keeps its own cookie and signs in, with the fix in and out. The upgrade
case the second change exists for was not tried.

With the fix, every session cookie on a subdomain journal is set for
the main address's host, so it also goes to the main address and its
other subdomains. That applies to a user who only ever opens the
journal too. 3.4's fix (`pkp/pkp-lib#8544`) did the same: it moved the
cookie to the parent domain.

The expiry runs on every response from a subdomain host, on purpose:
the server cannot see a cookie's domain, so it cannot tell when one is
left. It costs one extra `Set-Cookie` header per response. Limiting it
to requests whose raw `Cookie` header carries the name twice would save
that header, at the price of parsing the header.

The domain is chosen in the one place every session cookie takes it
from, so the "Keep me logged in" cookie follows.

**Alternatives**:

- Resolve several cookies to the signed-in session, as 3.4's
  `SessionManager::start()` did: it means parsing the raw `Cookie`
  header around Laravel's session start, more code against a framework
  that expects one cookie.
- A `config.inc.php` setting for the cookie domain (pkp/pkp-lib#6305):
  it leaves the default broken for the documented subdomain setup.

**What goes with it**:

- A check of the upgrade case: a browser holding an older
  journal-host cookie signs in once the fix is in.
- Backport to 3.5: the same two files, applied as written.
- A unit test of `getSessionCookieDomain()`: the main host, a subdomain,
  a domain of its own, and a main address with a path.

Medium, not small: 3.4's fix cannot be brought back, since its class and
PHP's own sessions are gone. Two classes need a new cookie rule and the
expiry, and the upgrade case needs a check of its own.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/subdomain-journal-sign-in-lost/walk.js`
  with `lib.js` beside it, after a reset of a dataset install:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/subdomain-journal-sign-in-lost/walk.js`
  (`WALK_MODE=nb` runs only the own-domain journal on `pkjournal.test`;
  `WALK_MODE=wayround` only the sign-in at the main address). The script
  writes the `base_url`, `base_url[index]`, `base_url[publicknowledge]`
  and `allowed_hosts` lines into the install's config, maps `site.test`,
  `*.site.test` and `pkjournal.test` to the machine in Chromium
  (`--host-resolver-rules`), and puts a small proxy in front of PHP's
  built-in server that does the rewrite the Preconditions describe
  (`rewriteProxy()` in `lib.js`).
- Run on `main` (OJS b1ec034783, OMP 49428969e, OPS 54f4eb68d5;
  lib/pkp 8b5643375d) and `stable-3_5_0` (OJS de74352074, OMP
  f9910f58e, OPS d32fe2c0b1; lib/pkp ce61febf00), PHP 8.3, PostgreSQL,
  the default dataset of each, Chromium 151.0.7922.34 (Playwright).
- Step 1's forward lands on
  http://publicknowledge.site.test/index.php/publicknowledge/en/ in the
  run, while the journal's own links use the `/en/…` form; both reach
  the journal's home page.
- Other browsers: RFC 6265 asks browsers to send the cookie with the
  longer path first, then the one created earlier, and Chromium does. A
  browser that sent the journal's cookie first would show the Expected.
  Only Chromium was run.
- Fix tried on `main` with `bin/try-fix.js` and `fix.diff`.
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
- Unverified: the run also tried signing in at the main address's own
  login page (http://site.test/index.php/index/en/login); it was refused
  with "Invalid username/email or password." on both versions and was
  not traced, so the report claims no way round through it. The
  already-signed-in case in the Cause is a code read, not run.

Report: refresh owed — the site login refused at the main address, which Evidence leaves untraced, looks like pkp/pkp-lib#13713 (docs/issues/pkp-lib-13713-site-pages-sign-in-language-base-url-index.md): check it with that report's `fix.diff` in and name the cause (2026-12-24)
