// pkp/pkp-lib#13606, beside walk.js: the editor's own picks in "Modify Review" on a question that lost its second option,
// and what a fix makes of the answers those picks stored. Issue report:
// docs/issues/pkp-lib-13606-review-form-deleted-option-wrong-answer.md. OJS and OMP `main`, a dataset fleet, `publicknowledge`,
// the submissions and reviewers of walk.js; everything is made on screen. 3.5 has no "Modify Review": not for that line.
//
// PART=before (default; unpatched code, on a freshly loaded dataset):
//   form     walk.js steps 1-5 for Gallego [Favio] only, then step 7: "lv9d Gamma" and "lv9d Blue"
//   pickA    `dbarnes`: "Modify Review", "lv9d Alpha" (before the deleted option) chosen, "Save Changes"; Review Details,
//            then the reviewer's own review
//   pickLast `dbarnes`: "Modify Review", "lv9d Delta" (the last option) chosen and "lv9d Blue" ticked, "Save Changes"; Review
//            Details, the reviewer's own review, the "Decline Submission" letter, the Activity Log, the stored answers
// PART=after (with a fix applied, on what PART=before left; may run again on the same fleet while its saves are refused):
//   details, unchanged ("Save Changes" with nothing changed), right (a new window: "lv9d Delta" chosen, "lv9d Blue" ticked,
//   "Save Changes"), untick (only when that was refused: a new window, every box unticked), then the readers as above
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> [PART=after PROBE_RUN=<run>] node bin/probe.js <app> shared/playwright/checks/issues/review-form-deleted-option-wrong-answer/last-option.js
// Facts: .reports/<feature>/<id>/lv9d-facts-last-<part>[-<run>]-<app>.json. No assertions: it records.
const {forEachApp, launch, signIn, screen, shot, record, idle, sql} = require('../../../probe');
const L = require('./lib.js');

const PART = process.env.PART || 'before';
const FORM = 'lv9d review form';
const RADIO = 'lv9d radio';
const BOXES = 'lv9d checkboxes';
const QUESTIONS = [RADIO, BOXES];
const ITEMS = [
    {question: RADIO, type: 'Radio buttons (you can only choose one)', options: ['lv9d Alpha', 'lv9d Beta', 'lv9d Gamma', 'lv9d Delta']},
    {question: BOXES, type: 'Checkboxes (you can choose one or more)', options: ['lv9d Red', 'lv9d Yellow', 'lv9d Green', 'lv9d Blue']},
];

forEachApp(async (app) => {
    const c = L.CASES[app.name];
    if (!c) { console.log(`[lv9d ${app.name}] no review: not walked`); return; }
    const o = {app: app.name, part: PART};
    const {page, close} = await launch(app);
    const snap = async (label) => {
        record(label, await screen(page).catch((e) => ({error: L.flat(e.message)})));
        await shot(page, label).catch(() => {});
    };
    const step = async (key, fn) => {
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: L.flat(e.message, 400)}; await snap(`lv9d-last-${PART}-${key}-threw`); }
        console.log(`[lv9d ${app.name} last-${PART}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
        return o[key];
    };
    const open = async () => { await signIn(page, 'dbarnes'); await L.openWorkflow(page, app, c.id); await L.openReviewDetails(page, c.second.name); };
    const modify = async (label, change = null) => {
        const r = await L.openModifyReview(page);
        r.shown = await L.marksIn(L.modifyReview(page), QUESTIONS);
        if (change) { r.change = await change(); r.after = await L.marksIn(L.modifyReview(page), QUESTIONS); }
        r.save = await L.saveModifyReview(page);
        await snap(`lv9d-last-${PART}-${label}`);
        r.close = await L.closeModifyReview(page);
        return r;
    };
    const details = (key) => step(key, async () => { const r = await L.answersShown(page, QUESTIONS); await snap(`lv9d-last-${PART}-${key}`); return r; });
    const own = (key) => step(key, async () => {
        await signIn(page, c.second.username);
        const r = await L.ownStep3(page, app, c.id, QUESTIONS);
        await snap(`lv9d-last-${PART}-${key}`);
        return r;
    });
    const stored = (key) => step(key, async () => ({
        answers: String(sql(app, `SELECT r.review_id || ':' || e.element_type || ':' || COALESCE(r.response_value, 'null') FROM review_form_responses r
            JOIN review_form_elements e ON e.review_form_element_id = r.review_form_element_id ORDER BY e.seq`)).split('\n').filter(Boolean),
        logOld: String(sql(app, `SELECT log_id || ':' || setting_value FROM event_log_settings WHERE setting_name = 'reviewFormResponseOld' ORDER BY log_id`)).split('\n').filter(Boolean),
    }));
    const readers = async (key) => {
        await own(`${key}Own`);
        await step(`${key}Letter`, async () => { await signIn(page, 'dbarnes'); await L.openWorkflow(page, app, c.id); return L.declineLetter(page); });
        await step(`${key}Log`, async () => { await L.openWorkflow(page, app, c.id); return L.activityLogFormChanges(page, QUESTIONS); });
        await stored(`${key}Stored`);
    };
    const lastPicked = async () => ({radio: await L.pickRadio(page, RADIO, 'lv9d Delta'), boxes: await L.setBoxes(page, BOXES, {'lv9d Blue': true})});
    try {
        if (PART === 'before') {
            await signIn(page, 'dbarnes');
            await step('form', () => L.createReviewForm(page, app, {title: FORM, items: ITEMS}));
            await step('deletedBeta', () => L.deleteOption(page, app, {question: RADIO, option: 'lv9d Beta'}));
            await step('deletedYellow', () => L.deleteOption(page, app, {question: BOXES, option: 'lv9d Yellow'}));
            await step('active', () => L.activateReviewForm(page, app, FORM));
            await step('given', () => L.giveReviewForm(page, app, c.id, c.second.name, FORM));
            await step('review', async () => {
                await signIn(page, c.second.username);
                const r = await L.openStep3(page, app, c.id);
                return Object.assign(r, await L.answerAll(page, app, {recommendation: 'Accept Submission', answers: [
                    {question: RADIO, kind: 'radio', choose: 'lv9d Gamma'}, {question: BOXES, kind: 'checkboxes', choose: ['lv9d Blue']}]}));
            });
            await open();
            await step('pickA', () => modify('pickA', () => L.pickRadio(page, RADIO, 'lv9d Alpha')));
            await details('pickADetails');
            await stored('pickAStored');
            await own('pickAOwn');
            await open();
            await step('pickLast', () => modify('pickLast', lastPicked));
            await details('pickLastDetails');
            await readers('pickLast');
        } else {
            await open();
            await details('details');
            await step('unchanged', () => modify('unchanged'));
            await stored('unchangedStored');
            await step('right', () => modify('right', lastPicked));
            if (o.right.save && o.right.save.net.some((x) => x.s === 422)) {
                await step('untick', () => modify('untick', () => L.setBoxes(page, BOXES, {'lv9d Red': false, 'lv9d Green': false, 'lv9d Blue': false})));
            }
            await details('rightDetails');
            await readers('right');
        }
    } finally {
        record(`lv9d-facts-last-${PART}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
