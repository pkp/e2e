// U21 on stable-3_5_0, claim check K3 (2026-12-23): autosave, a lost connection, refused saves, "Save for Later",
// "Change Submission Settings". Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md, Rules 9 to 11,
// register A2 A15 A18 A19 A27 A28 OMP4 and the retired A16 A20, note v10. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=timer bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/K3/k3.js        (omp, ops; s2)
// PART (comma list, default all); the cases of a part run several at once, POOL (default 6) browsers:
//   timer     Rule 9, A15, A18: when a change is sent (typed at once, at 40 s, after 75 s), an untouched step, every way of moving
//             between steps, every way of leaving, early and late; a comment typed right before "Continue", online and offline (about 9 minutes)
//   offline   Rule 9a, Rule 10's "Disconnected": the browser taken offline, back online, closed and reopened; "Unsaved Changes" answered
//             "Yes", "No", by Escape and by a press beside it; nothing unsaved; "Submit", "Save for Later" while offline (about 4 minutes)
//   resend    A28: a reload while a resend is on its way (the network's and a refused one) and one between two resends
//   refuse    Rules 9b, 9c, A19, v10: OPS's bare DOI and licence words, OMP's four author roles, a 400 answered by a route on the three
//             apps (fault injection, the server never sees that save), attempts at a refusal, signed out in another tab
//   relogin   Rule 9d, A27: signed out and in again in another tab, with and without a ticked category (about 3 minutes)
//   s4l       Rule 10, A2: both buttons, the screen, the mail; 0, 1 and 3 contributors; Manager, Site Administrator, assigned editor
//   change    Rule 11: "Change" by sections and languages, what it saves, what the steps show after, unsaved text, closing the panel
//   retired   A16, A20: the Metadata settings and the wizard with every item asked, no plain language summary
// CASES=<case,…> runs those cases of one part and records facts-<part>-<first case>.
// Every part seeds its own scratch contexts (tag prefix u21v5k3). lib.js beside this file holds the helpers; no other script or
// file is read. Outputs: .reports/U21-stable-3_5_0/ccK3/facts-<part>-<run>-<app>.json and <part>-<case>-<nn>-<name>-<run>-<app>.
// Run on demand, never in CI.
const {forEachApp, record, loc, note, idle} = require('../../../probe');
const {kit, T, sleep, flat, rel, RELATION_NONE, RELATION_PUBLISHED, TITLE, ABSTRACT, COMMENTS} = require('./lib.js');

const ALL = ['timer', 'offline', 'resend', 'refuse', 'relogin', 's4l', 'change', 'retired'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const CASES = process.env.CASES ? process.env.CASES.split(',') : null;
const POOL = Number(process.env.POOL || 6);
const PUB_WRITE = /\/api\/v1\/submissions\/\d+\/publications\/\d+$/;

forEachApp(async (app) => {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED} = K;
    const log = (...a) => console.log(`[k3 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const secs = (ms) => Math.round(ms / 100) / 10;

    // One part: `cases` is a map of name → async (sess) => facts, run POOL at a time, each in browsers of its own.
    async function part(name, build) {
        if (!PARTS.includes(name)) return;
        const F = {};
        const file = `facts-${name}${CASES ? `-${CASES[0]}` : ''}`;
        const cases = Object.entries(await build(F)).filter(([k]) => !CASES || CASES.includes(k));
        const run = async ([k, f]) => {
            const open = [];
            const sess = async (u, ctx) => { const S = await K.session(u, ctx, `${name}-${k}`); open.push(S); return S; };
            const t0 = Date.now();
            const o = {};
            try { Object.assign(o, await f(sess, o)); } catch (e) {
                o.ERROR = flat(e.stack || e.message, 900);
                log(`${name}.${k} ERROR ${flat(e.message, 300)}`);
                for (const S of open) await S.snap('ERROR').catch(() => {});
            }
            o.browserDialogs = open.flatMap((S) => S.dialogs);
            o.crashes = open.flatMap((S) => S.errors);
            for (const S of open) { await S.page.unrouteAll({behavior: 'ignoreErrors'}).catch(() => {}); await S.close().catch(() => {}); }
            F[k] = o;
            record(file, F);
            log(`${name}.${k} ${secs(Date.now() - t0)} s`);
        };
        const queue = cases.slice();
        await Promise.all(Array.from({length: Math.min(POOL, queue.length)}, async (_, i) => { await sleep(i * 1500); while (queue.length) await run(queue.shift()); }));
        record(file, F);
    }
    const readTitle = async (S, id, name) => { // the draft opened afresh and read, then reloaded and read
        const p = S.page;
        const o = {};
        await K.open(S, id);
        o.unsaved = (await K.unsaved(p).isVisible().catch(() => false)) ? flat(await K.unsaved(p).innerText(), 500) : null;
        o.named = await K.named(p); o.title = await K.richReady(p, TITLE);
        o.snap = (await S.snap(`${name}-reopened`, o)).id;
        await p.goto(S.wizard(id)); await p.reload(); await K.loaded(p);
        o.reload = {unsaved: await K.unsaved(p).isVisible().catch(() => false), title: await K.richReady(p, TITLE), named: await K.named(p)};
        return o;
    };
    const until = async (t0, s) => { const ms = t0 + s * 1000 - Date.now(); if (ms > 0) await sleep(ms); };
    const waitWrite = async (S, from, maxS, re = /./) => {
        const end = Date.now() + maxS * 1000;
        while (Date.now() < end) { const w = S.writes.find((x) => x.at >= from && re.test(x.url) && x.status !== undefined); if (w) return w; await sleep(100); }
        return null;
    };
    const w = (x, t0) => (x ? {s: secs(x.at - t0), op: x.op, url: x.url, status: x.status, sent: flat(x.sent, 300)} : null);

    // ================================================================== timer
    await part('timer', async (F) => {
        const C = await K.newContext('ti');
        const au = `${C.t}au`;
        const text = `Autosave check of ${C.t} typed late`;
        const seed = (k) => K.seed(C, k, au);
        const late = (leave) => async (sess) => { // typed slowly from 75 s after the load; 3 s after the first save, left
            const D = await seed(leave.name);
            const S = await sess(au, C.ctx); const p = S.page;
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p).catch(() => {});
            await p.goto(S.wizard(D.id)); await K.loaded(p); // no blank page between, so that Back leads to the list
            const t0 = await K.loadedAt(p);
            await until(t0, 75);
            const o = {id: D.id, footerAt75: await K.lastSaved(p), sentIn75: S.brief(t0)};
            const first = await K.typeRich(p, TITLE, text, {delay: 250});
            const typedFor = secs(Date.now() - first);
            const s1 = await waitWrite(S, first, 5, /publications/);
            o.typing = {from: secs(first - t0), took: typedFor};
            o.firstSave = {afterFirstKey: s1 && secs(s1.at - first), ...w(s1, t0)};
            await sleep(1500);
            Object.assign(o, {boxAfter: await K.rich(p, TITLE), footerAfter: await K.lastSaved(p), sentByNow: S.brief(first)});
            await S.snap('typed', o);
            if (leave.name === 'stay') {
                const s2 = await waitWrite(S, s1.at + 1, 70, /publications/);
                o.secondSave = {afterFirstSave: s2 && secs(s2.at - s1.at), ...w(s2, t0)};
                await sleep(1500);
            }
            const l0 = Date.now();
            const P = (await leave.go(S, D)) || p;
            await idle(P).catch(() => {});
            o.leaving = {landed: rel(P.url()), sent: S.brief(l0), browserDialogs: S.dialogs.filter((x) => x.at >= l0).length};
            S.page = P;
            o.back = await readTitle(S, D.id, 'left');
            return o;
        };
        const ways = {
            address: async (S) => { await S.page.goto(S.url('/dashboard/mySubmissions')); },
            link: async (S) => { // the side menu's own link
                const p = S.page;
                const group = p.getByRole('button', {name: /My Submissions as Author/}).first();
                const link = p.getByRole('link', {name: /Active submissions/i}).first();
                if (!(await link.isVisible().catch(() => false))) { await group.click(); await sleep(600); }
                await S.snap('side-menu');
                await link.click();
                await p.waitForURL(/dashboard\/mySubmissions/, {timeout: 15_000});
            },
            back: async (S) => { for (let i = 0; i < 4 && /submission\?id=/.test(S.page.url()); i++) { await S.page.goBack(); await sleep(1500); } }, // the first press only drops the address's "#details"
            reload: async (S) => { await S.page.reload(); await K.loaded(S.page); },
            close: async (S) => { const p2 = await S.page.context().newPage(); await S.page.close({runBeforeUnload: true}); await sleep(1000); S.attach(p2); return p2; },
        };
        const early = (names) => async (sess) => { // typed 2 to 6 s after the load, left 1.5 s later, every way in turn
            const S = await sess(au, C.ctx);
            const o = {};
            for (const n of names) {
                const D = await seed(`e${n}`);
                const p = S.page;
                await p.goto(S.url('/dashboard/mySubmissions')); await idle(p).catch(() => {});
                await p.goto(S.wizard(D.id)); await K.loaded(p);
                if (n === 'review') { await K.goOn(p, 'Review'); await K.railTo(p, 'Details'); }
                const t0 = await K.loadedAt(p);
                const first = await K.typeRich(p, TITLE, `Left early by ${n} ${C.t}`);
                await sleep(1500);
                const r = {seeded: D.title, typedAt: secs(first - t0), box: await K.rich(p, TITLE), footer: await K.lastSaved(p)};
                const l0 = Date.now();
                const P = (await ways[n === 'review' ? 'address' : n](S)) || p;
                await idle(P).catch(() => {});
                Object.assign(r, {landed: rel(P.url()), sentSinceTyping: S.brief(first), browserDialogs: S.dialogs.filter((x) => x.at >= l0).length});
                await S.snap(`${n}-left`, r);
                S.page = P;
                r.back = await readTitle(S, D.id, n);
                o[n] = r;
            }
            return o;
        };
        return {
            soon: async (sess) => { // typed at once; then 20 s after that save
                const D = await seed('soon');
                const S = await sess(au, C.ctx); const p = S.page;
                const t0 = await K.open(S, D.id);
                const o = {footerOnArrival: await K.lastSaved(p), sentOnArrival: S.brief(t0)};
                const first = await K.typeRich(p, TITLE, `Typed at once ${C.t}`);
                o.typedAt = secs(first - t0);
                const s1 = await waitWrite(S, first, 90, /publications/);
                o.save1 = w(s1, t0);
                await until(s1.at, 20);
                const again = await K.typeRich(p, TITLE, `Typed again ${C.t}`);
                const s2 = await waitWrite(S, again, 90, /publications/);
                o.save2 = {typedAfterSave1: secs(again - s1.at), afterSave1: s2 && secs(s2.at - s1.at), ...w(s2, t0)};
                await sleep(7000);
                o.footerLog = await K.footerLog(p, t0);
                o.all = S.brief(t0);
                await S.snap('after-two-saves', o);
                o.back = await readTitle(S, D.id, 'soon');
                return o;
            },
            at40: async (sess) => {
                const D = await seed('at40');
                const S = await sess(au, C.ctx); const p = S.page;
                const t0 = await K.open(S, D.id);
                await until(t0, 40);
                const first = await K.typeRich(p, TITLE, `Typed at forty ${C.t}`);
                const s1 = await waitWrite(S, first, 90, /publications/);
                return {typedAt: secs(first - t0), save: w(s1, t0), afterTyping: s1 && secs(s1.at - first), footerLog: await K.footerLog(p, t0)};
            },
            untouched: async (sess) => { // no change: 130 s on a step, then every step passed; nothing sent
                const D = await seed('untouched');
                const S = await sess(au, C.ctx); const p = S.page;
                const t0 = await K.open(S, D.id);
                await K.next(p);
                await until(t0, 130);
                const o = {step: await K.curStep(p), sent: S.brief(t0), footer: await K.lastSaved(p)};
                for (const s of ['Contributors', ED]) await K.next(p);
                o.afterMoving = S.brief(t0);
                return o;
            },
            moves: async (sess) => { // typed and moved at once: Continue, Back, the rail, the browser's Back
                const D = await seed('moves');
                const S = await sess(au, C.ctx); const p = S.page;
                await K.open(S, D.id);
                const o = {};
                const go = async (k, text2, move) => {
                    const first = await K.typeRich(p, TITLE, text2);
                    const pressed = Date.now();
                    await move();
                    await sleep(2500);
                    o[k] = {landed: await K.curStep(p), typedToPress: secs(pressed - first), sent: S.since(pressed, 260).map((x) => `${x.s}s ${x.op} ${x.url} → ${x.status} ${x.sent}`), footer: await K.lastSaved(p)};
                    await S.snap(`moved-${k}`, o[k]);
                };
                await go('continue', `Moved by Continue ${C.t}`, () => K.next(p, {settle: false}));
                await K.railTo(p, 'Details');
                await go('rail', `Moved by the rail ${C.t}`, () => K.railTo(p, 'Upload Files', {settle: false}));
                await K.goOn(p, ED);
                const f = await K.typeRich(p, COMMENTS, `Comment left by Back ${C.t}`);
                await K.backTo(p, 'Contributors', {settle: false}); await sleep(2500);
                o.back = {landed: await K.curStep(p), sent: S.brief(f)};
                await K.railTo(p, 'Details');
                await go('browserBack', `Moved by the browser ${C.t}`, async () => { await p.goBack(); });
                o.footerLog = await K.footerLog(p, await K.loadedAt(p));
                o.reopened = await readTitle(S, D.id, 'moves');
                await K.goOn(p, ED);
                o.comment = await K.richReady(p, COMMENTS);
                return o;
            },
            lateStay: late({name: 'stay', go: ways.reload}),
            lateAddress: late({name: 'address', go: ways.address}),
            lateLink: late({name: 'link', go: ways.link}),
            lateBack: late({name: 'back', go: ways.back}),
            lateReload: late({name: 'reload', go: ways.reload}),
            lateClose: late({name: 'close', go: ways.close}),
            lateOtherFields: async (sess) => { // any field: the references box and the comments, each typed after a quiet minute
                const D = await seed('fields');
                const S = await sess(au, C.ctx); const p = S.page;
                const t0 = await K.open(S, D.id);
                await until(t0, 70);
                const box = K.references(p);
                const refs = `First reference of ${C.t} typed late.`;
                const r0 = Date.now();
                await box.click(); await box.pressSequentially(refs, {delay: 150});
                const o = {typedRefs: refs};
                const s1 = await waitWrite(S, r0, 5, /publications/);
                o.refsSave = {afterFirstKey: s1 && secs(s1.at - r0), ...w(s1, t0)};
                await K.goOn(p, ED); await sleep(1500);
                o.refsRest = S.brief(r0);
                const m0 = Date.now();
                await until(m0, 70);
                const f = await K.typeRich(p, COMMENTS, `Comment typed late by ${C.t}`, {delay: 150});
                const s2 = await waitWrite(S, f, 5);
                o.commentSave = {afterFirstKey: s2 && secs(s2.at - f), ...w(s2, t0)};
                await sleep(1500);
                o.footer = await K.lastSaved(p);
                await S.snap('comment-typed', o);
                await K.open(S, D.id); await K.goOn(p, ED);
                o.commentAfterReopen = await K.richReady(p, COMMENTS);
                o.unsaved = await K.unsaved(p).isVisible().catch(() => false);
                await S.snap('comment-reopened', o);
                return o;
            },
            earlyWays: early(['address', 'link', 'back']),
            earlyWays2: early(['reload', 'close', 'review']),
            commentAtOnce: async (sess) => { // the comments box, first visit of the step each time, "Continue" pressed right after the last key, online and offline
                const o = {};
                for (const [k, offlineFirst, delay] of [['fast1', false, 0], ['fast2', false, 0], ['paced1', false, 60], ['paced2', false, 60], ['offFast1', true, 0], ['offFast2', true, 0], ['offPaced1', true, 60], ['offPaced2', true, 60]]) {
                    const D = await seed(`cao${k}`.toLowerCase());
                    const S = await sess(au, C.ctx); const p = S.page;
                    await K.open(S, D.id); await K.goOn(p, 'Contributors');
                    if (offlineFirst) { await K.backTo(p, 'Upload Files'); await K.railTo(p, 'Details'); await p.context().setOffline(true); await K.typeRich(p, TITLE, `Offline title ${k} ${C.t}`); for (const x of [1, 2, 3]) { await K.next(p, {settle: false}); } } else await K.next(p);
                    if ((await K.curStep(p)) !== ED) throw new Error(`on ${await K.curStep(p)}`);
                    await sleep(1500); // the step still moves as it opens: a click made at once can land on OPS's licence box
                    const f = await K.typeRich(p, COMMENTS, `Comment at once ${k} ${C.t}`, {delay});
                    const inBox = await K.rich(p, COMMENTS);
                    const t0 = Date.now();
                    await K.next(p, {settle: false});
                    await sleep(offlineFirst ? 2500 : 5000);
                    const x = o[k] = {inBox, typedToPress: secs(t0 - f), sent: S.brief(f), review: await p.locator('.submissionWizard__reviewPanel').allInnerTexts().then((l) => l.filter((y) => /Comment|Cover/.test(y)).map((y) => flat(y, 200))), stored: Object.values(await K.stored(p, D.id) || {}).join(' ').includes('Comment at once')};
                    await S.snap(`at-once-${k}`, x);
                    if (offlineFirst) { await p.context().setOffline(false); for (let i = 0; i < 80 && (await K.controls(p))['Save for Later'] !== 'enabled'; i++) await sleep(500); await sleep(4000); x.online = S.brief(t0); }
                    await K.railTo(p, ED); x.boxAfter = await K.richReady(p, COMMENTS);
                    await K.open(S, D.id); await K.goOn(p, ED); x.boxReopened = await K.richReady(p, COMMENTS);
                    await S.snap(`at-once-${k}-reopened`, x);
                    await S.close().catch(() => {});
                }
                return o;
            },
        };
    });

    // ================================================================== offline
    await part('offline', async () => {
        const C = await K.newContext('of');
        const au = `${C.t}au`;
        const offline = (S, on) => S.page.context().setOffline(on);
        const poll = async (S, t0, at) => { const l = []; for (const s of at) { await until(t0, s); l.push({s, ...(await K.controls(S.page))}); } return l; };
        // a draft whose title was typed offline and moved on from, its page closed; the browser back online on a new page
        const leftOffline = async (S, k) => {
            const D = await K.seed(C, k, au);
            await K.open(S, D.id);
            const p = S.page;
            await offline(S, true);
            await K.typeRich(p, TITLE, `Kept offline ${k} ${C.t}`);
            await K.next(p, {settle: false});
            await sleep(3000);
            const kept = await K.stored(p, D.id);
            const p2 = await p.context().newPage(); S.attach(p2);
            await p.close(); S.page = p2;
            await offline(S, false);
            await sleep(500);
            const t0 = Date.now();
            await p2.goto(S.wizard(D.id)); await K.loaded(p2);
            return {D, kept, t0, dialog: flat(await K.unsaved(p2).innerText({timeout: 5000}).catch(() => null), 700)};
        };
        const putAway = (k, how) => async (sess) => { // the dialog put away with neither button, then the wizard used as usual
                const S = await sess(au, C.ctx);
                const o = await leftOffline(S, k); const p = S.page;
                await how(p); await sleep(1500);
                o.stillOpen = await K.unsaved(p).isVisible().catch(() => false);
                o.title = await K.rich(p, TITLE);
                if (!o.stillOpen) {
                    await S.snap('after-escape', o);
                    const f = await K.typeRich(p, TITLE, `Typed after Escape ${C.t}`);
                    await K.next(p, {settle: false}); await sleep(8000);
                    o.afterContinue = {sent: S.brief(f), controls: await K.controls(p), stored: await K.stored(p, o.D.id)};
                    await S.snap('escape-then-continue', o.afterContinue);
                    await until(f, 75);
                    o.after75 = {sent: S.brief(f), controls: await K.controls(p)};
                    await K.goOn(p, 'Review'); await sleep(3000);
                    o.onReview = {...(await K.controls(p)), panels: await p.locator('.submissionWizard__reviewPanel').allInnerTexts().then((l) => l.map((x) => flat(x, 200))), sent: S.brief(f)};
                    await S.snap('escape-then-review', o.onReview);
                    const l0 = Date.now();
                    await K.footer(p).getByRole('button', {name: 'Save for Later', exact: true}).click(); await sleep(5000);
                    o.saveForLater = {sent: S.brief(l0), url: rel(p.url()), text: flat(await p.locator('main').first().innerText().catch(() => null), 300)};
                    await S.snap('escape-then-save-for-later', o.saveForLater);
                    o.reopened = await readTitle(S, o.D.id, 'escape');
                }
                return o;
            };
        return {
            moved: async (sess) => { // typed offline and "Continue"; more typed while disconnected; back online
                const D = await K.seed(C, 'moved', au);
                const S = await sess(au, C.ctx); const p = S.page;
                await K.open(S, D.id);
                await offline(S, true);
                await K.typeRich(p, TITLE, `Typed offline ${C.t}`);
                const o = {beforeMove: await K.controls(p)};
                const t0 = Date.now();
                await K.next(p, {settle: false});
                o.over = await poll(S, t0, [0.5, 1.5, 3]);
                await S.snap('reconnecting', o.over);
                await K.next(p, {settle: false}); o.continueWorks = await K.curStep(p);
                await K.backTo(p, 'Upload Files', {settle: false}); o.backWorks = await K.curStep(p);
                await K.next(p, {settle: false}); await K.next(p, {settle: false});
                await K.typeRich(p, COMMENTS, `Comment typed offline ${C.t}`);
                await K.next(p, {settle: false}); // OPS: "Relation status" left as it opens
                o.onReview = await poll(S, t0, [20, 40, 62]);
                await S.snap('review-offline', o.onReview);
                o.cancelOpens = await K.footer(p).getByRole('button', {name: 'Cancel', exact: true}).click({timeout: 5000}).then(() => sleep(700)).then(() => K.controls(p)).catch((e) => flat(e.message, 200));
                await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel', exact: true}).click({timeout: 5000}).catch(() => {});
                o.tries = S.brief(t0);
                o.stored = await K.stored(p, D.id);
                const b0 = Date.now();
                await offline(S, false);
                for (let i = 0; i < 90 && (await K.controls(p))['Save for Later'] !== 'enabled'; i++) await sleep(500);
                o.reconnectedAfter = secs(Date.now() - b0);
                await sleep(6000);
                o.online = {sent: S.brief(b0), controls: await K.controls(p), stored: await K.stored(p, D.id)};
                await S.snap('back-online', o.online);
                o.footerLog = await K.footerLog(p, t0);
                o.reopened = await readTitle(S, D.id, 'moved');
                await K.goOn(p, ED); o.comment = await K.richReady(p, COMMENTS);
                return o;
            },
            stayed: async (sess) => { // typed offline and left on the step: noticed only when the timer's save fails
                const D = await K.seed(C, 'stayed', au);
                const S = await sess(au, C.ctx); const p = S.page;
                const t0 = await K.open(S, D.id);
                await offline(S, true);
                await K.typeRich(p, TITLE, `Typed offline and stayed ${C.t}`);
                const o = {over: await poll(S, t0, [15, 40, 57])};
                for (let i = 0; i < 60 && !/Reconnecting/.test(await K.lastSaved(p) || ''); i++) await sleep(250);
                o.noticedAt = secs(Date.now() - t0);
                o.after = await K.controls(p);
                await S.snap('noticed', o);
                await offline(S, false);
                await sleep(12_000);
                o.online = await K.controls(p); o.sent = S.brief(t0); o.footerLog = await K.footerLog(p, t0);
                o.reopened = await readTitle(S, D.id, 'stayed');
                return o;
            },
            yes: async (sess) => {
                const S = await sess(au, C.ctx);
                const o = await leftOffline(S, 'yes'); const p = S.page;
                await S.snap('unsaved-dialog', o);
                await loc(p, 'wizard: the "Unsaved Changes" dialog', K.unsaved(p));
                const y = Date.now();
                await K.unsaved(p).getByRole('button', {name: 'Yes', exact: true}).click();
                await K.unsaved(p).waitFor({state: 'hidden', timeout: 20_000}).catch(() => {});
                o.closedAfter = secs(Date.now() - y);
                await idle(p).catch(() => {}); await sleep(1000);
                Object.assign(o, {sent: S.brief(y), title: await K.rich(p, TITLE), controls: await K.controls(p), stored: await K.stored(p, o.D.id)});
                await S.snap('after-yes', o);
                o.reopened = await readTitle(S, o.D.id, 'yes');
                return o;
            },
            no: async (sess) => {
                const S = await sess(au, C.ctx);
                const o = await leftOffline(S, 'no'); const p = S.page;
                const y = Date.now();
                await K.unsaved(p).getByRole('button', {name: 'No, discard unsaved changes', exact: true}).click();
                await sleep(2500);
                Object.assign(o, {sent: S.brief(y), title: await K.rich(p, TITLE), controls: await K.controls(p), stored: await K.stored(p, o.D.id)});
                await S.snap('after-no', o);
                o.reopened = await readTitle(S, o.D.id, 'no');
                return o;
            },
            escape: putAway('esc', (p) => p.keyboard.press('Escape')),
            beside: putAway('bes', (p) => p.mouse.click(15, 880)), // a press on the page beside the dialog
            idleOnReview: async (sess) => { // nothing unsaved: 75 s offline on "Review", then "Submit" and "Save for Later" pressed offline
                const D = await K.seed(C, 'idle', au);
                const S = await sess(au, C.ctx); const p = S.page;
                await K.open(S, D.id); await K.goOn(p, 'Review'); await sleep(2500);
                const o = {online: await K.controls(p)};
                const t0 = Date.now();
                await offline(S, true);
                o.over = await poll(S, t0, [5, 30, 75]);
                o.sent = S.brief(t0);
                await S.snap('review-idle-offline', o);
                const b = K.footer(p).getByRole('button', {name: 'Submit', exact: true});
                if (await b.isEnabled()) {
                    const s0 = Date.now();
                    await b.click(); await sleep(800);
                    await p.getByRole('dialog').last().getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(2500);
                    o.submitOffline = {sent: S.brief(s0), ...(await K.controls(p))};
                    await S.snap('submit-offline', o.submitOffline);
                    await K.pressOk(p.getByRole('dialog').last()).catch(() => {}); await sleep(700);
                }
                const l0 = Date.now();
                await p.locator('.submissionWizard h1').getByRole('button', {name: 'Save for Later', exact: true}).click(); await sleep(4000);
                o.saveForLaterOffline = {sent: S.brief(l0), ...(await K.controls(p))};
                await S.snap('save-for-later-offline', o.saveForLaterOffline);
                await K.pressOk(K.dialogWith(p, /unable to save your submission/)).catch(() => {}); await sleep(700);
                o.afterOk = {step: await K.curStep(p), ...(await K.controls(p))};
                await offline(S, false);
                const r0 = Date.now();
                await K.footer(p).getByRole('button', {name: 'Save for Later', exact: true}).click();
                await p.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: T});
                o.onlineAgain = {sent: S.brief(r0), url: rel(p.url())};
                return o;
            },
            saveForLaterUnsaved: async (sess) => { // typed offline, "Save for Later" pressed at once
                const D = await K.seed(C, 's4l', au);
                const S = await sess(au, C.ctx); const p = S.page;
                await K.open(S, D.id);
                await offline(S, true);
                await K.typeRich(p, TITLE, `Typed offline and saved for later ${C.t}`);
                const t0 = Date.now();
                await K.footer(p).getByRole('button', {name: 'Save for Later', exact: true}).click(); await sleep(3500);
                const o = {sent: S.brief(t0), ...(await K.controls(p))};
                await S.snap('disconnected-dialog', o);
                await loc(p, 'wizard: the "Disconnected" dialog', K.dialogWith(p, /unable to save your submission/));
                await K.pressOk(K.dialogWith(p, /unable to save your submission/)).catch((e) => { o.okError = flat(e.message, 200); }); await sleep(700);
                o.afterOk = await K.controls(p);
                await offline(S, false); await sleep(15_000);
                o.online = {url: rel(p.url()), sent: S.brief(t0), ...(await K.controls(p))};
                o.reopened = await readTitle(S, D.id, 's4l');
                return o;
            },
        };
    });

    // ================================================================== resend
    await part('resend', async () => {
        const C = await K.newContext('rs');
        const au = `${C.t}au`;
        // the first save fails (aborted, or refused after a fresh sign-in elsewhere); the resend is held on its way for `hold` ms
        const drive = (k, {refused, held}) => async (sess) => {
            const D = await K.seed(C, k, au);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id);
            await K.typeRich(p, TITLE, `Resent ${k} ${C.t}`);
            const o = {};
            if (refused) o.elsewhere = await K.elsewhere(S, au);
            let n = 0; let holding = null;
            await p.route((u) => PUB_WRITE.test(u.pathname), async (route) => {
                if (route.request().method() !== 'POST') return route.continue();
                n += 1;
                if (n === 1 && !refused) return route.abort('internetdisconnected');
                if (n === 2 && held) { holding = Date.now(); await sleep(12_000); return route.continue().catch(() => {}); }
                if (n >= 2 && !held && !refused) return route.abort('internetdisconnected');
                return route.continue();
            });
            const t0 = Date.now();
            await K.next(p, {settle: false}); await sleep(2000);
            o.afterContinue = await K.controls(p);
            if (await K.errorDialog(p).isVisible().catch(() => false)) await K.pressOk(K.errorDialog(p)).catch(() => {});
            o.storedBetween = await K.stored(p, D.id);
            if (held) { for (let i = 0; i < 100 && !holding; i++) await sleep(100); await sleep(700); o.storedDuringResend = await K.stored(p, D.id); } else await until(t0, 7);
            o.reloadAt = secs(Date.now() - t0);
            o.before = S.brief(t0);
            const r0 = Date.now();
            await p.reload(); await p.locator('.pkpSteps').waitFor({timeout: T}); await sleep(2500);
            o.reload = {unsaved: flat(await K.unsaved(p).innerText({timeout: 3000}).catch(() => null), 200), title: await K.richReady(p, TITLE), named: await K.named(p), stored: await K.stored(p, D.id), sent: S.brief(r0)};
            await S.snap('reload', o);
            await sleep(14_000); // past the held request, had it still gone out
            await p.unrouteAll({behavior: 'ignoreErrors'});
            await K.open(S, D.id);
            o.second = {unsaved: await K.unsaved(p).isVisible().catch(() => false), title: await K.richReady(p, TITLE), named: await K.named(p)};
            await S.snap('second-reload', o.second);
            o.all = S.brief(t0);
            return o;
        };
        return {
            networkHeld: drive('nh', {refused: false, held: true}),
            networkBetween: drive('nb', {refused: false, held: false}),
            refusedHeld: drive('rh', {refused: true, held: true}),
            refusedBetween: drive('rb', {refused: true, held: false}),
        };
    });

    // ================================================================== refuse
    // From the step where something was just typed: "Continue" (or the timer, or "Save for Later"), then the wizard watched for 30 s,
    // taken to "Review", changed once more, reloaded and answered.
    async function watchRefusal(S, D, {by = 'continue', ok = true, later = true, submit = false, t0 = Date.now(), typedAt = Date.now()} = {}) {
        const p = S.page;
        const o = {by, okPressed: ok, from: await K.curStep(p)};
        let s0 = t0;
        if (by === 'continue') { s0 = await K.next(p, {settle: false}); }
        if (by === 'saveForLater') { s0 = Date.now(); await K.footer(p).getByRole('button', {name: 'Save for Later', exact: true}).click(); await sleep(1500); }
        if (by === 'timer') { const x = await waitWrite(S, typedAt, 90, /submissions\/\d+/); s0 = x ? x.at : Date.now(); o.timerSaveAfterTyping = x && secs(x.at - typedAt); }
        o.step = await K.curStep(p);
        await until(s0, 2.5);
        o.at2 = await K.controls(p);
        await S.snap('refused', o.at2);
        if (ok && o.at2.dialogs && o.at2.dialogs.length) {
            for (let i = 0; i < 3 && (await p.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).count()); i++) { await p.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click({timeout: 4000}).catch(() => {}); await sleep(600); }
            o.afterOk = await K.controls(p);
        }
        o.over = [];
        for (const at of [7, 15, 32]) { await until(s0, at); o.over.push({at, ...(await K.controls(p))}); }
        await S.snap('refused-30s', o.over);
        o.sent = S.since(s0, 400);
        o.footerLog = await K.footerLog(p, s0);
        o.errors = S.errorsSince(s0);
        if (!ok) { await K.pressOk(p.getByRole('dialog').last()).catch(() => {}); await sleep(500); }
        if (later) {
            const l0 = Date.now();
            await K.railTo(p, 'Details', {settle: false});
            await K.typeRich(p, TITLE, `Changed after the refusal ${D.id}`);
            await K.next(p, {settle: false}); await sleep(3000);
            o.later = {sent: S.brief(l0), ...(await K.controls(p))};
        }
        for (let i = 0; i < 6 && (await K.curStep(p)) !== 'Review'; i++) await K.next(p, {settle: false});
        await sleep(20_000);
        o.review = {step: await K.curStep(p), ...(await K.controls(p))};
        await S.snap('review', o.review);
        o.reviewPanels = await p.locator('.submissionWizard__reviewPanel').allInnerTexts().then((l) => l.map((x) => flat(x, 300)));
        o.stored = await K.stored(p, D.id);
        if (submit && o.review.Submit === 'enabled') {
            const u0 = Date.now();
            await K.footer(p).getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(800);
            await p.getByRole('dialog').last().getByRole('button', {name: 'Submit', exact: true}).click();
            o.submitted = {complete: await p.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: T}).then(() => true).catch(() => false), sent: S.brief(u0), browserDialogs: S.dialogs.length};
            await S.snap('submitted', o.submitted);
            return o;
        }
        const r0 = Date.now();
        await p.goto(S.wizard(D.id)); // the same document when only the "#…" part goes, so reloaded as well
        await p.reload(); await K.loaded(p);
        const d = K.unsaved(p);
        o.reload = {url: rel(p.url()), step: await K.curStep(p), unsaved: flat(await d.innerText({timeout: 3000}).catch(() => null), 500), title: await K.richReady(p, TITLE), named: await K.named(p)};
        await S.snap('reload', o.reload);
        if (o.reload.unsaved) {
            const y = Date.now();
            await d.getByRole('button', {name: 'Yes', exact: true}).click(); await sleep(7000);
            o.afterYes = {sent: S.since(y, 300), errors: S.errorsSince(y), ...(await K.controls(p))};
            await S.snap('after-yes', o.afterYes);
            await p.reload(); await K.loaded(p);
            o.afterYes.reload = {unsaved: await K.unsaved(p).isVisible().catch(() => false), title: await K.richReady(p, TITLE)};
        }
        o.sinceReload = S.brief(r0);
        return o;
    }
    const readDetails = async (p) => ({title: await K.richReady(p, TITLE), abstract: await K.richReady(p, ABSTRACT), keywords: await K.keywords(p), references: await K.references(p).inputValue({timeout: 3000}).catch(() => null)});
    await part('refuse', async () => {
        const C = await K.newContext('rf', {sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles', path: isOPS ? 'preprints' : undefined, wordCount: 5}].map((s) => JSON.parse(JSON.stringify(s))),
            users: (t) => [...K.basicUsers(t), ...(isOMP ? [K.user(t, 'ca', ['chapterAuthor'], 'Cara', 'Chapter'), K.user(t, 'tr', ['translator'], 'Tara', 'Translator'), K.user(t, 've', ['volumeEditor'], 'Vera', 'Volume')] : [])]});
        const au = `${C.t}au`;
        const cases = {};
        const inject = (S, status) => { let used = false; return S.page.route((u) => PUB_WRITE.test(u.pathname), async (route) => {
            if (used || route.request().method() !== 'POST') return route.continue();
            used = true;
            return route.fulfill({status, contentType: 'application/json', body: JSON.stringify(status === 400 ? {title: {en: ['Injected refusal, U21 K3']}} : {error: 'Injected failure, U21 K3'})});
        }); };
        const injected = (k, opts, status = 400) => async (sess) => {
            const D = await K.seed(C, k, au);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const o = {before: await readDetails(p)};
            await K.addKeyword(p, 'refusedword');
            await K.typeRich(p, ABSTRACT, `Refused abstract ${C.t}`);
            if (opts.refs) { await K.references(p).fill(`Reference typed with the refusal ${C.t}`); await K.references(p).blur(); }
            await K.typeRich(p, TITLE, `Refused title ${C.t}`);
            o.typed = await readDetails(p);
            await S.snap('typed', o);
            await inject(S, status);
            Object.assign(o, await watchRefusal(S, D, opts));
            await K.open(S, D.id);
            o.fieldsAfter = await readDetails(p);
            await S.snap('fields-after', o.fieldsAfter);
            return o;
        };
        cases.injected = injected('inj', {ok: true, later: true});
        cases.injectedNoOk = injected('injn', {ok: false, later: false});
        cases.injectedTwoForms = injected('inj2', {ok: true, later: false, refs: true}); // the references box is a form of its own, waiting behind the refused one
        cases.injected500 = injected('inj5', {ok: true, later: false}, 500); // Rule 9a's "server itself fails"
        // attempts at a refusal by what an author can type; every save's answer is recorded
        cases.attempts = async (sess) => {
            const D = await K.seed(C, 'att', au);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const o = {};
            const go = async (k, type) => {
                await type(); await sleep(400);
                const t0 = Date.now();
                await K.next(p, {settle: false}); await waitWrite(S, t0, 60, /publications/); await sleep(4000);
                o[k] = {sent: S.brief(t0), ...(await K.controls(p))};
                await S.snap(k, o[k]);
                await K.railTo(p, 'Details');
            };
            await go('longTitle', async () => { await K.typeRich(p, TITLE, ''); await p.keyboard.insertText('Long title '.repeat(600)); });
            await go('emptyTitle', () => K.typeRich(p, TITLE, ''));
            await go('longAbstract', () => K.typeRich(p, ABSTRACT, `${'word '.repeat(60)}${C.t}`));
            await go('emptyAbstract', () => K.typeRich(p, ABSTRACT, ''));
            await go('badReferences', () => K.references(p).fill('htp:/not a web address\nhttps://exa mple..org/%%%\n<b>broken'));
            await go('longKeyword', () => K.addKeyword(p, 'k'.repeat(300)));
            await K.typeRich(p, TITLE, `Attempts ${C.t}`);
            await K.goOn(p, ED);
            const f = await K.typeRich(p, COMMENTS, `${'comment '.repeat(200)}`); await K.next(p, {settle: false}); await sleep(3000);
            o.longComment = {sent: S.brief(f).map((x) => x.slice(0, 200)), ...(await K.controls(p))};
            return o;
        };
        // signed out in another tab and not back in: the step's save
        cases.signedOut = async (sess) => {
            const D = await K.seed(C, 'out', au);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id);
            await K.typeRich(p, TITLE, `Typed while signed out ${C.t}`);
            const o = {elsewhere: await K.elsewhere(S, au, {again: false})};
            const t0 = await K.next(p, {settle: false});
            await sleep(2500);
            o.at2 = await K.controls(p); o.step = await K.curStep(p);
            await S.snap('signed-out-continue', o);
            await K.pressOk(p.getByRole('dialog').last()).catch(() => {});
            o.over = [];
            for (const at of [8, 20, 35, 65]) { await until(t0, at); o.over.push({at, ...(await K.controls(p))}); }
            await S.snap('signed-out-later', o.over);
            Object.assign(o, {sent: S.brief(t0), footerLog: await K.footerLog(p, t0), errors: S.errorsSince(t0), stored: await K.stored(p, D.id)});
            await p.goto(S.wizard(D.id)); await p.reload(); await sleep(2500);
            o.reload = {url: rel(p.url()), text: flat(await p.locator('body').innerText().catch(() => null), 300)};
            await S.snap('signed-out-reload', o.reload);
            const {signIn} = require('../../../probe');
            await signIn(p, au, {contextPath: C.ctx}); await idle(p).catch(() => {});
            await K.open(S, D.id);
            o.signedInAgain = {unsaved: flat(await K.unsaved(p).innerText({timeout: 3000}).catch(() => null), 300), title: await K.richReady(p, TITLE)};
            await S.snap('signed-in-again', o.signedInAgain);
            return o;
        };
        if (isOPS) {
            const doi = async (p, value) => { await p.getByRole('radio', {name: RELATION_PUBLISHED, exact: true}).check(); await p.locator('input[name="vorDoi"]').fill(value); await p.locator('input[name="vorDoi"]').blur(); };
            const licence = async (p, value) => { await p.getByRole('radio', {name: /Other license URL/}).check(); const b = p.locator('fieldset').filter({has: p.locator('input[name="licenseUrl"]')}).locator('input[type="text"]'); await b.fill(value); await b.blur(); };
            const readBack = async (p) => {
                await K.goOn(p, 'Contributors'); await K.next(p); await sleep(1000);
                return {relation: await p.locator('input[name="relationStatus"]').evaluateAll((els) => els.filter((e) => e.checked).map((e) => (e.closest('label') || e.parentElement).innerText.trim())), doi: await p.locator('input[name="vorDoi"]').inputValue({timeout: 2000}).catch(() => 'not shown'),
                    licence: await p.locator('input[name="licenseUrl"]').evaluateAll((els) => els.filter((e) => e.checked).map((e) => (e.closest('label') || e.parentElement).innerText.trim())),
                    licenceBox: await p.locator('fieldset').filter({has: p.locator('input[name="licenseUrl"]')}).locator('input[type="text"]').evaluateAll((els) => els.map((e) => e.value))};
            };
            const readers = (k, fill, opts) => async (sess) => {
                const D = await K.seed(C, k, au);
                const S = await sess(au, C.ctx); const p = S.page;
                const t0 = await K.open(S, D.id);
                await K.goOn(p, 'Contributors'); await K.next(p);
                await fill(p);
                const typedAt = Date.now();
                await S.snap('typed');
                const o = await watchRefusal(S, D, {...opts, t0, typedAt});
                await K.open(S, D.id);
                o.fieldsAfter = await readBack(p);
                await S.snap('fields-after', o.fieldsAfter);
                return o;
            };
            const accepted = (k, fill) => async (sess) => { // the same boxes with a web address
                const D = await K.seed(C, k, au);
                const S = await sess(au, C.ctx); const p = S.page;
                await K.open(S, D.id); await K.goOn(p, 'Contributors'); await K.next(p);
                await fill(p);
                const t0 = Date.now();
                await K.next(p, {settle: false}); await sleep(7000);
                const o = {sent: S.brief(t0), ...(await K.controls(p))};
                await S.snap('accepted', o);
                o.reviewPanels = await p.locator('.submissionWizard__reviewPanel').allInnerTexts().then((l) => l.map((x) => flat(x, 200)));
                await K.open(S, D.id); o.fieldsAfter = await readBack(p); await S.snap('accepted-reopened', o.fieldsAfter);
                return o;
            };
            const BARE = `10.1234/${C.t}`;
            cases.doiBare = readers('doib', (p) => doi(p, BARE), {ok: true, later: true});
            cases.doiTimer = readers('doit', (p) => doi(p, BARE), {by: 'timer', ok: false, later: false});
            cases.doiSaveForLater = readers('dois', (p) => doi(p, BARE), {by: 'saveForLater', ok: true, later: false});
            cases.licenceWords = readers('licw', (p) => licence(p, 'our own licence'), {ok: true, later: false});
            cases.licenceEmpty = readers('lice', async (p) => { await p.getByRole('radio', {name: /Creative Commons|CC /}).first().check().catch(() => {}); await licence(p, ''); }, {ok: true, later: false});
            // two boxes of the step changed, in both orders: the comments, the relation and the licence are saved apart
            const comment = (p) => K.typeRich(p, COMMENTS, `Comment typed beside the DOI ${C.t}`);
            const andRead = (k, fill) => async (sess) => { // submitted when the wizard lets it, then read as the Manager
                const o = {};
                const D = await K.seed(C, k, au);
                const S = await sess(au, C.ctx); const p = S.page;
                await K.open(S, D.id); await K.goOn(p, 'Contributors'); await K.next(p);
                await fill(p); await S.snap('typed');
                Object.assign(o, await watchRefusal(S, D, {ok: true, later: false, submit: true}));
                const M = await sess(`${C.t}mg`, C.ctx); const m = M.page;
                await m.goto(M.url(`/dashboard/editorial?workflowSubmissionId=${D.id}`)); await idle(m).catch(() => {}); await sleep(1500);
                const wf = m.getByRole('dialog').first();
                o.workflow = flat(await wf.innerText().catch(() => null), 1500);
                await M.snap('manager-workflow', o.workflow ? {workflow: o.workflow} : null);
                const {sql} = require('../../../probe');
                o.kept = sql(app, `select setting_name, setting_value from publication_settings ps join publications q on q.publication_id = ps.publication_id where q.submission_id = ${D.id} and setting_name in ('relationStatus', 'vorDoi', 'licenseUrl') union all select setting_name, setting_value from submission_settings where submission_id = ${D.id} and setting_name = 'commentsForTheEditors'`).split('\n');
                return o;
            };
            cases.doiThenComment = andRead('dtc', async (p) => { await doi(p, BARE); await comment(p); });
            cases.commentThenDoi = andRead('ctd', async (p) => { await comment(p); await doi(p, BARE); });
            cases.licenceThenRelation = andRead('ltr', async (p) => { await licence(p, 'our own licence'); await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check(); });
            cases.doiAddress = accepted('doia', (p) => doi(p, `https://doi.org/${BARE}`));
            cases.licenceAddress = accepted('lica', async (p) => { await licence(p, 'https://example.org/licence'); await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check(); });
        }
        if (isOMP) {
            const role = (u) => async (sess) => { // started on screen, a title typed on "Details", "Continue"
                const S = await sess(`${C.t}${u}`, C.ctx); const p = S.page;
                const o = {start: await K.start(S, `Started by ${u} ${C.t}`)};
                await S.snap('wizard', o.start);
                const D = {id: o.start.id};
                await K.addKeyword(p, 'chapterword');
                await K.typeRich(p, ABSTRACT, `Abstract by ${u} ${C.t}`);
                await K.typeRich(p, TITLE, `Typed on Details by ${u} ${C.t}`);
                Object.assign(o, await watchRefusal(S, D, {ok: true, later: u === 'ca'}));
                await K.open(S, D.id);
                o.fieldsAfter = await readDetails(p);
                await S.snap('fields-after', o.fieldsAfter);
                return o;
            };
            for (const u of ['ca', 'au', 'tr', 've']) cases[`role_${u}`] = role(u);
            cases.chapterOtherSteps = async (sess) => { // a file, a contributor, a comment and a reference of a "Chapter Author" submission
                const S = await sess(`${C.t}ca`, C.ctx); const p = S.page;
                const o = {start: await K.start(S, `Other steps of the chapter author ${C.t}`)};
                await K.next(p);
                let t0 = Date.now();
                await p.locator('.submissionFilesListPanel input[type="file"]').first().setInputFiles({name: 'chapter.txt', mimeType: 'text/plain', buffer: Buffer.from('A chapter.')}).catch((e) => { o.fileError = flat(e.message, 200); });
                await sleep(5000);
                o.file = {sent: S.brief(t0), panel: flat(await p.locator('.submissionFilesListPanel').first().innerText().catch(() => null), 400), ...(await K.controls(p))};
                await S.snap('file', o.file);
                await K.goOn(p, 'Contributors');
                t0 = Date.now();
                o.contributor = await K.addContributor(p, 'Nina', 'Added', `${C.t}nina@mail.test`).catch((e) => ({error: flat(e.message, 200)}));
                Object.assign(o.contributor, {sent: S.brief(t0), ...(await K.controls(p))});
                await S.snap('contributor', o.contributor);
                await K.open(S, o.start.id); await K.goOn(p, ED);
                await K.typeRich(p, COMMENTS, `Comment of the chapter author ${C.t}`);
                Object.assign(o, await watchRefusal(S, {id: o.start.id}, {ok: true, later: false}));
                await K.open(S, o.start.id);
                await K.references(p).fill('A reference of the chapter author.'); await K.references(p).blur();
                t0 = Date.now(); await K.next(p, {settle: false}); await sleep(3000);
                o.reference = {sent: S.brief(t0), ...(await K.controls(p))};
                return o;
            };
            cases.chapterTimer = async (sess) => {
                const S = await sess(`${C.t}ca`, C.ctx); const p = S.page;
                const o = {start: await K.start(S, `Timer of the chapter author ${C.t}`)};
                const typedAt = await K.typeRich(p, TITLE, `Typed and left ${C.t}`);
                Object.assign(o, await watchRefusal(S, {id: o.start.id}, {by: 'timer', ok: false, later: false, typedAt}));
                return o;
            };
            cases.chapterSaveForLater = async (sess) => { // with nothing changed, then with a change
                const S = await sess(`${C.t}ca`, C.ctx); const p = S.page;
                const o = {start: await K.start(S, `Save for later of the chapter author ${C.t}`)};
                const t0 = Date.now();
                await K.footer(p).getByRole('button', {name: 'Save for Later', exact: true}).click(); await sleep(5000);
                o.unchanged = {sent: S.brief(t0), url: rel(p.url()), text: flat(await p.locator('main').first().innerText().catch(() => null), 400), ...(await K.controls(p))};
                await S.snap('save-for-later-unchanged', o.unchanged);
                await K.open(S, o.start.id);
                await K.typeRich(p, TITLE, `Changed before Save for Later ${C.t}`);
                Object.assign(o, await watchRefusal(S, {id: o.start.id}, {by: 'saveForLater', ok: true, later: false}));
                return o;
            };
        }
        return cases;
    });

    // ================================================================== relogin
    await part('relogin', async () => {
        const C = await K.newContext('rl', {categories: [{path: 'cata', title: 'Category A'}, {path: 'catb', title: 'Category B'}], submitWithCategories: true});
        const au = `${C.t}au`;
        const drive = (k, {cat, answer}) => async (sess) => {
            const D = await K.seed(C, k, au);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id); await K.goOn(p, 'Contributors'); await K.next(p);
            if (isOPS) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
            const box = p.getByRole('checkbox', {name: 'Category A', exact: true});
            if (cat) await box.check();
            const comment = `Comment before signing in again ${k} ${C.t}`;
            await K.typeRich(p, COMMENTS, comment);
            const o = {elsewhere: await K.elsewhere(S, au), before: await K.controls(p)};
            await S.snap('typed', o);
            const t0 = await K.next(p, {settle: false});
            await sleep(2500);
            o.at2 = {step: await K.curStep(p), ...(await K.controls(p))};
            await S.snap('refused', o.at2);
            await K.pressOk(K.errorDialog(p)).catch((e) => { o.okError = flat(e.message, 150); }); await sleep(400);
            o.afterOk = await K.controls(p);
            o.over = []; let reopened = 0;
            for (const at of [6, 9, 14, 20, 30, 45, 62, 80, 95]) {
                await until(t0, at);
                const c = await K.controls(p);
                o.over.push({at, footer: c.footer, dialogs: c.dialogs, s4l: [c['Save for Later (header)'], c['Save for Later']], submit: c.Submit, back: c.Back, cancel: c.Cancel, checking: c.checking});
                if (c.dialogs.length) { reopened += 1; if (at < 80) { await K.pressOk(K.errorDialog(p)).catch(() => {}); await sleep(300); } }
            }
            o.dialogReopenedSeen = reopened;
            await S.snap('after-95s', o.over);
            Object.assign(o, {sent: S.brief(t0), footerLog: await K.footerLog(p, t0), errors: S.errorsSince(t0)});
            await p.reload(); await K.loaded(p);
            const d = K.unsaved(p);
            o.reload = {step: await K.curStep(p), unsaved: flat(await d.innerText({timeout: 4000}).catch(() => null), 600)};
            await S.snap('reload', o.reload);
            if (o.reload.unsaved) {
                const y = Date.now();
                await d.getByRole('button', {name: answer, exact: true}).click(); await sleep(6000);
                o.answered = {answer, sent: S.brief(y), ...(await K.controls(p))};
            }
            await K.open(S, D.id);
            await K.goOn(p, 'Contributors'); await K.next(p); await sleep(800);
            o.kept = {comment: await K.richReady(p, COMMENTS), typed: comment, categoryA: await box.isChecked().catch(() => null), unsaved: await K.unsaved(p).isVisible().catch(() => false)};
            await S.snap('kept', o.kept);
            return o;
        };
        return {
            commentYes: drive('cy', {cat: false, answer: 'Yes'}),
            categoryYes: drive('ky', {cat: true, answer: 'Yes'}),
            categoryNo: drive('kn', {cat: true, answer: 'No, discard unsaved changes'}),
        };
    });

    // ================================================================== s4l
    await part('s4l', async () => {
        const C = await K.newContext('sl', {users: (t) => [...K.basicUsers(t), K.user(t, 'se', ['sectionEditor'], 'Sid', 'Subeditor')]});
        const au = `${C.t}au`;
        const people = [{givenName: 'Bea', familyName: 'Second', email: `${C.t}b@mail.test`}, {givenName: 'Cal', familyName: 'Third', email: `${C.t}c3@mail.test`}];
        const mails = async (to, since) => { const m = await app.mail.find({to, contains: C.t, since, timeoutMs: 15_000}).catch(() => null); if (!m) return null; const f = await app.mail.fullMessage(m.ID || m.id).catch(() => null); return {subject: m.Subject || m.subject, to: (m.To || []).map((x) => x.Address), text: flat(f && (f.Text || f.text), 900), links: [...new Set((((f && (f.HTML || f.html)) || '').match(/href=['"][^'"]+/g) || []).map((x) => x.slice(6)))]}; };
        const adminMail = async () => { const {sql} = require('../../../probe'); return sql(app, "select email from users where username = 'admin'").trim(); };
        const out = {};
        out.author = async (sess) => { // title typed, the button pressed at once; both buttons on every step
            const D = await K.seed(C, 'author', au);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const o = {buttons: []};
            for (let i = 0; i < 6; i++) {
                const c = await K.controls(p);
                o.buttons.push([await K.curStep(p), c['Save for Later (header)'], c['Save for Later']].join(' | '));
                if ((await K.curStep(p)) === 'Contributors') break;
                await K.next(p);
            }
            await K.railTo(p, 'Details');
            await K.typeRich(p, TITLE, `Named at once ${C.t}`);
            const since = new Date(Date.now() - 1000);
            o.footerButton = await K.savedForLater(S, 'footer', 'footer');
            o.mail = await mails(`${au}@mail.test`, since);
            await p.reload(); await idle(p).catch(() => {});
            o.savedReload = {url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText())};
            await p.locator('main').first().locator('a').first().click(); await K.loaded(p);
            o.linkOpens = {url: rel(p.url()), step: await K.curStep(p), title: await K.richReady(p, TITLE)};
            o.headerButton = await K.savedForLater(S, 'header', 'header');
            return o;
        };
        out.contributors = async (sess) => { // the link's label with three contributors, and with none
            const S = await sess(au, C.ctx); const p = S.page;
            const D = await K.seed(C, 'many', au);
            const o = {};
            for (const [k, x] of [['two', people[0]], ['three', people[1]]]) {
                await K.open(S, D.id); await K.goOn(p, 'Contributors');
                o[`${k}Added`] = await K.addContributor(p, x.givenName, x.familyName, x.email);
                o[k] = await K.savedForLater(S, 'footer', k);
            }
            await K.open(S, D.id); await K.goOn(p, 'Contributors');
            o.none = {deleted: []};
            for (let i = 0; i < 4 && (await p.locator('.pkpStep:not([hidden]) .listPanel__item').count()); i++) {
                await p.locator('.pkpStep:not([hidden]) .listPanel__item').last().getByRole('button', {name: /Delete/}).click(); await sleep(700);
                const d = p.getByRole('dialog').last();
                o.none.deleted.push(flat(await d.innerText().catch(() => null), 200));
                await d.getByRole('button', {name: /^(Delete Contributor|Delete|OK|Yes)$/}).first().click(); await idle(p).catch(() => {}); await sleep(900);
            }
            o.none.saved = await K.savedForLater(S, 'header', 'none');
            return o;
        };
        const byOther = (who) => async (sess) => { // someone else saves the author's draft for later
            const participants = who === 'se' ? [{username: `${C.t}se`, role: 'sectionEditor'}] : [];
            const D = await K.seed(C, `by${who}`, au, {participants});
            const username = who === 'admin' ? 'admin' : `${C.t}${who}`;
            const S = await sess(username, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const o = {controls: await K.controls(p)};
            await K.next(p);
            const since = new Date(Date.now() - 1000);
            const to = who === 'admin' ? await adminMail() : `${username}@mail.test`;
            o.saved = await K.savedForLater(S, 'header', 'other');
            o.presser = {to, mail: await mails(to, since)};
            await sleep(3000);
            o.authorMails = await app.mail.count({to: `${au}@mail.test`, contains: D.title, since}).catch((e) => flat(e.message, 200));
            const A = await sess(au, C.ctx);
            await K.open(A, D.id);
            o.authorReopensAt = await K.curStep(A.page);
            return o;
        };
        out.manager = byOther('mg');
        out.admin = byOther('admin');
        out.assignedEditor = byOther('se');
        return out;
    });

    // ================================================================== change
    await part('change', async () => {
        const two = isOPS ? [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 5, policy: '<p>Policy of the first section.</p>'}, {abbrev: 'NOT', title: 'Notes', path: 'notes', abstractsNotRequired: true}]
            : [{abbrev: 'ART', title: 'Articles', wordCount: 5, policy: '<p>Policy of the first section.</p>'}, {abbrev: 'NOT', title: 'Notes', abstractsNotRequired: true}];
        const FR = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
        const users = (t) => [K.user(t, 'au', ['author'], 'Ada', 'Author', {affiliation: `Typed University ${t}`}), K.user(t, 'mg', ['manager'], 'Mona', 'Manager')];
        const ctx = {one: await K.newContext('c1', {users}), langs: await K.newContext('c2', {users, context: FR, metadata: {keywords: 'require'}})};
        if (!isOMP) { ctx.sections = await K.newContext('c3', {users, sections: two}); ctx.both = await K.newContext('c4', {users, sections: two, context: FR}); }
        const panel = (p) => p.locator('[data-cy="active-modal"]').filter({hasText: 'Change Submission Settings'}).last();
        const openPanel = async (S, name) => {
            const p = S.page;
            await p.locator('#submission-configuration').getByRole('button', {name: 'Change'}).click();
            const d = panel(p);
            await d.getByRole('button', {name: 'Save', exact: true}).waitFor({timeout: T}); await sleep(600);
            const o = {text: flat(await d.innerText(), 900), radios: await d.getByRole('radio').evaluateAll((els) => els.map((e) => `${e.name}: ${(e.closest('label') || e.parentElement).innerText.trim()}${e.checked ? '*' : ''}`)), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 60))};
            await S.snap(name, o);
            return {d, o};
        };
        const save = async (S, d) => {
            const p = S.page; const t0 = Date.now();
            const before = await K.loadedAt(p);
            await d.getByRole('button', {name: 'Save', exact: true}).click();
            for (let i = 0; i < 60; i++) { await sleep(250); const l = await K.loadedAt(p).catch(() => before); if (l !== before) break; }
            await K.loaded(p);
            return {sent: S.brief(t0), reloaded: (await K.loadedAt(p)) !== before, url: rel(p.url()), step: await K.curStep(p), line: await K.configuration(p)};
        };
        const abstractRule = async (p) => ({label: flat(await p.locator('.pkpFormField').filter({has: p.locator(`#${ABSTRACT}_ifr, [id^="titleAbstract-abstract-control"]`)}).first().innerText().catch(() => null), 200)});
        const review = async (p) => p.evaluate(() => {
            const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
            return {banner: fold((document.querySelector('.submissionWizard__review_errors') || {}).innerText), panels: [...document.querySelectorAll('.submissionWizard__reviewPanel')].map((x) => fold(x.innerText).slice(0, 700))};
        });
        const cases = {};
        cases.line = async (sess) => { // the line and the control, per context, as Author and Manager
            const o = {};
            for (const [k, C] of Object.entries(ctx)) for (const u of ['au', 'mg']) {
                const D = await K.seed(C, `line${u}`, `${C.t}au`);
                const S = await sess(`${C.t}${u}`, C.ctx);
                await K.open(S, D.id);
                o[`${k}-${u}`] = {line: await K.configuration(S.page), everywhere: await S.page.getByRole('button', {name: 'Change', exact: true}).count()};
                await S.snap(`${k}-${u}`, o[`${k}-${u}`]);
                if (o[`${k}-${u}`].line) { const {o: r, d} = await openPanel(S, `${k}-${u}-panel`); o[`${k}-${u}`].panel = r; await d.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); }
                await S.close();
            }
            return o;
        };
        if (!isOMP) cases.section = async (sess) => { // a section that asks no abstract, and back; an unsaved title typed first
            const C = ctx.sections;
            const D = await K.seed(C, 'sec', `${C.t}au`, {abstract: 'One two three four five six seven eight.'});
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const o = {before: {line: await K.configuration(p), abstract: await abstractRule(p)}};
            await K.goOn(p, 'Review'); await sleep(1500); o.before.review = await review(p);
            const {d, o: r} = await openPanel(S, 'panel'); o.panel = r;
            await d.getByRole('radio', {name: 'Notes', exact: true}).check(); await sleep(300);
            o.policyAfterPick = flat(await d.innerText(), 700);
            o.saved = await save(S, d);
            await S.snap('saved', o.saved);
            await K.railTo(p, 'Details').catch(() => {});
            o.after = {abstract: await abstractRule(p)};
            await K.goOn(p, 'Review'); await sleep(1500); o.after.review = await review(p);
            await S.snap('review-after', o.after);
            return o;
        };
        const target = isOMP ? 'Edited Volume' : isOJS || isOPS ? 'Notes' : null;
        cases.unsavedText = async (sess) => { // a title typed on "Details", then "Change" at once and "Save"
            const C = isOMP ? ctx.one : ctx.sections;
            const D = await K.seed(C, 'uns', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const f = await K.typeRich(p, TITLE, `Typed before Change ${C.t}`);
            const o = {typed: await K.rich(p, TITLE)};
            const {d} = await openPanel(S, 'panel');
            await d.getByRole('radio', {name: new RegExp(target)}).check();
            o.saved = await save(S, d);
            o.sent = S.brief(f);
            o.after = {unsaved: await K.unsaved(p).isVisible().catch(() => false), title: await K.richReady(p, TITLE), named: await K.named(p), browserDialogs: S.dialogs.length};
            await S.snap('after-change', o);
            o.reopened = await readTitle(S, D.id, 'unsaved');
            return o;
        };
        cases.closePanel = async (sess) => { // another choice made in the panel, then closed without "Save"; opened again; Escape
            const C = isOMP ? ctx.one : ctx.sections;
            const D = await K.seed(C, 'clo', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const t0 = Date.now();
            let {d, o: r} = await openPanel(S, 'panel');
            const o = {first: r};
            await d.getByRole('radio', {name: new RegExp(target)}).check();
            await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500);
            o.closed = {browserDialogs: S.dialogs.slice(), windows: (await K.controls(p)).dialogs, line: await K.configuration(p), sent: S.brief(t0)};
            await S.snap('closed-unsaved', o.closed);
            ({d, o: r} = await openPanel(S, 'panel-again'));
            o.again = r;
            o.savedUnchanged = await save(S, d);
            return o;
        };
        cases.fromReview = async (sess) => { // "Change" pressed on a later step: where the reload lands
            const C = isOMP ? ctx.one : ctx.sections;
            const D = await K.seed(C, 'rev', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            await K.open(S, D.id); await K.goOn(p, ED);
            const {d} = await openPanel(S, 'panel');
            await d.getByRole('radio', {name: new RegExp(target)}).check();
            const o = {saved: await save(S, d)};
            await S.snap('landed', o);
            if (isOMP) { o.line = await K.configuration(p); const again = await openPanel(S, 'panel-back'); await again.d.getByRole('radio', {name: /^Monograph/}).check(); o.back = await save(S, again.d); }
            return o;
        };
        cases.refused = async (sess) => { // signed in afresh elsewhere, then the panel's "Save"
            const C = isOMP ? ctx.one : ctx.sections;
            const D = await K.seed(C, 'ref', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const {d} = await openPanel(S, 'panel');
            await d.getByRole('radio', {name: new RegExp(target)}).check();
            const o = {elsewhere: await K.elsewhere(S, `${C.t}au`)};
            const t0 = Date.now();
            await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(4000);
            Object.assign(o, {sent: S.brief(t0), ...(await K.controls(p)), url: rel(p.url())});
            await S.snap('refused', o);
            await K.pressOk(p.getByRole('dialog').last()); await sleep(6000);
            const save = d.getByRole('button', {name: 'Save', exact: true});
            o.afterOk = {panelOpen: await d.isVisible().catch(() => null), saveEnabled: await save.isEnabled({timeout: 2000}).catch(() => null), saving: await d.getByText('Saving', {exact: true}).isVisible().catch(() => null), radios: await d.getByRole('radio').evaluateAll((els) => els.map((e) => [e.checked, e.disabled]))};
            await S.snap('refused-after-ok', o.afterOk);
            await d.getByRole('button', {name: 'Close', exact: true}).click().catch(() => {}); await sleep(1500);
            o.closed = {panelOpen: await d.isVisible().catch(() => null), line: await K.configuration(p), ...(await K.controls(p))};
            const again = await openPanel(S, 'refused-panel-again');
            o.again = {radios: again.o.radios, saveEnabled: await again.d.getByRole('button', {name: 'Save', exact: true}).isEnabled({timeout: 2000}).catch(() => null), saving: await again.d.getByText('Saving', {exact: true}).isVisible().catch(() => null)};
            await p.goto(S.wizard(D.id)); await p.reload(); await K.loaded(p);
            o.afterReload = {line: await K.configuration(p), unsaved: await K.unsaved(p).isVisible().catch(() => false)};
            return o;
        };
        cases.language = async (sess) => { // to French: what is sent, what "Review" asks, the contributor's "Edit"
            const C = ctx.langs;
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            const o = {start: await K.start(S, `Language ${C.t}`)};
            const {d, o: r} = await openPanel(S, 'panel'); o.panel = r;
            await d.getByRole('radio', {name: /French|Fran/}).check();
            o.saved = await save(S, d);
            await K.goOn(p, 'Review'); await sleep(2000);
            o.review = {...(await review(p)), controls: await K.controls(p)};
            await S.snap('review-french', o.review);
            await K.railTo(p, 'Contributors');
            const openEdit = async () => { await p.locator('.pkpStep:not([hidden]) .listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); const w1 = p.getByRole('dialog', {name: 'Edit', exact: true}); await w1.locator('#contributor-affiliations').waitFor({timeout: T}); await idle(p); await sleep(700); return w1; };
            const saveEdit = async (w1) => { const country = w1.locator('select[name="country"]'); if (!(await country.inputValue())) await country.selectOption({label: 'Canada'}); const t0 = Date.now(); await w1.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await idle(p).catch(() => {}); const still = await w1.isVisible().catch(() => false); return {sent: S.since(t0, 100).map((x) => `${x.op} ${x.url} → ${x.status} ${x.body || ''}`), stillOpen: still, text: still ? flat(await w1.locator('#contributor-affiliations').innerText(), 400) : null, foot: still ? flat(await w1.locator('.pkpFormPage__footer, .pkpForm__footer').first().innerText().catch(() => null), 300) : null}; };
            let e = await openEdit();
            await e.locator('input[name="givenName-fr_CA"]').fill('Adèle');
            o.givenAlone = await saveEdit(e);
            await S.snap('given-name-alone', o.givenAlone);
            if (o.givenAlone.stillOpen) {
                await e.locator('#contributor-affiliations').getByText(/languages? completed/).first().click(); await sleep(500);
                await e.locator('#contributor-affiliations .pkpFormField--text').filter({hasText: /French/}).locator('input').first().fill('Université saisie'); await sleep(400);
                o.bothTyped = await saveEdit(e);
                await S.snap('both-typed', o.bothTyped);
            }
            return o;
        };
        return cases;
    });

    // ================================================================== retired
    await part('retired', async () => {
        const ITEMS = ['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'citations', 'dataAvailability'];
        const C = await K.newContext('re', {metadata: Object.fromEntries(ITEMS.map((i) => [i, 'require']))});
        return {
            summary: async (sess) => {
                const M = await sess(`${C.t}mg`, C.ctx); const m = M.page;
                await m.goto(M.url('/management/settings/workflow#submission/metadata')); await idle(m);
                await m.locator('[id="metadata"] form').first().waitFor({timeout: T});
                const text = await m.locator('[id="metadata"] form').first().innerText();
                const o = {settingsNameIt: /plain language/i.test(text), items: (await m.locator('[id="metadata"] form legend').allInnerTexts()).map((x) => flat(x, 60))};
                await M.snap('metadata-settings', o);
                const D = await K.seed(C, 're', `${C.t}au`);
                const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
                await K.open(S, D.id);
                o.steps = [];
                for (let i = 0; i < 6; i++) {
                    const step = await K.curStep(p);
                    const main = await p.locator('main').first().innerText();
                    o.steps.push({step, namesIt: /plain language/i.test(main), labels: await p.locator('.pkpStep:not([hidden]) .pkpFormFieldLabel, .pkpStep:not([hidden]) legend').allInnerTexts().then((l) => l.map((x) => flat(x, 60)))});
                    await S.snap(step.toLowerCase().replace(/\W+/g, '-'));
                    if (step === 'Review') break;
                    if (step === 'Details') { // another field's save goes through
                        const t0 = await K.typeRich(p, TITLE, `Only the title changed ${C.t}`);
                        await K.next(p); await sleep(1500);
                        o.titleSave = S.brief(t0);
                    } else { if (isOPS && step === ED) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check(); await K.next(p); }
                }
                return o;
            },
        };
    });
    note(`k3.js ran parts ${PARTS.join(',')}${CASES ? ` (cases ${CASES.join(',')})` : ''} (${process.env.PROBE_RUN || 'r1'})`);
});
