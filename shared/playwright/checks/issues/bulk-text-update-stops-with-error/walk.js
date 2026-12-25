// The neighbour check of docs/issues/pkp-lib-12705-bulk-text-update-stops-with-error.md (pkp/pkp-lib#12705,
// items 1 and 2). No screen reaches the fault itself, so check.php beside this file shows it; this walk
// shows that the fix leaves alone what the screens do with the same shared code, on PKP's default test
// dataset, all three apps, as the manager `rvaca`:
//   1  Settings › Website › Setup › "Announcements": "Enable announcements", "Save"
//   2  Announcements › "Announcement Types": add "lt25d Event"
//   3  add the announcements "lt25d Workshop" (type "lt25d Event"), "lt25d Notice" and "lt25d Other" (no type)
//   4  edit "lt25d Notice": title "lt25d Notice, moved", "Save" (saves a loaded record)
//   5  "Delete" "lt25d Notice, moved" (deletes a loaded record)
//   6  "Announcement Types": "Remove" "lt25d Event" (a query delete: its announcement goes with it)
//   7  reload: "lt25d Other" is the one left, its title kept
// After 3, 4, 5 and 6 it reads the announcements and the texts stored for them; none may be left without its record.
// MODE=lists: a publication's term lists, which each save of the Metadata form deletes by query and writes again
// (controlledVocab\Repository::insertBySymbolic()), as `rvaca`:
//   1  Settings › Workflow › Metadata: the subjects, disciplines and supporting agencies turned on
//   2  a submission's Publication (Preprint) › "Metadata": two terms added to each list and to "Keywords", "Save"
//   3  reload; one of the two removed and a third added in each list, "Save"
//   4  reload
// The lists on screen and the stored terms are read before 2 and after each save, with the count of texts left without
// their term, and the lists of every other publication are compared before and after.
// Reset first: npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/bulk-text-update-stops-with-error/walk.js
//      (PROBE_RUN=nb-in | nb-out for the fix trial)
const {forEachApp, launch, signIn, screen, record, idle, sql, serverLog} = require('../../../probe');
const L = require('./lib');

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const facts = {app: app.name, line: app.line || 'main'};
    const log = serverLog(app);
    const from = log.mark();
    const step = async (k, fn) => {
        try { facts[k] = await fn(); } catch (e) { facts[k] = {error: L.flat(e.message, 400)}; }
        console.log(`[fact] ${app.name} ${k}: ${String(JSON.stringify(facts[k])).slice(0, 900)}`);
        return facts[k];
    };
    const stored = () => ({
        titles: String(sql(app, "select a.announcement_id, s.setting_value from announcements a left join announcement_settings s on s.announcement_id = a.announcement_id and s.setting_name = 'title' and s.locale = 'en' order by 1")).trim().split('\n').filter(Boolean),
        textsWithoutRecord: Number(String(sql(app, 'select count(*) from announcement_settings s where not exists (select 1 from announcements a where a.announcement_id = s.announcement_id)')).trim()),
    });
    // the submissions still open to editing: OJS 2 "The influence of lactation…", OMP 4 "How Canadians Communicate…",
    // OPS 1 "The influence of lactation…" (no keywords yet)
    const SUBMISSION = {ojs: 2, omp: 4, ops: 1}[app.name];
    const FIELDS = ['keywords', 'subjects', 'disciplines', 'supportingAgencies'];
    const terms = (own) => String(sql(app, `select p.submission_id, cv.symbolic, e.seq, s.setting_value from controlled_vocabs cv join controlled_vocab_entries e on e.controlled_vocab_id = cv.controlled_vocab_id join controlled_vocab_entry_settings s on s.controlled_vocab_entry_id = e.controlled_vocab_entry_id and s.setting_name = 'name' join publications p on p.publication_id = cv.assoc_id where cv.symbolic like 'submission%' and p.submission_id ${own ? '=' : '<>'} ${SUBMISSION} order by 1, 2, 3, 4`)).trim().split('\n').filter(Boolean);
    const termsLeft = () => Number(String(sql(app, 'select count(*) from controlled_vocab_entry_settings s where not exists (select 1 from controlled_vocab_entries e where e.controlled_vocab_entry_id = s.controlled_vocab_entry_id)')).trim());
    const lists = async (page) => {
        await L.openPublicationMetadata(page, app, SUBMISSION);
        const shown = {};
        for (const f of FIELDS) shown[f] = await L.vocabChips(page, f);
        return {shown, stored: terms(true), textsWithoutTerm: termsLeft()};
    };
    const {page, close} = await launch(app);
    const fails = [];
    page.on('response', (r) => { if (r.status() >= 500) fails.push(`${r.status()} ${L.rel(r.url())}`); });
    try {
        await signIn(page, 'rvaca');
        if (process.env.MODE === 'lists') {
            await step('1 turn on', async () => {
                const r = [];
                for (const b of ['Enable subject metadata', 'Enable disciplines metadata', 'Enable supporting agencies metadata']) r.push((await L.enableMetadataItem(page, app, b)).after);
                return r;
            });
            const others = terms(false);
            await step('lists before', () => lists(page));
            await step('2 save', async () => {
                for (const f of FIELDS) await L.typeVocab(page, f, [`lt25d ${f} one`, `lt25d ${f} two`]);
                return L.saveMetadata(page);
            });
            await step('2 lists', () => lists(page));
            await step('3 save', async () => {
                for (const f of FIELDS) { await L.removeVocab(page, f, `lt25d ${f} one`); await L.typeVocab(page, f, [`lt25d ${f} three`]); }
                return L.saveMetadata(page);
            });
            await step('3 lists', () => lists(page));
            record('3-metadata', await screen(page));
            await step('other publications', async () => ({terms: others.length, unchanged: JSON.stringify(others) === JSON.stringify(terms(false))}));
            await step('server', async () => ({answers5xx: fails, log: log.since(from).slice(0, 10)}));
            return;
        }
        await step('1 enable', () => L.enableAnnouncements(app, page));
        await step('2 add type', async () => { await L.openManagement(app, page); await L.openTab(page, 'Announcement Types'); return L.addType(page, 'lt25d Event'); });
        await step('3 add announcements', async () => {
            await L.openManagement(app, page);
            return [
                await L.addAnnouncement(page, {title: 'lt25d Workshop', type: 'lt25d Event'}),
                await L.addAnnouncement(page, {title: 'lt25d Notice'}),
                await L.addAnnouncement(page, {title: 'lt25d Other'}),
            ].map(({title, status, id}) => ({title, status, id}));
        });
        await step('3 stored', async () => stored());
        await step('4 edit', () => L.editTitle(page, 'lt25d Notice', 'lt25d Notice, moved'));
        await step('4 stored', async () => stored());
        await step('5 delete', () => L.deleteAnnouncement(page, 'lt25d Notice, moved'));
        await step('5 stored', async () => stored());
        await step('6 remove type', async () => {
            await L.openTab(page, 'Announcement Types');
            const {dialog} = await L.openRemoveType(page, 'lt25d Event');
            const r = await L.confirmOk(page, dialog);
            return {status: r.status, types: await L.typeNames(page)};
        });
        await step('6 stored', async () => stored());
        await step('7 reload', async () => { await L.openManagement(app, page); return L.listTitles(page); });
        record('7-list', await screen(page));
        await idle(page).catch(() => {});
        await step('server', async () => ({answers5xx: fails, log: log.since(from).slice(0, 10)}));
    } finally {
        record(`${process.env.MODE || 'announcements'}-facts`, facts);
        await close();
    }
});
