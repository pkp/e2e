// Issue report U04 A14: a contributor verified under the public API follows the "Requesting
// updated ORCID record access" link after the journal (preprint server) switched to the member
// API and published their work; {OJS} a reviewer follows the same email's link. Steps: the
// report's "Steps to reproduce". Runs on PKP's default test dataset (a dataset fleet, reset
// before each walk).
//
//   MODE=steps (default)  the report's steps: ORCID on with "Member Sandbox" (screen), the
//                         contributor's public-API verification (SQL, as VerifyIdentityWithOrcid
//                         stores it), publish/post on screen, the emailed link's return address
//                         opened with ORCID's "Authorize" answer, then with its "Deny" answer,
//                         then once more (a used link).
//   MODE=reviewer (OJS)   the steps' second half: the same email to a reviewer verified under
//                         the public API ("Send Review To ORCID" on their row), its link's
//                         return address opened with "Authorize" twice; a second email, then the
//                         first one's link; the newest link with "Deny" (behind a second "?", then
//                         as OAuth sends it), each followed by "Authorize"; and
//                         the review sent once more (is there a third email?).
//   MODE=nb               the neighbour: the verification request of Rule 9 ("Request
//                         verification" on the contributor's ORCID iD field), its link's return
//                         address opened with "Authorize", then "Deny" (must answer the
//                         "ORCID Authorization" page, with the fix in and out).
//
//   MODE=granted          the success path, with fix.diff in: a second contributor on the submission,
//                         both verified under the public API; publish; the first one's link opened
//                         with "Authorize" while a local stand-in for ORCID grants the member scope
//                         and takes the work; then the second one's first link, and their newest.
//   MODE=recover          the manager's way round, same stand-in: published, the first link failed,
//                         then "Delete" and "Request verification" on the contributor's "ORCID iD"
//                         field and the new email's link opened with "Authorize".
//   Both need the fleet's server started with PHP_INI_SCAN_DIR=:<STUB_DIR>/php.
//
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> [MODE=reviewer|nb] [PROBE_RUN=…] \
//     node bin/probe.js ojs,ops shared/playwright/checks/issues/orcid-reauthorization-link-blank-page/walk.js
// OMP has no such email (a press deposits nothing), so the walk skips it.
const {forEachApp, launch, signIn, signOut, record, serverLog, sql} = require('../../../probe');
const {DEAD_PROXY, setProxy, SECOND, addContributorOnScreen, deleteIdOnScreen, startOrcid, flat, SUBJECT, REVIEWER, setOrcidMember, seedPublicVerifiedOrcid, orcidRows, seedPublicVerifiedReviewer, reviewerRows, sendReviewOnScreen, workQueue, publishOnScreen, awaitMail, readOrcidLink, openReturn, requestVerificationOnScreen} = require('./lib');

const path = require('path');
const {datasetFleet} = require('../../../dataset');

const MODE = process.env.MODE || 'steps';
const AUTHORIZE = '&code=AbC123';
const DENY = '&error=access_denied&error_description=User%20denied%20access';
// The same answer behind a second "?", as a production log in pkp/pkp-lib#13976 shows ORCID sending
// it to an address that already has a query: the app then reads no `error` at all.
const DENY_SECOND_QUERY = `?${DENY.slice(1)}`;

/** The reviewer's half, signed in as the editor; the links are opened in a window of their own. */
async function reviewer(app, page, {fact, rec, log}) {
    const {sid, username, email, name} = REVIEWER;
    const guest = await launch(app);
    try {
        fact('precondition', seedPublicVerifiedReviewer(app, username));
        const send = async (tag) => {
            const since = new Date();
            const sent = await sendReviewOnScreen(page, app, sid, name, rec, tag);
            const queue = await workQueue(guest.page, app);
            // Once the queue is empty the email has left, or none was sent.
            const m = await app.fleetMail.find({to: email, subject: 'Requesting updated ORCID record access', since, timeoutMs: 5000}).catch(() => null);
            const link = m ? await readOrcidLink(app, m) : null;
            fact(tag, {sent, queue, mail: link});
            return link && link.redirect;
        };
        const open = async (key, url, answer) => {
            fact(key, {...(await openReturn(guest.page, app, url + answer, log, rec, key)), rows: reviewerRows(app, username)});
        };
        const first = await send('email1');
        if (!first) return;
        await open('link1-authorize', first, AUTHORIZE);
        await open('link1-authorize-again', first, AUTHORIZE);
        const second = await send('email2');
        if (!second) return;
        await open('link1-after-email2', first, AUTHORIZE);
        await open('link2-deny-second-query', second, DENY_SECOND_QUERY);
        await open('link2-authorize-after-second-query', second, AUTHORIZE);
        await open('link2-deny', second, DENY);
        await open('link2-authorize-after-deny', second, AUTHORIZE);
        fact('email3', {link: await send('email3-press')});
    } finally {
        await guest.close();
    }
}

const UPDATE = 'Requesting updated ORCID record access';

/** MODE=granted and MODE=recover, signed in as the editor; the links are opened in a window of their own. */
async function granting(app, page, {fact, rec, log}) {
    const {sid, email, name} = SUBJECT[app.name];
    const configFile = path.resolve(datasetFleet(app.name, app.dataset).configFile);
    const dir = process.env.STUB_DIR || path.resolve('.reports/issues/orcid-stub');
    const orcid = await startOrcid(dir, Number(process.env.STUB_PORT || 8712), path.join(dir, `a14-${MODE}.jsonl`));
    const guest = await launch(app);
    try {
        setProxy(configFile, orcid.url);
        await orcid.set('scope=member&token=ok&work=ok');
        if (MODE === 'granted') {
            fact('added', await addContributorOnScreen(page, app, sid, SECOND));
            fact('preconditionSecond', seedPublicVerifiedOrcid(app, sid, SECOND.email, SECOND.id).rows);
        }
        fact('precondition', seedPublicVerifiedOrcid(app, sid, email).rows);
        const mail = async (to, subject, since) => {
            const m = await app.fleetMail.find({to, subject, since, timeoutMs: 5000}).catch(() => null);
            return m ? (await readOrcidLink(app, m)).redirect : null;
        };
        const open = async (key, url, id, rowsOf) => {
            await orcid.set(`orcid=${id}`);
            const from = orcid.requests().length;
            const since = new Date();
            const page1 = await openReturn(guest.page, app, url + AUTHORIZE, log, rec, key);
            const queue = await workQueue(guest.page, app);
            fact(key, {...page1, queue, orcidWasAsked: orcid.requests(from), rows: orcidRows(app, sid, rowsOf)});
            return since;
        };
        let since = new Date();
        const published = await publishOnScreen(page, app, sid, rec);
        fact('publish', {status: published.status, error: published.error, queue: await workQueue(guest.page, app), publication: sql(app, `select publication_id, status from publications where submission_id=${sid}`)});
        const first = await mail(email, UPDATE, since);
        fact('firstLink', first);
        if (!first) return;
        if (MODE === 'recover') {
            await open('link-before', first, '0000-0002-1825-0097', email);
            fact('deleted', await deleteIdOnScreen(page, app, sid, name, rec));
            fact('afterDelete', orcidRows(app, sid, email));
            since = new Date();
            fact('request', await requestVerificationOnScreen(page, app, sid, name, rec));
            await workQueue(guest.page, app);
            const verify = await mail(email, 'Requesting ORCID record access', since);
            fact('verifyLink', verify);
            if (verify) await open('verify-authorize', verify, '0000-0002-1825-0097', email);
            return;
        }
        const second1 = await mail(SECOND.email, UPDATE, since);
        fact('secondLink', second1);
        since = await open('first-authorize', first, '0000-0002-1825-0097', email);
        fact('secondRowsAfterFirst', orcidRows(app, sid, SECOND.email));
        const second2 = await mail(SECOND.email, UPDATE, since);
        fact('secondEmailedAgain', {link: second2, sameAsBefore: second1 === second2});
        if (second1) await open('second-first-link', second1, SECOND.id, SECOND.email);
        if (second2) {
            since = await open('second-newest-link', second2, SECOND.id, SECOND.email);
            fact('afterSecond', {firstEmailedAgain: await mail(email, UPDATE, since), secondEmailedAgain: await mail(SECOND.email, UPDATE, since)});
        }
    } finally {
        setProxy(configFile, DEAD_PROXY);
        orcid.stop();
        await guest.close();
    }
}

forEachApp(async (app) => {
    const tagName = MODE;
    if (!SUBJECT[app.name]) {
        record(`${tagName}-facts`, {skipped: `${app.name}: a press deposits nothing, so it sends no re-authorization email`});
        return;
    }
    if (MODE === 'reviewer' && app.name !== 'ojs') {
        record(`${tagName}-facts`, {skipped: `${app.name}: only a journal sends reviews to ORCID`});
        return;
    }
    const {sid, email, name} = SUBJECT[app.name];
    const facts = {mode: MODE, line: app.line || 'main', dataset: app.dataset};
    const fact = (k, v) => { facts[k] = v; record(`${tagName}-facts`, facts); console.log(`[${app.name} ${MODE}] ${k}:`, JSON.stringify(v).slice(0, 1500)); };
    const rec = (n, data) => record(`${tagName}-${n}`, data);
    rec.prefix = `${tagName}-`;
    const log = serverLog(app);
    const {page, close} = await launch(app);
    try {
        // Steps 1-2: ORCID on, member API, as the manager.
        await signIn(page, 'rvaca');
        try { fact('settings', await setOrcidMember(page, app, rec, {city: MODE === 'reviewer' ? 'Reykjavik' : null})); } catch (e) { fact('settingsError', flat(e.message, 400)); }
        await signOut(page);
        await signIn(page, 'dbarnes');
        const since = new Date();
        if (MODE === 'reviewer') {
            await reviewer(app, page, {fact, rec, log});
            return;
        }
        if (MODE === 'granted' || MODE === 'recover') {
            await granting(app, page, {fact, rec, log});
            return;
        }
        let message;
        if (MODE === 'steps') {
            // Precondition: verified under the public API (only ORCID's sign-in creates it).
            fact('precondition', seedPublicVerifiedOrcid(app, sid, email));
            // Steps 3-4: publish / post.
            const from = log.mark();
            fact('publish', await publishOnScreen(page, app, sid, rec));
            fact('publishLog', log.since(from).map((l) => flat(l, 400)));
            fact('publication', sql(app, `select publication_id, status from publications where submission_id=${sid} order by 1`));
            // Step 5: the email.
            message = await awaitMail(page, app, {to: email, subject: 'Requesting updated ORCID record access', since});
        } else {
            fact('request', await requestVerificationOnScreen(page, app, sid, name, rec));
            message = await awaitMail(page, app, {to: email, subject: 'Requesting ORCID record access', since});
        }
        fact('jobs', {
            jobs: sql(app, `select id, substring(payload from '"displayName":"([^"]+)"') from jobs order by id`),
            failed: sql(app, `select id, substring(payload from '"displayName":"([^"]+)"'), left(exception, 200) from failed_jobs order by id`),
        });
        if (!message) {
            fact('mail', null);
            return;
        }
        const link = await readOrcidLink(app, message);
        fact('mail', link);
        fact('before', orcidRows(app, sid, email));
        await signOut(page).catch(() => {});
        if (!link.redirect) return;
        // Step 6: ORCID's "Authorize" answer; step 7: its "Deny" answer; then the used link.
        fact('authorize', await openReturn(page, app, link.redirect + AUTHORIZE, log, rec, '06-authorize'));
        fact('afterAuthorize', orcidRows(app, sid, email));
        fact('deny', await openReturn(page, app, link.redirect + DENY, log, rec, '07-deny'));
        fact('afterDeny', orcidRows(app, sid, email));
        fact('denySecondQuery', await openReturn(page, app, link.redirect + DENY_SECOND_QUERY, log, rec, '07-deny-second-query'));
        fact('again', await openReturn(page, app, link.redirect + AUTHORIZE, log, rec, '08-again'));
        fact('afterAgain', orcidRows(app, sid, email));
    } finally {
        await close();
    }
});
