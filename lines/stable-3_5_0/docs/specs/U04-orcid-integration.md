---
name: orcid-integration
status: verified
---

# ORCID integration

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

An ORCID iD is a researcher's persistent public identifier. This feature lets
a journal collect **verified** iDs rather than ones typed in on trust. Users connect
an iD to their account from their profile or while registering. Editors ask a
submission's contributors by email to verify theirs. A journal that holds
ORCID **member** credentials also writes back: when an article is published,
its record is added to each verified contributor's ORCID profile, and on a
journal a completed peer review can be added to the reviewer's profile as a
review contribution. Everything is switched on per journal, or once for the
whole site, with API credentials issued by ORCID.

## Actors & permissions

The screens that host an ORCID control (the profile, the workflow's
Contributors list, the Reviewers table) keep their own access rules in their
own features. This table covers only the ORCID capability on each of them.

| Action | Who may — and when |
|--------|--------------------|
| **Enable & configure ORCID for one journal** | • Site Administrator; Journal Manager: the "ORCID" tab on Settings → Users & Roles (Rule 1). While the site-wide configuration is active, only City, the email toggle and the log level stay editable there (Rule 3) <sup>a</sup> |
| **Enable & configure ORCID site-wide** | • Site Administrator: the "ORCID" side tab on Site Settings, whatever the number of journals the install hosts (Rule 2). The same tab holds the site's "Custom Redirect Base URL" (Rule 2a) <sup>b</sup> |
| **Connect / authorize own iD** | • Any signed-in user: profile, Identity tab (Rules 5–6)<br>• Any visitor: a journal's registration page (Rule 7). Not offered on the site-level registration page <sup>c</sup> |
| **Remove own iD** | • The user themselves, while their iD is verified: "Delete" beside it on the Identity tab (Rule 6c)<br>• ⚠ [A13](#a13) nobody while the iD is unauthenticated: the tab offers no "Delete" for it <sup>d</sup> |
| **Request a contributor's verification by email** | • Site Administrator; Journal Manager; a Section Editor or an Assistant whose assignment to the submission has the "Permissions" box: "Request verification" on the contributor's ORCID iD field (Rule 8). Without the box the Contributors list offers "Preview" alone<br>• Author of the submission: the same button, in the submission wizard's Contributors step<br>• Author, on the submission's Contributors list on their own dashboard: on a journal or press the list is read-only, unless their assignment has the "Permissions" box ticked. On a preprint server the box is ticked from the start, and the list offers "Edit" until the preprint is posted or the box is unticked (the preprint baseline is described in [Contributors & affiliations](U41-contributors-and-affiliations.md#ops1)) <sup>e</sup> |
| **Remove a contributor's iD** | • The same roles as the row above, on the same terms: "Delete" on the contributor's ORCID iD field (Rule 8a) <sup>e</sup> |
| **Verify via the emailed link** | • Whoever holds the emailed authorization link. It works signed out, and the link is single-use (Rule 9) <sup>f</sup> |
| **Send a review to ORCID** {OJS} | • Site Administrator; Journal Manager: "Send Review To ORCID" on the reviewer's row (Rule 12)<br>• ⚠ [A32](#a32) a Section Editor or an Assistant assigned to the submission, on a journal or a press, is offered it too, and "OK" is refused<br>• ⚠ [A1](#a1) on a press the Site Administrator and Press Manager are offered the same action, though a press deposits nothing <sup>g</sup> |
| **Read the public ORCID pages** | • Anyone, signed in or out: the "What is ORCID?" page and the verification landing page, reached from links or by URL (Rules 9–10) <sup>f</sup> |

## Fields & validation

Journal ORCID settings ("ORCID" tab, Settings → Users & Roles):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Enable ORCID functionality" | no | Unchecking hides the ORCID controls of this journal (Rule 4). Checked and locked while the site-wide configuration is active (Rule 3) <sup>a</sup> |
| "ORCID API" | yes (when enabled) | Four choices: Public / Public Sandbox / Member / Member Sandbox. Member unlocks deposits (Rule 11). Sandbox points the sign-in at ORCID's test service <sup>a</sup> |
| "Client ID" / "Client Secret" | yes (when enabled) | Credentials issued by ORCID. The secret is entered masked. Both are shown read-only, the secret fully masked, while configured site-wide <sup>a</sup> |
| "City" | no | Sent as the review venue on review deposits. A review deposit needs this, the journal's country and its "Online ISSN", and no screen says so when one is missing (Rule 12) <sup>g</sup> |
| "Send e-mail to request ORCID authorization from authors when an article is accepted ie. sent to copy editing" | no | Turns on the automatic author emails of Rule 13 ⚠ [A6](#a6) |
| "ORCID request log" | no | "Errors" (default) or "All": how much of the feature's activity goes to its log, the file `orcid.log` in the server's files folder, which no screen shows (Side effects). ⚠ [A16](#a16) "All" writes the feature's informational entries in place of its errors, not both <sup>a</sup> <sup>[v3](#fn-v3)</sup> |

Site ORCID settings ("ORCID" side tab, Administration › Site Settings):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Enable ORCID functionality site-wide" | no | Ticked and saved, it turns ORCID on for every journal with the credentials below and locks each journal's own tab (Rules 2–3) <sup>b</sup> |
| "Custom Redirect Base URL" | no | Described "A custom base URL used when constructing ORCID redirect URLs. This can be applied site-wide without enabling the above site-wide ORCID settings override as this setting is only applicable at a site level." An address that names its scheme, such as "https://example.com/"; "ftp://example.com/" is accepted too. Text without a scheme ("example.com") is refused under the field with "This is not a valid URL." and nothing is saved. Saved empty, the stored value is removed. What a value changes: Rule 2a <sup>b</sup> |
| "ORCID API" / "Client ID" / "Client Secret" | yes (when the box is ticked) | Shown only while the box is ticked, under "Custom Redirect Base URL". "ORCID API" offers the same four choices as the journal's tab <sup>b</sup> |

City, the email toggle and the log level have no site-wide field. They
remain per-journal. <sup>b</sup>

Contributor's ORCID iD field (add/edit contributor, Contributors list).
While ORCID is on for the journal, every contributor's form has it, under
"Homepage URL", whatever is chosen under "Contributor's role".
<sup>e</sup> <sup>[v1](#fn-v1)</sup>

| State | What the field shows |
|-------|----------------------|
| No iD | A "Request verification" button. Pressing it asks "Would you like to send an email to this author requesting they verify their ORCID?" For a contributor being added, the dialog adds "The email will be sent once the author has been created." After sending, the button is disabled and reads "ORCID Verification has been requested!", with a "Resend Verification Email" link beside it (Rule 8) <sup>e</sup> |
| Unauthenticated iD | The iD as a link that ends "(unauthenticated)", the hollow ORCID icon, and the note "This ORCID has not been verified. Please remove this unverified ORCID and request verification from the user/author directly." plus "Delete" <sup>e</sup> |
| Verified iD | The iD as a link with the solid ORCID icon, plus "Delete" (confirmation before removal) <sup>e</sup> |

## Rules & state

1. **Per-journal switch.** ORCID is off until a Journal Manager enables it on
   the "ORCID" tab and saves credentials. Every rule below assumes it is on
   for the journal at hand. The tab is always present, enabled or not.
   Unticked, it shows the box, the text under it that opens "Please
   configure the ORCID API access", and no other field; the values saved
   before are kept and come back when the box is ticked again. A tick or a
   City left unsaved on the tab survives a trip to another tab of Users &
   Roles and back, and is dropped without a question when the manager
   leaves Users & Roles for another page. <sup>a</sup>
2. **Site-wide switch.** The Site Administrator's Site Settings
   (Administration › Site Settings) carry an "ORCID" side tab, the last
   one under "Site Setup", whatever the number of journals the install
   hosts. Its box "Enable ORCID functionality site-wide" enables ORCID
   **for every journal at once** with one set of credentials, which the
   tab keeps while the box is unticked, as a journal's does (Rule 1). What
   the tab shows in the French interface: Rule 17. <sup>b</sup>
   2a. **The site's own return address.** The same tab holds "Custom
   Redirect Base URL", for a site whose ORCID credentials are registered
   with one return address for all its journals. With a value saved,
   every ORCID link the site builds sends the browser back to an address
   starting with that value instead of the site's own address: the
   "Create or Connect your ORCID iD" popup on the profile and on the
   registration page, and the authorization link of the request emails
   (Rule 14). With "https://example.com/" or "https://example.com"
   saved, the "redirect_uri" part of the ORCID sign-in address those
   links open starts "https://example.com/". An address with a path is
   saved too, and the links then start with the whole of it. The value
   applies whether or not the site-wide box is ticked, and it leaves the journals' own ORCID tabs
   editable. Saved empty, the links use the site's own address again. <sup>b</sup>
3. Site-wide configuration overrides the journals. Each journal's tab then
   shows "Enable ORCID functionality" checked and locked, the API type and
   Client ID read-only, the secret masked, and a note ending "Contact your
   site administrator to disable ORCID functionality or change these
   credentials." City, the email toggle and the log level stay editable per
   journal. ⚠ [A17](#a17) pressing "Save" to change one of them also
   switches the journal's own ORCID on, so a journal that had it off keeps
   it on, with no Client ID, once the site-wide box is unticked. Unticking
   the site-wide box and saving gives each journal its own API type,
   Client ID and secret back, editable again. <sup>b</sup>
4. **With ORCID off, no iD is collected.** The profile's Identity tab shows
   no ORCID field at all, the registration page shows no ORCID block, and
   the contributor form has no ORCID iD field. <sup>c</sup>
   Turning ORCID off removes no iD. "Save" on a contributor's form in the
   meantime keeps the iD too: with ORCID on again, the form shows it as it
   was, with "Delete". <sup>[v2](#fn-v2)</sup>
   What is already stored or public stays in view: <sup>[v2](#fn-v2)</sup>
   - the published item's page still shows its contributors' iDs;
   - {OJS OMP} the "Add Reviewer" list still shows the reviewers' iDs
     (Rule 15), and a reviewer's row still offers "Send Review To ORCID"
     (Rule 12) [A1](#a1);
   - the "What is ORCID?" and "ORCID Authorization" pages still open by
     address (Rules 9, 10).
5. **Connecting from the profile.** On the Identity tab of an ORCID-enabled
   journal an ORCID block appears. What it holds depends on the account's iD.
   With no iD: a "Create or Connect your ORCID iD" button. With an
   unauthenticated iD: the iD as a hollow-icon link suffixed
   "(unauthenticated)" and an "Authorize and Connect your ORCID iD" button,
   but no "Delete" (Rule 6c). With a verified iD: only the iD as a
   solid-icon link and its "Delete" button; the connect button and the
   "What is ORCID?" link beside it are gone. The connect/authorize button
   opens ORCID's sign-in in a popup window. Completing it closes the popup,
   stores the verified iD and reloads the tab. The iD ORCID returns replaces
   an unauthenticated one, also when it is a different iD, without a
   question. ⚠ [A19](#a19) changes typed into the tab's other boxes and not
   saved are discarded, without a question either. ⚠ [A18](#a18) when the
   journal's server then cannot reach ORCID, or ORCID fails on its own
   side (not Rule 6d's refusal), the popup instead stays open on a blank
   page, the tab under it says nothing, and nothing is stored.
   <sup>c</sup> <sup>h</sup>
6. Companions of the profile flow:
   6a. ⚠ [A4](#a4) the "What is ORCID?" link beside the button opens the same
   sign-in popup instead of the What-is-ORCID page it names. <sup>c</sup>
   6b. Denying access on ORCID's consent screen from a verification email
   records the refusal where no screen shows it and voids the link, stale
   from then on (Rule 9); an iD the contributor already held stays
   unverified. ⚠ [A33](#a33) a denial from the profile's popup goes
   unrecognised: the app goes on as if access had been given, ORCID
   refuses, the popup closes and the profile shows "ORCID authorization
   failed: ORCID API credentials may be incorrect." The iD stays as it
   was. With ORCID unreachable the popup stays blank [A18](#a18). <sup>f</sup>
   6c. "Delete" beside a verified iD opens a window titled "Confirm" that
   asks "Are you sure you want to remove this ORCID?", with "OK" and
   "Cancel". "OK" removes the iD at once, with no separate save, and tells
   ORCID to cancel this install's access token, unless the tab holds a
   mistake such as an empty "Given Name": then "This field is required."
   shows and the iD stays. Changes typed into the tab's other boxes and not
   saved are discarded by "OK", without a question [A19](#a19). ⚠ [A13](#a13) an unauthenticated iD has no
   "Delete", so its owner cannot remove it from the profile. <sup>d</sup>
   6d. When ORCID refuses the journal's credentials at the end of the
   sign-in (a wrong Client Secret), the popup closes and the
   profile shows a notice opening "ORCID authorization failed:". No iD is
   stored, and the "Create or Connect your ORCID iD" button stays. <sup>c</sup>
7. **Connecting while registering.** A journal's registration page offers the
   same "Create or Connect your ORCID iD" button at the top of the form.
   Connecting is never required to register. In Rule 5's failure the popup
   stays open on a blank page and the form says nothing. The same happens
   when ORCID refuses the journal's credentials (Rule 6d), when the visitor
   denies access, and when ORCID refuses to give their record: no "ORCID
   authorization failed:" notice appears here [A18](#a18). <sup>i</sup>
   - ⚠ [A34](#a34) completing ORCID's sign-in writes the name, email,
     country and affiliation from the ORCID record over whatever the form
     holds: a box the record has no public value for is emptied.
   - The button then goes and only "What is ORCID?" is left. The form
     holds the iD without showing it. ⚠ [A3](#a3) the account created
     afterwards holds the iD unauthenticated, so the new user is offered
     "Authorize and Connect" again on their profile.
   - ⚠ [A35](#a35) when the form comes back with a mistake, such as
     passwords that do not match, its top shows no iD but the button
     "Authorize and Connect your ORCID iD". The iD is still held:
     registering then stores it. <sup>p</sup>
8. **Contributor verification requests.** On the contributor form, "Request
   verification" emails that contributor an authorization link (Rule 14
   chooses the email). The button then reads "ORCID Verification has been
   requested!" with a "Resend Verification Email" link, which asks the same
   question and, once the first email has gone out, sends another. Only the
   newest email's link works (Rule 9). For a contributor being added, the
   request is remembered and the email goes out when the contributor is
   saved. On a saved contributor the request takes effect as soon as "Yes"
   is pressed, without "Save": closing the form keeps it, and drops the
   form's other changes without a question. No notice says so, only the
   field changes. ⚠ [A5](#a5) when the server refuses the request, the field
   still switches to "ORCID Verification has been requested!"; a refused
   "Delete" still shows the iD gone. <sup>e</sup> <sup>[v10](#fn-v10)</sup>

   Out of the box the email leaves at once. On an install that works its
   background jobs on a schedule or with a worker (Rule 11c) it waits for
   the next run, and until then: <sup>[f-a24](#fn-a24)</sup>
   - ⚠ [A24](#a24) "Resend Verification Email" sends nothing;
   - ⚠ [A36](#a36) a name or email corrected on the contributor and saved
     goes back to the old one when the email leaves, to the old address;
   - ⚠ [A37](#a37) a contributor removed from the list is emailed all the
     same, three times.

   8a. "Delete" beside a contributor's iD (verified or not) removes it after
   confirmation, at once and without "Save" like the request, and asks
   ORCID to cancel its token, a request no screen
   shows; ⚠ [A20](#a20) for an unauthenticated iD too, which holds none. <sup>e</sup>
   8b. **Who can be asked.** Every contributor without an iD is offered
   "Request verification". The form refuses to save a contributor without
   an email, so only one stored some other way lacks it. Such a
   contributor is offered the button as well, and the request is accepted
   but reaches nobody ⚠ [A25](#a25). <sup>e</sup> <sup>[v4](#fn-v4)</sup>
9. **The emailed link and the verification landing.** The emailed
   authorization link leads to ORCID's sign-in. ORCID then returns the
   browser to the journal's "ORCID Authorization" page, which answers one
   of these: <sup>f</sup>
   - On success: the verified iD and "Your ORCID iD has been verified and
     successfully associated with the submission."; after ten seconds the
     page returns the visitor to the journal front page. The iD replaces an
     unauthenticated one the contributor held, also when it is a different
     iD. <sup>o</sup>
   - A link already used to verify, or any link for a contributor whose
     iD is already verified: "An ORCID iD was already stored for this
     submission." <sup>o</sup>
   - A stale or tampered link, the link of an email sent before the newest
     one (Rule 8), or a link whose visitor authorizes at ORCID after the
     journal turned ORCID off: "Your ORCID iD could not be verified. The
     link is no longer valid." Nothing is stored. <sup>f</sup>
   - A visitor who pressed "Deny" at ORCID, also when the journal has
     turned ORCID off since: "You denied access to your ORCID record." The
     link is then stale (Rule 6b). <sup>f</sup>

   Every failure closes with "Please contact the journal manager with your
   name, ORCID iD, and details of your submission." ⚠ [A8](#a8) that line
   says "journal manager" verbatim on presses and preprint servers too. <sup>f</sup>

   ⚠ [A15](#a15) the page's browser tab reads only "| {journal name}",
   with no page name before it, as the "What is ORCID?" page's does
   (Rule 10). <sup>[f-a15](#fn-a15)</sup> <sup>[v5](#fn-v5)</sup>

   The page also opens by address: the journal's address followed by
   `/orcid/verify`. Every link the journal sends carries that address,
   so a stale or truncated link still gets the explanation above.
   ⚠ [A31](#a31) the same address typed at the site level, with `index`
   in place of the journal's path, shows a blank page instead, signed in
   or out, with or without a link's parameters, and whether or not
   "Enable ORCID functionality site-wide" is ticked. <sup>f</sup>
10. **The What-is-ORCID page.** Every journal's public "What is ORCID?"
    page, linked from the ORCID emails and reachable by URL (the journal's
    address followed by `/orcid/about`), explains the iD and its use. Its
    browser tab reads only "| {journal name}", with no page name
    [A15](#a15).
    ⚠ [A28](#a28) the same address typed at the site level, with `index`
    in place of the journal's path, shows a blank page instead, unless
    "Enable ORCID functionality site-wide" is ticked. Then the page
    shows, its browser tab with no name of any kind. <sup>f</sup>
    <sup>[f-a15](#fn-a15)</sup> <sup>[v5](#fn-v5)</sup>
    10a. **The member sentence.** Only a journal whose ORCID tab has
    Member (or Member Sandbox) saved says, in its "How and why we collect
    ORCID iDs?" section, "publication metadata will automatically be
    pushed to your ORCID record". The section follows the API last saved,
    so a journal that turns ORCID off afterwards still says it (nothing
    links to the page then). <sup>f</sup>
    10b. **The iD icon.** Under "Where are ORCID iDs displayed?" the page
    reads "To acknowledge that you have used your iD and that it has been
    authenticated, we display the ORCID iD icon alongside your name on the
    article page of your submission and on your public user profile."
    ⚠ [A29](#a29) the icon in that sentence is an image from ORCID's web
    site, which every visitor's browser fetches. ⚠ [A30](#a30) a press and
    a preprint server say "article page" too. <sup>f</sup>
11. **Member API = deposits.** With a Member (or Member Sandbox) API
    configured, publishing an article adds it as a "work" to the ORCID record
    of every contributor holding a verified iD with a live deposit
    permission. "Live" means not past its expiry date. No screen shows it;
    the deposit skips the others. ⚠ [A38](#a38) a permission the
    contributor withdrew at ORCID still counts as live: the work is sent,
    ORCID refuses it, and Administration › "View Failed Jobs" gains an
    entry each time.

    Publishing is the trigger, and so is scheduling a journal article into
    an issue not yet published ("Schedule For Publication"): the work is
    sent as soon as the article is scheduled, and again, as an update, when
    its issue is published ("Publish Issue").

    A contributor verified under the public API
    holds no deposit permission. For them the deposit pauses
    and the journal emails a request to re-authorize with the wider
    permission (Rule 14). ⚠ [A14](#a14) that email's link, back from
    ORCID, ends on a blank page because the app fails, so the deposit
    never resumes. Works deposited once are updated in place on later
    publishes.
    [OMP1](#omp1) presses request and verify iDs identically but deposit
    nothing. <sup>j</sup>
    11a. **What sends a published work again {OJS OPS}.** "Save" on a page
    of the published version, such as "Title & Abstract", sends the work
    again to the same contributors, as an update of the one already on
    their record, and on a journal the article's completed reviews with
    it (Rule 12). "Change File" on a galley of that version sends the work
    again too, at the upload window's second step, "Continue". A change
    made on the Contributors list alone sends nothing.
    <sup>[v6](#fn-v6)</sup>
    11b. **One publish, two sendings {OJS OPS}.** Out of the box the
    install works its background queue at the end of page requests. There
    each publish sends the work, and on a journal each completed review
    (Rule 12), twice, the second time as an update, so that nothing appears
    twice on the record. Scheduling an article sends its work once, and
    publishing the issue then sends it twice more, as updates. When their
    work is published, a contributor verified under the public API receives
    the re-authorization email twice. <sup>[v7](#fn-v7)</sup>
    11c. **A queue worked from the command line {OJS OPS}.** Where a
    command-line worker, or the scheduled tasks started by the server's
    cron, runs the queue instead, only the first sending of a publish, or
    of "Publish Issue", goes out. The second, and every one of
    Rule 11a, fails in the background for an item with a contributor whose
    iD is verified and still live: their record keeps what the first
    sending gave it, and the Site Administrator's Administration › "View
    Failed Jobs" gains entries. No other screen says so. Scheduled tasks run
    by page visits, with no cron, send both, as in Rule 11b.
    <sup>[v8](#fn-v8)</sup>
12. **Review deposits {OJS}.** On a journal with the member API, a completed
    review can be added to the reviewer's ORCID record as a review
    contribution. The Reviewers table offers "Send Review To ORCID" on the
    row of a reviewer with a verified iD, behind a confirmation ("Send this
    review to the reviewer's ORCID?"). Confirming closes the dialog with no
    on-screen message either way; the deposit runs in the background.
    Pressed for a review already sent, it updates that entry.
    Publishing the article also deposits its completed reviews.
    ⚠ [A32](#a32) for a Section Editor or an Assistant "OK" opens a window
    titled "Error" instead, and nothing is sent.

    A review deposit additionally requires the ORCID settings' City, the
    journal's country and its "Online ISSN" (both on Settings › Journal ›
    "Masthead"). No screen tells the cases apart: without the City it is
    skipped; ⚠ [OJS1](#ojs1) without the country it fails in the background;
    ⚠ [OJS3](#ojs3) without the "Online ISSN" an empty entry is sent.

    The row action's presence depends on the reviewer's verified iD alone.
    A public-API journal offers it too, and so does one that turned ORCID
    off (Rule 4); there "OK" deposits nothing. ⚠ [A1](#a1) the row action is
    offered before the review is complete, though nothing is deposited for an
    incomplete review. <sup>g</sup>
13. **Automatic author emails {OJS OMP}.** With the settings tab's email
    toggle on, recording "Accept Submission" in the review, or "Accept and
    Skip Review", emails Rule 8's verification request to every contributor
    with an email
    who does not hold a verified iD with an unexpired sign-in
    authorization, under either API: Rule 11's deposit permission is not
    needed ⚠ [A6](#a6). ⚠ [OMP2](#omp2) on a press, "Accept Submission" in
    the Internal Review emails nobody. A contributor stored without an email gets
    nothing [A25](#a25). <sup>[v4](#fn-v4)</sup> ⚠ [OPS1](#ops1) a preprint
    server shows the toggle but has no accepting decision. <sup>k</sup>
14. **Which email goes out.** Under a public API the request email's subject
    line reads "Submission ORCID", which asks the contributor to connect
    their iD. Under a member API it reads "Requesting ORCID record access",
    which asks for deposit permission. The re-authorization mail of Rule 11
    is "Requesting updated ORCID record access" ⚠ [A21](#a21), whose text
    asks for "updateded permissions". All three carry the personal
    authorization link and the What-is-ORCID link, sent from the journal's
    principal contact. On a journal or press the Emails settings screen
    lists all three, and a manager can edit each. ⚠ [OPS2](#ops2) on a
    preprint server it lists none of them. <sup>l</sup> <sup>[v9](#fn-v9)</sup>
    14a. **What the request emails say.** Both request emails greet the
    contributor by name ("Dear {name},") and name the submission by its
    title in quotes. "Submission ORCID" reads "You have been listed as an
    author on a manuscript submission "{title}" to {journal name}.", and
    "Requesting ORCID record access" reads "…on the manuscript submission
    "{title}" to {journal name}." Both close with the journal's email
    signature, by default "This is an automated message from {journal
    name}." An email a journal has customized keeps the journal's wording
    through an upgrade: it still greets the contributor by name, closes
    with the journal's signature, and gains no title. <sup>l</sup>
    14b. **A reviewer's re-authorization {OJS}.** A reviewer who verified
    under the public API gets "Requesting updated ORCID record access" too,
    when their review is to be sent under the member API. "Authorize" at
    ORCID shows "Your ORCID iD has been verified and successfully associated
    with the submission." and the review is sent. After "Deny" the "ORCID
    Authorization" page includes "You denied access to your ORCID record."
    The iD is kept, still verified, but the permission the journal held is
    dropped: the reviewer's row still offers "Send Review To ORCID", and
    "OK" sends nothing. The same
    link opened again after "Deny", to authorize this time, shows a blank
    page [A14](#a14). <sup>[f-a14](#fn-a14)</sup>
15. Other screens that surface ORCID follow the rules above. The invitation
    wizard's "Verify ORCID iD" step (described in
    [User invitations](U06-user-invitations.md)) appears only while ORCID is
    enabled. While ORCID is on, the reviewer-suggestion form {OJS OMP} has
    a plain "ORCID iD" text box, whose iD is not verified; what the box
    accepts belongs to *Reviewer suggestions*. The "Add Reviewer" list
    {OJS OMP} distinguishes a verified iD (solid icon) from an
    unauthenticated one (hollow icon, "(unauthenticated)" after it); the
    Reviewers table itself shows no iD. Both screens are described in
    [Reviewer assignment & management](U27-reviewer-assignment-and-management.md). <sup>m</sup>
16. No app ships the old ORCID Profile plugin from the time before the
    built-in integration: Settings › Website › Plugins › "Installed
    Plugins" lists no ORCID row on a journal, press or preprint server
    ([OPS3](#ops3), retired). The built-in integration is what runs
    everywhere. <sup>q</sup>
17. **The French interface: the settings tabs.** ⚠ [A11](#a11) In French
    ("français" or "French" in "Change Language", the one installed), the
    journal's tab on Settings → Users & Roles and the site's side tab on
    Administration › Site Settings are named "Plugiciel de profil ORCID"
    ("ORCID Profile Plugin") instead of "ORCID". <sup>n</sup>

## Side effects

- **On "Request verification" / the Rule 13 decision**: one email to the
  contributor (Rule 14 chooses which), carrying their single-use
  authorization link; a contributor without an email gets none
  (Rules 8b, 13). <sup>l</sup>
- **On completing an emailed authorization** on a member-API journal: an
  article already published is queued for deposit to the contributor's
  ORCID record in the background (a press queues nothing, [OMP1](#omp1)),
  and ⚠ [A22](#a22) the landing page says nothing about it. For an article
  not yet published the landing adds "The submission will be added to
  your ORCID record during publication." (on a press too). On a
  public-API journal the landing has no deposit line. <sup>f</sup>
- **On publication**: work deposits to every eligible contributor (Rule 11)
  and, on a journal, review deposits for the article's completed reviews
  (Rule 12). They run in the background, with no notice on the publishing
  screen. For a contributor whose permission has expired no work is sent;
  each publish asks ORCID to cancel their old permission instead. An
  article is always published in an issue
  ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
  Rule 5). <sup>j</sup>
- **On "Publish Issue" {OJS}**: the work of every article scheduled in the
  issue, sent again as an update (Rules 11, 11b). <sup>[v7](#fn-v7)</sup>
- **On "Save" on a page of a published version {OJS OPS}**: the work, and
  on a journal its completed reviews, sent again in the background, with
  no notice; "Change File" on one of its galleys sends the work again
  (Rules 11a, 11c). <sup>[v6](#fn-v6)</sup>
- **On removing an iD** (own profile or a contributor's): a background
  request, which no screen shows, asks ORCID to cancel the iD's token,
  for a contributor's unauthenticated iD too [A20](#a20).
  <sup>d</sup> <sup>e</sup>
- **ORCID request log**: under "Errors" (the default) the feature's own
  log, the file `orcid.log` in the server's files folder, which no screen
  shows, receives the feature's errors from
  screens and pages, such as a verification link matching no
  contributor. Under "All" it receives what those screens do (on
  publishing, the work about to be sent) and no errors [A16](#a16).
  Deposits and token cancellations run from the command line (a worker, or
  scheduled tasks started by the server's cron) ignore the setting: they
  write only errors, ORCID's refusals and expired permissions, at either
  level. Those run at the end of page requests, or by page visits, follow
  it. When ORCID cannot be reached at
  all, a run from the command line writes nothing there, and Administration › "View Failed Jobs"
  gains an entry instead. <sup>a</sup> <sup>[v3](#fn-v3)</sup>

## Settings that modify behavior

- **Enable ORCID functionality** (per journal, or site-wide from Site
  Settings): the master switch; Rules 1–4.
- **Custom Redirect Base URL** (Site Settings, "ORCID" side tab; empty by
  default): with a value, every ORCID link returns the browser to an
  address starting with it instead of the site's own (Rule 2a).
- **ORCID API**: Public collects verified iDs only; Member also deposits
  (Rules 11–12), and the What-is-ORCID page says so (Rule 10a). The two
  Sandbox variants aim every sign-in and deposit at ORCID's test service
  instead of the real one. The links on the "What is ORCID?" page go to
  ORCID's real web site whatever is chosen.
- **Send e-mail to request ORCID authorization…**: the Rule 13 automatic
  emails; off by default.
- **City** plus the journal's country and "Online ISSN" (from the journal's
  masthead settings): all three required for review deposits (Rule 12).
- **ORCID request log**: logging verbosity only; no user-facing change.

## Cross-feature interactions

- **Profile — Identity tab** hosts the connect, authorize and delete controls
  (Rules 5–6). The tab itself and its other fields belong to the *User
  profile* feature.
- **Contributors list** (workflow and submission wizard) hosts the
  contributor ORCID field (Rule 8). The list's own
  mechanics belong to *Contributors & affiliations*.
- **Reviewers table** hosts "Send Review To ORCID" on a journal (Rule 12);
  a press's Reviewers table carries the same entry [A1](#a1). The
  table, its other row actions and its confirm-dialog chrome belong to
  [Reviewer assignment & management](U27-reviewer-assignment-and-management.md).
- **User invitations**: the accept wizard's "Verify ORCID iD" step and the
  send wizard's ORCID note are described in
  [User invitations](U06-user-invitations.md). They obey this spec's
  enablement rules.
- **Emails management**: the stored ORCID email templates are edited on the
  Emails settings screen (feature spec to come: *Emails management*). This
  spec owns the preprint server's gap there, [OPS2](#ops2).
- **Publishing**: publishing, or scheduling a journal article into a
  future issue, is the deposit trigger; publishing that issue sends the
  work again (Rule 11), and so do "Save" on a page of a published version
  and "Change File" on its galleys (Rule 11a). A
  contributor's unauthenticated iD, or the same iD on two contributors,
  does not stop the publication: the final publish window lists
  "Unauthenticated ORCiDs for contributors detected." or "Duplicate
  ORCiDs for contributors detected." among its warnings and still offers
  its button. The window and the publish action itself belong to
  [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
  (Rule 4). <sup>j</sup>
- **Site settings**: the site-wide "ORCID" tab is one of the Site Settings
  side tabs, on a site hosting one journal too (what else that page
  shows there: [Site settings](U60-site-settings.md), Rule 2). Its
  "Save", and a change left unsaved, follow that page's rules (its
  Rule 4).

## Canonical scenarios

Every scenario runs on a scratch journal with throwaway accounts, ORCID
enabled with sandbox credentials unless its Given says otherwise; no step
completes ORCID's own sign-in, and the iDs a scenario starts from are
seeded. The accounts, the mail catcher reads and the tooling recipe are in
the footnote. <sup>s</sup>

1. **Turn ORCID on for a journal**

   Given: a Journal Manager, signed in, on a scratch journal with ORCID not
   yet enabled. <sup>s</sup>

   - **The "ORCID" tab, credentials empty**: open Settings → Users & Roles,
     tab "ORCID". Tick "Enable ORCID functionality"; the API fields appear.
     Press "Save" with "Client ID" and "Client Secret" both empty: both must
     be filled in, so the save is refused and nothing is saved. The
     profile's Identity tab, in another browser tab, still shows no ORCID
     field at all (Rules 1, 4).
   - **The "ORCID" tab, credentials filled**: pick "Public Sandbox" and
     enter a placeholder Client ID, APP-TEST, and a placeholder Client
     Secret, test-secret. The save does not check them against ORCID. Save.
   - **The profile's Identity tab, in another browser tab**: an ORCID block
     with a "Create or Connect your ORCID iD" button has appeared.
   - **A City left unsaved**: back on the "ORCID" tab, type Vancouver in
     "City" and do not save. Open the "Roles" tab of Users & Roles and come
     back to "ORCID": "City" still reads Vancouver. Leave Users & Roles for
     Settings › Journal: no question is asked. Open the "ORCID" tab again:
     "City" is empty (Rule 1).
   - **Settings › Website › Plugins**: open it, tab "Installed Plugins":
     the list has no ORCID row. No app ships the old ORCID Profile plugin;
     the ORCID just switched on is the built-in integration (Rule 16).
   - **The box unticked, then ticked again**: on the "ORCID" tab, untick
     "Enable ORCID functionality" and save again: under the box the tab
     keeps the text that opens "Please configure the ORCID API access", and
     shows no other field. Tick it again and do not save: "ORCID API" reads
     "Public Sandbox" and "Client ID" reads APP-TEST, the values saved
     before (Rule 1).
   - **Control**: that last tick was not saved, so ORCID is off: open the
     Identity tab again: the ORCID block is gone, and the tab shows no
     ORCID field at all (Rule 4).

2. **The connect offer, and the About link that doesn't go there**

   Given: any signed-in user whose account holds no iD, on the profile's
   Identity tab of a scratch journal with ORCID enabled. <sup>s</sup>

   - **"Create or Connect your ORCID iD"**: press it. A small popup window
     opens on an ORCID sign-in address while the profile tab stays put.
     Close it.
   - **The "What is ORCID?" link beside the button**: press it: ⚠ [A4](#a4)
     the same popup opens instead of the What-is-ORCID page.
   - **Control**: the popup is a window of its own: the profile tab under it
     stays where it was, on the Identity tab's own address, and only the
     popup shows the ORCID sign-in address.

3. **Remove a connected iD from the profile**

   Given: a user whose account holds a verified iD (seeded), signed in, on
   the profile's Identity tab of a scratch journal with ORCID enabled; a
   second user of the same journal whose account holds an unauthenticated
   iD (seeded), in a browser of their own, signed in. <sup>s</sup>

   - **The Identity tab, verified iD**: shows the iD as a link with the solid
     ORCID icon and a "Delete" button; the connect button and the "What is
     ORCID?" link beside it are gone (Rule 5).
   - **The second user's Identity tab, unauthenticated iD**: shows the iD as
     a hollow-icon link suffixed "(unauthenticated)" and an "Authorize and
     Connect your ORCID iD" button with the "What is ORCID?" link beside it
     (Rules 5, 6a); ⚠ [A13](#a13) no "Delete" is offered.
   - **"Delete" while "Given Name" stands empty**: on the first user's tab,
     empty "Given Name" and do not save. Press "Delete", then "OK" in the
     window that opens: "This field is required." shows and the iD stays
     (Rule 6c). Type the name that was there back into "Given Name".
   - **"Delete"**: on the first user's tab, press Delete. A window titled
     "Confirm" asks "Are you sure you want to remove this ORCID?", with
     "OK" and "Cancel"; press "OK". The iD is gone (Rule 6c).
   - **Control**: the "Create or Connect your ORCID iD" button is back.

4. **Ask a contributor to verify**

   Given: a Journal Manager, signed in, on a scratch journal with a
   submission whose contributor has no iD; a second scratch journal on the
   Member Sandbox API with the same, its Journal Manager signed in as well;
   each journal with a principal contact of its own. <sup>s</sup>

   - **The contributor's ORCID iD field**: on the submission's Contributors
     list, edit a contributor who has no iD. The ORCID iD field shows
     "Request verification". Press it. The dialog asks "Would you like to
     send an email to this author requesting they verify their ORCID?";
     confirm. A saved contributor's email leaves at once; one still being
     added waits for the save (Rule 8).
   - **The field after the request**: on the open form, the field reads
     "ORCID Verification has been requested!", with a "Resend Verification
     Email" link beside it. Save, reopen the contributor: it reads the same
     (Rule 8).
   - **The contributor's mailbox**: holds the request email, subject line
     "Submission ORCID" on this public-API journal (Rule 14), with a
     personal authorization link (leading to ORCID's site) and the
     What-is-ORCID link, sent from the journal's principal contact (Rule 14).
     It opens "Dear {name}," with the contributor's name, reads "You have
     been listed as an author on a manuscript submission "{title}" to
     {journal name}." with the submission's title in quotes, and closes
     with the journal's email signature, by default "This is an automated
     message from {journal name}." (Rule 14a).
   - **"Resend Verification Email"**: with the first request email in the
     mailbox [A24](#a24), on the reopened contributor, press
     "Resend Verification Email". The dialog asks the same question;
     confirm. The contributor's mailbox now holds a second "Submission
     ORCID" request email (Rule 8).
   - **The member-API journal, the form closed without "Save"**: on the
     second journal, edit its contributor, type Kowalska in "Family Name"
     and request verification the same way. Press "Close" without saving:
     no question is asked. Edit the contributor again: the field still
     reads "ORCID Verification has been requested!", and "Family Name" is
     what it was before you typed Kowalska (Rule 8).
   - **The member-API contributor's mailbox**: holds the subject line
     "Requesting ORCID record access" instead, with the same two links,
     sent from that journal's principal contact (Rule 14). It greets the
     contributor by name the same way, reads "…on the
     manuscript submission "{title}" to {journal name}." with the
     submission's title in quotes, and closes with the same signature
     (Rule 14a).
   - **The member-API contributor, "Deny" at ORCID**: that contributor,
     signed out in a browser of their own, opens the address ORCID returns
     the browser to when "Deny" is pressed on its consent screen for this
     email's authorization link: the address in the "redirect_uri" part of
     the ORCID sign-in address the link opens (Rule 2a), with ORCID's
     answer for "Deny" added (the footnote gives both). The journal's
     "ORCID Authorization" page reads "You denied access to your ORCID
     record." (Rule 9). Opened a second time, the same address answers
     "Your ORCID iD could not be verified. The link is no longer valid.":
     the denial voided the link (Rules 6b, 9).
   - **The first of two emails**: the first journal's contributor, who was
     sent a second email by "Resend Verification Email", opens the "Deny"
     address of the first email's link, signed out in a browser of their
     own: "Your ORCID iD could not be verified. The link is no longer
     valid.": only the newest email's link works (Rules 8, 9).
   - **The second email, with ORCID turned off**: the first journal's
     Journal Manager opens Settings → Users & Roles, tab "ORCID", unticks
     "Enable ORCID functionality" and saves. The contributor opens the
     address ORCID returns the browser to when access is given for the
     second email's link (the footnote gives it): "Your ORCID iD could not
     be verified. The link is no longer valid." (Rule 9).
   - **The second email, with ORCID on again**: the Journal Manager ticks
     the box again and saves; the API and the credentials are the ones
     saved before (Rule 1). The contributor opens the "Deny" address of the
     second email's link: "You denied access to your ORCID record."
     (Rule 9), the positive control for the two refusals above.
   - **The What-is-ORCID link in each email**: open it: each journal's "What
     is ORCID?" page renders; only the member-API one's "How and why" says
     "publication metadata will automatically be pushed…" (Rule 10a).
   - **A contributor being added**: back on the first journal's
     Contributors list, press "Add Contributor" and fill in "Given Name"
     Nova, "Email address" a throwaway address of its own (the footnote
     names it), "Country" Canada. On the new form press "Request
     verification": the dialog now adds "The email will be sent once the
     author has been created."; confirm. The new address's mailbox holds
     nothing: the request is remembered and waits for the save (Rule 8).
   - **Control**: save the new contributor: the address's mailbox now holds
     the request email, the positive control for the empty read above
     (Rule 8).

5. **Remove a contributor's iD**

   Given: a Journal Manager, signed in, on a scratch journal with a
   submission whose contributor's iD is unauthenticated (seeded). <sup>s</sup>

   - **The contributor's ORCID iD field**: edit the contributor. The field
     shows the hollow ORCID icon, the iD as a link that ends
     "(unauthenticated)", the note "This ORCID has not been verified.
     Please remove this unverified ORCID and request verification from the
     user/author directly.", and "Delete".
   - **"Delete"**: type Kowalska in "Family Name" and do not save. Press
     "Delete" and confirm: the iD is gone at once, without "Save"
     (Rule 8a).
   - **"Close" without "Save"**: press "Close": no question is asked. Edit
     the contributor again: the iD is still gone, and "Family Name" is what
     it was before you typed Kowalska (Rules 8, 8a).
   - **Control**: the field offers "Request verification" again.

6. **The public ORCID pages by URL**

   Given: a visitor, signed out, on a scratch journal with ORCID enabled on
   the "Public Sandbox" API; a second scratch journal whose Journal Manager
   saved "Member Sandbox" under "ORCID API" on its "ORCID" tab (Settings →
   Users & Roles), then unticked "Enable ORCID functionality" and saved.
   <sup>s</sup>

   - **The "What is ORCID?" page**: type the first journal's
     `/orcid/about` address. The "What is ORCID?" page renders inside the
     journal's own header and footer; ⚠ [A15](#a15) its browser tab has no
     page name before the journal's.
   - **The "ORCID Authorization" page**: type the first journal's
     `/orcid/verify` address. The "ORCID Authorization" page answers "Your
     ORCID iD could not be verified. The link is no longer valid." and
     "Please contact the journal manager with your name, ORCID iD, and
     details of your submission." ⚠ [A8](#a8). A stale or truncated
     verification link gets this explanation, never an error page.
   - **The page of a journal that turned ORCID off**: type the second
     journal's `/orcid/about` address. Its "What is ORCID?" page renders,
     and its "How and why we collect ORCID iDs?" section says "publication
     metadata will automatically be pushed to your ORCID record": the
     section follows the API last saved, though ORCID is now off there
     (Rule 10a). The first journal's page, on "Public Sandbox", has no such
     sentence in that section.
   - **The "ORCID Authorization" page of the same journal**: type the
     second journal's `/orcid/verify` address: the page opens there too,
     with ORCID off, and answers with the same two sentences (Rules 4, 9).
   - **Control**: `/orcid/about`, typed the same way while signed out,
     rendered its page, so the "no longer valid" answer is `/orcid/verify`'s
     own, an explanation and never an error page.

7. **A journal with ORCID off collects no iD and keeps those it holds**

   Given: a visitor, and an Author and a Journal Manager signed in, on a
   scratch journal with ORCID disabled that holds a submission and a
   published article, each with a contributor holding a verified iD
   (seeded); on a journal or press the submission is in review (on a press,
   in the External Review), and a reviewer who holds a verified iD (seeded)
   is not assigned to it; a second scratch journal with ORCID enabled and
   its own Author, Journal Manager and submission, whose contributor has no
   iD. <sup>s</sup>

   - **The registration page**: has no ORCID block.
   - **A contributor form**: the Journal Manager edits the contributor
     holding the iD, on the submission's Contributors list: the form has
     no ORCID iD field (Rule 4).
   - **A contributor saved with ORCID off**: on the same form, type
     Kowalska in "Family Name" and press "Save": the form saves.
   - **The profile's Identity tab**: the Author's tab shows no ORCID field.
   - **The published article's page**: the visitor opens it: it still shows
     its contributor's iD (Rule 4).
   - **The "Add Reviewer" list** {OJS OMP}: the Journal Manager opens the
     submission in review and presses "Add Reviewer" on its Reviewers
     table: the list still shows the iD of the reviewer who is not
     assigned, with the solid ORCID icon (Rules 4, 15). Close the window
     without adding anyone.
   - **The site-level Register page**: the site's own Register page, reached
     from the site homepage that lists the journals, shows no ORCID block
     either, while the enabled journal's Register page offers "Create or
     Connect your ORCID iD" at the top of its form (Actors row 3).
   - **Registering without connecting**: on the enabled journal's Register
     page, fill in the form with a throwaway username and email (the
     footnote names them; the form's own fields belong to *Registration &
     account validation*) and press "Register" without pressing "Create or
     Connect your ORCID iD": the registration completes as any registration
     does (Rule 7).
   - **ORCID on again**: on the first journal, the Journal Manager
     opens Settings → Users & Roles, tab "ORCID", ticks "Enable ORCID
     functionality", picks "Public Sandbox" under "ORCID API", types
     APP-TEST in "Client ID" and test-secret in "Client Secret"
     (scenario 1's placeholders), and presses "Save": the tab shows
     "Saved". They edit the same contributor: "Family Name" reads Kowalska,
     and the ORCID iD field shows the iD as a link with the solid ORCID
     icon, and "Delete": the "Save" made while ORCID was off kept the iD
     (Rule 4).
   - **Control**: the second journal's Author and Journal Manager see the
     Rule 5 and Rule 8 controls: "Create or Connect your ORCID iD" on the
     Author's Identity tab, "Request verification" on its contributor's
     ORCID iD field.

App-specific:

8. **Accepting a submission asks the authors** {OJS OMP}

   Given: a Journal Manager, signed in, on a scratch journal with the ORCID
   email toggle on and two submissions in review (on a press, in the
   External Review), the second submitted by a contributor whose iD is
   verified (seeded); a second scratch journal with the toggle off and a
   submission in review. <sup>s</sup>

   - **Accept with the toggle on**: record "Accept Submission" on the first
     submission in review. Each contributor without a verified iD receives
     the Rule 14 request email, subject line "Submission ORCID" on this
     public-API journal (observe the mailbox).
   - **A contributor already verified**: record "Accept Submission" on the
     second submission: its verified contributor receives no request email
     (Rule 13); the first submission's email is the positive control.
   - **Control**: with the toggle off, accepting the second journal's
     submission sends its contributor no request email.

   On a preprint server this scenario does not run: its ORCID tab shows the
   same toggle, but the server has no accepting decision to trigger it
   [OPS1](#ops1).

9. **Send a review to ORCID** {OJS}

   Given: a Journal Manager, signed in, on a scratch journal configured with
   the Member Sandbox API, with a submission in review whose reviewer holds
   a verified iD (seeded) and whose second reviewer holds no iD. <sup>s</sup>

   - **The Reviewers table, before the review is complete**: open the row
     menu of the reviewer with the verified iD: "Send Review To ORCID" is
     offered ⚠ [A1](#a1) even before the review is complete. The API type
     gates only the background deposit, never the row action's presence
     (Rule 12).
   - **After the review is complete** (that reviewer has submitted their
     review): press "Send Review To ORCID". The dialog asks "Send this
     review to the reviewer's ORCID?"; confirm. The dialog closes with no
     message of any kind. The deposit itself happens in the background
     (Rule 12).
   - **Control**: the second reviewer's row menu, their account holding no
     iD, offers no "Send Review To ORCID": the row action's presence depends
     on the reviewer's verified iD alone (Rule 12).

10. **Where the Author can request verification** {OJS OMP OPS}

    Given: an Author, signed in, on a scratch journal with ORCID enabled,
    with two submitted submissions of their own and a third not yet
    submitted; on the first, the "Permissions" box of the Author's
    assignment is as it starts (ticked on a preprint server, unticked on a
    journal or press), on the second the other way round; the
    journal's Journal Manager, in a browser of their own, signed in. <sup>s</sup>

    - **The first submission's Contributors list**: open the submission
      from the author's dashboard. On a journal or press its Contributors
      list is read-only; no contributor can be opened for editing, so no
      ORCID iD field and no "Request verification" is reached (Actors
      row 5). On a preprint server the same list offers "Order", "Preview"
      and "Add Contributor", and the author's own row "Edit" and "Delete"
      (the preprint baseline: [Contributors & affiliations](U41-contributors-and-affiliations.md#ops1)):
      press "Edit"; the ORCID iD field offers "Request verification". Close
      the form without pressing it.
    - **The second submission's Contributors list, the "Permissions" box the
      other way round**: open it from the same dashboard. On a journal or
      press, with the box ticked, the author's own row offers "Edit": press
      it; the ORCID iD field offers "Request verification". Close the form
      without pressing it. On a preprint server, with the box unticked, the
      list offers "Preview" alone, so no ORCID iD field is reached (Actors
      row 5).
    - **The wizard's Contributors step**: open the unsubmitted submission
      from the dashboard; the submission wizard opens. Go on to its
      Contributors step and open the Author's own contributor for editing
      (the step's own controls belong to *Contributors & affiliations*): the
      ORCID iD field shows "Request verification". Press it. The dialog asks
      "Would you like to send an email to this author requesting they verify
      their ORCID?"; confirm: the field reads "ORCID Verification has been
      requested!" (Rule 8; Actors row 5).
    - **Control**: the Journal Manager opens the first submission's
      Contributors list and edits the same contributor: the ORCID iD field
      offers "Request verification" (Rule 8).

11. **A contributor or a reviewer verified under the public API is asked to re-authorize** {OJS OPS}

    Given: a Journal Manager, signed in, on a scratch journal on the
    "Public Sandbox" API with a principal contact of its own and two
    submissions not yet published, each by its own contributor holding
    an iD verified while the journal was on that API (seeded); on a
    journal, also an issue to publish into, the "City" of the "ORCID" tab,
    the journal's country and its "Online ISSN" filled in, and a third
    submission, in review, whose reviewer holds an iD verified the same way
    (seeded) and has submitted their review. <sup>s</sup>

    - **The "ORCID" tab**: open Settings → Users & Roles, tab "ORCID".
      Pick "Member Sandbox" under "ORCID API" and save: the journal now
      adds published articles to its contributors' ORCID records (Rule 11).
    - **Publishing**: publish the first submission, on a journal into its
      issue, on a preprint server by posting it (the publish steps belong
      to [Publish, schedule & versions](U49-publish-schedule-and-versions.md)).
    - **The first contributor's mailbox**: holds "Requesting updated ORCID
      record access", the request to re-authorize with the wider
      permission, since an iD verified under the public API holds no
      deposit permission (Rules 11, 14). It carries the personal
      authorization link and the What-is-ORCID link, and is sent from the
      journal's principal contact (Rule 14).
    - **The third submission, the review sent to ORCID** {OJS}: open the row
      menu of the reviewer on its Reviewers table and press "Send Review To
      ORCID". The dialog asks "Send this review to the reviewer's ORCID?";
      confirm (Rule 12).
    - **The reviewer's mailbox** {OJS}: holds "Requesting updated ORCID
      record access" too, since the reviewer's iD was verified under the
      public API (Rule 14b), with the same two links (Rule 14).
    - **The reviewer, "Deny" at ORCID** {OJS}: signed out, in a browser of
      their own, the reviewer opens the address ORCID returns the browser
      to when "Deny" is pressed for this email's link (the footnote gives
      it). The "ORCID Authorization" page includes "You denied access to
      your ORCID record." (Rule 14b). They then sign in and open their profile's Identity tab: it
      shows the iD as a link with the solid ORCID icon, and "Delete": the
      iD is kept, still verified (Rules 5, 14b).
    - **The reviewer's row after "Deny"** {OJS}: the Journal Manager reloads
      the third submission's review: the reviewer's row menu still offers
      "Send Review To ORCID" (Rule 14b).
    - **Control**: the second submission, neither published nor scheduled,
      has sent nothing: its contributor's mailbox holds no request email,
      since nothing is deposited before an article is published or
      scheduled (Rule 11). The first contributor's email is the positive
      control.

    A press deposits nothing [OMP1](#omp1), so this scenario does not run
    on a press.

12. **What an Assistant or a Section Editor may do with a contributor's iD** {OJS OMP OPS}

    Given: two Assistants and a Section Editor, each in a browser of their
    own, signed in, assigned to a submission on a scratch journal on the
    "Public Sandbox" API, the first Assistant's assignment with the
    "Permissions" box, the second Assistant's and the Section Editor's
    without; the submission's two contributors are one without an iD and
    one with an unauthenticated iD (seeded). <sup>s</sup>

    - **The first Assistant, the contributor without an iD**: on the
      submission's Contributors list, edit the contributor who has no iD.
      The ORCID iD field shows "Request verification" (Actors row 5). Press
      it. The dialog asks "Would you like to send an email to this author
      requesting they verify their ORCID?"; confirm.
    - **That contributor's mailbox**: holds the request email, subject line
      "Submission ORCID" on this public-API journal, with a personal
      authorization link (Rules 8, 14). The field itself reads "ORCID
      Verification has been requested!" even when the request is refused
      [A5](#a5), so the mailbox is where the request shows.
    - **The first Assistant, the contributor with the unauthenticated iD**:
      edit the other contributor. The field shows the hollow ORCID icon,
      the iD as a link that ends "(unauthenticated)", the note "This ORCID
      has not been verified. Please remove this unverified ORCID and
      request verification from the user/author directly." and "Delete"
      (Actors row 6). Press "Delete" and confirm. Reload the page and edit
      the same contributor again: the field offers "Request verification",
      the iD gone (Rule 8a).
    - **The Section Editor, without the "Permissions" box**: opens the same
      submission's Contributors list: it offers "Preview" alone. Neither
      contributor offers "Edit", so there is no ORCID iD field to request a
      verification or delete an iD on (Actors rows 5 and 6).
    - **Control**: the second Assistant, whose assignment has no
      "Permissions" box either, opens the same submission's Contributors
      list: neither contributor offers "Edit", so no ORCID iD field is
      reached (Actors row 5). The first Assistant's list, with "Edit" on
      both, is the positive control.

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - a Site Administrator on the journal's ORCID tab (Actors row 1; scenario 1's Journal Manager sees the same tab)
  - a Site Administrator, or a Section Editor whose assignment has the "Permissions" box, requesting verification (Actors row 5; scenario 4's button)
  - "Delete" pressed on a contributor's verified iD (Rule 8a; scenario 5's unauthenticated one, and scenario 7 shows the button)
  - "Request verification" and "Delete" on the Contributors list of each role with the "Permissions" box (Actors rows 5 and 6; scenario 12's first Assistant)
  - a public-API journal offering "Send Review To ORCID" too (Rule 12; scenario 9's row action, the API type gating only the deposit)
  - Skip Review also triggering the emails (Rule 13; scenario 8's Accept)
  - each "ORCID API" choice aiming the sign-in popup at ORCID's real or test service (Fields "ORCID API"; Settings): a variant no scenario takes; scenario 2 opens the popup on the "Public Sandbox" choice
  - "Deny" pressed after the journal turned ORCID off (Rule 9; scenario 4's "Deny", the same answer with ORCID on)
  - the ORCID iD field whatever is chosen under "Contributor's role" (Fields, contributor's ORCID iD field; scenario 4's form)
- **Register carries it**:
  - A5 (a refused request or delete shown as done in the field; Rule 8)
  - A1 (a press's Site Administrator and Press Manager offered "Send Review To ORCID"; Actors row 8)
  - A4 ("What is ORCID?" beside the button opening the popup; Rule 6a; scenario 2 marks it)
  - A3 (the registration sign-in filling the form, the iD landing unauthenticated; Rule 7)
  - A8 (the failure line saying "journal manager" on presses and preprint servers; Rule 9; scenario 6 marks it)
  - A1 (the action offered before the review is complete; Rule 12; scenario 9 marks it)
  - {OJS OMP} A1 (the action still offered with ORCID off, where "OK" deposits nothing; Rules 4, 12)
  - A6 (the toggle's label misdescribing when it fires; Rule 13)
  - OPS2 (the preprint server's Emails screen lacking the three ORCID rows; Rule 14)
  - OPS1 (a preprint server's ORCID tab showing the author-email toggle, with no accepting decision to trigger it; Rule 13; scenario 8's preprint-server sentence)
  - A11 (the French interface: both ORCID tabs named after the old plugin; Rule 17)
  - A13 (no "Delete" for the owner's unauthenticated iD on the Identity tab; Actors row 4, Rule 6c; scenario 3 marks it)
  - A14 (the re-authorization email's link ending on a blank page, for a reviewer after a "Deny"; Rules 11, 14b)
  - A15 (the "ORCID Authorization" and "What is ORCID?" pages' browser tabs showing no page name; Rules 9, 10; scenario 6 marks it)
  - A28 (the "What is ORCID?" address typed at the site level showing a blank page; Rule 10)
  - A31 (the "ORCID Authorization" address typed at the site level showing a blank page; Rule 9)
  - A29 (the "What is ORCID?" page's iD icon loaded from ORCID's web site, broken where it cannot be reached; Rule 10b)
  - A30 (a press's and a preprint server's "What is ORCID?" page saying "article page"; Rule 10b)
  - A16 (the "All" log level writing informational entries in place of errors; Fields, Side effects)
  - A17 ("Save" on the locked tab switching the journal's own ORCID on; Rule 3)
  - A18 (the popup left blank when the journal's server cannot reach ORCID or ORCID fails, and on the registration page also when ORCID refuses the journal's credentials or the visitor's record, or the visitor presses "Deny"; Rules 5, 7)
  - A19 ("Delete" on the Identity tab, or a completed ORCID sign-in, discarding unsaved changes; Rules 5, 6c)
  - A20 (a contributor's unauthenticated iD deleted with a token cancellation sent to ORCID; Rule 8a)
  - A21 ("updateded permissions" in the re-authorization email; Rule 14)
  - A22 (the landing for a published article saying nothing of the deposit; Side effects)
  - A24 ("Resend Verification Email" pressed while the first request email still waits to go out sending nothing; Rule 8)
  - A25 ("Request verification" offered for a person stored without an email, which sends nothing and says nothing; Rules 8b, 13)
  - A32 (a Section Editor or an Assistant offered "Send Review To ORCID" and refused; Actors row 8, Rule 12)
  - A33 ("Deny" in the profile's popup blamed on the ORCID credentials; Rule 6b)
  - A34 (the registration sign-in replacing and emptying what the visitor typed; Rule 7)
  - A35 (a visitor who connected ORCID asked to connect again after a mistake on the registration form; Rule 7)
  - A36 (a contributor's corrected name or email undone by a waiting verification email; Rule 8)
  - A37 (a removed contributor emailed three times by a waiting request; Rule 8)
  - A38 (a permission withdrawn at ORCID going unnoticed; Rule 11)
  - OJS1 (a review deposit failing in the background on a journal with no country; Rule 12)
  - OJS3 (a journal with no "Online ISSN" sending an empty review entry; Rule 12)
  - OMP2 (a press's "Accept Submission" in the Internal Review sending no request; Rule 13)
- **No seed**:
  - the Site Administrator enabling ORCID site-wide (Actors row 2, Rule 2): Site Settings → ORCID is one setting shared by every test running at once, so it stays off
  - the journal tab's switch, API type and credentials locked under the site-wide configuration, and its own values back once the box is unticked (Rule 3): the same site-wide setting
  - a "Custom Redirect Base URL" saved, refused or emptied, and the ORCID links starting with it (Fields; Rule 2a): the same site-wide setting
  - the "ORCID" side tab on an install hosting one journal (Rule 2): the test installs always host several journals
  - the sign-in completion storing the verified iD, also in place of a different unauthenticated one, and reloading the tab (Rule 5): ORCID's own sign-in cannot complete on the test installs, so verified iDs are seeded instead
  - a sign-in ORCID refuses for wrong credentials closing the popup with the "ORCID authorization failed:" notice (Rule 6d): the same sign-in
  - the emailed link completing verification, signed out (Actors row 7, Rule 9): the same sign-in
  - the emailed link being single-use, a used link answering "An ORCID iD was already stored for this submission." (Actors row 7, Rule 9): the same sign-in
  - any other link for a contributor whose iD is already verified answering "An ORCID iD was already stored for this submission." (Rule 9): the same sign-in, since only a contributor without a verified iD is offered "Request verification" or sent the Accept email (Fields, contributor's ORCID iD field; Rule 13)
  - a contributor who denies access at ORCID from the emailed link keeping an iD they already held, still unauthenticated on their ORCID iD field (Rule 6b): the same sign-in, the denial being pressed on ORCID's consent screen
  - the success landing returning to the front page after ten seconds, and its iD replacing a different unauthenticated one (Rule 9): the same sign-in
  - {OJS} a reviewer's "Authorize" on the re-authorization link, and their review then sent (Rule 14b): the same sign-in
  - {OJS} "OK" on the row of a reviewer who pressed "Deny" on that link sending nothing (Rule 14b): a deposit, sent or not, shows on no screen
  - the landing after an emailed authorization on a member-API journal adding "The submission will be added to your ORCID record during publication." for an article not yet published, and no deposit line on a public-API journal (Side effects): the same sign-in
  - publishing on the member API, or scheduling a journal article into a future issue, sending a work to each contributor with a verified iD and a live permission, and none for the others (Rule 11): the deposit shows only in the background job queue, which the screens do not show, and its arrival needs a stand-in for ORCID's service that the suites lack
  - works updated in place on later publishes (Rule 11): the same deposit. The app does remember a deposited work (the identifier ORCID's first answer gives it is stored with the contributor, and the next deposit updates that work); what the suites lack is the stand-in for ORCID's work service
  - {OJS OPS} "Save" on a page of a published version, and "Change File" on its galley, sending the work again, and {OJS} "Publish Issue" doing so for the articles scheduled in it (Rules 11, 11a): the same job queue
  - {OJS OPS} one publish sending the work, and on a journal each completed review, twice, and once from a command-line worker (Rules 11b, 11c): the same job queue
  - {OJS OPS} a contributor's expired permission getting no work, and a cancellation sent instead (Rule 11; Side effects): the same job queue
  - presses sending no works on publication, OMP1 (Rule 11): the same job queue
  - publishing sending the article's completed reviews (Rule 12): the same job queue
  - a review deposit skipped without a City, and a second press updating the entry already sent (Settings; Rule 12): the same job queue
  - removing an iD sending ORCID a token cancellation (Side effects): the same job queue
  - the ORCID request log under "Errors" writing the feature's errors, and a command-line run writing errors alone at either level (Side effects): the application log is not a screen, and the suites do not read it
  - a verified contributor whose permission has lapsed being asked again on Accept (Rule 13): the scenario API seeds only a live permission
  - a customized request email keeping the journal's wording through an upgrade (Rule 14a): the test installs are never upgraded
- **Owned by another feature**:
  - the invitation wizard's "Verify ORCID iD" step, present only while ORCID is enabled (Rule 15; *User invitations*)
  - the reviewer-suggestion form's plain "ORCID iD" box, there only while ORCID is on (Rule 15; *Reviewer suggestions*)
  - the "Add Reviewer" list's verified and unauthenticated icons (Rule 15; *Reviewer assignment & management*)
  - an unauthenticated or duplicate iD listed as a warning in the final publish window, the publication still published (Cross-feature interactions; *Publish, schedule & versions*, Rule 4)
  - the "ORCID" side tab listed among the Site Settings side tabs of a site hosting several journals (Rule 2; *Site settings*, scenario 1)
  - the site tab's "Save" and a change left unsaved (Cross-feature interactions; *Site settings*, Rule 4)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-07; additions
2026-08-29, 2026-09-28, 2026-10-05, 2026-10-16, 2026-10-26, 2026-11-30, 2026-12-01 and 2026-12-24), unreviewed unless an entry notes otherwise; the team settles
them on spec review. The summary is sorted 🐞 → ❓ → ✅ and the entries below
are the source; badges, Impact and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | "Send Review To ORCID" is offered before the review is complete, and confirms in silence | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A4](#a4) | "What is ORCID?" beside the ORCID button opens ORCID's sign-in instead of the explanation page | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A5](#a5) | A contributor's ORCID iD field shows a refused verification request as sent, and a refused delete as done | 🐞 | medium | issues (claude), 2026-11-27 — re-verified |
| [A8](#a8) | A press's or preprint server's ORCID verification failure page says to contact "the journal manager" | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A11](#a11) | In 32 interface languages, both ORCID settings tabs carry the name of the retired ORCID Profile plugin | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A14](#a14) | A contributor following the "Requesting updated ORCID record access" link gets a blank page and cannot allow deposits on their own | 🐞 | medium · crash: server | issues (claude), 2026-12-28 — re-verified |
| [A15](#a15) | The "ORCID Authorization" and "What is ORCID?" pages' browser tabs show only "\| {journal name}" | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A16](#a16) | "All" under "ORCID request log" writes the feature's informational entries in place of its errors | 🐞 | invisible | — |
| [A17](#a17) | Saving a journal's locked ORCID tab leaves ORCID on, with no Client ID, after the site-wide ORCID switch is turned off | 🐞 | medium | issues (claude), 2026-10-19 — re-verified |
| [A18](#a18) | The ORCID sign-in popup stays open on a blank page, saying nothing, when ORCID cannot be reached or fails | 🐞 | medium · crash: both | issues (claude), 2026-12-28 — re-verified |
| [A21](#a21) | The "Requesting updated ORCID record access" email asks contributors for "updateded permissions" | 🐞 | low | issues (claude), 2026-10-19 — re-verified |
| [A22](#a22) | The ORCID authorization page never tells a contributor their published work is going to their record | 🐞 | low | issues (claude), 2026-10-19 — re-verified |
| [A25](#a25) | "Request verification" for a contributor without an email sends nothing, and nobody is told | 🐞 | medium | issues (claude), 2026-11-27 — re-verified |
| [A28](#a28) | A visitor typing the site-level "What is ORCID?" address gets a blank page | 🐞 | low · crash: server | issues (claude), 2026-12-01 — re-verified |
| [A29](#a29) | The "What is ORCID?" page loads its ORCID iD icon from ORCID's web site, and shows a broken image where that site cannot be reached | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A31](#a31) | Anyone typing the site-level "ORCID Authorization" address gets a blank page | 🐞 | low · crash: server | issues (claude), 2026-12-01 — re-verified |
| [A32](#a32) | A Section Editor or an Assistant is offered "Send Review To ORCID" and refused with "An unexpected error has occurred." | 🐞 | user-visible | — |
| [A33](#a33) | A user who presses "Deny" in the profile's ORCID popup is told that the ORCID credentials may be incorrect | 🐞 | minor | — |
| [A35](#a35) | After a mistake on the registration form, a visitor who connected ORCID is asked to connect again | 🐞 | minor | — |
| [A36](#a36) | Contributor's corrected name and email are undone when a waiting ORCID verification email goes out | 🐞 | medium · crash: server | issues (claude), 2026-12-28 — re-verified |
| [A37](#a37) | A contributor removed while their verification email waits is emailed all the same, three times | 🐞 | medium · crash: server | issues (claude), 2026-12-28 — re-verified |
| [A38](#a38) | A permission withdrawn at ORCID goes unnoticed: each publish and "Save" sends the work again and adds failed jobs | 🐞 | invisible · crash: server | — |
| [OJS1](#ojs1) | A review sent to ORCID by a journal with no country fails in the background instead of being skipped | 🐞 | low · crash: server | issues (claude), 2026-10-19 — re-verified |
| [OPS2](#ops2) | The ORCID request emails have no rows on the preprint server's Emails screen | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | An iD connected while registering lands on the account unverified | ❓ | minor | — |
| [A6](#a6) | The author-email toggle's label misdescribes when it fires | ❓ | minor | — |
| [A13](#a13) | A user whose own iD is unauthenticated is offered no "Delete" on the profile's Identity tab | ❓ | minor | — |
| [A19](#a19) | "Delete" beside a verified iD, and a completed ORCID sign-in, discard the Identity tab's unsaved changes without asking | ❓ | minor | — |
| [A20](#a20) | Deleting a contributor's unauthenticated iD asks ORCID to cancel a token it never had | ❓ | latent | — |
| [A24](#a24) | "Resend Verification Email" sends nothing while the first request email still waits to go out | ❓ | latent | — |
| [A30](#a30) | A press's and a preprint server's "What is ORCID?" page says the iD icon shows "on the article page" | ❓ | minor | — |
| [A34](#a34) | Connecting ORCID while registering replaces what the visitor typed, and empties boxes | ❓ | minor | — |
| [OJS3](#ojs3) | A journal with no "Online ISSN" sends ORCID an empty review entry | ❓ | invisible | — |
| [OMP2](#omp2) | A press's "Accept Submission" in the Internal Review asks no contributor for their ORCID iD | ❓ | user-visible | — |
| [OPS1](#ops1) | The author-email toggle exists on a preprint server that can never trigger it | ❓ | latent | — |
| [OMP1](#omp1) | A press requests and verifies iDs but deposits no works | ✅ | user-visible | — |

### All apps

<a id="a1"></a>
**A1 — Send Review To ORCID ignores review completion, and answers with silence** · 🐞 · medium.
The Reviewers table offers "Send Review To ORCID" on any row whose reviewer
holds a verified iD, whatever the state of the review: the completion
condition the action was given never evaluates to false. Confirming it
then answers with silence. A Site Administrator or Journal Manager who
presses it on a completed review and answers "OK" sees the question close
and nothing else, though in several setups nothing is sent: a press sends
no reviews to ORCID by design, and a journal sends nothing when ORCID is
turned off, its ORCID settings use the public API or lack a City, or the
journal has no country. Only a journal on the member API with both set
queues the review ([OJS3](#ojs3) says what it sends without an "Online
ISSN"), or first emails the reviewer a request for permission, also
without a word to the person who pressed it (Rule 12). A Section Editor
or an Assistant is refused instead ([A32](#a32)).
Basis: probe, 2026-12-24. <sup>[f-a1](#fn-a1)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 corrects who meets the silence and lengthens the list of setups that send nothing: an assigned Section Editor or Assistant is refused with an "Error" window (`PKPReviewController::getRouteGroupMiddleware()` leaves out the roles the route of `sendToOrcid()` names, entry A32), where both reports speak of "editors" whose "OK" closes with no message; and `OrcidReview::build()` sends an empty entry when the journal has no "Online ISSN" (entry OJS3), a condition the proposed `OrcidManager::canDepositReviews()` does not hold (2026-12-24)

<a id="a3"></a>
**A3 — Registration-connected iD arrives unverified** · ❓ · minor.
A visitor who connects their ORCID iD while registering, by signing in at
ORCID from the registration page's popup, gets an account that holds the iD
as **unauthenticated**. The profile then shows the hollow icon, the
"(unauthenticated)" suffix and an "Authorize and Connect your ORCID iD"
button asking them to do it again. The sign-in they already completed
granted this install a token that is simply not kept.
Question: should the registration connect count as verification?
Lean: yes. Asking the same person to authorize twice reads as a gap, not a
choice.
Basis: probe, 2026-12-24. <sup>[f-a3](#fn-a3)</sup>

<a id="a4"></a>
**A4 — "What is ORCID?" beside the ORCID button opens ORCID's sign-in instead of the explanation page** · 🐞 · low.
On a journal, press or preprint server with ORCID turned on, a user who
presses "What is ORCID?" beside the "Create or Connect your ORCID iD"
button gets ORCID's sign-in window, the same as the button, instead of
the site's "What is ORCID?" page. This happens on the profile's Identity
tab and at the top of the registration form. The window opens over the
page: the profile, or the registration form with whatever the visitor
has typed, stays as it was behind it, and the user can close the window
and carry on. Nothing typed is lost.
Basis: probe, 2026-12-24. <sup>[f-a4](#fn-a4)</sup>

<a id="a5"></a>
**A5 — A contributor's ORCID iD field shows a refused verification request as sent, and a refused delete as done** · 🐞 · medium.
When the server refuses a contributor's "Request verification" or
"Delete" under "ORCID iD", the field changes as if the action had
worked: it reads "ORCID Verification has been requested!" with "Resend
Verification Email", or the iD disappears. Nothing is sent or removed;
the field is wrong until the form is opened again.

Every refusal opens a window titled "Error" saying why the action was
refused or that the form could not be submitted, while the field behind
it contradicts it. Anyone who may edit the contributor (an editor, an
Assistant allowed to edit, an author) meets one when something changes
between opening the form and pressing the button: they signed out in
another tab, their session ran out after days without use, ORCID was
turned off, they lost the right to edit, or the contributor was removed.
(Rule 8)
Basis: probe, 2026-12-24. <sup>[f-a5](#fn-a5)</sup> <sup>[v10](#fn-v10)</sup>

<a id="a6"></a>
**A6 — The email toggle's label misdescribes its trigger** · ❓ · minor.
The setting reads "Send e-mail to request ORCID authorization from authors
when an article is accepted ie. sent to copy editing". The emails actually
fire when "Accept Submission" in the review **or "Accept and Skip Review"**
is recorded, and the second is not mentioned; on a press one accepting
decision sends none ([OMP2](#omp2)). The grammar ("ie.") is also off. Elsewhere the same setting
is described as acting "on publication", which it does not.
Question: which wording is the intended contract?
Lean: keep the accept-time behavior, fix the label.
Basis: probe + code, 2026-12-24. <sup>[f-a6](#fn-a6)</sup>

<a id="a8"></a>
**A8 — A press's or preprint server's ORCID verification failure page says to contact "the journal manager"** · 🐞 · low.
When a contributor's ORCID verification fails on a press or a preprint
server (a used or stale link, a refusal at ORCID, an iD already stored),
the "ORCID Authorization" page closes with "Please contact the journal
manager with your name, ORCID iD, and details of your submission." A
press has a press manager and a preprint server a preprint server
manager; there is no journal. The fix is one English sentence. 36 other
languages translate it, nearly all naming a journal's or publication's
manager, administrator or editor; their translators would update them
afterwards.
Basis: probe, 2026-12-24. <sup>[f-a8](#fn-a8)</sup>
Report: refresh owed — the drive of 2026-12-24 counted 36 other languages with the sentence `orcid.failure.contact` in lib/pkp's `locale/*/user.po`, on `stable-3_5_0` and on `main`, where the report's Summary and Evidence say ten; nearly all name a journal's or publication's manager, administrator or editor (2026-12-24)

<a id="a11"></a>
**A11 — In 32 interface languages, both ORCID settings tabs carry the name of the retired ORCID Profile plugin** · 🐞 · low.
A site administrator or manager working in French (Canada), German,
Spanish, Italian, Portuguese (Portugal and Brazil), Russian or one of 25
other languages finds the two ORCID settings tabs named after the ORCID
Profile plugin, as if the settings belonged to a plugin, though the
built-in ORCID feature replaced it in 3.5. The tabs are the site's,
under Administration › Site Settings, and each journal's, press's or
preprint server's, under Settings › Users & Roles. French (Canada) reads
"Plugiciel de profil ORCID", German "ORCID-Plugin", Spanish "Módulo de
perfil ORCID"; English and French (France) read "ORCID". Evidence lists
every language.
The English text changed to "ORCID" when the feature was built in, but
the translations were not marked for review. The fix is a developer's,
not the translators': setting "ORCID" in each affected language's file
in pkp-lib, one pull request on each of `stable-3_5_0` and `main`.
(Rules 16, 17)
Basis: probe, 2026-12-24. <sup>[f-a11](#fn-a11)</sup>

<a id="a13"></a>
**A13 — An unauthenticated iD cannot be removed from its owner's profile** · ❓ · minor.
On the profile's Identity tab a verified iD has a "Delete" button, but an
unauthenticated one has none (Rules 5, 6c). A user whose account holds an
iD they never verified, one imported or one connected while registering
([A3](#a3)), cannot remove it themselves: the tab's only button for it,
"Authorize and Connect your ORCID iD", opens ORCID's sign-in. The
contributor's ORCID iD field differs: it offers "Delete" for an
unauthenticated iD and its note asks for that iD to be removed (Fields &
validation).
Question: should the owner of an unauthenticated iD be able to remove it
from their profile?
Lean: yes. The iD is unverified data on their own account, and the
contributor field already allows the same removal.
Basis: probe, 2026-12-24. <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — A contributor following the "Requesting updated ORCID record access" link gets a blank page and cannot allow deposits on their own** · 🐞 · medium · crash: server.
A journal that moves from ORCID's public API to its member API needs wider
permission from contributors who verified their iD before the move. When
such a contributor's article is published, the journal emails them
"Requesting updated ORCID record access", with a link to ORCID's sign-in.
When ORCID sends them back to the journal, the app fails on the server and
the browser shows a blank page, whether they pressed "Authorize" or "Deny".

Nothing is stored, so the article never reaches their ORCID record, and
every later click on the link fails the same way. The contributor cannot get
past it alone; a journal manager can, one contributor at a time. The fix
touches two shared classes. With it in, "Authorize" stores the wider
permission and sends the article.

On a journal, a reviewer in the same position gets this email when their
review is confirmed or sent to ORCID, and when the article is published. The
link in the newest email works. The link of an older email, or one opened
again after "Deny", ends on the same blank page. (Rules 11, 14b)
Basis: probe, 2026-12-28. <sup>[f-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — The "ORCID Authorization" and "What is ORCID?" pages' browser tabs show only "| {journal name}"** · 🐞 · low.
A journal's public pages name themselves in the browser tab before the
journal's name, as "About the Journal | Journal of Public Knowledge"
does. The "ORCID Authorization" and "What is ORCID?" pages do not, signed
in or out: their tabs read "| Journal of Public Knowledge" ("| Public
Knowledge Press" on a press, "| Public Knowledge Preprint Server" on a
preprint server), though each page's heading shows its name.
ORCID sends the contributor back to "ORCID Authorization" after they
answer an authorization request, and the ORCID emails link "What is
ORCID?". Both pages open by their address on every install, whether or
not the journal has ORCID turned on, but nothing links to them until it
does.
The fix is a page title for each, the way the other public pages already
pass theirs. (Rules 9, 10)
Basis: probe, 2026-12-24. <sup>[f-a15](#fn-a15)</sup> <sup>[v5](#fn-v5)</sup>

<a id="a16"></a>
**A16 — "All" under "ORCID request log" writes the feature's informational entries in place of its errors** · 🐞 · invisible.
The journal's ORCID tab offers "Errors" (the default) and "All" under
"ORCID request log", described "Select the amount of logging output
written by the ORCID feature". Technical staff who choose "All" to see
more get less: the feature's errors from screens and pages, such as a
verification link that matches no contributor, are no longer written to
its log (`orcid.log` in the server's files folder), and only its
informational entries are written instead. Deposits and token
cancellations run from the command line (a worker, or scheduled tasks
started by the server's cron) write no informational entries at either
level. (Fields; Side effects)
Basis: probe, 2026-12-24. <sup>[f-a16](#fn-a16)</sup> <sup>[v3](#fn-v3)</sup>
Report: paused — written and read 2026-10-19, held for the maintainer's call before it is published (2026-10-19)

<a id="a17"></a>
**A17 — Saving a journal's locked ORCID tab leaves ORCID on, with no Client ID, after the site-wide ORCID switch is turned off** · 🐞 · medium.
While the Site Administrator's site-wide ORCID switch ("Enable ORCID
functionality site-wide") is on, each journal's ORCID tab shows the
journal's own "Enable ORCID functionality" box ticked and locked. A
Journal Manager who presses "Save" on that tab, to change one of the
fields it leaves editable ("City", the email option or the log level),
also stores the locked box as the journal's own setting, ticked. When
the site-wide switch is turned off again, a journal that had ORCID off
keeps it on, with no Client ID. Its Identity tab and Register page offer
"Create or Connect your ORCID iD", and "Request verification" on a
contributor emails the author an ORCID link. Both open ORCID's sign-in
with an empty client ID, which names no journal to connect an iD to.
Its ORCID tab then refuses every "Save" with "This field is required."
under "Client ID" and "Client Secret" while the box is ticked.
Nobody is told. Nothing stored is lost, and a journal that had its own
ORCID on keeps it as it was. (Rule 3)
Basis: probe, 2026-12-24. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — The ORCID sign-in popup stays open on a blank page, saying nothing, when ORCID cannot be reached or fails** · 🐞 · medium · crash: both.
After signing in at ORCID in a popup, a user is sent back to the journal,
whose server then asks ORCID for their iD. This happens on the profile
("Create or Connect your ORCID iD"), on a journal's registration page and at
"Verify ORCID iD" while accepting an invitation. If the server cannot reach
ORCID, or gets a failure for an answer, the app fails: the popup stays open
on a blank page, the page under it says nothing, and nothing is stored.

The registration page has a second fault, with ORCID up and working. When
ORCID refuses the journal's credentials, when the visitor presses "Deny", or
when ORCID refuses to give their record, the popup's script fails in the
browser and the popup stays blank. In the first two cases the profile and
the invitation close the popup and show "ORCID authorization failed:" with a
reason.

Only a journal, press or server with ORCID switched on is affected. The
proposed fix covers both faults. (Rules 5, 7)
Basis: probe, 2026-12-28. <sup>[f-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — "Delete" beside a verified iD, and a completed ORCID sign-in, discard the Identity tab's unsaved changes without asking** · ❓ · minor.
On the profile's Identity tab, a user who types a change into another
box, such as "Given Name", and then presses "Delete" beside their
verified iD and "OK" loses the typed change: the iD is removed and the
tab shows the stored name again, with no question. Completing ORCID's
sign-in from "Create or Connect your ORCID iD" loses it the same way: the
tab comes back with the new iD and the stored name. Pressing another
profile tab with the same unsaved change first asks "The data on this
form has changed. Do you wish to continue without saving?". (Rules 5, 6c)
Question: should "Delete" and the ORCID sign-in keep, save or warn about
unsaved edits to the tab's other boxes?
Lean: warn, as switching profile tabs already does.
Basis: probe, 2026-12-24. <sup>[f-a19](#fn-a19)</sup>

<a id="a20"></a>
**A20 — Deleting a contributor's unauthenticated iD asks ORCID to cancel a token it never had** · ❓ · latent.
"Delete" beside a contributor's unauthenticated iD queues the same
background request to ORCID to cancel the contributor's access token as
for a verified iD, though an unauthenticated iD holds no token: the
request goes to ORCID with none. Nothing shows on screen. (Rule 8a)
Question: is the request intended for an iD that holds no token?
Lean: no, a harmless omission; the request can be skipped when there is
no token.
Basis: probe, 2026-12-24. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — The "Requesting updated ORCID record access" email asks contributors for "updateded permissions"** · 🐞 · low.
When a journal or preprint server needs a wider ORCID permission from a
contributor, it emails them "Requesting updated ORCID record access".
The email reads "You have previously authorized {journal name} to list
your ORCID id on the site, and we require updateded permissions to add
your contribution to your ORCID profile." A corrected text in a new
release reaches new installs only: each journal already running keeps
its stored copy of the email until its manager corrects the word in the
template under Settings › Workflow › Emails. A preprint server does not
list the email there, so it cannot. The email is sent to contributors
who verified their iD while the journal or server used ORCID's public
API, once the journal or server has switched to the member API and one
of their works is published. A press never sends it ([OMP1](#omp1)).
(Rule 14)
Basis: probe, 2026-12-24. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — The ORCID authorization page never tells a contributor their published work is going to their record** · 🐞 · low.
On a member-API journal, a contributor who completes the emailed
authorization for an article already published sees only that their iD
is verified. The article is queued for their ORCID record in the
background, and the page says nothing about it. For an article not yet
published the same page adds "The submission will be added to your ORCID
record during publication." The page holds a line for the published
case, "The submission has been added to your ORCID record.", which never
shows. Up to 3.4, when ORCID came as the ORCID Profile plugin, the same
page showed that line for a published article (read in the plugin's
code). The deposit still goes out, so nothing is lost: the contributor
is only not told. (Side effects)
Basis: probe, 2026-12-24. <sup>[f-a22](#fn-a22)</sup>

<a id="a24"></a>
**A24 — "Resend Verification Email" sends nothing while the first request email still waits to go out** · ❓ · latent.
The verification request email goes out from the install's background
job queue. Out of the box that queue is worked at the end of each page
request, so the first email has left before anyone can press again. On
an install that works the queue on a schedule instead, as PKP advises
for busy sites, an editor who presses "Resend Verification Email" before
the queue next runs gets the same question, confirms, and sees the field
still read "ORCID Verification has been requested!", but no second
email is sent: the contributor receives the first one alone when the
queue runs, and nothing tells the editor. A resend pressed after the
first email has left sends a second one. (Rule 8)
Question: should a resend pressed while the first email still waits
send a second email, or tell the editor the first is still on its way?
Lean: one email is enough, since the first still arrives with a working
link; a note that the request is still waiting would spare the editor
a resend that does nothing.
Basis: probe, 2026-12-24. <sup>[f-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — "Request verification" for a contributor without an email sends nothing, and nobody is told** · 🐞 · medium.
A contributor stored without an email (the form refuses to save one, so
it got into the submission some other way) is still offered "Request
verification" on their ORCID iD field. Pressing it and answering "Yes"
is accepted: the field reads "ORCID Verification has been requested!"
with "Resend Verification Email", and still does when the form is opened
again. The email then fails in the background. Accepting the submission
with the email toggle on (Rule 13) sends that contributor nothing
either, and fails the same way.
Nobody is emailed, and the editor is not told that the contributor needs
an email. Only the Site Administrator's Administration › "View Failed
Jobs" gains an entry for each attempt. (Rules 8b, 13)
Basis: probe, 2026-12-24. <sup>[f-a25](#fn-a25)</sup> <sup>[v4](#fn-v4)</sup>

<a id="a28"></a>
**A28 — A visitor typing the site-level "What is ORCID?" address gets a blank page** · 🐞 · low · crash: server.
A visitor who opens the site-level "What is ORCID?" address,
`/index.php/index/en/orcid/about` (`index` in place of a journal's
path), gets a blank page with no header, footer or message, because the
app fails on the server.
Only someone who types or edits the address meets it, and the journal's
own address shows the page.
It happens only while "Enable ORCID functionality site-wide" is
unticked in Administration, which is how an install starts; with it
ticked, the site-level page shows.
Basis: probe, 2026-12-24. <sup>[f-a28](#fn-a28)</sup>

<a id="a29"></a>
**A29 — The "What is ORCID?" page loads its ORCID iD icon from ORCID's web site, and shows a broken image where that site cannot be reached** · 🐞 · low.
On a journal's, press's or preprint server's "What is ORCID?" page,
the sentence under "Where are ORCID iDs displayed?" ("…we display the
ORCID iD icon … alongside your name…") shows an image that every
reader's browser fetches from ORCID's web site (info.orcid.org) when the
page opens, signed in or out. The install has its own ORCID iD icon,
which the page does not use.
Where ORCID's web site cannot be reached, the sentence shows a broken
image followed by the words "iD icon". In the Georgian, Vietnamese and
Norwegian Bokmål translations the image's address no longer exists, so
those readers see the broken image every time.
Basis: probe, 2026-12-24. <sup>[f-a29](#fn-a29)</sup>
Report: refresh owed — the drive of 2026-12-24 found the Arabic `orcid.about.display` with the working icon address, on `stable-3_5_0` and on `main`: three translations (Georgian, Vietnamese, Norwegian Bokmål) point at a file that is gone, where the report's Summary, Impact and Cause name four (2026-12-24)

<a id="a30"></a>
**A30 — A press's and a preprint server's "What is ORCID?" page says the iD icon shows "on the article page"** · ❓ · minor.
On a press and on a preprint server, the "What is ORCID?" page reads,
under "Where are ORCID iDs displayed?", "…we display the ORCID iD icon
alongside your name on the article page of your submission and on your
public user profile." A press publishes monographs and a preprint server
preprints; neither has article pages. It is the journal's sentence,
unchanged, like the failure line of [A8](#a8). (Rule 10b)
Question: should a press's and a preprint server's page name their own
item's page?
Lean: yes, as for A8: one shared English sentence that neither a press
nor a preprint server replaces with its own.
Basis: probe, 2026-12-24. <sup>[f-a30](#fn-a30)</sup>

<a id="a31"></a>
**A31 — Anyone typing the site-level "ORCID Authorization" address gets a blank page** · 🐞 · low · crash: server.
An author whom a journal emails to connect or verify their ORCID iD
signs in at ORCID and is sent back to the journal's "ORCID
Authorization" page (`/index.php/publicknowledge/en/orcid/verify`),
which says whether the iD was verified. The site-level form of that
address, `/index.php/index/en/orcid/verify` (`index` in place of the
journal's path), shows a blank page with no header, footer or message,
because the app fails on the server: the page reads the journal's name,
and at the site level there is no journal.
The same happens with a verification link's parameters added, whether
or not "Enable ORCID functionality site-wide" is ticked in
Administration, and at the site-level form of the scope-update address
(`orcid/updateScope`), where ORCID sends an author back after the
journal asks for wider access to their record.
No link leads to the site-level addresses; only someone who types or
edits one meets the fault.
Basis: probe, 2026-12-24. <sup>[f-a31](#fn-a31)</sup>

<a id="a32"></a>
**A32 — A Section Editor or an Assistant is offered "Send Review To ORCID" and refused with "An unexpected error has occurred."** · 🐞 · user-visible.
On a journal or a press, a Section Editor (Series Editor) or an Assistant
assigned to the submission is offered "Send Review To ORCID" on the row
of a reviewer with a verified iD, as a Journal Manager is. When they
answer "OK", a window titled "Error" reads "An unexpected error has
occurred. Please reload the page and try again." Nothing is sent, and
reloading does not help: they may not send reviews to ORCID, which the
window does not say. An account that also holds a reviewer role in the
journal is let through. (Actors row 8; Rule 12)
Basis: probe, 2026-12-24. <sup>[f-a32](#fn-a32)</sup>

<a id="a33"></a>
**A33 — A user who presses "Deny" in the profile's ORCID popup is told that the ORCID credentials may be incorrect** · 🐞 · minor.
A user opens ORCID's sign-in from the profile's Identity tab and presses
"Deny". The popup closes and the profile shows "ORCID authorization
failed: ORCID API credentials may be incorrect.", as if the journal were
set up wrongly, instead of saying that they denied access, as the "ORCID
Authorization" page does after an emailed link (Rule 9). Their iD stays
as it was. (Rule 6b)
Basis: probe, 2026-12-24. <sup>[f-a33](#fn-a33)</sup>

<a id="a34"></a>
**A34 — Connecting ORCID while registering replaces what the visitor typed, and empties boxes** · ❓ · minor.
A visitor who fills in part of the registration form and then connects
their ORCID iD finds the name, email, country and affiliation replaced by
those of their ORCID record. Where the record has nothing public, the box
they had filled is empty. Nothing says so, and the form shows no sign of
the iD either: the button is gone and only "What is ORCID?" is left.
(Rule 7)
Question: should the sign-in fill empty boxes only, or at least keep what
the visitor typed where the record has nothing public?
Lean: yes to the second at least. An email kept private at ORCID empties
a box the form requires.
Basis: probe, 2026-12-24. <sup>[f-a34](#fn-a34)</sup>

<a id="a35"></a>
**A35 — After a mistake on the registration form, a visitor who connected ORCID is asked to connect again** · 🐞 · minor.
A visitor connects their ORCID iD on the registration page and presses
"Register" with a mistake, such as passwords that do not match. The form
comes back with the button "Authorize and Connect your ORCID iD" at its
top, as if the sign-in had to be done again. The iD should stand above
that button and does not: the link for it is there, empty, so nothing
shows. The iD is still held: correcting the
mistake and registering stores it. (Rule 7)
Basis: probe, 2026-12-24. <sup>[f-a35](#fn-a35)</sup>

<a id="a36"></a>
**A36 — Contributor's corrected name and email are undone when a waiting ORCID verification email goes out** · 🐞 · medium · crash: server.
An editor presses "Request verification" for a contributor, then corrects
the contributor's name, email or any other field and saves. When the
verification email goes out it is sent to the old address, and everything
the editor had corrected goes back to what it was. A contributor deleted
before the email goes out is emailed all the same, three times, and the
background job behind it fails on the server.

Nothing on the workflow tells the editor, so the old name can go on to be
published. The correction can be made again once the email has left, and
"Resend Verification Email" then reaches the new address. A deleted
contributor's emails cannot be stopped on screen.

It happens on installs that run background jobs on a schedule or with a
worker, as PKP advises for busy sites. The change has to be saved before the
jobs next run. There, the automatic verification emails after an acceptance,
where a journal or press turns them on, undo a correction in the same way.
With the default job setting the email leaves at once and the correction
stays. (Rule 8)
Basis: probe, 2026-12-28. <sup>[f-a36](#fn-a36)</sup>

<a id="a37"></a>
**A37 — A contributor removed while their verification email waits is emailed all the same, three times** · 🐞 · medium · crash: server.
On an install that works its background jobs on a schedule or with a
worker, an editor presses "Request verification" on a contributor and
then removes them from the submission before the email has left. The
person still receives the request, three times, each with a link to a
submission they are no longer on: the background job fails after each
sending and is tried again. The workflow says nothing; the Site
Administrator's Administration › "View Failed Jobs" gains one entry.
(Rule 8)
Basis: probe, 2026-12-28. <sup>[f-a37](#fn-a37)</sup>

<a id="a38"></a>
**A38 — A permission withdrawn at ORCID goes unnoticed: each publish and "Save" sends the work again and adds failed jobs** · 🐞 · invisible · crash: server.
A contributor who verified their iD withdraws the journal's permission on
ORCID's own site. The journal should drop the permission when ORCID next
refuses it, as the app is written to do, but it keeps it. Each publish,
and each "Save" on a page of the published version, sends the work again,
ORCID refuses it, the background job fails, and the Site Administrator's
Administration › "View Failed Jobs" gains an entry. A reviewer's withdrawn
permission does the same with "Send Review To ORCID" on a journal. No
other screen says that the record gets nothing. (Rule 11)
Basis: probe, 2026-12-24. <sup>[f-a38](#fn-a38)</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — A review sent to ORCID by a journal with no country fails in the background instead of being skipped** · 🐞 · low · crash: server.
An editor on a journal with no country presses "Send Review To ORCID" on
a completed review and answers "OK". The question closes with no
message, as it always does. The journal uses ORCID's member API and has
a City in its ORCID settings. The deposit then runs as a background job,
and the server fails it with a type error. Without a City the same job
ends quietly, and the design means a review to be skipped the same way
when the country is missing. The editor sees nothing different, but the
site administrator's Administration › "View Failed Jobs" gains an entry
for every review the journal tries to send, and its error does not say
that a country is missing. A journal upgraded from 3.3 has no country
until its "Masthead" is saved. Among those, one that sent reviews to
ORCID through the ORCID Profile plugin should fail this way with its
first review sent afterwards: the upgrade keeps the plugin's City and
drops its Country (read from the upgrade's code, not seen on an upgraded
journal). (Rule 12; the editor's silent "OK" is
[A1](#a1))
Basis: probe, 2026-12-24. <sup>[f-ojs1](#fn-ojs1)</sup>

<a id="ojs3"></a>
**OJS3 — A journal with no "Online ISSN" sends ORCID an empty review entry** · ❓ · invisible.
A Journal Manager presses "Send Review To ORCID" for a completed review
on a journal whose member API, City and country are all set but whose
"Online ISSN" (Settings › Journal › "Masthead") is empty. What goes out
to ORCID is an entry with nothing in it: no reviewer role, date, venue or
journal. No screen says that the ISSN is needed. (Rule 12)
Question: should a review be held back, and the journal told, when it has
no "Online ISSN"?
Lean: yes. A journal without a City sends nothing at all, and an empty
entry credits nobody.
Basis: probe, 2026-12-24. <sup>[f-ojs3](#fn-ojs3)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press verifies iDs but deposits nothing** · ✅ · user-visible.
A press collects and verifies contributor iDs exactly like a journal, with
the same settings, the same emails and the same landing pages. Publishing a
monograph, however, adds nothing to anyone's ORCID record, member API or
not. The deposit machinery declares monograph deposits unsupported for now.
Under the member API the press's What-is-ORCID page (Rule 10) still
tells contributors "In addition, publication metadata will automatically
be pushed to your ORCID record, enabling us to help you keep your record
up-to-date with trusted information.", and the landing after an emailed
authorization for a monograph not yet published says "The submission
will be added to your ORCID record during publication." (Side effects).
Rationale: an acknowledged not-yet-built capability, not decay. The code
marks it as pending future work.
Basis: probe + code, 2026-12-24. <sup>[f-omp1](#fn-omp1)</sup>

<a id="omp2"></a>
**OMP2 — A press's "Accept Submission" in the Internal Review asks no contributor for their ORCID iD** · ❓ · user-visible.
With "Send e-mail to request ORCID authorization from authors when an
article is accepted ie. sent to copy editing" ticked, a press records
"Accept Submission" in the Internal Review. The submission is accepted
and goes to copyediting, which is what the label names, but no
contributor receives the request. The same button in the External Review,
and "Accept and Skip Review", send it. (Rule 13)
Question: should accepting from the Internal Review send the emails too?
Lean: yes. It is an acceptance that ends in copyediting like the other
two, and nothing tells the editor that this one sends no request.
Basis: probe, 2026-12-24. <sup>[f-omp2](#fn-omp2)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A dead email toggle on preprint servers** · ❓ · latent.
A preprint server's ORCID settings show the same "Send e-mail to request
ORCID authorization from authors…" toggle as a journal. The decision that
triggers those emails (Accept) does not exist on a preprint server, so the
toggle changes nothing. Editors can still request verification per
contributor by hand.
Question: hide the toggle on preprint servers, or give posting the same
trigger?
Lean: hide it. A control that can never act misleads.
Basis: probe + code, 2026-12-24. <sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — ORCID request emails hidden from the OPS Emails screen** · 🐞 · medium.
On a preprint server the Emails settings screen lists no row for the ORCID
request emails, so a manager cannot review or customize them. The "Request
verification" button still sends them using the seeded texts. On journals
and presses the three ORCID emails are listed. They are among nine emails a
preprint server sends that its Manage Emails list leaves out, all from one
cause: the preprint server keeps its own list of emails, and the shared
emails added since 3.4 never joined it.
Basis: probe, 2026-12-24. <sup>[f-ops2](#fn-ops2)</sup>

### Retired

<a id="a2"></a>
**A2 — A contributor who presses "Deny" at ORCID lands on a page showing "##orcid.authDenied##"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13861).

<a id="a7"></a>
**A7 — The re-authorization email template is not editable in any app** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13050).

<a id="a9"></a>
**A9 — Site ORCID tab on a single-journal install** · ✅ · retired. Settled upstream (pkp/pkp-lib#13283).

<a id="a10"></a>
**A10 — Deleting a contributor's iD fails outright** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — French: the contributor's ORCID iD field shows raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a23"></a>
**A23 — An edit to a published article's or preprint's metadata no longer reaches its contributors' ORCID records** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — Adding a contributor fails when ORCID verification was requested and the type then changed from Person** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — A Person asked to verify can be made an Organization or Anonymous, and keeps the verification link** · ✅ · retired. Not on this version.

<a id="ops3"></a>
**OPS3 — Legacy ORCID Profile plugin ships alongside the built-in feature** · ✅ · retired. Gone: the plugin was removed upstream (pkp/pkp-lib#9771).

<a id="ojs2"></a>
**OJS2 — Verifying from the email for an article published without an issue ended on a blank page** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-24: OJS
`f773b2bdae`, OMP `2b54ca034` and OPS `a01504111a` (each lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fc` on OJS and OMP, `71c96fb7` on
OPS). The body and the register were driven line by line on those commits
on 2026-12-24, on OJS, OMP and OPS (each claim in the apps that have its
surface), twice, the two runs agreeing, but for what a note calls a code
reading. Every "Live-probed 2026-12-24" below records that drive, by the
kept scripts `K1/k1.js` to `K4/k4.js` in
`lines/stable-3_5_0/shared/playwright/checks/U04-stable-3_5_0/`; a note
names its script by the folder (K2). ORCID's own service was never
reached: its sign-in page was replaced by the journal's return address
opened with a code or with `error=access_denied`, and its answers came
from a local stand-in (`orcid-stub.js` beside each script), so what ORCID
answered is the stand-in's and what the app sent, stored and showed is
the app's. Older dates are probes and test runs of the apps' development
line unless a note names `stable-3_5_0`; they stay as the history of a
claim. The issue reports cited name the versions each was walked on.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-24 (OJS, OMP, OPS; K3): the contributor's form
shows "Homepage URL", "ORCID iD", "Bio Statement" in that order and no
"Contributor Type"; "ORCID iD" stays for each "Contributor's role" (two on
OJS, four on OMP, two on OPS once a second author role exists; OPS out of
the box has one and shows no such choice), on "Add Contributor" and on
"Edit". `ContributorForm` adds `FieldOrcid('orcid')` while
`OrcidManager::isEnabled()`, with no condition on another field;
`userGroupId` ("Contributor's role") is shown only with more than one
author group.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-24 (OJS, OMP, OPS; K1, K3): with "Enable ORCID
functionality" unticked and saved, neither a contributor with a verified
iD nor one with an unauthenticated iD had the field; "Family Name" changed
and saved, both iDs and the verified mark stayed stored; ORCID on again,
each showed the same iD, its own icon and "Delete".
`PKPSubmissionController::editContributor()` unsets `orcid` and the token
properties from what the form sends and writes nothing else to them. What
stays in view with ORCID off: the published item's page, the "Add
Reviewer" list and the reviewer's row (OJS, OMP), `orcid/about` and
`orcid/verify` (K1); "Send Review To ORCID" pressed there answered 200, one
`DepositOrcidReview` queued on OJS and nothing sent (K4).

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-24. Screens and pages (OJS, OMP, OPS; K1): at
"Errors" a verify link matching no contributor, a denied return and a
return with ORCID out of reach each wrote an ERROR line to
`<files_dir>/orcid.log`; at "All" none of the three wrote one, a return
wrote INFO lines only; no other log file grew. Background (OJS, OPS; K4): a
command-line worker, and the scheduler run from the command line, wrote
ORCID's 401 as "Publication fail: …" and an expired permission as "Token
expired on …" at both levels, no INFO line, and nothing with ORCID
unreachable, when "View Failed Jobs" gained `DepositOrcidSubmission`; jobs
run at the end of page requests wrote the 401 at "Errors" and not at
"All"; jobs run by the built-in task runner on page visits wrote INFO
lines at "All". `OrcidManager::writeLog()` appends to
`{files_dir}/orcid.log`; `logError()` returns unless the level is `ERROR`,
`logInfo()` unless it is `INFO`; without a request context `getLogLevel()`
falls back to `ERROR`; the jobs catch `ClientException` alone, so a
connection failure fails the job unlogged.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-24 (K3), one contributor's email emptied in the
database: "Save" with "Email address" empty was refused with "This field is
required." on "Edit" and on "Add Contributor"; "Request verification" ›
"Yes" on the emptied one read "ORCID Verification has been requested!", at
once and reopened, with no window or notice; nothing was delivered and one
`SendAuthorMail` failed for each attempt (OJS, OMP, OPS). With the email
toggle on, "Accept Submission" emailed the other contributors (control)
and failed one job for this one (OJS, OMP).
`OrcidController::requestAuthorVerification()` checks permission only,
stores `orcidVerificationRequested` and dispatches `SendAuthorMail`;
`SendAuthorOrcidEmail` skips only a contributor with a live token.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-24 (OJS, OMP, OPS; K2): `orcid/about`,
`orcid/verify` and `orcid/updateScope` had the browser title
"| {context name}", beside "About the Journal | {name}" ("About the Press",
"About the Server") and "Login | {name}". With "Enable ORCID functionality
site-wide" ticked the site's `index/orcid/about` showed the page with an
empty title; unticked, before and after, a blank page.
`OrcidHandler::about()` and `verify()` assign no `pageTitle`;
`headerHead.tpl` adds "| {name}" only with a context.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-24 (OJS, OPS; K4), Member Sandbox: "Save" on
"Title & Abstract", "Metadata", "References", "Permissions & Disclosure"
and "Issue" (OJS) or "Preprint entry" (OPS) of a published version each
sent one update of the work, on OJS the completed review with it, and no
notice; "Change File" on a galley sent one too, its job queued at the
upload window's "Continue"; a contributor's name changed on the
Contributors list sent nothing, and an item whose contributors hold no iD
sent nothing. On OMP "Save" queued no ORCID job.
`PKPSubmissionController::editPublication()` fires
`MetadataChanged`; `MetadataChangedListener` queues `MetadataChangedJob`,
whose `submissionMetadataChanged()` (OJS `ArticleSearchIndex`, OPS
`PreprintSearchIndex`) calls `SendSubmissionToOrcid::execute()`. No
contributor endpoint fires the event.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-24 (OJS, OPS; K4), `job_runner = On`, Member
Sandbox. (1) A publish sent the work as new and then as an update, and on
OJS each completed review the same way; a republish and a new version sent
two updates. (2) A contributor verified under the public API got two
"Requesting updated ORCID record access" emails whose links differ: the
app keeps one email token, and only the last email's matches it, which
matters once finding A14 is fixed; with a command-line worker there was
one email. (3) An OJS article scheduled into an unpublished issue sent its
work once, at once; "Publish Issue" then sent two updates, or one with a
command-line worker, whose second job failed (note v8).
`PublicationPublished` reaches `SendSubmissionToOrcid`
and `UpdateSubmissionInSearchIndex`; the latter's
`UpdateSubmissionSearchJob` sends again through
`submissionMetadataChanged()` when the submission is published, and only
clears the index when it is not.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-24 (OJS, OPS; K4), `job_runner = Off`, the
queue worked by `php lib/pkp/tools/jobs.php work --stop-when-empty`: the
work arrived once, then `UpdateSubmissionSearchJob`, and
`MetadataChangedJob` after a "Save", failed with "Call to a member function
getLocalizedName() on null" and stood under "View Failed Jobs"; the
workflow page said nothing, before or after a reload. Nothing failed for a
contributor with no iD, an unauthenticated one or an expired permission.
The scheduler run from the command line did the same; the scheduler run by
page visits (`task_runner = On`) sent the work and its update and failed
nothing. The work's citation is built by `CitationStyleLanguagePlugin` from
the request's context, and a command-line run has none. Issue report:
[pkp-e2e#1145](https://github.com/pkp/e2e/issues/1145)
([docs/issues/2026-10-21-pkp-lib-10744-stable-3_5_0.md](../../../../docs/issues/2026-10-21-pkp-lib-10744-stable-3_5_0.md)),
walked on OJS and OPS.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-24 (K1): on the Emails settings screen a search
for "ORCID" listed three rows on OJS and OMP, titled by internal name; each
opened, and a changed subject was kept after a reload. On OPS it read "No
items found.", a control search finding a row. lib/pkp's
`Repository::map()` holds `OrcidRequestAuthorAuthorization`,
`OrcidCollectAuthorId` and, since `03783e2a7d` (pkp/pkp-lib#13050,
2026-08-19), `OrcidRequestUpdateScope`; OPS's own `map()` holds none.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-24 (OJS, OMP, OPS; K3): five refusals, each
with "Request verification" and with "Delete". A window titled "Error" with
"OK" read: signed out in another tab, "The form could not be submitted. You
may have been logged out. Please reload the page and try again."; the
session ended, "You are not authorized to access the requested resource.";
ORCID turned off, "You cannot perform this operation with ORCID
functionality disabled."; the right to edit lost, "You cannot make changes
to authors on submissions you are not assigned to."; the contributor
removed, "The author requested was not found". A page shows one such window
at a time, so a second refused request can replace the text. The field
read as done before and after "OK", nothing was stored, sent or queued,
and the form opened again was right. `useFetch()` opens the "Error" window
for every refusal but a 400 or 422, and `OrcidController` answers neither;
`FieldOrcid.vue` tests the `isSuccess` ref without `.value`.

<a id="fn-a"></a>
**a** — Context form: `PKP\components\forms\context\OrcidSettingsForm`
(component `orcidSettings`), mounted as tab `orcidSettings` in
`templates/management/access.tpl` from `ManagementHandler::access()` — the tab
is unconditional (no enablement gate). Fields/constants:
`OrcidManager::ENABLED/API_TYPE/CLIENT_ID/CLIENT_SECRET/CITY/
SEND_MAIL_TO_AUTHORS_ON_PUBLICATION/LOG_LEVEL`; API options
`publicProduction/publicSandbox/memberProduction/memberSandbox`; API type,
Client ID and Client Secret are `isRequired` and shown only while the enable
box is ticked (`showWhen: orcidEnabled`). Tab label = locale
`orcid.displayName` ("ORCID"). Logging: `OrcidManager::logInfo()/logError()`
to `<files_dir>/orcid.log`,
level from `LOG_LEVEL` (`ERROR` default / `INFO` = all); what each level writes: finding A16, note f-a16.
Screen reachability: Users & Roles gating is the user-management feature's
(`CanAccessSettingsPolicy`). Live-probed 2026-08-07 (OJS, OMP, OPS): tab,
fields, labels and required-field errors as described, identical in all
three apps. Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs
each; Rule 1): the box ticked and "Unsaved City" typed, another Users &
Roles tab and back kept both; leaving for Settings › Journal
(`management/settings/context`) raised no browser dialog, and nothing
was saved. Live-probed 2026-12-24 (OJS, OMP, OPS; K1; Rule 1): the box
unticked and saved, the tab showed no other field, also after a reload,
and kept the form's description text (`settingsDescription`, in the box's
own group); ticked again, the API type, Client ID, secret, City, email
toggle and log level stood as saved. Under each Sandbox choice the sign-in address was
`sandbox.orcid.org`, under the other two `orcid.org`; the links of
`orcid/about` went to `info.orcid.org` under all four. Deposits under
Member Sandbox went to `api.sandbox.orcid.org` (K4). Test run 2026-12-24
(OJS, OMP, OPS; scenario 1): with the box unticked and saved it was the
tab's one visible control.

<a id="fn-b"></a>
**b** — Site form: `PKP\components\forms\site\OrcidSiteSettingsForm`
(component `orcidSiteSettings`), tab in `templates/admin/settings.tpl` gated
`componentAvailability['orcidSiteSettings']`, which
`AdminHandler::siteSettingsAvailability()` sets `true` whatever the
context count since `42df172dd7` (2026-10-01, for pkp/pkp-lib#12267;
before it, the key followed
`$isMultiContextSite`, context count !== 1). Site fields: enable ("Enable
ORCID functionality site-wide"), `orcidCustomRedirectBaseUrl` ("Custom
Redirect Base URL", `site.json` validation `nullable|url`, added by the
same PR), API type, Client ID, Client Secret. Override behavior:
`OrcidManager::isGloballyConfigured()` (site `orcidEnabled`) short-circuits
`isEnabled()` to true for every context and makes `getClientId()/
getClientSecret()/getApiType()` read site values; the context form then
renders the enable option `disabled`, API/ID as read-only rows, the secret
as `*************************`, and appends
`orcid.manager.settings.description.globallyconfigured` ("…Contact your site
administrator to disable ORCID functionality or change these credentials.").
City/email-toggle/log-level have no site fields (`getCity()` etc. always read
the context). Live-probed 2026-08-07: the site tab carried exactly the four
fields it had then; enabling site-wide locks every journal's tab as described
("configured globally" text, masked secret); disabling it restores each
journal's own editable values. The single-journal case was not exercised
then, every test install hosting several journals; the 2026-10-09 drive
below settled it (A9, retired).
Live-probed 2026-09-28 (OJS, OMP, OPS; English and French; two runs
each; Rule 2, Fields "Site-wide ORCID settings"): the side tab
(`#orcidSiteSettings-button`) under "Site Setup", its box "Enable ORCID
functionality site-wide" with the description "ORCID functionality can
optionally be enabled and configured at a site level for all
journals/presses/servers. …"; ticked, the three required fields (API
default "Public"). "Save" ticked with both credentials empty is refused
on the page ("This field is required." under each, "Please correct 2
errors.", Save disabled) and sends no request; "Save" on the untouched,
unticked tab answers "Saved" and stores `orcidEnabled=0`, the box still
unticked after a reload. A tick left unsaved survives a trip to
"Information" and back, and is dropped without a question on leaving the
page (the Site settings spec's Rule 4). Site-level ORCID was never
switched on (`orcidEnabled=0` before and after).
Live-probed 2026-10-09 at the PR head `e29a720de0`, before its
merge (pkp/pkp-lib#13493, issue pkp/pkp-lib#13283; OJS, OMP and OPS the
same, on PKP's default test dataset, whose install hosts one journal;
Actors row 2; Fields "Site ORCID settings"; Rules 2, 2a and 3): Site
Settings showed
"Site Setup" alone, its last side tab "ORCID" (this version's others are
"Languages", "Bulk Emails" and "Statistics", seen 2026-12-24 on a
one-journal install, K1); once a second journal was created
the page showed every tab, "ORCID" still the last "Site Setup" side
tab. The tab read "Enable ORCID functionality site-wide" with its
description, then "Custom Redirect Base URL" with the description
quoted in Fields, then, the box ticked, "ORCID API" ("Public", "Public
Sandbox", "Member", "Member Sandbox"), "Client ID" and "Client Secret",
each "Required". On the one-journal install the box ticked and saved
(Public Sandbox, a placeholder pair) left the journal's tab with "Enable
ORCID functionality" checked and disabled, the note "The ORCID API was
configured globally by the host. The ORCID API, Client ID, and Client
Secret have been set at the site-level and cannot be changed here.
Contact your site administrator to disable ORCID functionality or change
these credentials.", "ORCID API" and "Client ID" as plain text and the
secret as `*************************`; unticked and saved, the
journal's tab was editable again with its own API type, Client ID and
secret. "Custom Redirect Base URL": "not a url" was refused (400, "This
is not a valid URL." under the field, "Please correct one error.") and
stored nothing; `https://example.com/` was saved with the box unticked
(`orcidEnabled` false) and still filled the field after a reload, the
journal's tab staying editable with no "configured globally" note. With
it stored, the `redirect_uri` of the sign-in address behind "Create or
Connect your ORCID iD" on the profile and on the registration page, and
behind the "Submission ORCID" email's link, read
`https://example.com/index.php/publicknowledge/orcid/authorizeOrcid?targetOp=profile`,
`…?targetOp=register` and
`https://example.com/index.php/publicknowledge/orcid/verify?token=…&state=…&author_id=…`,
where each began `http://127.0.0.1:<port>/` with nothing stored; saved
empty, the stored row was gone and the three addresses began with the
site's own address again. Mechanism: `OrcidManager::buildOAuthUrl()`
replaces the scheme and host of the redirect address with
`getCustomRedirectUrl()` (the site's `orcidCustomRedirectBaseUrl`),
whatever `isGloballyConfigured()` says. Live-probed 2026-10-16 (OJS three
runs, OMP and OPS two each, on `main`; Actors row 1, Rule 3; the site
record put back after each window): with the site-wide box ticked and
saved (Public Sandbox, `APP-TEST`), a journal's tab showed the box
checked and disabled, "ORCID API Public Sandbox" and "Client ID
APP-TEST" as text, the secret as 25 asterisks and the note quoted
above, while "City", the email toggle, "ORCID request log" and "Save"
stayed live ("City" typed and saved: 200 "Saved"). Unticked and saved,
the journal that had its own pair got "Public Sandbox", "APP-JOURNALOWN"
and its secret back, editable. The journal's "Save" posts
`orcidEnabled=true` beside City, toggle and log level (finding A17).
At the PR heads of 2026-10-13 (pkp-lib `1836046394`, before their merge; OJS, OMP and OPS the same, on PKP's default test dataset), "https://example.com" saved without its closing slash gave the same addresses as "https://example.com/": `https://example.com/index.php/publicknowledge/orcid/authorizeOrcid?targetOp=profile` (`…targetOp=register` on the registration page, `…/orcid/verify?token=…` in the "Submission ORCID" email); at the first heads it had given `https://example.comindex.php/…` (Rule 2a).
Live-probed 2026-12-24 (OJS, OMP, OPS; K1): "example.com" and "not a url"
were refused under the field and stored nothing; "ftp://example.com/" and
"https://example.com/journals/" were saved, and the profile's sign-in
address then returned to an address starting with the whole of each. The
box unticked kept the site's API type, Client ID and secret, shown again
when it was ticked.

<a id="fn-c"></a>
**c** — Profile: `PKP\user\form\IdentityForm::fetch()` assigns
`orcidEnabled` only when `$request->getContext() && OrcidManager::isEnabled()`
(code comment: ORCID needs a context, so the site-level profile never shows
it); template `lib/pkp/templates/user/identityForm.tpl` guards the whole
block `{if $orcidEnabled}`. Live-probed 2026-08-07 (OJS, OMP, OPS): with
ORCID disabled the Identity tab renders NO ORCID field at all — the
template's fallback plain `orcid` text field does not surface on screen;
enabled, all three connect states render with the strings and icons of
Rule 5, and in the verified state the connect button and About link are
gone. Enabled: the included
`templates/form/orcidProfile.tpl` hides `input[name=orcid]` via JS
(`targetOp == 'profile'`) and injects: authorise variant (hollow icon link +
`orcid.authorise` button) when `$orcid && !$orcidAuthenticated`, connect
variant (`orcid.connect` button) otherwise, or the solid-icon `#orcid-link`
when `$orcidAuthenticated` (`User::hasVerifiedOrcid()` =
`orcidIsVerified`). `openORCID()` pings ORCID logout then
`window.open($orcidOAuthUrl)` — URL from `OrcidManager::buildOAuthUrl(
'authorizeOrcid', ['targetOp' => 'profile'])`; scope `/authenticate` (public)
or `/activities/update` (member). Popup completion:
`AuthorizeUserData::execute()` case `profile` stores
`setVerifiedOrcidOAuthData()` (iD, verified flag, token, scope, refresh,
expiry) and reloads the profile tab. The About link:
`<a href="{orcid/about}" onclick="return openORCID();">` — finding A4.
Refused credentials (Rule 6d): live-probed 2026-10-09 at the PR head
`e29a720de0`, before its merge (pkp/pkp-lib#13493, issue
pkp/pkp-lib#13283; OJS, OMP and OPS the same, on PKP's default test
dataset, the journal on Public
Sandbox with a placeholder pair; ORCID's token endpoint stood in
locally, since the test installs reach no outside service). The popup's
return address (`…/orcid/authorizeOrcid?targetOp=profile&code=…`), the
stand-in answering 401
`{"error":"invalid_client","error_description":"Client not found: APP-TEST"}`,
closed the popup, and the profile's notification area read "ORCID
authorization failed: Client not found: APP-TEST. Reason:
invalid_client."; the account held no `orcid` setting afterwards and
the Identity tab still showed "Create or Connect your ORCID iD". With
the stand-in answering a token, the popup closed with no notice and the
tab showed the iD as a link with "Delete" (Rule 5's completion).
ORCID's own sandbox answers a made-up client with 401
`{"error_description":"Client authentication failed","error":"invalid_client"}`.
Rule 6d names only a wrong Client Secret: the refusal driven is the
token request's, after the sign-in; a wrong Client ID, which ORCID's own
sign-in page may refuse before any sign-in, was not driven.
`AuthorizeUserData::execute()` catches the token request's
`ClientException`, composes the notice (`getAuthErrorDisplayMessage()`)
and, for `targetOp` `profile` and `invitation`, skips the token storage.
Live-probed 2026-10-16, a re-drive (OJS, OMP, OPS on `main`, two runs each, the same
kind of stand-in; Rules 5, 6d): with a token answered, the popup closed
by itself with no notice and the reloaded tab showed `#orcid-link` with
the solid icon and "Delete", the account holding `orcidIsVerified=1`,
the token fields and scope `/authenticate`; with 401 `invalid_client`,
the notice "ORCID authorization failed: Client not found: APP-TEST.
Reason: invalid_client.", nothing stored, the connect button still
there. ORCID unreachable, or answering 500: finding A18 (note f-a18).
Live-probed 2026-12-24 (OJS, OMP, OPS; K2; Rules 4 to 6d): the three
states, the completion and the 401 as above; an account with an
unauthenticated iD that came back from ORCID with another iD held the
other one, verified, with no question. The block shows for every role's
account and neither on the site-level profile nor with ORCID off.

<a id="fn-d"></a>
**d** — Delete own iD: `#deleteOrcidButton` (guard
`$orcid && $orcidAuthenticated`), confirm modal
`orcid.field.deleteOrcidModal.message`, submits with injected
`removeOrcidId=true`; `IdentityForm::execute()` then nulls
orcid/verified and calls `OrcidManager::removeOrcidAccessToken($user)` which
dispatches `PKP\jobs\orcid\RevokeOrcidToken` (JOB-018 — POST to ORCID's
`oauth/revoke`) and clears token fields. Live-probed 2026-08-07: confirming
the modal removes the iD at once — no separate form save. The modal is the
shared `linkAction/buttonConfirmationLinkAction.tpl`: title
`form.confirmSubmit.title` ("Confirm"), buttons `common.ok` / `common.cancel`;
`identityForm.tpl`, `orcidProfile.tpl` and the three locale strings are
identical in the three apps' lib/pkp, with no app override. Live-probed
2026-10-01 (OJS, two runs, a journal with ORCID on, two throwaway Readers
signed in on the Identity tab; kept walk
`shared/playwright/checks/U14/Ks01/ks01.js`, its `orcid` phase): the
verified Reader's "Delete" opened the window "Confirm" with the question,
"OK" and "Cancel"; the unauthenticated Reader's tab carried no "Delete"
button at all (finding A13). Live-probed 2026-10-16 (OJS, OMP, OPS on
`main`, two runs each): "Cancel" left the iD; "OK" posted the identity
form's save (200) with no notice, the tab and a reload showing "Create
or Connect your ORCID iD", the account keeping only `orcidIsVerified=0`,
and one `RevokeOrcidToken` queued, which tried `…/oauth/revoke` once the
queue was drained. With an unsaved name change: finding A19.
Live-probed 2026-12-24 (OJS, OMP, OPS; K2; Rule 6c): with "Given Name"
emptied, "Delete" › "OK" showed "This field is required." and the iD was
still there after a reload; the "OK" posts the whole identity form, whose
validation fails first. Otherwise one `oauth/revoke` request with the
stored token reached the stand-in.

<a id="fn-e"></a>
**e** — Contributor field: `PKP\components\forms\FieldOrcid` added to
`ContributorForm` only when `OrcidManager::isEnabled()`; Vue
`FieldOrcid.vue` — states per its guards: request button
(`orcid.field.verification.request` / dialog
`orcid.field.authorEmailModal.title/.message`) posting
`orcid/requestAuthorVerification/{authorId}`; requested state
(`orcid.field.verification.requested`, `orcid.field.verification.resendRequest`);
deferred mode `currentValue='shouldRequestVerification'` when `authorId` is 0
— honored by `PKPSubmissionController::addContributor()`, which sends after
creating the author; unverified note `orcid.field.unverified.shouldRequest`;
delete button posting `orcid/deleteForAuthor/{authorId}` →
`OrcidController::deleteForAuthor()` (nulls iD, revokes token). API gate
(API-029): middleware roles Site Admin, Manager, Sub-editor, Author +
`hasEditPermissions()` (managers; assigned sub-editors; the submission's
authors), plus `ROLE_ID_ASSISTANT` since `2df92e91c4` (2026-10-22,
pkp/pkp-lib#13517); the permission check is
`Repo::submission()->canEditPublication()`. Requests also set
`orcidVerificationRequested` (drives the requested state on reload).
Live-probed 2026-08-07 (OJS deep; OMP and OPS request round-trip): dialog,
requested state, resend link, both iD states and the delete confirmation as
described; the deferred-request dialog adds "The email will be sent once the
author has been created." and the mail goes out on save; an Author reaches
the button from the submission wizard's Contributors step (the dashboard
contributor list is read-only for them on OJS and OMP; test run 2026-09-13
on OPS: the submitting author's dashboard list on an unposted preprint
carried "Order", "Preview", "Add Contributor" and the row's "Edit" and
"Delete", and "Edit" opened the form with the ORCID iD field's "Request
verification", the *Contributors & affiliations* OPS1 baseline).
Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs each; Rules 8,
8a): "Resend Verification Email" opened the same "Request ORCID
verification" question, "Yes" posted `orcid/requestAuthorVerification`
again (200), and after the queue was drained the contributor's mailbox
held two "Submission ORCID". "Delete" beside either iD state ("Delete
ORCID" / "Are you sure you want to remove this ORCID?" / "Yes" "No")
posted `orcid/deleteForAuthor` (200), the field showing "Request
verification" at once and after a reload, and queued `RevokeOrcidToken`,
for the unauthenticated iD too (finding A20).
Live-probed 2026-12-24 (OJS, OMP, OPS; K3; Actors rows 5 and 6; Fields;
Rules 8, 8a): "Request verification", the email received, and "Delete" for
the Site Administrator, the Journal Manager, a Section Editor and an
Assistant with the "Permissions" box (`canChangeMetadata`), and an Author
in the wizard; a Section Editor and an Assistant without it had "Preview"
alone. The Author's dashboard list had "Edit" with the box and "Preview"
alone without it, in every app, and "Preview" alone once the item was
published. The box was set by the seed; that it starts ticked for a
Section Editor is read from the role settings. An unauthenticated iD read
"{iD} (unauthenticated)" inside the link. On a saved contributor "Yes"
posted at once: with "Family Name" changed as well and the form closed
unsaved, the request stayed and the old name was back; a deleted iD stayed
gone. After a resend, the first email's link answered "no longer valid"
and the second's was recognised: each send stores a new `orcidEmailToken`.
This version has no contributor types, so nothing of pkp/pkp-lib#11972
(the refusals for a non-person and for a missing email) is in its code:
notes v1, v2 and v4.

<a id="fn-f"></a>
**f** — Pages: `PKP\pages\orcid\OrcidHandler` (ROUTE-021), ops
`verify/authorizeOrcid/about/updateScope`, site-access policy all roles
(login required only for `authorizeOrcid` with `targetOp` profile/submit);
`about` renders `frontend/pages/orcidAbout.tpl` (`orcid.about.title` "What
is ORCID?"; member/public branch `orcid.about.howAndWhyMemberAPI` vs
`…PublicAPI`); `verify` matches the author by emailed token
(`orcidEmailToken` + publication `state`) then
`VerifyIdentityWithOrcid` exchanges the OAuth code, stores
verified iD + token, and for a published article queues the deposit
(`depositOrcidItem()`; the landing's `orcid.verify.sendSubmissionToOrcid.success`
line never shows, finding A22); for an unpublished one under the member
API, `submissionNotPublished` adds "The submission will be added to your
ORCID record during publication.". Template
`frontend/pages/orcidVerify.tpl` branch keys: success `orcid.verify.success`
+ 10-second JS redirect (`orcid.verify.success.redirect`); failure
`orcid.verify.failure`, `orcid.verify.duplicateOrcid` (rendered
2026-10-16, note o), `orcid.invalidClient`,
`orcid.authFailure`, denied `orcid.verify.denied` (until
pkp/pkp-lib#13862 the missing `orcid.authDenied`, A2, retired: f-a2); tail
`orcid.failure.contact`. `updateScope` serves the re-authorization
links (`OrcidDepositType` work or review) and, for a work, finds no
contributor: the emailed link carries no `state`, which
`getAuthorToVerify()` filters on, and the handler then passes the null
identity to `VerifyIdentityWithOrcid` before the code is read (finding
A14). Deny handling (Rule 6b): `OrcidHandler::handleUserDeniedAccess()`,
on the emailed link's return, stores `orcidAccessDenied` and nulls the
token fields and `orcidEmailToken`, never `orcid` (`orcidAccessDenied`
shows on no screen; with `orcidEmailToken` gone the link matches nobody,
the "no longer valid" answer of note o and f-a2); on the profile popup's
return `AuthorizeUserData::execute()` never reads ORCID's `error`
parameter and requests a token as for a code (`main` and `stable-3_5_0`).
Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs each, signed
out; the case with an iD on OJS and OMP, whose Accept sends the request
to a contributor already holding one): the email's return with
`error=access_denied` stored `orcidAccessDenied` and removed the email
token, an unauthenticated contributor's `orcid` unchanged with
`orcidIsVerified=0`; the profile popup's return with the same
parameters, for a verified account, sent the token request and left
every setting as before (the blank popup of finding A18). The landing
after a completed authorization, live-probed 2026-10-16 with a local
stand-in for ORCID's token answer (OJS, OMP, OPS, two runs each, signed
out; Side effects): under Member Sandbox a published article's landing
showed the success sentence and "You will now be automatically directed
back to {context name}." only, with `DepositOrcidSubmission` queued (OJS,
OPS; none on OMP); an unpublished one's added "The submission will be
added to your ORCID record during publication." (OMP too); under Public
Sandbox no deposit line. The stand-in walk of the landing, driven
2026-12-08 at the PR head `fd167acdd8` of pkp/ojs#6212
(pkp/pkp-lib#13997), before its merge, on PKP's default test dataset
with the same stand-in (kept script
`shared/playwright/checks/issues/publish-without-issue-orcid-contributor-error/verify-walk.js`):
the success page for an article published into "Vol. 1 No. 2 (2014)",
the iD stored verified, and the link opened again "An ORCID iD was
already stored for this submission.". Config kill-switch: `[general] sandbox` makes
verify/authorizeOrcid/updateScope return blank (not set on the test
installs). Live-probed 2026-08-07: about and verify render by URL inside
the journal chrome with the stated headings and failure text (OJS; URL
control on OMP and OPS); a member-API journal switches the about page's
"How and why" section. Live-probed 2026-10-05 (Actors row 8; Rules 9–10;
scenario 6; OJS, OMP and OPS on `main`, two runs, signed out and as Site
Administrator, Journal Manager and Author): both pages answered 200 with
"What is ORCID?" and "ORCID Authorization" inside the context's header
and footer; `orcid/verify` typed bare, and the verification email's link
(`…/orcid/verify?token=…&state=…&author_id=…`, reached through
`sandbox.orcid.org/oauth/authorize`) returned with a code ORCID did not
issue, both read "Your ORCID iD could not be verified. The link is no
longer valid." and the `orcid.failure.contact` line, the same words on
OMP and OPS; `orcid/updateScope` typed bare answered the same page (200).
"How and why" under Public Sandbox read "…confident that you are
correctly identified…" with no deposit sentence; under Member Sandbox
"…confident you are correctly identified…" plus "In addition, publication
metadata will automatically be pushed to your ORCID record…" and a link
"Six ways to make your ORCID iD work for you!". The page's links: the
breadcrumb "Home" (the context's front page) and two info.orcid.org
articles; the "Requesting updated ORCID record access" email links the
page too. Live-probed 2026-11-30 (Rules 10, 10a, 10b; OJS, OMP, OPS on
`main`, two runs each, signed out and as a signed-in Author; scratch
contexts under Public Sandbox, Member Sandbox, Member Production, never
configured, and Member Sandbox then turned off on screen; the seeded
context signed out): every context's `orcid/about` answered 200 with h2
"What is ORCID?", h3 "How and why we collect ORCID iDs?" and h3 "Where
are ORCID iDs displayed?" inside its header and footer, breadcrumb "Home
/ What is ORCID?", the never-configured one included. "Request
verification" under Public Sandbox ("Submission ORCID", link "More
information about ORCID at {context name}") and Member Sandbox
("Requesting ORCID record access", "More about ORCID at {context
name}") sent a link to `/index.php/<context>/orcid/about`, which opened
the page signed out. The deposit sentence showed under Member Sandbox
and Member Production, with a third info.orcid.org link "Six ways to
make your ORCID iD work for you!", and not under Public Sandbox or on
the never-configured context (OMP's press too, finding OMP1). The
context whose manager unticked "Enable ORCID functionality" after
Member Sandbox and saved (the save sent `orcidEnabled=false` with
`orcidApiType=memberSandbox`; stored `orcidEnabled=0`, `orcidApiType`
kept) still showed the sentence and the "Six ways" link:
`OrcidManager::isMemberApiEnabled()` reads `orcidApiType` only, and
the unticked box hides the API field without clearing it. The
"Where are ORCID iDs displayed?" sentence is `orcid.about.display`
(findings A29, A30); the site-level address: finding A28.
Live-probed 2026-12-01 (Rule 9; scenario 6; OJS, OMP, OPS on `main` and
`stable-3_5_0`, two runs each, signed out, as `admin` and as `dbarnes`;
a scratch context under Public Sandbox and the seeded one): the
context's `orcid/verify` bare, with a stale token
(`?token=<32 hex>&state=1&author_id=1`), a truncated one
(`?token=01234`) and the stale one plus
`&error=access_denied&error_description=…` answered 200 with the "no
longer valid" explanation and the contact line inside the context's
header and footer. The request email's `verify` link and the scope
email's `updateScope` link (`SendUpdateScopeMail`) are built with the
submission's context (code). The site-level address: finding A31.
Live-probed 2026-12-24 (OJS, OMP, OPS; K2; Rules 6b, 9 to 10b; Side
effects): the four answers, the closing line, both pages by address, also
with ORCID off, and the landings under each API as above. A contributor's
own valid link, returned with a code after the journal unticked ORCID,
answered "no longer valid", stored nothing and left the email token in
place; returned with `error=access_denied` it answered "You denied access
to your ORCID record.", stored `orcidAccessDenied` and removed the email
token, so the same link used again answered "no longer valid" (two runs per
app). `OrcidHandler::verify()` answers a denial before
`VerifyIdentityWithOrcid::execute()` reads the switch. A contributor with an unauthenticated iD who
completed the link with another iD held the other one, verified.

<a id="fn-g"></a>
**g** — {OJS} Row action: `useReviewerManagerConfig.js` pushes
`Actions.REVIEWER_SEND_TO_ORCID` (label
`dashboard.reviewAssignment.action.sendReviewToOrcid` = "Send Review To
ORCID") when `reviewAssignment.reviewerHasOrcid &&
pkp.const.REVIEW_ASSIGNMENT_STATUS_COMPLETE` — the second operand is a bare
constant, always truthy (finding A1); `reviewerHasOrcid` =
reviewer's `orcidIsVerified` and not anonymized
(`PKP\submission\maps\Schema`). The guard carries no API-type term;
live-probed 2026-08-07 on a Public Sandbox (public-API) journal: the
completed review's row menu offered "Send Review To ORCID", the dialog read
"Send this review to the reviewer's ORCID?" with OK/Cancel, and confirming
returned 200 with an empty body and closed the dialog with no message. The
deposits-nothing half of that clause stays code-anchored — the deposit
itself is unobservable in-env — per the `DepositOrcidReview::handle()`
member-API gate below. Dialog + POST
`reviews/{submissionId}/{reviewAssignmentId}/sendToOrcid`
(`PKPReviewController::sendToOrcid`, roles Site Admin/Manager/Sub-editor) →
`APP\orcid\actions\SendReviewToOrcid` (OJS: chains
`ReconcileOrcidReviewPutCode` (JOB-034) + `DepositOrcidReview` (JOB-033);
OMP/OPS: base no-op). `DepositOrcidReview::handle()` returns unless status ∈
`REVIEW_COMPLETE_STATUSES`, member API on, and
`OrcidManager::getCity() && getCountry()` — the silent City+country
requirement; public-scope token → dispatches `SendUpdateScopeMail`
(JOB-020). Publication-time review deposits:
`PKPSendSubmissionToOrcid::depositReviewsForSubmission()`. Live-probed
2026-08-07 (OJS + OMP): dialog title "Send Review To ORCID", message "Send
this review to the reviewer's ORCID?", OK/Cancel; confirming succeeded with
no on-screen feedback of any kind. Live-probed 2026-10-16 (OJS, two runs;
Rule 12, Fields "City"): Member Sandbox, country Canada, a completed
review by a member-scope verified reviewer: with City "Burnaby", "OK"
answered 200 `[]` with no notice, at once or 5.5 seconds later, and the
queued `DepositOrcidReview` tried `…/v3.0/<iD>/peer-review`; with City
empty, the same answer and silence, the job ending without contacting
ORCID (no failed row); with City set and no country, finding OJS1.
Publishing the reviewed article queued one `DepositOrcidReview` per
reviewer, only the completed review's trying ORCID. Public Sandbox: the
completed review's row offered the entry, "OK" 200, the job ending with
no failed row. OMP (two runs): the entry on a verified reviewer's row
for the Site Administrator and the Press Manager, "OK" 200, nothing
queued; OPS has no Reviewers panel. Live-probed 2026-12-24 (OJS, OMP; K4;
Rule 12): the entry for the Site Administrator, the manager, an Editor, an
assigned Section Editor (Series Editor) and an assigned Assistant (Funding
Coordinator), on a completed, an accepted and a declined review; "OK" 200
and silent for the first three, refused for the last two (finding A32).
OJS, Member Sandbox: with City, country and "Online ISSN" set the review
went out once; pressed again, it went as an update of the same entry;
without the City nothing was sent and nothing failed; without the country,
finding OJS1; without the ISSN, finding OJS3. Under Public Sandbox, with
ORCID turned off, and for an incomplete review, nothing was sent and
nothing failed.

<a id="fn-h"></a>
**h** — Display value/icons: `Identity::getOrcidDisplayValue()` appends
`orcid.unauthenticated` ("(unauthenticated)") for an unverified iD; solid
(`orcid.svg`) vs hollow (`orcid_unauthenticated.svg`) icon on the same
guard. Live-probed 2026-08-07 (OJS, reviewer list instance of the same
display logic): unauthenticated case rendered the hollow icon + suffixed
link, verified case the solid icon + bare iD link.

<a id="fn-i"></a>
**i** — Registration: `RegistrationForm::fetch()` assigns the block only for
context registration (`$request->getContext() !== null` — code comment);
`orcidProfile.tpl` register variant renders hidden `orcid` field + connect
button. The popup's completion: note p. Live-probed
2026-08-07 (OJS): the block renders at the top of the journal registration
form and the form submits without it; the site-level registration page
shows none. Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs
each, signed out): `#connect-orcid-button` was the first control of
`form#register`, with "What is ORCID?" beside it; the form filled and
"Register" pressed without it answered "Registration complete", and the
new account's Identity tab offered "Create or Connect your ORCID iD";
the site's `index/user/register` had no ORCID block. The popup's return
`…/orcid/authorizeOrcid?targetOp=register&code=…` answered 500 with a
blank popup (finding A18). Live-probed 2026-10-19 (OJS, OMP, OPS on
`main` and `stable-3_5_0`, each on a freshly loaded dataset), with a
local stand-in answering ORCID's token request `401`
`{"error":"invalid_client","error_description":"Client not found: APP-TEST"}`:
the same register return answered 200 with a script whose first line,
`opener.pkp.eventBus.$emit("notify", "ORCID authorization failed:
Client not found: APP-TEST. Reason: invalid_client.", …)`, threw
`TypeError: Cannot read properties of undefined (reading 'eventBus')`
in the popup, since the reader-side registration page carries no
`pkp.eventBus` (`AuthorizeUserData::renderFrontendErrorNotification()`);
`window.close()` was never reached, the popup stayed open and blank,
and the form showed no notice (finding A18). On the profile the same
`401` closed the popup with Rule 6d's notice (note c). Live-probed
2026-12-24 (OJS, OMP, OPS; K2): the same script failure and blank popup
for the 401, for a return with `error=access_denied` (the stand-in
answering the token request, which carries no code, with 400) and for a
good sign-in whose record the stand-in refused with 404.

<a id="fn-j"></a>
**j** — Deposit pipeline: listener
`PKP\observers\listeners\SendSubmissionToOrcid` on `PublicationPublished`
(status published/scheduled) → `APP\orcid\actions\SendSubmissionToOrcid
::execute()`: returns unless enabled + member API + app
`canDepositSubmission()`; collects contributors with iD + unexpired token;
per author dispatches `PKP\jobs\orcid\DepositOrcidSubmission` (JOB-017) —
POST/PUT `…/work[/put-code]` with the app's work payload
(`APP\orcid\OrcidWork` over `PKPOrcidWork`; OJS adds issue data), storing
`orcidWorkPutCode` for updates; a
public-scope token instead dispatches `SendUpdateScopeMail` (JOB-020) →
the `updateScope` landing, which fails before it can resume the deposit
(finding A14). App split: OJS
`canDepositSubmission()` true (+ issue); OPS true (no reviews —
`depositReviewsForSubmission()` overridden empty); OMP false and
`getOrcidWork()` null, with `FIXME: OMP cannot deposit submissions
currently. Check can be removed once added` — finding OMP1. Author-verify
deposits: `VerifyIdentityWithOrcid::depositOrcidItem()`. An article
cannot be published without an issue: OJS `Repository::validatePublish()`
requires one. Rule 11, live-probed 2026-10-16 (OJS into
an issue, OPS; Member Sandbox; two runs each): before the publish no
ORCID job; after it `DepositOrcidSubmission` for the contributor with a
live member-scope token (tried `…/v3.0/<iD>/work`) and for one holding a
stored put-code (tried `…/work/<put-code>`, the update in place), none
for an expired token (a `RevokeOrcidToken` instead) nor for an
unauthenticated iD; the public-scope contributor's job queued
"Requesting updated ORCID record access" (finding A14). OMP, the same
seeds: nothing queued (OMP1). Rule 11's trigger and the stored
put-code, live-probed 2026-10-21 (OJS and OPS on `main` and
`stable-3_5_0`, Member Sandbox, on PKP's default test dataset; a
contributor's verified iD and member-scope token set in the database as
`VerifyIdentityWithOrcid::saveIdentityData()` stores them; ORCID's work
service answered by a local stand-in, the kept check
`shared/playwright/checks/U04/H21/deposits.js` with `work-stub.js`;
two runs per case): publishing into the published "Vol. 1 No. 2
(2014)" (OJS) or posting (OPS) queued one `DepositOrcidSubmission`,
which sent one `POST …/v3.0/<iD>/work`; on its 201 the put-code ORCID's
answer returns was stored as the author's `orcidWorkPutCode`.
Scheduling an OJS article into the unpublished "Vol. 2 No. 1 (2015)":
the confirm window read "This will be published when Vol. 2 No. 1
(2015) is published. Are you sure you want to schedule this for
publication?" with "Schedule For Publication", the publication was
stored scheduled (status 5), and the same single `POST …/work` went out
at once, the put-code stored, while the issue stayed unpublished (main
and 3.5). Sending on schedule is deliberate: the listener's
published-or-scheduled condition carries over the 3.4 ORCID Profile
plugin's `handlePublicationStatusChange()`. On `stable-3_5_0` the
search-index jobs a publish queues build the work again
(pkp/pkp-lib#10744) and send it as an update (`PUT …/work/<put-code>`),
so no second work appears (notes v6 to v8). Publishing with an
unauthenticated or duplicate iD (Cross-feature interactions): live-probed
2026-10-09 at the PR head `e29a720de0`, before its merge
(pkp/pkp-lib#13493, issue pkp/pkp-lib#13283; OJS, OMP and OPS, on PKP's
default test dataset with ORCID on Public Sandbox; the iD rows set in the database
and read on the contributor's ORCID iD field first). The final window
("Schedule For Publication"; "Post the preprint" on OPS) listed, under
"The following issues were found, but will not prevent publishing",
"Unauthenticated ORCiDs for contributors detected." for one contributor
with an unverified iD and for two contributors sharing an unverified
iD, and "Duplicate ORCiDs for contributors detected." for two
contributors sharing a verified iD; it still offered "Publish" ("Post"),
which published the publication each time.
`PKP\publication\Repository::validatePublishWarnings()` now holds the
two checks `validatePublish()` held before the PR. Live-probed 2026-12-24
(OJS, OPS; K4; Rule 11, Side effects): a contributor whose permission had
expired was sent no work, and each publish sent ORCID `oauth/revoke`
requests for the old token (two where page requests work the queue, two or
three with a command-line worker); the token stayed stored, so the next
publish or "Save" asked again. A token ORCID refused with 401 stayed
stored too: finding A38. Two contributors sharing one iD made one work;
unpublishing sent nothing; publishing again, or a new version, updated the
same work. OMP queued nothing. The publish window's two warnings were seen
in the three apps.

<a id="fn-k"></a>
**k** — Listener `PKP\observers\listeners\SendAuthorOrcidEmail` on
`DecisionAdded`: fires for `Decision::ACCEPT` and
`Decision::SKIP_EXTERNAL_REVIEW` when the context's
`orcidSendMailToAuthorsOnPublication` is set, emailing (via
`SendAuthorMail`, JOB-019) every contributor without a live token. Neither
decision exists in OPS — finding OPS1; label text —
finding A6. Listeners auto-discover from `lib/pkp/classes/observers/
listeners` in all three apps (`EventServiceProvider`). Live-probed
2026-08-07 (OJS deep, OMP spot): with the toggle on, "Accept Submission"
and "Accept and Skip Review" each delivered one "Submission ORCID" mail per
contributor alongside the decision mail; with it off, only the decision
mail arrived.
Here the listener and the job look at the token alone, not at the email
(note v4). The rest of Rule 13 was read again on 2026-12-11
(`checks/U04/SW1/sw1.js` `rule13`, OJS and OMP, two runs): Accept and
Accept and Skip Review mailed the contributors without an iD, the verified
submitter nothing, the toggle off only the decision mail; OPS offered
"Post the preprint" and "Decline Submission" (OPS1). Live-probed 2026-12-24
(OJS, OMP; K3): "Accept Submission" in the review (on OMP the External
Review) and "Accept and Skip Review" emailed the contributors with no iD,
with an unauthenticated iD and with a verified iD whose permission had
expired, and not one whose permission was live, under both APIs; the
toggle off, nobody. OMP's Internal Review: finding OMP2.

<a id="fn-l"></a>
**l** — Emails: `SendAuthorMail` picks
`OrcidRequestAuthorAuthorization` (member API; key
`ORCID_REQUEST_AUTHOR_AUTHORIZATION`, name "Requesting ORCID record
access") vs `OrcidCollectAuthorId` (public; key `ORCID_COLLECT_AUTHOR_ID`,
name "Submission ORCID"); `SendUpdateScopeMail` sends
`OrcidRequestUpdateScope` (key `ORCID_REQUEST_UPDATE_SCOPE`, name
"Requesting updated ORCID record access"). All from the
principal contact, to the contributor, with variables `authorOrcidUrl`
(single-use OAuth link; token `orcidEmailToken`) + `orcidAboutUrl`
(`OrcidVariables`). Template keys seeded in every app's
`registry/emailTemplates.xml`. Roster gaps: OPS
`classes/mail/Repository::map()` replaces the base list and includes no
ORCID mailable (finding OPS2); OJS and OMP merge lib/pkp's, which holds
all three (note v9).
Live-probed 2026-08-07: the public-API request delivered "Submission
ORCID" and the member-API request "Requesting ORCID record access" (wider
permission in its link), from the principal contact, in all three apps. On
the Emails settings screen the two rows listed then are titled by internal name
— "orcidCollectAuthorId", "orcidRequestAuthorAuthorization" — so a manager
finds them by searching "ORCID", not by the names above; the row naming
itself is the Emails-management feature's territory.
What the request emails say (Rule 14a): live-probed 2026-10-09 at the
PR head `e29a720de0`, before its merge (pkp/pkp-lib#13493, issue
pkp/pkp-lib#13283; OJS, OMP and OPS, on PKP's default test dataset, the
three ORCID
templates re-installed with `php lib/pkp/tools/installEmailTemplate.php`
before the read, since the dataset's database was installed before the
PR and its stored default bodies predate it).
"Request verification" under Public Sandbox delivered "Submission
ORCID" from the principal contact (Ramiro Vaca), opening "Dear Mark
Irvine," and reading "You have been listed as an author on a manuscript
submission "Computer Skill Requirements for New and Existing Teachers:
Implications for Policy and Practice" to Journal of Public Knowledge.";
under Member Sandbox, "Requesting ORCID record access" read "You have
been listed as an author on the manuscript submission "The influence of
lactation on the quantity and quality of cashmere production" to
Journal of Public Knowledge." Both closed "This is an automated message
from Journal of Public Knowledge." (OMP: "…to Public Knowledge Press.",
"…from Public Knowledge Press."; OPS: "…to Public Knowledge Preprint
Server.", "…from Public Knowledge Preprint Server."). The bodies end
`{$contextSignature}`, the context's `emailSignature` setting, whose
default is `default.contextSettings.emailSignature`; the `OrcidVariables`
trait no longer offers `principalContactSignature`. "Requesting updated
ORCID record access" carries the same `{$recipientName}`,
`{$submissionTitle}` and `{$contextSignature}` in its template and was
not delivered in this drive. Customized emails: on `stable-3_5_0`
datasets upgraded to the PR head (OJS, OMP, OPS), a customized
"Submission ORCID" still written with `{$authorName}` and
`{$principalContactSignature}` arrived afterwards opening "Dear Carlo
Corino,", with the journal's own sentence, no title, and the journal's
signature at the end
(`PKP\migration\upgrade\v3_5_0\I13283_RestoreDegradedOrcidFunctionality`
swaps the two variables in stored bodies and adds nothing).
Live-probed 2026-12-24 (OJS, OMP, OPS; K3): both request emails verbatim,
with the sign-in link, the "What is ORCID?" link and the principal contact
as sender; an email edited on the Emails screen (OJS, OMP) kept its
wording; a text with the older variables, put through the upgrade's own
step, arrived with the name and the signature filled in and no title.

<a id="fn-m"></a>
**m** — Riders: invitation ORCID step gate
`OrcidManager::isEnabled($context)` in `AcceptInvitationStep` (owned by
*User invitations*); invitation send-wizard note `invitation.orcid.description`
(`UserDetailsForm`, shown only when enabled); reviewer suggestions:
`ReviewerSuggestionsForm` adds plain `FieldText('orcidId')` when enabled;
reviewer-list display: see note h. Live-probed 2026-12-24 (K1): the
invitation's "Verify ORCID iD" step and the send wizard's note with ORCID
on, neither with it off (OJS, OMP, OPS); the suggestion form's "ORCID iD"
box with ORCID on, none with it off, and a bare iD refused there with "The
ORCID iD you specified is invalid. Please include the full URI (e.g.
"https://orcid.org/0000-0002-1825-0097")." (OJS, OMP); the "Add Reviewer"
list with both icons and "(unauthenticated)", with ORCID off too, and no
iD in the Reviewers table (OJS, OMP).

<a id="fn-n"></a>
**n** — French interface (Rule 17): live-probed 2026-09-28 (OJS,
OMP, OPS identical; two runs each, the interface switched to `fr_CA`
under "UI" and "Forms"): Administration › Site Settings (French address
`index/fr_CA/admin/settings`) › "Réglage du site" › "Plugiciel de profil
ORCID" showed the group label "ORCID", the two raw codes, and once ticked
"API ORCID" (default "Public"), "Identifiant ORCID du client", "Clé
secrète du client", each "Obligatoire"; Settings › Users & Roles read
"Utilisateurs-trices", "Rôles", "Options d'accès au site", "Plugiciel de
profil ORCID", its form in French with no raw code ("Activer la
fonctionnalité ORCID", "Ville", "Paramètres des courriels", "Journal des
enregistrements ORCID"). On the workflow's Contributors › "Modifier",
untranslated text keys on the contributor's ORCID iD field (its request
button and question window, the requested state and resend link, an
unauthenticated iD's note, "Delete"'s question window); "Oui" posted the request
(`orcid/requestAuthorVerification`, 200) and the removal
(`orcid/deleteForAuthor`, 200), the field then showing the requested
state or the raw request button again, the same after the form was
reopened. English controls on the same scratch journal as in Rules 8
and 8a, with the question windows titled "Request ORCID verification"
and "Delete ORCID". Cause: lib/pkp's `locale/fr_CA/user.po`, shared by
the three apps, translates `orcid.displayName` (both tab names) as
"Plugiciel de profil ORCID" and has none of `orcid.manager.siteWide.*`
nor any of the nine `orcid.field.*` messages `FieldOrcid.vue` asks for
(the ninth, `.authorEmailModal.message.noAuthor`, is the added
contributor's sentence of Rule 8, not driven in French). Live-probed
2026-12-24 (OJS, OMP, OPS; K1): both tabs named "Plugiciel de profil
ORCID" through "Change Language", "ORCID" in English.

<a id="fn-o"></a>
**o** — The two landings, live-probed 2026-10-16 (OJS, OMP, OPS on
`main`, two runs each, signed out), with ORCID's token answer stood in
locally, since the test installs reach no outside service. Success: the
request email's link returned with a code showed "ORCID Authorization",
the iD as a link with the solid icon, "Your ORCID iD has been verified
and successfully associated with the submission." and "You will now be
automatically directed back to {context name}."; 10.1 to 10.2 seconds
later (16 landings) the page was at the context's front page
(`{context}/index`). The contributor then held the verified iD and a
token, and the email token was gone. The same link returned again with a
new code answered "An ORCID iD was already stored for this submission."
and sent no token request. The "already stored" answer is also reached
by address alone, with no stand-in: a seeded verified contributor of the
context's own submission, a token it does not hold, its `author_id`, and
`state` its publication; the same address with another `author_id`
answered "Your ORCID iD could not be verified. The link is no longer
valid.". Mechanism (`frontend/pages/orcidVerify.tpl`, note f): the
success branch `orcid.verify.success` with its 10-second redirect
(`orcid.verify.success.redirect`); success clears `orcidEmailToken`
(`VerifyIdentityWithOrcid`), and `getAuthorToVerify()` sets
`orcid.verify.duplicateOrcid` when the token matches nobody and
`author_id` names a verified contributor of the `state` publication.
Live-probed 2026-12-24 (OJS, OMP, OPS; K2): the same, the front page after
10.2 to 10.3 seconds.

<a id="fn-p"></a>
**p** — Rule 7's completion and findings A3, A34 and A35, live-probed
2026-12-24 (OJS, OMP, OPS, two runs each; K2) with a stand-in for ORCID's
token and record: the popup closed, the form's five fields took the
record's values, the button was hidden and "What is ORCID?" left; the
account registered from it held `orcid` alone, no `orcidIsVerified` and no
token, and its Identity tab offered "Authorize and Connect your ORCID iD".
Mechanism: `AuthorizeUserData` case `register` fetches name, email,
country and employment from ORCID's record and fills the form fields by
script, the iD into the hidden `orcid` field (note i), hiding the connect
button; no token is stored anywhere (the
account does not exist yet), and `RegistrationForm::execute()` saves
only `$user->setOrcid(...)`, never `orcidIsVerified`. With ORCID
unreachable the registration popup's return goes blank (finding A18).

<a id="fn-q"></a>
**q** — Plugins (Rule 16): live-probed 2026-10-16 (OJS, OMP, OPS on
`main`, two runs each): Settings › Website › Plugins, its "Installed
Plugins" tab (the gallery not read), listed no ORCID row in any app (on OPS "Generic Plugins (8)", Citation Style Language to Web
Feed Plugin). Live-probed 2026-12-24 (OJS, OMP, OPS; K1): no row or text
naming ORCID there or under the site's "Installed Plugins" (on OPS 9
generic plugins on a preprint server's screen, 10 on the site's). Neither the `main` nor the `stable-3_5_0` ops checkout
holds `plugins/generic/orcidProfile`; pkp/pkp-lib#9771 removed the
bundled plugin (ops `4316a40de4`, 2024-06-07). Finding OPS3, retired.

<a id="fn-s"></a>
**s** — Scenario seeding: scratch journals/submissions via the scenario
endpoints (`POST scenarios/context`, `POST scenarios/submission`,
`scenarios.md`), one scratch context per test and app, its tag carrying app,
scenario and run, every account a `users[]` entry (`<username>@mail.test`,
password the username twice), the Journal Manager a `manager` role entry.
ORCID is enabled with dummy sandbox credentials through the context's
`orcid` key (`orcid: {}` = enabled, Public Sandbox, the dummy
`APP-TESTCLIENTID` pair; scenario 1's and scenario 7's first journal omit
the key, which leaves ORCID off; scenario 9's journal and scenario 4's
second journal pass `apiType: memberSandbox`; scenario 11's journal passes
`city` on OJS; scenario 8's two journals pass
`sendMailToAuthorsOnPublication` true and false). The OAuth exchange itself
needs orcid.org — outbound HTTP fails fast at the test config's dead-port
`[proxy]`, and no real ORCID account backs the dummy pair — so scenario
steps stop at the popup/emailed link, and deposit outcomes rest on code,
notes g and j. Verified/unauthenticated iDs are seeded directly
(`user_settings`/`author_settings`: `orcid`, `orcidIsVerified` — recipe
proven in the 2026-08-07 reviewer-list probe; since 2026-09-13 a verified
seed also stamps the access-token fields the profile popup's completion
stores, so it counts as live for Rules 11 and 13, as the 2026-09-13 OJS
serial run showed: no "Submission ORCID" to the verified submitter after
Accept beside the unverified contributor's), the iD ORCID's sandbox example
`https://sandbox.orcid.org/0000-0002-1825-0097`: a `users[]` entry with
`orcid` and `orcidIsVerified: true` is scenario 3's first user and scenario
9's first reviewer (`externalReviewer`), with `orcidIsVerified: false`
scenario 3's second user; scenario 9's second reviewer and scenario 4's
contributors carry no `orcid`; the submission seed's
`author: {orcid, orcidIsVerified}` sets the submitter's contributor record,
`false` for scenario 5's unauthenticated contributor and `true` for the
submitter of scenario 8's second submission on the toggle-on journal.
Scenario 9's submission carries `decisions: ['sendExternalReview']` and one
`reviewRounds[]` entry naming both reviewers `accepted`; the review is
completed on screen through the reviewer wizard before the row action is
pressed. Every ORCID mailable is queued mail and the fleets run with the job
runner off, so scenarios 4, 8, 11 and 12, the four that read the mail
catcher, live in each app's `tests/serial/` suite, which drains the queue
(`php lib/pkp/tools/jobs.php run`) after the action and reads Mailpit scoped
by the throwaway recipient; every silence claim (scenario 8's toggle-off
journal and its verified submitter, scenario 4's not-yet-saved contributor,
scenario 11's unpublished submission) waits on a positive control delivered
by the same drain; for that, the suites ask for scenario 4's new contributor
earlier than the scenario does, before the drain that delivers the
member-API journal's request; scenario 4's resend is pressed after a drain
has delivered the first request (a resend while it is still queued sends
nothing, A24) and read as a second "Submission ORCID" to the same
contributor after the next drain, and the email's wording read against the
contributor's seeded name, the submission's seeded title and the scratch
journal's default email signature. Scenario 4's "Deny" stands in for ORCID
by address, as note f-a2's walks did: the member-API journal's request
email, the only one its contributor is sent (each request email carries a
token of its own), holds the authorization link
(`https://sandbox.orcid.org/oauth/authorize?…&redirect_uri=…`), whose
`redirect_uri` (`{journal}/orcid/verify?token=…&state=…&author_id=…`) is
opened in a signed-out page with
`&error=access_denied&error_description=User%20denied%20access` appended,
what ORCID returns on "Deny" (without `error_description` the app fails with
a blank page); the same address is then opened again. The first journal's
two emails are told apart by their `token`. The first email's "Deny" address
is opened after the drain that delivered the second. With ORCID turned off
the second email's `redirect_uri` is opened with `&code=<any string>`
appended, what ORCID returns when access is given: the code is never sent
on, since `VerifyIdentityWithOrcid::execute()` stops at the switch, and the
email token stays, so the same email's "Deny" address still answers once
ORCID is on again. The "Deny" address itself would not do for the step with
ORCID off: `OrcidHandler::verify()` answers a denial before it reads the
switch (note f). The member-API journal's "Family Name"
is typed before "Request verification" is pressed. Scenario 4's journals set
`context.contactName` ("ORCID Contact <tag>") and `context.contactEmail`
(`contact-<tag>@mail.test`) and the request email's From is read against
them; its added contributor's address is `nova-<tag>@mail.test`, typed on
the Contributors list's add form ("Given Name", "Email address" and the
form's required "Country"; "Contributor's role" keeps its first choice where
the form shows it). A contributor copied from a throwaway account has no
country, and the form's "Save" wants one, so every "Save" on a seeded
submitter's own form (scenarios 4 and 7) also picks Canada under "Country";
scenario 5 never presses "Save": "Kowalska" is typed, the iD deleted with
"Delete" › "Yes", the form's own "Close" pressed and the contributor opened
again from the list. Scenario 8's submissions are seeded in review with
`decisions: ['sendExternalReview']`, on OMP `['skipInternalReview']`, which
opens the External Review. Scenario 7's first journal's submission is seeded
with `author: {orcid, orcidIsVerified: true}`, the contributor the Journal
Manager edits; on OJS and OMP it is in review, as scenario 8's, and the
unassigned reviewer in the "Add Reviewer" list is a `users[]` entry in
`externalReviewer` with `orcid` and `orcidIsVerified: true`. The scenario
needs no assigned reviewer (the OMP suite seeds one, `accepted`, and reads
only that the row is there): what such a row offers with ORCID off, "Send
Review To ORCID", is A1's symptom, which no test asserts. Its published
article is a second seed with `published: true` and the same `author` (on
OJS it lands in the journal's current issue). ORCID is turned on again with
the "ORCID" tab's own "Save", the box ticked and the placeholder pair typed,
before the contributor is opened again. Scenario 7's second journal is the enabled one
(`orcid: {}`), its submission seeded with no `orcid`; each journal's
Identity tab is its submitter's, a throwaway `author` entry; the site-level
Register page is the site's `index/user/register` (present because the
install hosts more than one context once any scratch context exists), and
its registration types a throwaway username `u04s7-<app>` with
`<username>@mail.test`. Scenario 6 types `{journal}/orcid/about` and
`{journal}/orcid/verify` on its first journal (`orcid: {}`) and on its
second, which passes `apiType: memberSandbox` and a `manager` entry; before
the visitor's reads that manager opens the journal's "ORCID" tab, unticks
"Enable ORCID functionality" and presses the tab's own "Save" (the save
keeps the stored "Member Sandbox", note f), and the visitor's page carries
no session. Scenario 10's submissions are three seeds by the same `author`
submitter, two `submitted: true`, the second of them with a `participants[]`
entry for the submitter (`role: 'author'`, `canChangeMetadata: true` on OJS
and OMP, `false` on OPS: the "Permissions" box the other way round), both
opened from the author's dashboard (My Submissions on OJS; where a row
offers "Edit" it is pressed, the field read and the form closed), and
`submitted: false` (a wizard-resumable draft that opens on "Details"; the
Contributors step is reached with "Continue"; the request's email is queued
mail the parallel suite never drains, so the field alone is read); its
Control signs in as the journal's `manager` entry. Scenario 1's refused save
presses the tab's "Save" with the box ticked and both credential boxes
empty, the Identity tab read in a second page of the same session; its
unsaved City is typed, the "Roles" tab opened and the "ORCID" tab reopened,
then the page left for Settings › Journal (`management/settings/context`)
and the tab reopened; its plugins read is Settings › Website › Plugins,
"Installed Plugins", searched for "ORCID" beside a row the list does show as
the positive control; its second tick of the box is never saved. Scenario
3's first user empties "Given Name" on the Identity tab, and after the
refused "OK" the seeded given name is typed back. Scenario 11's journal is
`orcid: {}` (Public Sandbox) with `context.contactName` and
`context.contactEmail` as scenario 4's; its two submissions are seeded by
two throwaway `author` submitters, each
`author: {orcid, orcidIsVerified: true}`, which on a Public Sandbox context
stores the public scope `/authenticate` (scenarios.md), so the email follows
from the API switch alone; on OJS the context carries one `issues[]` entry
and the submissions reach Production through
`decisions: ['skipExternalReview', 'sendToProduction']`, the first published
into that issue on its publication's screen (DOIs stay on, a new context's
default), and on OPS the first is posted. On OJS the context also carries
`orcid.city`, `context.country` and `onlineIssn` (Rule 12), and a third
submission carries `decisions: ['sendExternalReview']` and one
`reviewRounds[]` reviewer `completed`, a `users[]` entry in
`externalReviewer` with `orcid` and `orcidIsVerified: true`, which on a
Public Sandbox context stores the public scope as well. The API switch is
the tab's own "Save". The drain runs the deposit job, which queues the
email, and then the email; the contributor email's links are read, never
followed (A14). The reviewer's email is read after a drain that follows the
row action. Its "Deny" address is the link's `redirect_uri`
(`{journal}/orcid/updateScope?…&itemType=review&…&userIdType=user`) with the
denial's two parameters appended, opened once (a second opening is A14's
blank page). The page's text is checked to contain the denial's sentence,
which `OrcidHandler::handleUserDeniedAccess()` sets without an answer from
ORCID; then the reviewer's Identity tab and row are read. Scenario 12's
journal is `orcid: {}` (Public Sandbox); its submission's submitter carries
`author: {orcid, orcidIsVerified: false}` (the contributor with the
unauthenticated iD); the contributor without an iD, with a throwaway
address, is added on the Contributors list's add form by a `manager` entry
of the journal before the others sign in, since the submission key
`contributors[]` answers 400 on this version; the two Assistants are
throwaway `users[]` entries in an Assistant-level group, OJS and OMP
`copyeditor` (the dataset's `mfritz`, a Copyeditor, was the Assistant of
note f-a5's 2026-11-02 walk), OPS `editorialBoardMember` (that walk's OPS
Assistant), each seeded on the submission through `participants[]` with
`canChangeMetadata: true` for the first and `false` for the second (the
"Permissions" box, scenarios.md); the Section Editor is a `sectionEditor`
entry seeded there the same way with `canChangeMetadata: false`. The request
is read as one "Submission ORCID" to the added contributor's address after a
drain; the field's own state after either press is never asserted (A5), the
delete being read on the form reopened after a reload. Site-level ORCID
stays off throughout: Site Settings → ORCID is a shared singleton across
every parallel worker and fleet.

<a id="fn-a1"></a>
**f-a1** — `useReviewerManagerConfig.js` "ORCID reviewer deposit" block:
`if (reviewAssignment.reviewerHasOrcid && pkp.const.REVIEW_ASSIGNMENT_STATUS_COMPLETE)`
— compares nothing to `reviewAssignment.statusId`; the constant (numeric,
non-zero) makes the guard `reviewerHasOrcid`-only. Deposit-side re-check:
`DepositOrcidReview::handle()` early-returns for incomplete statuses
(note g), so the UI offer outruns the deposit. Live-probed 2026-08-07: on
an incomplete review's row the action is offered for a verified-iD
reviewer and absent for a no-iD reviewer (OJS); confirming on a completed
review succeeded with no feedback of any kind; a Press Manager gets the
same action, dialog and silent success (OMP — base `SendReviewToOrcid` is
a no-op there). Live-probed 2026-10-16 (OMP, two runs): the Site
Administrator is offered it too (note g). Live-probed 2026-12-24 (OJS,
OMP; K4): offered on a completed, an accepted and a declined review; the
silence is the Site Administrator's and a manager's, an assigned Section
Editor or Assistant being refused (finding A32); with ORCID turned off the
entry stayed and "OK" answered 200, nothing sent and nothing failed (note
v2).
Issue report: [pkp-e2e#684](https://github.com/pkp/e2e/issues/684) ([docs/issues/U27-A1-send-review-to-orcid-offered-before-complete.md](../../../../docs/issues/U27-A1-send-review-to-orcid-offered-before-complete.md)).
Issue report: [pkp-e2e#736](https://github.com/pkp/e2e/issues/736) ([docs/issues/U04-A1-send-review-to-orcid-confirms-in-silence.md](../../../../docs/issues/U04-A1-send-review-to-orcid-confirms-in-silence.md)).

<a id="fn-a2"></a>
**f-a2** — `orcidVerify.tpl` denied branch: `{translate
key="orcid.authDenied"}`; no `msgid "orcid.authDenied"` exists in any
`locale/` tree (the defined key is `orcid.verify.denied`, which nothing
renders). Missing keys render as `##orcid.authDenied##`. The branch is
reached without ORCID's consent screen: "Deny" there only returns the
browser to the authorization link's `redirect_uri`
(`{journal}/orcid/verify?token=…&state=…&author_id=…`) with
`error=access_denied&error_description=…` appended, and that address,
read from the verification email and opened directly, lands on the branch
(`OrcidHandler::verify()` → `handleUserDeniedAccess()`; `error_description`
is required). Live-probed 2026-10-03 on `main` and `stable-3_5_0`, OJS, OMP and
OPS, signed out, on the default datasets with a Member Sandbox placeholder
client (kept walk
`shared/playwright/checks/issues/orcid-denied-page-raw-placeholder/walk.js`):
under "ORCID Authorization" the failure box read `##orcid.authDenied##`,
then the `orcid.failure.contact` line; the page answered 200 with no
console error; a denial carrying a token no contributor holds showed the
generic "could not be verified" failure instead. ORCID's consent screen
itself was not driven (orcid.org is unreachable through the dead-port
`[proxy]`, and the placeholder client would be refused).
pkp/pkp-lib#13861 (`aa38b5c7bc`, 2026-11-26, for pkp/pkp-lib#13527)
points the branch at the defined key,
`{translate key="orcid.verify.denied"}`. The same change was driven on
2026-11-25 on OJS on the development line, before its merge (the kept
script `shared/playwright/checks/sync/pkp-lib-13527/walk.js`, step
`orcid`): under "ORCID Authorization" the page read "You denied access to
your ORCID record." then the `orcid.failure.contact` line, no raw key on
the page. A2 is retired.

<a id="fn-a3"></a>
**f-a3** — Live-probed 2026-12-24 with a stand-in for ORCID (note p): the new account stored the iD alone. `AuthorizeUserData` case `register` only fills form
fields; `RegistrationForm::execute()` stores `orcid` without
`orcidIsVerified` or token data. Contrast case `profile`, which stores the
full verified set. The follow-up state (hollow icon + "Authorize and
Connect") is the note-c authorise variant.

<a id="fn-a4"></a>
**f-a4** — `orcidProfile.tpl`: the about link carries
`onclick="return openORCID();"` — `openORCID()` opens the OAuth popup and
returns false, cancelling navigation. Affects profile and register variants
(both render the same capture). Live-probed 2026-08-07 (OJS Identity tab):
the click opened the sign-in popup and never navigated; `/orcid/about`
typed directly renders the page.
Issue report: [pkp-e2e#729](https://github.com/pkp/e2e/issues/729) ([docs/issues/U04-A4-what-is-orcid-link-opens-sign-in.md](../../../../docs/issues/U04-A4-what-is-orcid-link-opens-sign-in.md)).

<a id="fn-a5"></a>
**f-a5** — Note e: API-029's role middleware (site admin / manager /
sub-editor / author / assistant) + `hasEditPermissions()`. Until
`2df92e91c4` (2026-10-22) the middleware left Assistants out while the
contributor form admitted them, and the field hid that refusal the same
way; that refusal is gone here (pkp-e2e#750, closed).
Walked 2026-11-03 on OJS, OMP and OPS, `stable-3_5_0` included, with `checks/issues/assistant-orcid-controls-refused/walk-signed-out.js`: `dbarnes` opens a contributor's "Edit", signs out in a second tab, and "Request verification" or "Delete" in the first answers `403` ("The form could not be submitted. You may have been logged out. Please reload the page and try again."), while the field reads "ORCID Verification has been requested!" or shows the iD gone; nothing is sent or removed. `FieldOrcid.vue` tests the `isSuccess` ref without `.value`; the report's fix, tried, leaves the field unchanged after both refusals.
Issue reports: the field's state, [pkp-e2e#749](https://github.com/pkp/e2e/issues/749) ([docs/issues/U04-A5-orcid-field-refusal-shown-as-done.md](../../../../docs/issues/U04-A5-orcid-field-refusal-shown-as-done.md)); the server's refusal, [pkp-e2e#750](https://github.com/pkp/e2e/issues/750) (closed 2026-11-02, fixed by pkp/pkp-lib#13517). The first was walked again on `stable-3_5_0` on 2026-11-27, the three apps. The five refusals and their texts, 2026-12-24: note v10.

<a id="fn-a6"></a>
**f-a6** — Label `orcid.manager.settings.sendMailToAuthorsOnPublication`
(verbatim in Fields & validation); trigger note k (accept + skip-review,
not copyediting entry, not publication); the constant's own name says
"OnPublication". Docs-vs-behavior only; no code defect. Label
live-confirmed identical in all three apps and trigger live-confirmed
(note k), 2026-08-07 and 2026-12-24; publishing with the toggle on sent no
request (OJS, OMP; K3).

<a id="fn-a8"></a>
**f-a8** — The closing line is the shared tail string of the verification
landing (`orcid.failure.contact`, note f) — no per-app recast. Live-probed
2026-08-07: the OMP and OPS `/orcid/verify` pages both close with the
sentence verbatim, "journal manager" unchanged. The languages, counted
2026-12-24 in lib/pkp's `locale/*/user.po` (a read of the files, not of a
screen): 37 hold `orcid.failure.contact`, English included; Greek names
only "the Administrator".
Issue report: [pkp-e2e#738](https://github.com/pkp/e2e/issues/738) ([docs/issues/U04-A8-orcid-failure-page-says-journal-manager.md](../../../../docs/issues/U04-A8-orcid-failure-page-says-journal-manager.md)).

<a id="fn-a11"></a>
**f-a11** — Note n (the tabs, the locale cause). Seen
identically on OJS, OMP and OPS in two runs, 2026-09-28; the English
interface is the control (note b). The run records list a server error on
every Site Settings load, from the Plugin Gallery's list
([Plugins management A1](U62-plugins-management.md#a1)); the ORCID tab
itself failed nothing, so the entry carries no crash word.
Issue report: [pkp-e2e#739](https://github.com/pkp/e2e/issues/739) ([docs/issues/U04-A11-orcid-tabs-named-after-old-plugin.md](../../../../docs/issues/U04-A11-orcid-tabs-named-after-old-plugin.md)).

<a id="fn-a13"></a>
**f-a13** — Note d: `identityForm.tpl` renders `#deleteOrcidButton` and its
confirmation only under `{if $orcid && $orcidAuthenticated}`; the
unauthenticated branch of `orcidProfile.tpl` renders the hollow-icon link
and the `orcid.authorise` button and nothing else. Contrast note e:
`FieldOrcid.vue` offers its delete button for an unverified iD beside
`orcid.field.unverified.shouldRequest`. Live-probed 2026-10-01 (OJS, two runs;
the `orcid` phase of `shared/playwright/checks/U14/Ks01/ks01.js`): a
throwaway Reader seeded with an unverified iD, signed in on a journal with
ORCID on, found no "Delete" on the Identity tab, while a second Reader's
verified iD offered it. OMP and OPS were not walked by that check; both
templates are identical in their lib/pkp, with no app override, and each
app's scenario 3 test already expects no `#deleteOrcidButton` on the
second user's unauthenticated tab.

<a id="fn-a14"></a>
**f-a14** — Live-probed 2026-10-05 on `main` (OJS and OPS, two runs each)
and `stable-3_5_0` (OJS and OPS, two runs each), signed out: a scratch
context on Public Sandbox (dummy `APP-TESTCLIENTID` pair) with a
submission whose contributor seed carries `orcid` and `orcidIsVerified:
true` (token scope `/authenticate`); the ORCID tab switched to "Member
Sandbox" on screen and saved; the article published on screen
("Schedule For Publication" › "Publish"; OPS "Post"); the queue drained
(`DepositOrcidSubmission`, then `SendUpdateScopeMail`). The contributor
received "Requesting updated ORCID record access" from the principal
contact ("Site Admin" on the scratch context), with ORCID's authorize
address twice (scope `/activities/update`) and the What-is-ORCID link;
ORCID's service is not needed for this half. Its `redirect_uri`,
`…/orcid/updateScope?token=…&itemId=…&itemType=work&userId=…&userIdType=author`
(no `state`), opened with `error=access_denied&error_description=…`
(Deny) or with `code=…` (Authorize), answered 500 with an empty page
every time, the server log reading "Uncaught TypeError:
PKP\orcid\actions\VerifyIdentityWithOrcid::__construct(): Argument #1
($identity) must be of type PKP\identity\Identity, null given, called in
…/lib/pkp/pages/orcid/OrcidHandler.php"; afterwards the contributor's
scope was still `/authenticate`, no `orcidAccessDenied` was stored and
the email token remained. OMP (no deposits, so no email): the same
address typed answered the same 500 on `main` and 3.5. Controls: on the
same contexts the verification request's link (`…/orcid/verify?…&state=…`)
returned the same two ways answered the "ORCID Authorization" page (200),
and `updateScope` typed bare answered the "no longer valid" page (200).
Mechanism: `SendUpdateScopeMail::handle()` builds the link without
`state`; `OrcidHandler::updateScope()` → `getIdentityToVerify()` →
`getAuthorToVerify()` filters the publication's authors by `state`, finds
none, prepares the failure (`handleNoAuthorWithToken()`) and goes on,
since `itemType` is set, to `new VerifyIdentityWithOrcid(null, …)`. The
handler and the job are the same on `stable-3_5_0`. A reviewer's
re-authorization (OJS `DepositOrcidReview` dispatches the same email
with `itemType=review`; `getReviewerToVerify()` looks the user up by
`userId` and token, without `state`), live-probed 2026-12-24 (OJS, two
runs; K4; Rule 14b): the link returned with a code showed the success
sentence, stored the scope `/activities/update` and sent one new review;
the row's "Send Review To ORCID" then sent an update, and the link
returned a second time worked again, since a success leaves the reviewer's
`orcidEmailToken`. Returned with `error=access_denied`, it opened
the "ORCID Authorization" page, which included "You denied access to your
ORCID record.", and left the account its `orcid` and `orcidIsVerified`
without token, scope or `orcidEmailToken`, and `orcidAccessDenied` stored; the row still offered
the entry, whose "OK" sent nothing. The same link returned again answered
500 with an empty page, the log line above, `$identity` being null once the
token is gone. The contributor's half was driven again the same day (OJS,
OPS): both answers blank, nothing stored.
Issue report: [pkp-e2e#932](https://github.com/pkp/e2e/issues/932) ([docs/issues/U04-A14-orcid-reauthorization-link-blank-page.md](../../../../docs/issues/U04-A14-orcid-reauthorization-link-blank-page.md)).

<a id="fn-a15"></a>
**f-a15** — Live-probed 2026-10-05 (OJS, OMP, OPS on `main`, two runs,
signed out and as Site Administrator, Journal Manager and Author; on
`stable-3_5_0` signed out, the same): the `<title>` of `…/orcid/about`,
`…/orcid/verify` and `…/orcid/updateScope` read "| {context name}",
while the same context's "About the Journal" ("About the Press", "About
the Server") and "Login" pages read "About the Journal | {context name}"
and "Login | {context name}". Cause: `orcidAbout.tpl` and
`orcidVerify.tpl` include `frontend/components/header.tpl` without a
`pageTitle` (contrast `userLogin.tpl`, `pageTitle="user.login"`).
Live-probed 2026-12-01 (OJS, OMP, OPS on `main` and `stable-3_5_0`, two
runs each, signed out, "Enable ORCID functionality site-wide" ticked
with the Public API and placeholder credentials, then restored): the
site-level `/index.php/index/en/orcid/about` answered 200 with an empty
`<title>`; `headerHead.tpl` adds "| {name}" only with a context, and
there is none at the site level.
`OrcidHandler::about()`, `verify()` and `updateScope()` assign no
`pageTitle` either.
Issue report: [pkp-e2e#933](https://github.com/pkp/e2e/issues/933) ([docs/issues/U04-A15-orcid-pages-tab-no-page-name.md](../../../../docs/issues/U04-A15-orcid-pages-tab-no-page-name.md)).

<a id="fn-a16"></a>
**f-a16** — Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs
each): the tab's choices "Errors" and "All" with the description quoted
in the entry; with "Errors" saved, a typed
`{journal}/orcid/verify?token=<none>&state=1&author_id=1` wrote
`production.ERROR: OrcidHandler::verify = No author found with supplied
token` to the feature's log (here `<files_dir>/orcid.log`, note v3); with
"All" saved, the same visit wrote nothing. Under "All", publishing wrote
`production.INFO` lines from the publish request ("Request body (without
put-code): …", "Submitting reviews for submission …"; OJS, OPS); the
drained deposits and token revocations wrote no ORCID information line
at either level, while their connection failures appeared as
`production.ERROR: cURL error 7 … for https://…orcid.org/…` at both.
Mechanism: `OrcidManager::logError()` returns unless the level is
`ERROR`, `logInfo()` unless it is `INFO`; a job run from the command line has no
request, so `getLogLevel()` falls back to `ERROR`. Jobs run at the end of
page requests, or by the task runner on page visits, have one and follow
the setting (2026-12-24, note v3).

<a id="fn-a17"></a>
**f-a17** — Live-probed 2026-10-16 (OJS three runs, OMP and OPS two each,
on `main`; the site record put back after each window): with "Enable
ORCID functionality site-wide" ticked and saved (Public Sandbox,
`APP-TEST`), "Save" on the tab of a journal whose own ORCID was off
posted `orcidEnabled=true&orcidCity=…&orcidSendMailToAuthorsOnPublication=false&orcidLogLevel=ERROR`
(200) and stored `orcidEnabled=1` beside an empty `orcidClientId`.
Site-wide unticked, the journal's rows were unchanged, its Identity tab
and Register page offered "Create or Connect your ORCID iD", and the
sign-in address behind it carried an empty `client_id`. Mechanism:
`OrcidSettingsForm` gives the disabled enable option the value true
while `OrcidManager::isGloballyConfigured()`, and the form posts it.
Live-probed 2026-12-24 (OJS, OMP, OPS; K1): the same, the "Submission
ORCID" email's link carrying the empty `client_id` too; "Save" on the
journal's tab afterwards showed "This field is required." under "Client
ID" and "Client Secret" and sent no request.
Issue report: [pkp-e2e#1006](https://github.com/pkp/e2e/issues/1006) ([docs/issues/U04-A17-orcid-locked-tab-save-switches-journal-on.md](../../../../docs/issues/U04-A17-orcid-locked-tab-save-switches-journal-on.md)).

<a id="fn-a18"></a>
**f-a18** — Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs
each, OJS a third), ORCID unreachable through the test config's
dead-port `[proxy]`: the popup's returns
`{journal}/orcid/authorizeOrcid?targetOp=profile&code=…`,
`…?targetOp=profile&error=access_denied&error_description=…` and
`…?targetOp=register&code=…` answered 500 with an empty page, the popup
stayed open, the profile's notices were empty and no setting changed;
the server log read "PHP Fatal error: Uncaught
GuzzleHttp\Exception\ConnectException: cURL error 7: Failed to connect to
pub.sandbox.orcid.org port 443 … for
https://pub.sandbox.orcid.org/oauth/token". With a local stand-in for
ORCID's token answer (two runs per app), a token request answered 500
gave the same blank, open popup and no notice ("Uncaught
GuzzleHttp\Exception\ServerException: Server error: `POST
https://pub.sandbox.orcid.org/oauth/token` resulted in a `500 Internal
Server Error` response"); a 401 gave Rule 6d's notice (note c).
Mechanism: `AuthorizeUserData::execute()` catches only the token
request's `ClientException`, ORCID's refusals. Live-probed 2026-12-24 (OJS,
OMP, OPS; K2): ORCID unreachable, a 500 and a 401, on the profile and on
the registration page, the same; and on the registration page a denial and
a refused record, each ending in the script failure of note i.
Issue report: [pkp-e2e#1007](https://github.com/pkp/e2e/issues/1007) ([docs/issues/U04-A18-orcid-popup-blank-when-orcid-unreachable.md](../../../../docs/issues/U04-A18-orcid-popup-blank-when-orcid-unreachable.md)).

<a id="fn-a19"></a>
**f-a19** — Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs
each): a user with a verified iD typed "VeraChanged" over "Vera" in
"Given Name", then pressed "Delete" and "OK": the tab and a reload read
"Vera", the stored name stayed "Vera", the iD was removed, no notice.
Control: the same unsaved change and another profile tab pressed asked
"The data on this form has changed. Do you wish to continue without
saving?". Live-probed 2026-12-24 (OJS, OMP, OPS; K2): the same for
"Delete"; a completed ORCID sign-in over a typed "Given Name" brought the
stored one back with no question. Leaving the profile for another page
with the change unsaved brought up the browser's own leave-page question,
which still came after the completed sign-in, with nothing unsaved left.

<a id="fn-a20"></a>
**f-a20** — Live-probed 2026-10-16 (OJS, OMP, OPS on `main`, two runs
each): "Delete" › "Yes" beside a contributor's unauthenticated iD
(`orcid/deleteForAuthor`, 200) queued `RevokeOrcidToken` as the verified
one's did; drained, both tried `https://sandbox.orcid.org/oauth/revoke`
(and failed at the test config's dead-port `[proxy]`).
`OrcidController::deleteForAuthor()` calls
`OrcidManager::removeOrcidAccessToken()`, which dispatches
the job whatever the iD's state; the job posts whatever
`orcidAccessToken` holds, here nothing.

<a id="fn-a21"></a>
**f-a21** — Live-probed 2026-10-16 (OJS and OPS on `main`, two runs
each): the "Requesting updated ORCID record access" email delivered
after a publish (note f-a14's setup) read "…and we require updateded
permissions to add your contribution to your ORCID profile.". The text
is `emails.orcidRequestUpdateScope.body` in lib/pkp's
`locale/en/emails.po`, shared by the three apps, the same on
`stable-3_5_0`.
Issue report: [pkp-e2e#1008](https://github.com/pkp/e2e/issues/1008) ([docs/issues/U04-A21-orcid-update-scope-email-updateded.md](../../../../docs/issues/U04-A21-orcid-update-scope-email-updateded.md)).

<a id="fn-a22"></a>
**f-a22** — The landings: note f (live-probed 2026-10-16, OJS, OMP,
OPS, two runs each). `frontend/pages/orcidVerify.tpl` shows
`orcid.verify.sendSubmissionToOrcid.success` ("The submission has been
added to your ORCID record.") only under `$sendSubmission`, which
`OrcidHandler::verify()` assigns false and nothing sets otherwise
(`VerifyIdentityWithOrcid` sets only `sendSubmissionSuccess`), on `main`
and on `stable-3_5_0`.
Issue report: [pkp-e2e#1009](https://github.com/pkp/e2e/issues/1009) ([docs/issues/U04-A22-orcid-landing-silent-on-deposit.md](../../../../docs/issues/U04-A22-orcid-landing-silent-on-deposit.md)).

<a id="fn-a24"></a>
**f-a24** — Test run 2026-10-26 (OMP on `main`, scenario 4 run alone in
the serial suite, job runner off): "Request verification" confirmed,
then "Resend Verification Email" confirmed before any queue drain, then
one drain: the contributor's mailbox held one "Submission ORCID", not
two; the field read "ORCID Verification has been requested!" with the
resend link throughout. OPS's test run the same day saw the same.
`OrcidController::requestAuthorVerification()` dispatches
`PKP\jobs\orcid\SendAuthorMail` on every press, and the job implements
`ShouldBeUnique` with `uniqueId()` the author id, so a second dispatch
while the first is still queued is dropped. The shipped
`config.TEMPLATE.inc.php` sets `[queues] job_runner = On`, which runs
jobs at the end of each request; the docs' "deploy-jobs" page advises a
worker or cron instead for high-volume sites. Live-probed 2026-12-24 (OJS,
OMP, OPS; K3): request and resend before a drain, one job and one email;
request, drain, resend, drain, two emails; with `job_runner = On`, a resend
pressed at once sent a second. The suites' scenario 4 drains the queue
between the request and the resend.

<a id="fn-a25"></a>
**f-a25** — Walked 2026-11-27 on `stable-3_5_0`, all three apps, on PKP's
default test dataset, the person's email emptied in the database (kept
script
`shared/playwright/checks/issues/assistant-orcid-controls-refused/walk-refused-at-once.js`,
steps 16 and 17 of the A5 report): "Request verification" › "Yes" answered
200 and stored `orcidVerificationRequested`, and the queued
`SendAuthorMail` failed with `Email "" does not comply with addr-spec of
RFC 2822.`, so nothing was delivered. `authors.email` cannot be null here,
and the author schema requires a value, so the form and an edit by a
program both refuse an empty one; which route leaves a contributor without
an email on a real install is not established. The Accept half (Rule 13)
and a second drive: note v4 (2026-12-24).

<a id="fn-a28"></a>
**f-a28** — Live-probed 2026-11-30 (OJS, OMP, OPS on `main`, two runs
each, signed out): `GET /index.php/index/en/orcid/about` answered 500
with an empty body and an empty `<title>`; the server log read "PHP
Fatal error: Uncaught Error: Call to a member function getData() on
null" in `lib/pkp/classes/orcid/OrcidManager.php`. Each context's own
`orcid/about` answered 200 in the same runs (note f). Cause:
`OrcidHandler::about()` passes the site's missing context to
`OrcidManager::isMemberApiEnabled()`, whose `getApiType()` falls back to
the request's context, also none at the site level, and calls
`getData()` on it. With the site-wide switch on, `getApiType()` reads
the site's setting and never reaches that call. Live-probed 2026-12-01
(OJS, OMP, OPS on `main` and `stable-3_5_0`, two runs each, signed
out): unticked as the test installs load, the address answered 500 (the
same log line, `OrcidManager.php` on both lines); with "Enable ORCID
functionality site-wide" ticked (Public, placeholder credentials) it
answered 200 with the site header, h2 "What is ORCID?" and both
sections (its tab empty that day, note f-a15); unticked again, 500. The ORCID emails link the context's address, never the site's
(note f).
Issue report: [pkp-e2e#1122](https://github.com/pkp/e2e/issues/1122) ([docs/issues/U04-A28-orcid-about-site-level-blank-page.md](../../../../docs/issues/U04-A28-orcid-about-site-level-blank-page.md)).

<a id="fn-a29"></a>
**f-a29** — Live-probed 2026-11-30 (OJS, OMP, OPS on `main`, two runs
each, signed out and as a signed-in Author, every outside request
logged): the section's `<img alt="iD icon">` has `src`
`https://info.orcid.org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png`;
the browser fetched it (200, drawn 16×16), the page's only request to
another host. With every outside request refused
(`net::ERR_INTERNET_DISCONNECTED`) the image did not load (natural
width 0, a 62×20 box showing its alt text) and the console logged
"Failed to load resource". The `<img>` sits inside the translated
string `orcid.about.display` (`lib/pkp/locale/en/user.po`). Counted
2026-12-24 in lib/pkp's `locale/*/user.po`, each address then requested
(the pages themselves not opened in those languages): 32 languages carry
an image, English included; 22 the address above, Arabic among them since
`4d39123263` (2026-12-22, pkp/pkp-lib#14083); 7 (Greek, Finnish, French,
Hungarian, Dutch, Polish, Brazilian Portuguese) an older `orcid.org` one
that still answers with the image; 3 (Georgian, Vietnamese, Norwegian
Bokmål) one that answers 404. `OrcidHandler::about()` already assigns the install's own
icon (`orcidIcon`, `OrcidManager::getIcon()`,
`lib/pkp/templates/images/orcid.svg`) to `orcidAbout.tpl`, which does
not use it.
Issue report: [pkp-e2e#1123](https://github.com/pkp/e2e/issues/1123) ([docs/issues/U04-A29-orcid-about-icon-from-orcid-site.md](../../../../docs/issues/U04-A29-orcid-about-icon-from-orcid-site.md)).

<a id="fn-a30"></a>
**f-a30** — Live-probed 2026-11-30 (OMP, OPS on `main`, two runs each,
signed out, Public Sandbox): the section after h3 "Where are ORCID iDs
displayed?" read the sentence quoted, the words OJS shows. The string is
the shared `orcid.about.display` (`lib/pkp/locale/en/user.po`); neither
OMP nor OPS overrides it or `orcidAbout.tpl`. The same journal wording
in the landing's closing line: finding A8 (note f-a8).

<a id="fn-a31"></a>
**f-a31** — Live-probed 2026-12-01 (OJS, OMP, OPS on `main` and
`stable-3_5_0`, two runs each; signed out, as `admin` and as `dbarnes`;
"Enable ORCID functionality site-wide" unticked as the test installs
load, and ticked with the Public API and placeholder credentials):
`GET /index.php/index/en/orcid/verify` answered 500 with an empty body
and an empty `<title>`, bare and with each parameter set of note f
(stale, truncated, ORCID's Deny return). Every read logged "Uncaught
Error: Call to a member function getName() on null" in
`lib/pkp/pages/orcid/OrcidHandler.php`. Cause: `OrcidHandler::verify()`
assigns `contextName` from `$request->getContext()->getName(…)` with no
check for a context; `updateScope()` does the same (code only: no
screen, link or email leads to its site-level address). Both came with
pkp/pkp-lib#10319 (48d38e0a9a, 2024-08-28), on `main` and
`stable-3_5_0`. Unlike A28 (`OrcidHandler::about()` failing in
`OrcidManager::getApiType()`), the site-wide switch does not bypass it.
Issue report: [pkp-e2e#1126](https://github.com/pkp/e2e/issues/1126) ([docs/issues/U04-A31-orcid-verify-site-level-blank-page.md](../../../../docs/issues/U04-A31-orcid-verify-site-level-blank-page.md)).

<a id="fn-a32"></a>
**f-a32** — Live-probed 2026-12-24 (OJS, OMP, two runs each; K4): an
assigned Section Editor (Series Editor) and an assigned Assistant (Funding
Coordinator) had "Send Review To ORCID" on a completed and on an
incomplete review's row; "OK" posted `reviews/{id}/{id}/sendToOrcid`,
answered 401, and the window "Error" opened with the text quoted; nothing
was queued. Control: the same assignment on an account that is also an
External Reviewer answered 200. Cause:
`PKPReviewController::getRouteGroupMiddleware()` admits Site Administrator,
Manager and Reviewer, before the route's own list, which names the
Sub-editor; the menu entry (`useReviewerManagerConfig.js`) tests no role.

<a id="fn-a33"></a>
**f-a33** — Live-probed 2026-12-24 (OJS, OMP, OPS, two runs each; K2), an
account with no iD and one with an unauthenticated iD: the popup returned
with `error=access_denied` closed, and the profile's notice read as
quoted; nothing stored had changed. `AuthorizeUserData::execute()` never
reads `error` and requests a token without a code. The refusal was the
stand-in's (400); what ORCID itself answers to such a request was not
seen, and an answer naming an error would change the notice's text
(`getAuthErrorDisplayMessage()`).

<a id="fn-a34"></a>
**f-a34** — Live-probed 2026-12-24 (OJS, OMP, OPS, two runs each; K2), with
the stand-in's record: a full one replaced the typed names, email, country
and affiliation; one with the name alone public left "Email",
"Country" and "Affiliation", typed before, empty. `AuthorizeUserData` case
`register` writes the five values into the form's boxes whatever they
hold, an absent one as null.

<a id="fn-a35"></a>
**f-a35** — Live-probed 2026-12-24 (OJS, OMP, OPS, two runs each; K2): the
sign-in completed, "Register" pressed with two different passwords; the
form came back with a link to the iD that holds neither icon nor text,
above "Authorize and Connect your ORCID iD", the hidden `orcid` field
filled; corrected and registered, the account held the iD.
`orcidProfile.tpl` prints its `$orcid && !$orcidAuthenticated` branch, and
`RegistrationForm::fetch()` assigns neither `orcidDisplayValue` nor
`orcidUnauthenticatedIcon`.

<a id="fn-a36"></a>
**f-a36** — Live-probed 2026-12-24 (OJS, OMP, OPS, two runs each; K3),
`job_runner = Off`: "Request verification" › "Yes", then the family name
and email changed and "Save" (200, the list showing the new name); the
queue worked, the one email had gone to the old address, none to the new,
and the list showed the old family name, the form the old email. Control,
`job_runner = On`: the change stayed. `SendAuthorMail` carries the
contributor as it was when the job was queued and, with `updateAuthor`,
writes that whole copy back after sending. Rule 13's emails go out by the
same job, so a correction made after "Accept Submission" should be lost the
same way (code, not driven).
Issue report: [pkp-e2e#1327](https://github.com/pkp/e2e/issues/1327) ([docs/issues/U04-A36-orcid-waiting-email-undoes-contributor-correction.md](../../../../docs/issues/U04-A36-orcid-waiting-email-undoes-contributor-correction.md)).

<a id="fn-a37"></a>
**f-a37** — Live-probed 2026-12-24 (OJS, OMP, OPS, two runs each; K3),
`job_runner = Off`: the request confirmed, the contributor deleted from
the list, the queue worked: three "Submission ORCID" with three different
links in the mailbox, and one `SendAuthorMail` in `failed_jobs`,
"SQLSTATE[23503]: Foreign key violation … insert or update on table
"author_settings"". The job sends before it writes the contributor back
(note f-a36), and `BaseJob` allows three tries.
Issue report: [pkp-e2e#1327](https://github.com/pkp/e2e/issues/1327) ([docs/issues/U04-A36-orcid-waiting-email-undoes-contributor-correction.md](../../../../docs/issues/U04-A36-orcid-waiting-email-undoes-contributor-correction.md)).

<a id="fn-a38"></a>
**f-a38** — Live-probed 2026-12-24 (OJS, OPS, two runs each; K4), the
stand-in answering the work with 401 `invalid_token`: a publish worked at
the end of page requests sent the work twice and a "Save" once, each
refused, each leaving a failed `DepositOrcidSubmission` ("Client error:
`POST …/work` resulted in a `401 Unauthorized`"); the contributor's token
stayed stored. With a command-line worker the publish sent it once and the
"Save" failed as in note v8. A reviewer's refused token did the same with
`DepositOrcidReview` (OJS). `DepositOrcidSubmission::handle()` means to
drop the token on a 401 `invalid_token`, but the HTTP client throws
`ClientException` first, and the `catch` fails the job before that branch.

<a id="fn-ojs1"></a>
**f-ojs1** — Live-probed 2026-10-16 (OJS on `main`, two runs): Member
Sandbox, City "Burnaby", no country, a completed review by a
member-scope verified reviewer: "Send Review To ORCID" › "OK" answered
200 `[]` with no notice, and the queued `DepositOrcidReview` failed (a
`failed_jobs` row) with "OrcidManager::getCountry(): Return value must
be of type string, null returned"; control, country Canada: the job
tried `…/peer-review` (note g). `OrcidManager::getCountry()` declares a
string and returns the journal's unset `country`. Live-probed 2026-12-24
(OJS; K4): the same silence and failure, the entry under "View Failed
Jobs"; without the City the same press failed nothing. The upgraded
journal: the issue report's walk upgraded a 3.3 dataset to this version and
found no `country` stored; that `I9771_OrcidMigration` keeps the plugin's
City and leaves its Country behind is read in the code. Not seen: a 3.3
journal with both saved in the plugin, upgraded, its "ORCID" tab and
"Masthead" read before any save. The A1 issue report lists this
failure among the job's outcomes.
Issue report: [pkp-e2e#1010](https://github.com/pkp/e2e/issues/1010) ([docs/issues/U04-OJS1-orcid-review-no-country-fails-in-background.md](../../../../docs/issues/U04-OJS1-orcid-review-no-country-fails-in-background.md)).

<a id="fn-ojs3"></a>
**f-ojs3** — Live-probed 2026-12-24 (OJS, two runs; K4): Member Sandbox,
City "Burnaby", country Canada, no Online ISSN, a completed review by a
member-scope verified reviewer: "OK" answered 200 with no notice, and the
stand-in received `POST …/peer-review` with the body `[]`; with an ISSN the
body carries the reviewer role, the date, the venue and the ISSN group.
`APP\orcid\OrcidReview` returns an empty list without `onlineIssn`, and
`DepositOrcidReview::handle()` sends it. The stand-in accepts anything:
what ORCID answers to an empty entry was not seen.

<a id="fn-omp1"></a>
**f-omp1** — OMP's `classes/orcid/actions/SendSubmissionToOrcid`:
`canDepositSubmission()` returns false, `getOrcidWork()` returns null;
base `PKPSendSubmissionToOrcid::execute()` early-returns on the flag with
`FIXME … once functionality added to OMP`. Everything identity-side is the
shared lib/pkp path (empty-chain evidence: OMP adds no other ORCID
overrides). The page text is the shared lib/pkp locale
`orcid.about.howAndWhyMemberAPI`; live-probed 2026-10-05 (OMP, two runs,
the ORCID tab switched to "Member Sandbox" on screen): `orcid/about` read
the deposit sentence quoted in the entry, absent under Public Sandbox.
Live-probed 2026-10-16 (OMP, two runs in each of two checks, Member
Sandbox): publishing queued no deposit and no mail (note j); the landing
after an emailed authorization, with a local stand-in for ORCID's token
answer, read "The submission will be added to your ORCID record during
publication." for a monograph not yet published (note f). Live-probed
2026-12-24 (OMP, two runs; K4): publishing with every kind of contributor
and "Save" on the published version queued, sent and mailed nothing; both
sentences as quoted.

<a id="fn-omp2"></a>
**f-omp2** — Live-probed 2026-12-24 (OMP, two runs; K3), the toggle on,
under Public Sandbox and Member Sandbox: "Accept Submission" in the
Internal Review ended on "Submission Accepted: The submission, {title}, has
been accepted for publication and sent to the copyediting stage."; no ORCID
job was queued, and the contributors received the acceptance email alone.
Controls: "Accept Submission" in the External Review and "Accept and Skip
Review" (note k). `SendAuthorOrcidEmail::handle()` lists `Decision::ACCEPT`
and `Decision::SKIP_EXTERNAL_REVIEW`; the Internal Review's is
`Decision::ACCEPT_INTERNAL`.

<a id="fn-ops1"></a>
**f-ops1** — Note k: the trigger decisions do not exist in OPS's decision
roster; the settings form is the shared note-a component, so the toggle
renders. Live-probed 2026-08-07: the OPS ORCID tab shows the toggle with
the identical label; a submitted preprint's workflow offers only "Post the
preprint" and "Decline Submission" — no accepting decision. Live-probed
2026-12-24 (OPS; K1, K3): the same, and with the toggle on neither posting
nor declining sent a request.

<a id="fn-ops2"></a>
**f-ops2** — Note l: OPS `Repository::map()` override ("OPS uses distinct
mailables") lists no ORCID mailable while the OPS registry seeds all three
templates; same mechanism as the invitation-template gap recorded in
[User invitations](U06-user-invitations.md). Live-probed 2026-08-07: searching
"ORCID" on the OPS Emails screen returns "No items found.", while "Request
verification" on a preprint contributor delivered the "Submission ORCID"
email (positive control). Live-probed 2026-12-24 (K1): three ORCID rows on
OJS and OMP, none on OPS (note v9). The other six of the nine, listed on
OJS and not on OPS: "Change Email Address Invitation", "Submission Needs
Editor", "Submission Saved for Later", "User Invited to Role
Notification", "User Role Ended Notification" and "User Role Masthead
Visibility Update Notification".
Issue report: [pkp-e2e#519](https://github.com/pkp/e2e/issues/519) ([docs/issues/U06-OPS1-preprint-emails-list-misses-sent-emails.md](../../../../docs/issues/U06-OPS1-preprint-emails-list-misses-sent-emails.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Journal ORCID settings tab | Settings → Users & Roles → "ORCID" | AFFM-117 |
| Site ORCID settings tab | Site Settings → "ORCID" | AFFM-222 |
| Profile identity ORCID block | Profile → Identity tab | AFFU-065..066, 099..103 |
| Registration ORCID block | `{journal}/user/register` | AFFU-099..101, 103 |
| Contributor ORCID field | workflow → Contributors → add/edit | AFFU-106..110 |
| What-is-ORCID page | `{journal}/orcid/about` | AFFU-104 · ROUTE-021 |
| Verification landing | `{journal}/orcid/verify` (also `updateScope`, `authorizeOrcid`) | AFFU-105 · ROUTE-021 |
| Send Review To ORCID row action {OJS} | workflow → Review → Reviewers table row menu | AFFW-502 (dialog chrome AFFW-506 — owned by *Reviewer assignment & management*) |
| Verification-request API | `POST orcid/requestAuthorVerification/{authorId}` · `POST orcid/deleteForAuthor/{authorId}` | API-029 |
| Review deposit API {OJS} | `POST reviews/{submissionId}/{reviewAssignmentId}/sendToOrcid` | API-032 rider (owned by *Review activity & history*) |
| Request emails | keys `ORCID_COLLECT_AUTHOR_ID`, `ORCID_REQUEST_AUTHOR_AUTHORIZATION`, `ORCID_REQUEST_UPDATE_SCOPE` | MAIL-027..029 |
| Background jobs | work deposit, token revocation, author mail, scope mail | JOB-017..020 |
| Background jobs {OJS} | review deposit, put-code reconciliation | JOB-033..034 |
| Legacy plugin {OPS}, no longer bundled | `plugins/generic/orcidProfile`, removed upstream (OPS3, retired) | PLUG-021 |

## Reference — code anchors

- `lib/pkp/classes/orcid/OrcidManager.php` — enablement, API/credential resolution, token revocation
- `lib/pkp/classes/orcid/actions/` — `PKPSendSubmissionToOrcid`, `PKPSendReviewToOrcid`, `VerifyIdentityWithOrcid`, `AuthorizeUserData`
- `lib/pkp/pages/orcid/OrcidHandler.php` — verify/about/updateScope/authorizeOrcid pages
- `lib/pkp/api/v1/orcid/OrcidController.php` — contributor verification-request/delete API
- `lib/pkp/classes/components/forms/context/OrcidSettingsForm.php` · `site/OrcidSiteSettingsForm.php` · `FieldOrcid.php`
- `lib/pkp/jobs/orcid/` — `DepositOrcidSubmission`, `RevokeOrcidToken`, `SendAuthorMail`, `SendUpdateScopeMail`
- `lib/pkp/classes/observers/listeners/SendSubmissionToOrcid.php` · `SendAuthorOrcidEmail.php`
- `lib/pkp/templates/form/orcidProfile.tpl` · `user/identityForm.tpl` · `frontend/pages/orcidVerify.tpl` · `orcidAbout.tpl`
- The second sending: `lib/pkp/classes/observers/listeners/MetadataChangedListener.php` · `UpdateSubmissionInSearchIndex.php`, `lib/pkp/jobs/metadata/MetadataChangedJob.php`, `lib/pkp/jobs/submissions/UpdateSubmissionSearchJob.php`, `ArticleSearchIndex.php` (OJS) · `PreprintSearchIndex.php` (OPS)
- App layer: `{app}/classes/orcid/actions/SendSubmissionToOrcid.php` (OJS deposit+issue / OMP disabled / OPS deposit, no reviews); OJS `classes/orcid/OrcidWork.php`, `OrcidReview.php`, `jobs/orcid/DepositOrcidReview.php`, `ReconcileOrcidReviewPutCode.php`
- UI library: `src/components/Form/fields/FieldOrcid.vue` · `src/managers/ReviewerManager/useReviewerManagerConfig.js`
