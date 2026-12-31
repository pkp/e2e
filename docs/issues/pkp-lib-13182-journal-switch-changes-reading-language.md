# An editor working in French finds their journal in English after visiting an English-only journal from the journals menu

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; addresses carry no language)
  - 3.3: none (code; the same)
- **Introduced** `pkp/pkp-lib#9628` for `pkp/pkp-lib#699` · [101a0978d3](https://github.com/pkp/pkp-lib/commit/101a0978d3ccef52855916017d95bbaf75eef018) · 2024-04-17 · jyhein (jyhein)
- **Upstream** pkp/pkp-lib#13182 (open), this report's origin, which describes the wrong addresses but not what a person sees; no pull request
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13182`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor works in French in one journal and uses the journals menu in
the header to visit another journal of the site, which has English only.
When they go back with the same menu, the first journal opens in English
instead of French. Its public pages are in English for them too.

Nothing else is lost: both links open the right journal, and the editor
can choose French again in the user menu. It happens on every visit from
the menu to a journal whose only language is not the one the person works
in.

## Impact

- **Lost**: the language the person chose, for every journal of the site.
  No message says so.
- **Who**: site administrators, and anyone with a role in two or more
  journals, when a journal they visit from the menu has exactly one
  language and it is not theirs. A journal with several languages, none of
  them the person's, changes the language as well, but for a reason of its
  own that the fix below leaves as it is (Cause).
- **Way round**: back in the first journal, choose the language again
  under "Change Language". To avoid the change, open the one-language
  journal from a bookmark of its own pages instead of the menu; the menu
  can then be used to go back.

Low: every task gets done, and the language is back after two presses. It
would be higher if a link to another journal ended on an error page or
lost what someone had typed; none was found.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same). Its journal,
  `publicknowledge`, has English and French.
- A second journal with one language, which the dataset lacks. As `admin`
  (password `admin`), Administration › "Hosted Journals" › "Create
  Journal" ("Hosted Presses" › "Create Press", "Hosted Servers" ›
  "Create Server"): title "lt31l Journal", initials "LTA", any contact
  name and email, country "Canada", path `lt31l`; under "Languages" tick
  English only, under "Primary locale" choose English, tick the box that
  makes the journal appear publicly, "Save".

Steps:

1. In a new private window, open `/index.php/publicknowledge/en/login`,
   sign in as `admin` and open
   `/index.php/publicknowledge/en/dashboard/editorial`.
2. In the initials menu, under "Change Language", choose "français". The
   page reopens in French.
3. Press the journals button at the left end of the header (the tree
   icon) and choose "lt31l Journal". It opens in English, its only
   language.
4. Press the same button and choose "Journal of Public Knowledge".
5. Open the journal's public home page, `/index.php/publicknowledge`.

**Expected**: steps 4 and 5 open the first journal in French, the
language chosen there in step 2.

**Observed**: both open in English. The link of step 3 asks the
English-only journal for French, and the server forwards it:

```
302 /index.php/lt31l/fr_CA/dashboard/editorial
200 /index.php/lt31l/dashboard/editorial
```

Step 4 then goes to English:

```
302 /index.php/publicknowledge/dashboard/editorial
200 /index.php/publicknowledge/en/dashboard/editorial
```

Control: in another private window, take steps 1 and 2, then open the
second journal by typing `/index.php/lt31l/dashboard/editorial`. Step 4
now opens the first journal in French.

## Cause

A page address carries the language when its journal has more than one
(`/publicknowledge/fr_CA/dashboard`) and none when it has one
(`/lt31l/dashboard`). `PKPPageRouter::url()` (lib/pkp
`classes/core/PKPPageRouter.php`) builds the address and asks
`_getContextAndLocales()` for the languages of the journal it is for.

`_getContextAndLocales()` is given that journal's path but uses it only
when no journal is being served:

```php
$context = $this->getCurrentContext() ?? (in_array($contextPath, [Application::SITE_CONTEXT_PATH, '', '_'])
    ? null
    : Application::getContextDAO()->getByPath($contextPath)),
```

So on a journal's page, a link to another journal is written with the
languages of the journal the page belongs to. From the English and French
journal, the English-only one is linked as `/lt31l/fr_CA/…`.

`_setLocale()` receives that address, sees a language the journal does
not have, and forwards to the address without it. On the way it stores
the journal's own language as the visitor's, in the session and in the
`currentLocale` cookie, which all journals of the site share. A correct
address, without a language, leaves the stored language alone, which is
why the control keeps French.

Up to 3.4 the address held no language, and only choosing one in the menu
stored it, so a visit to a one-language journal changed nothing (code).

The reach:

- The journals menu of the editorial screens, for an administrator and
  for an editor with a role in both journals (on screen).
- A link to a journal with several languages that lacks the current one
  is forwarded too (on screen: from French to a journal in English and
  German). The fix does not keep French there: every address of such a
  journal carries one of its own languages, and opening it stores that
  language as the visitor's.
- A link from a one-language journal to one with several carries no
  language, and the server adds the visitor's (on screen). This is
  harmless.
- The "Administration" link, when the site lacks a language the journal
  has (code).
- Links in emails (code). By default, queued jobs run at the end of
  whatever page request comes next. A review reminder of one journal can
  so be written during a request to another, and its links then follow the
  other journal's languages. They open, forwarded in the same way.
- A link that asks for a particular language of another journal gets the
  wrong one. Nothing in the three apps builds such a link; a plugin could
  (seen by calling the method, as in `pkp/pkp-lib#13182`).
- Not affected: the site's own pages, which serve no journal, and links
  within one journal (on screen).

## Proposed fix

A proposal: leave the language out of a link to another journal, and let
that journal add it
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/journal-switch-changes-reading-language/fix.diff),
with unit tests). In `PKPPageRouter::url()`:

```diff
         $pathInfoArray = $context ? [$context] : [];
+        // The address of another context carries no locale unless one is asked for: that context
+        // adds the user's current locale itself when it supports several, see _setLocale()
+        $servedContextPath = $this->getCurrentContext()?->getPath();
+        if ($urlLocaleForPage === null && $newContext !== null && $servedContextPath !== null && $newContext !== $servedContextPath) {
+            $urlLocaleForPage = '';
+        }
         if ($urlLocaleForPage !== '') {
```

Steps 4 and 5 need only that. The second change is for the case
`pkp/pkp-lib#13182` was filed for, a link that asks for a particular
language of another journal, which no link in the three apps does today:
`_getContextAndLocales()` goes by the path it is given.

```diff
-        return [
+        $context = $this->getCurrentContext();
+        // Any other context than the current one has locales of its own
+        if ($contextPath !== '' && $contextPath !== $context?->getPath()) {
             /** @deprecated 3.5 The usage of "_" as a site context has been deprecated */
-            $context = $this->getCurrentContext() ?? (in_array($contextPath, [Application::SITE_CONTEXT_PATH, '', '_'])
+            $context = in_array($contextPath, [Application::SITE_CONTEXT_PATH, '_'])
                 ? null
-                : Application::getContextDAO()->getByPath($contextPath)),
+                : Application::getContextDAO()->getByPath($contextPath);
+        }
+        return [
+            $context,
             $context?->getSupportedLocales()
```

An address without a language is an ordinary one here: the ORCID, OAI and
DOAJ links pass `urlLocaleForPage: ''` for it, and `pkp/pkp-lib#9628` made
the server add the visitor's language to it. Only the target journal's own
request knows both its languages and the visitor's choice. The rule sits
in the router, so every link is covered, and the journals menu needs no
extra database query per journal.

`_setLocale()`, the other caller of `_getContextAndLocales()`, passes the
path of the journal being served and gets the same answer as before.

Tried on `main`, OJS, OMP and OPS: steps 4 and 5 open in French, for the
administrator and for an editor of both journals. With the fix in and
out, these ended on the same page in the same language: the trips to and
from a journal in English and German, the "Administration" link from
either journal, "Change Language", the first journal's own links and the
site's home page.

Three things change:

- A link between two journals that share the current language is now
  forwarded once, where it used to open directly.
- So is the "Administration" link, on each press, from a journal with
  several languages. From a one-language journal it already is.
- The visitor's French now survives on the English-only journal, and each
  request there writes "Invalid/unsupported locale" to the PHP error log,
  as it already does when that journal is opened by its address (five
  lines for the visit in step 3, one before). That is the open issue
  `pkp/pkp-lib#13839`, which is best fixed before this one.

**Alternatives**:

- Only look the other journal up by its path, as `pkp/pkp-lib#13182`
  suggests. Tried on OJS: step 3's link is right, but step 4 still opens
  in English, because the English-only journal's page now writes `/en/`
  into the link back. The control and the "Administration" link, which
  keep French today, turn English as well. It also loads every journal in
  the menu from the database on each editorial page.
- Pass `urlLocaleForPage: ''` where `PKPTemplateManager` builds the
  journals menu (not tried): this mends the menu and leaves the other
  links.

**What goes with it**:

- Two unit tests, in the diff, in lib/pkp `PKPPageRouterTest`: a link to
  another journal carries no language, and one that asks for a language
  only the other journal has gets it. Both fail on today's code and pass
  with the fix; the second also fails with the first change alone.
- `pkp/pkp-lib#13928` (open) changes the call of
  `_getContextAndLocales()` in `url()`, right below the first change. The
  second change depends on it for a journal with an address of its own
  (`base_url[<path>]`): `url()` then passes an empty path, and the
  language asked for is still checked against the journal being served
  until `pkp/pkp-lib#13928` passes the real path. The first change does
  not depend on it: with both journals given a `base_url[<path>]`, steps 4
  and 5 open in French without it. The two fixes apply together.
- The diff applies as it stands to 3.5 (checked, not walked there). No
  stored data is wrong.

Small: a few lines in one class of pkp-lib, and two unit tests.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/journal-switch-changes-reading-language/walk.js`
  with `lib.js` beside it, on a freshly loaded default dataset:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/journal-switch-changes-reading-language/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5) walks the Steps and the
  control. `others` after the path walks the reach and the side effects;
  it gives `dbarnes` an editor's role in the second journal, installs
  German on the site and creates a journal in English and German, all on
  screen.
- Walked on `main` (OJS 8de502dab7, OMP 7671666964, OPS 824447c283;
  lib/pkp df3295ba5e): both parts, without and with the fix. On
  `stable-3_5_0` (OJS 1838d13871, OMP 079b6c4f89, OPS 807f78b9f5; lib/pkp
  8b5600c3fc): the Steps and the control. PHP 8.3 and PostgreSQL; nothing
  here depends on the database. Dataset: pkp/datasets bb3985ed
  (2026-12-30).
- The fix was applied for the walks with
  `node bin/try-fix.js apply shared/playwright/checks/issues/journal-switch-changes-reading-language/fix.diff ojs omp ops`.
- The unit tests (`PKPPageRouterTest`) ran in a copy of the OJS checkout,
  not on OMP and OPS; `pkp/pkp-lib#13928` was added there too and they
  passed with both. The same copy, served on its own with
  `base_url[publicknowledge]` and `base_url[lt31l]` set to addresses on
  one host, was walked through steps 1 to 5, without the fix and with it.
  The script `pkp/pkp-lib#13182` gives was run in such a copy too, on the
  walk's journals. Today's code answers as the issue says: a link to the English and German journal that asks for German gets `en`.
  With the fix it gets `de`. For a link without a language asked, from a
  one-language journal, the issue expects a language in the address; the
  fix leaves it out on purpose.
- Code reads, `main` and 3.5: `PKPPageRouter::url()`,
  `_getContextAndLocales()`, `_getLocaleForUrl()`, `_setLocale()` (the
  same on both), `Locale::getLocale()`, `PKPTemplateManager` (the
  journals menu), and the callers of `url()` in lib/pkp and the templates
  of the three apps that name a journal. No form among them is sent to a
  page of another journal, where the forwarding would lose what was typed.
- 3.4 (lib/pkp 9291a7c93e; OJS de05379a4d, OMP 6647ac79c9, OPS
  41b29a3db3) and 3.3 (lib/pkp 5dcf8d6e51; OJS 6cf2a862e6, OMP
  a7c77286ce, OPS 7d64ebd691): `PKPPageRouter::url()` writes no language,
  `getLocale()` stores none, and `PKPUserHandler::setLocale()` alone
  stores the choice. Both have the journals menu. 101a0978d3 is on
  neither branch. "Regression" rests on this read; 3.4 was not walked.
- Introduced: `git blame` on `_getContextAndLocales()` names 4f4f679ca4
  (2024-07-23) for the `getCurrentContext()` line, a rewording; the line
  came with 101a0978d3.
- Upstream search 2026-12-31 (pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library), by the symptom's words and the methods above:
  `pkp/pkp-lib#10242` (closed, not planned) asked whether callers pass
  `$urlLocaleForPage` correctly, not which journal it is checked against;
  `pkp/pkp-lib#13181` (closed) was the wrong journal in an invitation's
  link.
- Not driven: the links in emails, and a site that lacks one of the
  journal's languages.
