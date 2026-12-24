// U03 on stable-3_5_0, from the OJS test run of 2026-12-24 (T-ojs-2; Rule 8d): on Profile › "Roles" a
// word the site already knows, typed in full in "Reviewing interests" and still being typed at "Save",
// is not saved, though "Your changes have been saved." shows. Controls: a word new to the site left the
// same way, and the known word ended with Enter. Kept check: run on demand, never in CI.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U03-stable-3_5_0 PROBE_AGENT=t1 PROBE_RUN=s1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/T1/suggested.js
const {forEachApp, launch, signIn, record, shot, tag} = require('../../../probe');
forEachApp(async (app) => {
    const {ProfilePage, ORDINARY_WINDOW} = require('../../../pages/ProfilePage.js');
    const t = tag('u03sg'), o = {}, w = `lichens${t.slice(-5)}`;
    await app.api.createContext({tag: t, users: ['a', 'b', 'c', 'd'].map((x) => ({username: `${t}${x}`, givenName: 'U', roles: ['reader']}))});
    const {page, close} = await launch(app);
    try {
        await page.setViewportSize(ORDINARY_WINDOW);
        let body = null; page.on('request', (r) => { if (/save-roles/.test(r.url())) body = (r.postData() || '').match(/name="interests[^]*?(?=------)|interests[^&]*/g); });
        const go = async (who, name, fn) => {
            await signIn(page, `${t}${who}`, {contextPath: t});
            const p = new ProfilePage(page, t); await p.goto('roles'); body = null;
            const r = await fn(p); await shot(page, `suggested-${name}-before`, {viewport: true});
            await p.save(); await p.expectSavedAtTopRight('roles'); await page.waitForTimeout(500);
            const left = await p.interestsInput().inputValue(), chips = await p.interestChips().allInnerTexts();
            await shot(page, `suggested-${name}-after`, {viewport: true});
            await p.goto('roles');
            o[name] = {typed: r, body, chipsAfterSave: chips, stillTyped: left, afterReload: await p.interestChips().allInnerTexts()};
            console.log(app.name, name, JSON.stringify(o[name]));
        };
        await go('a', 'new-word', async (p) => p.typeInterest(w));
        await go('b', 'suggested-list-open', async (p) => { const r = await p.typeInterest(w); await p.interestSuggestions().filter({hasText: w}).waitFor(); return r; });
        await go('c', 'suggested-saved-twice', async (p) => { await p.typeInterest(w); await p.interestSuggestions().filter({hasText: w}).waitFor(); await p.save(); await page.waitForTimeout(800); return 'first save pressed'; });
        await go('d', 'suggested-ended-with-enter', async (p) => { await p.addInterest(w); return 'enter'; });
        record('suggested', o);
    } finally { await close(); }
});
