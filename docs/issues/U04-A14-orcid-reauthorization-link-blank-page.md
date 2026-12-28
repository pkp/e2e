# A contributor following the "Requesting updated ORCID record access" link gets a blank page and cannot allow deposits on their own

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OPS
  - 3.5: OJS, OPS
  - 3.4: none (code; the ORCID Profile plugin sends no re-authorization email)
  - 3.3: none (code; the ORCID Profile plugin sends no re-authorization email)
- **Introduced** `pkp/pkp-lib#10872` for `pkp/pkp-lib#10819` · [5fafc6ffbb](https://github.com/pkp/pkp-lib/commit/5fafc6ffbb5412b47dfeda38706faedb468e76ca) · 2025-01-23 · Erik Hanson (ewhanson)
- **Upstream** none found (2026-12-28)
- **Tracked in** spec U04 [A14](https://github.com/pkp/e2e/blob/main/docs/specs/U04-orcid-integration.md#a14)
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-28: a reviewer's newest link works, also a second time,
which the report had wrong. The fix's success path and the manager's way
round are now walked.

## Summary

A journal that moves from ORCID's public API to its member API needs
wider permission from contributors who verified their iD before the
move. When such a contributor's article is published, the journal
emails them "Requesting updated ORCID record access", with a link to
ORCID's sign-in. When ORCID sends them back to the journal, the app
fails on the server and the browser shows a blank page, whether they
pressed "Authorize" or "Deny".

Nothing is stored, so the article never reaches their ORCID record, and
every later click on the link fails the same way. The contributor cannot
get past it alone; a journal manager can, one contributor at a time. The
fix touches two shared classes. With it in, "Authorize" stores the wider
permission and sends the article.

On a journal, a reviewer in the same position gets this email when their
review is confirmed or sent to ORCID, and when the article is published.
The link in the newest email works. The link of an older email, or one
opened again after "Deny", ends on the same blank page.

## Impact

- **Lost:** the deposit of the published work to the contributor's
  ORCID record, and their answer at ORCID: an "Authorize" grants
  nothing, a "Deny" is not recorded. Nobody at the journal is told. A
  reviewer loses less: they see a blank page, but can still allow the
  deposit of their review.
- **Who:** contributors verified under the public API on a journal or
  preprint server that later switched to the member API, each time one
  of their works is published there. On a journal, also reviewers in the
  same position. How many journals made that switch is not known. A press
  is not affected: OMP deposits nothing and sends no such email.
- **Way round:**
  - Contributor: none on their own. A journal manager can recover each
    one: in the published article's Contributors list, open the
    contributor's "Edit", press "Delete" at "ORCID iD", then "Request
    verification". When the contributor authorizes from that new email,
    the wider permission is stored and the article is sent to their
    record. The article stays published throughout. Nothing on the screen
    tells the manager who needs this: the field shows the iD as before.
  - Reviewer: open the link in the newest email. After "Deny" the
    editor's "Send Review To ORCID" sends no new email. The reviewer has
    to "Delete" the iD on their own profile's "Identity" tab and connect
    it again (read in the code, not walked).
  - Once the code is fixed, the newest email each contributor already
    holds works without a new one.

Medium: the ORCID deposit is a secondary output, the fault needs the
switch from the public to the member API, and a manager can redo each
contributor by hand once they know. It would be high if most journals on
the member API had started on the public one, since each of their earlier
contributors would need that.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for OJS `main` (OPS in brackets).
- Diaga Diouf, the contributor of submission 5 "Genetic transformation
  of forest trees" (in Production; `ddiouf` is the author account)
  [OPS: Carlo Corino, submission 1 "The influence of lactation on the
  quantity and quality of cashmere production", in Production,
  `ccorino`], verified their ORCID iD while the journal used the public
  API. Only ORCID's own sign-in creates that state, so it is written with
  this SQL, exactly as the app stores it after a public-API sign-in (the
  public API grants the scope `/authenticate`). It runs on PostgreSQL,
  MySQL and MariaDB:

  ```sql
  INSERT INTO author_settings (author_id, locale, setting_name, setting_value)
  SELECT a.author_id, '', v.setting_name, v.setting_value
  FROM authors a
  JOIN submissions s ON s.current_publication_id = a.publication_id
  CROSS JOIN (
    SELECT 'orcid' AS setting_name, 'https://sandbox.orcid.org/0000-0002-1825-0097' AS setting_value
    UNION ALL SELECT 'orcidIsVerified', '1'
    UNION ALL SELECT 'orcidAccessToken', '00000000-1111-2222-3333-444444444444'
    UNION ALL SELECT 'orcidAccessScope', '/authenticate'
    UNION ALL SELECT 'orcidRefreshToken', '55555555-6666-7777-8888-999999999999'
    UNION ALL SELECT 'orcidAccessExpiresOn', '2046-10-01 00:00:00'
  ) v
  WHERE s.submission_id = 5
    AND a.email = 'ddiouf@mailinator.com';
  -- OPS: s.submission_id = 1 AND a.email = 'ccorino@mailinator.com'
  ```

Switching to the member API:

1. Sign in as `rvaca`.
2. Open Settings › Users & Roles, tab "ORCID".
3. Tick "Enable ORCID functionality", set "ORCID API" to "Member
   Sandbox", "Client ID" to `APP-0000000000000000` and "Client Secret" to
   `00000000-0000-0000-0000-000000000000`, and press "Save": "Saved".

Publishing:

4. Sign out and sign in as `dbarnes`.
5. Open submission 5, Publication › "Title & Abstract", and press
   "Schedule For Publication". In "Review Publishing Details" set the
   version to "Version of Record", choose "Assign To Current/Back Issue"
   and "Vol. 1 No. 2 (2014)", press "Confirm", then "Publish". [3.5:
   "Schedule For Publication" opens "Select an issue to schedule for
   publication"; pick "Vol. 1 No. 2 (2014)", "Save", then "Publish".]
   [OPS: open submission 1, press "Post the preprint", then "Post", and
   "Post" in the window.]
6. Load any page of the journal once or twice: the job runner sends
   `ddiouf@mailinator.com` [OPS: `ccorino@mailinator.com`] the email
   "Requesting updated ORCID record access", from Ramiro Vaca.

Following the email's link:

7. The email's two links ("Register or Connect your ORCID iD" and the one
   after "Click here to update your account with ORCID:") open ORCID's
   sign-in, `https://sandbox.orcid.org/oauth/authorize?…&scope=%2Factivities%2Fupdate&redirect_uri=…`.
   On "Authorize" ORCID sends the browser to the link's `redirect_uri`
   with `&code=…` added. Without an ORCID client registered for the
   install, take that step yourself: URL-decode the `redirect_uri`
   parameter and open it with `&code=AbC123` added:
   `/index.php/publicknowledge/orcid/updateScope?token=…&itemId=6&itemType=work&userId=12&userIdType=author&code=AbC123`
   [OPS: `…?token=…&itemId=1&itemType=work&userId=1&userIdType=author&code=AbC123`].
8. Open the address from step 7 again, this time with ORCID's "Deny"
   answer, `&error=access_denied&error_description=User%20denied%20access`,
   in place of `&code=AbC123`.

A reviewer's link (OJS only):

9. Paul Hudson (`phudson`), whose review of submission 7 "Developing
   efficacy beliefs in the classroom" is submitted, verified
   their iD under the public API too. Write that state with this SQL:

   ```sql
   INSERT INTO user_settings (user_id, locale, setting_name, setting_value)
   SELECT u.user_id, '', v.setting_name, v.setting_value
   FROM users u
   CROSS JOIN (
     SELECT 'orcid' AS setting_name, 'https://sandbox.orcid.org/0000-0002-1694-233X' AS setting_value
     UNION ALL SELECT 'orcidIsVerified', '1'
     UNION ALL SELECT 'orcidAccessToken', '00000000-1111-2222-3333-444444444444'
     UNION ALL SELECT 'orcidAccessScope', '/authenticate'
     UNION ALL SELECT 'orcidRefreshToken', '55555555-6666-7777-8888-999999999999'
     UNION ALL SELECT 'orcidAccessExpiresOn', '2046-10-01 00:00:00'
   ) v
   WHERE u.username = 'phudson';
   ```

10. As `rvaca`, on the "ORCID" tab of step 2, type "Reykjavik" in "City"
    and press "Save". A journal without a city sends no reviews.
11. As `dbarnes`, open submission 7. In the Reviewers table, open "More
    Actions" on Paul Hudson's row, choose "Send Review To ORCID" and press
    "OK". Load any page of the journal: `phudson@mailinator.com` gets
    "Requesting updated ORCID record access".
12. Open that link's `redirect_uri` with `&code=AbC123` added, as in step
    7, then open it once more. Steps 12 to 14 need the placeholder client
    of step 3: with a real one the reviewer's permission is granted here,
    and step 13 sends no second email.
13. Repeat step 11 for a second email, then open the first email's
    address again.
14. Open the second email's address with the "Deny" answer of step 8,
    then with `&code=AbC123`.

**Expected:** each answer opens the journal's "ORCID Authorization"
page. After "Authorize" the iD is stored with the member scope and the
article is sent to the contributor's ORCID record. On a test install,
where the placeholder code meets no reachable ORCID, the page instead
shows the connection error and "The ORCID authorization link has already
been used or is invalid.". After "Deny" the page reports the refusal and
the contributor's record keeps the date of the denial. The reviewer's
link does the same, and a link that no longer counts (step 13, and the
second opening in step 14) says "Your ORCID iD could not be verified. The
link is no longer valid.".

**Observed:** in steps 7 and 8 both answers give a `500` with an empty
page: no heading, no text, no title. The server log reads, for each:

```
production.ERROR: OrcidHandler::verify = No author found with supplied token
PHP Fatal error:  Uncaught TypeError: PKP\orcid\actions\VerifyIdentityWithOrcid::__construct(): Argument #1 ($identity) must be of type PKP\identity\Identity, null given, called in …/lib/pkp/pages/orcid/OrcidHandler.php on line 177 and defined in …/lib/pkp/classes/orcid/actions/VerifyIdentityWithOrcid.php:40
```

Afterwards Diaga Diouf's record is unchanged: the scope is still
`/authenticate`, no denial is stored, and the email's token is still
there.

The reviewer's link opens the "ORCID Authorization" page both times in
step 12. The first email's link in step 13, and the link opened after
"Deny" in step 14, answer the same `500` with the same log lines. "Deny"
itself opens the page, which shows the connection error as well as "You
denied access to your ORCID record.". Pressing "Send Review To ORCID"
after that sends no email.

The verification request a contributor receives before verifying
("Requesting ORCID record access", sent by "Request verification" on the
contributor's "ORCID iD" field) answers both ways with the "ORCID
Authorization" page.

## Cause

`OrcidHandler::updateScope()` (`lib/pkp/pages/orcid/OrcidHandler.php`)
is the page the re-authorization link returns to. For a work it looks
the contributor up with `getAuthorToVerify()`, the lookup of the first
verification link. That method takes the publication from the request's
`state` parameter, lists its authors and matches the emailed token
among them. The verification link carries `state` (`SendAuthorMail`
builds it as `['token', 'state' => $publicationId, 'author_id']`). The
re-authorization link does not: `SendUpdateScopeMail::handle()` builds
it as `['token', 'itemId' => publication id, 'itemType' => 'work',
'userId' => author id, 'userIdType' => 'author']`. With no `state`,
the author list is empty and no contributor is found, for any such link.

`updateScope()` then goes on regardless. Unlike `verify()`, which runs
"no author", "denied" and "verify" as one `if / elseif / else`, it
closes the `if` after the denial branch and constructs
`VerifyIdentityWithOrcid` whenever `itemType` is a known type. With no
contributor found, the constructor's `Identity $identity` parameter
refuses the null, and the request dies before the page renders.

`VerifyIdentityWithOrcid::depositOrcidItem()` also reads `state` for the
publication to deposit. So even with the contributor found, a successful
authorization from this link would fail at that point (read in the code).

The `state` reads are older than the re-authorization feature:
`getAuthorToVerify()` has read it since ORCID moved into pkp-lib
([c79f538c51](https://github.com/pkp/pkp-lib/commit/c79f538c51e8300366732f993edcd84fa18a18ff)),
and `depositOrcidItem()` carried its read over from the
`VerifyAuthorWithOrcid` class it replaced. The fault came with the
feature: it added a second link without `state`, sent it through both of
these methods, and wrote `updateScope()` without the `else`.

Reach ("walked" was seen on an install, "code" was only read):

- OJS and OPS send the email: `DepositOrcidSubmission::handle()`
  dispatches `SendUpdateScopeMail` when a contributor's token is not
  member-scoped (walked). OMP deposits nothing, so it sends none, though
  it has the same page (code).
- Reviewers (OJS): `DepositOrcidReview` sends the same email with
  `itemType=review`. It runs from "Send Review To ORCID" (walked), when an
  editor confirms the review (`PKPReviewerGridHandler`,
  `ReviewAssignmentController`), and for every review of a submission when
  it is published
  (`PKPSendSubmissionToOrcid::depositReviewsForSubmission()`) (code). So a
  newer email can void the link of an older one without anyone at the
  journal asking for it.
- `getReviewerToVerify()` finds the reviewer by `userId` and the token, so
  the newest link reaches the page. "Authorize" leaves the token in place
  (`setIdentityData()` clears it for a contributor only), so the link can
  be used again (walked).
- A newer email replaces the reviewer's token and "Deny" clears it
  (`handleUserDeniedAccess()`). The lookup then finds nobody, and the
  missing `else` ends in the same `500` (walked).
- Without the `else`, a reviewer's "Deny" also starts a token exchange
  with no code, whose failure shows on the page beside the denial
  (walked).

## Proposed fix

Make `updateScope()` find the author the way the link names them, stop
at "no author" or "denied" as `verify()` does, and let the deposit take
the author's own publication instead of a request parameter only one
of the two links carries
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-reauthorization-link-blank-page/fix.diff)):

```diff
--- a/lib/pkp/pages/orcid/OrcidHandler.php
+++ b/lib/pkp/pages/orcid/OrcidHandler.php
@@ -170,10 +170,9 @@
         } elseif ($request->getUserVar('error') === 'access_denied') {
             // Handle access denied
             $this->handleUserDeniedAccess($identity, $templateMgr, $request->getUserVar('error_description'));
-        }
-
-        $depositType = OrcidDepositType::tryFrom($request->getUserVar('itemType'));
-        if ($depositType !== null) {
+        } else {
+            // An identity is only found for a known item type
+            $depositType = OrcidDepositType::from($request->getUserVar('itemType'));
             (new VerifyIdentityWithOrcid($identity, $request, $depositType))
                 ->execute()
                 ->updateTemplateMgrVars($templateMgr);
@@ -249,12 +248,32 @@
     private function getIdentityToVerify(Request $request): ?Identity
     {
         return match (OrcidDepositType::tryFrom($request->getUserVar('itemType'))) {
-            OrcidDepositType::WORK => $this->getAuthorToVerify($request),
+            OrcidDepositType::WORK => $this->getAuthorToUpdateScope($request),
             OrcidDepositType::REVIEW => $this->getReviewerToVerify($request),
             default => null,
         };
     }
 
+    /**
+     * Find the author a scope update link was sent to: the link names the author (`userId`)
+     * and their publication (`itemId`), and carries the token stored on that author.
+     */
+    private function getAuthorToUpdateScope(Request $request): ?Author
+    {
+        $authorId = (int) $request->getUserVar('userId');
+        $publicationId = (int) $request->getUserVar('itemId');
+        $author = $authorId && $publicationId ? Repo::author()->get($authorId, $publicationId) : null;
+        if (
+            $author === null ||
+            empty($request->getUserVar('token')) ||
+            $author->getData('orcidEmailToken') != $request->getUserVar('token')
+        ) {
+            return null;
+        }
+
+        return $author;
+    }
+
     private function getReviewerToVerify(Request $request): ?User
     {
         $user = null;
--- a/lib/pkp/classes/orcid/actions/VerifyIdentityWithOrcid.php
+++ b/lib/pkp/classes/orcid/actions/VerifyIdentityWithOrcid.php
@@ -200,8 +200,9 @@
         }
 
         if ($this->depositType === OrcidDepositType::WORK) {
-            $publicationId = $this->request->getUserVar('state');
-            $publication = Repo::publication()->get($publicationId);
+            // The author's own publication: the verification link names it as `state`, the
+            // scope update link as `itemId`
+            $publication = Repo::publication()->get($this->identity->getData('publicationId'));
 
             if ($publication->getData('status') == PKPPublication::STATUS_PUBLISHED) {
                 (new SendSubmissionToOrcid($publication, $this->context))->execute();
```

Taking the publication from the author keeps both links working, because
the verification link's `state` is that same publication
(`SendAuthorMail` sets it from the author).

Tried on OJS and OPS `main`. With a local stand-in for ORCID,
"Authorize" stores the member scope, sends the work to the contributor's
ORCID record, and the page says "Your ORCID iD has been verified and
successfully associated with the submission.". On an install that cannot
reach ORCID, "Authorize" answers the same page with the connection failure.
"Deny" answers the page and stores the denial, and the used link then
answers "Your ORCID iD could not be verified. The link is no longer
valid.". The verification request's link answers both "Authorize" and
"Deny" the same with the fix and without it.

The reviewer's link was tried on OJS. With the fix, an older email's link
and the link opened after "Deny" answer "The link is no longer valid.",
and "Deny" shows the denial alone, without the connection error. The
newest link still opens the page each time.

**Alternatives:**

- Add `'state' => $this->itemId` to the link in `SendUpdateScopeMail`
  for works. One line, but the links already sent stay broken, and the
  page still crashes on any used or altered link without the `else`.
- Only add the missing `else`. The crash becomes the "no longer valid"
  page, but no contributor can ever re-authorize.

**What goes with it:**

- A handler test, or an e2e scenario that publishes for a contributor
  holding a public-scope token on a member-API context and follows the
  emailed link.
- Backport to 3.5: the same change applies; the diff's context differs
  by one line there (`PKPSubmission::STATUS_PUBLISHED`).
- No stored data needs repair.

**Open points** (not in the tried diff):

- **Co-authors are emailed again.** `depositOrcidItem()` sends the whole
  publication, not one contributor's record. So when one contributor
  presses "Authorize", every co-author still on the public scope gets a
  second "Requesting updated ORCID record access", which voids the link
  they already hold. Walked on both with two contributors: after the first
  one's "Authorize", the second one's first link says it is no longer
  valid, and the link in their second email works. The verification link
  already deposits this way today (code); the fix brings it to this link
  too.
  The other way is to deposit only for the contributor who authorized, in
  `depositOrcidItem()`: that would also stop the repeated update of the
  co-authors' records and the resending of the submission's reviews.
  Which one is right is the team's call.
- The new lookup trusts the link's author and publication ids and the
  token; like `getReviewerToVerify()`, it does not check that the
  publication belongs to the journal whose address was opened. Adding
  that check (the publication's submission's context against the
  request's) would keep a link from acting across journals on one
  install.
- `handleUserDeniedAccess()` takes `string $errorDescription`, so a
  "Deny" answer without `error_description` would still be a TypeError,
  here and in `verify()`. ORCID's denial redirect sends one; passing
  `(string)` or `?? ''` would cover any that does not.
- With the fix in, a "Deny" on this link also clears the token the
  contributor granted earlier under the public API
  (`handleUserDeniedAccess()`; the iD and "verified" stay). The journal
  then never asks that contributor again: later publishing skips a
  contributor without a token, so it sends neither a deposit nor an email
  (code). That is what the handler does for any denial; whether declining
  the wider permission should drop the narrower one is the team's call.
- A production log in `pkp/pkp-lib#13976` shows ORCID adding its "Deny"
  answer behind a second `?` when the return address already has a query.
  In that form the app reads no `error`, so it takes a "Deny" for an
  authorization without a code: with the fix, the page then shows the
  failed exchange, no denial is stored, and the link goes on working (seen
  on the reviewer's link, with and without the fix). Reading the denial in
  that form is a change of its own.

Medium: about twenty lines over two classes in pkp-lib, with a test
that needs a context, a published work and a stored token.

## Evidence

- Kept script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-reauthorization-link-blank-page/walk.js)
  with [`lib.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-reauthorization-link-blank-page/lib.js)
  beside it, on an install loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/orcid-reauthorization-link-blank-page/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). It takes the Steps.
  `MODE=reviewer` takes steps 9 to 14 on OJS. `MODE=nb` runs the control:
  "Request verification" on the contributor's field, then that email's
  link with the same two answers. `MODE=granted` and `MODE=recover` run
  against a local stand-in for ORCID
  ([`orcid-stub.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/U04/I1228/orcid-stub.js))
  that grants the member scope and accepts the work: the fix's success
  path with two contributors, and the manager's way round (on
  OJS and OPS `main`, `recover` also on OJS 3.5).
- `fix.diff` paths start at the app root (`a/lib/pkp/…`); in a pkp-lib
  clone apply it with `-p3`. Tried on OJS and OPS `main` on 2026-10-07
  (steps and `MODE=nb` with the fix in, `MODE=nb` again after the revert),
  and on OJS `main` again on 2026-12-28 with `MODE=reviewer`,
  `MODE=granted` and `MODE=recover` added, and on OPS with
  `MODE=granted`; not on
  OMP (no email) or 3.5, where it applies (`patch --dry-run`).
- The SQL copies what `VerifyIdentityWithOrcid::setIdentityData()` and
  `saveIdentityData()` (`Repo::author()->dao->update()`) write after a
  public-API sign-in: `author_settings` rows with locale `''`; the iD as
  `OrcidManager::getOrcidUrl()` plus the iD (the sandbox host for the
  sandbox APIs); `orcidIsVerified` `1`; the token, ORCID's public scope
  `/authenticate` (`OrcidManager::ORCID_API_SCOPE_PUBLIC`) and the
  refresh token; `orcidAccessExpiresOn` in `Carbon::toDateTimeString()`'s
  shape, about 20 years ahead as ORCID grants. For the reviewer the same
  method writes the same values to `user_settings`
  (`Repo::user()->dao->update()`), locale `''`.
- A reviewer's authorization that ORCID grants was driven on OJS `main`
  against a local stand-in for ORCID
  ([`i1228.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/U04/I1228/i1228.js),
  `PART=review`): the page says the iD "has been verified and successfully
  associated with the submission.", the token gets the member scope and
  the review is sent; the same link opened again succeeds again.
- Not driven: ORCID's sign-in and consent screens (orcid.org is
  unreachable from the test installs, and the placeholder client would be
  refused). The appended parameters are those of ORCID's OAuth redirect
  that `updateScope()` and `verify()` read. The granted answers come from
  the stand-in, not from ORCID's member sandbox.
- Not walked: the reviewer's way round after "Deny" (`IdentityForm`
  offers the sign-in once the iD is deleted, and
  `OrcidManager::buildOAuthUrl()` asks for the member scope); the
  reviewer's email on confirming a review and on publishing; the
  fix on 3.5; which form ORCID's live service gives a "Deny" (the log in
  `pkp/pkp-lib#13976` is the only source; both forms were walked on the
  reviewer's link).
- Walked on `main` and `stable-3_5_0`, OJS and OPS, PostgreSQL, the
  default datasets of pkp/datasets b4d5108f (2026-12-27), each walk on a
  freshly loaded dataset; the reviewer's steps on OJS, both versions.
  MySQL not checked; nothing in the fault depends on the database. The
  "Deny" answer passes through a 302 to the address with the `/en/`
  locale first; the 500 is on the second request.
- Tips:
  - main: OJS 72ce089930 (lib/pkp 63c92db834), OPS 02762db6f4 and OMP fdaa061ad7 (lib/pkp d08e06d6ca)
  - 3.5: OJS f773b2bdae, OPS a01504111a, OMP 2b54ca0344 (lib/pkp f8d3de8bd3)
  - 3.4: lib/pkp 02ad930c96; ORCID Profile plugin f0c6c3d42c (OJS, OPS)
  - 3.3: lib/pkp d37257454f; ORCID Profile plugin 4a8e07c454 (OJS, OPS)
- Code reads: on main the three files are identical in the lib/pkp of
  the three apps; on 3.5 they match main except the published-status
  constant and a page title in `about()`. On 3.4 and 3.3 lib/pkp has no
  `pages/orcid` and no ORCID jobs. The plugin's handler offers only
  `orcidAuthorize`, `orcidVerify` and `about`, and neither it nor the
  plugin class has a scope update or a re-authorization email. OMP
  bundles no ORCID plugin there.
- Upstream search (2026-10-07, pkp/pkp-lib again 2026-12-28): pkp/pkp-lib,
  pkp/ojs and pkp/ops, by the symptom's words and by `updateScope`,
  `VerifyIdentityWithOrcid`,
  `SendUpdateScopeMail` and `getAuthorToVerify`; nothing matched.
