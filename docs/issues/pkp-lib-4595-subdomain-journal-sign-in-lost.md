# Sign-in returns to the login page: journal on a subdomain of the main address, or a site with and without `www.`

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
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

"(code)" marks a version read in the code rather than tried in a browser.

Update 2026-12-24: walked again on `main` and 3.5. New: a site that
answers with and without `www.` is hit too, a site whose main address is
`www.…` beside its subdomain journals is not, and the proposed fix is
corrected for browsers that hold a cookie from before it.

## Summary

A user signs in on the journal (press, preprint server) and lands on its
login page again, still signed out. Trying again there ends the same way.
It happens once the browser has opened the site on a parent of the
journal's address, and nothing on screen tells the user why or how to get
round it. This was seen in Chromium, the only browser tried.

Two setups are hit:

- The main address is the bare domain and a journal has a subdomain of
  it: `example.com` and `journal.example.com`.
- The site answers on both `example.com` and `www.example.com`, with no
  redirect from one to the other. The user opens the address without
  `www.` and signs in on the one with it. This needs no `base_url[…]`
  line.

The pair in the example in `config.inc.php`, `www.example.com` for the
site and `myOtherJournal.example.com` for a journal, is not hit, unless
the site also answers on `example.com`. Nor is a journal under a path of
the main address, or on a domain of its own that answers on one name.

## Impact

- **Lost**: the sign-in itself, for everyone who signs in on the
  journal: editors, authors, reviewers, and readers signing in for
  subscription content.
- **Who**: with a subdomain journal, anyone who came through the main
  address. On a one-journal install that address forwards every visitor
  to the journal, so they meet it at their first sign-in. A user who is
  already signed in stays signed in, but after signing out they cannot
  sign in again.
- **How long**: 7 days after the browser last opened the parent address,
  by default (`session_lifetime`). Each new visit there starts the 7 days
  again. With `session_expire_on_close` on, until the browser is closed.
- **Way round, for a user**: a private window, another browser, or
  clearing the site's cookies, and then opening only the journal's own
  address. On an install with several journals whose site has one
  language, signing in on the main address's login page and then a second
  time on the journal also works. A one-journal install never shows that
  page, and on a site with two or more languages it refuses every sign-in
  ([pkp-e2e issue 1300](https://github.com/pkp/e2e/issues/1300)).
- **Way round, for an administrator**: no setting helps. They can change
  the addresses: let the site answer on one name only, the web server
  redirecting the other, and for subdomain journals make that name
  `www.example.com` rather than `example.com`. Browsers that already
  opened the parent address stay affected until its cookie expires.

High: signing in is a core task, nothing on screen leads the user to a
way round, and both setups are ordinary ones, though not the default. The example in
`config.inc.php` avoids the fault, so the severity does not rest on it.
It would be medium if nearly every such site redirected the bare domain
to `www.`.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same: their press and
  server have the path `publicknowledge` too).
- The names used below resolve to the server. The addresses assume port
  80; another port goes into the `base_url` lines, not into
  `allowed_hosts`.
- A browser with no cookies for `site.test` (a new private window) for
  each group of steps.

With and without `www.`, which needs no web server rewrite and runs on
PHP's built-in server. In `config.inc.php`, `[general]`:

```ini
base_url = "http://site.test"
allowed_hosts = '["site.test", "www.site.test"]'
```

1. Open http://site.test/.
2. Open http://www.site.test/index.php/publicknowledge/en/login.
3. Sign in as `dbarnes` (password `dbarnesdbarnes`), "Keep me logged in"
   unticked, and press "Login".

A journal on a subdomain. In `config.inc.php`, `[general]`:

```ini
base_url = "http://site.test"
base_url[index] = "http://site.test"
base_url[publicknowledge] = "http://publicknowledge.site.test"
allowed_hosts = '["site.test", "publicknowledge.site.test"]'
```

The app then builds addresses without `index.php` or the journal's path
(http://publicknowledge.site.test/en/login), so this group needs a web
server that rewrites them; PHP's built-in server does not. A request for
a file that exists, or for a path that starts with `/index.php`, is
served as it is. Any other path on `publicknowledge.site.test` goes to
`/index.php/publicknowledge<path>`, and any other path on `site.test` to
`/index.php/index<path>`.

4. Open http://site.test/. The one-journal site forwards the browser to
   the journal's home page, "Journal of Public Knowledge", on
   `publicknowledge.site.test`.
5. Press "Login" in the journal's header.
6. Sign in as `dbarnes`, as in step 3.
7. Open http://publicknowledge.site.test/en/dashboard.

**Expected**: steps 3 and 6 land on the dashboard ("Submissions"), signed
in as `dbarnes`; step 7 shows it again.

**Observed**: steps 3 and 6 land on the login page again, signed out:

```
http://www.site.test/index.php/publicknowledge/en/login?source=%2Findex.php%2Fpublicknowledge%2Fen%2Fdashboard%2Feditorial
http://publicknowledge.site.test/en/login?source=%2Findex.php%2Fpublicknowledge%2Fen%2Fdashboard%2Feditorial
```

The header shows "Register" and "Login". Step 7 does the same. The
browser (Chromium 151.0.7922.34) now holds two session cookies of the
same name, in the second group one for `.site.test` and one for
`.publicknowledge.site.test`.

Control: in a new private window that opens
http://publicknowledge.site.test/ first, without step 4, the same
sign-in lands on "Submissions", and the browser holds one session
cookie.

## Cause

`PKPContainer::loadConfiguration()` (lib/pkp
`classes/core/PKPContainer.php`) sets the session cookie's domain to the
request's own host:
`'domain' => $_request->getServerHost(false, false) ?: 'localhost'`.
Laravel's `StartSession` puts a cookie with that `Domain` on the
response, and `PKPSessionGuard::sendCookies()` sends it with pages and
redirects; API responses carry none. A page at `site.test` sets the
cookie for `.site.test`, which the browser also sends to
`publicknowledge.site.test`. The journal's first response sets a second
cookie of the same name for `.publicknowledge.site.test`.

Sign-in rotates the session id (`PKPSessionGuard::updateSession()`,
`migrate(true)`), destroys the old session and writes the new id only
into the journal's cookie. On the next request the browser sends both
cookies. Chromium puts the older one first, and PHP keeps the first of
two cookies with the same name, so the request carries the main
address's id, which names no signed-in session. Laravel starts an empty
session under that id and writes it into the journal's cookie. The
signed-in session stays in the `sessions` table, and no cookie names it
any more.

Opening the journal first does not help. Chromium counts a cookie that
gets a new value as newly created, so after the sign-in the journal's
cookie is the younger one and is sent second.

The rule broken: when the browser sends two session cookies, the server
must read the one that names the signed-in session, or see to it that
there is only one. 3.4 read them all: `SessionManager::start()` (from
`pkp/pkp-lib#8544`, lib/pkp 12ff3eb40c) kept the signed-in session,
moved its cookie to the parent domain and cleared the others. The Laravel
session rewrite (`pkp/pkp-lib#9566`, 5b34729cfd) removed `SessionManager`
and set the domain to the request's host, noting the earlier workaround
as "fixed by setting domain". That holds for one host, not for a host and
its subdomains.

Reach, seen on screen unless marked:

- Hit: any two hosts of one install where one is a subdomain of the
  other, when the parent is opened before the sign-in on the subdomain.
  Besides the Steps: `site.test` beside `www.site.test` whichever of the
  two `base_url` names; a journal's own domain that answers with and
  without `www.` (`pkjournal.test`, `www.pkjournal.test`).
- Not hit: `www.site.test` for the site beside `journal.site.test`, the
  pair in the config's own example. The two are siblings, so neither
  cookie reaches the other host. If the app also answers on `site.test`
  and the user opens that first, the sign-in is lost.
- Not hit: a journal on a domain of its own (`pkjournal.test` beside
  `site.test`).
- A user already signed in on the journal who then opens the main
  address stays signed in, because the journal's cookie is still the
  older one. After "Logout" the next sign-in is lost. With
  `cookie_encryption` on (`[security]`, off by default) every response
  changes the cookie's value, so the journal's cookie becomes the younger one at once
  and the user is signed out (tried on OJS `main`).
- A sign-in on the main address's own login page, on a site with one
  language, succeeds there. The journal is signed in too only if the
  browser had not opened the journal before; otherwise the journal's
  older cookie is still sent first. A second sign-in, on the journal,
  makes that cookie the younger one, and the journal then uses the
  session of the main address.
- With two or more languages that login page refuses every sign-in. That
  is a separate fault, `pkp/pkp-lib#13713`
  ([pkp-e2e issue 1300](https://github.com/pkp/e2e/issues/1300)): the
  login form's address lacks the language, and the redirect that adds it
  loses what was typed. Fixing it does not fix this one.
- The "Keep me logged in" cookie takes its domain from the same setting
  (code).
- 3.3: `SessionManager::__construct()` tries to move the cookie to the
  parent domain with `ini_set('session.cookie_domain', …)` after
  `session_start()`, which PHP 7.2 and later refuse while a session is
  active, so the same two-cookie failure follows (code).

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
  cookie of that name set for the request's host alone, which today's
  code sets.

The second change is needed for browsers that hold such a cookie when the
fix arrives. Without it they lose the sign-in even if they never opened
the main address, which works today. The expiry must carry the cookie's
own `SameSite` and no `Partitioned`, or Chromium keeps the old cookie:

```php
$response->headers->clearCookie($session->getName(), $config['path'], $host, $config['secure'] ?? false, $config['http_only'] ?? true, $config['same_site'] ?? null);
```

Tried on `main` on the three apps, and on 3.5 on OJS: both groups of
Steps end on "Submissions" with one cookie, for `.site.test`. Browsers
with cookies from before the fix (the journal opened, the sign-in already
lost, or signed in) sign in, or stay signed in, once it is in. A journal
on a domain of its own and the config's own example keep their own
cookies and sign in as before.

**The limit of this rule**: it covers only hosts under the main address's
host. These pairs still get two cookies and still lose the sign-in, where
3.4 resolved any pair:

- a main address of `www.example.com` on a site that also answers on
  `example.com` (tried);
- a journal's own domain that answers with and without `www.` (tried);
- a journal on a subdomain of another journal's own domain (code).

A redirect to one name in the web server avoids the first two. Covering
every pair in the app takes the first alternative.

With the fix, every session cookie on a subdomain journal is set for the
main address's host, so it also goes to the main address and its other
subdomains, as it did in 3.4.

The expiry goes out with every page and redirect on a subdomain host: the
server cannot see a cookie's domain, so it cannot tell when an old one is
left. It costs one `Set-Cookie` header each time.

**Alternatives**:

- Resolve several cookies to the signed-in session, as 3.4's
  `SessionManager::start()` did. It covers every pair of hosts, but it
  means parsing the raw `Cookie` header around Laravel's session start,
  more code against a framework that expects one cookie.
- A `config.inc.php` setting for the cookie domain (pkp/pkp-lib#6305):
  it leaves the default broken for both setups.

**What goes with it**:

- Backport to 3.5: the same diff applies.
- A unit test of `getSessionCookieDomain()`: the main host, a subdomain,
  a domain of its own, and a main address with a path.
- The fix of [pkp-e2e issue 1300](https://github.com/pkp/e2e/issues/1300)
  touches another file, and neither fix needs the other.

Medium, not small: 3.4's fix cannot be brought back, since its class and
PHP's own sessions are gone, and two classes need a new cookie rule that
must also hold for cookies already in browsers.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/subdomain-journal-sign-in-lost/walk.js`
  with `lib.js` beside it, after a reset of a dataset install:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/subdomain-journal-sign-in-lost/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `WALK_MODE` picks the
  part: `steps` (default, the subdomain group), `pairs` (the `www.` group,
  its case `plain`, and the other pairs of hosts), `nb` (a journal on a
  domain of its own), `sitelogin` (sign-ins around the main address) and
  `upgrade` (cookies from before the fix; it applies `FIX_DIFF` itself).
  The script's head describes the switches. It
  writes the `base_url`, `base_url[index]`, `base_url[publicknowledge]`
  and `allowed_hosts` lines into the install's config, maps `site.test`,
  `*.site.test` and `pkjournal.test` to the machine in Chromium
  (`--host-resolver-rules`), and puts a small proxy in front of PHP's
  built-in server that does the rewrite the Preconditions describe
  (`rewriteProxy()` in `lib.js`).
- Run on `main` (OJS 72ce089930 with lib/pkp 63c92db834; OMP fdaa061ad
  and OPS 02762db6f4 with lib/pkp d08e06d6ca) and `stable-3_5_0` (OJS
  f773b2bdae, OMP 2b54ca034, OPS a01504111a; lib/pkp f8d3de8bd3), PHP 8.3,
  PostgreSQL, the default dataset of each, Chromium (Playwright).
- On 3.5, the main address opened between the journal's home page and the
  sign-in, and the second sign-in after "Logout", were run on OJS only.
- The order of the cookies was read from the `Cookie` header each page
  request sent (`requests` in the script's records).
- Step 4's forward lands on
  http://publicknowledge.site.test/index.php/publicknowledge/en/ in the
  run, while the journal's own links use the `/en/…` form; both reach
  the journal's home page.
- Other browsers: RFC 6265 asks browsers to send the cookie with the
  longer path first, then the one created earlier, and Chromium does. RFC
  6265 also keeps a cookie's creation time when its value changes, where
  Chromium renews it, so a browser that follows the RFC there may differ
  when the journal was opened first. Only Chromium was run.
- Fix tried with `bin/try-fix.js` and `fix.diff`. Until 2026-12-24 its
  expiry call passed one argument too many: Symfony's
  `ResponseHeaderBag::clearCookie()` takes `sameSite` sixth and
  `partitioned` seventh, so the header went out as `partitioned` with no
  `samesite`. With that call the `upgrade` walk kept the old cookie and
  lost the sign-in; with the corrected one it passes. On 3.5 the diff was
  tried on OJS and checked to apply on OMP and OPS.
- `fix.diff` was also tried together with issue 1300's fix (the three apps)
  and with `cookie_encryption` on (OJS), before that correction, in
  browsers with no older cookie.
- Code reads: 3.4, lib/pkp `origin/stable-3_4_0` (02ad930c96)
  `classes/session/SessionManager.php` `start()`,
  `clearDiscardedSessions()`; 3.3, lib/pkp `origin/stable-3_3_0`
  (d37257454f) `classes/session/SessionManager.inc.php`
  `__construct()`, `regenerateSessionId()`. App tips: OJS e6d9c737b2,
  OMP 3a0c0b191, OPS 7fd94024c1 (3.4); OJS 57a4f64f2a, OMP 09af213a7,
  OPS 85536745d3 (3.3). On `main`: `PKPContainer::loadConfiguration()`,
  `PKPSessionGuard::updateSession()`, `sendCookies()`,
  `updateSessionCookieToResponse()`, `Dispatcher::initSession()`,
  Laravel's `StartSession::addCookieToResponse()`.
- Introduced: `git blame` on the domain line names a0775aa940 (Alec
  Smecher, 2024-07-04), which only added the `'localhost'` default; the
  line came with 5b34729cfd (pkp/pkp-lib PR 9596), whose commit list
  says "removed older implementation cookie issue override method as
  fixed by setting domain".
- How long: each session cookie's expiry was read in the browser, 7 days
  after the response that set it; `session_expire_on_close` and the
  administrator's redirect are code reads.
- Unverified: any browser but Chromium.
