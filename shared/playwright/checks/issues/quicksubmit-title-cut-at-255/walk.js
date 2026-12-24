// Issue report docs/issues/pkp-lib-5266-quicksubmit-title-cut-at-255.md (pkp/pkp-lib#5266):
// the report's Steps to reproduce, walked through the screens on PKP's default test dataset (a
// dataset fleet, harness.md "Dataset fleets"), OJS, journal `publicknowledge`. The kit builds nothing.
// PKP's QuickSubmit plugin is not in the checkouts: run.sh here puts it there and takes it out again.
//
//   MODE=steps     (default) the Steps, then the way round (Title & Abstract in the workflow)
//   MODE=neighbour what a fix must leave alone: an empty title is refused, "Prefix" keeps 32
//                  characters, an ordinary title is saved as typed, unpublished
//
// Run: see run.sh. Facts: .reports/<feature>/lt24c/qs-<mode>[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, record, screen, shot, sql, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.MODE || 'steps';
const EDITOR = 'dbarnes';
const TITLE =
    'Erratum to: Karbasizaed, V. (2014). Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran. Journal of Public Knowledge, 1(2). The resistance rates in Table 2 and the plasmid sizes in Figure 3 were given for the wrong isolates.';
const PERSON = {given: 'Vajiheh', family: 'Karbasizaed', email: 'lt24c@mailinator.com', country: 'Canada'};
const ISSUE = 'Vol. 1 No. 2 (2014)';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // QuickSubmit works with OJS alone
    const {page} = await launch(app);
    const log = serverLog(app);
    const from = log.mark();
    const out = {line: app.line || 'main', mode: MODE, titleLength: TITLE.length};
    const stored = (sid) => sql(app, `select s.setting_name || '=' || length(s.setting_value) || ': ' || s.setting_value from publication_settings s join publications p using (publication_id) where p.submission_id = ${Number(sid)} and s.locale = 'en' and s.setting_name in ('title', 'subtitle', 'prefix') order by 1`).split('\n');
    try {
        await signIn(page, EDITOR, {contextPath: app.contextPath});
        await L.openQuickSubmit(page, app);
        out.section = await L.pickSection(page, 'Articles');

        if (MODE === 'steps') {
            out.typed = await L.enter(page, 'title', TITLE, 'type');
            out.pasted = await L.enter(page, 'title', TITLE, 'paste');
            await shot(page, 'qs-title');
            // the control: the box under it, emptied again
            const sub = await L.enter(page, 'subtitle', TITLE, 'paste');
            out.subtitle = {sent: sub.sent, kept: sub.kept, maxlength: sub.maxlength};
            await L.box(page, 'subtitle').fill('');
            await L.typeAbstract(page, 'Erratum lt24c.');
            out.contributor = await L.addContributor(page, PERSON);
            await L.publishInto(page, ISSUE, '2026-12-01');
            out.beforeSave = {title: (await L.box(page, 'title').inputValue()).length, messages: await L.messages(page)};
            record('qs-form', await screen(page));
            out.saved = await L.save(page);
            record('qs-saved', await screen(page));
            await shot(page, 'qs-saved');
            if (!out.saved.submission) throw new Error(`not saved: ${JSON.stringify(out.saved)}`);
            out.stored = stored(out.saved.submission);
            out.article = await L.readArticle(page, app, 1, 'Erratum to');
            await shot(page, 'qs-article');
            // the way round
            out.workflow = await L.openTitleAbstract(page, app, out.saved.submission);
            await shot(page, 'qs-workflow');
            if (/Unpublish/.test(out.workflow.controls || '') && !out.workflow.saveEnabled) {
                out.unpublish = await L.unpublish(page);
                out.workflowAfter = await L.openTitleAbstract(page, app, out.saved.submission);
            }
            out.titleInWorkflow = await L.titleInWorkflow(page, TITLE);
            out.storedAfter = stored(out.saved.submission);
        } else {
            const boxes = {};
            for (const n of ['prefix', 'title', 'subtitle']) boxes[n] = await L.box(page, n).getAttribute('maxlength');
            out.maxlength = boxes;
            out.prefix = await L.enter(page, 'prefix', 'A prefix that is longer than thirty-two characters', 'paste');
            await L.enter(page, 'prefix', 'The', 'type');
            await L.typeAbstract(page, 'Neighbour lt24c.');
            out.contributor = await L.addContributor(page, PERSON);
            out.emptyTitle = await L.save(page);
            await shot(page, 'qs-empty-title');
            out.shortTitle = await L.enter(page, 'title', 'Ordinary title lt24c', 'paste');
            out.saved = await L.save(page);
            out.stored = out.saved.submission ? stored(out.saved.submission) : null;
        }
        await signOut(page);
    } catch (e) {
        out.failed = String(e && e.stack).slice(0, 1500);
        await shot(page, 'qs-failed').catch(() => {});
        process.exitCode = 1;
    }
    out.serverLog = log.since(from).map((l) => L.flat(l, 300)).slice(0, 20);
    record(`qs-${MODE}`, out);
    console.log(JSON.stringify(out, null, 1));
});
