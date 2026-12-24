# Site with its own `base_url[index]` and two languages: sign-in on the site's login page is always refused

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; addresses carry no language)
  - 3.3: none (code; the same)
- **Introduced** `pkp/pkp-lib#9628` for `pkp/pkp-lib#699` · [101a0978d3](https://github.com/pkp/pkp-lib/commit/101a0978d3ccef52855916017d95bbaf75eef018) · 2024-04-17 · jyhein (jyhein)
- **Upstream** pkp/pkp-lib#13713 (open), this report's origin, which names only the language change; fix in PRs pkp/pkp-lib#13928 and pkp/pkp-lib#13931 (the same change for 3.5; both open, not yet in main); pkp/ojs#6149, pkp/omp#2604 and pkp/ops#1539 are 3.5 submodule updates for it, pkp/ojs#6144 runs the tests only
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13713`
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a site with two or more languages whose `config.inc.php` gives the
site an address of its own (`base_url[index]`), nobody can sign in on the
site's own login page. It answers "Invalid username/email or password"
even when both are right. "Forgot your password?" on that page says a
confirmation was sent, and no email goes out.

Opening Administration while signed out ends in the browser's "too many
redirects" error. An administrator who is signed in and chooses another
language in Administration gets "404 Not Found".

Signing in on a journal's login page still works and also opens
Administration, but nothing on screen says so. It does not help when
every journal has a host of its own: the administrator then has no
working sign-in on the site's host and can save nothing in
Administration. Sites with one language, and journals' own pages, are not
affected.

## Impact

- **Lost**: every sign-in, password reset request and registration sent
  from the site's own pages. In Administration, for an administrator who
  is signed in, the buttons for the caches, the user sessions and the
  scheduled task log do nothing. Site Settings and the list of journals
  still save.
- **Who**: everyone who signs in, registers or resets a password on the
  site's pages rather than a journal's, and the site administrator.
- **Way round**: sign in on a journal's login page, then open
  Administration. For the language, choose it on one of the journal's
  editorial screens first. Administration stays out of reach this way in
  two setups: when every journal has a host of its own, and, on `main`,
  when `password_timeout` is on (it is off by default), so that
  Administration asks for the password again. The way out is then to take
  the `base_url[index]` line out of `config.inc.php` for a while.

Medium: sign-in fails with a misleading message, but it works on a
journal's login page. It would be high if most sites with `base_url[index]`
had every journal on a host of its own, where the administrator is locked
out.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same). Its site has
  two languages, English and French.
- In `config.inc.php`, `[general]`, keep `base_url` and add the site's own
  address below it, with the install's own host:

  ```ini
  base_url = "http://localhost:8000"
  base_url[index] = "http://localhost:8000/index.php/index"
  ```

Signing in:

1. In a new private window, open `/index.php/publicknowledge/en/login` and
   sign in as `admin` (password `admin`).
2. Open Administration, `/index.php/index/en/admin`.
3. In the initials menu, press "Logout". The site's login page opens
   (`/index.php/index/en/login`).
4. Enter `admin` and `admin`, and press "Login".

Resetting a password:

5. In a new private window, open `/index.php/index/en/login` and press
   "Forgot your password?".
6. Enter `dbarnes@mailinator.com` and press "Reset Password".

Opening Administration signed out:

7. In a new private window, open `/index.php/index/en/admin`.

Changing the language:

8. In a new private window, sign in as in step 1 and open
   Administration › "Site Settings", `/index.php/index/en/admin/settings`.
9. In the initials menu, under "Change Language", choose French.

**Expected**: step 4 signs the administrator in. Step 6 sends the email
"Password Reset Confirmation". Step 7 opens the login page. Step 9
reopens Site Settings in French, at `/index.php/index/fr_CA/admin/settings`.

**Observed**:

- Step 4: the login page again, signed out, with "Invalid username/email
  or password. Please try again."
- Step 6: "A confirmation has been sent to your email address if a
  matching account was found." No email is sent.
- Step 7: the browser gives up (Chromium: `ERR_TOO_MANY_REDIRECTS`). The
  server alternates between two addresses:

  ```
  302 /index.php/index/en/admin
  302 /index.php/index/login?source=%2Findex.php%2Findex%2Fen%2Fadmin
  ```

- Step 9: "404 Not Found", at `/index.php/index/fr_CA/en/admin/settings`.

Control: with the `base_url[index]` line removed, steps 4 and 9 give the
Expected. With the line in place, the same password request on the
journal's login page sends the email.

**With the journal on a host of its own.** Preconditions, in place of the
two lines above:

- In `config.inc.php`, `[general]`:

  ```ini
  base_url = "http://site.test"
  base_url[index] = "http://site.test"
  base_url[publicknowledge] = "http://pkjournal.test"
  allowed_hosts = '["site.test", "pkjournal.test"]'
  ```

- Both names resolve to the server, and the web server passes a path that
  is neither a file nor starts with `/index.php` on to
  `/index.php/index<path>` on `site.test` and to
  `/index.php/publicknowledge<path>` on `pkjournal.test`.

Steps:

10. In a new private window, open `http://pkjournal.test/en/login` and sign
    in as `admin`.
11. Open `http://site.test/index.php/index/en/admin`.
12. To see whether the journal's host is a way round, open
    `http://pkjournal.test/index.php/index/en/admin/settings` and press
    "Save".

**Expected**: step 11 opens the site's login page, and signing in there
opens Administration.

**Observed**: step 11 ends in "too many redirects", as in step 7, and the
site's login page refuses `admin` as in step 4. Step 12 opens Site
Settings, but "Save" answers "An unexpected error has occurred. Please
reload the page and try again.", because the form is sent to `site.test`,
where nobody is signed in.

## Cause

Since 3.5, a page address carries the language when its journal or the
site has more than one (`/index/en/login`). `PKPPageRouter::url()`
(lib/pkp `classes/core/PKPPageRouter.php`) writes it, and
`_setLocale()` redirects any request whose address lacks it to the same
address with it.

`url()` decides whether to write the language from the wrong value. It
takes `$context` from `PKPRouter::_urlGetBaseAndContext()`, which returns
`null` for the path when `config.inc.php` overrides the address, because
the path is then part of the overriding address. `url()` turns that
`null` into an empty string (line 359) and asks
`_getContextAndLocales()` for its languages:

```php
[$contextObject, $contextLocales] = $this->_getContextAndLocales($request, $context ?? '');
```

`_getContextAndLocales()` first uses the journal being served, if there is
one, whatever path it is given. So a journal's own pages are not affected
when the journal has an address of its own. On the site's pages no journal
is served, the method goes by the path, and it returns the site's
languages only for the path `index`. For the empty string it returns
none, so the site's pages write the site's addresses without a language.

`_setLocale()` then breaks each kind of request in its own way:

- **A form** is answered with a 302 to the address with the language. The
  browser follows with a GET, and what was typed is gone.
  `LoginHandler::signIn()` sees no username and reports a wrong one;
  `requestResetPassword()` sees no address and shows its usual message.
- **An address with a `source`**: a signed-out visitor to Administration is
  sent to `/index/login?source=<Administration>`. Instead of adding the
  language to that login address, `_setLocale()` redirects to the
  `source`. That is Administration again, and the two send the browser
  back and forth.
- **"Change Language"**: the link has no language, so `_setLocale()`
  looks for `/index` alone in the page's address and puts the new
  language after it, in front of the old one.

The reach, seen on screen unless marked:

- The other page forms of the site: "Register" reopens empty and creates
  no account; "Clear Data Caches" shows
  `{"status":false,"content":"","elementId":"0","events":[]}` and clears
  nothing. "Expire User Sessions", "Clear Template Cache", the scheduled
  task log's button and the forms that set a new password are sent the
  same way (code).
- `main` with `[security] password_timeout` above 0:
  `ReauthenticationRequiredPolicy` sends a signed-in administrator to
  `admin/confirmAccess?source=<Administration>`, also without a language,
  so Administration ends in the same loop. The "Confirm Access" form is a
  page form too: opened by its address, its "Submit" loses the password
  and ends in the loop. Seen on OJS; OMP and OPS run the same code (code).
  3.5 has no such setting.
- Any form of `base_url[index]`: with the example `config.inc.php` gives
  (`base_url[index] = http://www.example.com`, the web server rewriting
  addresses), sign-in and the language change fail the same way.
- Not affected: forms sent to the REST API or to grid components, whose
  addresses carry no language. Saving Site Settings works; creating a
  journal is sent the same way (code).

## Proposed fix

A proposal: merge the change `pkp/pkp-lib#13928` makes
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/site-pages-sign-in-language-base-url-index/fix.diff)).
When the overriding address leaves no path, `url()` works the path out
again before it asks for the languages: the context passed in, else the
one being served, else `index`.

```diff
-            [$contextObject, $contextLocales] = $this->_getContextAndLocales($request, $context ?? '');
+            // $context is null when base_url is overridden, so find the context path another way
+            $localeContextPath = $context ?? $newContext ?? $this->getContext($request)?->getPath() ?? Application::SITE_CONTEXT_PATH;
+            [$contextObject, $contextLocales] = $this->_getContextAndLocales($request, $localeContextPath);
```

This is where the mistake is made, so every link and form on the site's
pages is covered, whatever code builds it. `_urlGetBaseAndContext()` picks
the context in the same order. The change keeps the intent of
`pkp/pkp-lib#699`: the language belongs in the address. The two other
callers of `_urlGetBaseAndContext()`, `PKPComponentRouter` and
`APIRouter`, write no language and need no change.

Tried on `main`, OJS, OMP and OPS: steps 1 to 11 show the Expected.
"Register" creates the account and "Clear Data Caches" returns to
Administration. With `password_timeout` on (OJS), "Confirm Access" opens
and its password leads to Administration. An old link to the login page
that has a `source` and no language also ends on the login page.

Checked for side effects, with the same result before and after the fix:
an install without `base_url[…]` lines, the journal's own pages (sign-in,
"Change Language", links), a journal with its own `base_url[…]`, and a
site with one language, whose addresses stay without one.

**Alternatives**:

- Make `_setLocale()` leave POST requests alone: forms would work, but the
  redirect loops and the 404 would stay.
- Make `_setLocale()` drop any language it finds in the page's address:
  this mends "Change Language" only.

**What goes with it**:

- To do: review and merge `pkp/pkp-lib#13928` on `main` and
  `pkp/pkp-lib#13931`, the same change on 3.5, and add a unit test, which
  neither has.
- The unit test belongs in lib/pkp `PKPPageRouterTest`: on a request to
  `/index/…` with `base_url[index]` set and two site languages, the site's
  address carries the language. `config.request1.inc.php` has no
  `base_url[index]` and other router and request tests share it, so the
  test needs a config file of its own. No router test sets up a site yet;
  `PKPRequest::getSite()` takes one from `Registry::set('site', …)`.
- Left out: `_getContextAndLocales()` still puts the journal being served
  first, so a link from a journal's page to the site or to another journal
  takes its language from the wrong place. That is `pkp/pkp-lib#13182`.
- Left out: "Change Language" when the site's address does not contain
  `/index.php/index`, as in the example in `config.inc.php`. With the fix
  it opens the home page in the new language, not the same screen, since
  `_setLocale()` recognises only addresses that start with
  `/index.php/<path>`. A journal with such an address behaves this way
  today, with or without the fix.
- No stored data is wrong.

Small: one line in the shared router, and a unit test.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/site-pages-sign-in-language-base-url-index/walk.js`
  with `lib.js` beside it, on a freshly loaded default dataset:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/site-pages-sign-in-language-base-url-index/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). It writes the
  `base_url[…]` lines into the install's config itself. `WALK_MODE` picks
  the part: `steps` (default), `example` (the config's own example form),
  `hosts` (the journal on a host of its own), `reach` (the other forms and
  the way round for the language), `confirm` (`password_timeout` on, Site
  Settings saved, the old login link; `main` only), `nb` (the setups
  checked for side effects; its one-language site is set with SQL on
  `site.supported_locales`).
- `example` and `hosts` map `site.test` and `pkjournal.test` to the machine
  in Chromium and put a small proxy in front of PHP's built-in server,
  which does the rewrite a web server does for such addresses
  (`rewriteProxy()` in `lib.js`). No Apache or nginx was run.
- Walked on `main` (OJS 72ce089930 with lib/pkp 63c92db834; OMP fdaa061ad
  and OPS 02762db6f4 with lib/pkp d08e06d6ca): all parts,
  `confirm` on OJS only. On `stable-3_5_0` (OJS f773b2bdae, OMP
  2b54ca034, OPS a01504111a; lib/pkp f8d3de8bd3): `steps`, `hosts` and
  `reach`. PHP 8.3, PostgreSQL; the fault does not depend on the database.
- In the control without `base_url[index]`, sign-in (step 4) and the
  language change (step 9) were walked; the signed-out Administration was
  not.
- After the 404 of step 9, "Back" reopens Site Settings in English, and
  the next Administration screen is English too: the choice is lost.
- The fix was applied for the walks with `bin/try-fix.js`. On 3.5 the diff
  was only checked to apply.
- Step 12 was walked on OJS `main` only; signing in on the site's host in
  that setup with the fix in was walked on the three apps.
- Code reads: `PKPPageRouter::url()`, `_getContextAndLocales()`,
  `_setLocale()`, `PKPRouter::_urlGetBaseAndContext()`,
  `Validation::redirectLogin()`, `LoginHandler::signIn()`,
  `requestResetPassword()`, `AdminHandler`, `templates/admin/index.tpl`,
  `ReauthenticationRequiredPolicy` and `ConfirmPasswordForm` (the last two
  the same files in the three apps' lib/pkp), on `main`; the router's
  `url()` and `_setLocale()` are the same on 3.5.
  3.4 (lib/pkp 02ad930c96; OJS e6d9c737b2, OMP 3a0c0b1919, OPS 7fd94024c1)
  and 3.3 (lib/pkp d37257454f; OJS 57a4f64f2a, OMP 09af213a7b, OPS
  85536745d3): `PKPPageRouter::url()` writes no language, and
  `PKPUserHandler::setLocale()` stores the choice and returns to the page.
  101a0978d3 is on neither branch.
- Introduced: `git blame` on line 359 names d9f093ea68 (2024-06-28), a
  rework of the same line (`$context[0] ?? ""` before it); the line and
  the empty result for an empty path came with 101a0978d3.
- Trackers searched for the sign-in refusal, the redirect loop and the
  language 404, by their words and by the class and methods above:
  `pkp/pkp-lib#13182` (another journal's language in an address) and
  `pkp/pkp-lib#13463` (the language block when the server's name differs
  from the browser's address) touch the same methods for other causes.
