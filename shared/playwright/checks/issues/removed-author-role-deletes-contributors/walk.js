// Issue report docs/issues/U41-removed-author-role-deletes-contributors-stable-3_5_0.md (the 3.5
// version's U41 spec, Rule 13): the report's Steps to reproduce, walked through the screens as the
// dataset's manager `rvaca` on PKP's default test dataset (a dataset fleet). The kit builds nothing.
// MODE=
//   steps  (default) 1-2 "Create New Role" "ir1231a Photographer" at the Author level; 3-4 give it to the
//          only contributor of a published item and to one of several on another; 5 the public page
//          and list; 6 "Remove" > "OK"; 7 both items' "Contributors", the public page and list.
//          On `main` the contributor form offers no such role: the walk records the choices and goes on.
//   nb     what a fix must leave alone, and the way round: a role nobody ever held is removed; a role given to a
//          contributor and taken back is removed and the contributor stays; "Author" (held by
//          users) and "Translator" (OPS: "Author" alone) are refused as before.
//   rename a site upgraded from 3.3, on the state `steps` left (no reset): the nameless role's
//          "Edit", its name and abbreviation typed again, "OK"; both items' "Contributors".
//   twin   `main` only: Settings > Workflow > Submission > "Contributor Roles": a role a contributor
//          holds, "Delete Role".
//
// Reset first:  PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-ir1231a-3_5 --dataset 1 --reset
//               (a site upgraded from 3.3: PKP_E2E_DATASET_BRANCH=stable-3_3_0 in front too)
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-ir1231a-3_5 PROBE_AGENT=ir1231a node bin/probe.js all shared/playwright/checks/issues/removed-author-role-deletes-contributors/walk.js
// Run (main):   PROBE_FEATURE=issues-ir1231a PROBE_AGENT=ir1231a node bin/probe.js all shared/playwright/checks/issues/removed-author-role-deletes-contributors/walk.js
// Facts: .reports/<feature>/ir1231a/<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';

forEachApp(async (app) => {
    const c = L.CASES[app.name];
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const fact = (k, v) => {
        facts[k] = v;
        record(MODE, facts);
        console.log(`[ir1231a ${app.name}] ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
    };
    const log = serverLog(app);
    const from = log.mark();
    const {page} = await launch(app);
    const {page: visitor} = await launch(app);
    page.on('dialog', async (d) => {
        fact(`browserDialog-${Date.now()}`, {type: d.type(), message: L.flat(d.message())});
        await d.accept().catch(() => {});
    });
    try {
        await signIn(page, 'rvaca', {contextPath: app.contextPath});

        if (MODE === 'steps') {
            fact('roleKey', L.roleKey(app));
            fact('step2-create', await L.createRole(page, app, L.ROLE));
            fact('step3-only', await L.giveRole(page, app, c.only, L.ROLE.name));
            fact('step4-several', await L.giveRole(page, app, c.several, L.ROLE.name));
            fact('stored-before', {only: L.stored(app, c.only.id), several: L.stored(app, c.several.id)});
            fact('step5-public', await L.publicPages(visitor, app, c.only.id, '05-before'));
            fact('step6-remove', await L.removeRole(page, app, L.ROLE.name, '06-remove'));
            fact('step7-only', await L.openContributors(page, app, c.only.id));
            record('07-only', await screen(page));
            await shot(page, '07-only');
            fact('step7-several', await L.openContributors(page, app, c.several.id));
            await shot(page, '07-several');
            fact('step7-public', await L.publicPages(visitor, app, c.only.id, '07-after'));
            fact('stored-after', {only: L.stored(app, c.only.id), several: L.stored(app, c.several.id)});
        }

        if (MODE === 'nb') {
            const never = {name: 'ir1231a Spare', abbrev: 'SPA', level: 'Author'};
            const back = {name: 'ir1231a Helper', abbrev: 'HEL', level: 'Author'};
            fact('never-create', await L.createRole(page, app, never));
            fact('never-remove', await L.removeRole(page, app, never.name, 'nb-never'));
            fact('back-create', await L.createRole(page, app, back));
            fact('back-give', await L.giveRole(page, app, c.several, back.name));
            fact('back-take', await L.giveRole(page, app, c.several, 'Author'));
            fact('back-remove', await L.removeRole(page, app, back.name, 'nb-back'));
            fact('back-contributors', await L.openContributors(page, app, c.several.id));
            fact('author-remove', await L.removeRole(page, app, 'Author', 'nb-author'));
            if (app.name !== 'ops') {
                fact('translator-remove', await L.removeRole(page, app, 'Translator', 'nb-translator'));
            }
            fact('stored', L.stored(app, c.several.id));
        }

        if (MODE === 'rename') {
            fact('rename', await L.renameNameless(page, app, L.ROLE));
            fact('only', await L.openContributors(page, app, c.only.id));
            fact('several', await L.openContributors(page, app, c.several.id));
        }

        if (MODE === 'twin') {
            const {ContributorRolesScreen} = require(`${app.suiteDir}/pages/ContributorPages.js`);
            const roles = new ContributorRolesScreen(page, app.contextPath);
            await roles.goto();
            const add = await roles.openAddRole();
            await add.locator('.pkpFormLocales__locale').filter({hasText: 'French'}).first().click();
            await roles.addRole({identifier: 'EDITOR', names: {en: L.ROLE.name, fr_CA: L.ROLE.name}}, add);
            fact('give', await L.giveRole(page, app, c.only, L.ROLE.name));
            await roles.goto();
            await roles.openRoleAction(L.ROLE.name, 'Delete Role');
            const dialog = roles.typeToConfirmDialog();
            fact('question', L.flat(await dialog.innerText()));
            await dialog.locator('input').first().fill('EDITOR');
            await roles.confirmDeleteButton(dialog).click();
            await roles.errorDialog().waitFor({timeout: 30_000});
            fact('refused', L.flat(await roles.errorDialog().innerText()));
            await shot(page, 'twin-refused');
            fact('contributors', await L.openContributors(page, app, c.only.id));
        }
    } catch (error) {
        fact('error', String(error.stack || error).slice(0, 1500));
        await shot(page, 'error').catch(() => {});
        throw error;
    } finally {
        fact('serverLog', log.since(from).map((l) => L.flat(l, 700)));
    }
});
