// PART=windows of check.js: a refused "OK" (or "Notify", "Add Reviewer", "Save", …) in the older form windows,
// each pressed twice from a fresh window: `top`, the window's top on screen (1280x900), and `low`, a short browser
// window (1280x480) scrolled to the button, the top out of sight where the window is long enough.
// watch() samples every 100 ms for 12 s, from the press, each message on screen: in the window's own message box
// (`window`, with its place from the browser window's top), as a notice of the page (`page`), under a field (`field`).
// OJS and OMP: "Assign" (nobody chosen), "Notify" (no message), "Edit Assignment" (a Section Editor on another's
// row), "Add Reviewer" by its three ways, "Edit", "Resend Review Request", "Email Reviewer", the Submission
// Library's "Add a file", "Edit a file". OPS: "Assign", "Notify". OJS and OPS: a galley's "Edit". All: a component.
const {launch, signIn, idle, tag} = require('../../../probe');
const L = require('./lib.js');

/** Scroll the window holding `form` to its top or its foot; says whether it scrolls and where its first line stands. */
const place = (form, low) => form.evaluate((f, toFoot) => {
    let s = f.parentElement;
    while (s && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
    if (s) s.scrollTop = toFoot ? s.scrollHeight : 0;
    window.__scroller = s;
    return {scrolls: !!s, by: s ? Math.round(s.scrollTop) : 0, formTop: Math.round(f.getBoundingClientRect().top), browserHeight: innerHeight};
}, low);

async function startWatch(page) {
    await page.evaluate(() => {
        const seen = new Map(), t0 = performance.now();
        const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden="true"] .-screenReader');
        const put = (where, e) => {
            const text = e.innerText.replace(/\s+/g, ' ').trim();
            if (!text) return;
            const key = `${where}|${text}`, now = Math.round(performance.now() - t0), y = Math.round(e.getBoundingClientRect().top);
            const had = seen.get(key);
            if (had) { had.last = now; had.samples += 1; had.yLast = y; } else seen.set(key, {where, text: text.slice(0, 300), first: now, last: now, samples: 1, y, yLast: y, inView: y >= 0 && y < innerHeight});
        };
        const look = () => {
            document.querySelectorAll('.pkp_notification').forEach((e) => { if (shown(e) && e.id !== 'noFilesWarning') put(e.closest('[role="dialog"] form') ? 'window' : `other#${e.id}`, e); });
            document.querySelectorAll('.app__notifications .pkpNotification').forEach((e) => { if (shown(e)) put('page', e); });
            document.querySelectorAll('form label.error, form .pkpFieldError').forEach((e) => { if (shown(e)) put('field', e); });
        };
        window.__watch = {seen, id: setInterval(look, 100)};
    });
}
const readWatch = (page, stop) => page.evaluate((end) => {
    if (end) clearInterval(window.__watch.id);
    return [...window.__watch.seen.values()].map((v) => ({...v, stayedMs: v.last - v.first}));
}, stop);

module.exports = async function windows(app) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const R = L.recorder(app, 'windows');
    const P = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
    const SP = require('../../../pages/StageParticipantsPages.js');
    const F = require('../../../pages/SubmissionFilesPages.js');
    const LIB = require('../../../pages/LibraryPages.js');
    const {GalleyManager} = require('../../../pages/GalleysPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const t = tag('i23i2w');
    const u = Object.fromEntries(['mgr', 'se', 'as', 'au', 'rd', 'ri', 'rs', 'en'].map((k) => [k, `${k}${t}`]));
    const rv = ['externalReviewer'];
    const ctx = await app.api.createContext({tag: t, context: {name: `I2 windows ${t}`}, users: [
        {username: u.mgr, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
        {username: u.se, roles: ['sectionEditor'], givenName: 'Sena', familyName: 'Sectioned'},
        {username: u.au, roles: ['author'], givenName: 'Aura', familyName: 'Author'},
        ...(isOPS ? [] : [
            {username: u.as, roles: ['funding'], givenName: 'Fay', familyName: 'Funding'},
            {username: u.rd, roles: rv, givenName: 'Dora', familyName: 'Declined'},
            {username: u.ri, roles: rv, givenName: 'Ivan', familyName: 'Invited'},
            {username: u.rs, roles: rv, givenName: 'Stan', familyName: 'Spare'},
            {username: u.en, roles: ['reader'], givenName: 'Enid', familyName: 'Enrollable'},
        ]),
    ]});
    const sub = await app.api.createSubmission({tag: `${t}s`, context: ctx.path, submitter: u.au, submitted: true, title: `I2 windows ${t}`,
        participants: [{username: u.se, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: u.as, role: 'funding'}])],
        ...(isOPS ? {} : {decisions: ['sendExternalReview'], files: [{file: 'article.pdf'}], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: u.rd, status: 'declined'}, {username: u.ri, status: 'invited'}]}]}),
        ...(isOPS ? {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]} : {})});
    const gal = app.name !== 'ojs' ? sub : await app.api.createSubmission({tag: `${t}g`, context: ctx.path, submitter: u.au, submitted: true, title: `I2 galley ${t}`,
        decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]});

    const {page, close} = await launch(app);
    const asked = [];
    page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
    const lab = {appContext: app.appContext, labels: isOPS ? {publicationGroup: 'Preprint'} : {}};
    const frame = new WorkflowPage(page, ctx.path, lab);
    const stageKey = isOPS ? 'workflow_5' : null;
    const wf = async (key = stageKey) => { await page.goto('about:blank'); await frame.gotoEditorial(sub.submissionId, {menuKey: key}); await idle(page); };
    const row = (name) => page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    const panel = () => new SP.ParticipantsPanel(page, ctx.path, lab);
    // Picked in the calendar: a date typed in the first box and Tab lands in the second box, whose calendar opens (typeDate() then hangs).
    const inverted = async (win) => { await P.pickDate(page, win, 'responseDueDate', new Date(2027, 2, 20)); await P.pickDate(page, win, 'reviewDueDate', new Date(2027, 2, 10)); };

    /** `open` returns {form, button}: the form's locator and the button to press, the form already filled as refused. */
    async function refuse(name, open, only) {
        for (const how of only || ['top', 'low']) {
            await R.step(`${name} · ${how}`, async () => {
                await page.setViewportSize({width: 1280, height: 900});
                const {form, button} = await open();
                await idle(page);
                if (how === 'low') { await page.setViewportSize({width: 1280, height: 480}); await L.sleep(400); }
                const at = await place(form, how === 'low');
                await L.sleep(300);
                const n = asked.length;
                await startWatch(page);
                await button.click();
                await L.sleep(1500);
                const snap = await R.snap(page, `${name}-${how}`);
                await L.sleep(11_000);
                const seen = await readWatch(page, true);
                const still = await form.count();
                const after = await R.snap(page, `${name}-${how}-after`);
                return {snap: snap.file, after: after.file, before: at, windowStillOpen: still > 0, messages: seen, asked: asked.slice(n)};
            });
        }
    }
    try {
        await signIn(page, u.mgr);
        await refuse('assign-nobody', async () => {
            await wf(); const w = await panel().openAssign();
            return {form: w.root.locator('form#addParticipantForm'), button: w.root.getByRole('button', {name: 'OK', exact: true})};
        });
        await refuse('notify-empty', async () => {
            await wf(); const w = await panel().openNotify('Sena Sectioned');
            return {form: w.root.locator('form#notifyForm'), button: w.notifyButton()};
        });
        if (!isOPS) {
            await refuse('add-reviewer-dates', async () => {
                await wf(); const win = await P.openAddReviewerModal(page);
                await P.selectReviewer(page, win, 'Stan Spare'); await inverted(win);
                return {form: win.locator('form#advancedSearchReviewerForm'), button: win.getByRole('button', {name: 'Add Reviewer', exact: true}).last()};
            });
            await refuse('create-reviewer-username', async () => {
                await wf(); const win = await P.openAddReviewerModal(page);
                await win.getByText('Create New Reviewer', {exact: true}).first().click();
                const w = P.legacyModal(page, 'createReviewerForm');
                await w.locator('input[name="username"]').waitFor({timeout: L.T}); await idle(page);
                await w.locator('input[name="givenName[en]"]').fill('Nora');
                await w.locator('input[name="username"]').fill(u.rs);
                await w.locator('input[name="email"]').fill(`new${t}@mail.test`);
                return {form: w.locator('form#createReviewerForm'), button: w.getByRole('button', {name: 'Add Reviewer', exact: true}).last()};
            });
            await refuse('enroll-reviewer-dates', async () => {
                await wf(); const win = await P.openAddReviewerModal(page);
                await win.getByText('Enroll Existing User', {exact: true}).first().click();
                const w = P.legacyModal(page, 'enrollExistingReviewerForm');
                const box = w.locator('[id^="userId_container"] input[type="text"]').first();
                await box.waitFor({timeout: L.T}); await idle(page);
                await box.pressSequentially('Enid', {delay: 30});
                await page.locator('.ui-autocomplete li:visible').filter({hasText: 'Enid'}).first().click();
                await inverted(w);
                return {form: w.locator('form#enrollExistingReviewerForm'), button: w.getByRole('button', {name: 'Add Reviewer', exact: true}).last()};
            });
            await refuse('edit-review-dates', async () => {
                await wf(); const w = await P.openEditReview(page, row('Ivan Invited')); await inverted(w);
                return {form: w.locator('form#editReviewForm'), button: w.getByRole('button', {name: 'OK', exact: true})};
            });
            await refuse('resend-dates', async () => {
                await wf(); await P.clickRowAction(page, row('Dora Declined'), 'Resend Review Request');
                const w = P.legacyModal(page, 'resendRequestReviewerForm');
                await w.locator('input.datepicker').first().waitFor({timeout: L.T}); await idle(page); await inverted(w);
                return {form: w.locator('form#resendRequestReviewerForm'), button: w.getByRole('button', {name: 'Resend Review Request', exact: true})};
            });
            await refuse('email-reviewer-empty', async () => {
                await wf(); await P.clickRowAction(page, row('Ivan Invited'), 'Email Reviewer');
                const w = P.legacyModal(page, 'emailReviewerForm');
                await w.locator('input[name="subject"]').waitFor({timeout: L.T}); await idle(page);
                return {form: w.locator('form#emailReviewerForm'), button: w.getByRole('button', {name: 'Send Email', exact: true})};
            });
            await refuse('library-no-file', async () => {
                await wf(); const lib = await new LIB.SubmissionLibraryWindow(page, frame).open();
                const w = await lib.list().openAdd();
                await w.nameBox().fill('No file'); await w.typeSelect().selectOption({index: 1});
                return {form: w.form(), button: w.okButton()};
            });
            await refuse('edit-file-name', async () => {
                await wf('workflow_1'); const list = new F.FileList(page, frame, 'Submission Files');
                await list.rows().first().waitFor({timeout: L.T});
                await list.choose(list.rows().first(), 'Update File Details');
                const w = new F.EditFileWindow(page); await w.expectOpen(); await idle(page); await w.nameBox().fill('');
                return {form: w.dialog().locator('form').first(), button: w.saveButton()};
            });
        }
        if (!isOMP) await refuse('galley-url-path', async () => {
            await page.goto('about:blank'); const gm = new GalleyManager(page, frame);
            await gm.open(gal.submissionId, gal.publicationId); const w = await gm.openEdit('PDF');
            await w.urlPathBox().fill('bad path!');
            return {form: w.form(), button: w.saveButton()};
        });
        await refuse('component-key', async () => {
            await page.goto('about:blank');
            await page.goto(app.url(`/index.php/${ctx.path}/management/settings/workflow#submission`));
            await page.locator('#submission-button').click();
            await page.locator('#components-button').click();
            await page.getByRole('link', {name: 'Add a Component', exact: true}).click();
            const form = page.locator('form#genreForm');
            await form.locator('input[name="name[en]"]').waitFor({timeout: L.T}); await idle(page);
            await form.locator('input[name="name[en]"]').fill('Doubled key'); await form.locator('input[name="key"]').fill('IMAGE');
            return {form, button: form.getByRole('button', {name: 'Save', exact: true})};
        });
        if (!isOPS) {
            await signIn(page, u.se);
            await refuse('edit-assignment-as-section-editor', async () => {
                await wf(); const w = await panel().openEdit('Fay Funding');
                await w.metadataBox().click();
                return {form: w.form(), button: w.okButton()};
            }, ['top']);
        }
    } finally {
        R.save();
        await close();
    }
};
