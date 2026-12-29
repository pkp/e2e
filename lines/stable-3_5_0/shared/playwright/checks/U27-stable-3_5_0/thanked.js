// U27 "Reviewer assignment & management" on stable-3_5_0, OJS: how Round 2's "Add Reviewer" list shows a
// reviewer whose Round 1 row reads "Reviewer Thanked" beside one whose row reads "Complete" (Rule 8).
// PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=tojs PKP_E2E_LINE=stable-3_5_0 node bin/probe.js ojs <this file>
const kit = require('../../probe');
const {forEachApp, launch, signIn, shot, record, tag} = kit;
const {WorkflowPage, createNewReviewRound, openAddReviewerModal, legacyModal, statusTitle, waitForJQueryIdle, waitForLegacyFormSettled} =
    require('../../../../apps/ojs/playwright/pages/ReviewStagePages.js');

forEachApp(async (app) => {
    const J = tag('thk');
    const pw = (r, givenName, roles) => ({username: `${J}${r}`, givenName, familyName: 'Reader', roles});
    await app.api.createContext({tag: J, users: [
        {username: `${J}ed`, roles: ['editor']}, {username: `${J}au`, roles: ['author']},
        pw('ra', 'Adala', ['externalReviewer']), pw('rb', 'Benla', ['externalReviewer']), pw('rc', 'Cleola', ['externalReviewer']), pw('rd', 'Dorla', ['externalReviewer']),
    ]});
    const {submissionId} = await app.api.createSubmission({tag: `${J}s`, context: J, submitter: `${J}au`, title: `Study ${J}`, decisions: ['sendExternalReview'],
        reviewRounds: [{reviewers: [
            {username: `${J}rb`, status: 'completed', confirmed: true},
            {username: `${J}rc`, status: 'completed', confirmed: true},
            {username: `${J}rd`, status: 'completed'},
        ]}]});
    const {page, close} = await launch(app);
    await signIn(page, `${J}ed`, {contextPath: J});
    const workflow = new WorkflowPage(page, J);
    await workflow.gotoEditorial(submissionId);
    const row = workflow.panelRow('Reviewers', 'Cleola Reader');
    await row.getByRole('button', {name: 'Thank Reviewer', exact: true}).click();
    const thank = legacyModal(page, 'sendThankYouForm');
    await thank.locator('.tox-tinymce').waitFor();
    await waitForLegacyFormSettled(page, thank);
    await thank.locator('form').getByRole('button', {name: 'Thank Reviewer', exact: true}).click();
    await statusTitle(row).filter({hasText: 'Reviewer Thanked'}).waitFor();
    await waitForJQueryIdle(page);
    const round1 = {};
    for (const n of ['Benla', 'Cleola', 'Dorla']) round1[n] = (await statusTitle(workflow.panelRow('Reviewers', `${n} Reader`)).innerText()).trim();
    await createNewReviewRound(page, workflow, 2);
    const modal = await openAddReviewerModal(page);
    const items = modal.locator('.listPanel--selectReviewer .listPanel__item');
    await items.first().waitFor();
    await waitForJQueryIdle(page);
    const list = (await items.allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    await shot(page, 'thanked-round2-list');
    record('thanked-facts', {J, round1, list});
    console.log(JSON.stringify({round1, list}, null, 1));
    await close();
});
