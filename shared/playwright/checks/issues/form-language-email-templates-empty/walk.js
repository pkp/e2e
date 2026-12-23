// Issue report docs/issues/pkp-lib-10498-form-language-email-templates-empty.md (pkp/pkp-lib#10498):
// a language ticked under "Forms" and not under "UI" gets empty email templates, though its default texts are
// installed. The report's Steps, walked through the screens on PKP's default test dataset; the kit builds nothing.
//   (no argument)  the control (French under both), then the Steps
//   MODE=nb        what the fix must leave alone: a French text the manager typed, French under "UI" alone
//                  (the window's languages, its "Save", the French password email)
//   MODE=neither   the same for French under neither: no French text in what the template window loads
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/form-language-email-templates-empty/walk.js
// 3.5:          PKP_E2E_LINE=stable-3_5_0 in front of both
// Facts: .reports/<feature>/<id>/facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, signOut, record} = require('../../../probe');
const L = require('./lib');
const MODE = process.env.MODE || 'steps';

forEachApp(async (app) => {
    const fact = (k, v) => { record(MODE === 'steps' ? 'facts' : MODE, {[k]: v}, {merge: true}); console.log('[10498]', app.name, k, JSON.stringify(v).slice(0, 900)); };
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'rvaca');
        await {steps, nb: neighbours, neither}[MODE]();
    } finally {
        await close();
    }

    async function template(name) {
        const {manage, loaded} = await L.openTemplate(page, app);
        const read = await L.readFrench(manage);
        await L.snap(page, name);
        fact(name, {...read, loaded});
        return manage;
    }

    async function steps() {
        await template('control-french-ui-and-forms');
        fact('2-untick-ui', await L.pressFrench(page, app, 'uiLocale'));
        await L.snap(page, '2-languages');
        await template('5-french-forms-only');
        await signOut(page);
        await signIn(page, 'dbarnes');
        await L.openDecline(page, app);
        fact('6-letter-english', await L.readLetter(page));
        fact('7-switch', await L.switchToFrench(page));
        fact('7-letter-french', await L.readLetter(page));
        await L.snap(page, '7-letter-french');
        fact('8-record', await L.recordDecision(page));
        await L.snap(page, '8-record');
    }

    async function neighbours() {
        // a. a French subject the manager typed, French a form language only
        fact('a-untick-ui', await L.pressFrench(page, app, 'uiLocale'));
        const manage = await template('a-before');
        await manage.subjectBox('fr_CA').fill('Objet lt23g');
        fact('a-save', (await manage.pressTemplateSave()).status);
        await template('a-after');
        // b. French an interface language only
        fact('b-tick-ui', await L.pressFrench(page, app, 'uiLocale'));
        fact('b-untick-forms', await L.pressFrench(page, app, 'formLocale'));
        const b = await template('b-french-ui-only');
        fact('b-save', (await b.pressTemplateSave()).status);
        await signOut(page);
        fact('b-french-password-email', await L.frenchPasswordEmail(page, app));
    }

    // French under neither: its default texts stay out of what the page loads (pkp/pkp-lib#6432)
    async function neither() {
        fact('untick-forms', await L.pressFrench(page, app, 'formLocale'));
        fact('untick-ui', await L.pressFrench(page, app, 'uiLocale'));
        await template('french-neither');
    }
});
