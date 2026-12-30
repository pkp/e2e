// U45 on stable-3_5_0, claim check, chunk K2: when DOIs are made, issues, versions, declines, what readers see, the Activity Log.
// Spec: lines/stable-3_5_0/docs/specs/U45-dois.md, Rules 5, 8 to 13, 43, 43a, the Side effects from "Statuses change on
// other features' actions", the rest of Cross-feature; open questions v6, v8, v9, v17, v20; register A10, A23, OJS1;
// retired A17, A25, A26, A27, OJS7, OPS4.
//
// lib.js beside this file holds the helpers and is never run alone. One PART per call; every part seeds its own scratch
// contexts (tag prefix u45k2), so a second PROBE_RUN is a fresh drive.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U45-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/K2/k2.js
//   stage     Rule 5 "Upon reaching the copyediting (production) stage" (v8): a draft submitted in the wizard, the decisions,
//             a galley or format added after, the publish, "Create New Version", a galley added to version 2
//   back      Rule 5's last paragraph; A25 to A27: "Cancel Copyediting", "Decline Submission", "Revert Decline"
//   moments   Rule 5 "Upon publication", "Never", no prefix, a kind unticked, "DOIs" unticked; scheduling
//   issues    Rule 8, OJS1 (ojs): "Create Issue", "Publish Issue" under the three settings, typed, assigned, unticked, statuses
//   unique    Rule 9: a DOI another item, issue, galley or context carries; two works with one made DOI
//   versions  Rules 11, 12, A10, v6, v9, v17 (a preprint server once under "No", once under "Yes": VERSIONING=no|yes; default both)
//   switch    Rule 13, A17, OPS4 (ops): "No" to "Yes" and back
//   readers   Rules 10, 43 (v17): the reader's page, its head tags, the OAI records; "DOIs" and the kind unticked
//   chars     Rule 43a: %, <, ", ', & in made DOIs
//   agency    the Cross-feature line on the publish window (Rule 39; ojs, ops): Crossref chosen, ISSN, publisher and DOI missing
//   log       Side effects (v20, A23): the Activity Log, mail and notifications of every DOI action (ops under "Yes" and "No")
// The script takes the app's shared lock itself and gives it up between screens (HOLD), so it runs without bin/app-lock.sh.
// No assertions: `k2-<part>` holds the facts, one screen() snapshot per screen beside them. Database reads (db) are evidence only.
const {forEachApp} = require('../../../probe');
const kit = require('./lib.js');
const PART = process.env.PART || '';

forEachApp(async (app) => {
    const K = await kit(app, PART);
    const {isOJS, isOMP, isOPS, WORK, TO_COPY, TO_PROD, LIVE, files, FUTURE, FUTURE2, ISSUE1, issueLabel, step, world, sub, id, look, as, assign, type, publish, unpublish, newVersion, decide, addFile, setDate, reader, history, gain, db, q} = K;
    const mine = (C, x) => `10.1234/${C.path}.${x}`;
    const SKIP = 'Accept and Skip Review';
    const FILE = isOMP ? 'Format / PDF' : 'PDF';

    const PARTS = {
        async stage() {
            const C = await world('st', {doiCreationTime: 'copyediting'});
            await sub(C, 'Draft', {submitted: false, ...(isOMP ? {files: [{file: 'article.pdf', genre: 'Book Manuscript'}]} : isOPS ? files : {})});
            await sub(C, 'Walk', {...(isOPS ? {submitted: false} : {}), ...files});
            if (!isOPS) { await sub(C, 'Reviewed', {decisions: ['sendExternalReview'], participants: [{username: `${C.path}se`, role: 'sectionEditor'}]}); await sub(C, 'Cleared', {...TO_COPY, ...files}); }
            await as(C);
            await step('s0-before', async () => ({draft: await look(C, 'Draft', 's0'), walk: await look(C, 'Walk')}));
            await step('s1-submitted', async () => ({d: await K.submitDraft(C, 'Draft', 's1-submitted'), row: await look(C, 'Draft', 's1'), log: await history(C, 'Draft', 's1-log')}));
            if (isOPS) await step('s2-walk-submitted', async () => ({d: await K.submitDraft(C, 'Walk', 's2-submitted'), row: await look(C, 'Walk', 's2')}));
            else {
                await step('s2-draft-accepted', async () => ({d: await decide(C, 'Draft', null, SKIP, 's2-decision-draft'), row: await look(C, 'Draft', 's2-draft')}));
                await step('s2-walk-accepted', async () => ({d: await decide(C, 'Walk', null, SKIP, 's2-decision'), row: await look(C, 'Walk', 's2')}));
                await step('s2-reviewed-by-section-editor', async () => { await as(C, 'se'); const d = await decide(C, 'Reviewed', null, 'Accept Submission', 's2-decision-se'); await as(C); return {d, row: await look(C, 'Reviewed', 's2-reviewed')}; });
                await step('s2-cleared', async () => ({typed: await type(C, 'Cleared', {[WORK]: ''}, 's2-cleared'), d: await decide(C, 'Cleared', 'Copyediting', 'Send To Production', 's2-to-production'), row: await look(C, 'Cleared', 's2-cleared-after')}));
            }
            await step('s3-file-added', async () => ({a: await addFile(C, 'Walk', 'Second', 's3-added'), row: await look(C, 'Walk', 's3')}));
            await step('s4-published', async () => ({p: await publish(C, 'Walk', 's4-publish'), row: await look(C, 'Walk', 's4')}));
            await step('s5-new-version', () => newVersion(C, 'Walk', 's5'));
            await step('s6-file-in-v2', async () => ({a: await addFile(C, 'Walk', 'Third', 's6-added'), row: await look(C, 'Walk', 's6')}));
            await step('s7-v2-published', async () => ({p: await publish(C, 'Walk', 's7-publish'), row: await look(C, 'Walk', 's7')}));
            await step('s8-file-after-publish', async () => ({a: await addFile(C, 'Walk', 'Fourth', 's8-added').catch((e) => ({refused: K.flat(e.message, 200)})), row: await look(C, 'Walk', 's8')}));
        },

        async back() {
            const C = await world('ba', {doiCreationTime: 'copyediting'});
            if (isOPS) {
                await sub(C, 'Desk', files); await sub(C, 'Taken', {...files, ...LIVE}); await as(C);
                for (const k of ['Desk', 'Taken']) {
                    if (k === 'Taken') await step('Taken-unposted', async () => ({u: await unpublish(C, k, 'taken-unpost'), row: await look(C, k, 'taken-0')}));
                    await step(`${k}-0`, () => look(C, k, `${k}-0`));
                    await step(`${k}-1-declined`, async () => ({d: await decide(C, k, null, 'Decline Submission', `${k}-decline`), row: await look(C, k, `${k}-1`)}));
                    await step(`${k}-2-reverted`, async () => ({d: await decide(C, k, 'Production', 'Revert Decline', `${k}-revert`), row: await look(C, k, `${k}-2`)}));
                }
                await step('Desk-3-cleared-declined', async () => { await type(C, 'Desk', {[WORK]: '', PDF: ''}, 'desk-cleared'); const d = await decide(C, 'Desk', 'Production', 'Decline Submission', 'desk-decline-2'); const r = await decide(C, 'Desk', 'Production', 'Revert Decline', 'desk-revert-2'); return {d, r, row: await look(C, 'Desk', 'desk-3')}; });
                return;
            }
            await sub(C, 'Desk', files); await sub(C, 'Review', {decisions: ['sendExternalReview'], ...files}); await as(C);
            for (const [k, accept, decline] of [['Desk', SKIP, 'Decline Submission'], ['Review', 'Accept Submission', 'Decline Submission']]) {
                await step(`${k}-0-accepted`, async () => ({d: await decide(C, k, null, accept, `${k}-accept`), row: await look(C, k, `${k}-0`)}));
                await step(`${k}-1-cancelled`, async () => ({d: await decide(C, k, 'Copyediting', 'Cancel Copyediting', `${k}-cancel`), row: await look(C, k, `${k}-1`)}));
                await step(`${k}-2-declined`, async () => ({d: await decide(C, k, null, decline, `${k}-decline`), row: await look(C, k, `${k}-2`)}));
                await step(`${k}-3-reverted`, async () => ({d: await decide(C, k, null, 'Revert Decline', `${k}-revert`), row: await look(C, k, `${k}-3`)}));
                await step(`${k}-4-accepted-again`, async () => ({d: await decide(C, k, null, accept, `${k}-again`), row: await look(C, k, `${k}-4`)}));
            }
        },

        async moments() {
            const P = await world('mp', {doiCreationTime: 'publication'});
            await sub(P, 'Walk', isOPS ? {submitted: false, ...files} : files); await sub(P, 'Dated', {...TO_PROD, ...files}); await sub(P, 'Typed', {...TO_PROD, ...files}); await sub(P, 'Galley', {...LIVE}); await as(P);
            if (isOPS) await step('p0-submitted', async () => ({d: await K.submitDraft(P, 'Walk', 'p0-submitted'), row: await look(P, 'Walk', 'p0')}));
            else { await step('p0-accepted', async () => ({d: await decide(P, 'Walk', null, SKIP, 'p0-decision'), row: await look(P, 'Walk', 'p0')})); await step('p1-production', async () => ({d: await decide(P, 'Walk', 'Copyediting', 'Send To Production', 'p1-decision'), row: await look(P, 'Walk', 'p1')})); }
            await step('p2-published', async () => ({p: await publish(P, 'Walk', 'p2-publish'), row: await look(P, 'Walk', 'p2')}));
            await step('p3-typed-then-published', async () => ({t: await type(P, 'Typed', {[WORK]: mine(P, 'typed')}, 'p3-typed'), p: await publish(P, 'Typed', 'p3-publish'), row: await look(P, 'Typed', 'p3')}));
            // scheduled: a future issue on a journal, a future date on a press and a preprint server
            await step('p4-scheduled', async () => { const o = {}; if (!isOJS) o.date = await setDate(P, 'Dated', '2030-01-01', 'p4-date'); o.p = await publish(P, 'Dated', 'p4-publish', {issue: FUTURE}); o.row = await look(P, 'Dated', 'p4'); return o; });
            if (isOJS) {
                // a published article's version 2, with one galley more, scheduled beside version 1
                await step('p5-v2-scheduled', async () => { const o = {v: await newVersion(P, 'Galley', 'p5-v2'), a: await addFile(P, 'Galley', 'Second', 'p5-added')}; o.p = await publish(P, 'Galley', 'p5-publish', {change: FUTURE}); o.row = await look(P, 'Galley', 'p5'); return o; });
                await step('p6-issue-published', async () => ({i: await K.issueAct(P, 'Future Issues', issueLabel(FUTURE), 'Publish Issue', 'p6-issue'), dated: await look(P, 'Dated', 'p6-dated'), galley: await look(P, 'Galley', 'p6-galley'), issues: await K.issues(P, 'p6-issues')}));
            }
            const N = await world('mn', {doiCreationTime: 'never'}); await sub(N, 'Walk', isOPS ? {submitted: false, ...files} : files); await sub(N, 'Hand', LIVE); await as(N);
            if (isOPS) await step('n0-submitted', async () => ({d: await K.submitDraft(N, 'Walk', 'n0-submitted'), row: await look(N, 'Walk', 'n0')}));
            else await step('n0-accepted', async () => ({d: await decide(N, 'Walk', null, SKIP, 'n0-decision'), row: await look(N, 'Walk', 'n0')}));
            await step('n1-published', async () => ({p: await publish(N, 'Walk', 'n1-publish'), row: await look(N, 'Walk', 'n1')}));
            await step('n2-assigned', async () => ({b: await assign(N, ['Walk'], 'n2-assign'), row: await look(N, 'Walk', 'n2')}));
            await step('n3-typed', () => type(N, 'Hand', {[WORK]: mine(N, 'hand')}, 'n3-typed'));
            for (const [k, t] of [['cx', 'copyediting'], ['px', 'publication']]) {
                // no prefix: a new context as it arrives (Rule 2); the seed and the Setup tab both refuse any other DOI setting without one
                if (k === 'cx') { const X = await world(k, {doiCreationTime: undefined, enabledDoiTypes: undefined, doiPrefix: undefined}); await sub(X, 'Bare', isOPS ? {submitted: false, ...files} : files); await as(X);
                    await step(`${k}-no-prefix`, async () => { const o = {}; o.d = isOPS ? await K.submitDraft(X, 'Bare', `${k}-submitted`) : await decide(X, 'Bare', null, SKIP, `${k}-decision`); o.p = await publish(X, 'Bare', `${k}-publish`); o.row = await look(X, 'Bare', `${k}-row`); return o; }); }
                const one = await world(`${k}1`, {doiCreationTime: t, enabledDoiTypes: ['publication']}); await sub(one, 'One', isOPS ? {submitted: false, ...files} : files); await as(one);
                await step(`${k}-one-kind`, async () => { const o = {}; o.d = isOPS ? await K.submitDraft(one, 'One', `${k}1-submitted`) : await decide(one, 'One', null, SKIP, `${k}1-decision`); o.db0 = db(id(one, 'One')); o.p = await publish(one, 'One', `${k}1-publish`); o.row = await look(one, 'One', `${k}1-row`); return o; });
                const off = await world(`${k}0`, {doiCreationTime: t}); await sub(off, 'Off', isOPS ? {submitted: false, ...files} : files); await as(off);
                await step(`${k}-dois-off`, async () => { const o = {off: await K.setDois(off, false, `${k}0-off`)}; o.d = isOPS ? await K.submitDraft(off, 'Off', `${k}0-submitted`) : await decide(off, 'Off', null, SKIP, `${k}0-decision`); o.p = await publish(off, 'Off', `${k}0-publish`); o.db = db(id(off, 'Off')); o.log = await history(off, 'Off', `${k}0-log`); return o; });
            }
        },

        async issues() {
            if (!isOJS) return;
            for (const [k, t] of [['in', 'never'], ['ip', 'publication'], ['ic', 'copyediting']]) {
                const C = await world(k, {doiCreationTime: t}); await sub(C, 'Sched', {...files, published: true, issue: FUTURE}); await sub(C, 'Late', TO_COPY); await as(C);
                await step(`${k}-0-seeded`, () => K.issues(C, `${k}-0`));
                await step(`${k}-1-created`, async () => ({c: await K.createIssue(C, {volume: 9, number: 1, year: 2029}, `${k}-1-create`), i: await K.issues(C, `${k}-1`)}));
                await step(`${k}-2-scheduled`, async () => ({seeded: await look(C, 'Sched', `${k}-2-sched`), before: await look(C, 'Late'), p: await publish(C, 'Late', `${k}-2-publish`, {issue: FUTURE}), row: await look(C, 'Late', `${k}-2-late`), i: await K.issues(C, `${k}-2`)}));
                await step(`${k}-3-published`, async () => ({snap: await K.issueAct(C, 'Future Issues', issueLabel(FUTURE), 'Publish Issue', `${k}-3-publish`), i: await K.issues(C, `${k}-3`), sched: await look(C, 'Sched', `${k}-3-sched`), late: await look(C, 'Late', `${k}-3-late`)}));
                if (k !== 'in') continue;
                const i2 = K.issueId(C, FUTURE2), i9 = K.issueId(C, {volume: 9}), i2027 = K.issueId(C, FUTURE);
                await step('in-4-typed-then-published', async () => { const o = {t: await type(C, null, {Issue: mine(C, 'issue')}, 'in-4-typed', {tab: 'Issues', item: i2})}; await K.issueAct(C, 'Future Issues', issueLabel(FUTURE2), 'Publish Issue', 'in-4-publish'); o.i = await K.issues(C, 'in-4'); return o; });
                await step('in-5-assigned', async () => ({b: await K.bulk(C, 'Assign DOIs', [i9], 'in-5-assign', {tab: 'Issues'}), i: await K.issues(C, 'in-5')}));
                await step('in-6-registered-unpublished-published', async () => { const o = {m: await K.bulk(C, 'Mark DOIs Registered', [i2027], 'in-6-mark', {tab: 'Issues'})}; o.i0 = K.issueDb(C); await K.issueAct(C, 'Back Issues', issueLabel(FUTURE), 'Unpublish Issue', 'in-6-unpublish'); o.i1 = await K.issues(C, 'in-6-unpublished'); o.work = await look(C, 'Sched'); await K.bulk(C, 'Mark DOIs Registered', [i2027], 'in-6-mark-again', {tab: 'Issues'}).then((x) => { o.again = x.notices; }); await K.issueAct(C, 'Future Issues', issueLabel(FUTURE), 'Publish Issue', 'in-6-publish'); o.i2 = await K.issues(C, 'in-6-published'); return o; });
                await step('in-7-cleared-assigned', async () => ({t: await type(C, null, {Issue: ''}, 'in-7-cleared', {tab: 'Issues', item: i2}), b: await K.bulk(C, 'Assign DOIs', [i2], 'in-7-assign', {tab: 'Issues'}), i: await K.issues(C, 'in-7')}));
                await step('in-8-reader', async () => ({page: await K.readPage(K.cu(C, `/issue/view/${i2027}`), 'in-8-reader')}));
            }
            const U = await world('iu', {doiCreationTime: 'publication', enabledDoiTypes: ['publication', 'representation']}); await as(U);
            await step('iu-kind-unticked', async () => { await K.issueAct(U, 'Future Issues', issueLabel(FUTURE), 'Publish Issue', 'iu-publish'); return K.issueDb(U); });
        },

        async unique() {
            const A = await world('ua', {doiCreationTime: 'never'}), B = await world('ub', {doiCreationTime: 'never'});
            for (const k of ['One', 'Two']) await sub(A, k, {...LIVE, ...files}); await sub(B, 'Far', {...LIVE, ...files}); await as(A);
            const own = mine(A, 'one'), gal = mine(A, 'pdf');
            await step('u0-typed', () => type(A, 'One', {[WORK]: own, [FILE]: gal}, 'u0'));
            await step('u1-other-work', () => type(A, 'Two', {[WORK]: own}, 'u1'));
            await step('u2-other-kind', () => type(A, 'Two', {[FILE]: own}, 'u2'));
            await step('u3-galley-doi-on-work', () => type(A, 'Two', {[WORK]: gal}, 'u3'));
            if (isOJS) await step('u4-issue', () => type(A, null, {Issue: own}, 'u4', {tab: 'Issues', item: K.issueId(A, ISSUE1)}));
            await as(B); await step('u5-other-context', () => type(B, 'Far', {[WORK]: own}, 'u5')); await step('u6-other-context-galley', () => type(B, 'Far', {[FILE]: own}, 'u6'));
            if (isOJS) await step('u7-other-journal-issue', () => type(B, null, {Issue: gal}, 'u7', {tab: 'Issues', item: K.issueId(B, ISSUE1)}));
            const M = await world('um', {doiCreationTime: 'publication', doiSuffixType: 'customPattern', doiPublicationSuffixPattern: `same.${A.path}`, enabledDoiTypes: ['publication']}); await sub(M, 'First', TO_PROD); await sub(M, 'Second', TO_PROD); await as(M);
            await step('u8-made-twice', async () => ({p1: await publish(M, 'First', 'u8-first'), p2: await publish(M, 'Second', 'u8-second'), first: await look(M, 'First', 'u8'), second: await look(M, 'Second')}));
        },

        async versions() {
            const want = (process.env.VERSIONING || 'no,yes').split(',');
            for (const v of isOPS ? want : ['no']) {
                const yes = v === 'yes'; const z = (x) => `${isOPS ? v : 'v'}-${x}`;
                const C = await world(z('w').replace('-', ''), {doiCreationTime: 'never', ...(isOPS ? {doiVersioning: yes} : {})}); const all = async (k, name) => (isOPS ? K.viewAll(C, k, `${name}-all`) : null);
                for (const k of ['Never', 'Late', 'First', 'Both', 'Shared', ...(yes ? ['Typed'] : [])]) await sub(C, k, {...LIVE, ...files}); await as(C);
                // A10 under "Never": version 1 gets a DOI while version 2 waits
                await step(z('n0-v2'), () => newVersion(C, 'Never', z('n0')));
                await step(z('n1-assigned'), async () => ({b: await assign(C, ['Never'], z('n1-assign')), row: await look(C, 'Never', z('n1')), all: await all('Never', z('n1')), reader: await reader(C, 'Never', z('n1-reader'))}));
                await step(z('n2-v2-published'), async () => ({p: await publish(C, 'Never', z('n2-publish')), row: await look(C, 'Never', z('n2')), all: await all('Never', z('n2')), reader: await reader(C, 'Never', z('n2-reader'))}));
                // both versions published without a DOI, then "Assign DOIs"
                await step(z('b0-both'), async () => { await newVersion(C, 'Both', z('b0')); const p = await publish(C, 'Both', z('b0-publish')); return {p, b: await assign(C, ['Both'], z('b0-assign')), row: await look(C, 'Both', z('b0-row')), all: await all('Both', z('b0')), reader: await reader(C, 'Both', z('b0-reader'))}; });
                // a DOI on version 1 first
                await step(z('f0-assigned'), async () => ({b: await assign(C, ['First', 'Shared', ...(yes ? ['Typed'] : [])], z('f0-assign')), row: await look(C, 'First', z('f0')), log: (await history(C, 'First', z('f0-log'))).lines}));
                await step(z('f1-v2'), async () => ({v: await newVersion(C, 'First', z('f1')), all: await all('First', z('f1'))}));
                await step(z('f2-changed-before'), async () => ({t: await type(C, 'First', {[WORK]: mine(C, 'two'), [FILE]: mine(C, 'twopdf')}, z('f2')), all: await all('First', z('f2'))}));
                await step(z('f3-v2-published'), async () => ({p: await publish(C, 'First', z('f3-publish')), row: await look(C, 'First', z('f3')), all: await all('First', z('f3')), reader: await reader(C, 'First', z('f3-reader')), log: (await history(C, 'First', z('f3-log'))).lines}));
                await step(z('f4-changed-after'), async () => ({t: await type(C, 'First', {[WORK]: mine(C, 'three')}, z('f4')), all: await all('First', z('f4')), reader: await reader(C, 'First', z('f4-reader')), log: (await history(C, 'First', z('f4-log'))).lines}));
                if (yes) await step(z('f5-version-one'), async () => ({t: await K.typeAll(C, 'First', 1, mine(C, 'onlyone'), z('f5')), reader: await reader(C, 'First', z('f5-reader')), log: (await history(C, 'First', z('f5-log'))).lines}));
                await step(z('f6-cleared'), async () => ({t: await type(C, 'First', {[WORK]: ''}, z('f6')), all: await all('First', z('f6')), reader: await reader(C, 'First', z('f6-reader')), log: (await history(C, 'First', z('f6-log'))).lines}));
                await step(z('f7-only-kind-cleared'), async () => ({t: await type(C, 'First', {[WORK]: '', [FILE]: '', ...(isOMP ? {Tides: '', 'PDF / article.pdf': ''} : {})}, z('f7'))}));
                if (yes) await step(z('t0-typed-before-post'), async () => { await newVersion(C, 'Typed', z('t0')); const t = await K.typeAll(C, 'Typed', 2, mine(C, 'typedtwo'), z('t0-typed')); return {t, p: await publish(C, 'Typed', z('t0-publish')), row: await look(C, 'Typed', z('t0-row')), all: await all('Typed', z('t0-after')), reader: await reader(C, 'Typed', z('t0-reader'))}; });
                // "Upon publication" from here
                await step(z('l0-setting'), () => K.setTime(C, 'publication', z('l0')));
                await step(z('l1-v2'), async () => ({v: await newVersion(C, 'Late', z('l1')), b: await assign(C, ['Late'], z('l1-assign')), row: await look(C, 'Late', z('l1-row')), all: await all('Late', z('l1')), reader: await reader(C, 'Late', z('l1-reader'))}));
                await step(z('l2-v2-published'), async () => { const was = db(id(C, 'Late'))[0]; const p = await publish(C, 'Late', z('l2-publish')); const first = was.replace(/^.*own (\S+) .*$/, '$1'); return {p, first, row: await look(C, 'Late', z('l2')), all: await all('Late', z('l2')), reader: await reader(C, 'Late', z('l2-reader')), searchFirst: await K.search(C, first)}; });
                await step(z('g0-shared'), async () => { await K.bulk(C, 'Mark DOIs Registered', [id(C, 'Shared')], z('g0-mark')); const v2 = await newVersion(C, 'Shared', z('g0-v2')); const p = await publish(C, 'Shared', z('g0-publish')); return {v2, p, row: await look(C, 'Shared', z('g0')), all: await all('Shared', z('g0')), reader: await reader(C, 'Shared', z('g0-reader'))}; });
            }
        },

        async switch() {
            if (!isOPS) return;
            const C = await world('sw', {doiCreationTime: 'publication', doiVersioning: false}); await sub(C, 'Three', {...LIVE, ...files}); await as(C); const all = (name) => K.viewAll(C, 'Three', name);
            await step('w0-v2-no', async () => ({v: await newVersion(C, 'Three', 'w0'), p: await publish(C, 'Three', 'w0-publish'), row: await look(C, 'Three', 'w0-row'), all: await all('w0-all')}));
            await step('w1-yes', async () => ({s: await K.setVersioning(C, 'Yes', 'w1-yes'), row: await look(C, 'Three', 'w1'), all: await all('w1-all'), reader: await reader(C, 'Three', 'w1-reader')}));
            await step('w2-registered', async () => ({m: await K.bulk(C, 'Mark DOIs Registered', [id(C, 'Three')], 'w2-mark'), db: db(id(C, 'Three'))}));
            await step('w3-v3', async () => ({v: await newVersion(C, 'Three', 'w3'), all: await all('w3-all')}));
            await step('w4-v3-posted', async () => ({p: await publish(C, 'Three', 'w4-publish'), row: await look(C, 'Three', 'w4'), all: await all('w4-all'), reader: await reader(C, 'Three', 'w4-reader')}));
            await step('w5-changed-v1', async () => ({t: await K.typeAll(C, 'Three', 1, mine(C, 'one'), 'w5')}));
            await step('w6-no-again', async () => ({s: await K.setVersioning(C, 'No', 'w6-no'), v: await newVersion(C, 'Three', 'w6-v4'), p: await publish(C, 'Three', 'w6-publish'), row: await look(C, 'Three', 'w6'), reader: await reader(C, 'Three', 'w6-reader')}));
        },

        // the publish window with Crossref chosen: no ISSN, no publisher, no DOI yet (Rule 39, named by the Cross-feature line on U49)
        async agency() {
            if (isOMP) return;
            const C = await world('ag', {doiCreationTime: 'never', plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K2 Depositor', depositorEmail: 'k2dep@mail.test', username: 'k2user', password: 'k2pass'}}}, registrationAgency: 'crossrefplugin', enabledDoiTypes: isOJS ? ['publication', 'issue'] : ['publication']});
            await sub(C, 'Bare', TO_PROD); await as(C);
            await step('g0-published', async () => ({p: await publish(C, 'Bare', 'g0-publish'), row: await look(C, 'Bare', 'g0')}));
        },

        async readers() {
            const C = await world('re', {doiCreationTime: 'publication'}); await sub(C, 'Page', {...LIVE, ...files}); await as(C);
            const both = async (name) => ({page: await reader(C, 'Page', name), oai: await K.oai(C), db: db(id(C, 'Page')), ...(isOJS ? {issue: await K.readPage(K.cu(C, `/issue/view/${K.issueId(C, ISSUE1)}`), `${name}-issue`)} : {})});
            if (isOJS) await step('r0-issue-assigned', () => K.bulk(C, 'Assign DOIs', [K.issueId(C, ISSUE1)], 'r0-assign', {tab: 'Issues'}));
            await step('r0', () => both('r0'));
            await step('r0-signed-in', () => reader(C, 'Page', 'r0-signed-in', K.page));
            await step('r1-changed', async () => ({t: await type(C, 'Page', {[WORK]: mine(C, 'changed')}, 'r1-typed'), ...(await both('r1'))}));
            await step('r2-cleared', async () => ({t: await type(C, 'Page', {[WORK]: ''}, 'r2-cleared'), ...(await both('r2'))}));
            await step('r3-typed', async () => ({t: await type(C, 'Page', {[WORK]: mine(C, 'again')}, 'r3-typed'), ...(await both('r3'))}));
            await step('r4-dois-off', async () => ({s: await K.setDois(C, false, 'r4-off'), ...(await both('r4'))}));
            await step('r5-on-again', async () => ({s: await K.setDois(C, true, 'r5-on'), ...(await both('r5'))}));
            const label = {ojs: 'Articles', omp: 'Monographs', ops: 'Preprints'}[app.name];
            await step('r6-kind-off', async () => ({s: await K.setKind(C, label, false, 'r6-kind'), ...(await both('r6'))}));
            if (isOJS) await step('r7-issues-off', async () => ({s: await K.setKind(C, 'Issues', false, 'r7-kind'), ...(await both('r7'))}));
            if (isOMP) await step('r7-formats-off', async () => ({s: await K.setKind(C, 'Publication Formats', false, 'r7-kind'), ...(await both('r7'))}));
        },

        async chars() {
            const pat = (x) => ({doiSuffixType: 'customPattern', doiPublicationSuffixPattern: `${isOPS ? '%j.a%a.b%b' : isOJS ? '%j.a%a' : '%p.m%m'}.${x}`, doiRepresentationSuffixPattern: `${isOMP ? '%p.m%m.f%f' : isOJS ? '%j.a%a.g%g' : '%j.a%a.b%b.g%g'}.${x}`, ...(isOJS ? {doiIssueSuffixPattern: `%j.v%vi%i.${x}`} : {}), ...(isOMP ? {doiChapterSuffixPattern: `%p.m%m.c%c.${x}`, doiSubmissionFileSuffixPattern: `%p.m%m.s%s.${x}`} : {})});
            for (const [k, x] of [['q', 'x%x<x"q\''], ['a', 'a&b'], ['o', 'a>b#c{d e']]) {
                const C = await world(`ch${k}`, {doiCreationTime: 'publication', ...pat(x)}); await sub(C, 'Marks', {...TO_PROD, ...files, ...(isOJS ? {issue: FUTURE} : {})}); await as(C);
                await step(`${k}0-published`, async () => ({p: await publish(C, 'Marks', `${k}0-publish`, {issue: FUTURE}), ...(isOJS ? {i: await K.issueAct(C, 'Future Issues', issueLabel(FUTURE), 'Publish Issue', `${k}0-issue`)} : {}), row: await look(C, 'Marks', `${k}0`)}));
                await step(`${k}1-reader`, async () => ({page: await reader(C, 'Marks', `${k}1-reader`), ...(isOJS ? {issue: await K.readPage(K.cu(C, `/issue/view/${K.issueId(C, FUTURE)}`), `${k}1-issue`), issueDb: K.issueDb(C)} : {})}));
                // the link pressed: the address the browser asks for (the resolver itself is not reachable from the installs)
                await step(`${k}2-link`, async () => { const p = K.V.page; const press = async (url) => { await p.goto(url); await K.sleep(500); let asked = null; const h = (r) => { if (/doi\.org/.test(r.url()) && !asked) asked = r.url(); }; p.on('request', h); await p.locator('.item.doi a[href*="doi.org"], .pub_id.doi a[href*="doi.org"]').first().click({noWaitAfter: true}).catch(() => {}); await K.sleep(1500); p.off('request', h); return asked; }; const o = {work: await press(K.cu(C, `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id(C, 'Marks')}`))}; if (isOJS) o.issue = await press(K.cu(C, `/issue/view/${K.issueId(C, FUTURE)}`)); return o; });
            }
        },

        async log() {
            for (const v of isOPS ? ['yes', 'no'] : ['no']) {
                const ver = isOPS ? {doiVersioning: v === 'yes'} : {}; const z = (x) => (isOPS ? `${v}-${x}` : x); const w = (k) => (isOPS ? `${k}${v[0]}` : k);
                // the DOIs page's own acts, on a published work without a DOI
                const N = await world(w('ln'), {doiCreationTime: 'never', ...ver}); await sub(N, 'Acts', {...LIVE, ...files}); await sub(N, 'Hand', {...LIVE, ...files}); await sub(N, 'Pub', {...TO_PROD, ...files}); if (isOJS) await sub(N, 'InIssue', {...TO_PROD, ...files}); await as(N);
                const issueFirst = async (C, k) => { if (isOJS) await step(z(`${k}-into-its-issue`), () => K.toIssue(C, k, ISSUE1)); };
                const G = (k, name, act, o) => step(z(name), () => gain(N, k, z(name), act, o));
                await G('Acts', 'a0-assigned', () => assign(N, ['Acts'], z('a0-assign')));
                await G('Acts', 'a1-assigned-again', () => assign(N, ['Acts'], z('a1-assign')));
                await G('Acts', 'a2-changed', () => type(N, 'Acts', {[WORK]: mine(N, 'changed')}, z('a2')));
                await G('Acts', 'a3-registered', () => K.bulk(N, 'Mark DOIs Registered', [id(N, 'Acts')], z('a3')));
                await G('Acts', 'a4-sync', () => K.bulk(N, 'Mark DOIs Needs Sync', [id(N, 'Acts')], z('a4')));
                await G('Acts', 'a5-unregistered', () => K.bulk(N, 'Mark DOIs Unregistered', [id(N, 'Acts')], z('a5')));
                await G('Acts', 'a6-cleared', () => type(N, 'Acts', {[WORK]: ''}, z('a6')));
                await G('Acts', 'a7-typed', () => type(N, 'Acts', {[WORK]: mine(N, 'typed')}, z('a7')));
                await G('Acts', 'a8-galley-cleared', () => type(N, 'Acts', {[FILE]: ''}, z('a8')));
                await G('Acts', 'a9-galley-typed', () => type(N, 'Acts', {[FILE]: mine(N, 'pdf')}, z('a9')));
                await G('Acts', 'a10-galley-changed', () => type(N, 'Acts', {[FILE]: mine(N, 'pdf2')}, z('a10')));
                await G('Acts', 'a11-galley-assigned', async () => { await type(N, 'Acts', {[FILE]: ''}, z('a11-cleared')); return assign(N, ['Acts'], z('a11-assign')); });
                if (isOMP) {
                    await G('Acts', 'a12-chapter-cleared', () => type(N, 'Acts', {Tides: ''}, 'a12')); await G('Acts', 'a13-chapter-typed', () => type(N, 'Acts', {Tides: mine(N, 'tides')}, 'a13')); await G('Acts', 'a14-chapter-changed', () => type(N, 'Acts', {Tides: mine(N, 'tides2')}, 'a14'));
                    await G('Acts', 'a15-chapter-format-assigned', async () => { await type(N, 'Acts', {Tides: '', [FILE]: ''}, 'a15-cleared'); return assign(N, ['Acts'], 'a15-assign'); });
                    await G('Acts', 'a16-file-cleared', () => type(N, 'Acts', {'PDF / article.pdf': ''}, 'a16')); await G('Acts', 'a17-file-assigned', () => assign(N, ['Acts'], 'a17-assign')); await G('Acts', 'a18-file-changed', () => type(N, 'Acts', {'PDF / article.pdf': mine(N, 'file2')}, 'a18'));
                }
                await G('Hand', 'h0-typed', () => type(N, 'Hand', {[WORK]: mine(N, 'hand')}, z('h0')));
                await G('Pub', 'n0-published-never', () => publish(N, 'Pub', z('n0-publish')));
                if (isOJS) { await issueFirst(N, 'InIssue'); await G('InIssue', 'n1-published-never-issue-set', () => publish(N, 'InIssue', 'n1-publish')); }
                if (v === 'yes' || !isOPS) await step(z('dois-off-publish'), async () => { await sub(N, 'Off', {...TO_PROD, ...files}); await K.setTime(N, 'publication', z('off-time')); await K.setDois(N, false, z('off')); if (isOJS) await K.toIssue(N, 'Off', ISSUE1); return gain(N, 'Off', z('off'), () => publish(N, 'Off', z('off-publish'))); });
                // made by a publish
                const P = await world(w('lp'), {doiCreationTime: 'publication', ...ver}); await sub(P, 'Made', {...TO_PROD, ...files}); await sub(P, 'Editor', {...TO_PROD, ...files, ...(isOPS ? {} : {participants: [{username: `${P.path}ed`, role: 'editor'}]})}); await sub(P, 'Has', {...TO_PROD, ...files}); await sub(P, 'Alone', {...TO_PROD, ...files}); await sub(P, 'Again', {...LIVE, ...files}); await as(P);
                const L = (k, name, act, o) => step(z(name), () => gain(P, k, z(name), act, o));
                for (const k of ['Made', 'Editor', 'Has', 'Alone']) await issueFirst(P, k);
                await L('Made', 'p0-made-by-manager', () => publish(P, 'Made', z('p0-publish')));
                await L('Editor', 'p1-made-by-another', () => publish(P, 'Editor', z('p1-publish')), {who: 'ed'});
                await step(z('p2-assigned-first'), () => assign(P, ['Has'], z('p2-assign'))); await L('Has', 'p2-has-its-doi', () => publish(P, 'Has', z('p2-publish')));
                // A23: the work has its DOI, the galley (a press: chapter, format, file) none
                await step(z('p3-typed'), () => type(P, 'Alone', {[WORK]: mine(P, 'alone')}, z('p3-typed'))); await L('Alone', 'p3-galley-alone', () => publish(P, 'Alone', z('p3-publish')));
                if (v === 'no') { await step(z('p4-v2-with-a-galley'), async () => ({v: await newVersion(P, 'Again', z('p4-v2')), a: await addFile(P, 'Again', 'Second', z('p4-added'))})); await L('Again', 'p4-new-galley-alone', () => publish(P, 'Again', z('p4-publish'))); }
                else await L('Again', 'p4-v2-posted-own-doi', async () => { await newVersion(P, 'Again', z('p4-v2')); return publish(P, 'Again', z('p4-publish')); });
                // made by a decision, or by the Author's "Submit"
                const D = await world(w('ld'), {doiCreationTime: 'copyediting', ...ver}); await sub(D, 'Manager', isOPS ? {submitted: false, ...files} : files); if (!isOPS) await sub(D, 'Section', {...files, participants: [{username: `${D.path}se`, role: 'sectionEditor'}]}); await as(D);
                if (isOPS) await step(z('d0-submitted'), async () => { const m0 = await K.mails(D); const d = await K.submitDraft(D, 'Manager', z('d0-submit')); return {d, log: (await history(D, 'Manager', z('d0-log'))).lines, mail: `${m0} -> ${await K.mails(D)}`}; });
                else {
                    await step('d0-manager', () => gain(D, 'Manager', 'd0', () => decide(D, 'Manager', null, SKIP, 'd0-decision'))); await step('d1-section-editor', () => gain(D, 'Section', 'd1', () => decide(D, 'Section', null, SKIP, 'd1-decision'), {who: 'se'}));
                    await step('d2-to-production', () => gain(D, 'Manager', 'd2', () => decide(D, 'Manager', 'Copyediting', 'Send To Production', 'd2-decision'))); await issueFirst(D, 'Manager'); await step('d3-published', () => gain(D, 'Manager', 'd3', () => publish(D, 'Manager', 'd3-publish')));
                }
            }
        },
    };
    if (!PARTS[PART]) throw new Error(`PART=${Object.keys(PARTS).join('|')}`);
    await PARTS[PART]();
    await K.end();
});
