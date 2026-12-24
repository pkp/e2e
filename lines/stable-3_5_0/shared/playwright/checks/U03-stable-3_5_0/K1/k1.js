// U03 on stable-3_5_0, chunk K1: the Profile page, names and contact details (Purpose; Actors "Open the Profile page" and
// "Edit Identity, Contact…"; Fields intro, Identity, Contact; Rules 1-5 and 7; Settings "Languages"; Cross-feature
// "Submission wizard" and "Emails management"; register A13, A17, A19; td4, td6). OJS, OMP and OPS.
//
// This script holds only what main's kept scripts do not settle on this version. The rest of the chunk is read from
//   shared/playwright/checks/U03/SW1/sw1.js   PHASES=shell | identity | contact | imperson | contrib | xfeat | extra
//   shared/playwright/checks/U03/I28/i28.js   PHASES=lv
// run on the version's fleet with PKP_E2E_LINE=stable-3_5_0 and an agent id of their own (each file's header has its line).
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"), twice (s1, then s2):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U03-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=forms,checks,feedback,leave,nav,contrib,sig,one] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js
//
// Helpers: lib.js beside it; the wizard's pages from lines/stable-3_5_0/apps/<app>/playwright/pages/. It reads no file
// another script writes. Each part seeds scratch contexts of its own (tag u03sk1…); `nav` reads the seeded accounts and
// changes nothing. No assertions: every screen is <part>-<name>-<run>-<app>.json/.png, the facts <part>-facts-<run>-<app>.json;
// a step that throws is recorded there as {FAILED}.
//
// Parts (all when PART is not set):
//   forms    the boxes per language: a journal whose primary language is not the site's; the rich-text pop-ups of a second
//            language; "Forms" ticked on Settings > Website > Setup > Languages; a preferred name set in French only
//   checks   values the browser lets through and the server refuses (Fields intro, Rule 2b); the avatar before the next page load
//   feedback where the answer to each tab's "Save" shows, and for how long, in a short, an ordinary and a tall window (Rules 2a, 2b)
//   leave    another tab pressed with one unsent change, on every tab (Rule 2c); after a refused save on Identity and
//            Password (2d); the page left by a link (2e)
//   nav      the top-right user menu on the editorial screens of each level (Rule 1)
//   contrib  a new submission's first contributor: full profile with a verified ORCID iD, empty profile, a submission in
//            French (Rule 7, A13, td4)
//   sig      the signature in predefined messages, "Notify" and decision emails, with one saved and with none (td6)
//   imp      a manager "Login As" an author: every tab is the author's, a Contact and an Identity save, then "Logout as" (Actors)
//   disc     "Add discussion" and "Add Message": text in "Message" alone, then the window's Close (A19's other places); its
//            helpers are the root's shared/playwright/checks/issues/static-page-content-change-lost-on-close/lib.js
//   one      on a copied database with its own server: a site with one journal (Rule 3), then with one language (Rule 7)
const {forEachApp, launch, signIn, record, note, loc, idle, tag, sql} = require('../../../probe');
const L = require('./lib.js');
const {UsersListPage} = require('../../../pages/UsersManagementPages.js');

const {flat, sleep} = L;
const RUN = process.env.PROBE_RUN || 's1';
const PARTS = (process.env.PART || 'forms,checks,feedback,leave,nav,contrib,sig,imp,disc,one').split(',');
const PK = 'publicknowledge';
const ORCID = 'https://orcid.org/0000-0002-1825-0097';

function kit(app, part) {
    const F = {};
    const log = (...a) => console.log(`[k1 ${app.name} ${part} ${RUN}]`, ...a);
    const save = () => record(`${part}-facts`, F);
    return {
        F, log, save,
        ctx: (cp, p) => app.url(`/index.php/${cp}${p}`),
        rel: (u) => (u || '').replace(app.baseURL, ''),
        async step(name, fn) {
            try { F[name] = await fn(); } catch (e) { F[name] = {FAILED: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; log(`[${name} FAILED]`, F[name].FAILED); }
            save();
            return F[name];
        },
    };
}

/** A profile address opened afresh (a hash-only change would not reload). */
async function open(page, url, tab) {
    await page.goto('about:blank');
    await page.goto(url);
    await L.waitForm(page, tab);
    if (tab === 'contact' || tab === 'publicProfile') await L.waitEditors(page, `form#${L.FORMS[tab]}`);
    await sleep(300);
}
/** "Save" of the open tab: the save requests sent and what the tab and the page then say. */
async function save(b, label) {
    const n = b.saves.length;
    await L.panel(b.page).getByRole('button', {name: 'Save', exact: true}).click();
    await sleep(1500);
    await idle(b.page);
    const f = (await L.tabFacts(b.page)) || {}, toasts = await L.toasts(b.page);
    const s = await L.snap(b.page, label);
    return {sent: b.saves.length - n, notices: s.notices, toasts, fieldErrors: f.fieldErrors, inTab: f.inTabNotice, labels: (f.labels || []).slice(0, 14)};
}
const boxes = async (page) => ((await L.tabFacts(page)) || {inputs: []}).inputs.map((i) => `${i.name}${i.visible ? '' : ' (hidden)'}${i.required ? ' required' : ''}=${i.value || ''}`);

// ═══════════════════════════════════════════════════════════════════════════ forms
async function partForms(app) {
    const K = kit(app, 'forms');
    const b = await L.browserFor(app, 'forms'), m = await L.browserFor(app, 'forms-manager');
    const {page} = b;
    const idn = (n) => page.locator(`form#identityForm input[name="${n}"]`);
    try {
        await K.step('frenchPrimary', async () => {
            const t = tag(`u03sk1p${RUN}`), both = `${t}bo`, en = `${t}en`, o = {t};
            await app.api.createContext({tag: t, context: {name: {en: `K1 French first ${t}`, fr_CA: `K1 français ${t}`}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA']},
                users: [{username: both, givenName: {en: 'Zoe', fr_CA: 'Zoé'}, familyName: {en: 'Both', fr_CA: 'Deux'}, roles: ['author']}, {username: en, givenName: {en: 'Ed'}, familyName: {en: 'English'}, roles: ['author']}]});
            await signIn(page, both, {contextPath: PK});
            await open(page, K.ctx(t, '/en/user/profile/identity'), 'identity');
            await L.snap(page, 'forms-frprimary-identity');
            o.both = {boxes: await boxes(page), siteLanguages: sql(app, 'select primary_locale, supported_locales from site')};
            await page.locator('form#identityForm input[name^="givenName"]:visible').first().click();
            await sleep(600);
            await L.snap(page, 'forms-frprimary-given-clicked');
            o.both.afterClick = await boxes(page);
            // the site's primary language emptied, the journal's kept
            if (await idn('givenName[en]').count()) {
                await idn('givenName[en]').fill('');
                await idn('familyName[en]').evaluate((e) => { e.dataset.k1 = 'seen'; });
                o.enEmptied = {save: await save(b, 'forms-frprimary-en-emptied'), boxes: await boxes(page)};
                await open(page, K.ctx(t, '/en/user/profile/identity'), 'identity');
                o.enEmptied.afterReload = await boxes(page);
                await page.locator('form#identityForm input[name^="givenName"]:visible').first().click();
                await sleep(500);
                await idn('givenName[en]').fill('');
                await idn('givenName[fr_CA]').focus();
                await sleep(300);
                await idn('familyName[fr_CA]').click();
                await sleep(500);
                await idn('familyName[en]').fill('');
                o.enBothEmptied = {save: await save(b, 'forms-frprimary-en-names-emptied'), boxes: await boxes(page)};
                await open(page, K.ctx(t, '/en/user/profile/identity'), 'identity');
                o.enBothEmptied.afterReload = await boxes(page);
            }
            // the journal's primary language emptied, the site's kept
            await idn('givenName[fr_CA]').fill('');
            o.frEmptied = {save: await save(b, 'forms-frprimary-fr-emptied'), boxes: await boxes(page)};
            await open(page, K.ctx(t, '/en/user/profile/contact'), 'contact');
            await L.snap(page, 'forms-frprimary-contact');
            o.contactBoxes = await boxes(page);
            // an account with an English name only
            await signIn(page, en, {contextPath: PK});
            await open(page, K.ctx(t, '/en/user/profile/identity'), 'identity');
            await L.snap(page, 'forms-frprimary-english-only');
            o.englishOnly = {boxes: await boxes(page), userButton: await L.userButton(page)};
            await idn('preferredAvatarInitials').fill('EE');
            o.englishOnly.save = await save(b, 'forms-frprimary-english-only-saved');
            return o;
        });
        await K.step('popups', async () => {
            const t = tag(`u03sk1f${RUN}`), au = `${t}au`, mg = `${t}mg`, o = {t};
            await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA']}, users: [{username: au, givenName: 'Lea', familyName: 'Lingua', roles: ['author']}, {username: mg, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}]});
            const read = async () => {
                const r = {};
                for (const tab of ['identity', 'contact', 'publicProfile']) { await open(page, K.ctx(t, `/en/user/profile/${tab}`), tab); r[tab] = (await boxes(page)).filter((x) => /\[(en|fr_CA)\]/.test(x)); }
                return r;
            };
            await signIn(page, au, {contextPath: t});
            o.before = await read();
            // "Forms" ticked for French by the manager, on screen
            const mp = m.page;
            await signIn(mp, mg, {contextPath: t});
            await mp.goto(K.ctx(t, '/en/management/settings/website'));
            await mp.locator('#setup-button').click();
            await mp.locator('#languages-button:visible').click();
            const box = mp.locator('input[id^="select-cell-fr_CA-formLocale"]').first();
            await box.waitFor({timeout: 30000});
            await idle(mp);
            await loc(mp, 'Settings › Website › Setup › Languages: French "Forms"', box);
            o.formsBefore = await box.isChecked();
            const n = m.seen.length;
            const answered = mp.waitForResponse((r) => r.request().method() === 'POST' && /language-grid\//.test(r.url()), {timeout: 90000}).catch(() => null);
            await box.click();
            const r = await answered;
            await sleep(1500);
            await idle(mp);
            const s = await L.snap(mp, 'forms-french-ticked');
            o.tick = {status: r && r.status(), now: await box.isChecked(), dialogs: m.since(n), notices: s.notices};
            o.after = await read();
            // the second language's pop-up on the rich-text and plain boxes: click, then the Tab key
            const pops = (form) => page.evaluate((f) => [...document.querySelectorAll(`form#${f} .localization_popover`)].map((p) => ({visible: !!p.getClientRects().length && getComputedStyle(p).visibility !== 'hidden', text: (p.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60), fields: [...p.querySelectorAll('input, textarea')].map((i) => i.name)})), form);
            const focusEditor = async (form, prefix) => { const [e] = await L.editorIn(page, `form#${form}`, prefix); await page.frameLocator(`[id="${e.id}_ifr"]`).locator('body').click(); await sleep(800); };
            await open(page, K.ctx(t, '/en/user/profile/contact'), 'contact');
            o.contactClosed = await pops('contactForm');
            await focusEditor('contactForm', 'signature');
            await L.snap(page, 'forms-signature-clicked');
            o.signatureClicked = await pops('contactForm');
            // the pop-up lies over "Phone" and "Affiliation": what a press at "Phone" meets, then a press on "Email address"
            o.overPhone = await page.locator('form#contactForm input[name="phone"]').evaluate((e) => { e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return {tag: x && x.tagName, inPopup: !!(x && x.closest('.localization_popover'))}; });
            await page.locator('form#contactForm input[name="email"]').click();
            await sleep(700);
            o.signatureLeft = await pops('contactForm');
            await page.locator('form#contactForm input[name="email"]').focus();
            await page.keyboard.press('Tab');
            await sleep(900);
            o.signatureTabbed = {active: await page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName)), pops: await pops('contactForm')};
            await L.snap(page, 'forms-signature-tabbed');
            await page.locator('form#contactForm input[name="email"]').click(); await sleep(400);
            await page.locator('form#contactForm input[name="affiliation[en]"]').click();
            await sleep(600);
            o.affiliationClicked = await pops('contactForm');
            await open(page, K.ctx(t, '/en/user/profile/publicProfile'), 'publicProfile');
            await focusEditor('publicProfileForm', 'biography');
            await L.snap(page, 'forms-bio-clicked');
            o.bioClicked = await pops('publicProfileForm');
            // a preferred public name in French only, the French given name left empty
            await open(page, K.ctx(t, '/en/user/profile/identity'), 'identity');
            await page.locator('form#identityForm input[name="preferredPublicName[en]"]').click();
            await sleep(500);
            await page.locator('form#identityForm input[name="preferredPublicName[fr_CA]"]').fill('Mme Léa Publique');
            o.prefFr = {save: await save(b, 'forms-pref-french-saved')};
            o.prefFr.listEn = await L.usersRow(mp, app, t, au, `${au}@mail.test`, 'en');
            o.prefFr.listFr = await L.usersRow(mp, app, t, au, `${au}@mail.test`, 'fr_CA');
            await L.snap(mp, 'forms-users-french');
            await L.usersRow(mp, app, t, au, `${au}@mail.test`, 'en');
            return o;
        });
    } finally { K.F.dialogs = b.seen.concat(m.seen); K.save(); await b.close(); await m.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ checks
async function partChecks(app) {
    const K = kit(app, 'checks');
    const t = tag(`u03sk1c${RUN}`), au = `${t}au`;
    await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA']}, users: [{username: au, givenName: 'Cleo', familyName: 'Checks', roles: ['author']}]});
    const b = await L.browserFor(app, 'checks'), {page} = b;
    const c = (n) => page.locator(`form#contactForm [name="${n}"]`), i = (n) => page.locator(`form#identityForm input[name="${n}"]`);
    try {
        await signIn(page, au, {contextPath: t});
        const contact = K.ctx(t, '/en/user/profile/contact'), identity = K.ctx(t, '/en/user/profile/identity');
        await K.step('addresses', async () => {
            const o = {};
            for (const [k, v] of [['twoDots', `cleo..checks@mail.test`], ['dotBeforeAt', `cleo.@mail.test`], ['noTld', 'cleo@mail'], ['noAt', 'cleo.mail.test'], ['space', 'cleo checks@mail.test'], ['empty', '']]) {
                await open(page, contact, 'contact');
                await c('country').selectOption({label: 'Canada'});
                await c('phone').fill(`555 0${Object.keys(o).length}00`);
                await c('email').fill(v);
                const r = await save(b, `checks-email-${k}`);
                r.label = flat(await page.locator('form#contactForm label[for^="email"]').allInnerTexts().then((a) => a.join(' / ')));
                r.pending = await page.getByText('You have requested a change of your email').count();
                const n = b.seen.length;
                await L.pressTab(page, 'identity', {expectForm: false});
                r.leaving = b.since(n);
                await open(page, contact, 'contact');
                r.afterReload = {email: await c('email').inputValue(), phone: await c('phone').inputValue(), country: await c('country').inputValue()};
                if (r.pending) { await L.panel(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(1500); await idle(page); }
                o[k] = r;
            }
            return o;
        });
        await K.step('givenSpaces', async () => {
            await open(page, identity, 'identity');
            await i('givenName[en]').fill('   ');
            const r = await save(b, 'checks-given-spaces');
            r.boxes = await boxes(page);
            await open(page, identity, 'identity');
            r.afterReload = (await boxes(page)).slice(0, 2);
            return r;
        });
        await K.step('avatarBeforeReload', async () => {
            const o = {before: (await L.userButton(page)).text};
            await i('preferredAvatarInitials').fill('');
            await i('preferredAvatarInitials').pressSequentially('qw');
            await i('preferredPublicName[en]').fill('P'.repeat(300));
            o.save = await save(b, 'checks-initials-saved');
            o.rightAfter = (await L.userButton(page)).text;
            await L.pressTab(page, 'contact');
            o.afterTabPress = (await L.userButton(page)).text;
            await page.reload(); await idle(page);
            o.afterReload = (await L.userButton(page)).text;
            await open(page, identity, 'identity');
            o.longPreferredKept = (await i('preferredPublicName[en]').inputValue()).length;
            return o;
        });
        await K.step('noticeClosed', async () => {
            await open(page, contact, 'contact');
            await c('country').selectOption({label: 'Canada'});
            const o = {save: await save(b, 'checks-notice')};
            const x = page.locator('.app__notifications .pkpNotification').getByRole('button').first();
            o.button = await x.count();
            if (o.button) { await x.click(); await sleep(600); o.left = (await L.toasts(page)).length; }
            return o;
        });
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ feedback
async function partFeedback(app) {
    const K = kit(app, 'feedback');
    const t = tag(`u03sk1b${RUN}`), au = `${t}au`, ot = `${t}ot`;
    await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [{username: au, givenName: 'Fia', familyName: 'Feedback', roles: ['author']}, {username: ot, givenName: 'Otto', familyName: 'Other', roles: ['author']}]});
    const b = await L.browserFor(app, 'feedback'), {page} = b;
    const box = (n) => page.locator(`#profileTabs form [name="${n}"]`).first();
    const pass = async (v) => { for (const n of ['oldPassword', 'password', 'password2']) await box(n).evaluate((i) => i.removeAttribute('maxlength')); await box('oldPassword').fill(v[0]); await box('password').fill(v[1]); await box('password2').fill(v[1]); };
    // sampled inside the page every 200 ms from just before the press: each place, its text, first and last seen (ms after the press)
    const watch = async (button, label) => {
        const before = await page.evaluate(() => {
            const seen = {}; window.k1seen = seen; const t0 = performance.now();
            const vis = (e) => !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
            const mark = (where, e) => { const x = `${where}: ${(e.innerText || '').replace(/\s+/g, ' ').trim()}`; if (/: $/.test(x)) return; const n = Math.round(performance.now() - t0); (seen[x] = seen[x] || {first: n}).last = n; };
            window.k1timer = setInterval(() => {
                document.querySelectorAll('#profileTabs [role="tabpanel"][aria-hidden="false"] [id$="Notification"], #profileTabs [role="tabpanel"][aria-hidden="false"] .pkp_notification').forEach((e) => vis(e) && !e.parentElement.closest('[id$="Notification"], .pkp_notification') && mark('in the tab', e));
                document.querySelectorAll('.app__notifications .pkpNotification').forEach((e) => vis(e) && mark('top right', e));
            }, 200);
            return {scrollY: Math.round(window.scrollY), page: document.documentElement.scrollHeight, window: window.innerHeight};
        });
        const n = b.saves.length;
        await L.panel(page).getByRole('button', {name: button, exact: true}).click();
        await page.mouse.move(5, 5);
        await sleep(1200);
        const at = await page.evaluate(() => Math.round(window.scrollY));
        await shotOnly(page, label);
        await sleep(9500);
        const seen = await page.evaluate(() => { clearInterval(window.k1timer); return window.k1seen; });
        return {sent: b.saves.length - n, ...before, scrolledTo: at, seen};
    };
    const shotOnly = async (p, name) => { const {shot} = require('../../../probe'); await shot(p, name, {viewport: true}).catch(() => {}); };
    let pw = `${au}${au}`;
    try {
        await signIn(page, au, {contextPath: t});
        await open(page, K.ctx(t, '/en/user/profile/contact'), 'contact');
        await box('country').selectOption({label: 'Canada'});
        await save(b, 'feedback-prepared');
        for (const h of [500, 900, 2400]) {
            await page.setViewportSize({width: 1280, height: h});
            const go = (tab) => open(page, K.ctx(t, `/en/user/profile/${tab}`), tab);
            const run = (name, tab, prep, button = 'Save') => K.step(`${name}-${h}`, async () => { await go(tab); await prep(); return watch(button, `feedback-${name}-${h}`); });
            await run('identity', 'identity', () => box('familyName[en]').fill(`Feedback ${h}`));
            await run('identity-refused', 'identity', () => box('givenName[en]').fill('   '));
            await run('contact', 'contact', () => box('phone').fill(`555 0${h}`));
            await run('contact-refused', 'contact', () => box('email').fill(`${ot}@mail.test`));
            await run('roles', 'roles', async () => {});
            await run('public', 'publicProfile', () => box('userUrl').fill(`https://example.org/${h}`));
            await run('password-refused', 'changePassword', () => pass(['wrong-one', 'k1-newpass']));
            const next = `k1-pass-${h}`;
            await run('password', 'changePassword', () => pass([pw, next]));
            pw = next;
            await run('notifications', 'notificationSettings', async () => {});
            await run('api-create', 'apiSettings', async () => {}, 'Create API Key');
            await run('api-delete', 'apiSettings', async () => {}, 'Delete');
        }
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ leave
async function partLeave(app) {
    const K = kit(app, 'leave');
    const t = tag(`u03sk1l${RUN}`), au = `${t}au`;
    await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [{username: au, givenName: 'Lou', familyName: 'Leaver', roles: ['author']}]});
    const b = await L.browserFor(app, 'leave'), {page} = b;
    const box = (n) => page.locator(`#profileTabs form [name="${n}"]`).first();
    const url = (tab) => K.ctx(t, `/en/user/profile/${tab}`);
    const away = async (from, mode, label) => {
        b.mode = mode;
        const n = b.seen.length;
        await L.pressTab(page, from === 'identity' ? 'contact' : 'identity', {expectForm: false});
        await sleep(500);
        await L.snap(page, label);
        b.mode = 'accept';
        return {asked: b.since(n).map((d) => `${d.type}: ${d.message}`), tab: await L.selectedTab(page)};
    };
    try {
        await signIn(page, au, {contextPath: t});
        const interest = () => page.locator('#interests ul.tagit li.tagit-new input');
        const chips = () => page.locator('#interests ul.tagit li.tagit-choice').allInnerTexts().then((a) => a.map((x) => flat(x)));
        const roleBox = () => page.locator('form#rolesForm #userGroups .section').first().locator('input[type="checkbox"]').first();
        const firstNote = () => page.locator('form#notificationSettingsForm input[type="checkbox"]').first();
        const cases = [
            ['identity-family', 'identity', () => box('familyName[en]').fill('Unsent'), () => box('familyName[en]').inputValue()],
            ['identity-french-popup', 'identity', async () => { await box('givenName[en]').click(); await sleep(400); await box('givenName[fr_CA]').fill('Loulou'); }, () => box('givenName[fr_CA]').inputValue()],
            ['contact-country', 'contact', () => box('country').selectOption({label: 'Canada'}), () => box('country').inputValue()],
            ['contact-language', 'contact', () => page.locator('form#contactForm input[name="locales[]"]').last().check(), () => page.locator('form#contactForm input[name="locales[]"]').last().isChecked()],
            ['roles-box', 'roles', () => roleBox().click(), () => roleBox().isChecked()],
            ['roles-interest-added', 'roles', async () => { await interest().click(); await interest().pressSequentially('k1 unsent interest', {delay: 15}); await interest().press('Enter'); await sleep(300); }, chips],
            ['roles-interest-typed', 'roles', async () => { await interest().click(); await interest().pressSequentially('k1 half typed', {delay: 15}); }, async () => ({chips: await chips(), typed: await interest().inputValue()})],
            ['public-homepage', 'publicProfile', () => box('userUrl').fill('https://example.org/unsent'), () => box('userUrl').inputValue()],
            ['password-current', 'changePassword', () => box('oldPassword').fill('something'), () => box('oldPassword').inputValue()],
            ['notifications-box', 'notificationSettings', () => firstNote().click(), () => firstNote().isChecked()],
        ];
        for (const [name, tab, change, value] of cases) {
            await K.step(name, async () => {
                await open(page, url(tab), tab);
                const o = {saved: await value()};
                await change();
                await sleep(400);
                o.changed = await value();
                o.cancel = await away(tab, 'dismiss', `leave-${name}-cancel`);
                if (o.cancel.tab === tab) { o.keptAfterCancel = await value(); o.ok = await away(tab, 'accept', `leave-${name}-ok`); }
                await L.pressTab(page, tab);
                o.reopened = await value();
                return o;
            });
        }
        await K.step('refusedIdentity', async () => {
            await open(page, url('identity'), 'identity');
            await box('familyName[en]').click(); await sleep(400);
            await box('familyName[fr_CA]').fill('Famille');
            await box('familyName[en]').fill('Typed');
            const o = {save: await save(b, 'leave-refused-identity')};
            o.typedKept = [await box('familyName[en]').inputValue(), await box('familyName[fr_CA]').inputValue()];
            o.away = await away('identity', 'dismiss', 'leave-refused-identity-away');
            await L.pressTab(page, 'identity');
            o.reopened = [await box('familyName[en]').inputValue(), await box('familyName[fr_CA]').inputValue()];
            return o;
        });
        await K.step('refusedPassword', async () => {
            await open(page, url('changePassword'), 'changePassword');
            await box('oldPassword').fill('not-the-password'); await box('password').fill('newpass-k1'); await box('password2').fill('newpass-k1');
            const o = {save: await save(b, 'leave-refused-password')};
            o.away = await away('changePassword', 'dismiss', 'leave-refused-password-away');
            return o;
        });
        // the page left by the journal's name in the top bar
        const link = () => page.locator('a.app__contextTitle').first();
        for (const [name, how] of [['phone', async () => { await box('phone').fill('555 0155'); await box('country').focus(); }], ['signature', async () => { await L.typeEditor(page, 'form#contactForm', 'signature', 'Unsent K1 signature'); await box('email').click(); }], ['nothing', async () => {}]]) {
            await K.step(`link-${name}`, async () => {
                await open(page, url('contact'), 'contact');
                await how(); await sleep(300);
                const n = b.seen.length, from = K.rel(page.url());
                const label = flat(await link().innerText().catch(() => null));
                await link().click();
                await page.waitForURL((u) => !/user\/profile/.test(u.href), {timeout: 20000}).catch(() => {});
                await idle(page);
                const o = {from, link: label, asked: b.since(n).map((d) => `${d.type}: ${d.message}`), landed: K.rel(page.url())};
                await open(page, url('contact'), 'contact');
                o.after = {phone: await box('phone').inputValue(), signature: (await L.editorIn(page, 'form#contactForm', 'signature'))[0].text};
                return o;
            });
        }
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ nav
async function partNav(app) {
    const K = kit(app, 'nav');
    const b = await L.browserFor(app, 'nav'), {page} = b;
    const J = (p) => `/index.php/${PK}/en/${p}`;
    const plan = {
        'reader.rosa': [J('user/profile'), J('submission')].slice(0, app.name === 'ops' ? 1 : 2),
        'author.alex': [J('dashboard/mySubmissions'), J('submission'), J('user/profile')],
        'reviewer.julia': [J('dashboard/reviewAssignments')],
        'assistant.rita': [J('dashboard/editorial')],
        'sectioneditor.ana': [J('dashboard/editorial')],
        'manager.maya': ['dashboard/editorial', 'management/settings/context', 'management/settings/website', 'management/settings/workflow', 'management/settings/distribution', 'management/settings/access', 'management/settings/manageEmails', 'management/settings/announcements', 'management/settings/institutions', 'stats/editorial/editorial', 'stats/publications/publications', 'stats/users/users', 'management/tools', 'dois', ...(app.name === 'ojs' ? ['manageIssues', 'payments'] : [])].map(J),
        admin: ['/index.php/index/en/admin', '/index.php/index/en/admin/settings', '/index.php/index/en/admin/contexts', '/index.php/index/en/admin/systemInfo', '/index.php/index/en/user/profile', J('dashboard/editorial')],
    };
    try {
        for (const [who, urls] of Object.entries(plan)) {
            if (app.name === 'ops' && who === 'reviewer.julia') continue;
            await K.step(who, async () => {
                const o = {};
                await signIn(page, who, {contextPath: PK});
                for (const u of urls) {
                    const r = await page.goto(app.url(u));
                    await idle(page);
                    const btn = page.locator('[data-cy="app-user-nav"] > button');
                    if (!(await btn.count())) { o[u] = {status: r && r.status(), at: K.rel(page.url()), button: 0, title: await page.title()}; await L.snap(page, `nav-${who.replace('.', '')}-${u.split('/').slice(3).join('-')}`); continue; }
                    const text = flat(await btn.first().innerText());
                    await btn.first().click();
                    await sleep(400);
                    const links = await page.locator('[data-cy="app-user-nav"] nav a').evaluateAll((as) => as.map((a) => `${a.innerText.trim()} -> ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`));
                    o[u] = {status: r && r.status(), at: K.rel(page.url()), button: text, edit: links.filter((x) => /Edit Profile/.test(x))};
                }
                await L.snap(page, `nav-${who.replace('.', '')}-last`);
                return o;
            });
        }
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ contrib
async function partContrib(app) {
    const K = kit(app, 'contrib');
    const t = tag(`u03sk1k${RUN}`), full = `${t}fu`, empty = `${t}em`, unv = `${t}un`;
    await app.api.createContext({tag: t, orcid: {enabled: true}, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: [
        {username: full, givenName: 'Pat', familyName: 'Profile', roles: ['author'], orcid: ORCID, orcidIsVerified: true},
        {username: empty, givenName: 'Emma', familyName: 'Empty', roles: ['author']},
        {username: unv, givenName: 'Uno', familyName: 'Unverified', roles: ['author'], orcid: 'https://orcid.org/0000-0001-5109-3700', orcidIsVerified: false}]});
    const b = await L.browserFor(app, 'contrib'), {page} = b;
    const prof = (tab) => open(page, K.ctx(t, `/en/user/profile/${tab}`), tab);
    const start = async (title, label, language) => {
        const id = await L.beginDraft(app, page, `${t}/en`, title, language);
        return {id, steps: await L.toContributors(page), ...(await L.readFirstContributor(page, label))};
    };
    try {
        await K.step('full', async () => {
            const o = {};
            await signIn(page, full, {contextPath: t});
            await prof('identity');
            await page.locator('form#identityForm input[name="preferredPublicName[en]"]').fill('Dr. Pat Profile');
            o.identity = (await save(b, 'contrib-identity-saved')).inTab;
            o.orcidBlock = flat((await page.locator('form#identityForm .orcid_container').innerText().catch(() => null)), 300);
            await prof('contact');
            await page.locator('form#contactForm select[name="country"]').selectOption({label: 'Canada'});
            await page.locator('form#contactForm input[name="affiliation[en]"]').fill('Profile Institute');
            await page.locator('form#contactForm input[name="phone"]').fill('555 0144');
            o.contact = (await save(b, 'contrib-contact-saved')).notices;
            await prof('publicProfile');
            await L.typeEditor(page, 'form#publicProfileForm', 'biography', 'Profile bio.');
            await page.locator('form#publicProfileForm input[name="userUrl"]').fill('https://example.org/profile');
            o.public = (await save(b, 'contrib-public-saved')).notices;
            o.english = await start(`K1 English ${t}`, 'contrib-full-en', 'English');
            // a change on the profile afterwards does not reach the draft (Cross-feature: "the two are independent")
            await prof('contact');
            await page.locator('form#contactForm input[name="affiliation[en]"]').fill('Later Institute');
            await save(b, 'contrib-affiliation-changed');
            await page.goto(K.ctx(t, `/en/submission?id=${o.english.id}`)); await idle(page);
            await L.toContributors(page);
            o.reopened = await L.readFirstContributor(page, 'contrib-full-reopened');
            o.french = await start(`K1 français ${t}`, 'contrib-full-fr', 'French');
            return o;
        });
        await K.step('empty', async () => { await signIn(page, empty, {contextPath: t}); return start(`K1 empty ${t}`, 'contrib-empty', 'English'); });
        await K.step('unverified', async () => { await signIn(page, unv, {contextPath: t}); return start(`K1 unverified ${t}`, 'contrib-unverified', 'English'); });
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ sig
async function partSig(app) {
    const K = kit(app, 'sig'), A = app.name;
    const t = tag(`u03sk1g${RUN}`), se = `${t}se`, ns = `${t}ns`, au = `${t}au`, ce = `${t}ce`;
    const SIG = `Unit K signature ${RUN}`;
    const users = [{username: se, givenName: 'Sig', familyName: 'Signer', roles: ['sectionEditor']}, {username: ns, givenName: 'Nora', familyName: 'Nosign', roles: ['sectionEditor']}, {username: au, givenName: 'Ann', familyName: 'Author', roles: ['author']}];
    if (A !== 'ops') users.push({username: ce, givenName: 'Cody', familyName: 'Copy', roles: ['copyeditor']});
    await app.api.createContext({tag: t, users});
    const participants = [{username: se, role: 'sectionEditor'}, {username: ns, role: 'sectionEditor'}];
    if (A !== 'ops') participants.push({username: ce, role: 'copyeditor'});
    const sub = (k, decisions) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: au, title: `K1 ${k} ${t}`, participants, ...(decisions ? {decisions} : {})}).then((r) => r.submissionId);
    const other = A === 'ops' ? 'Ann Author' : 'Cody Copy', otherMail = `${A === 'ops' ? au : ce}@mail.test`;
    const b = await L.browserFor(app, 'sig'), {page} = b;
    const stage = async (id, key) => {
        await page.goto('about:blank');
        await page.goto(K.ctx(t, `/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=${key}`));
        await idle(page);
        await page.locator('[data-cy="workflow-secondary-items"]').waitFor({timeout: 45000});
        await page.locator('[id^="component-grid-queries-queriesgrid"]').first().waitFor({timeout: 45000}).catch(() => {});
        await idle(page); await sleep(600);
    };
    const editor = (form) => page.evaluate((sel) => { const f = [...document.querySelectorAll(sel)].pop(); const ta = f && f.querySelector('textarea[name="comment"], textarea[name="message"]'); const e = ta && window.tinymce && window.tinymce.get(ta.id); return e && e.initialized ? {id: ta.id, text: e.getBody().innerText.trim()} : null; }, form);
    const ready = async (form) => { for (let n = 0; n < 100; n++) { const e = await editor(form); if (e) return e; await sleep(250); } throw new Error(`no editor in ${form}`); };
    const choose = async (form, re, label) => {
        await ready(form);
        const sel = page.locator(form).last().locator('select[name="template"]');
        const o = {templates: (await sel.count()) ? (await sel.locator('option').allInnerTexts()).map((x) => flat(x)).filter(Boolean) : null, chosen: {}};
        for (const name of (o.templates || []).filter((x) => re.test(x))) {
            const before = (await editor(form)).text;
            await sel.selectOption({label: name});
            for (let n = 0; n < 60 && (await editor(form)).text === before; n++) await sleep(250);
            await sleep(500); await idle(page);
            await L.snap(page, `${label}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`);
            const body = (await editor(form)).text;
            o.chosen[name] = {end: body.slice(-170), hasSignature: body.includes(SIG), hasName: /Sig Signer|Nora Nosign/.test(body)};
        }
        return o;
    };
    const discussion = async (id, key, re, label) => {
        await stage(id, key);
        await page.locator('[id^="component-grid-queries-queriesgrid"] a:has-text("Add discussion")').first().click();
        await page.locator('form#queryForm').last().waitFor({timeout: 45000});
        await idle(page);
        return choose('form#queryForm', re, label);
    };
    const notify = async (id, key, re, label) => {
        await stage(id, key);
        const row = page.locator('[data-cy="workflow-secondary-items"] li').filter({has: page.getByText(key === 'workflow_5' ? 'Ann Author' : other, {exact: true})}).first();
        await row.locator('button[aria-haspopup="menu"]').click();
        await page.getByRole('menuitem', {name: 'Notify', exact: true}).click();
        await page.locator('form#notifyForm').last().waitFor({timeout: 45000});
        await idle(page);
        return choose('form#notifyForm', re, label);
    };
    const typed = async (id, key, text, label) => {
        await notify(id, key, /^$/, label);
        const e = await ready('form#notifyForm');
        await page.frameLocator(`[id="${e.id}_ifr"]`).locator('body').click();
        await page.keyboard.type(text);
        const since = new Date();
        const sent = page.waitForResponse((r) => /send-notification/.test(r.url()), {timeout: 45000}).catch(() => null);
        await page.locator('form#notifyForm').last().getByRole('button', {name: 'Notify', exact: true}).click();
        const r = await sent; await sleep(1500); await idle(page);
        const s = await L.snap(page, `${label}-typed-sent`);
        const m = await app.mail.find({to: otherMail, contains: text, since, timeoutMs: 40000}).catch(() => null);
        const full = m && await app.mail.fullMessage(m.ID);
        return {status: r && r.status(), notices: s.notices, subject: full && full.Subject, text: full && flat(full.Text, 900), hasSignature: !!full && `${full.Text}${full.HTML}`.includes(SIG)};
    };
    const decision = async (id, key, re, label) => {
        await stage(id, key);
        const btns = page.getByRole('button', {name: re});
        const name = flat(await btns.first().innerText());
        await btns.first().click();
        await page.waitForURL(/decision\/record/, {timeout: 45000});
        await idle(page);
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => (window.tinymce ? window.tinymce.get() : []).some((e) => e.initialized && e.getContent().length > 20), null, {timeout: 30000}).catch(() => {});
        await sleep(1000);
        await L.snap(page, label);
        const bodies = await page.evaluate(() => (window.tinymce ? window.tinymce.get() : []).map((e) => (e.getBody() ? e.getBody().innerText.trim() : '')).filter(Boolean));
        return {pressed: name, ends: bodies.map((x) => x.slice(-150)), hasSignature: bodies.map((x) => x.includes(SIG))};
    };
    try {
        const TO_CE = ['sendExternalReview', 'accept'], TO_PR = [...TO_CE, 'sendToProduction'];
        const ids = A === 'ops' ? {production: await sub('pr')} : {copyediting: await sub('ce', TO_CE), production: await sub('pr', TO_PR)};
        const ANY = /./;
        await K.step('signatureSaved', async () => {
            await signIn(page, se, {contextPath: t});
            await open(page, K.ctx(t, '/user/profile/contact'), 'contact');
            await page.locator('form#contactForm select[name="country"]').selectOption({label: 'Canada'});
            await L.typeEditor(page, 'form#contactForm', 'signature', SIG);
            return save(b, 'sig-saved');
        });
        for (const [who, u] of [['signer', se], ['nosign', ns]]) {
            if (u === ns) await signIn(page, ns, {contextPath: t});
            if (A !== 'ops') {
                await K.step(`${who}-copyediting-discussion`, () => discussion(ids.copyediting, 'workflow_4', ANY, `sig-${who}-ce-discussion`));
                await K.step(`${who}-copyediting-notify`, () => notify(ids.copyediting, 'workflow_4', ANY, `sig-${who}-ce-notify`));
                await K.step(`${who}-copyediting-typed`, () => typed(ids.copyediting, 'workflow_4', `K1 typed by ${who} ${t}`, `sig-${who}-ce`));
                await K.step(`${who}-copyediting-decision`, () => decision(ids.copyediting, 'workflow_4', /^Send To Production$/i, `sig-${who}-ce-decision`));
            } else {
                await K.step(`${who}-production-typed`, () => typed(ids.production, 'workflow_5', `K1 typed by ${who} ${t}`, `sig-${who}-pr`));
                await K.step(`${who}-production-decision`, () => decision(ids.production, 'workflow_5', /^Decline Submission$/, `sig-${who}-pr-decision`));
            }
            await K.step(`${who}-production-discussion`, () => discussion(ids.production, 'workflow_5', ANY, `sig-${who}-pr-discussion`));
            await K.step(`${who}-production-notify`, () => notify(ids.production, 'workflow_5', ANY, `sig-${who}-pr-notify`));
        }
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ imp
async function partImp(app) {
    const K = kit(app, 'imp');
    const t = tag(`u03sk1i${RUN}`), mg = `${t}mg`, au = `${t}au`;
    await app.api.createContext({tag: t, users: [{username: mg, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}, {username: au, givenName: 'Ann', familyName: 'Author', roles: ['author']}]});
    const b = await L.browserFor(app, 'imp'), a = await L.browserFor(app, 'imp-author'), {page} = b;
    const own = async (x, label) => {
        const o = {};
        for (const tab of ['identity', 'contact', 'roles', 'publicProfile', 'changePassword', 'notificationSettings']) {
            await open(x.page, K.ctx(t, `/user/profile/${tab}`), tab);
            const f = await L.tabFacts(x.page);
            await L.snap(x.page, `imp-${label}-${tab}`);
            o[tab] = {selected: await L.selectedTab(x.page), boxes: await boxes(x.page), ...(tab === 'identity' ? {username: flat(await x.page.locator('#userNameInfo').innerText())} : {}), labels: ((f || {}).labels || []).slice(0, 12)};
        }
        o.button = await L.userButton(x.page);
        return o;
    };
    try {
        await signIn(a.page, au, {contextPath: t});
        await signIn(page, mg, {contextPath: t});
        await K.step('loginAs', async () => {
            const list = new UsersListPage(page, t);
            await list.goto(); await idle(page);
            await list.chooseAction(list.row(`${au}@mail.test`), 'Login As');
            const dlg = page.locator('[role="dialog"]:visible, [data-cy="dialog"]:visible').last();
            await dlg.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 20000});
            const text = flat(await dlg.innerText());
            await Promise.all([page.waitForURL(/dashboard/, {timeout: 45000}).catch(() => {}), dlg.getByRole('button', {name: 'OK', exact: true}).click()]);
            await idle(page);
            const menu = await L.userMenu(page);
            await L.snap(page, 'imp-menu');
            await Promise.all([page.waitForURL(/user\/profile/, {timeout: 45000}), page.locator('[data-cy="app-user-nav"]').getByRole('link', {name: 'Edit Profile', exact: true}).click()]);
            await L.waitForm(page, 'identity');
            return {dialog: text, menu, url: K.rel(page.url())};
        });
        await K.step('tabs', () => own(b, 'manager-as-author'));
        await K.step('saves', async () => {
            await open(page, K.ctx(t, '/user/profile/identity'), 'identity');
            await page.locator('form#identityForm input[name="familyName[en]"]').fill('Changed');
            const o = {identity: await save(b, 'imp-identity-saved')};
            await open(page, K.ctx(t, '/user/profile/contact'), 'contact');
            await page.locator('form#contactForm select[name="country"]').selectOption({label: 'Canada'});
            await page.locator('form#contactForm input[name="phone"]').fill('555 0100');
            o.contact = await save(b, 'imp-contact-saved');
            return o;
        });
        await K.step('authorSees', () => own(a, 'author'));
        await K.step('back', async () => {
            await page.locator('[data-cy="app-user-nav"] > button').first().click(); await sleep(400);
            await Promise.all([page.waitForNavigation({timeout: 30000}).catch(() => {}), page.locator('[data-cy="app-user-nav"]').getByRole('link', {name: `Logout as ${au}`}).first().click()]);
            await idle(page);
            const landed = K.rel(page.url());
            const o = await own(b, 'manager-own');
            return {landed, identity: o.identity, contact: o.contact, button: o.button};
        });
    } finally { K.F.dialogs = b.seen.concat(a.seen); K.save(); await b.close(); await a.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ disc
async function partDisc(app) {
    const S = require('../../../../../../../shared/playwright/checks/issues/static-page-content-change-lost-on-close/lib.js');
    const K = kit(app, 'disc'), A = app.name;
    const t = tag(`u03sk1d${RUN}`), se = `${t}se`, au = `${t}au`;
    await app.api.createContext({tag: t, users: [{username: se, givenName: 'Sid', familyName: 'Section', roles: ['sectionEditor']}, {username: au, givenName: 'Ann', familyName: 'Author', roles: ['author']}]});
    const {submissionId: id} = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: au, title: `K1 disc ${t}`, participants: [{username: se, role: 'sectionEditor'}], ...(A === 'ops' ? {} : {decisions: ['sendExternalReview', 'accept']})});
    const b = await launch(app), {page} = b, here = {contextPath: t, url: app.url};
    const w = {id, menuKey: A === 'ops' ? 'workflow_5' : 'workflow_4'};
    const text = (form) => S.editorText(page, form.locator('textarea[name="comment"]'));
    try {
        await signIn(page, se, {contextPath: t});
        await S.openWorkflow35(page, here, w);
        await K.step('addDiscussion', async () => {
            let win = await S.openAddDiscussion35(page);
            await S.typeInEditor(page, win.id, 'K1 unsent message');
            const o = {typed: await text(win.form)};
            await L.snap(page, 'disc-add-typed');
            o.close = await S.closeWindow(page, win.close, win.form, {answer: 'cancel'});
            win = await S.openAddDiscussion35(page);
            o.reopened = await text(win.form);
            await win.form.locator('input[name="subject"]').click(); await page.keyboard.type('K1 subject');
            o.subjectClose = await S.closeWindow(page, win.close, win.form, {answer: 'cancel'});
            o.subjectOk = o.subjectClose.closed ? null : await S.closeWindow(page, win.close, win.form);
            return o;
        });
        await K.step('addMessage', async () => {
            await S.openWorkflow35(page, here, w);
            const win = await S.openAddDiscussion35(page);
            await win.form.locator('label', {hasText: 'Ann Author'}).locator('input[type="checkbox"]').first().check();
            await win.form.locator('input[name="subject"]').fill('K1 discussion');
            await S.typeInEditor(page, win.id, 'K1 first message');
            const resp = page.waitForResponse((r) => /update-?query/i.test(r.url()), {timeout: 30000}).catch(() => null);
            await win.form.getByRole('button', {name: /^(Save|OK)$/}).last().click();
            const o = {saved: (await resp || {status: () => null}).status()};
            await sleep(1500); await idle(page);
            let d = await S.openDiscussion35(page, 'K1 discussion');
            await d.dialog.getByText(/Add Message/i).first().click();
            const note = d.dialog.locator('form#noteForm').last();
            await note.waitFor({timeout: 30000});
            await S.typeInEditor(page, await S.messageEditor(page, note), 'K1 unsent reply');
            o.typed = await text(note);
            await L.snap(page, 'disc-reply-typed');
            o.close = await S.closeWindow(page, d.close, note, {answer: 'cancel'});
            d = await S.openDiscussion35(page, 'K1 discussion');
            o.notes = d && await S.discussionNotes(d.dialog);
            await L.snap(page, 'disc-reopened');
            return o;
        });
    } finally { K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ one
async function partOne(app) {
    const K = kit(app, 'one');
    const {table} = app.contextTables;
    const t = tag(`u03sk1o${RUN}`), lone = `${t}lo`;
    await app.api.createContext({tag: t, users: [{username: lone, givenName: 'Lona', familyName: 'Lone', roles: ['author']}]});
    const own = await L.ownServer(app);
    const b = await L.browserFor(own.app, 'one'), {page} = b;
    const at = async (p, label) => {
        b.takeChain();
        await page.goto('about:blank'); b.takeChain();
        await page.goto(own.app.url(p));
        await page.locator('#profileTabs form').first().waitFor({timeout: 45000}).catch(() => {});
        await idle(page); await sleep(500);
        await L.waitEditors(page, '#profileTabs');
        await L.snap(page, label);
        const f = (await L.tabFacts(page)) || {inputs: []};
        return {url: page.url().replace(own.origin, ''), title: await page.title(), tab: await L.selectedTab(page), chain: b.takeChain(),
            workingLanguages: (f.labels || []).includes('Working Languages'), boxes: f.inputs.map((i) => `${i.name}${i.visible ? '' : ' (hidden)'}`)};
    };
    const count = () => own.psql(`select count(*) from ${table}`);
    try {
        await signIn(page, 'admin');
        await K.step('manyJournals', async () => ({journals: count(), profile: await at('/index.php/index/en/user/profile', 'one-many-admin'), roles: await at('/index.php/index/en/user/profile/roles', 'one-many-admin-roles')}));
        own.psql(`truncate submissions cascade; delete from ${table} where path <> '${PK}'`);
        await K.step('oneJournalAdmin', async () => ({journals: count(), profile: await at('/index.php/index/en/user/profile', 'one-single-admin'), roles: await at('/index.php/index/en/user/profile/roles', 'one-single-admin-roles'), contact: await at('/index.php/index/en/user/profile/contact', 'one-single-admin-contact')}));
        await K.step('frenchOff', async () => {
            await page.goto(own.app.url('/index.php/index/en/admin/settings')); await idle(page);
            const tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x));
            const setup = page.locator('#setup-button'); if (await setup.count()) await setup.click();
            await page.locator('#languages-button:visible').click();
            const box = page.locator('input[id^="select-cell-fr_CA-enable"]').first();
            await box.waitFor({timeout: 30000}); await idle(page);
            const before = await box.isChecked();
            await box.click(); await sleep(1000);
            const dlg = page.locator('[role="dialog"]:visible, [data-cy="dialog"]:visible').last();
            const question = flat(await dlg.innerText().catch(() => null));
            const ok = dlg.getByRole('button', {name: 'OK', exact: true});
            const answered = page.waitForResponse((r) => r.request().method() === 'POST' && /language-grid\//.test(r.url()), {timeout: 120000}).catch(() => null);
            if (await ok.count()) await ok.click();
            const r = await answered; await sleep(1500); await idle(page);
            await L.snap(page, 'one-french-off');
            return {tabs, before, question, status: r && r.status(), after: await box.isChecked().catch(() => null), site: own.psql('select primary_locale, supported_locales, installed_locales from site')};
        });
        await K.step('oneLanguageAdmin', async () => ({contact: await at(`/index.php/${PK}/user/profile/contact`, 'one-language-admin-contact')}));
        await K.step('oneLanguageAuthor', async () => {
            await signIn(page, 'author.alex', {contextPath: PK});
            return {contact: await at(`/index.php/${PK}/user/profile/contact`, 'one-language-author-contact'), identity: await at(`/index.php/${PK}/user/profile/identity`, 'one-language-author-identity')};
        });
        await K.step('oneLanguageSiteLevel', async () => {
            await signIn(page, lone);
            return {contact: await at('/index.php/index/user/profile/contact', 'one-language-site-contact'), identity: await at('/index.php/index/user/profile/identity', 'one-language-site-identity')};
        });
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); own.close(); }
}

forEachApp(async (app) => {
    const all = {forms: partForms, checks: partChecks, feedback: partFeedback, leave: partLeave, nav: partNav, contrib: partContrib, sig: partSig, imp: partImp, disc: partDisc, one: partOne};
    for (const p of PARTS) {
        const t0 = Date.now();
        try { await all[p](app); } catch (e) { console.log(`[k1 ${app.name} ${p} FAILED]`, String(e.stack || e).split('\n').slice(0, 6).join(' | ')); }
        console.log(`[k1 ${app.name} ${p}] ${Math.round((Date.now() - t0) / 1000)}s`);
    }
});
void note;
