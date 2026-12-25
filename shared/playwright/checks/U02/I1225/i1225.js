// U02 "Registration & account validation", incidentals chunk I1225 (2026-12-25): what the stable-3_5_0 build-out saw
// beside main's text, driven on main. Ported from lines/stable-3_5_0/…/U02-stable-3_5_0/K1 and K2.
//
//   PROBE_FEATURE=U02 PROBE_AGENT=ccI1225 PROBE_RUN=r1 PART=locked,rule3,refuse,scroll,interests,french \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U02/I1225/i1225.js
//   … PART=valid … (the same, shared; the validation-variant server, base port + 90)
//   … PART=sitecfg … (the same, shared: the site's settings are changed on a copy of the install, the kit's ownServer())
// PROBE_RUN names the run (r1, then r2). Every part seeds its own scratch contexts and throwaway accounts, so the
// parts run alone or together, in any order. The only other file read is ./lib.js (on ../SW2/lib.js).
//
//   locked     a context that requires sign-in, and an open one: the consent line's "privacy statement" link pressed
//              on the context's own Register page and on the site-level one; the same address once registered
//   rule3      the same restricted context, a disabled and an open one, signed out: page by page; "Forgot your
//              password?" pressed on the Login page, "Reset Password" pressed on the page it opens
//   refuse     the order of the refusal lines: every fault at once, one fault and a consent; site level and own page
//   scroll     where a refused page opens: the consent alone missing, and a taken username, eight times each
//   interests  {OJS OMP} interests typed under the ticked reviewer offer, the offer then unticked; two visitors typing
//              the same words on a journal's own page, with and without a space after the comma (OPS: the box's absence)
//   french     a registration on the French page, forms in English alone and forms that carry French: the profile
//   valid      email validation on: the activation pages' titles, the button's address again signed out and in, where
//              a Reader and a Reviewer land; a mail server that refuses the sender (the support contact "a>b"@mail.test)
//   sitecfg    a site Privacy Statement (both consents missing, alone and with other faults); a Site Name and the
//              activation pages; the site contact's address refused by the mail server, a site-level registration
// Nothing is asserted: every screen is recorded with screen(), the facts go to facts-<part>.
const {forEachApp, launch, signIn, shot, record, loc, idle, tag, sql, ownServer} = require('../../../probe');
const L = require('./lib.js');

const {flat, rel, sleep, W, T} = L;
const PARTS = (process.env.PART || 'locked,rule3,refuse,scroll,interests,french,valid').split(',');
const REFUSED_SENDER = '"a>b"@mail.test'; // Mailpit answers 501 to this sender (scenarios.md "Mailpit")

forEachApp(async (app) => {
    const w = W[app.name];
    const t = tag('u025i');
    const sfx = t.slice(-6);
    // the server that asks for email validation: the fleet's variant, or sitecfg's own copy of the install
    let VO = app.variant('validation');
    let vapp = {...app, baseURL: VO, url: (p) => `${VO}${p}`};
    let vlog = L.variantLog(app);
    let db = app;
    const u = (p) => app.url(`/index.php/${p}`);
    const facts = {};
    const errors = [];
    const person = (suffix, more = {}) => ({username: `${t}${suffix}`, email: `${t}${suffix}@mail.test`, password: `Pw9${sfx}${suffix}`, given: 'Check', family: `P${suffix}${sfx}`, ...more});
    const q = (query) => {
        try {
            return sql(db, query).split('\n').filter(Boolean);
        } catch (e) {
            return [`error: ${flat(e.message, 200)}`];
        }
    };
    const userRow = (n) => q(`select username, disabled, coalesce(disabled_reason, ''), date_validated is not null, date_last_login is not null from users where username = '${n}'`);
    const rolesOf = (n) => q(`select ug.context_id, ugs.setting_value from user_user_groups uug join users u on u.user_id = uug.user_id join user_groups ug on ug.user_group_id = uug.user_group_id left join user_group_settings ugs on ugs.user_group_id = ug.user_group_id and ugs.setting_name = 'name' and ugs.locale = 'en' where u.username = '${n}' order by 1, 2`);
    const interestsOf = (n) => q(`select ui.controlled_vocab_entry_id, s.setting_value from user_interests ui join users u on u.user_id = ui.user_id left join controlled_vocab_entry_settings s on s.controlled_vocab_entry_id = ui.controlled_vocab_entry_id where u.username = '${n}' order by 1`);
    const step = async (name, fn) => {
        try {
            await fn();
        } catch (error) {
            errors.push({step: name, error: String(error.message || error).split('\n').slice(0, 3).join(' | ')});
            console.error(`[i1225] ${app.name} ${name} FAILED: ${String(error.message || error).split('\n')[0]}`);
        }
    };
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const started = Date.now();
        facts[name] = {};
        await step(name, () => fn(facts[name]));
        record(`facts-${name}`, {run: {app: app.name, tag: t}, ...facts[name], errors: errors.slice()});
        console.log(`[i1225] ${app.name} ${name}: ${Math.round((Date.now() - started) / 1000)} s, ${errors.length} step failures so far`);
    };
    const visitor = async (bag, fn) => {
        const b = await launch(bag);
        try {
            return await fn(b.page, b);
        } finally {
            await b.close();
        }
    };
    const context = async (key, more = {}) => {
        const c = {path: `${t}${key}`, name: `I1225 ${key} ${sfx}`, manager: `${t}${key}mg`};
        const {context: settings = {}, ...rest} = more;
        await app.api.createContext({tag: c.path, context: {name: c.name, acronym: 'I12', country: 'CA', ...settings}, users: [{username: c.manager, roles: ['manager']}], ...rest});
        return c;
    };
    const open = async (page, path) => {
        const res = await page.goto(u(path));
        await idle(page).catch(() => {});
        return res;
    };
    /** A reader-side page recorded, then read. */
    const read = async (page, name, res = null) => {
        const s = await L.snap(page, name);
        const p = await L.pageFacts(page, res);
        return {...p, notices: s.notices, text: flat(p.text, 420)};
    };
    /** A locator pressed: the tab it opens, recorded and read, then closed. */
    const pressToTab = async (page, link, name) => {
        const out = {text: flat(await link.innerText()), href: rel(await link.getAttribute('href')), target: await link.getAttribute('target')};
        const popup = page.waitForEvent('popup', {timeout: 10_000}).catch(() => null);
        await link.click();
        const tab = (await popup) || page;
        await tab.waitForLoadState('load').catch(() => {});
        out.newTab = tab !== page;
        out.opened = await read(tab, name);
        if (tab !== page) await tab.close();
        return out;
    };
    const tickReader = async (page, name) => {
        await L.roleBox(L.block(page, name), 'Reader').check();
        await sleep(300);
    };

    // ================================================================================================
    await part('locked', async (f) => {
        const cs = {locked: await context('r', {restrictSiteAccess: true}), open: await context('o')};
        for (const [key, c] of Object.entries(cs)) {
            await step(`locked.own.${key}`, () => visitor(app, async (page) => {
                await open(page, `${c.path}/user/register`);
                f[`own_${key}`] = {page: await read(page, `locked-own-${key}`)};
                const link = page.locator('form#register').getByRole('link', {name: 'privacy statement', exact: true});
                await loc(page, "own Register: the consent line's link", link);
                f[`own_${key}`].link = await pressToTab(page, link, `locked-own-${key}-statement`);
                await shot(page, `locked-own-${key}`);
                // registered and signed in: the same address
                const who = person(`l${key[0]}`);
                await L.fill(page, who);
                f[`own_${key}`].press = await L.press(page);
                f[`own_${key}`].afterRegistering = await read(page, `locked-own-${key}-statement-signed-in`, await open(page, `${c.path}/about/privacy`));
            }));
            await step(`locked.site.${key}`, () => visitor(app, async (page) => {
                await open(page, 'index/user/register');
                await tickReader(page, c.name);
                await L.snap(page, `locked-site-${key}`);
                const link = L.block(page, c.name).locator('.context_privacy').getByRole('link');
                f[`site_${key}`] = await pressToTab(page, link, `locked-site-${key}-statement`);
            }));
        }
    });

    // ================================================================================================
    await part('rule3', async (f) => {
        const own = {ojs: ['issue/current', 'issue/archive'], omp: ['catalog'], ops: ['preprints']}[app.name];
        const paths = ['', 'about', 'about/submissions', 'about/privacy', 'about/contact', 'search', ...own, 'login', 'login/lostPassword', 'user/register'];
        const cs = {restricted: await context('s', {restrictSiteAccess: true}), disabled: await context('d', {context: {enabled: false}}), open: await context('p')};
        for (const [key, c] of Object.entries(cs)) {
            await step(`rule3.${key}`, () => visitor(app, async (page) => {
                f[key] = {pages: {}};
                for (const p of paths) {
                    const res = await open(page, p ? `${c.path}/en/${p}` : c.path);
                    const r = await read(page, `rule3-${key}-${p.replace(/\//g, '-') || 'home'}`, res);
                    f[key].pages[p || '(home)'] = {status: r.status, url: r.url, title: r.title, h1: r.h1, loginForm: r.loginForm, registerForm: r.registerForm, header: r.header};
                }
                await open(page, `${c.path}/en/login`);
                const forgot = page.locator('form#login').getByRole('link', {name: 'Forgot your password?', exact: true});
                await loc(page, 'Login page: "Forgot your password?"', forgot);
                await forgot.click();
                await page.waitForLoadState('load');
                f[key].forgot = await read(page, `rule3-${key}-forgot-pressed`);
                await page.locator('form#lostPasswordForm input[name="email"]').fill(`${c.manager}@mail.test`);
                await page.locator('form#lostPasswordForm').getByRole('button').click();
                await page.waitForURL(/requestResetPassword|\/login(\?|$)/, {timeout: T}).catch(() => {});
                f[key].reset = await read(page, `rule3-${key}-reset-pressed`);
            }));
        }
    });

    // ================================================================================================
    await part('refuse', async (f) => {
        const a = await context('j');
        const b = await context('k');
        const fresh = person('q');
        const bad = {...fresh, username: 'reader.rosa', email: 'reader.rosa@mail.test', password: 'abc'};
        const cases = {
            everyFault: bad,
            usernameOnly: {...fresh, username: 'reader.rosa'},
            passwordOnly: {...fresh, password: 'abc'},
            emailOnly: {...fresh, email: 'reader.rosa@mail.test'},
            consentOnly: fresh,
        };
        await visitor(app, async (page) => {
            for (const [name, who] of Object.entries(cases)) {
                await step(`refuse.site.${name}`, async () => {
                    await open(page, 'index/user/register');
                    for (const c of [a, b]) await tickReader(page, c.name);
                    await L.fill(page, who);
                    const press = await L.press(page);
                    await L.snap(page, `refuse-site-${name}`);
                    await shot(page, `refuse-site-${name}`, {viewport: true});
                    (f.site = f.site || {})[name] = {press, at: await L.where(page)};
                    if (name === 'everyFault') f.site[name].follow = await L.followAll(page);
                });
                await step(`refuse.own.${name}`, async () => {
                    await open(page, `${a.path}/user/register`);
                    await L.fill(page, who, {consent: false});
                    const press = await L.press(page);
                    await L.snap(page, `refuse-own-${name}`);
                    (f.own = f.own || {})[name] = {press, at: await L.where(page)};
                });
            }
        });
    });

    // ================================================================================================
    await part('scroll', async (f) => {
        const c = await context('z');
        const fresh = person('z');
        const cases = {consentOnly: [fresh, false], usernameOnly: [{...fresh, username: 'reader.rosa'}, true]};
        await visitor(app, async (page) => {
            for (const [name, [who, consent]] of Object.entries(cases)) {
                f[name] = [];
                for (let i = 0; i < 8; i++) {
                    await step(`scroll.${name}.${i}`, async () => {
                        await open(page, `${c.path}/user/register`);
                        await L.fill(page, who, {consent});
                        const press = await L.press(page);
                        const first = await L.where(page);
                        await sleep(1000);
                        const later = await L.where(page);
                        const above = await page.getByText('Required fields are marked with an asterisk: *').first().evaluate((el) => Math.round(el.getBoundingClientRect().top)).catch(() => null);
                        f[name].push({lines: press.errors.lines.length, hash: first.hash, listTop: first.listTop, listTopLater: later.listTop, requiredLineTop: above});
                        if (later.listTop !== 0) await shot(page, `scroll-${name}-${i}-below-top`, {viewport: true});
                    });
                }
            }
        });
    });

    // ================================================================================================
    await part('interests', async (f) => {
        const c = await context('w');
        const offerBox = (page) => page.locator('form#register #reviewerOptinGroup input[type="checkbox"]').first();
        const interestsBox = (page) => page.locator('form#register #reviewerInterests input[name="interests"]');
        if (!w.reviewer) {
            await visitor(app, async (page) => {
                await open(page, `${c.path}/user/register`);
                const form = await L.formFacts(page);
                await L.snap(page, 'interests-own-page');
                f.absent = {offer: form.contextReviewerBlock, interests: form.contextInterests, boxes: await page.locator('form#register [name="interests"]').count()};
            });
            return;
        }
        const rolesTab = async (page, name) => {
            await L.profileTab(page, app, c.path, 'Roles', 'form#rolesForm');
            await L.snap(page, name);
            const r = await L.rolesFacts(page, [c.name]);
            return {ticked: r.ticked, chips: r.chips, present: r.interestsPresent};
        };
        const managerRead = (username, words, name) => visitor(app, async (page) => {
            await signIn(page, c.manager, {contextPath: c.path});
            const r = await L.managerEditRead(page, c.path, username, words);
            await L.snap(page, name);
            return r;
        });
        const saveRoles = async (page) => {
            const answer = page.waitForResponse((x) => x.request().method() === 'POST' && /save-roles/.test(x.url()), {timeout: T}).catch(() => null);
            await page.locator('form#rolesForm').getByRole('button', {name: 'Save', exact: true}).click();
            const a = await answer;
            await idle(page);
            return a && a.status();
        };
        // the offer ticked, a word typed, the offer unticked; the other end: the same with the offer left ticked
        for (const [key, untick] of [['unticked', true], ['ticked', false]]) {
            await step(`interests.${key}`, async () => {
                const who = person(key === 'unticked' ? 'iu' : 'it');
                const word = `${key}${sfx}`;
                await visitor(app, async (page) => {
                    await open(page, `${c.path}/user/register`);
                    await L.fill(page, who);
                    await offerBox(page).check();
                    await interestsBox(page).click();
                    await interestsBox(page).pressSequentially(word);
                    if (untick) await offerBox(page).uncheck();
                    await sleep(300);
                    const form = await L.formFacts(page);
                    await L.snap(page, `interests-${key}-filled`);
                    f[key] = {word, block: form.contextInterests, value: await interestsBox(page).inputValue()};
                    const press = await L.press(page);
                    f[key].press = {status: press.status, h1: press.h1};
                    f[key].complete = (await L.completeFacts(page)).links.map((l) => l.text);
                    f[key].roles = rolesOf(who.username);
                    f[key].stored = interestsOf(who.username);
                    f[key].tab = await rolesTab(page, `interests-${key}-roles`);
                    await shot(page, `interests-${key}-roles`);
                    f[key].saveStatus = await saveRoles(page);
                    f[key].tabAfterSave = await rolesTab(page, `interests-${key}-roles-after-save`);
                    f[key].storedAfterSave = interestsOf(who.username);
                });
                f[key].manager = await managerRead(who.username, [word], `interests-${key}-manager`);
            });
        }
        // two visitors, the same two fresh words, on the context's own page
        for (const [key, sep] of [['space', ', '], ['nospace', ',']]) {
            await step(`interests.words.${key}`, async () => {
                const words = [`glacier${key}${sfx}`, `ethics${key}${sfx}`];
                const r = (f[`words_${key}`] = {typed: words.join(sep)});
                const people = [person(`${key[0]}a`), person(`${key[0]}b`)];
                for (const [i, who] of people.entries()) {
                    await visitor(app, async (page) => {
                        await open(page, `${c.path}/user/register`);
                        await L.fill(page, who);
                        await offerBox(page).check();
                        await interestsBox(page).click();
                        await interestsBox(page).pressSequentially(words.join(sep));
                        const press = await L.press(page);
                        r[`visitor${i + 1}`] = {h1: press.h1, stored: interestsOf(who.username), tab: await rolesTab(page, `interests-words-${key}-${i + 1}-roles`)};
                    });
                }
                r.vocabulary = q(`select setting_value, count(*) from controlled_vocab_entry_settings where setting_value in ('${words[0]}', '${words[1]}') group by 1 order by 1`);
                r.managerBefore = await managerRead(people[0].username, words, `interests-words-${key}-manager-before`);
                await visitor(app, async (page) => {
                    await signIn(page, people[0].username, {password: people[0].password, contextPath: c.path});
                    await L.profileTab(page, app, c.path, 'Roles', 'form#rolesForm');
                    r.saveStatus = await saveRoles(page);
                    r.tabAfterSave = await rolesTab(page, `interests-words-${key}-1-after-save`);
                });
                r.storedAfterSave = interestsOf(people[0].username);
                r.managerAfter = await managerRead(people[0].username, words, `interests-words-${key}-manager-after`);
            });
        }
    });

    // ================================================================================================
    await part('french', async (f) => {
        const boxes = (page, form) => page.locator(`${form} input`).evaluateAll((els) => els.filter((e) => /^(givenName|familyName|affiliation|preferredPublicName)/.test(e.name)).map((e) => {
            const r = e.getBoundingClientRect();
            return {name: e.name, value: e.value, onScreen: r.width > 0 && r.height > 0};
        }));
        for (const [key, forms] of [['formsEn', ['en']], ['formsBoth', ['en', 'fr_CA']]]) {
            await step(`french.${key}`, async () => {
                const c = await context(key === 'formsEn' ? 'e' : 'b', {context: {name: {en: `I1225 ${key} ${sfx}`, fr_CA: `I1225 fr ${key} ${sfx}`}, acronym: {en: 'I12', fr_CA: 'I12'}, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: forms}});
                const who = person(key === 'formsEn' ? 'fe' : 'fb', {given: 'Prénom', family: 'Nom'});
                await visitor(app, async (page) => {
                    await open(page, `${c.path}/fr_CA/user/register`);
                    await L.fill(page, who);
                    await page.locator('form#register input[name="affiliation"]').fill('Laboratoire FR');
                    await L.snap(page, `french-${key}-filled`);
                    const press = await L.press(page);
                    f[key] = {h1: press.h1, stored: q(`select us.setting_name, us.locale, left(us.setting_value, 40) from user_settings us join users u on u.user_id = us.user_id where u.username = '${who.username}' order by 1, 2`)};
                    for (const lang of ['en', 'fr_CA']) {
                        await page.goto(u(`${c.path}/${lang}/user/profile`));
                        await page.locator('form#identityForm').waitFor({timeout: T});
                        await idle(page);
                        const out = (f[key][lang] = {identity: await boxes(page, 'form#identityForm')});
                        await L.snap(page, `french-${key}-${lang}-identity`);
                        const box = page.locator('form#identityForm input[name="givenName[en]"]');
                        if (await box.isVisible()) {
                            await box.click();
                            await sleep(600);
                            out.identityFocused = await boxes(page, 'form#identityForm');
                            await shot(page, `french-${key}-${lang}-identity-focused`, {viewport: true});
                        }
                        await page.locator('#profileTabs > ul > li > a[name="contact"]').click();
                        await page.locator('form#contactForm').waitFor({state: 'visible', timeout: T});
                        await idle(page);
                        out.contact = await boxes(page, 'form#contactForm');
                        await L.snap(page, `french-${key}-${lang}-contact`);
                        const aff = page.locator('form#contactForm input[name="affiliation[en]"]');
                        if ((await aff.count()) && (await aff.isVisible())) {
                            await aff.click();
                            await sleep(600);
                            out.contactFocused = await boxes(page, 'form#contactForm');
                            await shot(page, `french-${key}-${lang}-contact-focused`, {viewport: true});
                        }
                    }
                });
            });
        }
    });

    // --- the variant server: one registration, its email, the activation pages and what follows
    const register = async (page, path, who, before = async () => {}) => {
        await page.goto(`${VO}/index.php/${path}/user/register`);
        await page.locator('form#register').waitFor({state: 'visible', timeout: T});
        await before();
        await L.fill(page, who);
        return L.press(page);
    };
    /** Register at `path`, activate, open the button's address again: signed out, signed in, in a fresh browser. */
    const activation = async (key, path, who, before, {again = true} = {}) => {
        const r = {};
        let address = null;
        await visitor(vapp, async (page) => {
            const since = new Date();
            r.press = await register(page, path, who, () => before(page));
            r.roles = rolesOf(who.username);
            r.mail = await L.validationMail(app, who.email, since, VO);
            const res = await page.goto(r.mail.link);
            r.page = await read(page, `valid-${key}-1-activation-page`, res);
            const btn = page.getByRole('link', {name: 'Activate Account', exact: true});
            address = new URL(await btn.getAttribute('href'), page.url()).toString();
            await btn.click();
            await page.waitForLoadState('load');
            r.activated = await read(page, `valid-${key}-2-activated`);
            await shot(page, `valid-${key}-2-activated`);
            if (!again) return;
            r.addressSignedOut = await read(page, `valid-${key}-3-address-signed-out`, await page.goto(address));
            r.login = await L.loginTry(page, VO, path, who);
            r.landing = await read(page, `valid-${key}-4-signed-in`);
            r.addressSignedIn = await read(page, `valid-${key}-5-address-signed-in`, await page.goto(address));
        });
        if (again) {
            await visitor(vapp, async (page) => {
                r.addressFreshBrowser = await read(page, `valid-${key}-6-address-fresh-browser`, await page.goto(address));
            });
        }
        return r;
    };
    /** A registration whose email the mail server refuses: the page, the log, the mailbox, what the person can do. */
    const mailRefused = async (key, path, who, before, control) => {
        const r = {};
        const since = new Date();
        await visitor(vapp, async (page) => {
            const from = vlog.mark();
            r.press = await register(page, path, who, () => before(page));
            r.page = await read(page, `refusedmail-${key}-1-register`);
            await shot(page, `refusedmail-${key}-1-register`);
            r.log = vlog.since(from).slice(0, 8);
            r.account = {row: userRow(who.username), roles: rolesOf(who.username)};
            r.login = await L.loginTry(page, VO, path, who);
            await L.snap(page, `refusedmail-${key}-2-sign-in`);
            r.again = await register(page, path, who, () => before(page));
            await L.snap(page, `refusedmail-${key}-3-same-again`);
        });
        r.control = await control(); // a later mail that arrives, so the count below is not read early
        r.mailCount = await app.mail.count({to: who.email, since});
        return r;
    };

    // ================================================================================================
    await part('valid', async (f) => {
        const c = await context('v', {supportName: 'Support V', supportEmail: `${t}vsup@mail.test`});
        const m = await context('m', {supportName: 'Support M', supportEmail: REFUSED_SENDER});
        const none = async () => {};
        const siteRole = (role) => async (page) => {
            const blk = L.block(page, c.name);
            await L.roleBox(blk, role).check();
            await sleep(300);
            await blk.locator('.context_privacy input[type="checkbox"]').check();
        };
        const rv = person('vr');
        await step('valid.reader', async () => {
            f.reader = await activation('reader', c.path, person('vd'), none);
        });
        if (w.reviewer) {
            await step('valid.reviewer', async () => {
                f.reviewer = await activation('reviewer', c.path, rv, (page) => page.locator('form#register #reviewerOptinGroup input[type="checkbox"]').first().check());
            });
            await step('valid.reviewer.siteLogin', () => visitor(vapp, async (page) => {
                f.reviewerSiteLogin = await L.loginTry(page, VO, 'index', rv);
                await L.snap(page, 'valid-reviewer-7-site-login');
            }));
        }
        await step('valid.site', async () => {
            f.site = await activation('site', 'index', person('vs'), siteRole('Reader'));
        });
        await step('valid.refusedMail', async () => {
            f.refusedMail = await mailRefused('own', m.path, person('mx'), none, async () => {
                const who = person('mc');
                return visitor(vapp, async (page) => {
                    const since = new Date();
                    const press = await register(page, c.path, who);
                    return {h1: press.h1, found: (await L.validationMail(app, who.email, since, VO)).found};
                });
            });
        });
    });

    // ================================================================================================
    await part('sitecfg', async (f) => {
        // seeded on the fleet, then copied: the site's settings are changed on the copy alone
        const a = await context('g', {supportName: 'Support G', supportEmail: `${t}gsup@mail.test`});
        const none = async () => {};
        const own = await ownServer(app, {config: [['email', 'require_validation', 'On']]});
        VO = own.app.baseURL;
        vapp = own.app;
        db = own.app;
        vlog = L.logOf(own.logFile);
        try {
            const admin = await launch(own.app);
            try {
                await signIn(admin.page, 'admin');
                f.statementSet = await L.setSiteStatement(admin.page, own.app, `I1225 site statement ${sfx}`);
                const fresh = person('sg');
                const bad = {...fresh, username: 'reader.rosa', email: 'reader.rosa@mail.test', password: 'abc'};
                await visitor(own.app, async (page) => {
                    for (const [name, who, role] of [['bothAndEveryFault', bad, true], ['bothOnly', fresh, true], ['siteAndEveryFault', bad, false], ['siteOnly', fresh, false]]) {
                        await step(`sitecfg.${name}`, async () => {
                            await page.goto(`${VO}/index.php/index/user/register`);
                            await idle(page);
                            if (role) await tickReader(page, a.name);
                            await L.fill(page, who);
                            const press = await L.press(page);
                            await L.snap(page, `sitecfg-${name}`);
                            await shot(page, `sitecfg-${name}`, {viewport: true});
                            f[name] = {press, at: await L.where(page)};
                        });
                    }
                    // the journal's own page takes no notice of the site's statement
                    await step('sitecfg.ownPage', async () => {
                        await page.goto(`${VO}/index.php/${a.path}/user/register`);
                        await idle(page);
                        await L.fill(page, bad, {consent: false});
                        f.ownPage = {press: await L.press(page)};
                        await L.snap(page, 'sitecfg-own-page');
                    });
                });
                f.statementCleared = await L.setSiteStatement(admin.page, own.app, '');
                await step('sitecfg.title', async () => {
                    q(`insert into site_settings (setting_name, locale, setting_value) values ('title', 'en', 'I1225 Site ${sfx}')`);
                    f.titled = await activation('titled', 'index', person('st'), none, {again: false});
                });
                await step('sitecfg.contact', async () => {
                    f.contactSet = await L.setSiteContact(admin.page, own.app, REFUSED_SENDER);
                    f.refusedMail = await mailRefused('site', 'index', person('sx'), none, async () => {
                        const who = person('sc');
                        return visitor(vapp, async (page) => {
                            const since = new Date();
                            const press = await register(page, a.path, who);
                            return {h1: press.h1, found: (await L.validationMail(app, who.email, since, VO)).found};
                        });
                    });
                });
            } finally {
                await admin.close();
            }
        } finally {
            own.close();
            db = app;
        }
    });

    if (errors.length) console.error(`[i1225] ${app.name}: ${errors.length} step failures: ${JSON.stringify(errors).slice(0, 1500)}`);
});
