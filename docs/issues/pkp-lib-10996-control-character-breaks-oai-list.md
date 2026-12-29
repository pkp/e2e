# A control character pasted into a published title makes the OAI-PMH list and web feeds unreadable

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#3890` for `pkp/pkp-lib#3889` · [99681fab47](https://github.com/pkp/pkp-lib/commit/99681fab47cd0912406505cb077485ea7dc81af1) · 2018-07-09 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#10996 (open), this report's origin
- **Tracked in** spec U19 [A31](https://github.com/pkp/e2e/blob/main/docs/specs/U19-oai-pmh.md#a31); [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10996`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Text copied from another program can bring a control character along: a
hidden code, easy to miss on screen, that is not a letter or a sign. When an
author or an editor pastes it into a title, abstract or keyword, it is saved
like any other text. Once the item is published, the part of the OAI-PMH
list that holds it is not valid XML, and an index that harvests the site
cannot read that part.

The harvest stops there, so the index also misses every later part of the
list. The Atom and RSS feeds that hold the item break in the same way. The
OAI-PMH list and these feeds are on in a default install, and nobody at the
journal, press or preprint server is told.

An editor repairs this by typing the text again and saving, once they know
which item it is.

## Impact

- **Lost**: for the index, all records of the broken part, up to 100 by
  default, and of every part after it. The code that asks for the next part
  (the `resumptionToken`) stands in the broken answer. Nothing is lost on
  the site itself.
- **Who**: every index and feed reader of the site. The character can come
  from an editor, or from the author in the submission wizard. The pkp
  issue was opened after one real case, on 3.3.
- **Way round**: open the list's address in Firefox, which shows the line
  that fails, with the title or other text that holds the character. Then
  type that text again in the item and save. A published item can be
  corrected as it stands on `main` and 3.5; 3.4 and 3.3 ask to unpublish it
  first (code).

Medium: one item silently hides many others from the indexes, but nothing
is destroyed, an editor can repair it on screen, and one real case is
reported. More reports of it would raise it.

## Steps to reproduce

Preconditions:

- The default dataset of `main` or 3.5. The steps name the OJS article;
  use the book or the preprint on the other apps:
  - OJS: "Antimicrobial, heavy metal resistance and plasmid profile of
    coliforms…" (ID 17)
  - OMP: "Bomb Canada and Other Unkind Remarks in the American Media"
    (ID 5)
  - OPS: "Developing efficacy beliefs in the classroom" (ID 6)

Steps:

1. Open the OAI-PMH list in Firefox:
   `/index.php/publicknowledge/oai?verb=ListRecords&metadataPrefix=oai_dc`
2. Put a title with a control character (U+0002) on the clipboard: in the
   console of the browser's developer tools, run
   `copy('Antimicrobial resis\u0002tance')`.
3. Sign in as `dbarnes`. In the side menu, open "Published", then the
   article, then "Title & Abstract".
4. Click into "Title", press Ctrl+A and Ctrl+V, then press "Save".
5. Open the list of step 1 in Firefox again.
6. Check the Atom feed with PHP's XML parser, which prints nothing when the
   feed is valid (put the site's address in front of `/index.php`):

   ```
   curl -sL '/index.php/publicknowledge/gateway/plugin/WebFeedGatewayPlugin/atom' | php -r 'simplexml_load_string(stream_get_contents(STDIN));'
   ```

**Expected.** The title is saved as "Antimicrobial resistance". Step 5 shows
the list as step 1 did, and step 6 prints nothing.

**Observed.** Step 4 shows "Saved", and the title keeps the character.
Chromium draws it as a small box in "Title". Step 5 shows an error in place
of the list (OJS; the line number differs on the other apps):

```
XML Parsing Error: not well-formed
Location: …/index.php/publicknowledge/en/oai?verb=ListRecords&metadataPrefix=oai_dc
Line Number 59, Column 45:
	<dc:title xml:lang="en">Antimicrobial resistance</dc:title>
```

Chromium shows an empty page instead. The server answers 200, with all the
records in the text. Step 6 prints, on PHP 8.3:

```
PHP Warning:  simplexml_load_string(): Entity: line 24: parser error : PCDATA invalid Char value 2 in Command line code on line 1
```

Both RSS feeds fail at the title too, and so do the two MARC lists on OJS
(`marcxml`, `oai_marc`).

The record of another item, requested on its own with `verb=GetRecord`,
stays valid (OJS and OPS).

## Cause

XML does not allow control characters other than tab, line feed and
carriage return, not even escaped
([the XML standard's list](https://www.w3.org/TR/xml/#charsets)). U+FFFE and
U+FFFF are not allowed either.

Until 2018 no such control character got in. `PKPRequest::getUserVars()`
passed every submitted value through `Core::cleanVar()`, which called
`utf8_strip_ascii_ctrl()`. That function's comment says it strips the
"control codes in the ASCII range which are not permitted in XML". The
title, abstract and keywords were saved by a form that read its values
there.

`pkp/pkp-lib#3889` removed the old PHPUTF8 library, and the stripping went
with it. `getUserVars()` (`lib/pkp/classes/core/PKPRequest.php`) has only
trimmed its values since:

```php
$this->_requestVars ??= array_map(fn ($s) => is_string($s) ? trim($s) : $s, array_merge($_GET, $_POST));
```

The REST API that saves titles today was written later and never had such a
step.

On the way out, the OAI-PMH answer and the feeds are put together as text.
`OAIUtils::prepOutput()` and the templates' `escape` both rely on
`htmlspecialchars()`, which escapes `<` and `&` and lets a control character
through.

Reach:

- **Abstract and keywords** (on screen): the same result as the title.
- **The author's submission wizard** (on screen): a title pasted into "Make
  a Submission" is stored with the character. That it reaches the list once
  published follows from the code.
- **Section and series titles** (on screen): these are saved by an older
  form, through `getUserVars()`. The list of sets (`verb=ListSets`) then
  fails.
- **Other texts in a record**, such as contributors' names and the
  journal's name (code): the same two ways in, and the same output.
- **Announcement feeds** (code): the Announcement Feed plugin, which only OJS
  ships, builds its Atom and RSS feeds from templates with `escape` too.
- **DOI, Native XML and JATS exports** (code): these are built with PHP's
  DOM classes, which on the test installs write "�" in place of a control
  character, but write U+FFFE and U+FFFF as they are.

## Proposed fix

Remove these characters again where submitted values come in, in pkp-lib.
There are two ways in, and each already has the step that trims the values:

- the REST API: a middleware beside Laravel's `TrimStrings` in
  `PKPRoutingProvider::$globalMiddleware`;
- the older forms: `PKPRequest::getUserVars()`.

Both call one new method
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/control-character-breaks-oai-list/fix.diff),
shortened here):

```diff
--- a/lib/pkp/classes/core/PKPString.php
+    public static function removeInvalidXmlCharacters(string $string): string
+    {
+        // preg_replace() returns null for a string that is not UTF-8; leave that one as it is
+        return preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}\x{10000}-\x{10FFFF}]/u', '', $string) ?? $string;
+    }
--- /dev/null
+++ b/lib/pkp/classes/middleware/RemoveInvalidXmlCharacters.php
+class RemoveInvalidXmlCharacters extends TransformsRequest
+{
+    protected function transform($key, $value)
+    {
+        return is_string($value) ? PKPString::removeInvalidXmlCharacters($value) : $value;
+    }
+}
--- a/lib/pkp/classes/core/PKPRoutingProvider.php
+        RemoveInvalidXmlCharacters::class,
         TrimStrings::class,
--- a/lib/pkp/classes/core/PKPRequest.php
@@ getUserVars()
+            array_walk_recursive($requestVars, function (&$s) {
+                $s = is_string($s) ? PKPString::removeInvalidXmlCharacters($s) : $s;
+            });
```

This brings back what the 2018 change dropped, for the submitted values of
all forms at once, without a filter in each form or export. Two differences
from the old function: U+FFFE and U+FFFF are removed too, and U+007F, which
XML allows, is kept.

Text that arrives as JSON inside a value, or that the code reads from the
request itself, is not cleaned. In the code these are the answer options of
a review form (`ListbuilderHandler::unpack()`) and, on `main`, review form
answers that an editor changes (`EditReview`, when they come as a JSON
string) and the full-text editor (`SaveBodyText`). None of them is part of the lists and feeds above.

The fix was tried on `main`, on the three apps. The title is saved as
"Antimicrobial resistance", and every list and feed is valid. The same holds
for the abstract, a keyword and a section or series title. As a neighbour
check, text the fix must not change was saved with and without it: accented
letters, Chinese and Persian text, an emoji, a zero-width character, "&" and
two paragraphs. The saved values, the lists and the Atom feed were the same.

**Alternatives**

- Filter the finished answer in `OAI::response()`: one place for every
  OAI-PMH format, and it covers texts already stored. The feeds, and any
  other XML built as text, would each need the same, and the character
  stays in the database. It can be added if stored texts matter.
- `ENT_DISALLOWED` in `OAIUtils::prepOutput()`: PHP's own option, but it
  misses the MARC formats and the feeds, which are Smarty templates.

**What goes with it**

- **Stored data**: an item that already holds the character keeps it until
  the form with that text is saved again. With the fix in, opening "Title &
  Abstract" and pressing "Save" was enough on the three apps. An upgrade
  step that cleans the stored texts would spare that, and is the team's
  call.
- **Passwords**: Laravel's `TrimStrings` skips the password fields, and the
  new middleware does not, on purpose. Sign-in reads the password through
  `getUserVars()`, and an accepted invitation sets one through the REST API.
  If only one of the two cleaned it, such a password would be stored in one
  form and checked in another. Cleaning it in both keeps them alike. The
  cost: an account whose password was set with such a character since 2018
  has to reset it.
- **3.5**: the patch applies as it stands.
- **3.4 and 3.3**: the change in `getUserVars()` carries over, but the REST
  API there runs on Slim, and many handlers read `getParsedBody()`
  directly. It needs a Slim middleware, added in `APIHandler`'s constructor,
  that replaces the parsed body with a cleaned one. Not tried.
- **Test**: unit tests in pkp-lib for the new method (a control character
  and U+FFFE removed; tab, line break and emoji kept) and for
  `getUserVars()` with a nested value, in `PKPRequestTest`.

Medium: a few lines and one small class in pkp-lib that follow an existing
pattern, but they act on every submitted value, so the change needs a wider
check.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/control-character-breaks-oai-list/walk.js);
  its header gives the commands and the modes: the default takes the steps,
  `MODE=look` the "Published" view and Firefox, `MODE=author` the author's
  submission, `MODE=fields` the abstract and a keyword, `MODE=set` the section or series
  title, `MODE=resave` the save of a stored text, `MODE=nb` the neighbour
  check. `bin/try-fix.js` applies and reverts `fix.diff`.
- The script puts the text on the clipboard with
  `navigator.clipboard.writeText()`, where the steps use the console's
  `copy()`; the paste itself is Ctrl+V in both.
- Walked on `main` and 3.5, on the three apps: the steps, the abstract, a
  keyword, the section or series title and the title in the author's "Make a
  Submission". That submission was not taken on to publication. On 3.5 the
  fix was only dry-run with `patch`.
- On OJS `main`, U+0003, U+001F, U+FFFE and U+FFFF also stay in "Title",
  "Abstract" and "Keywords" after a paste. U+000B and U+000C stay in
  "Keywords"; the editor of the other two turns them into a space.
- Browsers: Chromium 151 and Firefox 153. Firefox downloads the Atom feed
  instead of showing it, hence the command in step 6. That command was run on
  `main`; the script reads the feeds with Chromium's XML parser.
- On by default, read in the code: `oai = On` in `config.TEMPLATE.inc.php`,
  `enableOai` 1 in the context schema (OJS, OPS) and `enabled` in the web
  feed plugin's `settings.xml`, on the three apps of `main` and 3.5.
- The neighbour check compares the lines of each answer in sorted order and
  without its dates, because a press's list gives the press's name in its
  languages in no fixed order, with or without the fix.
- Introduced: at the parent of `99681fab47`,
  `PKPSubmissionMetadataFormImplementation::readInputData()` read title,
  abstract and keywords through `getUserVar()`, and the REST API had no
  endpoint that saved them. The first release with the commit is 3.1.2-0.
  That older releases removed the character was read in the code, not seen.
- 3.4 and 3.3, read in the code: `PKPRequest::getUserVars()` only trims,
  the submissions API passes the parsed body to `convertStringsToSchema()`,
  which only casts, and `OAIUtils::prepOutput()` is `htmlspecialchars()`
  alone. That API refuses to edit a published version
  (`api.publication.403.cantEditPublished`), so there the text is entered
  before publishing, or after unpublishing.
- The DOM classes' behaviour was read from a PHP 8.3 script with libxml
  2.15.2; other libxml versions were not checked, and no export was walked.
- Unverified: what a harvester in use does with the broken answer. The
  report rests on XML parsers, which must stop at the character. The
  password note and the values the fix does not reach were read in the code,
  not walked.
- pkp's trackers were searched on 2026-12-28 (pkp-lib, the three apps,
  ui-library) by symptom and by the methods named above: no second issue and
  no pull request.
- Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834), OMP fdaa061ad7 and OPS
  02762db6f4 (lib/pkp d08e06d6ca); 3.5 OJS f773b2bdae, OMP 2b54ca0344 and
  OPS a01504111a (lib/pkp f8d3de8bd3); 3.4 OJS e6d9c737b2, OMP 3a0c0b1919
  and OPS 7fd94024c1 (lib/pkp 02ad930c96); 3.3 OJS 57a4f64f2a, OMP
  09af213a7b and OPS 85536745d3 (lib/pkp d37257454f).
- PHP 8.3, PostgreSQL. MySQL not checked.
