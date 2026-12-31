// Issue report docs/issues/U09-A19-static-page-content-change-lost-on-close.md: the fix's reach on the
// Profile page's picture. "Public" is a `FileUploadFormHandler` form too, but its upload is stored at once
// and answered with a redirect to the same tab, so a picture alone must never make the browser ask.
// On PKP's default test dataset (a dataset fleet); the kit builds nothing. Each upload goes through the
// page's own "Upload File" button and the browser's file chooser, as a press lets the browser ask at all.
//   pp1  `dbarnes`, "Edit Profile" › "Public": a picture picked, nothing else changed
//   pp2  the same again, over the stored picture
//   pp3  "Bio Statement" typed first, then a picture (the page is loaded again, the text is not saved)
//
// Run:   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/static-page-content-change-lost-on-close/profile-picture.js
// Facts: .reports/<feature>/<id>/picture-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, record, idle} = require('../../../probe');
const P = require('../free-form-review-leaving-loses-text-unasked/lib');
const PNG = {name: 'me.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==', 'base64')};

forEachApp(async (app) => {
    const fact = (k, v) => { record('picture-facts', {[k]: v}, {merge: true}); console.log('[picture]', app.name, k, JSON.stringify(v).slice(0, 500)); };
    const {page} = await launch(app);
    await signIn(page, 'dbarnes');
    const p = P.profile(page, app);
    const pick = async () => {
        const order = [];
        const dialog = (d) => order.push(`dialog:${d.type()}`);
        const nav = (f) => { if (f === page.mainFrame()) order.push('page loaded'); };
        page.on('dialog', dialog);
        page.on('framenavigated', nav);
        let status = null;
        const asked = await P.asking(page, async () => {
            const answer = page.waitForResponse((r) => /upload-profile-image/.test(r.url()), {timeout: P.T});
            const loaded = page.waitForEvent('load', {timeout: 20000}).catch(() => null);
            const [chooser] = await Promise.all([page.waitForEvent('filechooser', {timeout: P.T}), p.imageFileInput().click({force: true})]);
            await chooser.setFiles(PNG);
            status = (await answer).status();
            await loaded;
        });
        page.off('dialog', dialog);
        page.off('framenavigated', nav);
        await idle(page).catch(() => {});
        return {asked, status, order, url: page.url().replace(app.baseURL, ''), stored: await p.profileImage().isVisible().catch(() => false)};
    };
    await p.goto('public');
    fact('pp1-picture-alone', await pick());
    await p.goto('public');
    fact('pp2-picture-again', await pick());
    await p.goto('public');
    fact('pp3-typed', await P.typeBox(page, 'publicProfileForm', 'biography', 'ir1231d bio typed and not saved'));
    fact('pp3-picture-after-text', await pick());
    fact('pp3-bio', await P.boxText(page, 'publicProfileForm', 'biography'));
});
