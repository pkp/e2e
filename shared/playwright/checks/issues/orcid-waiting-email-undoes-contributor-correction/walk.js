// Kept walk for docs/issues/U04-A36-orcid-waiting-email-undoes-contributor-correction.md (spec U04, register A36).
// On PKP's default test dataset (a dataset fleet), OJS, OMP and OPS, the config's `job_runner = Off` (this script sets it, as an
// install that works its jobs on a schedule has it) and ORCID on (Public Sandbox, dummy credentials), as dbarnes:
//   the correction  a contributor's "Edit" › "Request verification" › "Yes" › "Close"; "Edit" again, the family name and email
//                   changed, "Save"; the jobs run once; the mailboxes, the list and the form read again.
//   the removal     a contributor's "Edit" › "Request verification" › "Yes" › "Close"; the row's "Delete" › "Delete Contributor";
//                   the jobs run (three tries); the mailbox; as admin, Administration › "View Failed Jobs".
// OPS adds the second contributor on screen first: the dataset's preprints with two are posted.
// Run, on a freshly reset dataset fleet, one app a time:
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js <app> \
//     shared/playwright/checks/issues/orcid-waiting-email-undoes-contributor-correction/walk.js
// WALK_MODE=neighbour (fix trial, fix in and out, and the control of Observed): with the jobs waiting, a contributor nobody touches
// and one added with "Request verification" each get one email, its link's token the one stored, and nothing else about them
// changes; then `job_runner = On`, as the dataset has it: request, correct and save, the correction kept.
// WALK_MODE=again (the way round): request, the correction (a "Preferred Public Name" typed too), the jobs, all three undone; the
// name and email entered again, "Resend Verification Email", the jobs: who is mailed, and whether each link's token is the one stored.
// Each step records what it saw and never throws.
const {forEachApp, launch, signIn, idle, record, note, shot, screen} = require('../../../probe');
const K = require('./lib.js');

const NB = process.env.WALK_MODE === 'neighbour';
const AGAIN = process.env.WALK_MODE === 'again';
const MODE = NB ? 'neighbour' : AGAIN ? 'again' : 'steps';
const NEW = {given: 'Ada', family: 'Added', email: 'ada.ir1228f@mailinator.com'};

forEachApp(async (app) => {
    const {correct, remove} = K.CASES[app.name];
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, actor: 'dbarnes'};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: K.flat(e.message, 400)};
            note(`U04 A36 walk (${app.name}, ${facts.line}, ${MODE}): step ${key} failed: ${K.flat(e.message, 200)}`);
        }
        return facts[key];
    };
    const since = new Date(Date.now() - 1000);
    facts.jobRunner = K.setJobRunner(app, 'Off');
    const {page} = await launch(app);
    await signIn(page, 'dbarnes', {contextPath: app.contextPath});
    await step('orcid-on', () => K.setOrcidOn(page, app));

    if (AGAIN) {
        const id = K.authorId(app, correct);
        const publicName = 'Public ir1228f';
        const fixed = {...correct, family: correct.newFamily, email: correct.newEmail};
        const saveIt = async (who, more) => { await K.openContributors(page, app, who.id); return K.correct(page, who, more); };
        const seen = async () => ({stored: K.withoutToken(K.stored(app, id)), token: K.tokenOf(K.stored(app, id)), mail: {old: await K.mailTo(app, correct.email, since), new: await K.mailTo(app, correct.newEmail, since)}});
        await step('undone', async () => {
            await K.openContributors(page, app, correct.id);
            await K.ask(page, correct);
            const saved = await saveIt(correct, {publicName});
            const before = await seen();
            return {saved, before, work: await K.work(app), after: await seen()};
        });
        await step('again', async () => {
            const saved = await saveIt(correct); // no public name: the list would show it in place of the name
            await K.openContributors(page, app, correct.id);
            const form = await K.openEdit(page, fixed);
            const resend = await K.request0(page, form);
            await K.closeForm(page, form);
            return {saved, resend, waiting: K.queued(app), beforeJobs: await seen(), work: await K.work(app), after: await seen(), list: await K.openContributors(page, app, correct.id)};
        });
    } else if (!NB) {
        if (remove.add) await step('add-second', async () => { await K.openContributors(page, app, remove.id); return K.add(page, remove); });
        const ids = {correct: K.authorId(app, correct), remove: K.authorId(app, remove)};
        await step('correction-asked', async () => { const before = await K.openContributors(page, app, correct.id); return {before, ...(await K.ask(page, correct)), waiting: K.queued(app)}; });
        await step('correction-saved', async () => {
            await K.openContributors(page, app, correct.id);
            const saved = await K.correct(page, correct);
            const list = await K.openContributors(page, app, correct.id);
            const form = await K.openEdit(page, {...correct, family: correct.newFamily});
            const read = await K.readForm(form);
            await shot(page, `a36-${MODE}-corrected`);
            await K.closeForm(page, form);
            return {...saved, afterReload: list, form: read, waiting: K.queued(app)};
        });
        await step('correction-after-jobs', async () => {
            const work = await K.work(app);
            const list = await K.openContributors(page, app, correct.id);
            const family = list.some((x) => x.includes(`${correct.given} ${correct.newFamily}`)) ? correct.newFamily : correct.family;
            const form = await K.openEdit(page, {...correct, family});
            const read = await K.readForm(form);
            await shot(page, `a36-${MODE}-after-jobs`);
            await K.closeForm(page, form);
            const stored = K.stored(app, ids.correct);
            const mail = {old: await K.mailTo(app, correct.email, since), new: await K.mailTo(app, correct.newEmail, since)};
            return {work, list, form: read, mail, linkTokenStored: [...mail.old, ...mail.new].map((m) => m.token === K.tokenOf(stored)), notices: (await screen(page)).notices};
        });
        await step('removal-asked', async () => { await K.openContributors(page, app, remove.id); return {...(await K.ask(page, remove)), waiting: K.queued(app)}; });
        await step('removal-deleted', async () => { await K.openContributors(page, app, remove.id); return {...(await K.remove(page, remove)), stored: K.stored(app, ids.remove), waiting: K.queued(app)}; });
        await step('removal-after-jobs', async () => {
            const work = await K.work(app);
            return {work, mail: await K.mailTo(app, remove.email, since), list: await K.openContributors(page, app, remove.id)};
        });
        await step('failed-jobs-screen', async () => {
            const {page: admin} = await launch(app);
            await signIn(admin, 'admin');
            const rows = await K.failedJobs(admin, app);
            await shot(admin, `a36-${MODE}-failed-jobs`);
            return rows;
        });
    } else {
        await step('untouched', async () => {
            await K.openContributors(page, app, correct.id);
            const asked = await K.ask(page, correct);
            const id = K.authorId(app, correct);
            const before = K.stored(app, id);
            const waiting = K.queued(app);
            const work = await K.work(app);
            const after = K.stored(app, id);
            const mail = await K.mailTo(app, correct.email, since);
            return {asked, waiting, work, mail, linkTokenStored: mail.map((m) => m.token === K.tokenOf(after)), rowsStored: after.length, restUnchanged: JSON.stringify(K.withoutToken(before)) === JSON.stringify(K.withoutToken(after)), list: await K.openContributors(page, app, correct.id)};
        });
        await step('added-with-request', async () => {
            await K.openContributors(page, app, correct.id);
            const added = await K.add(page, NEW, {verify: true});
            const waiting = K.queued(app);
            const id = K.authorId(app, {...NEW, id: correct.id});
            const before = K.stored(app, id);
            const work = await K.work(app);
            const after = K.stored(app, id);
            const mail = await K.mailTo(app, NEW.email, since);
            return {added, waiting, work, mail, linkTokenStored: mail.map((m) => m.token === K.tokenOf(after)), rowsStored: after.length, restUnchanged: JSON.stringify(K.withoutToken(before)) === JSON.stringify(K.withoutToken(after))};
        });
        await step('jobs-at-once', async () => {
            const runner = K.setJobRunner(app, 'On');
            const who = {...correct, ...NEW, newFamily: 'Adderley', newEmail: 'ada2.ir1228f@mailinator.com'};
            const from = new Date();
            await K.openContributors(page, app, who.id);
            const form = await K.openEdit(page, who);
            await K.request0(page, form);
            await K.closeForm(page, form);
            await idle(page);
            await K.emptied(page, app);
            const mailBefore = (await K.mailTo(app, NEW.email, from)).length;
            await K.openContributors(page, app, who.id);
            const saved = await K.correct(page, who);
            await K.emptied(page, app);
            return {runner, mailBeforeCorrection: mailBefore, saved, list: await K.openContributors(page, app, who.id), mailNew: (await K.mailTo(app, who.newEmail, from)).length, failed: K.failed(app)};
        });
    }
    record(NB ? 'a36-neighbour' : AGAIN ? 'a36-again' : 'a36-walk', facts);
});
