# A static page or custom page whose "Path" has a "." in its first two parts, or a "/" too many, answers "404 Not Found"

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP (static pages and custom pages), OPS (custom pages)
  - 3.5: OJS, OMP (static pages and custom pages), OPS (custom pages)
  - 3.4: OJS, OMP (static pages and custom pages), OPS (custom pages) (code)
  - 3.3: OJS, OMP (static pages and custom pages), OPS (custom pages) (code)
- **Introduced** static pages: [6f150db](https://github.com/pkp/staticPages/commit/6f150db08051dd811522c83fd45141dc4622f553)
  in pkp/staticPages · 2014-09-25 · Alec Smecher (asmecher), no PR;
  custom pages: `pkp/pkp-lib#3335` for `pkp/pkp-lib#2899` ·
  [ecb3765224](https://github.com/pkp/pkp-lib/commit/ecb3765224696d73ef695699d995b416bcd2bec2)
  · 2018-01-18 · Dimitris Efstathiou (defstat)
- **Upstream** none found (2026-12-31)
- **Tracked in** spec U09 [A10](https://github.com/pkp/e2e/blob/main/docs/specs/U09-custom-pages-and-blocks.md#a10)
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-31: walked again on `main` and 3.5, and the fault is wider.
A "/" at either end of the "Path", or a "//" in it, ends at the "404 Not
Found" page as a "." does (steps 7 to 9 and 12). "/" or "." alone opens
the home page. The site's own "Custom Page" items, read in the code
before, fail the same ways on screen (steps 13 to 15). The Proposed fix
has a second part, for the "/".

## Summary

A manager adds a static page, or a "Custom Page" item under Settings ›
Website › "Setup" › "Navigation", and gives it a "Path" with a "." in
its first or second part. The parts are what "/" separates, so
"dot.only" and "deep/Mixed_1.x" qualify and "one/two/three.x" does not.
The static page window and the item window both save it, because their
rule for "Path" allows a ".": "The path field must contain only
alphanumeric characters plus '.', '/', '-', and '_'." The page is
listed. But its address, typed or followed from the list's "Path" link,
answers a bare "404 Not Found" page. A "." in a later part works.

A "Path" that begins or ends with "/", or holds "//" ("/lead", "trail/",
"a//b"), is saved and listed the same way, and its address answers the
same "404 Not Found" page. A page or item saved under "/" or "." alone
can never be opened either: its address is the home page. The site's own
"Custom Page" items, which the site administrator adds, do all of this
too.

Nobody is told that the path cannot be used: the manager finds out by
opening the page, or when readers report a dead menu link. The page
opens once it is saved under a path without a "." in its first two parts
and without a "/" at either end or doubled.

Static pages come from the Static Pages plugin, which ships with OJS and
OMP; "Custom Page" items exist in all three apps. The fix touches two
repositories, pkp-lib and the Static Pages plugin.

## Impact

- **Lost**: the page is unreachable under the path chosen for it, and a
  menu link to it leads readers to "404 Not Found".
- **Who**: a manager who picks a path with a "." near its start (a file
  name such as "fees.html", a version such as "policy/v1.2") or types it
  as addresses are often written ("/fees", "fees/"); for the site's own
  items, the site administrator; and every reader who follows the link.
- **Way round**: yes, a new path (the end of the Summary says which).

Medium: the page is unreachable under a path its window accepted, some
of these paths are ordinary ones to type, and nobody is told. It is not
higher because a new path puts it right: the page and its text are kept,
and whoever opens the page once sees that its address is dead.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, context `publicknowledge`. The
  dataset leaves "Static Pages Plugin" off and holds no static page.
- Static pages: OJS or OMP. Custom pages: OJS, OMP or OPS.

Static page:

1. Sign in as `dbarnes` (password `dbarnesdbarnes`).
2. Open Settings › Website, tab "Plugins". Under "Generic Plugins",
   tick "Static Pages Plugin".
3. Reload Settings › Website and open the new "Static Pages" tab.
4. Press "Add Static Page". Enter "Path" `dot.only`, English "Title"
   `u09ir8 dot only` and "Content" `u09ir8 text`. Press "Save". The list
   shows the page, its "Path" cell reading `dot.only`.
5. Add a second page the same way with "Path" `deep/Mixed_1.x` and
   "Title" `u09ir8 deep`.
6. Add a third page with "Path" `one/two/three.x` and "Title"
   `u09ir8 third`.
7. Add five more the same way: "Path" `/lead`, `trail/`, `a//b`, `/` and
   `.`, with "Title" `ir1231d lead`, `ir1231d trail`, `ir1231d double`,
   `ir1231d slash` and `ir1231d point`. Each is saved and listed.
8. In the list, press the "Path" link `dot.only`. It opens in a new
   browser tab.
9. Press the "Path" link of each of the other pages in turn.

Custom page:

10. Open Settings › Website › "Setup" › "Navigation" and press "Add
    item". Choose "Navigation Menu Type" "Custom Page". Enter "Path"
    `nav.dot` and English "Title" `u09ir8 nav dot`. Press "Save".
11. Open `/index.php/publicknowledge/nav.dot`.
12. Add five more items the same way, with "Path" `/nav-lead`,
    `nav-trail/`, `nav//two`, `/` and `.` and any "Title", and open each
    one's address: `/index.php/publicknowledge/` followed by the path as
    typed.

The site's own custom page:

13. Sign in as `admin`. Under Administration › "Hosted Journals" (OMP
    "Hosted Presses", OPS "Hosted Servers"), create a second journal
    (press, server): with one alone, the site's settings have no
    "Navigation" tab.
14. Open Administration › "Site Settings" › "Site Setup" › "Navigation"
    and add "Custom Page" items as in step 10, with "Path" `site.dot`,
    `/site-lead`, `site-trail/`, `site//two`, `/`, `.` and `site-plain`,
    and any "Title".
15. Open each one's address: `/index.php/index/` followed by the path.

**Expected**: each address shows its page, under its title ("u09ir8 dot
only | Journal of Public Knowledge" in the browser's tab), with its
content. A path that no address can carry is not kept as typed: `/lead`,
`trail/` and `a//b` are saved as `lead`, `trail` and `a/b`, and `/` and
`.` are refused under "Path".

**Observed**: the pages at `dot.only` (step 8), `deep/Mixed_1.x`,
`/lead`, `trail/` and `a//b` (step 9), and the items at `nav.dot` (step
11), `/nav-lead`, `nav-trail/` and `nav//two` (step 12), and `site.dot`,
`/site-lead`, `site-trail/` and `site//two` (step 15), each answer status
404 with a page that holds only the heading "404 Not Found". There is no
journal header, no menu and no link back. The address without the extra
"/" (`/index.php/publicknowledge/lead`) answers the same. The static
pages and the items at `/` and `.` open the journal's home page, and the
site's items at `/` and `.` the site's. Nothing is written to the server
log.

`one/two/three.x` opens its page, "u09ir8 third | Journal of Public
Knowledge", and so does `site-plain`.

## Cause

The windows accept paths that the address, once read, can never match.
Two things are lost on the way from the address to the lookup.

**The ".".** The router cleans the first two parts of the address before
anything else sees them. `Core::getPage()` and `Core::getOp()`
(`lib/pkp/classes/core/Core.php`) pass the page and the operation
through `cleanFileVar()`, which is `preg_replace('/[^\w\-]/u', '', $var)`.
That is right for the router: `PKPPageRouter::route()` builds the
handler file name `pages/<page>/index.php` from the page. The arguments
after them (`Core::getArgs()`) are left as they are.

Both content lookups rebuild the requested path from these cleaned
values, on the `LoadHandler` hook:
`StaticPagesPlugin::callbackHandleContent()` (pkp/staticPages) and
`PKPNavigationMenuService::_callbackHandleCustomNavigationMenuItems()`
(`lib/pkp/classes/services/PKPNavigationMenuService.php`, line 695 on
main). Each joins `$page`, `$op` (when not `index`) and the raw
arguments with "/" and looks the result up by path. So "dot.only" is
looked up as "dotonly" and "deep/Mixed_1.x" as "deep/Mixed_1x", while
"one/two/three.x" keeps its ".", which sits in an argument.

The forms accept "." anywhere: `StaticPageForm` and
`PKPNavigationMenuItemsForm::validate()` both check the path against
`/^[a-zA-Z0-9\/._-]+$/`. Of those characters, `cleanFileVar()` removes
only ".". Here the lookup is wrong, not the form: the arguments already
reach it uncleaned, and they work.

**The extra "/".** `Core::_getUrlComponents()` trims "/" from both ends of
the address before it splits it, so "trail/" is looked up as "trail". A
"//" reaches PHP as one "/": PHP's built-in server, which the walks ran
on, joins them, and nginx (`merge_slashes`) and Apache (`MergeSlashes`)
do so by default. So "a//b" is looked up as "a/b". "/lead" is looked up
as "lead", because its address is `publicknowledge//lead`. "/" alone
leaves nothing, which is the home page; so does ".", which the browser
removes before it asks. Here the form is wrong: no address can carry
such a path, and the same pattern lets it through.

Static pages got the pattern and the path joined from the cleaned parts
in one commit, "Code rearrange; make paths more flexible" (6f150db).
Custom pages followed in two steps. The same pattern came with the
"Custom Page" item type (`pkp/pkp-lib#2178`,
[46c4132edd](https://github.com/pkp/pkp-lib/commit/46c4132edd9f2f80313d74fd82e1cc810167a555)).
The join came when custom pages began to answer at the journal's
address plus their path (`pkp/pkp-lib#2899`).

Reach:

- Static pages on journals and presses: walked.
- "Custom Page" items of a journal, press or preprint server: walked.
- Addresses with the language part ("/en/"): walked.
- The site's own "Custom Page" items (Administration › "Site Settings" ›
  "Site Setup" › "Navigation"): walked. The same join serves them.
- Static pages turned into "Custom Page" items on upgrade keep their
  paths, so their fault carries over: read in the code, not driven.
- Menu links to a custom page are built from the stored path and point
  to the right address; only the lookup fails: read in the code.
- No other `LoadHandler` callback in the three apps or their bundled
  plugins looks content up by path (`CitationStyleLanguagePlugin`, and
  on 3.5 `JatsTemplatePlugin`, match fixed page names): read in the code.

Out of scope: a stored path whose first part is a language code
(`en/foo`) is read as the address's language part, and one whose second
part is `index` (`foo/index`) is looked up as `foo`, before the fix and
after it (read in the code).

## Proposed fix

Two parts, proposed together. Give the router one accessor for the
requested path as typed, and let both lookups use it. And let both forms
store a path in the form an address can carry
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/static-page-dot-path-not-found/fix.diff)
for OJS and OMP;
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/static-page-dot-path-not-found/fix-ops.diff),
the pkp-lib part alone, for OPS):

```diff
 // lib/pkp/classes/core/Core.php
+    public static function getPathParts(string $urlInfo, array $userVars = []): array
+    {
+        return static::_getUrlComponents($urlInfo, self::_getOffset($urlInfo, 0), 'path', $userVars);
+    }

 // lib/pkp/classes/core/PKPPageRouter.php
+    public function getRequestedPagePath(PKPRequest $request): string
+    {
+        $parts = $this->_getRequestedUrlParts(Core::getPathParts(...), $request);
+        if (in_array($parts[1] ?? null, ['', 'index'], true)) {
+            unset($parts[1]);
+        }
+        return implode('/', $parts);
+    }
+
+    public static function normalizePagePath(?string $path): string
+    {
+        return implode('/', array_diff(explode('/', (string) $path), ['', '.', '..']));
+    }

 // PKPNavigationMenuService::_callbackHandleCustomNavigationMenuItems() and
 // StaticPagesPlugin::callbackHandleContent()
-        $path = $page;
-        if ($op !== 'index') {
-            $path .= "/{$op}";
-        }
-        if ($arguments = $request->getRequestedArgs()) {
-            $path .= '/' . implode('/', $arguments);
-        }
+        $path = $request->getRouter()->getRequestedPagePath($request);

 // PKPNavigationMenuItemsForm::readInputData(), for a "Custom Page" item
+            $this->setData('path', PKPPageRouter::normalizePagePath($this->getData('path')));

 // StaticPageForm::readInputData()
+        $this->setData('path', PKPPageRouter::normalizePagePath($this->getData('path')));
```

The cleaning stays on the page and the operation, which name a handler
file. The two lookups read the whole path uncleaned, as they already
read its arguments. That is safe because the path only reaches
`getByPath()`, a query with a bound parameter, never a file name.

The forms correct the path as they read it, before their own checks run.
So "/lead" is stored as "lead", the duplicate check compares what is
stored, the list's link opens the page, and a path with nothing left
("/", ".") is refused by the existing rule. "." and ".." as whole parts
go because a browser resolves them before it asks.

The join moves from its two copies into the router, beside
`getRequestedArgs()`. Like that method, it reads the address through
`_getRequestedUrlParts()`, and it keeps the rule that an `index`
operation is left out.

Tried on `main`, OJS, OMP (fix.diff) and OPS (fix-ops.diff), on every
step:

- The pages with a "." open, on the site too. `/lead`, `trail/` and
  `a//b` are listed as `lead`, `trail` and `a/b` and open, also at the
  address as first typed. `/` and `.` are refused in both windows with
  the message the Summary quotes. The static page window comes back with
  an empty "Path" box; the item window shows the message as a notice at
  the top right (read on OPS) and keeps what was typed.
- "ab.out", which no page holds, still opens "About the Journal" (the
  router's cleaned "about"), as it does without the fix.
  "about/editorialMasthead" still opens, and "no.such/page" still answers
  404. Pages at `about-us`, `0`, `good/deep` and `nav/one/two-x` are
  stored as typed and open, and a "Remote URL" item keeps its address.

**Alternatives**:

- Refuse a path with an extra "/" instead of correcting it. The manager
  would have to be told why, and the current message says "/" is
  allowed, so it needs a new sentence in every language.
- Refuse "." in the first two parts of a path, in both forms. It would
  leave pages already saved with such paths unreachable, and it would
  need a new message for a rule nobody can guess.
- Stop cleaning "." in `Core::getPage()`/`getOp()`. That would let "."
  and ".." reach the handler file name the router builds, so no.

**What goes with it**:

- The `LoadHandler` hook and its arguments do not change, so plugins
  that read `$page` and `$op` are unaffected. Both are passed by
  reference, though, and today the two lookups use them as an earlier
  callback left them. With the fix they read the address instead, so a
  plugin that rewrites `$page` or `$op` and returns false no longer
  steers them. No bundled plugin does this.
- Another behavior ends: today an address with a "." in its first two parts
  also reaches a page stored without it (`info.x` opens a page at
  `infox`; read in the code). No screen builds such addresses.
- Pages already saved with a "." start to answer. One already saved with
  an extra "/" does not until its window is opened and saved again; if
  its corrected path is taken by another page, that save is refused with
  the existing message about a duplicate path. An upgrade step could
  correct them at once (not written).
- Two repositories: pkp-lib and pkp/staticPages. The plugin needs the
  pkp-lib release that has the accessor.
- A unit test in `lib/pkp/tests/classes/core/PKPPageRouterTest.php` for
  `getRequestedPagePath()`: `dot.only`, `en/deep/Mixed_1.x` and
  `foo/index/bar` (giving `foo/bar`), and for `normalizePagePath()`:
  `/lead`, `trail/`, `a//b`, `/` and `0`; and a Planned e2e guard in spec
  U09.
- Backport:
  - 3.5: the diffs apply, the `PKPNavigationMenuService` hunk at an
    offset (the join is at line 650 there), except the change in
    `PKPNavigationMenuItemsForm::readInputData()`, which goes in by hand:
    the line above it names no `queryParams` there.
  - 3.4: the URL readers take `($urlInfo, $isPathInfo, $userVars)` and
    the address has no language part, so there is no `_getOffset()`.
    The accessor's body becomes
    `Core::_getUrlComponents($urlInfo, $isPathInfo, 0, 'path', $userVars)`,
    and the router passes its callbacks as arrays
    (`[Core::class, 'getArgs']`).
  - 3.3: the files are `.inc.php`, and `_getUrlComponents()` still has
    the `disable_path_info` branch. In that mode it reads `page`, `op`
    and `path` from the query string, and asking it for `path` returns
    only the arguments. So the 3.3 accessor must join the `page`, `op`
    and `path` variables itself in that mode.

Medium: two small router methods, two lookups and two forms changed, in
two repositories, with a unit test.

## Evidence

- The kept script walks the Steps:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/static-page-dot-path-not-found/walk.js)
  takes steps 1 to 12, with `site` after it steps 13 to 15 on the same
  install, with `bare`, on a fresh install, the items at `/` and `.` of
  steps 12, 14 and 15, and with `neighbour`, on a fresh install, the checks that ran
  with the fix in and out; its helpers are in `lib.js` beside it. On an
  install freshly loaded from the default dataset, from a pkp-e2e
  checkout:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/static-page-dot-path-not-found/walk.js [site|bare|neighbour]`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. The fix:
  `node bin/try-fix.js apply shared/playwright/checks/issues/static-page-dot-path-not-found/fix.diff ojs omp`,
  and `fix-ops.diff ops` on its own.
- Walked on PostgreSQL, datasets pkp/datasets bb3985ed (2026-12-30), on
  `main` and 3.5, OJS, OMP and OPS; 3.5 showed the same answers at every
  step. The script adds the items at `/` and `.` as `admin`, and gives
  the other items of step 12 the titles "ir1231d nav lead", "ir1231d nav
  trail" and "ir1231d nav double". 3.4 and 3.3 were read in the code, not
  driven. The fault does not depend on the database; MySQL not checked.
- The "//" part. The walks ran on PHP's built-in server, which hands
  `PATH_INFO` on with "//" joined (checked with a one-line script). nginx
  and Apache were not driven: their joining by default is from their
  documentation. On a server set to keep "//", without the fix, "/lead"
  would be found and "a//b" still not (read in the code).
- Tips: main OJS 8de502dab7, OMP 7671666964 and OPS 824447c283, all with
  lib/pkp df3295ba5e, staticPages 8651cb9 in OJS and OMP; 3.5 OJS
  1838d13871, OMP 079b6c4f89 and OPS 807f78b9f5, all with lib/pkp
  8b5600c3fc, staticPages 5dc6c61a73 in OJS and OMP; 3.4 lib/pkp
  `origin/stable-3_4_0` 9291a7c93e, staticPages 6ab4ba0cd1 (the pointer
  of OJS de05379a4d and OMP 6647ac79c); 3.3 lib/pkp
  `origin/stable-3_3_0` 5dcf8d6e51, staticPages c3df1ee94b (OJS
  6cf2a862e6, OMP a7c77286c).
- Code reads. main and 3.5: `Core::getPage()`, `getOp()`, `getArgs()`,
  `_getUrlComponents()`, `cleanFileVar()`, `PKPPageRouter::route()`, the
  two callbacks, the two forms' path checks,
  `NavigationMenuItemDAO::getByPath()`, and a search of the three apps
  and their plugins for `LoadHandler` callbacks (2026-10-01). 3.4 and
  3.3: `getPage()` and `getOp()` return `Core::cleanFileVar(...)`, with
  the same `cleanFileVar()`; `_getUrlComponents()` trims "/" the same
  way; `_callbackHandleCustomNavigationMenuItems()` joins the parts the
  same way; `PKPNavigationMenuItemsForm` checks the same pattern;
  `PKPPageRouter::_getRequestedUrlParts()` for the backport. The
  staticPages files at the pointers above: `callbackHandleContent()`
  joins the same way and `StaticPageForm` checks the same pattern.
- Introduced: `git blame` on the join in `StaticPagesPlugin.php` gives
  1226ae26 (the PSR-12 reformat); `git log -S` on the join and on the
  form's pattern gives 6f150db for both, which replaced
  `FormValidatorAlphaNum` with the pattern. `cleanFileVar()` already
  removed "." and the address was already trimmed of "/" then (lib/pkp at
  9c1793f47e). In pkp-lib, `git log -S`
  gives ecb3765224 (PR `pkp/pkp-lib#3335`) for the custom pages' join
  and 46c4132edd for their form's pattern.
- Upstream search (pkp/pkp-lib, pkp/staticPages, pkp/ojs, pkp/omp; issues
  and PRs, open and closed; 2026-10-01, and for the "/" 2026-12-31): by
  "static page path dot", "custom page path period", "static page 404",
  "custom page 404 path", "navigation menu item path not found", "custom
  page path slash 404", "navigation menu item path trailing slash",
  "static page path slash not found", and by `cleanFileVar`,
  `_callbackHandleCustomNavigationMenuItems`, `callbackHandleContent`.
  None was about this fault.
