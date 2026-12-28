# The ORCID sign-in popup stays open on a blank page, saying nothing, when ORCID cannot be reached or fails

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** both
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OPS (code)
  - 3.3: OJS, OPS (code)
- **Introduced**
  - the server's failure: for `pkp/pkp-lib#6097` · [86451fe14b](https://github.com/pkp/orcidProfile/commit/86451fe14b55e9cbcf8ec161d2378298c7044247) · 2020-09-26 · Alec Smecher (asmecher), in the ORCID Profile plugin
  - the registration page's script error: `pkp/pkp-lib#9818` for `pkp/pkp-lib#9771` · [c79f538c51](https://github.com/pkp/pkp-lib/commit/c79f538c51e8300366732f993edcd84fa18a18ff) · 2023-10-06 · Erik Hanson (ewhanson)
- **Upstream** none found (2026-12-28); pkp/pkp-lib#13283 (closed) made the profile show ORCID's refusal of the journal's credentials, and covers no other failure
- **Tracked in** spec U04 [A18](https://github.com/pkp/e2e/blob/main/docs/specs/U04-orcid-integration.md#a18)
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-fable-5-2, claude-opus-5-6

Update 2026-12-28: the page that accepts an invitation fails the same way,
and so does an answer that is not ORCID's. The fix now covers that answer
and was tried again.

## Summary

After signing in at ORCID in a popup, a user is sent back to the journal,
whose server then asks ORCID for their iD. This happens on the profile
("Create or Connect your ORCID iD"), on a journal's registration page and
at "Verify ORCID iD" while accepting an invitation. If the server cannot
reach ORCID, or gets a failure for an answer, the app fails: the popup
stays open on a blank page, the page under it says nothing, and nothing
is stored.

The registration page has a second fault, with ORCID up and working. When
ORCID refuses the journal's credentials, when the visitor presses "Deny",
or when ORCID refuses to give their record, the popup's script fails in
the browser and the popup stays blank. In the first two cases the profile
and the invitation close the popup and show "ORCID authorization
failed:" with a reason.

Only a journal, press or server with ORCID switched on is affected. The
proposed fix covers both faults.

## Impact

- **Lost:** the iD connection the user came to make, and the reason it
  failed. A manager can find the server's failure only in the server log;
  the registration page's script error shows only in the visitor's own
  browser console.
- **Who:** when the server cannot reach ORCID, everyone who connects an
  iD from the profile, while registering or while accepting an
  invitation. Most installs meet that only during an ORCID outage; one
  behind a firewall or a wrong proxy meets it every time. When ORCID is
  up, only visitors on the registration page: each one who presses
  "Deny" or whose record ORCID refuses, and every one while the journal's
  ORCID credentials are wrong.
- **Way round:**
  - During an outage: close the popup and try again later. If the server
    can never reach ORCID, there is none for the profile until the
    server's network or proxy is put right.
  - Registering: close the popup and register without an iD. With wrong
    credentials, trying again does not help until a manager corrects them.
  - Accepting an invitation: "Skip ORCID verification".

Medium: connecting an iD fails with a blank window and no reason given,
but it is optional everywhere. An outage passes, and a visitor whom the
registration page fails can register without an iD and connect it later
from the profile. It would be high if many installs could not reach ORCID
at all; how many cannot is not known.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for OJS `main` (OMP and OPS the same).
- `config.inc.php`: `[general] sandbox = Off` (the default). With it
  On, `orcid/authorizeOrcid` answers an empty `200` on purpose, which
  also leaves the popup blank.
- `config.inc.php`, `[proxy]`: `http_proxy = "http://127.0.0.1:9"` and
  `https_proxy = "http://127.0.0.1:9"`, a local port nothing listens
  on. The server's own requests to ORCID then fail to connect, as they
  do behind a firewall or during an ORCID outage. (Blocking
  `pub.sandbox.orcid.org` for the server, through the firewall or
  `/etc/hosts`, works too.) The browser still reaches ORCID.
- ORCID on for the journal: sign in as `dbarnes`, Settings › Users &
  Roles › "ORCID", tick "Enable ORCID functionality", "ORCID API"
  "Public Sandbox", "Client ID" `APP-TEST`, "Client Secret"
  `test-secret`, "Save". In steps 1 to 9 the server never reaches ORCID,
  so any pair will do.

Steps 3, 6 and 9 send the popup back the way ORCID does after a sign-in.
Doing that for real needs an ORCID sandbox client registered for the
install's address, and an ORCID sandbox user. With `APP-TEST`, ORCID
shows its own error page instead of a sign-in. So run this line in the
popup's own developer console, while its address is still
`https://sandbox.orcid.org/oauth/authorize?…`. It reads the return address
the app gave ORCID, decodes it and opens it with a code added:

```js
location.href = new URLSearchParams(location.search).get('redirect_uri') + '&code=abc123'
```

A new tab will not do: the page behind the popup can only be told
something by the popup it opened.

Profile:

1. As `dbarnes`, open the profile
   (`/index.php/publicknowledge/user/profile`), "Identity" tab.
2. Press "Create or Connect your ORCID iD". A popup opens
   `https://sandbox.orcid.org/oauth/authorize?client_id=APP-TEST&…&redirect_uri=…/index.php/publicknowledge/orcid/authorizeOrcid?targetOp=profile`.
3. Run the line above in the popup's console. It opens
   `/index.php/publicknowledge/orcid/authorizeOrcid?targetOp=profile&code=abc123`.

Registration:

4. Sign out. Open the journal's registration page
   (`/index.php/publicknowledge/user/register`), type "Hana" in "Given
   Name", "Novak" in "Family Name" and an email address.
5. Press "Create or Connect your ORCID iD" at the top of the form.
6. Run the line in this popup's console (`targetOp=register`).

Accepting an invitation:

7. As `dbarnes`, Settings › Users & Roles, press "Invite to a role". Search
   for `ora@mailinator.com`, an address without an account, type "Ora" in
   "Given Name", choose the role "Author", today as its start date and
   "Does not appear on the masthead", press "Save And Continue", then
   "Invite user to the role". Sign out.
8. Open the accept link of the email Ora receives. "STEP 1 - Verify ORCID
   iD" opens; press "Verify ORCID iD".
9. Run the line in this popup's console (`targetOp=invitation`, with an
   `invitationNonce`).

The registration page with ORCID up (the `401` and the "Deny" were
walked with a local stand-in answering for ORCID, not against ORCID's
own sandbox):

10. Remove the two `[proxy]` lines, on a server that can reach
    `pub.sandbox.orcid.org`, and repeat steps 4 to 6. ORCID does not know
    `APP-TEST` and refuses it.
11. Repeat steps 4 and 5, then run the line with ORCID's "Deny" answer in
    place of the code:

    ```js
    location.href = new URLSearchParams(location.search).get('redirect_uri') + '&error=access_denied&error_description=User%20denied%20access'
    ```

A refused record needs a real sign-in that ORCID grants, so it has no
step here.

**Expected:** the popup closes and the user is told why. After steps 3
and 9 the profile and the invitation show that ORCID could not be
contacted, the way they already show "ORCID authorization failed: …" for
refused credentials. After steps 6, 10 and 11 the visitor reads the
reason too, and the registration form keeps what was typed; the page has
no place for such a notice today, so where it appears is the team's
choice (the fix below shows it in the popup before closing it).

**Observed:** in steps 3, 6 and 9 the return answers `500 Internal Server Error`
with an empty body (after a `302` to the same address with `/en/`). The
popup stays open on a blank page; the profile, the registration form and
the invitation show nothing; the account holds no ORCID setting. The
server log:

```
PHP Fatal error:  Uncaught GuzzleHttp\Exception\ConnectException: cURL error 7: Failed to connect to pub.sandbox.orcid.org port 443 via 127.0.0.1 after 0 ms: Could not connect to server (see https://curl.se/libcurl/c/libcurl-errors.html) for https://pub.sandbox.orcid.org/oauth/token in …/lib/pkp/lib/vendor/guzzlehttp/guzzle/src/Handler/CurlFactory.php:1140
```

In steps 10 and 11 the return answers `200`, and the popup stays blank
because its script fails:

```
TypeError: Cannot read properties of undefined (reading 'eventBus')
```

Other answers, given by the local stand-in for ORCID:

| ORCID's answer | Profile and invitation | Registration page |
| --- | --- | --- |
| `500` to the token request | `500`, blank popup | `500`, blank popup |
| `200` with a web page instead of ORCID's data (a proxy's or a maintenance page) | `500`, blank popup | blank popup, the script error above |
| `401` `invalid_client` | popup closes, "ORCID authorization failed: Client not found: APP-TEST. Reason: invalid_client." | blank popup, the script error above |
| "Deny" | popup closes, "ORCID authorization failed: ORCID API credentials may be incorrect." | blank popup, the script error above |
| a token, then `404` to the request for the record | popup closes, the iD is connected | blank popup, the script error above |

## Cause

`PKP\orcid\actions\AuthorizeUserData::execute()` (lib/pkp
`classes/orcid/actions/AuthorizeUserData.php`) serves the popup's
return to `orcid/authorizeOrcid`. It posts the code to ORCID's
`oauth/token` in a `try` that catches one of Guzzle's exceptions,
`ClientException` (line 98), thrown for a `4xx` answer, and the app's own
`OrcidAuthException` (line 102). A request that cannot connect throws
`ConnectException`, and a `5xx` answer throws `ServerException`. Neither
is caught, so PHP stops with a fatal error and the response is an empty
`500`: the server side of "Crash: both". The popup therefore never gets
the script that closes it and tells the page.

A `200` whose body is not ORCID's JSON throws nothing. `json_decode()`
gives `null`, no message is added, and the code goes on without an iD.
The profile and the invitation then pass that `null` where an array is
required (`getOrcidOAuthAccessData()`), a `TypeError` and the same empty
`500`.

`VerifyIdentityWithOrcid::getHandshakeResponse()` makes
the same token request for the emailed verification link. It already
catches every Guzzle failure (`GuzzleException`) and shows the failure
on its landing page; this class should do the same.

The registration page has a second fault, in the failures that are
caught (a `4xx` refusal). `renderFrontendErrorNotification()` writes
each message as `opener.pkp.eventBus.$emit("notify", "…")`. The profile
and the invitation are back-office pages that carry
`pkp.eventBus`. The registration page is part of the reader frontend,
which has no `pkp.eventBus`: a theme that loads the frontend's Vue
runtime gives it `window.pkp`, but without the event bus. So on that
page the popup's script throws at its first message and never reaches
`window.close()`. This is the browser side of "Crash: both".

The message is also copied into a double-quoted JavaScript string
unescaped. `getAuthErrorDisplayMessage()` puts ORCID's
`error_description` in it, so a `"` from ORCID would break the script.

After a refused token the register case still asks ORCID for the person
and employment records, with no iD and no token (the log reads
`Undefined variable $orcid` and `$accessToken`). Its script would then
write empty values over the form's name, email, country and affiliation
fields and hide the button. Today the `eventBus` line throws before the
script gets there, so a fix of that line alone would empty the form.

Reach:

- All three callers of the popup (`targetOp` `profile`, `register` and
  `invitation`) meet the uncaught failures. Only `register` meets the
  `eventBus` error.
- A "Deny" at ORCID returns with `error=access_denied` and no code.
  `execute()` never reads `error` and asks ORCID for a token anyway. With
  ORCID unreachable that fails as above (checked in the code). With ORCID
  reachable, the refusal of a request without a code is caught: the
  profile and the invitation then blame the credentials, and the
  registration page's popup stays blank (walked). Naming the denial in
  the message is a separate change and stays out of this report
  (register entry [A33](https://github.com/pkp/e2e/blob/main/docs/specs/U04-orcid-integration.md#a33)).
- A production log in `pkp/pkp-lib#13976` shows ORCID adding the
  `error=access_denied` answer behind a second `?`
  (`?targetOp=register?error=access_denied…`). The profile's and the
  registration page's popups then stay blank on another `500`,
  `Uncaught Exception: Invalid targetOp`, and the invitation shows
  "Invitation could not be found. Reload the page and try again."
  (walked). That is `pkp/pkp-lib#13976`'s fault, not this one.
- The register case's profile and employment requests also catch only
  `ClientException` (lines 129 and 154), so a `5xx` there fails the
  same way after a good token (checked in the code).
- Not affected: the emailed verification link (`OrcidHandler::verify()`
  through `VerifyIdentityWithOrcid`). The queued jobs
  (`DepositOrcidSubmission`, `RevokeOrcidToken`, `DepositOrcidReview`)
  also catch only `ClientException`, but the queue records a failed job
  and retries it, away from any screen, so they are left out.
- 3.4 and 3.3: the ORCID Profile plugin does this job there, in
  `OrcidProfileHandler::orcidAuthorize()` (3.4) and
  `OrcidHandler::orcidAuthorize()` (3.3, `pages/OrcidHandler.inc.php`).
  It posts the token request with no `try`, so every failure, a refusal
  included, ends in the same fatal error (code). The registration page's
  script error does not exist there: the plugin's popup script has no
  `eventBus` line. Neither version has the invitation's ORCID step, and
  OMP bundles no ORCID plugin there.

## Proposed fix

In `AuthorizeUserData::execute()`, catch every Guzzle failure of the
token request, as `VerifyIdentityWithOrcid` does, and make the messages
reach the registration page. The diff
([`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-popup-blank-when-orcid-unreachable/fix.diff))
changes one pkp-lib file, the same in the three apps:

- A `catch (GuzzleException …)` after the two that are there, as below.
- `$orcid`, `$orcidUri`, `$accessToken` and `$tokenData` start empty
  before the `try`. An answer without an iD or a token, such as a proxy's
  page, counts as a failure with a message of its own.
- In the register case, with no iD, the popup's script carries only
  the messages and `window.close()`, so the form stays as typed. The
  profile and employment requests catch `GuzzleException`. The script
  fills only the fields ORCID returned a value for.
- `renderFrontendErrorNotification()` emits to `opener.pkp.eventBus`
  where the page has one. Otherwise it shows the message with `alert()`
  in the popup before closing it. Each message is written with
  `json_encode()`.

```diff
         } catch (OrcidAuthException $exception) {
             $message = $exception->getMessage();
             OrcidManager::logError("AuthorizeUserData::execute failed:\n {$exception->getMessage()}");
             $errorMessages[] = $message;
+        } catch (GuzzleException $exception) {
+            // ORCID could not be reached, or answered with a failure of its own (5xx)
+            OrcidManager::logError("AuthorizeUserData::execute failed:\n {$exception->getMessage()}");
+            $errorMessages[] = 'ORCID authorization failed: ORCID could not be contacted. Please try again later.';
         }
…
-            $returner .= 'opener.pkp.eventBus.$emit("notify", "' . $errorMessage . '", "warning");';
+            $returner .= 'if (opener.pkp && opener.pkp.eventBus) { opener.pkp.eventBus.$emit("notify", ' . json_encode($errorMessage) . ', "warning"); } else { alert(' . json_encode($errorMessage) . '); }';
```

The fix was tried on `main` (OJS, OMP, OPS). On the profile and the
invitation the popup closes and the page shows "ORCID authorization
failed: ORCID could not be contacted. Please try again later.". On the
registration page the popup shows that text in an alert and closes, and
the form keeps "Hana", "Novak" and the address. A `500` from ORCID ends
the same way. An answer that is not ORCID's ends the same way too, with
"ORCID authorization failed: ORCID sent an unexpected answer. Please try
again later.".

The registration page's other blank popups close as well. Refused
credentials and "Deny" each show in an alert the text the profile gives
for them. When ORCID refuses the record after a good sign-in, two alerts
say "Failed to fetch ORCID profile data." and "Failed to fetch ORCID
employment data", the iD is filled in, and the typed name and address
stay. The profile's and the invitation's notices for refused credentials
and "Deny", and a granted token on both, are unchanged.

**Alternatives:**

- Catch `GuzzleException` in place of `ClientException`: this loses the
  refusal's detailed message (`getAuthErrorDisplayMessage()` reads the
  `401` body), which `pkp/pkp-lib#13283` asked for.
- Catch in `OrcidHandler::authorizeOrcid()`: the handler cannot tell
  the popup's three callers apart without repeating the method's
  `targetOp` switch.
- Show the message in the registration form's own error block instead of
  an `alert()`: see the open question.

**Open question:** is a browser `alert()` acceptable on the reader
frontend? It keeps the fix in one file. The registration form's own error
block would be friendlier, but needs a template change and a script of its
own on the frontend.

**What goes with it:**

- No stored data to repair, and no API or hook change. The messages
  stay in English, like the method's others; moving them to locale
  keys is a separate change.
- `pkp/pkp-lib#13978` (open) adds a check of `targetOp` to the top of the
  same method. It changes other lines, and neither change replaces the
  other. This fix leaves a "Deny" that comes back behind a second `?` as
  it is.
- 3.5: the diff applies except its first hunk, the `use` line, which has
  to be added by hand because the imports around it differ.
- 3.4 and 3.3: the backport belongs in pkp/orcidProfile, branches
  `stable-3_4_0` and `stable-3_3_0`, and is more than a `try`/`catch`
  around the token request in `orcidAuthorize()`. The code after it does
  not know about failure: `profile` saves the user's ORCID data whatever
  came back, and `register` goes on to ask for the record and writes the
  result over the form. The handler also has no way to show a message. So
  it needs a stop after a failure, and a message in the popup before it
  closes. No diff was written for it.
- A test that sends the popup back with ORCID unreachable, on the
  profile, the registration page and the invitation, and expects the
  popup to close with the notice.

Small: two methods of one class in pkp-lib, with the fix written and
tried. The backport to 3.4 and 3.3 would be a change of its own.

## Evidence

- Kept script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-popup-blank-when-orcid-unreachable/walk.js)
  with [`lib.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-popup-blank-when-orcid-unreachable/lib.js),
  on an install loaded from the default dataset:
  `STUB_DIR=<dir> PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/orcid-popup-blank-when-orcid-unreachable/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). It takes the Steps
  once for each answer in the table under Observed; the script's header
  names the rows and the options. The stand-in for ORCID's token endpoint
  is
  [`orcid-token-stub.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13493/orcid-token-stub.js).
- The stand-in is an HTTPS proxy that the install's `[proxy]` points at.
  It ends TLS with a throwaway CA, which PHP trusts through `curl.cainfo`
  in an ini file on `PHP_INI_SCAN_DIR` when the server starts (the
  script's header has the commands). The stand-in answers a token request
  without a code, as after "Deny", with `400` `invalid_grant`; what ORCID
  itself answers is not verified. ORCID's site in the browser is
  answered locally. The popup's return is the `redirect_uri` the app
  built, with ORCID's answer added, loaded by the console line of step 3.
- Fix trial: `node bin/try-fix.js apply shared/playwright/checks/issues/orcid-popup-blank-when-orcid-unreachable/fix.diff <app>`,
  the walk with the fix in, and the revert, on OJS, OMP and OPS `main`
  on 2026-12-28. The `500` from ORCID, and the "Deny" behind a second
  `?`, were tried on OJS only. `fix.diff` paths start at the app root
  (`a/lib/pkp/…`); in a pkp-lib clone apply it with `-p3`. Not tried on
  3.5.
- Walked on `main` and `stable-3_5_0`, OJS, OMP and OPS, PostgreSQL,
  the default datasets of pkp/datasets b4d5108f (2026-12-27), each walk
  on a freshly loaded dataset. `main` was walked with every answer, 3.5
  without the `500` and the "Deny" behind a second `?`, and with the
  answer that is not ORCID's on OPS only, on the profile, the registration
  page and the invitation. MySQL not checked; nothing in the
  fault depends on the database. On 3.5, `AuthorizeUserData.php` was read
  as well; it differs from `main` in imports, a comment and spacing only.
- Tips: `main` OJS 72ce089930 (pkp-lib 63c92db834), OMP fdaa061ad7 and
  OPS 02762db6f4 (pkp-lib d08e06d6ca); `stable-3_5_0` OJS f773b2bdae, OMP
  2b54ca0344, OPS a01504111a (pkp-lib f8d3de8bd3). `AuthorizeUserData.php`
  is the same file in the three apps. 3.4 was read at the ORCID Profile
  plugin f0c6c3d42c (OJS e6d9c737b2, OPS 7fd94024c1), 3.3 at the plugin
  4a8e07c454 (OJS 57a4f64f2a, OPS 85536745d3): the token request still has
  no `try` on either.
- The invitation's case came to this method with
  [704fcb97c5](https://github.com/pkp/pkp-lib/commit/704fcb97c5513815d5e6029295c2cb41e59f1277)
  (`pkp/pkp-lib#9661`, 2024-12-03), under the `catch` that was already
  there.
- Trace of the server's failure: before 86451fe14b the plugin made the
  token request with cURL, which throws nothing; the change to Guzzle left
  out the `try`. c79f538c51 brought the code into pkp-lib and added the
  `catch` for a `4xx` answer only.
- Not driven: ORCID's own sign-in and its real answers (the test installs
  reach no outside service), so which form its "Deny" takes and what it
  answers to a token request without a code are unverified; a `5xx` on
  the profile or employment request after a good token; the registration
  success path with real ORCID records.
- Upstream search (2026-12-28), pkp/pkp-lib, pkp/ojs, pkp/orcidProfile and
  pkp/ui-library, by the symptom's words, "Verify ORCID iD",
  `AuthorizeUserData` and `ConnectException`: no report of this fault.
