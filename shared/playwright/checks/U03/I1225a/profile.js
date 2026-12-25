// Parts of i1225a.js (its header says what each drives); from the 3.5 check's K1/k1.js.
const {signIn, record, loc, idle, tag, sql} = require('../../../probe');
const L = require('./profile-lib.js');

const {flat, sleep} = L;
const RUN = process.env.PROBE_RUN || 'r1';
const PK = 'publicknowledge';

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
            const t = tag(`u03aiap${RUN}`), both = `${t}bo`, en = `${t}en`, o = {t};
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
            const t = tag(`u03aiaf${RUN}`), au = `${t}au`, mg = `${t}mg`, o = {t};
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
    const t = tag(`u03aiac${RUN}`), au = `${t}au`;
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
            const o = {}, note = page.locator('.app__notifications .pkpNotification').filter({hasText: L.SAVED}).first();
            await page.locator('form#contactForm').getByRole('button', {name: 'Save', exact: true}).click();
            await note.waitFor({timeout: 10000});
            o.buttons = await note.getByRole('button').allInnerTexts();
            const t0 = Date.now();
            await note.getByRole('button').first().click({timeout: 3000}).catch((e) => { o.click = flat(e.message, 160); });
            await note.waitFor({state: 'hidden', timeout: 9000}).catch(() => {});
            o.goneAfterMs = Date.now() - t0;
            return o;
        });
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ feedback
async function partFeedback(app) {
    const K = kit(app, 'feedback');
    const t = tag(`u03aiab${RUN}`), au = `${t}au`, ot = `${t}ot`;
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
    const t = tag(`u03aial${RUN}`), au = `${t}au`;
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
            if (app.name === 'ops' && /interest/.test(name)) continue; // no such box there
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







// ═══════════════════════════════════════════════════════════════════════════ names
/** The boxes' names as a screen reader gets them (A22), and the masthead's affiliation (Fields, Contact). */
async function partNames(app) {
    const K = kit(app, 'names');
    const t = tag(`u03aian${RUN}`), se = `${t}se`, no = `${t}no`;
    await app.api.createContext({tag: t, users: [{username: se, givenName: 'Seth', familyName: 'Masthead', roles: ['sectionEditor']}, {username: no, givenName: 'Nell', familyName: 'Plain', roles: ['sectionEditor']}]});
    const b = await L.browserFor(app, 'names'), {page} = b;
    try {
        await signIn(page, se, {contextPath: t});
        for (const tab of L.TABS) await K.step(tab, async () => {
            await open(page, K.ctx(t, `/en/user/profile/${tab}`), tab);
            await L.snap(page, `names-${tab}`);
            return (await page.locator(`form#${L.FORMS[tab]}`).ariaSnapshot()).split('\n').map((x) => x.trim()).filter((x) => /^- (textbox|combobox|iframe)/.test(x) || (tab === 'changePassword' && /^- /.test(x)));
        });
        await K.step('limits', async () => {
            const o = {};
            for (const [tab, names] of [['identity', ['givenName[en]', 'familyName[en]', 'preferredPublicName[en]']], ['publicProfile', ['userUrl']], ['contact', ['phone', 'affiliation[en]']]]) {
                await open(page, K.ctx(t, `/en/user/profile/${tab}`), tab);
                for (const name of names) { const x = page.locator(`form#${L.FORMS[tab]} input[name="${name}"]`); await x.fill(''); await x.pressSequentially('x'.repeat(260), {delay: 0}); o[name] = {maxlength: await x.getAttribute('maxlength'), kept: (await x.inputValue()).length}; }
            }
            return o;
        });
        await K.step('masthead', async () => {
            await open(page, K.ctx(t, '/en/user/profile/contact'), 'contact');
            await page.locator('form#contactForm select[name="country"]').selectOption({label: 'Canada'});
            await page.locator('form#contactForm input[name="affiliation[en]"]').fill('Masthead Institute');
            const o = {save: await save(b, 'names-affiliation-saved')};
            const v = await L.browserFor(app, 'names-visitor');
            await v.page.goto(K.ctx(t, '/en/about/editorialMasthead')); await idle(v.page);
            await L.snap(v.page, 'names-masthead');
            o.masthead = flat(await v.page.locator('main, .pkp_structure_main').first().innerText(), 600);
            await v.close();
            return o;
        });
    } finally { K.save(); await b.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ sig
/** "Notify" on a participant's row: each predefined message's closing, for a sender with a signature saved and one without; a typed one sent. */
async function partSig(app) {
    const K = kit(app, 'sig'), ops = app.name === 'ops';
    const {ParticipantsPanel, NotifyWindow} = require('../../../pages/StageParticipantsPages.js');
    const t = tag(`u03aig${RUN}`), se = `${t}se`, ns = `${t}ns`, au = `${t}au`, SIG = `Signature of ${t}`;
    await app.api.createContext({tag: t, users: [{username: se, givenName: 'Sig', familyName: 'Signer', roles: ['sectionEditor']}, {username: ns, givenName: 'Nora', familyName: 'Nosign', roles: ['sectionEditor']}, {username: au, givenName: 'Ann', familyName: 'Author', roles: ['author']}]});
    const participants = [{username: se, role: 'sectionEditor'}, {username: ns, role: 'sectionEditor'}];
    const sub = async (k, decisions) => (await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: au, title: `Signature ${k} ${t}`, participants, ...(decisions ? {decisions} : {})})).submissionId;
    const stages = ops ? {workflow_5: await sub('p')} : {workflow_1: await sub('s'), workflow_4: await sub('c', ['sendExternalReview', 'accept']), workflow_5: await sub('p', ['sendExternalReview', 'accept', 'sendToProduction'])};
    const b = await L.browserFor(app, 'sig'), {page} = b;
    try {
        await K.step('signatureSaved', async () => {
            await signIn(page, se, {contextPath: t});
            await open(page, K.ctx(t, '/en/user/profile/contact'), 'contact');
            await page.locator('form#contactForm select[name="country"]').selectOption({label: 'Canada'});
            await L.typeEditor(page, 'form#contactForm', 'signature', SIG);
            return save(b, 'sig-saved');
        });
        for (const [who, u] of [['signer', se], ['nosign', ns]]) {
            await signIn(page, u, {contextPath: t});
            for (const [key, id] of Object.entries(stages)) {
                await K.step(`${who}-${key}`, async () => {
                    const w = await openNotify(page, t, ParticipantsPanel, NotifyWindow, id, key), o = {templates: (await w.templateSelect().locator('option').allInnerTexts()).map((x) => flat(x)).filter(Boolean), closes: {}};
                    for (const name of o.templates) {
                        try { await w.chooseTemplate(name); } catch (e) { o.closes[name] = {FAILED: flat(e.message, 200)}; continue; }
                        await sleep(500);
                        const body = await w.messageText();
                        await L.snap(page, `sig-${who}-${key}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`);
                        o.closes[name] = {end: flat(body, 5000).slice(-150), signature: body.includes(SIG), name: /Sig Signer|Nora Nosign/.test(body)};
                    }
                    return o;
                });
            }
            await K.step(`${who}-typed`, async () => {
                const w = await openNotify(page, t, ParticipantsPanel, NotifyWindow, stages.workflow_5), text = `Typed by ${who} ${t}`, since = new Date();
                await w.typeMessage(text); await w.send();
                const m = await app.mail.find({to: `${au}@mail.test`, contains: text, since, timeoutMs: 40000}), full = await app.mail.fullMessage(m.ID);
                return {subject: full.Subject, text: flat(full.Text, 700), signature: `${full.Text}${full.HTML}`.includes(SIG)};
            });
        }
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}
async function openNotify(page, t, Panel, Win, id, menuKey = 'workflow_5') {
    const p = new Panel(page, t);
    await page.goto('about:blank'); await p.goto(id, {menuKey}); await p.openMenu('Ann Author'); await p.menuItem('Notify').click();
    const w = new Win(page); await w.expectOpen(); return w;
}

// ═══════════════════════════════════════════════════════════════════════════ privacy
/** Rule 14, A14: a scratch journal's own profile, its "Privacy Statement" as created, then emptied by its manager. */
async function partPrivacy(app) {
    const K = kit(app, 'privacy');
    const PRIV = require('../../issues/site-profile-privacy-link-not-found/lib.js');
    const t = tag(`u03aiv${RUN}`), au = `${t}au`, mg = `${t}mg`;
    await app.api.createContext({tag: t, users: [{username: au, givenName: 'Pat', familyName: 'Reader', roles: ['author']}, {username: mg, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}]});
    const b = await L.browserFor(app, 'privacy'), m = await L.browserFor(app, 'privacy-manager');
    try {
        await signIn(b.page, au, {contextPath: t});
        await signIn(m.page, mg, {contextPath: t});
        const read = async (tab) => {
            const {profile} = await PRIV.openProfile(b.page, app, t);
            if (tab !== 'identity') await profile.open(tab);
            const sentence = (await PRIV.readPrivacy(b.page, profile, tab)).sentence;
            await L.snap(b.page, `privacy-${tab}-${K.F.emptied ? 'emptied' : 'before'}`);
            return {sentence, opened: await PRIV.openPrivacyLink(b.page, profile, tab)};
        };
        await K.step('before', () => read('identity'));
        await K.step('emptied', () => PRIV.emptyContextPrivacy(m.page, t));
        await K.step('after', async () => ({identity: await read('identity'), roles: await read('roles')}));
        await K.step('stored', () => sql(app, `select count(*) from ${app.contextTables.settings} where setting_name='privacyStatement' and coalesce(setting_value,'')<>'' and ${app.contextTables.id}=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${t}')`));
    } finally { K.F.dialogs = b.seen.concat(m.seen); K.save(); await b.close(); await m.close(); }
}

// ═══════════════════════════════════════════════════════════════════════════ linkInterest
/** Rule 2e: the page left by the context's name in the top bar with only an interest added on Roles; "Phone" on Contact as the control. */
async function partLinkInterest(app) {
    if (app.name === 'ops') return; // no interests box there
    const K = kit(app, 'linkInterest');
    const t = tag(`u03aiw${RUN}`), u = `${t}rd`;
    await app.api.createContext({tag: t, users: [{username: u, givenName: 'Lin', familyName: 'Leaver', roles: ['reader']}]});
    const b = await L.browserFor(app, 'linkInterest'), {page} = b;
    const chips = () => page.locator('form#rolesForm #interests li.tagit-choice').allInnerTexts();
    const go = (tab) => open(page, K.ctx(t, `/en/user/profile/${tab}`), tab);
    const leave = async () => {
        const n = b.seen.length, link = page.locator('a.app__contextTitle').first(), label = flat(await link.innerText());
        await link.click();
        await page.waitForURL((x) => !/user\/profile/.test(x.href), {timeout: 20000}).catch(() => {});
        await idle(page);
        return {link: label, asked: b.since(n).map((d) => `${d.type}: ${d.message}`), landed: K.rel(page.url())};
    };
    try {
        await signIn(page, u, {contextPath: t});
        await K.step('interest', async () => {
            await go('roles');
            const o = {before: await chips()}, box = page.locator('form#rolesForm #interests input[type="text"]:visible').first();
            await box.click(); await box.pressSequentially(`unsent ${t.slice(-6)}`, {delay: 15}); await box.press('Enter'); await sleep(400);
            o.added = await chips();
            await L.snap(page, 'link-interest-added');
            Object.assign(o, await leave());
            await go('roles');
            await L.snap(page, 'link-interest-reopened');
            o.reopened = await chips();
            return o;
        });
        await K.step('phone', async () => {
            await go('contact');
            const box = page.locator('form#contactForm input[name="phone"]');
            await box.fill('555 0155'); await page.locator('form#contactForm select[name="country"]').focus(); await sleep(300);
            const o = await leave();
            await go('contact');
            o.reopened = await box.inputValue();
            return o;
        });
    } finally { K.F.dialogs = b.seen; K.save(); await b.close(); }
}

module.exports = {linkInterest: partLinkInterest, names: partNames, privacy: partPrivacy, sig: partSig, forms: partForms, checks: partChecks, feedback: partFeedback, leave: partLeave};
