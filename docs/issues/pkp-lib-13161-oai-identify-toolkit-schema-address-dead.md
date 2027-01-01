# A validator finds every OAI-PMH Identify answer invalid: its software information names a schema that is gone

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** [ca7a3b9984](https://github.com/pkp/pkp-lib/commit/ca7a3b9984db03fb3bdf524d41e21f2f70606f0a) · 2011-07-18 · Bozana Bokan (bozana), for entry 6781 of PKP's tracker of that time; no pull request
- **Upstream** pkp/pkp-lib#13161 (open), this report's origin, covering two more faults that are not open here: the `dc:title` error (not caused by the applications) and `from`/`until` ignoring the time of day (fixed)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13161`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Someone who runs a journal, press or preprint server has its OAI-PMH
address checked by a validator, for example before registering with an
aggregator. The validator reports the Identify answer as invalid, on every
install. The cause is the answer's software information, the block that
gives the application's name and version: it names a schema on a server
that was already reported down in 2008 and still cannot be reached.

Nobody can correct this on screen. Harvesting still works: the Dublin Core
record list passes the same check, and the software information is the
only thing that makes the Identify answer invalid. Correcting it is enough
to make that answer valid.

## Impact

- **Lost**: a clean validation result for the repository.
- **Who**: whoever validates an install's OAI-PMH address, and an
  aggregator that validates before it harvests.
- **Way round**: none on screen and no setting in `config.inc.php`. Off
  screen, only an edit of the application's code.

Low: harvesting works and no metadata is wrong or missing. It would be
medium if an aggregator were shown to refuse a repository because of this
error; the pkp issue says the errors "block or complicate registration",
which was not checked.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`. Nothing is created.
- PHP on the command line with its DOM extension, and access to the web.
- [`validate.php`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/oai-identify-toolkit-schema-address-dead/validate.php),
  saved locally. Like a validator, it loads each schema an answer names
  from its address and checks the answer against them.

Signed out:

1. Open `/index.php/publicknowledge/oai?verb=Identify`, view the page's
   source and find the `<toolkit>` element, the software information.
2. Open the second address in its `xsi:schemaLocation`,
   `http://oai.dlib.vt.edu/OAI/metadata/toolkit.xsd`.
3. Save the source from step 1 as `identify.xml` and run
   `php validate.php identify.xml`.

**Expected.** The address in step 2 answers with a schema, and step 3
prints "valid".

**Observed.** The address in step 2 never answers; the connection times
out. Step 3 prints:

```
not valid
failed to load "http://oai.dlib.vt.edu/OAI/metadata/toolkit.xsd": No such file or directory
Element '{http://www.w3.org/2001/XMLSchema}import': Failed to locate a schema at location 'http://oai.dlib.vt.edu/OAI/metadata/toolkit.xsd'. Skipping the import.
Element '{http://oai.dlib.vt.edu/OAI/metadata/toolkit}toolkit': No matching global element declaration available, but demanded by the strict wildcard.
```

Control: `/index.php/publicknowledge/oai?verb=ListRecords&metadataPrefix=oai_dc`,
saved and checked the same way, prints "valid".

## Cause

`OAI::identify()` (`lib/pkp/classes/oai/OAI.php`, lines 324 to 337) writes
the software information as a `<toolkit>` element inside a
`<description>`. Its `xsi:schemaLocation` is fixed in the code as
`http://oai.dlib.vt.edu/OAI/metadata/toolkit.xsd`.

The OAI-PMH schema lets a repository put any element in a `<description>`,
but with `processContents="strict"`: a validator must find a schema that
declares the element. With that address dead there is none, so the whole
answer is invalid.

The outage is not new. A user of another OAI-PMH application
[reported the server down in October 2008](https://www.openarchives.org/pipermail/oai-implementers/2008-October/001893.html),
almost three years before the 2011 commit put its address into the
applications. Its name still resolves today, but it accepts no connection.

Reach:

- The Identify answer of every journal, press and server, and of the
  site-wide address, `/index.php/index/oai?verb=Identify` (both walked).
  No other OAI-PMH answer has a `<toolkit>`.
- The other schema addresses in `OAI.php`, and the Dublin Core schema
  behind them, still load (requested on 2027-01-01).

The other two faults in the pkp issue are not part of this one:

- **The `dc:title` error does not come from the applications.** The record
  lists of all three validate. The same message, word for word, appears
  when the validator cannot load the Dublin Core schema that the official
  `oai_dc.xsd` imports. That import has an `http` address which now
  redirects to `https`; a validator that cannot follow the redirect would
  fail this way. The BASE validator the issue used was not tested.
- **`from` and `until` ignoring the time of day** was fixed on `main`, 3.5
  and 3.4 on 2026-12-21, for `pkp/pkp-lib#13903`.

## Proposed fix

Ship a schema for the element with the application, and point the answer
to it. A proposal, tried on `main` on all three applications; the team
decides.
[`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/oai-identify-toolkit-schema-address-dead/fix.diff)
adds `lib/pkp/xml/toolkit.xsd`, 30 lines that declare the same elements as
the original, and changes one line of `OAI::identify()`. Its paths start
at the application's root; in a pkp-lib clone, apply it with
`git apply -p3 fix.diff`.

```diff
-            "\t\t\t\t\thttp://oai.dlib.vt.edu/OAI/metadata/toolkit.xsd\">\n" .
+            "\t\t\t\t\t" . Application::get()->getRequest()->getBaseUrl() . "/lib/pkp/xml/toolkit.xsd\">\n" .
```

`OAI::response()` already links the answer's stylesheet,
`lib/pkp/xml/oai2.xsl`, in this way. The `<toolkit>` element keeps its
namespace and content, so software that reads the name and version from
it, the reason it was added, is not affected.

With the fix in, the Identify answer is valid at the context's address and
at the site-wide one. The other OAI-PMH answers are unchanged, and the
Identify page differs only in the address it prints.

**Alternatives**

- Remove the `<toolkit>` description. It is optional and the answer then
  validates, but harvesters no longer learn the software and version.
- Remove only the `xsi:schemaLocation`, as the pkp issue suggests. This
  does not help: the answer stays invalid, because the element still has
  no schema.
- Host the schema on a PKP site. This works the same way, but every
  install then depends on that address staying up.

**What goes with it**

- A unit test in pkp-lib, a new `tests/classes/oai/OAITest.php`, that
  checks the `<toolkit>` element against the shipped schema, so the two
  cannot drift apart. `OAI` is abstract and `identify()` prints its answer
  instead of returning it, so the test needs a small subclass and a mocked
  request, and has to capture the output. The test is not written.
- Backport: the same two changes fit 3.5 and 3.4 (`OAI.php`) and 3.3
  (`OAI.inc.php`), which link the stylesheet the same way. Read in the
  code, not tried.

Small: one line and one new file in pkp-lib, with no change for those who
read the answer; the unit test is most of the work.

## Evidence

- Kept script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/oai-identify-toolkit-schema-address-dead/walk.js),
  run with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js all shared/playwright/checks/issues/oai-identify-toolkit-schema-address-dead/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35` in front). It takes the
  steps and the control, edits the answer's text to check the first two
  alternatives, and reproduces the `dc:title` message by pointing the
  Dublin Core import at a closed port. `PART=nb` is the neighbour check.
- Fix trial, per app: `node bin/try-fix.js apply <fix.diff> <app>`, both
  parts of the script, `node bin/try-fix.js revert <fix.diff> <app>`, then
  `PART=nb` again. The neighbour check compares Identify, ListSets,
  ListMetadataFormats, ListRecords, ListIdentifiers and a refused verb at
  the context's and the site-wide address.
- The schema address was requested on 2027-01-01 from the test machine, in
  a browser (no answer in 60 seconds) and with `curl` on `http` and
  `https` (timeouts), and through a second network, also without an
  answer. Its host is now an alias of a host at `cs.uct.ac.za`. Whether it
  answered at some time between 2008 and today is not known.
- The Identify page was walked in a Chromium that still applies the
  answer's XSLT stylesheet. By [Chrome's own timeline](https://developer.chrome.com/docs/web-platform/deprecating-xslt)
  its stable version stopped doing so with 158 (2026-11-17), so the steps
  use the page's source.
- Walked on PHP 8.3, libxml 2.15.2 and PostgreSQL. main: pkp-lib
  `df3295ba5e`, ojs `8de502dab7`, omp `767166696`, ops `824447c283`. 3.5:
  pkp-lib `8b5600c3fc`, ojs `1838d13871`, omp `079b6c4f8`, ops
  `807f78b9f5`.
- 3.4 and 3.3 read in the code: the same lines in `classes/oai/OAI.php` at
  pkp-lib `9291a7c93e` and `classes/oai/OAI.inc.php` at `5dcf8d6e51`, and
  each app's `repositoryInfo()`, which fills in the toolkit's values (ojs
  `de05379a4d` and `6cf2a862e6`, omp `6647ac79c` and `a7c77286c`, ops
  `41b29a3db3` and `7d64ebd691`).
- Introduced: `git log -S` on the address finds only `ca7a3b9984`; the
  author's name and address were added by `bbb28abc10` (2011-08-08). The
  "6781" in the commit message is not `pkp/pkp-lib#6781`, a later issue
  on another subject.
- The original schema's elements were read from a
  [copy in another project](https://github.com/seecr/meresco-oai/blob/master/test/schemas/toolkit.xsd).
- Not verified: the BASE validator itself, since a test install is not
  reachable from outside; what an aggregator does with the error; and the
  PKP forum topics the issue links, which refuse automated reading.
