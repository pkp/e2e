// pkp/pkp-lib#14150: the co-authors' copy of a decision letter shows "{$allReviewerComments}".
// docs/issues/pkp-lib-14150-loading-template-again-sends-raw-placeholders.md. On PKP's default dataset, as dbarnes:
//   template   OJS 10: a second contributor is added first (Publication › "Contributors"); OMP 12 has co-authors.
//              "Decline Submission"; on "Notify Authors" the page's own template is pressed again under
//              "Email Templates"; "Continue", "Record Decision"; the submitting author's and the co-author's mail.
//   skip       the same with "Skip this email", back, "Don't skip this email" in place of the template
//              (the letter arrives filled: this way back is not affected).
//   plain      (control, and the fix's neighbour) the same with neither: the letter, its copy and the reviewers' mail.
//   edited     (the fix's neighbour) the template pressed again, then a line typed in the letter: it must arrive.
//   recommend  minoue, who may only recommend, on OJS 2 / OMP 6: the template pressed again on "Notify Editors";
//              the mail to a deciding editor and the discussion it opens.
//   OPS        template (or plain) on preprint 1, a second contributor added first: only the quoted greeting can differ.
//   recplain   the same recommendation with the template left alone.
// A submission already declined is reverted first ("Revert Decline"), so the modes follow each other.
//
//   PROBE_FEATURE=<feature> PROBE_AGENT=lr0101b node bin/probe.js ojs shared/playwright/checks/issues/loading-template-again-sends-raw-placeholders/walk.js
//   STEPS=plain,template narrows a walk. 3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front.
//   Fix trial: node bin/try-fix.js apply <this folder>/fix.diff <app>, then STEPS=template,recommend; neighbours STEPS=plain,edited,recplain.
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib.js');

const ALL = ['plain', 'template', 'skip', 'edited', 'recplain', 'recommend'];
const OPS = ['template']; // no reviews, no recommendations; run plain on its own after a reset (no revert is offered here)
const WORDS = {
    ojs: {id: 10, author: 'jnovak@mailinator.com', reviewers: ['amccrae@mailinator.com', 'agallego@mailinator.com'], recId: 2},
    omp: {id: 12, author: 'lelder@mailinator.com', reviewers: ['phudson@mailinator.com'], coAuthor: 'ftulus@mailinator.com', recId: 6},
    ops: {id: 1, author: 'ccorino@mailinator.com', reviewers: []},
};
const TYPED = ' lr0101b typed line.';

forEachApp(async (app) => {
    const w = WORDS[app.name];
    if (!w) return;
    const only = (process.env.STEPS || '').split(',').filter(Boolean);
    const modes = only.length ? only : app.name === 'ops' ? OPS : ALL;
    const facts = {app: app.name, line: app.line || 'main'};
    const coAuthor = w.coAuthor || `lr0101b-${app.line === 'stable-3_5_0' ? '35' : 'main'}-${process.env.PROBE_RUN || 'run'}@mail.test`;
    const {page, close} = await launch(app);
    page.setDefaultTimeout(30_000);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const step = async (name, fn) => {
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {failed: String(e.stack || e).split('\n').slice(0, 4).join(' | ')};
            await L.snap(page, `${name}-failed`);
        }
        record('walk', facts);
        console.log(`[${app.name}] ${name}`, JSON.stringify(facts[name]));
    };

    const decline = async (mode) => {
        const out = {};
        await signIn(page, 'dbarnes', {contextPath: 'publicknowledge'});
        await L.openWorkflow(page, app, w.id);
        out.offered = await L.offered(page);
        if (out.offered.some((b) => /^Revert Decline$/.test(b))) {
            await L.pressDecision(page, 'Revert Decline');
            out.reverted = (await L.recordDecision(page)).status;
            await L.openWorkflow(page, app, w.id);
        }
        const since = new Date();
        out.pressed = await L.pressDecision(page, 'Decline Submission');
        if (!out.pressed.onWizard) return out;
        out.letter = await L.readLetter(page);
        if (mode === 'template' || mode === 'edited') out.template = await L.pressSameTemplate(page);
        if (mode === 'skip') out.skipped = await L.skipAndBack(page);
        if (mode === 'edited') await L.typeInLetter(page, TYPED);
        if (mode !== 'plain') out.letterAfter = await L.readLetter(page);
        await L.snap(page, `${mode}-letter`);
        out.recorded = await L.recordDecision(page);
        out.copy = await L.readMail(app, coAuthor, since);
        out.toAuthor = await L.readMail(app, w.author, since);
        out.toReviewers = [];
        for (const r of w.reviewers) out.toReviewers.push(await L.readMail(app, r, since));
        if (mode === 'edited') out.typedArrived = {author: (out.toAuthor || {text: ''}).text.includes(TYPED.trim()), copy: (out.copy || {text: ''}).text.includes(TYPED.trim())};
        return out;
    };

    const recommend = async (again) => {
        const out = {};
        await signIn(page, 'minoue', {contextPath: 'publicknowledge'});
        await L.openWorkflow(page, app, w.recId);
        out.offered = await L.offered(page);
        const since = new Date();
        await L.changeDecision(page);
        out.pressed = await L.pressDecision(page, 'Recommend Decline');
        if (!out.pressed.onWizard) return out;
        out.letter = await L.readLetter(page);
        if (again) {
            out.template = await L.pressSameTemplate(page);
            out.letterAfter = await L.readLetter(page);
        }
        await L.snap(page, again ? 'recommend-letter' : 'recplain-letter');
        out.recorded = await L.recordDecision(page);
        out.toEditor = await L.readMail(app, 'dbuskins@mailinator.com', since);
        await signIn(page, 'dbuskins', {contextPath: 'publicknowledge'});
        await L.openWorkflow(page, app, w.recId);
        out.discussion = await L.readDiscussion(page, 'Editor Recommendation');
        await L.snap(page, again ? 'recommend-discussion' : 'recplain-discussion');
        return out;
    };

    try {
        await signIn(page, 'dbarnes', {contextPath: 'publicknowledge'});
        if (!w.coAuthor && modes.some((m) => ['plain', 'template', 'skip', 'edited'].includes(m))) {
            await step('contributor', () => L.addContributor(page, app, w.id, {given: 'Lena', family: 'Second', email: coAuthor, country: 'Canada'}));
        }
        for (const m of modes) {
            if (['plain', 'template', 'skip', 'edited'].includes(m)) await step(m, () => decline(m));
            if (m === 'recplain') await step(m, () => recommend(false));
            if (m === 'recommend') await step(m, () => recommend(true));
        }
    } finally {
        await close();
    }
});
