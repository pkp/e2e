// Kept walk of issue report docs/issues/pkp-lib-9988-long-mailing-address-save-hangs.md, on PKP's default test dataset:
//   steps (default): `dbarnes`, Profile › "Contact": "Phone" and an address of eight lines in "Mailing Address", "Save",
//     reload, read; then `admin`, Administration › "Hosted …" › "Settings wizard" › "Users" › "Edit User" on ccorino
//     (OMP aclark), the same address, "OK", reload, read.
//   nb: the neighbour: the same two saves with seven of the eight lines, which fit the column with the fix in and out.
// No assertions: the script records, the reader judges.
// Reset first:  npm run reset:<app> -- --dataset <n>
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js <app|all> shared/playwright/checks/issues/long-mailing-address-save-hangs/walk.js [nb]
//               (3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front)
// Fix trial:    after the reset, with the fix in, run run-migration.php (its header has the command).
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog} = require('../../../probe');
const L = require('./lib.js');

const nb = process.argv.slice(2).includes('nb');
const lines = nb ? L.SHORT : L.LINES;
const name = nb ? 'nb' : 'steps';

forEachApp(async (app) => {
    const facts = {app: app.name, line: app.line || 'main', mode: name, visibleCharacters: lines.join('').length};
    const log = serverLog(app);
    /** The first line of the error, without the file it names. */
    const errors = (from) => log.since(from).map(String).filter((l) => /PHP Fatal error.*22001/.test(l)).map((l) => l.replace(/ in \/.*/, ''));

    async function as(user, fn) {
        const {page, close} = await launch(app);
        try {
            await signIn(page, user);
            await fn(page);
        } catch (e) {
            facts[`${user}Error`] = String((e && e.stack) || e).slice(0, 1000);
            await shot(page, `${name}-${user}-error`).catch(() => {});
        } finally {
            await close();
        }
    }

    await as('dbarnes', async (page) => {
        const {ProfilePage} = require('../../../pages/ProfilePage.js');
        const profile = new ProfilePage(page, app.contextPath);
        const open = async () => { await profile.goto('identity'); await profile.open('contact'); };
        await open();                                                                            // 1-2
        const form = profile.form('contact');
        facts.countryBefore = await profile.country().inputValue();
        await profile.phone().fill('555 0199');                                                  // 3
        facts.typed = await L.typeAddress(page, form, lines);                                    // 4
        const from = log.mark();
        facts.save = await L.press(page, profile.saveButton(), /\/profile-tab\/save-contact/, form);   // 5
        facts.saveLog = errors(from);
        const s = await screen(page).catch((e) => ({error: String(e)}));
        record(`${name}-5-saved`, s);
        facts.saveNotices = s.notices;
        await shot(page, `${name}-5-saved`);
        await open();                                                                            // 6
        facts.afterReload = {address: await L.readAddress(page, form), phone: await profile.phone().inputValue()};
        await shot(page, `${name}-6-reloaded`);
        facts.stored = L.stored(app, 'dbarnes');
    });

    await as('admin', async (page) => {
        const who = L.EDITED[app.name];
        let win = await L.openEditUser(page, app, who);                                          // 7-8
        facts.editTyped = await L.typeAddress(page, win.form, lines);                            // 9
        const from = log.mark();
        facts.ok = await L.press(page, win.okButton, /update-user/, win.form);                   // 10
        facts.okLog = errors(from);
        const s = await screen(page).catch((e) => ({error: String(e)}));
        record(`${name}-10-ok`, s);
        facts.okNotices = s.notices;
        await shot(page, `${name}-10-ok`);
        win = await L.openEditUser(page, app, who);                                              // 11
        facts.editAfterReload = await L.readAddress(page, win.form);
        facts.editStored = L.stored(app, who);
        await idle(page);
    });

    record(`${name}-facts`, facts);
    console.log(JSON.stringify(facts, null, 1));
});
