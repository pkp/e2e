// pkp-lib#13392 issue walk (docs/issues/pkp-lib-13392-deleted-discussion-files-left-on-server.md): the file
// attached to a discussion stays on the server after the discussion is deleted.
//
// Runs on a fleet loaded from PKP's default test dataset, reset before each run:
//   PROBE_FEATURE=<dataset feature> PROBE_AGENT=<id> node bin/probe.js all \
//     shared/playwright/checks/issues/deleted-discussion-files-left-on-server/walk.js [neighbour|draft|others|wayround]
//   (PKP_E2E_LINE=stable-3_5_0 in front for 3.5.)
// No assertions: each step is recorded with screen(); <mode>-facts-<app>.json holds the reads.
//
// steps (default): dbarnes adds "lt25a file to remove" with replacement.pdf attached, deletes it, then exports
//   the submission (Native XML Plugin). The submission's folder and file rows are read before and after.
// neighbour (runs alone, main): what the clean-up must leave.
//   A  a file of the submission attached to a discussion ("Attach Workflow Files"), the discussion deleted
//   B  discussion C's upload taken into "Draft Files" ("Upload/Select Files"), then C deleted (OJS, OMP)
//   D  a second discussion with a file, not deleted
// draft (runs alone, main, read only): "Draft Files" read again, for a run after the upgrade step.
// others (runs alone, 3.5): the other ways a discussion's message goes: "Add discussion" with an upload then
//   "Cancel"; a reply with a file, its row's "Delete"; "Add Message" with an upload then "Cancel".
// wayround (runs alone, both lines): a file link saved before the delete, opened after it by dbarnes and by admin; the file
//   taken off in "Edit" before the delete; main, OJS and OMP: the same "Remove" once "Draft Files" has a copy.
const {forEachApp, launch, signIn, screen, record, shot, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = ['neighbour', 'draft', 'others', 'wayround'].find((m) => process.argv.includes(m)) || 'steps';
const NAME = 'lt25a file to remove';

forEachApp(async (app) => {
    const is35 = (app.line || 'main') !== 'main';
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const {page, close} = await launch(app);
    const log = serverLog(app);
    const from = log.mark();
    const step = async (name, fn) => {
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {failed: String(e.stack || e).split('\n').slice(0, 5).join(' | ')};
            record(`${MODE}-${name}-failed`, await screen(page).catch(() => null));
            await shot(page, `${MODE}-${name}-failed`).catch(() => {});
        }
        console.log(`[${app.name}] ${name} ${JSON.stringify(facts[name])}`);
    };
    const add = is35 ? L.add35 : L.add;
    const remove = is35 ? L.remove35 : L.remove;
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        if (MODE === 'steps') {
            await step('before', () => L.stored(app));
            await step('add', () => add(page, app, {name: NAME, label: 'steps'}));
            await step('attached', () => L.stored(app));
            await step('delete', () => remove(page, app, NAME, 'steps'));
            await step('after', () => L.stored(app));
            await step('export', () => L.exportNative(page, app, 'steps'));
        }
        if (MODE === 'neighbour') {
            const w = L.WORDS[app.name];
            await step('addC', () => add(page, app, {name: 'lt25a kept discussion', label: 'nbC'}));
            if (w.ownFile) {
                await step('addA', () => add(page, app, {name: 'lt25a own file', own: w.ownFile, label: 'nbA'}));
                await step('attachedA', () => L.stored(app).rows);
                await step('deleteA', () => remove(page, app, 'lt25a own file', 'nbA'));
                await step('afterA', () => L.stored(app).rows);
            }
            if (w.draftFiles) {
                await step('taken', () => L.takeIntoDraftFiles(page, app, 'nbB'));
                await step('rowsTaken', () => L.stored(app).rows);
                await step('addD', () => add(page, app, {name: 'lt25a second discussion', label: 'nbD'}));
                await step('deleteB', () => remove(page, app, 'lt25a kept discussion', 'nbB'));
                await step('draftAfter', () => L.readDraftFiles(page, app, 'nbB-draft-after'));
            } else {
                await step('addD', () => add(page, app, {name: 'lt25a second discussion', label: 'nbD'}));
                await step('deleteB', () => remove(page, app, 'lt25a kept discussion', 'nbB'));
            }
            await step('after', () => L.stored(app));
        }
        if (MODE === 'draft') {
            await step('stored', () => L.stored(app));
            if (L.WORDS[app.name].draftFiles) await step('draftFiles', () => L.readDraftFiles(page, app, 'draft'));
        }
        if (MODE === 'wayround') {
            await step('linkAdd', () => add(page, app, {name: 'lt25a linked', label: 'way1'}));
            await step('links', () => L.fileLinks(page, app, 'lt25a linked', 'way1'));
            const href = Array.isArray(facts.links) && facts.links[0] ? facts.links[0].href : null;
            if (href) await step('linkBefore', () => L.openSaved(page, href));
            await step('linkDelete', () => remove(page, app, 'lt25a linked', 'way1'));
            if (href) await step('linkAfter', () => L.openSaved(page, href));
            if (href) await step('linkAfterAdmin', async () => {
                const admin = await launch(app);
                try {
                    await signIn(admin.page, 'admin', {contextPath: app.contextPath});
                    return await L.openSaved(admin.page, href);
                } finally {
                    await admin.close();
                }
            });
            await step('linkStored', () => L.stored(app).rows);
            await step('editAdd', () => add(page, app, {name: 'lt25a edited', label: 'way2'}));
            await step('editAttached', () => L.stored(app).rows);
            await step('editRemove', () => L.removeInEdit(page, app, 'lt25a edited', 'way2'));
            await step('editAfter', () => L.stored(app));
            if (!is35 && L.WORDS[app.name].draftFiles) {
                await step('copyAdd', () => add(page, app, {name: 'lt25a copied', label: 'way3'}));
                await step('copyTaken', () => L.takeIntoDraftFiles(page, app, 'way3'));
                await step('copyRows', () => L.stored(app).rows);
                await step('copyLinks', () => L.fileLinks(page, app, 'lt25a copied', 'way3'));
                await step('copyRemove', () => L.removeInEdit(page, app, 'lt25a copied', 'way3'));
                await step('copyDraft', () => L.readDraftFiles(page, app, 'way3-after'));
                await step('copyAfter', () => L.stored(app));
            }
        }
        if (MODE === 'others') {
            await step('cancelNew', async () => ({...(await L.add35(page, app, {name: 'lt25a cancelled', end: 'Cancel', label: 'oth1'})), after: L.stored(app).discussionRows}));
            await step('host', () => L.add35(page, app, {name: 'lt25a host', label: 'oth2'}));
            await step('replyDeleted', async () => {
                const before = L.stored(app).discussionRows.length;
                const out = await L.reply35(page, app, 'lt25a host', {end: 'OK', label: 'oth3'});
                const mid = L.stored(app).discussionRows.length;
                const del = await L.deleteMessage35(page, app, 'lt25a host', 'A second file.', 'oth3');
                return {out, before, mid, del, after: L.stored(app).discussionRows};
            });
            await step('replyCancelled', async () => {
                const out = await L.reply35(page, app, 'lt25a host', {end: 'Cancel', label: 'oth4'});
                return {out, after: L.stored(app).discussionRows};
            });
        }
    } finally {
        facts.serverLog = log.since(from);
        record(`${MODE}-facts`, facts);
        await close();
    }
});
