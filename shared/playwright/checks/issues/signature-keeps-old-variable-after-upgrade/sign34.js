// Steps 1 and 2 of docs/issues/pkp-lib-13356-signature-variable-raw-after-upgrade.md, on a 3.4 install loaded from PKP's
// 3.4 default dataset: dbarnes writes the "Signature" with the two codes 3.4's "Insert Content" offers, then reads it after a reload.
//   PKP_E2E_LINE=stable-3_4_0 PROBE_FEATURE=<3.4 feature> PROBE_AGENT=<id> node bin/probe.js all <this file>
// carry.js then upgrades a copy of that install, and walk.js takes the steps after the upgrade.
const {forEachApp, launch, signIn, screen, shot, record} = require('../../../probe');
const L = require('./lib.js');

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await L.openSignature(page, app);
        const before = await L.readSignature(page);
        const written = await L.writeSignature(page, app);
        await L.openSignature(page, app);
        const after = await L.readSignature(page);
        record('signature-34', {...(await screen(page)), before, written, after});
        await shot(page, 'signature-34');
        console.log(JSON.stringify({app: app.name, before, written, after}, null, 1));
    } finally {
        await close();
    }
});
