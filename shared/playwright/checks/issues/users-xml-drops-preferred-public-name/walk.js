// Issue report docs/issues/pkp-lib-6572-users-xml-drops-preferred-public-name.md (pkp/pkp-lib#6572) {OJS OMP}:
// the report's Steps to reproduce, walked through the screens on PKP's default test dataset
// (a dataset fleet, harness.md "Dataset fleets"). The kit builds nothing.
//   steps      (default) `minoue` saves a "Preferred Public Name" in English and French; the public
//              "Editorial Masthead"; `rvaca` exports the account with the "Users XML Plugin", the
//              file's "minoue" becomes "minoue2", the copy is imported; the masthead again; both
//              accounts' name boxes in the Site Administrator's "Edit User"
//   neighbour  what a fix must leave alone: an account without the name (`dbuskins`) exports without
//              it and its copy imports without one; and a file naming an account that exists, with
//              <preferred_public_name> written in by hand, does not change that account (without
//              the fix the format refuses the element)
//   same-site  a move inside one install: `minoue` saves the name, `admin` creates a second journal
//              (press) on screen and imports the exported file there, unchanged; the account keeps
//              its name, shown on the second journal's masthead, and gains the role
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> [PROBE_RUN=<r>] node bin/probe.js all shared/playwright/checks/issues/users-xml-drops-preferred-public-name/walk.js [steps|neighbour|same-site]
//               (PKP_E2E_LINE=stable-3_5_0 in front for 3.5)
// Facts:        .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, record, shot, sql} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';
const NAME = {en: 'Dr. Minoti Inoue-lt30j', fr_CA: 'Dre Minoti Inoue-lt30j'};

forEachApp(async (app) => {
    if (app.name === 'ops') return console.log('[walk] ops: no Users XML Plugin');
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet only (fleet-prep --dataset)');
    let page, close;
    const as = async (user) => {
        if (close) await close();
        ({page, close} = await launch(app));
        if (user) await signIn(page, user);
    };
    const attempt = async (key, fn) => {
        let v;
        try {
            v = await fn();
        } catch (e) {
            v = {error: L.flat(e.message, 400)};
            await shot(page, `${MODE}-${key}-error`).catch(() => {});
        }
        record(`facts-${MODE}`, {[key]: v}, {merge: true});
        console.log('[walk]', app.name, key, JSON.stringify(v));
        return v;
    };

    if (MODE === 'steps') {
        await as('minoue');
        await attempt('1-profile', async () => ({...(await L.savePreferredName(app, page, NAME)), stored: L.names(app, 'minoue')}));
        await as(null);
        await attempt('2-masthead', () => L.masthead(app, page, 'masthead-before'));
        await as('rvaca');
        let xml = '';
        await attempt('3-export', async () => {
            const r = await L.exportUser(app, page, 'minoue');
            xml = r.xml;
            return {file: r.file, holdsTheName: /Inoue-lt30j/.test(xml), elements: L.userElements(xml)};
        });
        await attempt('5-import', () => L.importXml(app, page, 'import-minoue2', xml.replaceAll('minoue', 'minoue2')));
        await as(null);
        await attempt('6-masthead', () => L.masthead(app, page, 'masthead-after'));
        await as('admin');
        await attempt('edit-user-minoue', () => L.editUserNames(app, page, 'minoue'));
        await attempt('edit-user-minoue2', () => L.editUserNames(app, page, 'minoue2'));
        await attempt('stored-minoue2', async () => L.names(app, 'minoue2'));
    } else if (MODE === 'same-site') {
        await as('minoue');
        await attempt('profile', () => L.savePreferredName(app, page, NAME));
        await as('rvaca');
        let xml = '';
        await attempt('export', async () => {
            xml = (await L.exportUser(app, page, 'minoue')).xml;
            return {holdsTheName: /Inoue-lt30j/.test(xml)};
        });
        await as('admin');
        const second = L.within(app, 'lt30jsecond');
        await attempt('second-created', () => L.createContext(page, app, {name: 'Second lt30j', initials: 'SEC', path: 'lt30jsecond', email: 'lt30jsecond@mailinator.com'}));
        await attempt('second-import', () => L.importXml(second, page, 'import-second', xml));
        await attempt('second-masthead', () => L.masthead(second, page, 'masthead-second'));
        await attempt('stored', async () => ({
            accounts: sql(app, "select count(*) from users where username like 'minoue%'").trim(),
            names: L.names(app, 'minoue'),
        }));
    } else {
        await as('rvaca');
        let xml = '';
        await attempt('nb-export-without-name', async () => {
            const r = await L.exportUser(app, page, 'dbuskins');
            xml = r.xml;
            return {holdsAnElement: /preferred/i.test(xml), elements: L.userElements(xml)};
        });
        await attempt('nb-import-without-name', async () => ({...(await L.importXml(app, page, 'import-dbuskins2', xml.replaceAll('dbuskins', 'dbuskins2'))), stored: L.names(app, 'dbuskins2')}));
        await attempt('nb-import-existing', async () => {
            const changed = xml.replace('</username>', '</username><preferred_public_name locale="en">Changed lt30j</preferred_public_name>');
            return {...(await L.importXml(app, page, 'import-dbuskins-changed', changed)), stored: L.names(app, 'dbuskins')};
        });
    }
    await close();
});
