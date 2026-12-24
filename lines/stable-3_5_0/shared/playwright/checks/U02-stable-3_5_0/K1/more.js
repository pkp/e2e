// The phases K1 adds to main's U02/SW1 drive (td2, links, dest, french, words, settings, locked, minpw).
// Requiring this file runs nothing.
const {launch, signIn, signOut, shot, record, loc, idle, tag, sql} = require('../../../probe');
const L = require('./lib.js');

const {flat, rel, sleep} = L;
const CONSENT = 'You must agree to the terms of the privacy statement.';
const LENGTH = 'The password must be at least 6 characters.';

module.exports = async function more({app, w, ctx, facts, u, step, phase, person, T}) {
    const open = async (page, path) => {
        await page.goto(u(path));
        await idle(page);
    };
    const visitor = async (fn) => {
        const b = await launch(app);
        try {
            return await fn(b.page, b.context);
        } finally {
            await b.close();
        }
    };
    const block = (page, name) => page.locator('form#register li.context').filter({has: page.locator('.name', {hasText: name})}).first();
    /** Tick a role under a context of the site-level page and, when its line is there, the consent. */
    const tickUnder = async (page, name, role) => {
        const b = block(page, name);
        await b.getByRole('checkbox', {name: role, exact: true}).check();
        await sleep(250);
        const c = b.locator('.context_privacy input[type="checkbox"]');
        if (await c.count()) await c.check();
    };
    const accountRow = (username) => sql(app, `select username, disabled, date_last_login is not null, date_validated is not null from users where username = '${username}'`);
    const settingRows = (username) => sql(app, `select us.setting_name, us.locale, left(us.setting_value, 40) from user_settings us join users u on u.user_id = us.user_id where u.username = '${username}' order by 1, 2`).split('\n').filter(Boolean);

    // td2: which password lines show, on both pages; the length line pressed
    await phase('td2', async () => {
        const f = (facts.td2 = {});
        const base = tag('u02v5k1');
        const cases = {both3: ['abc', 'abc'], short3differ: ['abc', 'abd'], long8differ: ['abcdefgh', 'abcdefgi'], both5: ['abcde', 'abcde'], both6: ['abcdef', 'abcdef']};
        for (const [where, path] of [['journal', `${ctx}/en/user/register`], ['site', 'index/en/user/register']]) {
            f[where] = {};
            let i = 0;
            for (const [name, [p1, p2]] of Object.entries(cases)) {
                await step(`td2.${where}.${name}`, () => visitor(async (page) => {
                    const who = {...person(base, `${where[0]}${i++}`), password: p1, password2: p2};
                    await open(page, path);
                    await L.fill(page, who, {consent: true});
                    const r = await L.press(page);
                    await L.snap(page, `td2-${where}-${name}`);
                    f[where][name] = {who: who.username, h1: r.h1, lines: r.errors && r.errors.lines, links: r.errors && r.errors.lineLinks, landed: await L.where(page, 'password')};
                    if (name === 'short3differ') f[where][name].follow = await L.follow(page, LENGTH, `td2-${where}-length-line`);
                    if (name === 'both6') f[where][name].complete = await L.completeFacts(page);
                }));
            }
        }
    });

    // links: every line of the refusal list followed (A10); nothing is registered
    await phase('links', async () => {
        const f = (facts.links = {});
        const base = tag('u02v5k1');
        for (const [name, vp] of [['desktop', {width: 1280, height: 900}], ['laptop', {width: 1280, height: 720}], ['phone', {width: 390, height: 844}]]) {
            await step(`links.${name}`, () => visitor(async (page) => {
                await page.setViewportSize(vp);
                await open(page, `${ctx}/user/register`);
                await L.fill(page, person(base, name[0]), {consent: false});
                const press = await L.press(page);
                f[name] = {lines: press.errors.lines, url: press.url, landed: await L.where(page, 'privacyConsent')};
                await L.snap(page, `links-consent-${name}`);
                await shot(page, `links-consent-${name}`, {viewport: true});
                if (name === 'desktop') await loc(page, "Register: the refusal's consent line", page.locator('#formErrors').getByRole('link', {name: CONSENT, exact: true}));
                f[name].follow = await L.follow(page, CONSENT, `links-consent-${name}`);
            }));
        }
        for (const [name, password2] of [['short', 'abc'], ['differ', 'abcdefgi']]) {
            await step(`links.four.${name}`, () => visitor(async (page) => {
                await open(page, `${ctx}/user/register`);
                await L.fill(page, {username: 'reader.rosa', email: 'reader.rosa@mail.test', password: name === 'short' ? 'abc' : 'abcdefgh', password2}, {consent: false});
                const press = await L.press(page);
                f[`four_${name}`] = {lines: press.errors.lines, links: press.errors.lineLinks, landed: await L.where(page), follow: []};
                await L.snap(page, `links-four-${name}`);
                await shot(page, `links-four-${name}`, {viewport: true});
                for (const line of press.errors.lines) f[`four_${name}`].follow.push(await L.follow(page, line, null));
            }));
        }
    });

    // dest: Rule 9's other end (a destination a Reader may open), A5 from the site-level page, what is stored
    await phase('dest', async () => {
        const f = (facts.dest = {});
        const base = tag('u02v5k1');
        await step('dest.allowed', () => visitor(async (page) => {
            const who = person(base, 'a');
            await open(page, `${ctx}/en/user/profile`);
            f.allowed = {login: rel(page.url())};
            await page.locator('form#login').getByRole('link', {name: 'Register', exact: true}).click();
            await page.waitForURL(/user\/register/, {timeout: T});
            await idle(page);
            f.allowed.source = (await L.valuesOf(page) || {}).source;
            await L.fill(page, who, {consent: true});
            await L.press(page);
            const s = await L.snap(page, 'dest-01-allowed-landing');
            f.allowed.landing = {url: rel(s.url), title: s.title, headings: await L.headings(page)};
            f.allowed.account = accountRow(who.username);
        }));
        await step('dest.stored', () => visitor(async (page) => {
            const who = person(base, 'b');
            await open(page, `${ctx}/en/user/register`);
            await L.fill(page, who, {consent: true, emailConsent: true});
            await L.press(page);
            f.stored = {complete: (await L.completeFacts(page)).h1, account: accountRow(who.username), settings: settingRows(who.username)};
        }));
        // interests typed under the ticked offer, the offer then unticked: what the account holds
        if (w.reviewer) {
            await step('dest.offerUnticked', () => visitor(async (page) => {
                const who = person(base, 'c');
                await open(page, `${ctx}/en/user/register`);
                await L.fill(page, who, {consent: true});
                const offer = page.locator('form#register #reviewerOptinGroup input[type="checkbox"]').first();
                await offer.check();
                await page.locator('form#register input#interests').fill(`unticked${base.slice(-6)}`);
                await offer.uncheck();
                await sleep(300);
                await L.snap(page, 'dest-03-offer-unticked');
                f.offerUnticked = {interestsShown: (await L.formFacts(page)).reviewerInterests, press: (await L.press(page)).h1, links: (await L.completeFacts(page)).links.map((l) => l.text)};
                await L.profileTab(page, app, ctx, 'Roles', 'form#rolesForm');
                await L.snap(page, 'dest-04-offer-unticked-roles');
                const roles = await L.rolesFacts(page);
                f.offerUnticked.roles = {ticked: roles.ticked, chips: roles.chips};
            }));
        }
        for (const name of ['author.alex', 'reader.rosa']) {
            await step(`dest.siteLogin.${name}`, () => visitor(async (page) => {
                const {LoginPage} = require('../../../pages/LoginPage.js');
                const run = async () => {
                    const login = new LoginPage(page);
                    await login.usernameInput.fill(name);
                    await login.fillPassword(app.users.getPassword(name));
                    await Promise.all([page.waitForLoadState('domcontentloaded'), login.submitButton.click()]);
                    await page.waitForLoadState('load').catch(() => {});
                    await idle(page).catch(() => {});
                    await sleep(500);
                    return {url: rel(page.url()), headings: (await L.headings(page)).slice(0, 4)};
                };
                await open(page, 'index/en/user/register');
                await page.locator('form#register a.login').click();
                await page.waitForURL(/\/login/, {timeout: T});
                await idle(page);
                const r = {source: await page.locator('form#login input[name="source"]').inputValue().catch(() => null)};
                r.viaLink = await run();
                await L.snap(page, `dest-02-site-login-link-${name.replace('.', '-')}`);
                await signOut(page);
                await open(page, 'index/en/login');
                r.plain = await run();
                f[`site_${name}`] = r;
            }));
        }
    });

    // french: Rule 16 at both ends: forms in English alone, and forms that carry French as well
    await phase('french', async () => {
        const f = (facts.french = {});
        const t = tag('u02v5k1');
        for (const [key, forms] of [['formsEn', ['en']], ['formsBoth', ['en', 'fr_CA']]]) {
            const path = `${t}${key === 'formsEn' ? 'e' : 'b'}`;
            await step(`french.${key}`, async () => {
                await app.api.createContext({tag: path, context: {name: {en: `K1 French ${key} ${t}`, fr_CA: `K1 Français ${key} ${t}`}, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: forms}, users: [{username: `${path}m`, roles: ['manager']}]});
                const who = person(path, 'v');
                const boxes = (page, form) => page.locator(`${form} input[type="text"], ${form} input:not([type])`).evaluateAll((els) => els.filter((e) => /^(givenName|familyName|affiliation)/.test(e.name)).map((e) => {
                    const r = e.getBoundingClientRect();
                    return {name: e.name, value: e.value, onScreen: r.width > 0 && r.height > 0};
                }));
                await visitor(async (page) => {
                    await open(page, `${path}/fr_CA/user/register`);
                    await L.fill(page, who, {consent: true, profile: {givenName: 'Prénom', familyName: 'Nom', affiliation: 'Laboratoire FR'}});
                    const r = await L.press(page);
                    f[key] = {who: who.username, h1: r.h1, stored: settingRows(who.username)};
                    for (const lang of ['en', 'fr_CA']) {
                        await page.goto(u(`${path}/${lang}/user/profile`));
                        await page.locator('form#identityForm').waitFor({timeout: T});
                        await idle(page);
                        const out = (f[key][lang] = {identity: await boxes(page, 'form#identityForm')});
                        await L.snap(page, `french-${key}-${lang}-identity`);
                        await page.locator('form#identityForm input[name="givenName[en]"]').focus();
                        await sleep(500);
                        out.identityFocused = await boxes(page, 'form#identityForm');
                        await shot(page, `french-${key}-${lang}-identity-focused`);
                        await page.locator('#profileTabs > ul > li > a[name="contact"]').click();
                        await page.locator('form#contactForm').waitFor({state: 'visible', timeout: T});
                        await idle(page);
                        out.contact = await boxes(page, 'form#contactForm');
                        await L.snap(page, `french-${key}-${lang}-contact`);
                    }
                });
            });
        }
    });

    // words: two visitors, the same two fresh words (td4); the context's own page, and no space, as other ends
    await phase('words', async () => {
        const f = (facts.words = {});
        const t = tag('u02v5k1');
        const c = {path: `${t}w`, name: `K1 words ${t}`, mgr: `${t}wm`};
        await app.api.createContext({tag: c.path, context: {name: {en: c.name}}, users: [{username: c.mgr, roles: ['manager']}]});
        const sfx = t.slice(-6);
        const drives = [['site', ', '], ['siteNoSpace', ',']];
        if (w.reviewer) drives.push(['journal', ', ']);
        for (const [key, sep] of drives) {
            await step(`words.${key}`, async () => {
                const words = [`glacier${key.toLowerCase()}${sfx}`, `ethics${key.toLowerCase()}${sfx}`];
                const r = (f[key] = {typed: words.join(sep)});
                const people = [person(`${t}${key === 'site' ? 's' : key === 'journal' ? 'j' : 'n'}`, 'a'), person(`${t}${key === 'site' ? 's' : key === 'journal' ? 'j' : 'n'}`, 'b')];
                for (const [i, who] of people.entries()) {
                    await visitor(async (page) => {
                        if (key === 'journal') {
                            await open(page, `${c.path}/en/user/register`);
                            await L.fill(page, who, {consent: true});
                            await page.locator('form#register #reviewerOptinGroup input[type="checkbox"]').first().check();
                        } else {
                            await open(page, 'index/en/user/register');
                            await tickUnder(page, c.name, w.reviewer || 'Reader');
                            await L.fill(page, who, {});
                        }
                        const box = page.locator('form#register input[name="interests"]:visible');
                        await box.first().click();
                        await box.first().pressSequentially(words.join(sep));
                        const press = await L.press(page);
                        await L.profileTab(page, app, c.path, 'Roles', 'form#rolesForm');
                        await L.snap(page, `words-${key}-${i + 1}-roles`);
                        const roles = await L.rolesFacts(page);
                        r[`visitor${i + 1}`] = {h1: press.h1, chips: roles.chips, label: roles.interestsLabel, geometry: roles.interestsGeometry, ticked: roles.ticked};
                    });
                }
                r.stored = sql(app, `select setting_value, count(*) from controlled_vocab_entry_settings where setting_value in ('${words[0]}', '${words[1]}') group by 1 order by 1`).split('\n').filter(Boolean);
                const managerReads = (label) => visitor(async (page) => {
                    await signIn(page, c.mgr, {contextPath: c.path});
                    const m = await L.managerEditRead(page, c.path, people[0].username, words);
                    await L.snap(page, `words-${key}-manager-${label}`);
                    return m;
                });
                r.managerBefore = await managerReads('before');
                await visitor(async (page) => {
                    await signIn(page, people[0].username, {password: people[0].password, contextPath: c.path});
                    await L.profileTab(page, app, c.path, 'Roles', 'form#rolesForm');
                    const answer = page.waitForResponse((x) => x.request().method() === 'POST' && /save-roles/.test(x.url()), {timeout: T}).catch(() => null);
                    await page.locator('form#rolesForm').getByRole('button', {name: 'Save', exact: true}).click();
                    const a = await answer;
                    await idle(page);
                    const s = await L.snap(page, `words-${key}-roles-saved`);
                    r.save = {status: a && a.status(), notices: s.notices, chips: (await L.rolesFacts(page)).chips};
                    await L.profileTab(page, app, c.path, 'Roles', 'form#rolesForm');
                    r.save.chipsAfterReload = (await L.rolesFacts(page)).chips;
                });
                r.managerAfter = await managerReads('after');
            });
        }
    });

    // settings: Users & Roles, the tabs this spec quotes, on scratch contexts
    await phase('settings', async () => {
        const f = (facts.settings = {});
        const t = tag('u02v5k1');
        const mgr = `${t}m`;
        await app.api.createContext({tag: `${t}f`, context: {name: {en: `K1 settings ${t}`}}, users: [{username: mgr, roles: ['manager']}]});
        await app.api.createContext({tag: `${t}o`, context: {name: {en: `K1 settings orcid ${t}`}}, orcid: {enabled: true}, users: [{username: mgr, roles: ['manager']}]});
        const {SiteAccessTab} = require('../../../pages/RolesConfigurationPages.js');
        const {page, close} = await launch(app);
        const asked = [];
        page.on('dialog', (d) => {
            asked.push({type: d.type(), message: d.message()});
            d.accept().catch(() => {});
        });
        try {
            await signIn(page, mgr, {contextPath: `${t}f`});
            for (const [key, path] of [['off', `${t}f`], ['on', `${t}o`]]) {
                await step(`settings.orcid.${key}`, async () => {
                    await open(page, `${path}/management/settings/access`);
                    await page.getByRole('tab', {name: 'ORCID', exact: true}).click();
                    const panel = page.getByRole('tabpanel', {name: 'ORCID'});
                    await panel.waitFor({timeout: T});
                    await idle(page);
                    await L.snap(page, `settings-orcid-${key}`);
                    f[`orcid_${key}`] = {text: flat(await panel.innerText(), 700), boxes: await panel.locator('input[type="checkbox"]').evaluateAll((els) => els.map((e) => ({name: e.name, checked: e.checked, label: ((e.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim()})))};
                });
            }
            await step('settings.unsaved', async () => {
                const access = new SiteAccessTab(page, `${t}f`);
                await access.goto();
                await idle(page);
                const state = () => access.panel.locator('input:checked').evaluateAll((els) => els.map((e) => ((e.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim()));
                f.unsaved = {before: await state()};
                await access.panel.getByRole('radio', {name: /will register all user accounts/}).check();
                await page.getByRole('tab', {name: 'Roles', exact: true}).click();
                await idle(page);
                await access.tab.click();
                f.unsaved.afterOtherTab = await state();
                f.unsaved.askedOnTab = asked.splice(0);
                await page.goto(u(`${t}f/en/user/register`));
                await idle(page);
                f.unsaved.askedOnLeave = asked.splice(0);
                await access.goto();
                await idle(page);
                f.unsaved.afterReturn = await state();
                await visitor(async (v) => {
                    await open(v, `${t}f/en/user/register`);
                    f.unsaved.visitorStillGetsForm = await v.locator('form#register').count();
                });
            });
        } finally {
            await close();
        }
    });

    // locked: a journal that requires sign-in ("restricted"), its consent line's "privacy statement" link
    // pressed on the journal's own Register page and on the site's, with an unrestricted one as control
    await phase('locked', async () => {
        const f = (facts.locked = {});
        const t = tag('u02v5k1');
        const names = {r: `K1 locked ${t}`, o: `K1 unlocked ${t}`};
        await app.api.createContext({tag: `${t}r`, context: {name: {en: names.r}}, users: [{username: `${t}m`, roles: ['manager']}], restrictSiteAccess: true});
        await app.api.createContext({tag: `${t}o`, context: {name: {en: names.o}}, users: [{username: `${t}m`, roles: ['manager']}]});
        const read = async (tabPage) => {
            await tabPage.waitForLoadState('load');
            return {url: rel(tabPage.url()), title: await tabPage.title(), h1: flat(await tabPage.locator('h1').first().innerText().catch(() => null)), loginForm: await tabPage.locator('form#login').count(), mainText: flat(await tabPage.locator('.pkp_structure_main').first().innerText().catch(() => null), 200)};
        };
        await step('locked.templates', async () => {
            const v = await launch(app);
            try {
                await signIn(v.page, `${t}m`, {contextPath: `${t}o`});
                await open(v.page, `${t}o/management/settings/manageEmails`);
                await v.page.getByRole('searchbox').or(v.page.locator('input[type="search"]')).first().fill('Validate');
                await sleep(1500);
                await idle(v.page);
                await L.snap(v.page, 'locked-email-templates');
                f.templates = await v.page.locator('.listPanel__item, li').filter({hasText: /validate/i}).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)));
            } finally {
                await v.close();
            }
        });
        for (const k of ['r', 'o']) {
            await step(`locked.journal.${k}`, async () => {
                const v = await launch(app);
                try {
                    await open(v.page, `${t}${k}/en/user/register`);
                    const link = v.page.locator('form#register').getByRole('link', {name: 'privacy statement'});
                    const [tabPage] = await Promise.all([v.context.waitForEvent('page', {timeout: T}), link.click()]);
                    const r = (f[`journal_${k}`] = {href: rel(await link.getAttribute('href')), opened: await read(tabPage)});
                    await L.snap(tabPage, `locked-journal-${k}`);
                    await tabPage.close();
                    if (k === 'r') {
                        const who = person(t, 'v');
                        await L.fill(v.page, who, {consent: true});
                        r.press = (await L.press(v.page)).h1;
                        await open(v.page, `${t}r/en/about/privacy`);
                        r.signedInReads = await read(v.page);
                    }
                } finally {
                    await v.close();
                }
            });
            await step(`locked.site.${k}`, async () => {
                const v = await launch(app);
                try {
                    await open(v.page, 'index/en/user/register');
                    const item = v.page.locator('form#register li.context').filter({hasText: names[k]});
                    await item.locator('input[name^="readerGroup"]').check();
                    const link = item.getByRole('link', {name: 'privacy statement'});
                    const [tabPage] = await Promise.all([v.context.waitForEvent('page', {timeout: T}), link.click()]);
                    f[`site_${k}`] = {href: rel(await link.getAttribute('href')), opened: await read(tabPage)};
                } finally {
                    await v.close();
                }
            });
        }
    });

    // begin: a fresh registrant starts a submission on a journal or press from the completion page
    await phase('begin', async () => {
        if (app.name === 'ops') return;
        const f = (facts.begin = {});
        const t = tag('u02v5k1');
        const {StartSubmissionPage} = require('../../../../../apps/ojs/playwright/pages/SubmissionWizardPage.js');
        await app.api.createContext({tag: `${t}b`, context: {name: {en: `K1 begin ${t}`}}, users: [{username: `${t}m`, roles: ['manager']}]});
        await step('begin.walk', async () => {
            await visitor(async (page) => {
                await open(page, `${t}b/en/user/register`);
                await L.fill(page, person(t, 'b'), {consent: true});
                f.press = (await L.press(page)).h1;
                await page.getByRole('link', {name: 'Make a New Submission'}).click();
                const start = new StartSubmissionPage(page, `${t}b`);
                await start.beginButton().waitFor({timeout: T});
                await idle(page);
                await L.snap(page, 'begin-start');
                const other = await page.context().newPage();
                await open(other, `${t}b/en/user/profile/roles`);
                f.onOpening = (await L.rolesFacts(other)).ticked;
                await start.fillTitle('K1 begin');
                for (const group of await page.locator('fieldset:has(input[type="radio"])').all()) await group.locator('input[type="radio"]').first().check();
                for (const box of await page.locator('main input[type="checkbox"], .pkpForm input[type="checkbox"]').all()) await box.check();
                await start.begin();
                f.landed = rel(page.url());
                await open(other, `${t}b/en/user/profile/roles`);
                f.afterBegin = (await L.rolesFacts(other)).ticked;
                await L.snap(other, 'begin-roles-after');
            });
        });
    });

    // minpw (td7): site-wide, under the exclusive lock, put back in `finally`
    await phase('minpw', async () => {
        const f = (facts.minpw = {});
        const base = tag('u02v5k1');
        const a = await launch(app);
        const setTo = async (value) => {
            const before = await L.siteSetup(a.page, app);
            const box = a.page.locator('input[id^="siteConfig-minPasswordLength-control"]');
            await box.fill(String(value));
            const form = a.page.locator('form').filter({has: box});
            // the form's "Save" sends nothing while "Site Name" is empty, which is the fleet's own state
            const name = form.locator('input[id^="siteConfig-title-control-en"]');
            f.siteNameOnArrival = f.siteNameOnArrival === undefined ? await name.inputValue() : f.siteNameOnArrival;
            if (!(await name.inputValue())) await name.fill('K1 site');
            const answer = a.page.waitForResponse((r) => /\/index\/api\/v1\/site(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await answer;
            await form.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).waitFor({timeout: 10_000}).catch(() => {});
            const s = await L.snap(a.page, `minpw-saved-${value}`);
            const after = await L.siteSetup(a.page, app);
            return {before, status: r.status(), notices: s.notices, afterReload: after.value};
        };
        let original = null;
        try {
            await signIn(a.page, 'admin');
            const first = await L.siteSetup(a.page, app);
            original = first.value;
            f.screen = first;
            await L.snap(a.page, 'minpw-screen');
            await step('minpw.drive', async () => {
                f.set8 = await setTo(8);
                for (const [name, password] of [['seven', 'abcdefg'], ['eight', 'abcdefgh']]) {
                    await visitor(async (page) => {
                        const who = {...person(base, name[0]), password};
                        await open(page, `${ctx}/en/user/register`);
                        await L.fill(page, who, {consent: true});
                        const r = await L.press(page);
                        await L.snap(page, `minpw-register-${name}`);
                        f[name] = {h1: r.h1, lines: r.errors && r.errors.lines};
                    });
                }
            });
        } finally {
            if (original !== null) {
                f.restore = await setTo(original).catch((error) => ({error: String(error.message || error).split('\n')[0]}));
                console.log(`[k1] ${app.name} minimum password length put back: ${JSON.stringify({to: original, now: f.restore.afterReload, error: f.restore.error})}`);
                if (f.restore.afterReload !== original) process.exitCode = 1;
                if (f.siteNameOnArrival === '') {
                    f.siteNameEmptied = await app.api.setSite({title: ''}).catch((error) => ({error: String(error.message || error).split('\n')[0]}));
                    console.log(`[k1] ${app.name} site name put back to none: ${JSON.stringify(f.siteNameEmptied)}`);
                }
            }
            await a.close();
        }
    });
    void record;
};
