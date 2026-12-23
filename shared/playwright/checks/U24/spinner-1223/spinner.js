// Kept check of U24 Rule 4 and A19 (note f-a19): the workflow header's "Refreshing data" spinner goes out at the
// first of the reload's two answers, while the page still shows the old data.
// On a scratch context, as its manager: "Galleys" page, the galley's "Change File", then "Cancel" in the upload
// window. The reload's two GETs are answered at once and handed to the page late: submissions/<id> after 1.5 s,
// submissions/<id>/publications/<id> after 3 s. The spinner's visibility is read every 20 ms.
// Fault present: "SPINNER HIDDEN" right after submissions/<id> is answered, about 1.5 s before the version is.
// OJS and OPS only (a press has no "Galleys" page).
//
//   PROBE_FEATURE=U24 PROBE_AGENT=<id> node bin/probe.js <ojs|ops> shared/playwright/checks/U24/spinner-1223/spinner.js
// Timeline: .reports/U24/<id>/spinner-<app>.json
const {forEachApp, launch, signIn, idle, record, tag} = require('../../../probe');
forEachApp(async (app) => {
    const {GalleyManager, galleyUploadWizard} = require('../../../pages/GalleysPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const t = tag('spin');
    const ctx = await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}a`, roles: ['author']}]});
    const sub = await app.api.createSubmission({tag: t, context: t, submitter: `${t}a`, galleys: [{label: 'PDF', locale: 'en', file: app.name === 'ops' ? 'preprint.pdf' : 'article.pdf'}]});
    const {page, close} = await launch(app);
    try {
        await signIn(page, `${t}m`);
        await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_${sub.publicationId}_galleys`));
        await page.locator('[data-cy="galley-manager"] tbody tr button[aria-label="More Actions"]').waitFor();
        await idle(page);
        const g = new GalleyManager(page, new WorkflowPage(page, {contextPath: t}));
        const ev = []; const t0 = Date.now(); const at = () => Date.now() - t0;
        await page.route(/publications\/\d+$/, async (r) => { const a = await r.fetch(); await new Promise((f) => setTimeout(f, 3000)); await r.fulfill({response: a}); });
        await page.route(/submissions\/\d+$/, async (r) => { const a = await r.fetch(); await new Promise((f) => setTimeout(f, 1500)); await r.fulfill({response: a}); });
        page.on('request', (r) => /submissions\/\d+(\/publications\/\d+)?$/.test(r.url()) && ev.push([at(), 'sent', r.url().split('/v1/')[1]]));
        page.on('requestfinished', (r) => /submissions\/\d+(\/publications\/\d+)?$/.test(r.url()) && ev.push([at(), 'answered', r.url().split('/v1/')[1]]));
        await page.exposeFunction('spin', (on) => { ev.push([at(), on ? 'SPINNER SHOWN' : 'SPINNER HIDDEN']); });
        await page.evaluate(() => { let last = null; setInterval(() => { const s = [...document.querySelectorAll('[data-cy="sidemodal-header"] .pkpSpinner')].map((e) => getComputedStyle(e).visibility === 'visible').includes(true); if (s !== last) { last = s; window.spin(s); } }, 20); });
        await g.openChangeFile('PDF');
        ev.push([at(), 'press Cancel']);
        await galleyUploadWizard(page).cancel({uploaded: false});
        await page.waitForTimeout(4500);
        record('spinner', ev); console.log(app.name, JSON.stringify(ev, null, 0));
    } finally { await close(); }
});
