// Issue report docs/issues/U02-A6-register-mail-down-says-email-sent.md (U02 A6, pkp-e2e#834): with
// email validation required, a visitor who registers while the confirmation email cannot be sent is
// told it was sent, and the account stays locked. Takes the report's Steps on PKP's default test
// dataset (a dataset fleet, harness.md "Dataset fleets"). The install is served by a php -S of the
// script's own under a copy of the fleet's config.inc.php (lib.js validationServer(), at the
// fleet's port + 17), which carries the report's mail settings; the rest goes through the screens.
//
//   (default)  the Steps, the mail server unreachable (smtp_port = 1):
//              1. register u02asmtp on publicknowledge  2. sign in  3. "Forgot your password?", register again
//              4. register u02asite on the site's Register page, no role ticked  5. sign in
//   refused    the same press while the mail server refuses the sender, the recipient or the login
//              (lib.js refusingMailServer()), and with a sendmail program that is not there
//   wayround   after the Steps, without a reset: rvaca (a manager), then admin, look for both accounts under
//              Users & Roles; "Enable User" on u02asmtp; sign in as it
//   norole     the ways to help an account registered on the site's Register page with no role ticked: two are
//              registered with mail down; then admin, in the hosted context's Settings wizard › "Users"
//              with "Include users with no roles in this journal." ticked, uses "Enable" on the first, which
//              signs in; then `invited`
//   invited    after `norole`, on its state: with mail working, rvaca invites the second address to the role
//              "Reader", its owner follows the link as a newcomer (u02ainvited2) and both names try to sign in
//   neighbour  what a fix must leave alone: mail working, a registration on each Register page, the
//              email's link and a sign-in; validation off with mail down, a registration signs in;
//              mail down, "Forgot your password?" for dbarnes
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> shared/playwright/checks/issues/register-mail-down-says-email-sent/walk.js [refused|wayround|norole|invited|neighbour]
//               (3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front)
const {forEachApp, launch, signIn, screen, shot, record} = require('../../../probe');

const MODE = process.argv[2] || 'steps';
const DEAD = {default: 'smtp', smtp_server: '127.0.0.1', smtp_port: 1};

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const L = require('./lib');
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[mail] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1600)}`);
    };
    const step = async (key, fn) => {
        try {
            fact(key, await fn());
        } catch (e) {
            fact(`${key} error`, L.flat(e.message, 400));
        }
    };
    /** Run `fn(visit, server)` on the install served with these [email] settings. */
    const served = async (name, email, fn) => {
        const server = await L.validationServer(app, {port: app.port + 17, name: `${MODE}-${name}`, email: {require_validation: 'On', ...email}});
        const vapp = {...app, baseURL: server.url, url: (p) => `${server.url}${p}`};
        // Each visit is a fresh browser: after a disabled account's refusal the browser's next
        // correct sign-in bounces back to the Login page once (U01 A12, a finding of its own).
        const visit = async (work) => {
            const browser = await launch(vapp);
            try {
                return await work(browser.page);
            } finally {
                await browser.close();
            }
        };
        try {
            await fn(visit, server);
        } finally {
            await server.stop();
        }
    };
    const registration = (key, visit, server, contextPath, username, familyName) =>
        visit(async (page) => {
            const since = new Date();
            const from = server.mark();
            await step(`${key} register`, () => L.register(page, contextPath, {givenName: 'u02a', familyName, username}));
            record(`mail-${MODE}-${key}`, await screen(page).catch((e) => ({error: e.message})));
            await shot(page, `mail-${MODE}-${key}`).catch(() => {});
            fact(`${key} server log`, server.since(from).slice(0, 6));
            const mail = await L.mailFor(app, server.url, `${username}@mailinator.com`, since);
            fact(`${key} mail`, mail);
            fact(`${key} account`, L.account(app, username));
            return mail;
        });
    const login = (key, visit, contextPath, username) =>
        step(`${key} sign in as ${username}`, () => visit((page) => L.tryLogin(page, contextPath, username)));
    const context = app.contextPath;
    try {
        if (MODE === 'steps') {
            await served('dead', DEAD, async (visit, server) => {
                await registration('1', visit, server, context, 'u02asmtp', 'Smtp');
                await login('2', visit, context, 'u02asmtp');
                await step('3 forgot password', () => visit((page) => L.forgotPassword(page, context, 'u02asmtp@mailinator.com')));
                await registration('3', visit, server, context, 'u02asmtp', 'Smtp');
                await registration('4', visit, server, 'index', 'u02asite', 'Site');
                await login('5', visit, 'index', 'u02asite');
            });
        } else if (MODE === 'refused') {
            for (const [verb, extra, tries] of [
                ['MAIL', {}, [[context, 'u02amail'], ['index', 'u02amailsite']]],
                ['RCPT', {}, [[context, 'u02arcpt']]],
                ['AUTH', {smtp_username: 'u02a', smtp_password: 'wrong'}, [[context, 'u02aauth'], ['index', 'u02aauthsite']]],
            ]) {
                const mailServer = await L.refusingMailServer(verb);
                await served(verb, {...DEAD, smtp_port: mailServer.port, ...extra}, async (visit, server) => {
                    for (const [path, username] of tries) await registration(`${verb} ${username}`, visit, server, path, username, 'Refused');
                    await login(verb, visit, tries[0][0], tries[0][1]);
                });
                fact(`${verb} talk`, mailServer.talk.slice(0, 14));
                await mailServer.stop();
            }
            await served('sendmail', {default: 'sendmail', sendmail_path: '"/nonexistent/sendmail -bs"'}, async (visit, server) => {
                await registration('sendmail u02asendmail', visit, server, context, 'u02asendmail', 'Refused');
                await login('sendmail', visit, context, 'u02asendmail');
            });
        } else if (MODE === 'wayround') {
            await served('dead', DEAD, async (visit) => {
                for (const who of ['rvaca', 'admin']) {
                    await visit(async (page) => {
                        await step(`${who} signs in`, () => signIn(page, who).then(() => 'ok'));
                        await step(`${who} looks for u02asite`, () => L.findAndEnable(page, context, {username: 'u02asite'}));
                        const enable = who === 'rvaca' ? {username: 'u02asmtp', fullName: 'u02a Smtp'} : {username: 'u02asmtp'};
                        await step(`${who} finds u02asmtp`, () => L.findAndEnable(page, context, enable));
                    });
                }
                await login('enabled', visit, context, 'u02asmtp');
                fact('enabled account', L.account(app, 'u02asmtp'));
            });
        } else if (MODE === 'norole' || MODE === 'invited') {
            if (MODE === 'norole') await served('dead', DEAD, async (visit, server) => {
                await registration('r1', visit, server, 'index', 'u02anorole', 'Norole');
                await registration('r2', visit, server, 'index', 'u02ainvited', 'Invited');
            });
            await served('up', {}, async (visit, server) => {
                if (MODE === 'norole') {
                    await visit(async (page) => {
                        await signIn(page, 'admin');
                        await step('w1 wizard', () => L.enableInWizard(page, app, 'u02anorole'));
                        await shot(page, 'mail-norole-w1').catch(() => {});
                    });
                    await login('w2', visit, 'index', 'u02anorole');
                    fact('w2 account', L.account(app, 'u02anorole'));
                }
                const since = new Date();
                await visit(async (page) => {
                    await signIn(page, 'rvaca');
                    await step('i1 invite', () => L.inviteToRole(page, context, {email: 'u02ainvited@mailinator.com', role: 'Reader'}));
                    await shot(page, 'mail-norole-i1').catch(() => {});
                });
                const mail = await L.mailFor(app, server.url, 'u02ainvited@mailinator.com', since, 20_000);
                fact('i2 mail', mail);
                await visit(async (page) => {
                    await step('i2 accept', () => L.acceptAsNewcomer(page, mail.link, {username: 'u02ainvited2', givenName: 'u02a', familyName: 'Invited'}));
                    await shot(page, 'mail-norole-i2').catch(() => {});
                });
                fact('i2 new account', L.account(app, 'u02ainvited2'));
                await login('i2', visit, context, 'u02ainvited2');
                await login('i3', visit, context, 'u02ainvited');
                fact('i3 account', L.account(app, 'u02ainvited'));
                await visit(async (page) => {
                    await signIn(page, 'rvaca');
                    await step('i4 enable', () => L.findAndEnable(page, context, {username: 'u02ainvited', fullName: 'u02a Invited'}));
                });
                await login('i5', visit, context, 'u02ainvited');
            });
        } else if (MODE === 'neighbour') {
            await served('up', {}, async (visit, server) => {
                for (const [key, path, username] of [['n1', context, 'u02aup'], ['n2', 'index', 'u02aupsite']]) {
                    const mail = await registration(key, visit, server, path, username, 'Up');
                    await step(`${key} link`, () =>
                        visit(async (page) => {
                            await page.goto(mail.link);
                            const button = page.getByRole('button', {name: 'Activate Account'}).or(page.getByRole('link', {name: 'Activate Account'}));
                            if (await button.count()) await button.first().click();
                            await page.waitForLoadState('load');
                            return L.flat(await page.locator('body').innerText(), 500);
                        })
                    );
                    await login(key, visit, path, username);
                }
            });
            await served('off', {...DEAD, require_validation: 'Off'}, async (visit, server) => {
                await registration('n3', visit, server, context, 'u02aoff', 'Off');
                await login('n3', visit, context, 'u02aoff');
                const from = server.mark();
                await step('n4 forgot password dbarnes', () => visit((page) => L.forgotPassword(page, context, 'dbarnes@mailinator.com')));
                fact('n4 server log', server.since(from).slice(0, 4));
            });
        } else throw new Error(`no mode ${MODE}`);
    } finally {
        record(`mail-facts-${MODE}`, facts);
    }
});
