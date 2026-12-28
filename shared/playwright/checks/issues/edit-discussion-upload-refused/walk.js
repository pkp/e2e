// pkp/pkp-lib#11419 issue walk (docs/issues/pkp-lib-11419-edit-discussion-upload-refused.md): on 3.5 an
// editor who edits a discussion somebody else started is refused "Upload File".
//
// Runs on a fleet loaded from PKP's default test dataset, reset before each run (and between modes):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=<dataset feature> PROBE_AGENT=<id> [MODE=<mode>] \
//     node bin/probe.js all shared/playwright/checks/issues/edit-discussion-upload-refused/walk.js
//   (without PKP_E2E_LINE it walks main, mode steps only.)
// No assertions: every screen is recorded with screen(); <mode>-facts-<app>.json holds the reads.
//
// steps (default): dbarnes opens the discussion minoue wrote (OPS: one dbuskins adds first), "Edit" beside
//   "Participants", "Upload File"; where the wizard opens, the file goes through it, "OK", the discussion read again.
// around (3.5): the same by the other people offered "Edit" (admin; OJS and OMP dbuskins, Section or Series editor),
//   then dbarnes's ways round: "Select Files" in the same window, and a reply with an upload.
// nb (3.5): what a fix must leave as it is, in a discussion dbuskins adds: dbuskins's own upload under "Edit", and an upload in
//   dbarnes's reply and in dbuskins's.
const {forEachApp, launch, signIn, screen, record, shot, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';

forEachApp(async (app) => {
    // The writer of the dataset's own discussion is not among its participants, so cannot open it: nb adds one
    const w = MODE === 'nb' ? L.useOwn(app.name) : L.WORDS[app.name];
    const is35 = app.line === 'stable-3_5_0';
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const log = serverLog(app);
    const from = log.mark();

    /** One person's part in a browser of its own, so no window of the last one stays open. */
    const as = async (username, name, fn) => {
        const {page, close} = await launch(app);
        try {
            await signIn(page, username, {contextPath: app.contextPath});
            facts[name] = await fn(page);
        } catch (e) {
            facts[name] = {failed: String(e.stack || e).split('\n').slice(0, 6).join(' | ')};
            record(`${MODE}-${name}-failed`, await screen(page).catch(() => null));
            await shot(page, `${MODE}-${name}-failed`).catch(() => {});
        } finally {
            await close();
        }
        console.log(`[${app.name}] ${name} ${JSON.stringify(facts[name])}`);
    };

    /** Edit the discussion and press "Upload File"; after an upload, "OK" and the messages read again. */
    const editAndUpload = (label) => async (page) => {
        const {row, form, offers} = await L.edit35(page, app);
        const upload = await L.upload35(page, app, form.files, label);
        await shot(page, `${label}-after-press`);
        if (!upload.wizard) return {row, offers, upload};
        const ok = await L.ok35(page);
        return {row, offers, upload, ok, messages: await L.read35(page, app, label)};
    };

    if (w.add) await as(w.writer, 'add', (page) => (is35 ? L.add35(page, app) : L.addMain(page, app)));

    if (MODE === 'steps') {
        await as('dbarnes', 'steps', is35 ? editAndUpload('steps') : (page) => L.editMain(page, app));
    }
    if (MODE === 'around' && is35) {
        await as('admin', 'admin', editAndUpload('admin'));
        if (app.name !== 'ops') await as('dbuskins', 'dbuskins', editAndUpload('dbuskins'));
        await as('dbarnes', 'select', async (page) => {
            const {form} = await L.edit35(page, app);
            return L.select35(page, form.files, 'select');
        });
        await as('dbarnes', 'reply', (page) => L.reply35(page, app, 'The file is attached here.', 'reply'));
        await as('dbarnes', 'messages', (page) => L.read35(page, app, 'around'));
    }
    if (MODE === 'nb' && is35) {
        await as(w.writer, 'writerEdit', editAndUpload('writer'));
        await as('dbarnes', 'reply', (page) => L.reply35(page, app, 'The file is attached here.', 'reply'));
        await as(w.writer, 'writerReply', (page) => L.reply35(page, app, 'Another file for you.', 'writer-reply'));
        await as('dbarnes', 'messages', (page) => L.read35(page, app, 'nb'));
    }
    facts.serverLog = log.since(from);
    record(`${MODE}-facts`, facts);
});
