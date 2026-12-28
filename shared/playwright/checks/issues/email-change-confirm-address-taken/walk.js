// U03 A30 walk (issue report docs/issues/U03-A30-email-change-confirm-address-taken-blank-page.md).
// On PKP's default test dataset: an author asks for a new email address on Profile › "Contact",
// a new account is registered with that address, and the author then opens the confirm link of
// the "Confirm account contact email change request" message.
// Modes (the argument after the script; each runs alone, from a freshly reset dataset):
//   walk       (default) the steps above. Expected: a page that says the address is in use.
//              Observed: 500 and a blank page each time, the request still pending.
//   two        two authors ask for the same address; the first confirms, then the second,
//              signed out, opens theirs and signs in
//   new-account  the author is still signed in as the account they registered when they open
//              the link; then that account gives the address up and the link is opened again
//   neighbour  what a fix must leave alone: a free address, and the author's own address in
//              another letter case, are still confirmed; "reject" still declines a request
//              whose address was taken
//   PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js all shared/playwright/checks/issues/email-change-confirm-address-taken/walk.js [walk|two|new-account|neighbour]
const {forEachApp, launch, signIn, signOut, record} = require('../../../probe');
const H = require('./lib.js');

const MODE = process.argv[2] || 'walk';
const NEW = 'u03ir1228c@mailinator.com';
const PEOPLE = {ojs: ['ccorino', 'ckwantes'], omp: ['aclark', 'afinkel'], ops: ['ccorino', 'ckwantes']};
const mailOf = (u) => `${u}@mailinator.com`;

forEachApp(async (app) => {
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, dataset: app.dataset, steps: {}};
    /** Run a step, recording its error instead of throwing, so the state a fix brings is read too. */
    const step = async (name, fn) => {
        try {
            facts.steps[name] = await fn();
        } catch (e) {
            facts.steps[name] = {error: String((e && e.message) || e).split('\n')[0]};
        }
        const {confirm, reject, ...shown} = facts.steps[name] || {};
        console.log(`[${app.name}] ${name}`, JSON.stringify(shown));
        return facts.steps[name];
    };
    const [one, two] = PEOPLE[app.name];
    const opts = {contextPath: app.contextPath};
    const {page, close} = await launch(app);

    /** `user` signs in, asks for `address`, signs out; returns the message. */
    const ask = async (user, address) => {
        const since = new Date(Date.now() - 2000);
        await signIn(page, user, opts);
        await step(`${user} asks for ${address}`, () => H.requestChange(page, app, address));
        const mail = await step(`message to ${user}`, () => H.readChangeMail(app, {to: mailOf(user), newEmail: address, since}));
        await signOut(page);
        return mail;
    };
    const stored = (name, users) => step(name, async () => Object.fromEntries(users.map((u) => [u, {email: H.userEmail(app, u), requests: H.requests(app, u)}])));
    const registerWith = (address) => step('register', () => H.register(page, app, {givenName: 'Nadia', familyName: 'Newcomer', username: 'u03ir1228c', email: address}));

    try {
        if (MODE === 'walk') {
            const mail = await ask(one, NEW);
            await registerWith(NEW);
            await signOut(page);
            await signIn(page, one, opts);
            await step('confirm', () => H.follow(page, app, mail.confirm, '01-confirm'));
            await step('confirm again', () => H.follow(page, app, mail.confirm, '02-confirm-again'));
            const opened = await step('contact tab', async () => (await H.openContact(page, app)).state);
            await stored('stored after confirm', [one]);
            if (opened && opened.cancel) {
                await step('cancel', async () => {
                    const {profile} = await H.openContact(page, app);
                    await profile.cancelPendingEmail();
                    return H.contactState(page, profile);
                });
                await stored('stored after cancel', [one]);
                // Asking for the address again tells what the link did not.
                await step('asks again after cancel', () => H.requestChange(page, app, NEW, {wait: 3000}));
            }
        } else if (MODE === 'two') {
            const first = await ask(one, NEW);
            const second = await ask(two, NEW);
            await step('first confirms, signed out', () => H.follow(page, app, first.confirm, '11-first-confirm'));
            await stored('stored after the first', [one, two]);
            await step('second confirms, signed out', () => H.follow(page, app, second.confirm, '12-second-confirm'));
            await signIn(page, two, opts);
            await step('second opens the contact tab', async () => (await H.openContact(page, app)).state);
            await stored('stored after the second', [one, two]);
        } else if (MODE === 'new-account') {
            const mail = await ask(one, NEW);
            await registerWith(NEW); // signs the new account in
            await step('confirm as the new account', () => H.follow(page, app, mail.confirm, '31-confirm-as-new-account'));
            await step('new account contact tab', async () => (await H.openContact(page, app)).state);
            await signOut(page);
            await signIn(page, one, opts);
            await step('old account contact tab', async () => (await H.openContact(page, app)).state);
            await stored('stored after confirm', [one, 'u03ir1228c']);
            await signOut(page);
            // The other account gives the address up, by a change of its own; the first link then works.
            const other = 'u03ir1228c.other@mailinator.com';
            const since = new Date(Date.now() - 2000);
            await signIn(page, 'u03ir1228c', opts);
            await step('new account asks for another address', () => H.requestChange(page, app, other));
            const second = await step('message to the new account', () => H.readChangeMail(app, {to: NEW, newEmail: other, since}));
            await step('new account confirms', () => H.follow(page, app, second.confirm, '32-new-account-confirms'));
            await signOut(page);
            await signIn(page, one, opts);
            await step('confirm once the address is free', () => H.follow(page, app, mail.confirm, '33-confirm-once-free'));
            await stored('stored at the end', [one, 'u03ir1228c']);
        } else if (MODE === 'neighbour') {
            const free = 'u03ir1228c.free@mailinator.com';
            const mail = await ask(one, free);
            await signIn(page, one, opts);
            await step('free address confirmed', () => H.follow(page, app, mail.confirm, '21-free'));
            await stored('stored: free address', [one]);
            await signOut(page);
            const upper = mailOf(two).replace(/^./, (c) => c.toUpperCase());
            const own = await ask(two, upper);
            await signIn(page, two, opts);
            await step('own address in other letters confirmed', () => H.follow(page, app, own.confirm, '22-own-letter-case'));
            await stored('stored: own address in other letters', [two]);
            await signOut(page);
            // The message to an account whose address now has a capital still reaches it.
            const taken = await ask(two, NEW);
            await registerWith(NEW);
            await signOut(page);
            await signIn(page, two, opts);
            await step('reject page', () => H.follow(page, app, taken.reject, '23-reject'));
            await step('reject confirmed', async () => {
                await page.getByRole('button', {name: 'Confirm Decline Invitation', exact: true}).click();
                const {ProfilePage} = require('../../../pages/ProfilePage.js');
                const profile = new ProfilePage(page, app.contextPath);
                await profile.expectOpen('contact');
                return H.contactState(page, profile);
            });
            await stored('stored: rejected', [two]);
        } else {
            throw new Error(`unknown mode ${MODE}`);
        }
    } finally {
        record(`facts-${MODE}`, JSON.parse(JSON.stringify(facts).replace(/key=[^&"\\\s]+/g, 'key=…')));
        await close();
    }
});
