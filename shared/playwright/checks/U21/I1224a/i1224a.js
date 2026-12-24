// U21 claim check, housekeeping chunk I1224a (2026-12-24): six rows of incidentals.md first driven on 3.5, on `main`.
// Rules 9 to 9d, 11, 14, 14a, 16; register A6 A15 A19 A27 A28 A34 A35 OPS3. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=r1, then r2):
//   PROBE_FEATURE=U21 PROBE_AGENT=ccI1224a PROBE_RUN=r1 PART=offline bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U21/I1224a/i1224a.js        (omp, ops; r2)
// PART (comma list, default all); the cases of a part run several at once, POOL browsers (default 6; 4 in submit.js):
//   timer     Rule 9, A15: when a change is sent, an untouched step, the ways between steps, the ways out, early and late (about 9 minutes)
//   offline   Rule 9a, row 1: the browser taken offline and back; "Unsaved Changes" answered "Yes", "No", by Escape and by a press beside
//             it, as Author and as Manager; nothing unsaved; "Submit" and "Save for Later" while offline
//   resend    A28, row 3: a reload while a resend is on its way (after a lost connection, after a refusal) and one between two resends
//   refuse    Rules 9b, 9c, A19, row 4: a summary over the limit (OJS, OPS), a bare DOI and licence words (OPS), a "Chapter Author" (OMP), a
//             400 answered by a route on the three apps (fault injection: the server never sees that save), alone and with another
//             box of the step changed, by "Continue", the timer and "Save for Later"; signed out in another tab
//   relogin   Rule 9d, A27: signed out and in again in another tab, with and without a ticked category
//   change    Rule 11, row 2: "Change" with unsaved text, the panel closed without "Save", "Save" after signing in again elsewhere
//   secondtab, disabled, cancel   in submit.js beside this file, required from here: Rules 14, 14a, 16, A6, A34, A35, OPS3 (rows 5 and 6)
// CASES=<case,…> runs those cases of one part and records facts-<part>-<first case>.
// Every part seeds its own scratch contexts (tag prefix u21ia). Files beside this one: submit.js (parts), lib.js and lib-submit.js (helpers).
// No other script's output is read. Outputs: .reports/U21/ccI1224a/facts-<part>-<run>-<app>.json and <part>-<case>-<nn>-<name>-<run>-<app>.
// Grown from the 3.5 check (lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/K3/k3.js). Run on demand, never in CI.
const {forEachApp, record, loc, note, idle, sql, signIn} = require('../../../probe');
const {kit, T, sleep, flat, rel, RELATION_NONE, RELATION_PUBLISHED, TITLE, ABSTRACT, COMMENTS} = require('./lib.js');
const submitParts = require('./submit.js');

const ALL = ['timer', 'offline', 'resend', 'refuse', 'relogin', 'change', 'secondtab', 'disabled', 'cancel'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const CASES = process.env.CASES ? process.env.CASES.split(',') : null;
const POOL = Number(process.env.POOL || 6);
const PUB_WRITE = /\/api\/v1\/submissions\/\d+\/publications\/\d+$/;
const SUMMARY = 'titleAbstract-plainLanguageSummary-control-en';

forEachApp(async (app) => {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED} = K;
    const log = (...a) => console.log(`[i1224a ${process.env.PROBE_RUN} ${app.name}]`, ...a);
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
            await p.goto(S.wizard(D.id)); await K.loaded(p); await K.toDetails(p); // no blank page between, so that Back leads to the list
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
                await p.goto(S.wizard(D.id)); await K.loaded(p); await K.toDetails(p);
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
                for (let i = 0; i < 2; i++) await K.next(p);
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
        const putAway = (k, how, {who = au, end = 'saveForLater'} = {}) => async (sess) => { // the dialog put away with neither button, then the wizard used as usual
                const S = await sess(who, C.ctx);
                const o = await leftOffline(S, k); const p = S.page;
                await how(p); await sleep(1500);
                o.stillOpen = await K.unsaved(p).isVisible().catch(() => false);
                o.title = await K.rich(p, TITLE);
                if (!o.stillOpen) {
                    await S.snap('after-escape', o);
                    await K.toDetails(p);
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
                    if (end === 'submit') {
                        await K.footer(p).getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(800);
                        await p.getByRole('dialog').last().getByRole('button', {name: 'Submit', exact: true}).click();
                        o.submitted = {complete: await p.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: T}).then(() => true).catch(() => false), sent: S.brief(l0),
                            title: sql(app, `select setting_value from publication_settings ps join publications q on q.publication_id = ps.publication_id where q.submission_id = ${o.D.id} and setting_name = 'title'`).trim()};
                        await S.snap('escape-then-submit', o.submitted);
                        await p.goto('about:blank'); await p.goto(S.url(`/dashboard/mySubmissions?workflowSubmissionId=${o.D.id}`)); await idle(p).catch(() => {}); await sleep(1200);
                        o.submitted.workflow = flat(await p.getByRole('dialog').first().innerText().catch(() => null), 300);
                        await S.snap('escape-then-submit-workflow');
                        return o;
                    }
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
                await K.backTo(p, 'Contributors', {settle: false}); o.backWorks = await K.curStep(p);
                await K.next(p, {settle: false}); await sleep(1500);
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
            escapeSubmit: putAway('esu', (p) => p.keyboard.press('Escape'), {end: 'submit'}),
            escapeManager: putAway('esm', (p) => p.keyboard.press('Escape'), {who: `${C.t}mg`}),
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
            if (o.second.unsaved) { // kept: "Yes", then a further load
                await K.unsaved(p).getByRole('button', {name: 'Yes', exact: true}).click(); await sleep(6000);
                await K.open(S, D.id);
                o.afterYes = {unsaved: await K.unsaved(p).isVisible().catch(() => false), title: await K.richReady(p, TITLE)};
            }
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
        // a second refused form opens the dialog again after "OK"
        for (let i = 0; i < 3 && (await p.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).count()); i++) { await K.pressOk(p.getByRole('dialog').last()).catch(() => {}); await sleep(500); }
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
        const C = await K.newContext('rf', {metadata: {plainLanguageSummary: 'request'}, sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles', path: isOPS ? 'preprints' : undefined, wordCount: 5}].map((s) => JSON.parse(JSON.stringify(s))),
            users: (t) => [...K.basicUsers(t), ...(isOMP ? [K.user(t, 'ca', ['chapterAuthor'], 'Cara', 'Chapter'), K.user(t, 'tr', ['translator'], 'Tara', 'Translator'), K.user(t, 've', ['volumeEditor'], 'Vera', 'Volume')] : [])]});
        const au = `${C.t}au`;
        const SHORT = {abstract: 'One two three.'}; // inside the section's five words, so that "Review" finds nothing
        const cases = {};
        const inject = (S, status) => { let used = false; return S.page.route((u) => PUB_WRITE.test(u.pathname), async (route) => {
            if (used || route.request().method() !== 'POST') return route.continue();
            used = true;
            return route.fulfill({status, contentType: 'application/json', body: JSON.stringify(status === 400 ? {title: {en: ['Injected refusal, U21 I1224a']}} : {error: 'Injected failure, U21 I1224a'})});
        }); };
        const injected = (k, opts, status = 400) => async (sess) => {
            const D = await K.seed(C, k, au, SHORT);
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
            if (o.submitted) return o; // no steps left to read; "Review" was read before the submit
            await K.open(S, D.id);
            o.fieldsAfter = await readDetails(p);
            await S.snap('fields-after', o.fieldsAfter);
            return o;
        };
        cases.injected = injected('inj', {ok: true, later: true});
        cases.injectedNoOk = injected('injn', {ok: false, later: false});
        cases.injectedTwoForms = injected('inj2', {ok: true, later: false, refs: true, submit: !isOPS}); // the references box is a form of its own, waiting behind the refused one
        cases.injected500 = injected('inj5', {ok: true, later: false}, 500); // Rule 9a's "server itself fails"
        // submitted when the wizard lets it, then read as the Manager
        const andRead = (k, fill, opts = {}) => async (sess) => {
            const o = {};
            const D = await K.seed(C, k, au, SHORT);
            const S = await sess(au, C.ctx); const p = S.page;
            await K.open(S, D.id);
            await fill(p); const typedAt = Date.now(); await S.snap('typed');
            Object.assign(o, await watchRefusal(S, D, {ok: true, later: false, submit: true, typedAt, ...opts}));
            if (!o.submitted) { await K.open(S, D.id); o.fieldsAfter = await K.controls(p); await S.snap('fields-after'); }
            const M = await sess(`${C.t}mg`, C.ctx); const m = M.page;
            await m.goto(M.url(`/dashboard/editorial?workflowSubmissionId=${D.id}`)); await idle(m).catch(() => {}); await sleep(1500);
            o.workflow = flat(await m.getByRole('dialog').first().innerText().catch(() => null), 900);
            await M.snap('manager-workflow');
            o.kept = sql(app, `select setting_name, setting_value from publication_settings ps join publications q on q.publication_id = ps.publication_id where q.submission_id = ${D.id} and setting_name in ('relationStatus', 'vorDoi', 'licenseUrl', 'plainLanguageSummary') union all select setting_name, setting_value from submission_settings where submission_id = ${D.id} and setting_name = 'commentsForTheEditors' union all select 'citation', raw_citation from citations c join publications q on q.publication_id = c.publication_id where q.submission_id = ${D.id} union all select 'progress', submission_progress from submissions where submission_id = ${D.id}`).split('\n');
            return o;
        };
        if (!isOMP) {
            const summary = (p) => K.typeRich(p, SUMMARY, `This summary runs past the limit of five words ${C.t}`);
            const refs = async (p) => { await K.references(p).fill(`A reference typed beside the summary ${C.t}`); await K.references(p).blur(); };
            cases.summary = andRead('sum', summary, {later: true, submit: false});
            cases.summaryThenRefs = andRead('str', async (p) => { await summary(p); await refs(p); });
            cases.refsThenSummary = andRead('rts', async (p) => { await refs(p); await summary(p); });
            cases.summaryTimer = andRead('sut', summary, {by: 'timer', ok: false, submit: false});
            cases.summarySaveForLater = andRead('sus', summary, {by: 'saveForLater', submit: false});
        }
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
            cases.doiThenComment = andRead('dtc', async (p) => { await K.goOn(p, 'Contributors'); await K.next(p); await doi(p, BARE); await comment(p); });
            cases.commentThenDoi = andRead('ctd', async (p) => { await K.goOn(p, 'Contributors'); await K.next(p); await comment(p); await doi(p, BARE); });
            cases.licenceThenRelation = andRead('ltr', async (p) => { await K.goOn(p, 'Contributors'); await K.next(p); await licence(p, 'our own licence'); await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check(); });
            cases.doiAddress = accepted('doia', (p) => doi(p, `https://doi.org/${BARE}`));
            cases.licenceAddress = accepted('lica', async (p) => { await licence(p, 'https://example.org/licence'); await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check(); });
        }
        if (isOMP) {
            const role = (u, {refs = false} = {}) => async (sess) => { // started on screen, a title typed on "Details", "Continue"
                const S = await sess(`${C.t}${u}`, C.ctx); const p = S.page;
                const o = {start: await K.start(S, `Started by ${u} ${C.t}`)};
                await S.snap('wizard', o.start);
                const D = {id: o.start.id};
                await K.toDetails(p);
                await K.addKeyword(p, 'chapterword');
                await K.typeRich(p, ABSTRACT, `Abstract by ${u} ${C.t}`);
                await K.typeRich(p, TITLE, `Typed on Details by ${u} ${C.t}`);
                if (refs) { await K.references(p).fill(`Reference typed with the title ${C.t}`); await K.references(p).blur(); }
                Object.assign(o, await watchRefusal(S, D, {ok: true, later: u === 'ca' && !refs}));
                await K.open(S, D.id);
                o.fieldsAfter = await readDetails(p);
                await S.snap('fields-after', o.fieldsAfter);
                return o;
            };
            for (const u of ['ca', 'au']) cases[`role_${u}`] = role(u);
            cases.chapterTwoForms = role('ca', {refs: true}); // both forms of the step refused
            cases.chapterOtherSteps = async (sess) => { // a file, a contributor, a comment and a reference of a "Chapter Author" submission
                const S = await sess(`${C.t}ca`, C.ctx); const p = S.page;
                const o = {start: await K.start(S, `Other steps of the chapter author ${C.t}`)};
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
                await K.toDetails(p);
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
            if (cat) { // `main` picks categories in a window of their own
                await p.getByRole('button', {name: 'Select Categories', exact: true}).click();
                const win = p.getByRole('dialog', {name: 'Select Categories'}).last(); await win.waitFor(); await sleep(800);
                await win.locator('tbody tr').filter({has: p.locator('label').filter({hasText: /^\s*Category A\s*$/})}).locator('input[type=checkbox]').check();
                await win.getByRole('button', {name: 'Save', exact: true}).click(); await win.waitFor({state: 'hidden'}); await sleep(500);
            }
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
            o.kept = {comment: await K.richReady(p, COMMENTS), typed: comment, categories: flat(await p.locator('.pkpFormField').filter({has: p.getByRole('button', {name: 'Select Categories', exact: true})}).innerText({timeout: 2000}).catch(() => null), 200), unsaved: await K.unsaved(p).isVisible().catch(() => false)};
            await S.snap('kept', o.kept);
            return o;
        };
        return {
            commentYes: drive('cy', {cat: false, answer: 'Yes'}),
            categoryYes: drive('ky', {cat: true, answer: 'Yes'}),
            categoryNo: drive('kn', {cat: true, answer: 'No, discard unsaved changes'}),
        };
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
        const cases = {};
        const target = isOMP ? 'Edited Volume' : 'Notes';
        const unsavedText = (who, C, choice) => async (sess) => { // a title typed on "Details", then "Change" at once and "Save"
            const D = await K.seed(C, `uns${who}`, `${C.t}au`);
            const S = await sess(`${C.t}${who}`, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const f = await K.typeRich(p, TITLE, `Typed before Change ${C.t}`);
            const o = {typed: await K.rich(p, TITLE)};
            const {d} = await openPanel(S, 'panel');
            await d.getByRole('radio', {name: choice}).check();
            o.saved = await save(S, d);
            o.sent = S.brief(f);
            o.after = {unsaved: await K.unsaved(p).isVisible().catch(() => false), title: await K.richReady(p, TITLE), named: await K.named(p), browserDialogs: S.dialogs.length};
            await S.snap('after-change', o);
            o.reopened = await readTitle(S, D.id, 'unsaved');
            return o;
        };
        cases.unsavedText = unsavedText('au', isOMP ? ctx.one : ctx.sections, new RegExp(target));
        cases.unsavedTextManager = unsavedText('mg', isOMP ? ctx.one : ctx.sections, new RegExp(target));
        cases.unsavedTextLanguage = unsavedText('au', ctx.langs, /French|Fran/); // a language in place of a section or type
        const closePanel = (k, how) => async (sess) => { // text typed, another choice made in the panel, then closed without "Save"; opened again; "Save"
            const C = isOMP ? ctx.one : ctx.sections;
            const D = await K.seed(C, k, `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx); const p = S.page;
            await K.open(S, D.id);
            const t0 = await K.typeRich(p, TITLE, `Typed before closing ${C.t}`);
            let {d, o: r} = await openPanel(S, 'panel');
            const o = {first: r};
            await d.getByRole('radio', {name: new RegExp(target)}).check();
            await how(p, d); await sleep(1500);
            o.closed = {title: await K.rich(p, TITLE), browserDialogs: S.dialogs.slice(), windows: (await K.controls(p)).dialogs, line: await K.configuration(p), sent: S.brief(t0)};
            await S.snap('closed-unsaved', o.closed);
            ({d, o: r} = await openPanel(S, 'panel-again'));
            o.again = r;
            o.savedUnchanged = await save(S, d);
            await S.snap('saved-unchanged', o.savedUnchanged);
            return o;
        };
        cases.closePanel = closePanel('clo', (p, d) => d.getByRole('button', {name: 'Close', exact: true}).first().click());
        cases.closePanelEscape = closePanel('cle', (p) => p.keyboard.press('Escape'));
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
            o.afterOk = {panelOpen: await d.getByRole('heading', {name: 'Change Submission Settings'}).isVisible().catch(() => null), saveEnabled: await save.isEnabled({timeout: 2000}).catch(() => null), saving: await d.getByText('Saving', {exact: true}).isVisible().catch(() => null), radios: await d.getByRole('radio').evaluateAll((els) => els.map((e) => [e.checked, e.disabled]))};
            await S.snap('refused-after-ok', o.afterOk);
            await d.getByRole('button', {name: 'Close', exact: true}).click().catch(() => {}); await sleep(1500);
            o.closed = {panelOpen: await d.getByRole('heading', {name: 'Change Submission Settings'}).isVisible().catch(() => null), line: await K.configuration(p), ...(await K.controls(p))};
            const again = await openPanel(S, 'refused-panel-again');
            o.again = {radios: again.o.radios, saveEnabled: await again.d.getByRole('button', {name: 'Save', exact: true}).isEnabled({timeout: 2000}).catch(() => null), saving: await again.d.getByText('Saving', {exact: true}).isVisible().catch(() => null)};
            await p.goto(S.wizard(D.id)); await p.reload(); await K.loaded(p);
            o.afterReload = {line: await K.configuration(p), unsaved: await K.unsaved(p).isVisible().catch(() => false)};
            return o;
        };
        return cases;
    });

    await submitParts(app, {PARTS, CASES});
});
