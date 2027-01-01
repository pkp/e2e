// pkp/pkp-lib#13134: the sentence under "Issue Assignment" does not describe its choices.
// PKP's default test dataset, OJS, signed in as `dbarnes`. Modes (the first argument):
//   walk (default), the report's Steps:
//     settings  submission 5, "Publication Settings": the sentence and the choices
//     panel     submission 5: "Title & Abstract" › "Schedule For Publication": the sentence and the choices
//     windows   each of the four choices on a submission of its own (a confirmed version's button goes
//               straight to the window), "Version of Record", "Major", its issue, "Confirm": what the
//               window says will happen; nothing in it is pressed, so nothing is published
//   neighbour, what the fix must leave alone: every field's heading, help and choices on both screens
//     (submission 9). Saves nothing.
//   On stable-3_5_0 either mode reads what submission 5's publish button opens (no such choices there).
// Each step records its state rather than throwing, so a run with the fix applied reads through.
//
// Reset first:  npm run fleet-prep -- --feature issues-lr0101f --dataset 1 --reset
// Run (main):   PROBE_FEATURE=issues-lr0101f PROBE_AGENT=lr0101f node bin/probe.js ojs shared/playwright/checks/issues/issue-assignment-text-misdescribes-choices/walk.js [walk|neighbour]
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lr0101f-3_5 PROBE_AGENT=lr0101f node bin/probe.js ojs shared/playwright/checks/issues/issue-assignment-text-misdescribes-choices/walk.js
const {forEachApp, launch, signIn, screen, record, shot} = require('../../../probe');
const L = require('./lib');

const mode = process.argv[2] || 'walk';
const BACK = /Vol\. 1 No\. 2 \(2014\)/;
const FUTURE = /Vol\. 2 No\. 1 \(2015\)/;
const CHOICES = [
    [5, 'Assign To Future Issue and Publish Immediately', FUTURE],
    [6, 'Assign To Current/Back Issue', BACK],
    [9, "Don't Assign To An Issue", null],
    [15, 'Assign To Future Issue and Schedule Only', FUTURE],
];

async function step(f, key, fn) {
    try {
        f[key] = await fn();
    } catch (e) {
        f[key] = {error: L.flat(e.message)};
    }
    console.log(`[fact] ${f.line} ${f.run} ${key}: ${JSON.stringify(f[key])}`);
}

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const f = {app: app.name, line: app.line || 'main', run: process.env.PROBE_RUN || null, mode};
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    const keep = async (name) => {
        record(`${mode}-${name}`, await screen(page));
        await shot(page, `${mode}-${name}`).catch(() => {});
    };
    try {
        await signIn(page, 'dbarnes');

        if (f.line !== 'main') {
            await step(f, 'publish35', async () => {
                const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
                const workflow = new WorkflowPage(page, app.contextPath);
                await workflow.gotoEditorial(5);
                await (await workflow.revealPublicationEntry('Title & Abstract')).click();
                const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish)$/}).first();
                await button.click();
                await L.sleep(2500);
                const s = await screen(page);
                await keep('publish35');
                return {dialog: L.flat(s.text && s.text.dialog, 600), assignmentRadios: await page.locator('input[name="assignment"]').count()};
            });
            return;
        }

        if (mode === 'neighbour') {
            await step(f, 'settingsFields', async () => L.readFields((await L.openSettings(page, app, 9)).form));
            await step(f, 'panelFields', async () => L.readFields((await L.openPanel(page, app, 9)).panel));
            return;
        }

        await step(f, 'settings', async () => {
            const {form} = await L.openSettings(page, app, 5);
            await keep('settings');
            return (await L.readFields(form)).find((x) => x.assignment);
        });
        await step(f, 'panel', async () => {
            const {panel} = await L.openPanel(page, app, 5);
            const fields = await L.readFields(panel);
            await panel.locator('input[name="assignment"]').first().scrollIntoViewIfNeeded();
            await keep('panel');
            return fields.find((x) => x.assignment);
        });
        for (const [sid, choice, issue] of CHOICES) {
            await step(f, `window: ${choice}`, async () => {
                const {pub, panel} = await L.openPanel(page, app, sid);
                return L.windowFor(page, pub, panel, choice, issue);
            });
        }
    } finally {
        record(`facts-${mode}`, f);
        await close();
    }
});
