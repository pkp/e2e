// U27 "Reviewer assignment & management" on stable-3_5_0, OJS and OMP: does opening one reviewer's "Read
// Review" window move the rows of the "Reviewers" table, and does the same review's author-only file then
// carry another letter (Rule 15, A83)? Three rounds of three submitted reviews each, and a submission with
// two rounds (does the letter count the earlier round's requests?). Nothing here asserts. Ten rounds are
// seeded first and the first three walked. Seen on 2026-12-29, on an install with over a thousand review
// requests: no row moved and no letter changed in twelve rounds (six walked right after their own seed), though
// `heap`, the order the rows are stored in, did change in some. A fresh install's small table is read in that
// stored order (EXPLAIN: a sequential scan), a large one through the index: a round that keeps its order here
// says nothing about a fresh install.
// PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=tojs PKP_E2E_LINE=stable-3_5_0 node bin/probe.js ojs,omp <this file>
const fs = require('fs');
const kit = require('../../probe');
const {forEachApp, launch, signIn, idle, shot, record, tag, sql} = kit;
const {ReadReviewWindow, REVIEW_FORM_DOWNLOADS} = require('../../pages/ReadReviewPages.js');
const {workflowAddress} = require('../../support/workflow-address.js');

const NAMES = ['Adala', 'Benla', 'Cleola'];

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const J = tag('let');
    await app.api.createContext({tag: J, users: [
        {username: `${J}mg`, roles: ['manager']}, {username: `${J}au`, roles: ['author']},
        ...NAMES.map((givenName, i) => ({username: `${J}r${i}`, givenName, familyName: 'Reader', roles: ['externalReviewer']})),
    ]});
    const round = (reviewers) => ({...(isOMP ? {stage: 'external'} : {}), reviewers});
    const all = NAMES.map((_, i) => ({username: `${J}r${i}`, status: 'completed'}));
    const seed = (n, rounds) => app.api.createSubmission({tag: `${J}s${n}`, context: J, submitter: `${J}au`, title: `Study ${n} ${J}`,
        decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], reviewRounds: rounds});

    const {page, close} = await launch(app);
    const reader = await launch(app, {record: false});
    await reader.page.goto(app.url('/plugins/generic/pdfJsViewer/pdf.js/LICENSE'));
    const letterIn = async (file) => {
        const text = await reader.page.evaluate(async (b64) => {
            const lib = await import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.mjs');
            lib.GlobalWorkerOptions.workerSrc = '/plugins/generic/pdfJsViewer/pdf.js/build/pdf.worker.mjs';
            const doc = await lib.getDocument({data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))}).promise;
            return (await (await doc.getPage(1)).getTextContent()).items.map((x) => x.str).join(' ');
        }, fs.readFileSync(file).toString('base64'));
        return (text.match(/Reviewer:\s*([A-Z])\b(?!\w)/) || [null, text.slice(0, 200)])[1];
    };
    await signIn(page, `${J}mg`, {contextPath: J});
    const table = page.getByRole('table', {name: 'Reviewers', exact: true});
    const row = (name) => table.getByRole('row').filter({hasText: `${name} Reader`});
    const order = async () => (await table.getByRole('rowheader').allInnerTexts()).map((s) => s.trim().split(' ')[0]).join(' ');
    const status = async (name) => (await row(name).locator('td').first().innerText()).replace(/\s+/g, ' ').trim();
    const land = async (id) => {
        await page.goto(workflowAddress(J, id));
        await table.getByRole('rowheader').first().waitFor({timeout: 30000});
        await idle(page);
        return order();
    };
    const heap = (id) => String(sql(app, `select string_agg(u.username, ' ' order by ra.ctid) from review_assignments ra join users u on u.user_id = ra.reviewer_id where ra.submission_id = ${id}`)).trim()
        .split(' ').map((u) => NAMES[Number(u.slice(-1))]).join(' ');
    const win = new ReadReviewWindow(page);
    /** Open a review (its "Read Review", or "Review Details" once confirmed), fetch its author-only file, leave. */
    const visit = async (id, name, {download = true} = {}) => {
        const o = {opens: name, statusBefore: await status(name)};
        await win.openFromRow(row(name));
        if (download) o.letter = await letterIn(await (await win.downloadReview(REVIEW_FORM_DOWNLOADS.authorPdf)).path());
        await win.cancel();
        await idle(page);
        o.sameVisit = await order();
        o.freshLanding = await land(id);
        o.heap = heap(id);
        return o;
    };
    const ids = [];
    for (let n = 1; n <= 10; n++) ids.push((await seed(n, [round(all)])).submissionId);
    for (let n = 1; n <= 3; n++) {
        const id = ids[n - 1];
        const o = {id, landing: await land(id), again: await land(id), heap: heap(id), visits: []};
        o.visits.push(await visit(id, 'Adala'));
        o.visits.push(await visit(id, 'Benla', {download: false}));
        o.visits.push(await visit(id, 'Adala'));
        o.visits.push(await visit(id, 'Cleola', {download: false}));
        o.visits.push(await visit(id, 'Adala'));
        if (n === 1) await shot(page, 'letters-filled-last-order');
        record('letters-facts-filled', {[`round-${n}`]: o}, {merge: true});
        console.log(app.name, JSON.stringify(o, null, 1));
    }
    const {submissionId: id2} = await seed(11, [round(all.slice(0, 2)), round(all.slice(2))]);
    const o = {id: id2, landing: await land(id2), heading: (await page.getByRole('heading', {name: /^Workflow:/}).innerText()).trim(), visits: []};
    if (await row('Cleola').count()) o.visits.push(await visit(id2, 'Cleola'));
    record('letters-facts-filled', {'two-rounds': o}, {merge: true});
    console.log(app.name, 'two rounds', JSON.stringify(o, null, 1));
    await reader.close();
    await close();
});
