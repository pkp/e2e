// Issue report docs/issues/pkp-lib-11847-submits-without-required-competing-interests.md, OJS, OMP and OPS.
// PKP's default test dataset, as a person on screen:
//   1-3   rvaca: Settings › Workflow › Submission › "Metadata", "Competing Interests" ticked, "Save"
//   4-8   the author (ccorino; OMP aclark): "Make a Submission" "Water use in dry regions", a file, an
//         abstract, the author's own entry on "Contributors" left as it is, the other steps
//   9     "Review": the "Contributors" panel, the problems banner and "Submit"
//   10    "Submit", "Submit" in the confirmation. When "Submit" is disabled (the fix is in): "Edit"
//         on the "Contributors" panel, the statement typed on the author's entry, "Review", "Submit"
//   11-12 dbarnes: the submission's "Contributors", "Edit" on the author, "Save" with nothing changed
// MODE=nb (the fix's neighbour; a fresh install): "Rainfall before the rule" submitted before the box is
//   ticked, then "Rainfall with a statement" with it ticked and the statement typed on "Contributors":
//   both must go in.
// MODE=publish (main; a fresh install): steps 1-10, then dbarnes opens the submission's "Title & Abstract",
//   presses "Schedule For Publication" (OMP "Publish", OPS "Post"), confirms, and a signed-out visitor reads the public page.
//
//   npm run fleet-prep -- --feature issues --dataset 1 --reset
//   PROBE_FEATURE=issues PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submits-without-required-competing-interests/walk.js
//   (MODE=nb in front for the neighbour; PROBE_RUN=<tag> keeps a run's records apart)
const {forEachApp, launch, signIn, signOut, screen, shot, record, sql} = require('../../../probe');
const H = require('./lib.js');

const MODE = process.env.MODE || 'walk';

forEachApp(async (app) => {
    const w = H.WORDS[app.name];
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const {page, close} = await launch(app);
    const checks = H.watchSubmitChecks(page);
    let n = 0;
    const snap = async (name, facts) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: H.flat(e.message)}));
        s.facts = facts;
        const id = `ci-${MODE}-${String(++n).padStart(2, '0')}-${name}`;
        record(id, s);
        await shot(page, id).catch(() => {});
    };
    const stored = (id) => sql(app, `select s.status, coalesce(nullif(s.submission_progress, ''), 'submitted'), a.author_id, coalesce((select max(x.setting_value) from author_settings x where x.author_id = a.author_id and x.setting_name = 'competingInterests'), 'no statement') from submissions s join authors a on a.publication_id = s.current_publication_id where s.submission_id = ${Number(id)}`);
    const giveStatement = async () => {
        const d = await H.openContributor(page, w.family);
        await H.typeRich(page, H.STATEMENT_BOX, 'No competing interests.');
        const saved = await H.saveContributor(page, d);
        await snap('statement-given', saved);
        return saved;
    };
    const submission = async (title, onContributors) => {
        const r = {from: checks.length};
        r.id = await H.beginSubmission(page, app, {title, section: w.section});
        r.wizard = await H.toReview(page, app, {onContributors});
        r.review = await H.readReview(page);
        await snap('review', r.review);
        r.submit = await H.submitIfOffered(page);
        await snap('after-submit', r.submit);
        return r;
    };
    try {
        if (MODE === 'nb') {
            await signIn(page, w.author);
            o.notRequired = await submission('Rainfall before the rule');
            o.notRequired.stored = stored(o.notRequired.id);
            await signOut(page);
            await signIn(page, H.MANAGER);
            o.setting = await H.requireStatement(page, app);
            await signOut(page);
            await signIn(page, w.author);
            o.withStatement = await submission('Rainfall with a statement', giveStatement);
            o.withStatement.stored = stored(o.withStatement.id);
        } else {
            // 1-3
            await signIn(page, H.MANAGER);
            o.setting = await H.requireStatement(page, app);
            await snap('setting', o.setting);
            await signOut(page);
            // 4-10
            await signIn(page, w.author);
            o.submission = await submission('Water use in dry regions');
            if (!o.submission.submit.pressed) {
                o.storedWhileHeld = stored(o.submission.id);
                o.backOn = await H.backToContributors(page);
                o.given = await giveStatement();
                await H.toReview(page, app).catch((e) => { o.againError = H.flat(e.message); });
                o.reviewAgain = await H.readReview(page);
                await snap('review-again', o.reviewAgain);
                o.submitAgain = await H.submitIfOffered(page);
                await snap('after-submit-again', o.submitAgain);
            }
            o.stored = stored(o.submission.id);
            await signOut(page);
            if (MODE === 'publish') {
                await signIn(page, H.EDITOR, {contextPath: app.contextPath});
                const pubId = sql(app, `select current_publication_id from submissions where submission_id = ${Number(o.submission.id)}`);
                o.publish = await H.publish(page, app, o.submission.id, pubId, (name, facts) => snap(name, facts));
                await signOut(page);
                o.publicPage = await H.readPublicPage(page, app, o.submission.id);
                await snap('public-page', o.publicPage);
                return;
            }
            // 11-12
            await signIn(page, H.EDITOR, {contextPath: app.contextPath});
            const pub = sql(app, `select current_publication_id from submissions where submission_id = ${Number(o.submission.id)}`);
            await H.openWorkflowContributors(page, app, o.submission.id, pub);
            o.editor = {list: await H.readContributors(page)};
            await snap('editor-contributors', o.editor.list);
            const d = await H.openContributor(page, w.family);
            o.editor.statement = await H.readStatement(page, d);
            o.editor.save = await H.saveContributor(page, d);
            await snap('editor-save', o.editor);
        }
    } catch (e) {
        o.error = H.flat(e.stack || e.message, 800);
        await snap('error', {error: o.error});
    } finally {
        o.checks = checks;
        record(`ci-${MODE}-facts`, o);
        console.log(JSON.stringify(o, null, 1));
        await close();
    }
});
