// U03 on stable-3_5_0, from the OPS test run of 2026-12-24 (T-ops-1; Rule 8d): on Profile › "Roles" a
// word typed in "Reviewing interests" without Enter or a comma becomes a tag as "Save" is pressed; when
// that tag fills the line the box grows and "Save" moves down under the pointer, so the press sends
// nothing. Kept check: run on demand, never in CI; one scratch journal per case, a Reader.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U03-stable-3_5_0 PROBE_AGENT=t1 PROBE_RUN=s1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/T1/save-press.js
// Prints, per set of words and window width: the box's height and the place of "Save" before and after
// the press, the save requests it sent, and for a lost press what a second one sends; facts-save-press.
const {forEachApp, launch, tag, signIn, shot, record} = require('../../../probe');
const {ProfilePage} = require('../../../pages/ProfilePage.js');
forEachApp(async (app) => {
    const facts = {};
    const r4 = Math.random().toString(36).slice(2, 6);
    const sets = {tagged: ['glaciology', 'ethnobotany', 'palynology'].map((w) => `${w}u03s6opsw5iu${r4}`),
        words: [`glaciology and ice cores ${r4}`, `ethnobotany of the Andes ${r4}`, `palynology of peat ${r4}`], brief: [`glaciology${r4}`, `ethnobotany${r4}`, `palynology${r4}`]};
    for (const [label, words] of Object.entries(sets)) for (const width of [1280, 1000]) {
        const t = tag('u03t1'), u = `${t}rd`;
        await app.api.createContext({tag: t, users: [{username: u, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']}]});
        const browser = await launch(app); const {page} = browser;
        await page.setViewportSize({width, height: 720});
        await signIn(page, u, {contextPath: t});
        const p = new ProfilePage(page, t);
        await p.goto('roles');
        const posts = []; page.on('request', (r) => { if (r.method() === 'POST' && /save-roles/.test(r.url())) posts.push(r.url()); });
        await p.addInterest(words[0]); await p.addInterest(words[1], {terminator: ','});
        await p.interestsInput().pressSequentially(words[2]);
        const at = () => page.evaluate(() => ({box: Math.round(document.querySelector('#interests ul.tagit').getBoundingClientRect().height), save: Math.round([...document.querySelectorAll('#rolesForm button')].pop().getBoundingClientRect().top)}));
        await p.saveButton().scrollIntoViewIfNeeded();
        const before = await at();
        await p.saveButton().click(); await page.waitForTimeout(2500);
        const o = {before, after: await at(), posts: posts.length, chips: (await p.interestChips().count())};
        if (!posts.length) { await shot(page, `lost-${label}-${width}`, {viewport: true}); await p.saveButton().click(); await page.waitForTimeout(2000); o.secondPress = posts.length; }
        console.log(app.name, label, width, JSON.stringify(o));
        facts[`${label}-${width}`] = o;
        await browser.close();
    }
    record('facts-save-press', facts);
});
